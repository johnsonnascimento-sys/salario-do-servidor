import assert from 'node:assert/strict';
import test from 'node:test';
import { readXlsxWorkbook } from './helpers/readXlsxWorkbook';
import { exportToExcel, exportToPDF } from '../src/services/exportService';
import { INITIAL_STATE, type CourtConfig } from '../src/types';
import type { PensionMemory } from '../src/types/pension';
import { buildPayslipHeaderFields } from '../src/utils/exportHeader';
import { buildPensionAuditRows } from '../src/utils/pensionExport';

const memory: PensionMemory = { mensal: { competencia: '2026-09', tipo: 'mensal', participacao: 'patrocinado',
 teto: 5000, baseRppsIntegral: 9000, baseRpps: 5000, baseComplementarIntegral: 9000, baseComplementar: 4000,
 aliquotaNormal: 0.085, aliquotaFacultativa: 0, normal: 340, facultativa: 0, facultativaExterna: 0, aporteFolha: 0,
 aporteExterno: 150, patrocinador: 340, descontoFolha: 340, dedutivelIRFolha: 340, deducaoSujeitaLimiteAnual: 0,
 componentes: { vencimento: 6000, gaj: 3000 } }, retroativos: [] };
const state = { ...INITIAL_STATE, mesRef: 'SETEMBRO', anoRef: 2026, totalBruto: 9000, totalDescontos: 340, liquido: 8660, pensionMemory: memory };
const rows = [{ label: 'VENCIMENTO', value: 9000, type: 'C' as const }, { label: 'FUNPRESP-JUD', value: 340, type: 'D' as const }];

test('XLSX keeps payroll totals and omits pension memory sheet by default', async () => {
 (globalThis as any).__pensionFiles = [];
 exportToExcel(state, rows, null);
 const [file] = (globalThis as any).__pensionFiles;
 assert.match(file.name, /\.xlsx$/);
 const workbook = readXlsxWorkbook(await file.blob.arrayBuffer());
 assert.deepEqual(workbook.SheetNames, ['Contracheque']);
 const payroll = workbook.Sheets.Contracheque;
 assert.deepEqual(payroll.find(row => row[1] === 'TOTAL'), ['', 'TOTAL', 9000, 340]);
});

test('PDF omits pension memory page by default and keeps only the employee contribution as payroll discount', async () => {
 (globalThis as any).__pensionFiles = [];
 exportToPDF(state, rows, null);
 const [file] = (globalThis as any).__pensionFiles;
 assert.match(file.name, /\.pdf$/);
 const pdf = new TextDecoder('latin1').decode(await file.blob.arrayBuffer());
 assert.match(pdf, /^%PDF-/);
 assert.equal((pdf.match(/\/Type \/Page\b/g) || []).length, 1);
 assert.doesNotMatch(pdf, /Mem.*previdenci.*informativa/i);
 assert.match(pdf, /FUNPRESP-JUD/);
 assert.match(pdf, /8660|8\.660/);
});

test('linked historical allocation and provenance survive opt-in XLSX and PDF export without opaque objects while omitted by default', async () => {
 const linked: PensionMemory = { ...memory, retroativos: [{ id: 'retro-linked', competencia: '2025-07', tipo: 'mensal',
  modo: 'completo', destinoIR: 'ea', rpps: 0, complementar: 30, regraHistoricaId: 'rule-original',
  fonteHistorica: 'https://example.test/historical-rule', teto: 5000, baseRppsDevida: 4500, baseComplementarDevida: 5500,
  enquadramentos: [{ rubricaId: 'historica', ruleId: 'optional-original', classification: 'facultativa',
   source: 'https://example.test/original-classification', competencia: '2025-07', optionDate: '2025-07-20',
   optionReference: 'PROTOCOL-ORIGINAL', optionAmountConfirmed: true }],
  entrada: { id: 'retro-linked', competencia: '2025-07', regraHistoricaId: 'rule-original',
   vinculos: [{ rubricaId: 'historica', valor: 1000 }] } }] };
 const exportedState = { ...state, pensionMemory: linked };
 assert.equal(buildPensionAuditRows(linked).some(([, value]) => String(value).includes('[object Object]')), false);
 (globalThis as any).__pensionFiles = [];
 exportToExcel(exportedState, rows, null);
 const defaultWorkbook = readXlsxWorkbook(await (globalThis as any).__pensionFiles[0].blob.arrayBuffer());
 assert.deepEqual(defaultWorkbook.SheetNames, ['Contracheque']);
 (globalThis as any).__pensionFiles = [];
 exportToPDF(exportedState, rows, null);
 const defaultPdf = new TextDecoder('latin1').decode(await (globalThis as any).__pensionFiles[0].blob.arrayBuffer());
 assert.equal((defaultPdf.match(/\/Type \/Page\b/g) || []).length, 1);

 (globalThis as any).__pensionFiles = [];
 exportToExcel(exportedState, rows, null, { includePensionMemory: true });
 const [file] = (globalThis as any).__pensionFiles;
 const workbook = readXlsxWorkbook(await file.blob.arrayBuffer());
 const audit = workbook.Sheets['Memória previdenciária'];
 assert.ok(audit.some(([label, value]) => label === 'Rubrica vinculada (ID)' && value === 'historica'));
 assert.ok(audit.some(([label, value]) => label === 'Valor distribuído na competência' && value === 1000));
 assert.ok(audit.some(([label, value]) => label === 'Regra histórica utilizada' && value === 'rule-original'));
 assert.ok(audit.some(([label, value]) => label === 'Fonte histórica' && value === 'https://example.test/historical-rule'));
 assert.ok(audit.some(([label, value]) => label === 'Fonte do enquadramento' && value === 'https://example.test/original-classification'));
 assert.ok(audit.some(([label, value]) => label === 'Protocolo da opção expressa' && value === 'PROTOCOL-ORIGINAL'));
 (globalThis as any).__pensionFiles = [];
 exportToPDF(exportedState, rows, null, { includePensionMemory: true });
 const pdf = new TextDecoder('latin1').decode(await (globalThis as any).__pensionFiles[0].blob.arrayBuffer());
 assert.match(pdf, /historica/);
 assert.match(pdf, /rule-original/);
 assert.match(pdf, /optional-original/);
 assert.match(pdf, /PROTOCOL-ORIGINAL/);
 assert.match(pdf, /2025-07-20/);
});


test('URP provenance survives opt-in PDF and XLSX exports while omitted by default; old memories remain readable', async () => {
 const reference = { competencia: '2026-10', valor: 205.83, fonte: 'https://www.funprespjud.com.br/urp/index.php', unidadesMinimas: 10, minimo: 2058.30 };
 const linked: PensionMemory = { mensal: { ...memory.mensal, participacao: 'vinculado', urpReference: reference },
  retroativos: [{ id: 'retro', competencia: '2026-10', tipo: 'mensal', modo: 'completo', destinoIR: 'ea',
   rpps: 0, complementar: 0, urpReference: reference }] };
 assert.equal(buildPensionAuditRows(memory).some(([label]) => label === 'Fonte da URP'), false);
 assert.equal(buildPensionAuditRows(linked).filter(([label]) => label === 'Fonte da URP').length, 2);
 (globalThis as any).__pensionFiles = [];
 exportToExcel({ ...state, pensionMemory: linked }, rows, null);
 const defaultWorkbook = readXlsxWorkbook(await (globalThis as any).__pensionFiles[0].blob.arrayBuffer());
 assert.deepEqual(defaultWorkbook.SheetNames, ['Contracheque']);
 (globalThis as any).__pensionFiles = [];
 exportToPDF({ ...state, pensionMemory: linked }, rows, null);
 const defaultPdf = new TextDecoder('latin1').decode(await (globalThis as any).__pensionFiles[0].blob.arrayBuffer());
 assert.equal((defaultPdf.match(/\/Type \/Page\b/g) || []).length, 1);

 (globalThis as any).__pensionFiles = [];
 exportToExcel({ ...state, pensionMemory: linked }, rows, null, { includePensionMemory: true });
 const workbook = readXlsxWorkbook(await (globalThis as any).__pensionFiles[0].blob.arrayBuffer());
 const audit = workbook.Sheets['Memória previdenciária'];
 assert.ok(audit.some(([label, value]) => label === 'Remuneração mínima em URP' && value === 2058.30));
 assert.ok(audit.some(([label, value]) => label === 'Fonte da URP' && value === reference.fonte));
 (globalThis as any).__pensionFiles = [];
 exportToPDF({ ...state, pensionMemory: linked }, rows, null, { includePensionMemory: true });
 const pdf = new TextDecoder('latin1').decode(await (globalThis as any).__pensionFiles[0].blob.arrayBuffer());
 assert.match(pdf, /urp\/index.php/);
 assert.match(pdf, /2026-10/);
});

test('export header builds functional metadata for career, saved payslips, and commission profiles without SERVIDOR SIMULADO', async () => {
 const careerConfig = {
  orgName: 'Justiça Militar da União',
  careerCatalog: {
   noFunctionCode: '0',
   noFunctionLabel: 'Sem função',
   cargoLabels: { analista: 'Analista Judiciário' },
  },
 } as unknown as CourtConfig;

 const careerFields = buildPayslipHeaderFields(
  { ...INITIAL_STATE, nome: '', cargo: 'analista', padrao: 'C13', funcao: '0', regimePrev: 'rpc', dependentes: 0 },
  careerConfig,
 );
 assert.deepEqual(careerFields, [
  ['Órgão', 'Justiça Militar da União'],
  ['Cargo / Padrão', 'Analista Judiciário — C13'],
  ['Função / CJ', 'Sem função'],
  ['Regime previdenciário', 'RPPS limitado ao teto do RGPS (não confirmado)'],
  ['Funpresp', 'Não incluída'],
  ['Dependentes (IR)', '0'],
 ]);

 const namedSavedState = {
  ...state,
  nome: 'Maria Silva',
  cargo: 'tecnico',
  padrao: 'B8',
  funcao: 'fc5',
  regimePrev: 'antigo' as const,
  dependentes: 2,
 };
 (globalThis as any).__pensionFiles = [];
 exportToExcel(namedSavedState, rows, null, { orgName: 'Conselho da Justiça Federal' });
 const savedWorkbook = readXlsxWorkbook(await (globalThis as any).__pensionFiles[0].blob.arrayBuffer());
 const contracheque = savedWorkbook.Sheets.Contracheque;
 assert.ok(contracheque.some(([k, v]) => k === 'Órgão' && v === 'Conselho da Justiça Federal'));
 assert.ok(contracheque.some(([k, v]) => k === 'Servidor' && v === 'Maria Silva'));
 assert.ok(contracheque.some(([k, v]) => k === 'Cargo / Padrão' && v === 'Técnico Judiciário — B8'));
 assert.ok(contracheque.some(([k, v]) => k === 'Função / CJ' && v === 'FC5'));
 assert.ok(contracheque.some(([k, v]) => k === 'Regime previdenciário' && v === 'RPPS sem teto do RGPS (não confirmado)'));
 const netRow = contracheque.findIndex(([, label]) => label === 'LÍQUIDO');
 assert.equal(contracheque[netRow + 1][1], 'Regime previdenciário: RPPS sem teto do RGPS (não confirmado).');

 (globalThis as any).__pensionFiles = [];
 const confirmed = { ...namedSavedState, regimePrev: 'migrado' as const, regimePrevConfirmacao: 'confirmado' as const, funprespParticipacao: 'nao' as const };
 exportToExcel(confirmed, rows, null);
 exportToPDF(confirmed, rows, null);
 const [xlsx, pdf] = await Promise.all((globalThis as any).__pensionFiles.map((file: any) => file.blob.arrayBuffer()));
 const confirmedSheet = readXlsxWorkbook(xlsx).Sheets.Contracheque;
 assert.ok(confirmedSheet.some(([k, v]) => k === 'Regime previdenciário' && v === 'RPPS limitado ao teto do RGPS (confirmado)'));
 assert.ok(confirmedSheet.some(([, v]) => v === 'Regime previdenciário: RPPS limitado ao teto do RGPS (confirmado). Funpresp não incluída.'));
 const confirmedPdf = new TextDecoder('latin1').decode(pdf);
 assert.equal(confirmedPdf.match(/RPPS limitado ao teto do RGPS \\\(confirmado\\\)/g)?.length, 2, 'cabeçalho e linha do líquido');
 assert.ok(contracheque.some(([k, v]) => k === 'Dependentes (IR)' && v === '2'));

 (globalThis as any).__pensionFiles = [];
 exportToPDF({ ...state, nome: '', cargo: 'analista', padrao: 'A1', funcao: '0', dependentes: 0 }, rows, careerConfig);
 const careerPdf = new TextDecoder('latin1').decode(await (globalThis as any).__pensionFiles[0].blob.arrayBuffer());
 assert.equal((careerPdf.match(/\/Type \/Page\b/g) || []).length, 1);
 assert.equal(careerPdf.includes('SERVIDOR SIMULADO'), false);
 assert.match(careerPdf, /Justi.*Militar da Uni/);
 assert.match(careerPdf, /Analista Judici.*A1/);
 assert.match(careerPdf, /Sem fun/);
 assert.match(careerPdf, /Dependentes \\\(IR\\\): 0/);

 const exclusiveFields = buildPayslipHeaderFields(
  { ...INITIAL_STATE, nome: 'Carlos', funcao: 'cj3', commissionProfile: { kind: 'exclusive_cj' }, dependentes: 1 },
  careerConfig,
 );
 assert.deepEqual(exclusiveFields, [
  ['Órgão', 'Justiça Militar da União'],
  ['Servidor', 'Carlos'],
  ['Vínculo', 'Cargo em comissão sem vínculo efetivo'],
  ['Função / CJ', 'CJ3'],
  ['Regime previdenciário', 'RGPS (INSS)'],
  ['Dependentes (IR)', '1'],
 ]);

 const externalRppsFields = buildPayslipHeaderFields(
  {
   ...INITIAL_STATE,
   nome: '',
   funcao: 'cj2',
   commissionProfile: { kind: 'external', pensionRegime: 'rpps' },
   dependentes: 0,
  },
  careerConfig,
 );
 assert.deepEqual(externalRppsFields, [
  ['Órgão', 'Justiça Militar da União'],
  ['Vínculo', 'Cargo efetivo ou emprego público fora do PJU'],
  ['Função / CJ', 'CJ2'],
  ['Regime previdenciário', 'RPPS'],
  ['Dependentes (IR)', '0'],
 ]);
});
