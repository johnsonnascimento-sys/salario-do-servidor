// Exercise the real PDF/XLSX generators. Only the browser download sink is
// replaced, so this checks the produced bytes rather than a click or filename.
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { createServer } from 'vite';

function decodeXmlEntities(text) {
    return text
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, '&');
}

function colRefToIndex(colRef) {
    let idx = 0;
    for (const ch of colRef) {
        idx = idx * 26 + (ch.charCodeAt(0) - 64);
    }
    return idx - 1;
}

function parseWorksheetRows(xml) {
    const rows = [];
    const rowRe = /<row r="(\d+)">([\s\S]*?)<\/row>/g;
    let rowMatch;
    while ((rowMatch = rowRe.exec(xml)) !== null) {
        const row = [];
        const cellRe = /<c r="([A-Z]+)\d+"([^>]*)>([\s\S]*?)<\/c>/g;
        let cellMatch;
        while ((cellMatch = cellRe.exec(rowMatch[2])) !== null) {
            const colIdx = colRefToIndex(cellMatch[1]);
            const attrs = cellMatch[2];
            const inner = cellMatch[3];
            if (/t="inlineStr"/.test(attrs)) {
                const tMatch = inner.match(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/);
                row[colIdx] = tMatch ? decodeXmlEntities(tMatch[1]) : '';
            } else if (/t="n"/.test(attrs)) {
                const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/);
                row[colIdx] = vMatch ? Number(vMatch[1]) : NaN;
            }
        }
        rows.push(row);
    }
    return rows;
}

function readXlsxWorkbook(bytes) {
    const entries = unzipSync(bytes);
    const workbookXml = strFromU8(entries['xl/workbook.xml']);
    const SheetNames = [];
    const Sheets = {};
    const sheetRe = /<sheet name="([^"]+)" sheetId="(\d+)"/g;
    let match;
    let index = 1;
    while ((match = sheetRe.exec(workbookXml)) !== null) {
        const name = decodeXmlEntities(match[1]);
        const sheetXml = strFromU8(entries[`xl/worksheets/sheet${index}.xml`]);
        SheetNames.push(name);
        Sheets[name] = parseWorksheetRows(sheetXml);
        index += 1;
    }
    return { SheetNames, Sheets };
}

const downloads = [];
globalThis.__exportFilesTest = (blob, filename) => downloads.push({ blob, filename });
const server = await createServer({ configFile: false,
    ssr: { noExternal: ['file-saver'] },
    server: { middlewareMode: true }, appType: 'custom',
    plugins: [{
        name: 'capture-download-blobs', enforce: 'pre',
        resolveId(source) { if (source === 'file-saver') return '\0capture-download-blobs'; },
        load(id) { if (id === '\0capture-download-blobs') return 'export const saveAs = (blob, filename) => globalThis.__exportFilesTest(blob, filename);'; }
    }]
});
try {
    const { INITIAL_STATE } = await server.ssrLoadModule('/src/types.ts');
    const { exportToPDF, exportToExcel } = await server.ssrLoadModule('/src/services/exportService.ts');
    const { AgencyCalculationEngine } = await server.ssrLoadModule('/src/services/agency/engine/AgencyCalculationEngine.ts');
    const { mapStateToAgencyParams } = await server.ssrLoadModule('/src/services/agency/adapters/stateToParams.ts');
    const { calculateMonthlyPensionContext } = await server.ssrLoadModule('/src/services/agency/engine/modules/pensionContext.ts');
    const { mapCalculationResult } = await server.ssrLoadModule('/src/utils/mapCalculationResult.ts');
    const { buildCalculatorResultRows } = await server.ssrLoadModule('/src/utils/calculatorResultRows.ts');
    const { buildCalculatorSnapshot, hydrateCalculatorState } = await server.ssrLoadModule('/src/utils/calculatorState.ts');
    const { getPayrollTotals } = await server.ssrLoadModule('/src/utils/payrollPresentation.ts');

    // JMU, novembro de 2026: recorte das rubricas mensais, sem 13º ou descontos pessoais.
    const monthly = { ...INITIAL_STATE, nome: '', mesRef: 'NOVEMBRO', anoRef: 2026,
        cargo: 'teste', padrao: 'A1', funcao: 'fc1', periodo: 1, tabelaPSS: '2026', tabelaIR: '2026',
        regimePrev: 'antigo', dependentes: 2, pssSobreFC: false,
        aqTituloVR: 1, aqTreinoVR: 0.4, vpni_lei: 771.55 };
    const pssRanges = [
        [0, 1621, 0.075], [1621.01, 2902.84, 0.09], [2902.85, 4354.27, 0.12],
        [4354.28, 8475.55, 0.14], [8475.56, 14514.30, 0.145], [14514.31, 29028.58, 0.165],
    ];
    const monthlyConfig = { orgSlug: 'jmu', powerName: 'PJU',
        bases: { salario: { teste: { A1: 6116.55 } }, funcoes: { fc1: 2498.33, cj1: 771.55 } },
        careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
        payrollRules: { gajRate: 1.4, vrRateOnCj1: 1, irrfTopRate: 0.275 },
        historico_pss: { 2026: { teto_rgps: 8475.55,
            faixas: pssRanges.map(([min, max, rate]) => ({ min, max, rate })) } },
        historico_ir: { 2026: 908.73 }, historico_ir_brackets: { 2026: [
            { min: 0, max: 2428.80, rate: 0, deduction: 0 },
            { min: 2428.81, max: 2826.65, rate: 0.075, deduction: 182.16 },
            { min: 2826.66, max: 3751.05, rate: 0.15, deduction: 394.16 },
            { min: 3751.06, max: 4664.68, rate: 0.225, deduction: 675.49 },
            { min: 4664.69, max: Infinity, rate: 0.275, deduction: 908.73 },
        ] },
        values: { deducao_dep: 189.59, cj1_integral_base: 771.55 },
    };
    const params = { ...mapStateToAgencyParams(monthly, 'jmu', monthlyConfig), auxAlimentacao: 1860.51 };
    const pension = await calculateMonthlyPensionContext(params);
    const cents = value => Math.round(value * 100);
    assert.equal(cents(pension.baseRppsIntegral), 1622282);
    const calculated = await new AgencyCalculationEngine().calculateTotal(params);
    assert.equal(calculated.breakdown.pss, 2145.61);
    assert.equal(calculated.breakdown.irrf, 3630.14);
    const mapped = mapCalculationResult(calculated);
    const presented = { ...monthly, ...mapped };
    const { resultRows: monthlyRows } = buildCalculatorResultRows(presented, monthlyConfig, 'jmu');
    const { totalGross, payrollDebits, totalNet } = getPayrollTotals(presented, monthlyRows);
    assert.deepEqual([totalGross, payrollDebits, totalNet], [20890.28, 5775.75, 15114.53]);
    assert.equal(calculated.netSalary, totalNet);
    assert.equal(calculated.totalDeductions, payrollDebits);
    assert.equal(calculated.totalGross, totalGross);
    const monthlyTotals = { totalBruto: totalGross, totalDescontos: payrollDebits, liquido: totalNet };
    const savedMonthly = JSON.parse(JSON.stringify({
        calculator_state: buildCalculatorSnapshot(monthly, { ...mapped, ...monthlyTotals }),
        result_rows: monthlyRows,
        total_bruto: totalGross, total_descontos: payrollDebits, liquido: totalNet,
    }));
    const reopened = hydrateCalculatorState(savedMonthly.calculator_state, savedMonthly.result_rows);
    const reopenedTotals = getPayrollTotals(reopened, savedMonthly.result_rows);
    assert.deepEqual([reopenedTotals.totalGross, reopenedTotals.payrollDebits, reopenedTotals.totalNet],
        [totalGross, payrollDebits, totalNet]);
    const regressionStart = downloads.length;
    const exportState = { ...reopened, totalBruto: savedMonthly.total_bruto,
        totalDescontos: savedMonthly.total_descontos, liquido: savedMonthly.liquido };
    exportToPDF(exportState, savedMonthly.result_rows, monthlyConfig);
    exportToExcel(exportState, savedMonthly.result_rows, monthlyConfig);
    const regressionPdf = Buffer.from(await downloads[regressionStart].blob.arrayBuffer()).toString('latin1');
    for (const amount of ['2.145,61', '3.630,14', '20.890,28', '5.775,75', '15.114,53']) {
        assert(regressionPdf.includes(amount), `JMU PDF missing ${amount}`);
    }
    const regressionXlsx = readXlsxWorkbook(new Uint8Array(await downloads[regressionStart + 1].blob.arrayBuffer()));
    const regressionRows = regressionXlsx.Sheets.Contracheque;
    assert(regressionRows.some(row => row[1] === 'TOTAL' && row[2] === totalGross && row[3] === payrollDebits));
    assert(regressionRows.some(row => row[1] === 'LÍQUIDO' && row[3] === totalNet));
    assert(regressionRows.some(row => row[3] === 2145.61));
    assert(regressionRows.some(row => row[3] === 3630.14));
    downloads.splice(regressionStart);

    const reconciliationCases = [
        ['RPPS limitado e frações por rubrica', { regimePrev: 'rpc', emprestimos: 12.005, planoSaude: 15.005,
            rubricasExtras: [{ id: 'c1', descricao: 'Crédito A', tipo: 'C', valor: 10.005 },
                { id: 'c2', descricao: 'Crédito B', tipo: 'C', valor: 11.005 },
                { id: 'd1', descricao: 'Desconto A', tipo: 'D', valor: 1.005 },
                { id: 'd2', descricao: 'Desconto B', tipo: 'D', valor: 2.005 }] }],
        ['férias e 13º', { manualFerias: true, ferias1_3: 1890.57, manualAdiant13: true,
            adiant13Venc: 1010.13, adiant13FC: 202.71 }],
        ['diárias separadas', { diariasQtd: 1, diariasMeiaQtd: 1, diariasDescontarAlimentacao: false,
            diariasDescontarTransporte: false }],
    ];
    for (const [label, patch] of reconciliationCases) {
        const input = { ...monthly, ...patch };
        const config = { ...monthlyConfig, dailies: { rates: { teste: 660.13 } } };
        const result = await new AgencyCalculationEngine().calculateTotal({
            ...mapStateToAgencyParams(input, 'jmu', config), auxAlimentacao: 1860.51,
        });
        const amounts = mapCalculationResult(result);
        const effective = { ...input, ...amounts };
        const { resultRows: paymentRows } = buildCalculatorResultRows(effective, config, 'jmu');
        const saved = JSON.parse(JSON.stringify({
            snapshot: buildCalculatorSnapshot(input, amounts), rows: paymentRows,
            totalBruto: amounts.totalBruto, totalDescontos: amounts.totalDescontos, liquido: amounts.liquido,
        }));
        const hydrated = hydrateCalculatorState(saved.snapshot, saved.rows);
        const totals = getPayrollTotals(hydrated, saved.rows);
        assert.deepEqual([saved.totalBruto, saved.totalDescontos, saved.liquido],
            [totals.totalGross, totals.payrollDebits, totals.totalNet], label);
        if (patch.regimePrev) assert.equal(result.breakdown.pss, 988.09);
        if (patch.manualFerias) {
            assert(result.breakdown.feriasConstitucional > 0, label);
            assert(result.breakdown.gratificacaoNatalina > 0, label);
        }
        if (patch.diariasQtd) assert(totals.hasDailies && totals.dailiesNet > 0, label);
        const exportInput = { ...hydrated, totalBruto: saved.totalBruto, totalDescontos: saved.totalDescontos, liquido: saved.liquido };
        exportToPDF(exportInput, saved.rows, config);
        exportToExcel(exportInput, saved.rows, config);
        const pdfText = Buffer.from(await downloads[0].blob.arrayBuffer()).toString('latin1');
        const workbook = readXlsxWorkbook(new Uint8Array(await downloads[1].blob.arrayBuffer()));
        const brl = value => value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        for (const amount of [totals.payrollCredits, totals.payrollDebits, totals.totalNet]) {
            assert(pdfText.includes(brl(amount)), `${label}: PDF sem ${amount}`);
        }
        assert(workbook.Sheets.Contracheque.some(row => row[1] === (totals.hasDailies ? 'TOTAL CONTRACHEQUE' : 'TOTAL') &&
            row[2] === totals.payrollCredits && row[3] === totals.payrollDebits), label);
        assert(workbook.Sheets.Contracheque.some(row => row[1] === 'LÍQUIDO' && row[3] === totals.totalNet), label);
        downloads.splice(0);
    }
    const state = { ...INITIAL_STATE, nome: 'VALIDACAO DE EXPORTACAO', mesRef: 'NOVEMBRO', anoRef: 2026,
        totalBruto: 1350, totalDescontos: 125, liquido: 1225,
        observacoes: 'AÇÃO & PREVIDÊNCIA <13º> "REFERÊNCIA"',
        occupationalPayMemory: { status: 'ready', code: 'insalubridade', modality: 'medium', amount: 300,
            label: 'ADICIONAL DE INSALUBRIDADE', link: 'external', tax: 'mensal', competence: '2026-11',
            inputBase: 12000, incomeTaxSource: 'Fonte IR teste', irMensal: 60,
            months: [{ competence: '2026-11', percentage: 10, base: 3000, amount: 300,
                federalSource: 'Fonte federal teste', cjfSource: 'Fonte CJF teste', pssSource: 'Fonte PSS teste',
                salaryReference: { amount: 3000, source: 'Fonte C13 teste' } }] },
        geccMemory: { status: 'ready', amount: 650.10, warnings: ['Limite anual GECC'], entries: [{
            activityLabel: 'INSTRUTORIA TESTE', educationLevelLabel: 'Mestrado', competence: '2026-11', hours: 1,
            planningPercent: 0, planningHours: 0, payableHours: 1, referenceAmount: 32504.91, percent: 2,
            hourValue: 650.0982, amount: 650.10, ruleSource: 'Fonte GECC 31', referenceSource: 'Fonte referencia 3887' }] },
        transporteIndenizacaoAtivo: true, transporteIndenizacaoMemory: { transitionWarning: 'ALERTA TESTE DE VIGENCIA' },
        irEaMemory: { status: 'ready', mesPagamento: '2026-11', competencias: ['2024-01', '2024-02'], meses: 2,
            tabela: 'Tabela documentada', baseBruta: 10000, deducoes: 1000, baseCalculo: 9000,
            impostoAntesReducao: 125, reducao: 0, imposto: 125,
            ajustesBaseDocumentados: [{ valor: 1000, descricao: 'Despesa documentada', fundamento: 'Documento EA 123' }], avisos: [] } };
    const rows = [
        { type: 'C', label: 'CREDITO TESTE', value: 1100 },
        { type: 'D', label: 'DESCONTO TESTE', value: 100 },
        { type: 'C', label: 'DIARIAS TESTE', value: 250 },
        { type: 'D', label: 'RESTITUICAO AUX. ALIM. (DIARIAS)', value: 25 },
    ];
    exportToPDF(state, rows, null);
    exportToExcel(state, rows, null);
    assert.equal(downloads.length, 2);
    const pdf = downloads.find(file => file.filename.endsWith('.pdf'));
    const excel = downloads.find(file => file.filename.endsWith('.xlsx'));
    assert(pdf && excel, 'Both download callbacks must receive a file.');
    const pdfBytes = Buffer.from(await pdf.blob.arrayBuffer());
    assert(pdfBytes.subarray(0, 5).equals(Buffer.from('%PDF-')));
    assert(pdfBytes.length > 1000);
    const pdfContent = pdfBytes.toString('latin1');
    for (const content of ['CREDITO TESTE', 'DESCONTO TESTE', 'DIARIAS TESTE',
        'RESTITUICAO AUX. ALIM.', 'VALIDACAO DE EXPORTACAO', '1.225,00']) {
        assert(pdfContent.includes(content), `PDF missing ${content}`);
    }
    assert(pdfContent.includes('ALERTA TESTE DE VIGENCIA'), 'PDF preserves transition warning');
    assert(pdfContent.includes('2024-01, 2024-02'), 'PDF preserves original EA months');
    assert(pdfContent.includes('Documento EA 123'), 'PDF preserves documented deduction');
    assert(pdfContent.includes('INSTRUTORIA TESTE') && pdfContent.includes('Fonte GECC 31'), 'PDF preserves GECC memory');
    assert(pdfContent.includes('ADICIONAL DE INSALUBRIDADE') && pdfContent.includes('Fonte C13 teste'));
    assert(pdfContent.includes('%%EOF'), 'PDF must have a complete trailer.');
    assert(pdfContent.includes('/Count '), 'PDF must include multi-page catalog.');
    const excelBytes = new Uint8Array(await excel.blob.arrayBuffer());
    const workbook = readXlsxWorkbook(excelBytes);
    const occupationalCells = workbook.Sheets['Memória Insalubridade'];
    assert(occupationalCells.some(row => row[0] === 'Percentual aplicado' && row[1] === '10%'));
    assert(occupationalCells.some(row => row[0] === 'Fonte da tabela salarial' && row[1] === 'Fonte C13 teste'));
    assert(workbook.SheetNames.includes('Memória GECC'));
    const geccCells = workbook.Sheets['Memória GECC'];
    assert(geccCells.some(row => row[1]?.includes?.('INSTRUTORIA TESTE')));
    assert(geccCells.some(row => row[1] === 'Fonte referencia 3887'));
    assert(workbook.SheetNames.includes('Memória IR-EA'));
    const memoryCells = workbook.Sheets['Memória IR-EA'];
    assert(memoryCells.some(row => row[0] === 'Número de meses (NM)' && row[1] === '2'));
    assert(memoryCells.some(row => row[1]?.includes?.('Documento EA 123')));
    const cells = workbook.Sheets.Contracheque;
    assert(cells.some(row => row[0] === 'Servidor' && row[1] === 'VALIDACAO DE EXPORTACAO'));
    assert(cells.some(row => row[0] === 'Função / CJ' && row[1] === 'Sem função'));
    assert(cells.some(row => row[0] === 'Dependentes (IR)' && row[1] === '0'));
    assert(cells.some(row => row[0] === 'OBS:' && row[1] === 'AÇÃO & PREVIDÊNCIA <13º> "REFERÊNCIA"'));
    assert(cells.some(row => row[0] === 'ALERTA DE VIGÊNCIA:' && row[1] === 'ALERTA TESTE DE VIGENCIA'));
    assert(cells.some(row => row[1] === 'CREDITO TESTE' && row[2] === 1100));
    assert(cells.some(row => row[1] === 'DESCONTO TESTE' && row[3] === 100));
    assert(cells.some(row => row[1] === 'DIARIAS TESTE' && row[2] === 250));
    assert(cells.some(row => row[1] === 'RESTITUICAO AUX. ALIM. (DIARIAS)' && row[3] === 25));
    assert(cells.some(row => row[1] === 'TOTAL' && row[2] === 1350 && row[3] === 125));
    assert(cells.some(row => row[1] === 'LÍQUIDO' && row[3] === 1225));
    const { thirteenthPaymentRows } = await server.ssrLoadModule('/src/utils/thirteenthPresentation.ts');
    const unified = { ...INITIAL_STATE, mesRef: 'NOVEMBRO', anoRef: 2026, totalBruto: 2000, totalDescontos: 1000, liquido: 1000,
        thirteenthMemory: { version: 1, firstSelected: true, secondSelected: true, firstMode: 'informado', secondMode: 'automatico',
            components: [{ id: 'vencimento', label: 'Salary demo', amount: 2000 }], groups: [], cargoTotal: 2000, functionTotal: 0, referenceTotal: 2000,
            advances: [{ id: 'demo-first', target: 'grupo:cargo', description: 'ADVANCE DEMO', amount: 1000 }],
            secondEntries: [{ id: 'demo-second', target: 'grupo:cargo', description: 'BALANCE DEMO', amount: 1000 }], firstTotal: 1000, secondTotal: 1000 } };
    const unifiedRows = thirteenthPaymentRows(unified);
    exportToPDF(unified, unifiedRows, null, { filename: 'unified-13' });
    exportToExcel(unified, unifiedRows, null, { filename: 'unified-13' });
    const auditPdf = Buffer.from(await downloads[2].blob.arrayBuffer()).toString('latin1');
    assert(auditPdf.includes('demo-first / grupo:cargo'), 'PDF retains original payment links');
    const auditWorkbook = readXlsxWorkbook(new Uint8Array(await downloads[3].blob.arrayBuffer()));
    assert(auditWorkbook.SheetNames.includes('Memória do 13º'));
    assert(!auditWorkbook.SheetNames.includes('Memória Insalubridade'));
    const auditCells = auditWorkbook.Sheets['Memória do 13º'];
    assert(auditCells.some(row => row[0] === 'Identificador / vínculo' && row[1] === 'demo-first / grupo:cargo'));
    const unifiedCells = auditWorkbook.Sheets.Contracheque;
    for (const row of unifiedRows) assert.equal(unifiedCells.filter(cell => cell[1] === row.label).length, 1);
    assert(unifiedCells.some(row => row[1] === 'TOTAL' && row[2] === 2000 && row[3] === 1000));
    const commission = { ...INITIAL_STATE, totalBruto: 1776.07, totalDescontos: 0, liquido: 1776.07,
        commissionMemory: { profile: 'external', functionCode: 'fc3', option: 'fc', tableAmount: 1776.07, paidAmount: 1776.07,
            originRemuneration: 0, payment: 'origin', regime: 'rpps', competence: '2026-07', source: 'Lei 11.416/2006' },
        commissionIncomeTax: [{ tipo: 'mensal', base: 1168.87, simplified: true, deduction: 607.20, reduction: 0,
            amount: 0, source: 'Tabela oficial de IRRF 2026' }] };
    const commissionRows = [{ type: 'C', label: 'FUNCAO COMISSIONADA - FC3', value: 1776.07 }];
    exportToPDF(commission, commissionRows, null, { filename: 'commission' });
    exportToExcel(commission, commissionRows, null, { filename: 'commission' });
    const commissionPdf = Buffer.from(await downloads[4].blob.arrayBuffer()).toString('latin1');
    assert(commissionPdf.includes('FUNCAO COMISSIONADA - FC3'));
    assert(commissionPdf.includes('Lei 11.416/2006'));
    const commissionWorkbook = readXlsxWorkbook(new Uint8Array(await downloads[5].blob.arrayBuffer()));
    const commissionAudit = commissionWorkbook.Sheets['Memória de CJ-FC'];
    assert(commissionAudit.some(row => row[0] === 'Pagador da remuneração de origem' && row[1] === 'Órgão de origem'));
    assert(commissionAudit.some(row => row[1] === 'Tabela oficial de IRRF 2026'));
    const commissionPayroll = commissionWorkbook.Sheets.Contracheque;
    assert(commissionPayroll.some(row => row[1] === 'LÍQUIDO' && row[3] === 1776.07));
    console.log('Unified thirteenth PDF/XLSX audit memory, unique entries, links and totals verified.');
    const liveState = { ...INITIAL_STATE, totalBruto: 12155.58, totalDescontos: 2744.53, liquido: 9411.05, diariasValorTotal: 225 };
    const liveRows = [
        { type: 'C', label: 'VENCIMENTO', value: 4195.86 },
        { type: 'C', label: 'GAJ', value: 5874.21 },
        { type: 'C', label: 'AUXÍLIO-ALIMENTAÇÃO', value: 1860.51 },
        { type: 'D', label: 'PSS', value: 1219.29 },
        { type: 'D', label: 'IR', value: 1525.24 },
        ...rows.slice(2).map(row => ({ ...row, paymentGroup: 'dailies' })),
    ];
    const savedRows = JSON.parse(JSON.stringify(liveRows));
    const liveStart = downloads.length;
    exportToPDF(liveState, liveRows, null);
    exportToExcel(liveState, savedRows, null);
    const livePdf = Buffer.from(await downloads[liveStart].blob.arrayBuffer()).toString('latin1');
    assert(livePdf.includes('TOTAL CONTRACHEQUE') && livePdf.includes('LÍQUIDO DO CONTRACHEQUE'));
    assert(livePdf.includes('TOTAL DIÁRIAS') && livePdf.includes('DIÁRIAS LÍQUIDAS'));
    assert(livePdf.includes('9.186,05') && livePdf.includes('225,00') && livePdf.includes('9.411,05'));
    const liveWorkbook = readXlsxWorkbook(new Uint8Array(await downloads[liveStart + 1].blob.arrayBuffer()));
    const liveCells = liveWorkbook.Sheets.Contracheque;
    assert(liveCells.some(row => row[1] === 'TOTAL CONTRACHEQUE' && row[2] === 11930.58 && row[3] === 2744.53));
    assert(liveCells.some(row => row[1] === 'LÍQUIDO DO CONTRACHEQUE' && row[3] === 9186.05));
    assert(liveCells.some(row => row[1] === 'TOTAL DIÁRIAS' && row[2] === 250 && row[3] === 25));
    assert(liveCells.some(row => row[1] === 'DIÁRIAS LÍQUIDAS' && row[3] === 225));
    assert(liveCells.some(row => row[1] === 'LÍQUIDO' && row[3] === 9411.05));
    console.log(`Export generators passed: PDF ${pdfBytes.length} bytes; XLSX ${excelBytes.length} bytes; credits, debits and totals verified.`);
} finally {
    delete globalThis.__exportFilesTest;
    await server.close();
}
