import { resolveOrgCapabilities } from './config/orgCapabilities';
import { thirteenthAuditRows } from '../utils/thirteenthPresentation';
import { buildIrEaAuditRows } from '../utils/irEaExport';
import { buildPensionAuditRows } from '../utils/pensionExport';
import { abateTetoAuditRows } from '../utils/abateTetoPresentation';
import { occupationalPayAuditRows } from '../utils/occupationalPayPresentation';
import { commissionAuditRows } from '../utils/commissionPresentation';
import { healthPlanAuditRows, housingAllowanceAuditRows } from '../utils/healthAndHousingExport';
import { consignableMarginAuditRows } from '../utils/consignableMarginExport';
import { statePayrollAudit } from '../utils/statePayrollAuditRows';
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { buildXlsxBytes, type XlsxCellValue, type XlsxSheetInput } from '../utils/xlsxWriter';
import { CalculatorState, CourtConfig, type TransportIndemnityMemory } from '../types';
import { formatCurrency } from '../utils/calculations';
import { formatCalendarRanges } from '../utils/calendarDaySelection';
import { buildPayslipHeaderFields, netRegimeText, pairHeaderFieldsForPdf } from '../utils/exportHeader';
import { getPayrollTotals } from '../utils/payrollPresentation';
import type { PayslipResultRow } from '../types/user';

const geccAuditRows = (state: CalculatorState): string[][] => {
    const memory = state.geccMemory;
    if (!memory || memory.status !== 'ready') return [];
    return memory.entries.flatMap((entry, index) => [
        [`Lançamento ${index + 1}`, `${entry.activityLabel} — ${entry.educationLevelLabel}`],
        ['Competência de referência da simulação', entry.competence?.split('-').reverse().join('/') ?? ''],
        ['Tributação', entry.isEA ? 'Exercícios anteriores (RRA)' : 'IR mensal'],
        ...(entry.isEA && entry.competenciasEA?.length ? [['Competências de origem para o RRA',
            [...new Set(entry.competenciasEA)].sort().map(month => month.split('-').reverse().join('/')).join(', ')]] : []),
        [entry.unitLabel ? `Quantidade (${entry.unitLabel})` : 'Horas informadas', String(entry.hours)],
        ...(entry.planningPercent > 0 ? [['Planejamento', `${entry.planningPercent}% (${entry.planningHours} horas)`]] : []),
        [entry.unitLabel ? 'Unidades remuneráveis' : 'Horas remuneráveis', String(entry.payableHours)],
        ...(entry.annualLimitHours !== undefined && entry.annualLimitHours !== entry.payableHours
            ? [['Equivalente no limite anual (h)', String(entry.annualLimitHours)]] : []),
        ['Maior vencimento básico federal', formatCurrency(entry.referenceAmount)],
        ['Percentual por hora', `${entry.percent}%`],
        ...(entry.hourValuePercent !== undefined ? [['Parcela do valor da hora na instrutoria simultânea', `${entry.hourValuePercent}%`]] : []),
        [entry.unitLabel ? 'Valor unitário' : 'Valor por hora', formatCurrency(entry.hourValue)],
        ['Valor do lançamento', formatCurrency(entry.amount)],
        ...(entry.ir !== undefined ? [['IR do lançamento', formatCurrency(entry.ir)]] : []),
        ...(entry.netAmount !== undefined ? [['Valor líquido do lançamento', formatCurrency(entry.netAmount)]] : []),
        ['Fonte da regra', entry.ruleSource],
        ['Fonte do vencimento de referência', entry.referenceSource],
    ]).concat(memory.warnings.map(warning => ['Aviso', warning]));
};

const birthAllowanceAuditRows = (state: CalculatorState): string[][] => {
    const memory = state.birthAllowanceMemory;
    if (!memory || memory.status !== 'ready' || memory.amount <= 0) return [];
    return [
        ['Competência de referência da simulação', memory.competence.split('-').reverse().join('/')],
        ['Número de nascituros / adotandos', String(memory.childrenCount)],
        ['Menor vencimento básico federal', formatCurrency(memory.referenceAmount)],
        ...(memory.childrenCount > 1 ? [['Acréscimo parto/adoção múltipla', `${memory.additionalChildPercent}% × ${memory.childrenCount - 1} (${Math.round(memory.multiplier * 100)}%)`]] : []),
        ['Valor apurado a receber', formatCurrency(memory.amount)],
        ['Incidências', 'Isento de IR, sem PSS, sem Funpresp e fora do teto remuneratório'],
        ['Fonte da regra', memory.ruleSource],
        ['Fonte do vencimento de referência', memory.referenceSource],
        ...memory.warnings.map(warning => ['Aviso', warning]),
    ];
};

const transportMonthlyRows = (months: NonNullable<TransportIndemnityMemory['months']>) => months.flatMap(month => {
    const label = (month.serviceCompetence ?? month.competence).split('-').reverse().join('/');
    return [
        ['Mês de execução do serviço', label],
        ['Datas de serviço externo', formatCalendarRanges(month.selectedRanges ?? [])],
        ['Dias informados / computados', `${month.days} / ${month.eligibleDays}`],
        ['Valor integral de referência', formatCurrency(month.fullAmount)],
        ['Divisor aplicável', String(month.divisor)],
        ['Subtotal', formatCurrency(month.amount)],
        ...(month.reference ? [['Referência', month.reference]] : []),
        ...(month.transitionWarning ? [['Alerta de vigência / efeitos', month.transitionWarning]] : []),
    ];
});

interface jsPDFWithAutoTable extends jsPDF {
    lastAutoTable?: { finalY: number };
}

const EXPORT_BRAND_NAME = import.meta.env.VITE_EXPORT_BRAND_NAME || 'SIMULADOR DE SALÁRIO';
const EXPORT_SITE_NAME = import.meta.env.VITE_EXPORT_SITE_NAME || 'Salário do Servidor';
const EXPORT_SITE_URL = import.meta.env.VITE_EXPORT_SITE_URL || 'www.salariodoservidor.com.br';

interface ExportOptions {
    filename?: string;
    includePensionMemory?: boolean;
    orgName?: string;
}

const paymentTableRows = (
    state: CalculatorState,
    rows: PayslipResultRow[],
): Array<[string, string, number | '', number | '']> => {
    const paymentRows = (items: PayslipResultRow[]): Array<[string, string, number | '', number | '']> =>
        items.map(({ label, type, value }) => [type, label, type === 'C' ? value : '', type === 'D' ? value : '']);

    const totals = getPayrollTotals(state, rows);
    if (!totals.hasDailies) {
        return [...paymentRows(rows), ['', 'TOTAL', state.totalBruto, state.totalDescontos]];
    }

    return [
        ...paymentRows(totals.payrollRows),
        ['', 'TOTAL CONTRACHEQUE', totals.payrollCredits, totals.payrollDebits],
        ['', 'LÍQUIDO DO CONTRACHEQUE', '', totals.payrollNet],
        ...paymentRows(totals.dailiesRows),
        ['', 'TOTAL DIÁRIAS', totals.dailiesCredits, totals.dailiesDebits],
        ['', 'DIÁRIAS LÍQUIDAS', '', totals.dailiesNet],
    ];
};

export const exportToPDF = (
    state: CalculatorState,
    resultRows: PayslipResultRow[],
    courtConfig: CourtConfig | null,
    options?: ExportOptions
) => {
    const doc = new jsPDF() as jsPDFWithAutoTable;

    const orgName = EXPORT_BRAND_NAME;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(37, 99, 235);
    doc.text(EXPORT_SITE_NAME, 195, 18, { align: 'right' });
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100);
    doc.text(EXPORT_SITE_URL, 195, 23, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text(orgName, 105, 25, { align: 'center' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Demonstrativo de Pagamento Simulado - Ref: ${state.mesRef}/${state.anoRef}`, 105, 34, { align: 'center' });

    const headerFields = buildPayslipHeaderFields(state, courtConfig, options);
    const headerRows = pairHeaderFieldsForPdf(headerFields);
    if (headerRows.length > 0) {
        autoTable(doc, {
            body: headerRows,
            startY: 40,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 2, textColor: [30, 30, 30], lineColor: [210, 210, 210] },
            columnStyles: {
                0: { cellWidth: 91 },
                1: { cellWidth: 91 },
            },
            margin: { left: 14, right: 14 },
        });
    }

    const tableBody = paymentTableRows(state, resultRows).map(
        ([type, label, credit, debit]) => [
            type, label, credit === '' ? '' : formatCurrency(credit), debit === '' ? '' : formatCurrency(debit),
        ],
    );

    autoTable(doc, {
        head: [['TIPO', 'RUBRICA', 'PROVENTOS', 'DESCONTOS']],
        body: tableBody,
        startY: (doc.lastAutoTable?.finalY ?? 40) + 4,
        theme: 'grid',
        headStyles: { fillColor: [220, 220, 220], textColor: [0, 0, 0], fontStyle: 'bold' },
        columnStyles: {
            0: { halign: 'center', cellWidth: 15 },
            2: { halign: 'right', textColor: [0, 100, 0] },
            3: { halign: 'right', textColor: [180, 0, 0] }
        },
        didParseCell: function (data: any) {
            if (data.section === 'body' && tableBody[data.row.index][0] === '') {
                data.cell.styles.fontStyle = 'bold';
                data.cell.styles.fillColor = [240, 240, 240];
            }
        }
    });

    const finalY = (doc.lastAutoTable?.finalY ?? 60) + 10;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`LÍQUIDO A RECEBER: ${formatCurrency(state.liquido)}`, 195, finalY, { align: 'right' });
    doc.setFontSize(8).setFont('helvetica', 'normal').text(netRegimeText(state), 195, finalY + 5, { align: 'right' });

    if (state.observacoes) {
        const splitObs = doc.splitTextToSize(`OBS: ${state.observacoes}`, 180);
        doc.text(splitObs, 14, finalY + 10);
    }

    const pageHeight = doc.internal.pageSize.height;
    doc.setFontSize(7);
    doc.setTextColor(150);
    const disclaimerText = 'AVISO LEGAL: Os dados desta simulação são meramente ilustrativos, não possuem valor legal e podem conter imprecisões. Os cálculos oficiais devem ser sempre confirmados junto à unidade de pagamento do órgão competente.';
    const splitDisclaimer = doc.splitTextToSize(disclaimerText, 180);
    doc.text(splitDisclaimer, 105, pageHeight - 15, { align: 'center' });

    const transportMemory = state.transporteIndenizacaoAtivo ? state.transporteIndenizacaoMemory : undefined;
    const transitionWarning = transportMemory?.transitionWarning;
    if (transportMemory && (transportMemory.amount > 0 || transportMemory.fullAmount > 0)) {
        const compDisplay = transportMemory.competence ? transportMemory.competence.split('-').reverse().join('/') : `${state.mesRef}/${state.anoRef}`;
        const isDual = transportMemory.serviceCompetence && transportMemory.serviceCompetence !== transportMemory.competence;
        const transportRows = [
            ['Competência da folha (pagamento)', compDisplay],
            ...(transportMemory.months?.length ? transportMonthlyRows(transportMemory.months) : [
                ...(isDual && transportMemory.serviceCompetence ? [['Mês de execução do serviço', transportMemory.serviceCompetence.split('-').reverse().join('/')]] : []),
                ['Valor integral de referência', formatCurrency(transportMemory.fullAmount)],
                ['Divisor aplicável', String(transportMemory.divisor || 'não informado')],
                ['Dias de serviço externo informados', String(transportMemory.days || 0)],
                ...(transportMemory.selectedRanges?.length ? [['Datas de serviço externo', formatCalendarRanges(transportMemory.selectedRanges)]] : []),
                ['Dias elegíveis computados', String(transportMemory.eligibleDays || 0)],
            ]),
            ['Valor apurado a receber', formatCurrency(transportMemory.amount)],
            ...(transitionWarning ? [['Alerta de vigência / efeitos', transitionWarning]] : [])
        ];
        doc.addPage();
        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.text('Indenização de Transporte — memória de cálculo', 14, 18);
        autoTable(doc, {
            head: [['Item / Parâmetro', 'Detalhamento']],
            body: transportRows,
            startY: 24,
            theme: 'grid',
            styles: { fontSize: 9 },
            margin: { bottom: 20 }
        });
    } else if (transitionWarning) {
        doc.addPage();
        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.text('Indenização de Transporte — alerta de vigência', 14, 18);
        autoTable(doc, { head: [['Alerta da simulação']], body: [[transitionWarning]],
            startY: 24, theme: 'grid', styles: { fontSize: 9 }, margin: { bottom: 20 } });
    }
    const occupationalMemories = Array.isArray(state.occupationalPayMemories)
        ? state.occupationalPayMemories
        : state.occupationalPayMemory ? [state.occupationalPayMemory] : [];
    occupationalMemories.forEach((memory, index) => {
        const occupationalRows = occupationalPayAuditRows(memory);
        if (!occupationalRows.length) return;
        doc.addPage();
        doc.setFontSize(14);
        doc.text(`Memória de ${memory.status === 'ready' ? memory.label.toLowerCase() : 'adicional ocupacional'}${occupationalMemories.length > 1 ? ` — Instância ${index + 1}` : ''}`, 14, 20);
        autoTable(doc, { head: [['Campo', 'Valor']], body: occupationalRows, startY: 25,
            styles: { fontSize: 8 }, columnStyles: { 0: { cellWidth: 53 } } });
    });
    const geccRows = geccAuditRows(state);
    if (geccRows.length) {
        doc.addPage(); doc.setFontSize(12); doc.setTextColor(0);
        doc.text('Memória da gratificação por curso ou concurso', 14, 18);
        autoTable(doc, { head: [['Campo', 'Valor']], body: geccRows,
            startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
    }
    const birthAllowanceRows = birthAllowanceAuditRows(state);
    if (birthAllowanceRows.length) {
        doc.addPage(); doc.setFontSize(12); doc.setTextColor(0);
        doc.text('Memória do Auxílio-Natalidade', 14, 18);
        autoTable(doc, { head: [['Campo', 'Valor']], body: birthAllowanceRows,
            startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
    }
    const housingRows = housingAllowanceAuditRows(state);
    if (housingRows.length) {
        doc.addPage(); doc.setFontSize(12); doc.setTextColor(0);
        doc.text('Memória do Auxílio-Moradia', 14, 18);
        autoTable(doc, { head: [['Campo', 'Valor']], body: housingRows,
            startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
    }
    const healthPlanRows = healthPlanAuditRows(state);
    if (healthPlanRows.length) {
        doc.addPage(); doc.setFontSize(12); doc.setTextColor(0);
        doc.text(`Memória do ${state.healthPlanMemory?.planName || 'Plano de Saúde'}`, 14, 18);
        autoTable(doc, { head: [['Campo', 'Valor']], body: healthPlanRows,
            startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
    }
    const consignableMarginRows = consignableMarginAuditRows(state);
    if (consignableMarginRows.length) {
        doc.addPage(); doc.setFontSize(12); doc.setTextColor(0);
        doc.text('Memória da Margem Consignável', 14, 18);
        autoTable(doc, { head: [['Campo', 'Valor']], body: consignableMarginRows,
            startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
    }
    const thirteenthRows = thirteenthAuditRows(state);
    if (thirteenthRows.length > 0) {
        doc.addPage(); doc.setFontSize(12); doc.setTextColor(0);
        doc.text('Memória do 13º salário', 14, 18);
        autoTable(doc, { head: [['Campo / Vínculo', 'Valor']], body: thirteenthRows,
            startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
    }
    if (options?.includePensionMemory) {
        const pensionRows = buildPensionAuditRows(state.pensionMemory, state.remunerationModel);
        if (pensionRows.length > 0) {
            doc.addPage();
            doc.setFontSize(12);
            doc.setTextColor(0);
            doc.text('Memória previdenciária (informativa)', 14, 18);
            autoTable(doc, { head: [['Referência / Campo', 'Valor']], body: pensionRows,
                startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
        }
    }
    const commissionRows = commissionAuditRows(state, courtConfig);
    if (commissionRows.length > 0) {
        doc.addPage();
        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.text(resolveOrgCapabilities(courtConfig).career.normativeProfile === 'mpu' ? 'Memória de FC/CC' : 'Memória de CJ/FC', 14, 18);
        autoTable(doc, { head: [['Campo', 'Valor']], body: commissionRows,
            startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
    }
    const irEaRows = buildIrEaAuditRows(state.irEaMemory);
    if (irEaRows.length > 0) {
        doc.addPage();
        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.text('Memória do IR-EA', 14, 18);
        autoTable(doc, { head: [['Campo', 'Valor']], body: irEaRows,
            startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
    }
    const ceilingRows = abateTetoAuditRows(state.abateTetoMemory);
    if (ceilingRows.length) {
        doc.addPage();
        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.text('Memória do abate-teto', 14, 18);
        autoTable(doc, { head: [['Campo', 'Valor']], body: ceilingRows,
            startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
    }
    const stateAudit = statePayrollAudit(state);
    if (stateAudit) {
        doc.addPage(); doc.setFontSize(12); doc.setTextColor(0); doc.text(stateAudit.title, 14, 18);
        autoTable(doc, { head: [['Campo', 'Valor']], body: stateAudit.rows, columnStyles: stateAudit.pdfColumns, startY: 24, theme: 'grid', styles: { fontSize: 8 }, margin: { bottom: 20 } });
    }
    const pdfBlob = doc.output('blob');
    const filename = options?.filename?.trim() || `Contracheque_${state.mesRef}_${state.anoRef}`;
    saveAs(pdfBlob, `${filename}.pdf`);
};

export const exportToExcel = (
    state: CalculatorState,
    resultRows: PayslipResultRow[],
    courtConfig: CourtConfig | null,
    options?: ExportOptions
) => {
    const orgName = EXPORT_BRAND_NAME;

    const headerFields = buildPayslipHeaderFields(state, courtConfig, options);
    const sheets: XlsxSheetInput[] = [];
    const wsData: XlsxCellValue[][] = [
        [orgName],
        [`SIMULAÇÃO DE SALÁRIO - REF: ${state.mesRef}/${state.anoRef}`],
        ['Campo', 'Valor'],
        ...headerFields,
        [''],
        ['TIPO', 'RUBRICA', 'PROVENTOS', 'DESCONTOS']
    ];

    wsData.push(...paymentTableRows(state, resultRows));
    wsData.push(['', 'LÍQUIDO', '', state.liquido]);
    if (netRegimeText(state)) wsData.push(['', netRegimeText(state)]);

    if (state.observacoes) {
        wsData.push(['']);
        wsData.push(['OBS:', state.observacoes]);
    }

    wsData.push(['']);
    const transportMemory = state.transporteIndenizacaoAtivo ? state.transporteIndenizacaoMemory : undefined;
    if (transportMemory && (transportMemory.amount > 0 || transportMemory.fullAmount > 0)) {
        const compDisplay = transportMemory.competence ? transportMemory.competence.split('-').reverse().join('/') : `${state.mesRef}/${state.anoRef}`;
        const isDual = transportMemory.serviceCompetence && transportMemory.serviceCompetence !== transportMemory.competence;
        wsData.push(['INDENIZAÇÃO DE TRANSPORTE:']);
        wsData.push(['Competência da folha (pagamento):', compDisplay]);
        if (transportMemory.months?.length) {
            wsData.push(...transportMonthlyRows(transportMemory.months));
        } else {
            if (isDual && transportMemory.serviceCompetence) {
                wsData.push(['Mês de execução do serviço:', transportMemory.serviceCompetence.split('-').reverse().join('/')]);
            }
            wsData.push(['Valor integral de referência:', transportMemory.fullAmount]);
            wsData.push(['Dias informados / Divisor:', `${transportMemory.days} / ${transportMemory.divisor || 'não informado'}`]);
            if (transportMemory.selectedRanges?.length) {
                wsData.push(['Datas de serviço externo:', formatCalendarRanges(transportMemory.selectedRanges)]);
            }
        }
        wsData.push(['Valor apurado a receber:', transportMemory.amount]);
        wsData.push(['']);
    }
    const transitionWarning = state.transporteIndenizacaoAtivo ? state.transporteIndenizacaoMemory?.transitionWarning : undefined;
    if (transitionWarning) wsData.push(['ALERTA DE VIGÊNCIA:', transitionWarning]);
    wsData.push(['AVISO LEGAL:', 'Os dados desta simulação são meramente ilustrativos e não possuem valor legal. Confirme sempre com o órgão oficial.']);

    sheets.push({ name: 'Contracheque', rows: wsData, colWidths: [24, 40, 15, 15] });
    const occupationalMemories = Array.isArray(state.occupationalPayMemories)
        ? state.occupationalPayMemories
        : state.occupationalPayMemory ? [state.occupationalPayMemory] : [];
    occupationalMemories.forEach((memory, index) => {
        const occupationalRows = occupationalPayAuditRows(memory);
        if (!occupationalRows.length) return;
        const title = memory.status === 'ready' && memory.code === 'periculosidade'
            ? 'Periculosidade'
            : memory.status === 'ready' && memory.code === 'penosidade'
                ? 'Penosidade'
                : 'Insalubridade';
        const sheetName = occupationalMemories.length === 1 ? `Memória ${title}` : `${title} ${index + 1}`;
        sheets.push({ name: sheetName, rows: [['Campo', 'Valor'], ...occupationalRows], colWidths: [43, 100] });
    });
    const geccRows = geccAuditRows(state);
    if (geccRows.length) {
        sheets.push({ name: 'Memória GECC', rows: [['Campo', 'Valor'], ...geccRows], colWidths: [45, 75] });
    }
    const birthAllowanceRows = birthAllowanceAuditRows(state);
    if (birthAllowanceRows.length) {
        sheets.push({ name: 'Memória Auxílio-Natalidade', rows: [['Campo', 'Valor'], ...birthAllowanceRows], colWidths: [45, 75] });
    }
    const housingRows = housingAllowanceAuditRows(state);
    if (housingRows.length) {
        sheets.push({ name: 'Memória Auxílio-Moradia', rows: [['Campo', 'Valor'], ...housingRows], colWidths: [45, 75] });
    }
    const healthPlanRows = healthPlanAuditRows(state);
    if (healthPlanRows.length) {
        sheets.push({ name: 'Memória Plano de Saúde', rows: [['Campo', 'Valor'], ...healthPlanRows], colWidths: [45, 75] });
    }
    const consignableMarginRows = consignableMarginAuditRows(state);
    if (consignableMarginRows.length) {
        sheets.push({ name: 'Memória Margem Consignável', rows: [['Campo', 'Valor'], ...consignableMarginRows], colWidths: [48, 72] });
    }
    const thirteenthRows = thirteenthAuditRows(state);
    if (thirteenthRows.length > 0) {
        sheets.push({ name: 'Memória do 13º', rows: [['Campo / Vínculo', 'Valor'], ...thirteenthRows], colWidths: [65, 70] });
    }
    if (options?.includePensionMemory) {
        const pensionRows = buildPensionAuditRows(state.pensionMemory, state.remunerationModel);
        if (pensionRows.length > 0) {
            sheets.push({ name: 'Memória previdenciária', rows: [['Referência / Campo', 'Valor'], ...pensionRows], colWidths: [58, 70] });
        }
    }

    const commissionRows = commissionAuditRows(state, courtConfig);
    if (commissionRows.length > 0) {
        sheets.push({ name: resolveOrgCapabilities(courtConfig).career.normativeProfile === 'mpu' ? 'Memória de FC-CC' : 'Memória de CJ-FC', rows: [['Campo', 'Valor'], ...commissionRows], colWidths: [58, 70] });
    }
    const irEaRows = buildIrEaAuditRows(state.irEaMemory);
    if (irEaRows.length > 0) {
        sheets.push({ name: 'Memória IR-EA', rows: [['Campo', 'Valor'], ...irEaRows], colWidths: [40, 70] });
    }
    const ceilingRows = abateTetoAuditRows(state.abateTetoMemory);
    if (ceilingRows.length) {
        sheets.push({ name: 'Memória do abate-teto', rows: [['Campo', 'Valor'], ...ceilingRows], colWidths: [50, 76] });
    }
    const stateAudit = statePayrollAudit(state);
    if (stateAudit) sheets.push({ name: stateAudit.sheetName, rows: [['Campo', 'Valor'], ...stateAudit.rows], colWidths: [45, 90] });
    const wbout = buildXlsxBytes(sheets);
    const excelBlob = new Blob([wbout.buffer as ArrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const filename = options?.filename?.trim() || `Contracheque_${state.mesRef}_${state.anoRef}`;
    saveAs(excelBlob, `${filename}.xlsx`);
};
