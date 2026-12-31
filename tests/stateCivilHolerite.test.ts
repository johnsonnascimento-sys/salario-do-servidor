import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mapStateCivilStateToParams, stateCivilParcelsOf } from '../src/services/agency/adapters/stateCivilStateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { exportToExcel, exportToPDF } from '../src/services/exportService';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import type { StateCivilInputs } from '../src/types/stateCivilPayroll';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { buildCalculatorSnapshot, hydrateCalculatorState } from '../src/utils/calculatorState';
import { formatCurrency } from '../src/utils/calculations';
import { buildPayslipHeaderFields } from '../src/utils/exportHeader';
import { mapCalculationResult } from '../src/utils/mapCalculationResult';
import { extractSavedMilitarySnapshotView } from '../src/utils/militarySnapshot';
import { sanitizeStateForOrgSwitch } from '../src/utils/orgSwitchSanitizer';
import { isSavedStatePayrollActive, recalculatedNotice, savedStateCivilNotice } from '../src/utils/stateCivilSnapshot';
import { statePayrollAudit } from '../src/utils/statePayrollAuditRows';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';
import { readXlsxWorkbook } from './helpers/readXlsxWorkbook';

const read = (path: string) => readFileSync(path, 'utf8');
const config = stateCivilCourtConfig(read);
const engine = new AgencyCalculationEngine();
const OFICIAL: StateCivilInputs = {
    situation: 'efetivo', positionId: 'oficial_de_justica', workplace: 'geral', step: 'A',
    limitedToRgpsCeiling: true, complementaryPercent: 7.5, healthContributes: true, age: 40, beneficiaryAges: [35, 60], aggregateAges: [70],
};

/** Calcula, monta as linhas e grava como a página faz ao salvar. */
async function save(inputs: StateCivilInputs, patch: Partial<CalculatorState> = {}, courtConfig: CourtConfig = config) {
    const form: CalculatorState = { ...INITIAL_STATE, anoRef: 2026, mesRef: 'DEZEMBRO', dependentes: 1, observacoes: 'conferir', stateCivil: inputs, ...patch };
    const calculated = mapCalculationResult(await engine.calculateTotal(mapStateCivilStateToParams(form, 'tjsp', courtConfig)) as any) as any;
    const state: CalculatorState = { ...form, ...calculated };
    const { resultRows, dailiesResultRows } = buildCalculatorResultRows(state, courtConfig, 'tjsp');
    assert.deepEqual(dailiesResultRows, []);
    const saved = JSON.parse(JSON.stringify({
        calculator_state: buildCalculatorSnapshot(form, calculated), result_rows: resultRows,
        liquido: state.liquido, total_bruto: state.totalBruto, total_descontos: state.totalDescontos,
    }));
    return { state, resultRows, saved };
}
type Saved = Awaited<ReturnType<typeof save>>['saved'];
const reopen = (saved: Saved) => extractSavedMilitarySnapshotView(saved.calculator_state, saved.result_rows, {
    liquido: saved.liquido, totalBruto: saved.total_bruto, totalDescontos: saved.total_descontos,
});
const cents = (value: number) => Math.round(value * 100);
const sum = (rows: { type: string; value: number }[], type: string) => rows.filter(row => row.type === type).reduce((total, row) => total + cents(row.value), 0);

async function files(state: Partial<CalculatorState>, rows: any[], courtConfig: CourtConfig | null, orgName?: string) {
    const captured: { blob: Blob; name: string }[] = (globalThis as any).__stateCivilFiles;
    captured.length = 0;
    exportToPDF(state as CalculatorState, rows, courtConfig, { orgName });
    exportToExcel(state as CalculatorState, rows, courtConfig, { orgName });
    const [pdf, excel] = captured;
    return {
        pdf: new TextDecoder('latin1').decode(await pdf.blob.arrayBuffer()),
        workbook: readXlsxWorkbook(await excel.blob.arrayBuffer()),
    };
}

test('o contracheque salvo guarda respostas, linhas, memória e pendências, sem duplicar valores calculados', async () => {
    const { state, resultRows, saved } = await save(OFICIAL);
    assert.deepEqual(saved.calculator_state.stateCivil, OFICIAL);
    assert.deepEqual(saved.calculator_state.stateCivilMemory, JSON.parse(JSON.stringify(state.stateCivilMemory)));
    assert.ok(saved.calculator_state.stateCivilMemory.pendencies.length > 0);
    assert.equal(saved.calculator_state.militaryMemory, undefined);
    assert.equal(saved.calculator_state.vencimento, undefined);
    assert.deepEqual([sum(resultRows, 'C'), sum(resultRows, 'D')], [cents(state.totalBruto), cents(state.totalDescontos)]);
    assert.equal(sum(resultRows, 'C') - sum(resultRows, 'D'), cents(state.liquido));
    // Órgão federal e PMESP não ganham o campo.
    assert.equal('stateCivilMemory' in buildCalculatorSnapshot(INITIAL_STATE, INITIAL_STATE as any), false);
});

test('reabre com as mesmas linhas, totais e memória mesmo depois de a configuração mudar', async () => {
    const { resultRows, saved, state } = await save(OFICIAL);
    const changed = stateCivilCourtConfig(read, raw => {
        raw.state_civil_positions.versions[0].positions.find((item: any) => item.id === OFICIAL.positionId).retej_percent = 50;
        for (const rubric of raw.state_civil_payroll_rules.rubrics) rubric.label = `${rubric.label} (novo)`;
    });
    const view = reopen(saved);
    assert.ok(isSavedStatePayrollActive(view, view.state, changed));
    assert.deepEqual(view.resultRows, resultRows);
    assert.deepEqual(view.totals, { liquido: state.liquido, totalBruto: state.totalBruto, totalDescontos: state.totalDescontos });
    assert.deepEqual(view.state.stateCivilMemory, saved.calculator_state.stateCivilMemory);
    // A tela mostra as parcelas salvas, não as da configuração nova.
    assert.deepEqual(stateCivilParcelsOf(view.state, changed, view.state.stateCivilMemory).map(item => item.amount), state.stateCivilMemory!.parcels.map(item => item.amount));
    // Recalcular pela configuração nova daria outro valor: é o que o congelamento evita.
    const live = await save(OFICIAL, {}, changed);
    assert.notEqual(live.state.liquido, view.totals.liquido);
});

test('adicionais: o salvo reabre igual, com título, tempo e opções, e os arquivos trazem a conta', async () => {
    const inputs: StateCivilInputs = {
        ...OFICIAL, step: 'R', qualification: { title: 'especializacao', includesRetej: false, parcels: { pesquisador: true } },
        serviceTime: { mode: 'admission', admissionDate: '2006-12-01', interruptionDays: null }, gratifications: ['pesquisador'],
        hazardPay: { degree: 'maximo' }, incorporatedAmount: 321.09,
    };
    const { state, resultRows, saved } = await save(inputs);
    const view = reopen(saved);
    assert.deepEqual(view.state.stateCivil, JSON.parse(JSON.stringify(inputs)));
    assert.deepEqual(view.resultRows, resultRows);
    assert.deepEqual(view.state.stateCivilMemory, JSON.parse(JSON.stringify(state.stateCivilMemory)));
    assert.equal(sum(resultRows, 'C') - sum(resultRows, 'D'), cents(state.liquido));
    // Rubricas com nomes diferentes: nenhuma linha some por ter o mesmo rótulo de outra.
    assert.equal(new Set(resultRows.map(row => row.label)).size, resultRows.length);
    const { workbook } = await files(view.state, saved.result_rows, null, 'TJSP');
    const memory = workbook.Sheets['Memória da folha'].map((cells: any[]) => cells.join(' | ')).join('\n');
    for (const text of ['Título do AQ | Especialização, 10%. Parcelas da tabela no grau A.', '4 quinquênios completos, com sexta-parte. Ingresso em 01/12/2006.',
        'Código de folha 009.825', 'Código de folha 009.823', '1/6 de', 'Valor informado por você = ', 'nenhuma vantagem incide']) {
        assert.ok(memory.includes(text), text);
    }
    assert.doesNotMatch(memory, /undefined|NaN|Fonte: Décimos/);
});

test('substituição: o salvo reabre com os períodos, e os arquivos trazem a conta de cada mês', async () => {
    const { resultRows, saved } = await save({
        ...OFICIAL, substitutions: [{ id: 1, positionId: 'diretor', workplace: 'gabinete', step: '1', designated: true,
            period: { modo: 'datas', intervalos: [{ dataInicio: '2026-11-30', dataFim: '2026-12-02' }] } }],
    });
    const view = reopen(saved);
    assert.deepEqual(view.resultRows, resultRows);
    assert.equal(view.state.stateCivil?.substitutions?.[0].period.intervalos?.[0].dataFim, '2026-12-02');
    assert.equal(view.state.stateCivil?.substitutions?.[0].designated, true);
    assert.ok(resultRows.some(row => row.label === 'Designação em substituição' && row.type === 'C'));
    const { workbook } = await files(view.state, saved.result_rows, null, 'TJSP');
    const memory = workbook.Sheets['Memória da folha'].map((cells: any[]) => cells.join(' | ')).join('\n');
    for (const text of ['Código de folha 011.001, 011.002', 'em 11/2026: 1 dia (30/11/2026)', 'em 12/2026: 2 dias (01/12/2026 a 02/12/2026)', '÷ 30 × 2 dias (12/2026)']) {
        assert.ok(memory.includes(text), text);
    }
    assert.doesNotMatch(memory, /undefined|NaN/);
});

test('13º: o salvo reabre com respostas, linhas e imposto próprios, e os arquivos trazem a conta', async () => {
    const { state, resultRows, saved } = await save({
        ...OFICIAL, hazardPay: { degree: 'medio' },
        thirteenth: { part: 'acerto', fullYear: false, startDate: '2026-03-10', advanceReceived: 1000, averages: { insalubridade: { months: 4 } } },
    });
    const view = reopen(saved);
    assert.deepEqual(view.resultRows, resultRows);
    assert.deepEqual(view.state.stateCivilMemory, JSON.parse(JSON.stringify(state.stateCivilMemory)));
    assert.equal(view.state.stateCivil?.thirteenth?.startDate, '2026-03-10');
    assert.equal(view.state.incomeTaxMemory?.thirteenth?.impostoRetido, resultRows.find(row => row.label === 'IRRF (13º)')!.value);
    assert.equal(new Set(resultRows.map(row => row.label)).size, resultRows.length);
    assert.equal(sum(resultRows, 'C') - sum(resultRows, 'D'), cents(state.liquido));
    const { workbook } = await files(view.state, saved.result_rows, null, 'TJSP');
    const memory = workbook.Sheets['Memória da folha'].map((cells: any[]) => cells.join(' | ')).join('\n');
    for (const text of ['10 avos de 12', '4 × R$ 392,81 ÷ 12', 'Bases próprias, fora das do mês', 'Abatida uma vez', 'SP-PREVCOM incide sobre o 13º']) {
        assert.ok(memory.replace(/\u00a0/g, ' ').includes(text), text);
    }
    assert.doesNotMatch(memory, /undefined|NaN/);
});

test('terço e abono: o salvo reabre com as respostas, e os arquivos trazem a conta', async () => {
    const { state, resultRows, saved } = await save({
        ...OFICIAL, permanence: {}, vacation: { option: 'proporcional', entitledDays: 30, period: 2, days: 18, previousDays: 12, pension: true },
    });
    const view = reopen(saved);
    assert.deepEqual(view.resultRows, resultRows);
    assert.deepEqual(view.state.stateCivilMemory, JSON.parse(JSON.stringify(state.stateCivilMemory)));
    assert.equal(view.state.stateCivil?.vacation?.previousDays, 12);
    assert.ok(resultRows.some(row => row.label === 'Terço de férias' && row.type === 'C'));
    assert.equal(sum(resultRows, 'C') - sum(resultRows, 'D'), cents(state.liquido));
    const { workbook } = await files(view.state, saved.result_rows, null, 'TJSP');
    const memory = workbook.Sheets['Memória da folha'].map((cells: any[]) => cells.join(' | ')).join('\n').replace(/\u00a0/g, ' ');
    for (const text of ['× 18 ÷ 30 dias ÷ 3', 'proporcional ao 2º período', 'já descontados no mês', '100% de R$']) assert.ok(memory.includes(text), text);
    assert.doesNotMatch(memory, /undefined|NaN/);
});

test('pensão e licença-prêmio: o salvo reabre com as respostas, e os arquivos trazem a base', async () => {
    const { state, resultRows, saved } = await save({
        ...OFICIAL, alimony: { mode: 'percentual', percent: 20, amount: 0, hasLegalTitle: true, included: { iamspe: true } },
        leaveCash: { licenca_premio: { days: 6, serviceNeed: false } },
    });
    const view = reopen(saved);
    assert.deepEqual(view.resultRows, resultRows);
    assert.deepEqual(view.state.stateCivilMemory, JSON.parse(JSON.stringify(state.stateCivilMemory)));
    assert.equal(view.state.stateCivil?.alimony?.included?.iamspe, true);
    for (const [label, type] of [['Licença-prêmio em dinheiro', 'C'], ['IRRF (licença-prêmio)', 'D'], ['Pensão alimentícia', 'D']]) {
        assert.ok(resultRows.some(row => row.label === label && row.type === type), label);
    }
    assert.equal(sum(resultRows, 'C') - sum(resultRows, 'D'), cents(state.liquido));
    const { workbook } = await files(view.state, saved.result_rows, null, 'TJSP');
    const memory = workbook.Sheets['Memória da folha'].map((cells: any[]) => cells.join(' | ')).join('\n').replace(/\u00a0/g, ' ');
    for (const text of ['× 6 ÷ 30 dias', 'Abatimentos: ', '× 20% =', 'já descontados no mês', 'Entra nas deduções legais']) assert.ok(memory.includes(text), text);
    assert.doesNotMatch(memory, /undefined|NaN/);
});

test('o congelamento vale só para a folha que gerou o contracheque', async () => {
    const { saved } = await save(OFICIAL);
    const view = reopen(saved);
    assert.equal(isSavedStatePayrollActive(null, view.state, config), false);
    assert.equal(isSavedStatePayrollActive(view, { stateCivil: undefined }, config), false);
    assert.equal(isSavedStatePayrollActive(view, view.state, { militaryPayroll: undefined, stateCivilPayroll: undefined }), false);
    assert.equal(isSavedStatePayrollActive(view, view.state, null), false);
});

test('ao editar o contracheque salvo, a tela avisa que recalculou e qual era o líquido', async () => {
    const { saved, state } = await save(OFICIAL);
    const notice = savedStateCivilNotice(reopen(saved))!;
    assert.match(notice.title, /valores são os do dia/);
    const edited = recalculatedNotice(notice)!;
    assert.match(edited.title, /recalculada pelas regras atuais/);
    assert.ok(edited.adjustments[0].includes(formatCurrency(state.liquido)));
    assert.equal(recalculatedNotice(edited), edited);
    assert.equal(recalculatedNotice(null), null);
    // Folha militar e federal: sem aviso novo.
    assert.equal(savedStateCivilNotice({ ...reopen(saved), state: { ...INITIAL_STATE } }), null);
});

test('cabeçalho traz cargo, referência, grau e lotação sem depender da configuração', async () => {
    const { saved } = await save(OFICIAL);
    const fields = Object.fromEntries(buildPayslipHeaderFields(saved.calculator_state, null, { orgName: 'TJSP' }));
    assert.deepEqual(fields, {
        'Órgão': 'TJSP', 'Situação': 'Servidor efetivo', 'Cargo': 'Oficial de Justiça', 'Referência e grau': '7-CE, grau A',
        'Lotação': 'Lotação geral', 'Previdência': 'SPPREV limitada ao teto do INSS',
        'Tabela: SPPREV': 'vigência de 01/2026 a 12/2026', 'Tabela: Teto do INSS': 'vigência de 01/2026 a 12/2026',
        'Tabela: Imposto de Renda': 'vigência desde 01/2026', 'Versão beta': 'Ainda não conferida com contracheque real', 'Dependentes (IR)': '1',
    });
    const commission = await save({ situation: 'so_comissao', positionId: 'assistente_judiciario', workplace: 'geral', step: '1', healthContributes: false });
    const header = Object.fromEntries(buildPayslipHeaderFields(commission.saved.calculator_state, null));
    assert.equal(header['Previdência'], 'INSS');
    assert.match(header['Referência e nível'], /nível 1$/);
    const named = await save({
        ...OFICIAL, positionId: 'escrevente_tecnico_judiciario', situation: 'efetivo_em_comissao', step: 'C',
        commission: { positionId: 'diretor', workplace: 'gabinete', step: '2' },
    });
    const both = Object.fromEntries(buildPayslipHeaderFields(named.saved.calculator_state, null));
    assert.deepEqual([both['Cargo efetivo'], both['Referência e grau'], both['Cargo em comissão'], both['Lotação']],
        ['Escrevente Técnico Judiciário', '5-CE, grau C', 'Diretor', 'Gabinete']);
    assert.match(both['Referência e nível'], /nível 2$/);
    assert.deepEqual(reopen(named.saved).resultRows, named.resultRows);
});

test('PDF e Excel fecham com a tela, na simulação e no contracheque salvo', async () => {
    const { state, resultRows, saved } = await save(OFICIAL);
    const stored = { ...saved.calculator_state, liquido: saved.liquido, totalBruto: saved.total_bruto, totalDescontos: saved.total_descontos };
    for (const [exported, rows, courtConfig] of [[state, resultRows, config], [stored, saved.result_rows, null]] as const) {
        const { pdf, workbook } = await files(exported, rows, courtConfig, 'TJSP');
        assert.deepEqual(workbook.SheetNames, ['Contracheque', 'Memória da folha']);
        const sheet = workbook.Sheets.Contracheque;
        for (const row of resultRows) {
            const line = sheet.find((cells: any[]) => cells[1] === row.label)!;
            assert.deepEqual([line[0], line[row.type === 'C' ? 2 : 3]], [row.type, row.value], row.label);
        }
        const total = sheet.find((cells: any[]) => cells[1] === 'TOTAL')!;
        assert.deepEqual([total[2], total[3]], [state.totalBruto, state.totalDescontos]);
        assert.equal(sheet.find((cells: any[]) => cells[1] === 'LÍQUIDO')![3], state.liquido);
        const memory = workbook.Sheets['Memória da folha'].map((cells: any[]) => cells.join(' | ')).join('\n');
        for (const text of ['Versão beta | Ainda não conferida com contracheque real', 'Competência | 12/2026', 'Aviso | ', 'Código de folha 004.856', 'Fonte: SPPREV | ', 'SP-PREVCOM']) {
            assert.ok(memory.includes(text), text);
        }
        assert.ok(sheet.some((cells: any[]) => cells.join(' | ').includes('Tabela: SPPREV | vigência de 01/2026 a 12/2026')));
        assert.equal((pdf.match(/\/Type \/Page\b/g) ?? []).length >= 2, true);
        const money = (value: number) => formatCurrency(value).replace(/^R\$\s*/, '');
        for (const text of [money(state.liquido), money(state.totalBruto), money(state.totalDescontos), 'Oficial de Justi', '7-CE', 'folha estadual', 'conferida com contracheque real']) {
            assert.ok(pdf.includes(text), text);
        }
        assert.doesNotMatch(memory, /undefined|NaN|\[object/);
    }
});

test('a memória exportada escolhe a folha pelo próprio estado', async () => {
    const { state } = await save(OFICIAL);
    assert.equal(statePayrollAudit(state)?.sheetName, 'Memória da folha');
    assert.equal(statePayrollAudit(INITIAL_STATE), null);
});

test('troca de órgão descarta o que não existe na outra folha e avisa', async () => {
    const { state } = await save(OFICIAL);
    const federal = { orgSlug: 'jmu' } as CourtConfig;
    const out = sanitizeStateForOrgSwitch(state, federal);
    assert.equal(out.nextState.stateCivil, undefined);
    assert.equal(out.nextState.stateCivilMemory, undefined);
    assert.equal(out.adjustments.filter(item => /folha estadual removidos/.test(item)).length, 1);
    assert.equal(sanitizeStateForOrgSwitch({ ...INITIAL_STATE }, federal).adjustments.length, 0);

    const back = sanitizeStateForOrgSwitch({
        ...INITIAL_STATE, mesRef: 'NOVEMBRO', anoRef: 2026, dependentes: 2, observacoes: 'nota', cargo: 'tec', padrao: 'C13',
        transporteIndenizacaoAtivo: true, transporteIndenizacaoDias: 10, military: { functionCode: 'x' } as any,
    }, config);
    assert.deepEqual([back.nextState.mesRef, back.nextState.dependentes, back.nextState.observacoes], ['NOVEMBRO', 2, 'nota']);
    assert.deepEqual([back.nextState.military, back.nextState.transporteIndenizacaoAtivo, back.nextState.cargo],
        [undefined, INITIAL_STATE.transporteIndenizacaoAtivo, INITIAL_STATE.cargo]);
    assert.match(back.adjustments[0], /Dados da folha anterior removidos/);
});

test('contracheque federal salvo continua reabrindo sem os campos da folha estadual', () => {
    const state = hydrateCalculatorState({ ...INITIAL_STATE, cargo: 'tec', padrao: 'C13' });
    assert.equal(state.stateCivil, undefined);
    assert.equal(state.stateCivilMemory, undefined);
});

test('abate-teto: o PDF e o Excel trazem a estimativa na memória, sem linha de desconto', async () => {
    const { state, resultRows, saved } = await save({ ...OFICIAL, incorporatedAmount: 45000, benefits: { workedDays: 20 } });
    assert.equal(resultRows.some(row => /teto/i.test(row.label)), false);
    assert.equal(sum(resultRows, 'C') - sum(resultRows, 'D'), cents(state.liquido));
    const view = reopen(saved);
    assert.deepEqual(view.state.stateCivilMemory!.ceiling, JSON.parse(JSON.stringify(state.stateCivilMemory!.ceiling)));
    const { pdf, workbook } = await files(view.state, saved.result_rows, null, 'TJSP');
    const memory = workbook.Sheets['Memória da folha'].map((cells: any[]) => cells.join(' | ')).join('\n');
    for (const text of ['Abate-teto constitucional (estimativa) | É uma estimativa. Nada é descontado do líquido.', '41.845,49', 'Se o abate fosse aplicado', 'O corte não foi aplicado']) {
        assert.ok(memory.includes(text), text);
    }
    assert.match(pdf, /estimativa/);
    assert.doesNotMatch(memory, /undefined|NaN|CBPM/);
});
