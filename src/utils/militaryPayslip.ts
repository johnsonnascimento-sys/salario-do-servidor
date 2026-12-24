import type { CalculatorState } from '../types';
import type { MilitaryPayrollRules } from '../types/militaryPayroll';
import type { PayslipResultRow } from '../types/user';
import { formatCurrency } from './calculations';

export const formatRate = (rate: number) => `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export const MILITARY_INCOME_TAX_LABEL = 'IRRF';
export const MILITARY_THIRTEENTH_TAX_LABEL = 'IRRF do 13º';
export const MILITARY_VACATION_TAX_LABEL = 'IRRF das férias';
export const MILITARY_THIRTEENTH_PENSION_LABEL = 'Previdência militar do 13º';

const formatManualIncidences = (rubric: {
    categoria?: 'avulsa' | 'representacao_nao_incorporada';
    incideIR: boolean;
    incidePrevidencia: boolean;
    incideAssistenciaMedica: boolean;
}): string[] => {
    const tags: string[] = [];
    if (rubric.incideIR) tags.push('IRRF');
    if (rubric.incidePrevidencia) tags.push('Previdência');
    if (rubric.incideAssistenciaMedica && rubric.categoria !== 'representacao_nao_incorporada') tags.push('CBPM');
    return tags;
};

/** Linhas do holerite militar, créditos antes dos descontos; parcelas zeradas ficam de fora. */
export function buildMilitaryPayslipRows(state: CalculatorState, rules: MilitaryPayrollRules): PayslipResultRow[] {
    const memory = state.militaryMemory;
    if (!memory) return [];
    const extras = memory.extra?.lines ?? [];
    const rankLabel = memory.padraoDisplay?.label ?? state.padrao;
    const hazardLabel = memory.hazardPay.degreeLabel && memory.hazardPay.degree && memory.hazardPay.degree !== 'none'
        ? `${memory.hazardPay.label} (${memory.hazardPay.degreeLabel})`
        : memory.hazardPay.label;
    const manualCredits = (memory.manualRubrics ?? [])
        .filter(item => item.tipo === 'C')
        .map((item): [string, number | undefined] => {
            const tags = formatManualIncidences(item);
            const prefix = item.categoria === 'representacao_nao_incorporada' ? `${item.label} [Representação]` : item.label;
            return [tags.length ? `${prefix} (${tags.join(' | ')})` : prefix, item.amount];
        });
    const manualDebits = (memory.manualRubrics ?? [])
        .filter(item => item.tipo === 'D')
        .map((item): [string, number | undefined] => [item.label, item.amount]);
    const e3 = memory.entrega3;
    const entrega3Credits: [string, number | undefined][] = [
        ...(e3?.organicCompensation && e3.organicCompensation.amount > 0
            ? [[`${rules.organic_compensation?.label ?? 'Compensação Orgânica'} (${e3.organicCompensation.roleLabel})`, e3.organicCompensation.amount] as [string, number]]
            : []),
        ...(e3?.representation?.items ?? []).map((item): [string, number] => [
            `${item.organLabel}${item.pendingId ? ` [${item.pendingId}]` : ''}${item.kind === 'decimos_incorporados' ? ' (GRI)' : ''}`,
            item.amount,
        ]),
        ...(e3?.teachingAndExams && e3.teachingAndExams.classes.totalAmount > 0
            ? [[`Aulas em cursos da PM (${e3.teachingAndExams.classes.totalHours} h/a)`, e3.teachingAndExams.classes.totalAmount] as [string, number]]
            : []),
        ...(e3?.teachingAndExams && e3.teachingAndExams.boards.totalAmount > 0
            ? [[`Bancas examinadoras (${e3.teachingAndExams.boards.totalHours} h/a) [${e3.teachingAndExams.boards.pendingId}]`, e3.teachingAndExams.boards.totalAmount] as [string, number]]
            : []),
        ...(e3?.teachingAndExams && e3.teachingAndExams.commissions.totalAmount > 0
            ? [[`Comissões examinadoras (${e3.teachingAndExams.commissions.totalHours} h/a) [${e3.teachingAndExams.commissions.pendingId}]`, e3.teachingAndExams.commissions.totalAmount] as [string, number]]
            : []),
        ...(e3?.resultsBonus && e3.resultsBonus.totalAmount > 0
            ? [[`${rules.results_bonus?.label ?? 'Bonificação por Resultados (BR)'} [NC: ${e3.resultsBonus.pendingIncidences.join('/')}]`, e3.resultsBonus.totalAmount] as [string, number]]
            : []),
        ...(e3?.travelDailies && e3.travelDailies.totalAmount > 0
            ? [[rules.travel_dailies?.label ?? 'Diárias de Viagem Nacional', e3.travelDailies.totalAmount] as [string, number]]
            : []),
    ];
    const credits: [string, number | undefined][] = [
        [`${state.remunerationModel?.baseLabel ?? 'Padrão'} (${rankLabel})`, state.vencimento],
        [state.remunerationModel?.gratificationLabel ?? '', state.gaj],
        [memory.proLabore?.label ?? '', memory.proLabore?.amount],
        [hazardLabel, memory.hazardPay.amount],
        [memory.serviceTime?.label ?? '', memory.serviceTime?.amount],
        [memory.serviceTime?.sixthLabel ?? '', memory.serviceTime?.sixthAmount],
        ...entrega3Credits,
        ...extras.map((line): [string, number | undefined] => [line.label, line.credit]),
        ...(memory.duty?.lines ?? []).map((line): [string, number | undefined] => [line.label, line.credit]),
        ...manualCredits,
    ];
    const debits: [string, number | undefined][] = [
        [memory.ceiling?.label ?? '', memory.ceiling?.amount],
        [rules.pension.label, memory.pension.amount],
        [rules.medical_assistance.label, memory.medicalAssistance.amount],
        [MILITARY_INCOME_TAX_LABEL, state.irMensal],
        ['Outros descontos em folha', state.military?.otherDiscounts],
        ['IR retido pelo município', memory.duty?.withheldIncomeTax],
        ...manualDebits,
        ...extras.map((line): [string, number | undefined] => [line.label, line.debit]),
    ];
    const toRows = (items: [string, number | undefined][], type: 'C' | 'D') => items
        .filter(([, value]) => (value ?? 0) > 0)
        .map(([label, value]): PayslipResultRow => ({ label, value: value!, type }));
    return [...toRows(credits, 'C'), ...toRows(debits, 'D')];
}

export interface MilitaryMemoryItem {
    label: string;
    text: string;
    sources: { label: string; url: string }[];
}

/** Memória de cálculo com as normas, para a tela de resultado e os arquivos exportados. */
export function buildMilitaryMemoryItems(state: Partial<CalculatorState>): MilitaryMemoryItem[] {
    const memory = state.militaryMemory;
    if (!memory) return [];
    const item = (label: string, text: string, source?: string): MilitaryMemoryItem =>
        ({ label, text, sources: source ? [{ label: 'Norma', url: source }] : [] });
    const { pension, medicalAssistance, hazardPay, proLabore, serviceTime, extra, duty, ceiling, manualRubrics, padraoDisplay, bases } = memory;
    const tax = state.incomeTaxMemory?.mensal;
    const manualItems = (manualRubrics ?? []).map(rubric => {
        if (rubric.tipo === 'D') {
            return item(rubric.label, `Desconto avulso de ${formatCurrency(rubric.amount)}, sem redução de previdência, CBPM ou IRRF.`);
        }
        const tags = formatManualIncidences(rubric);
        const natureNote = rubric.categoria === 'representacao_nao_incorporada'
            ? ' Representação não incorporada: excluída da base da CBPM (Lei nº 452/1974, art. 31, § 3º).'
            : '';
        return item(
            rubric.label,
            `Crédito avulso de ${formatCurrency(rubric.amount)}${tags.length ? ` (incide: ${tags.join(', ')})` : ' (sem incidências)'}.${natureNote}`,
        );
    });
    const sixthText = serviceTime && serviceTime.sixthAmount > 0
        ? `Um sexto de ${formatCurrency(serviceTime.sixthBase)}.${
            serviceTime.sixthHazardPremise
                ? ` ${serviceTime.sixthHazardPremise}`
                : serviceTime.hazardInSixth
                    ? ' A lei não cita a insalubridade nessa base; a folha pública a inclui.'
                    : ''
        }`
        : '';
    const taxComparison = tax?.deducoes.deducoesLegais !== undefined && tax?.deducoes.descontoSimplificadoValor !== undefined
        ? ` Deduções legais: ${formatCurrency(tax.deducoes.deducoesLegais)} vs desconto simplificado: ${formatCurrency(tax.deducoes.descontoSimplificadoValor)} (${
            tax.deducoes.empateDeducoes
                ? 'empate, mantido método legal'
                : `aplicado método ${tax.deducoes.metodoAplicado === 'simplificado' ? 'simplificado' : 'legal'}`
        }).`
        : '';
    const dejemImpactText = tax?.dejemImpact
        ? tax.dejemImpact.excecaoJudicial
            ? ` DEJEM (${formatCurrency(tax.dejemImpact.dejemGross)}): exceção judicial marcada — sem IRRF adicional.`
            : ` Efeito DEJEM (${formatCurrency(tax.dejemImpact.dejemGross)}): IRRF ${formatCurrency(tax.dejemImpact.irrfSemDejem)} → ${formatCurrency(tax.dejemImpact.irrfComDejem)} (+${formatCurrency(tax.dejemImpact.acrescimoIrrf)} já integrado, sem segundo desconto); redutor ${formatCurrency(tax.dejemImpact.redutorSemDejem)} → ${formatCurrency(tax.dejemImpact.redutorComDejem)}; ganho líquido incremental ${formatCurrency(tax.dejemImpact.ganhoLiquidoIncremental)}.`
        : '';
    const divergentBases = bases && (bases.spprev !== bases.irrf || (medicalAssistance.amount > 0 && bases.cbpm !== bases.irrf));

    const e3 = memory.entrega3;
    const entrega3Items: MilitaryMemoryItem[] = [
        ...(e3?.organicCompensation ? [item('Compensação Orgânica (CAvPM)', `${e3.organicCompensation.roleLabel} (${e3.organicCompensation.phase}): ${formatCurrency(e3.organicCompensation.amount)}. ${e3.organicCompensation.notes.join(' ')}`, e3.organicCompensation.source)] : []),
        ...(e3?.representation ? [{ label: 'Gratificações de Representação', text: e3.representation.items.map(i => `${i.organLabel} (${i.kind}): ${formatCurrency(i.amount)}. ${i.notes.join(' ')}`).join(' | '), sources: e3.representation.sources.map(({ label, source }) => ({ label, url: source })) }] : []),
        ...(e3?.teachingAndExams ? [item('Aulas, Bancas e Comissões', [...e3.teachingAndExams.classes.notes, ...e3.teachingAndExams.boards.notes, ...e3.teachingAndExams.commissions.notes].join(' '), e3.teachingAndExams.source)] : []),
        ...(e3?.resultsBonus ? [item('Bonificação por Resultados (BR)', e3.resultsBonus.notes.join(' '), e3.resultsBonus.source)] : []),
        ...(e3?.travelDailies ? [item('Diárias de Viagem Nacional', `${formatCurrency(e3.travelDailies.totalAmount)}. ${e3.travelDailies.notes.join(' ')}`, e3.travelDailies.source)] : []),
    ];

    return [
        ...(memory.pendingWarnings?.length ? [item('Líquido não definitivo', memory.pendingWarnings.join(' '))] : []),
        ...(padraoDisplay?.note ? [item(`${padraoDisplay.label}${padraoDisplay.standardCode ? ` (${padraoDisplay.standardCode})` : ''}`, padraoDisplay.note)] : []),
        ...(proLabore ? [item(proLabore.label, `${proLabore.functionLabel}, ${formatRate(proLabore.rate)} do padrão.${proLabore.pensionPremise ? ` ${proLabore.pensionPremise}` : ''}`, proLabore.source)] : []),
        ...(hazardPay.amount > 0 ? [item(hazardPay.label, `${hazardPay.degreeLabel ? `${hazardPay.degreeLabel}: ` : ''}valor fixo de ${formatCurrency(hazardPay.amount)}.`, hazardPay.source)] : []),
        ...(serviceTime ? [item(serviceTime.label, `${serviceTime.periods} × ${formatRate(serviceTime.rate)} sobre ${formatCurrency(serviceTime.base)}.`, serviceTime.source)] : []),
        ...(serviceTime && serviceTime.sixthAmount > 0 ? [item(serviceTime.sixthLabel, sixthText, serviceTime.source)] : []),
        ...entrega3Items,
        ...(extra ? [item(extra.label, extra.notes.join(' '), extra.source)] : []),
        ...(duty ? [{ label: 'Extras do mês', text: duty.notes.join(' '), sources: duty.sources.map(({ label, source }) => ({ label, url: source })) }] : []),
        ...manualItems,
        ...(ceiling ? [item(ceiling.label, `Parcelas mensais de ${formatCurrency(ceiling.base)}, teto de ${formatCurrency(ceiling.limit)}, abate de ${formatCurrency(ceiling.amount)}.${ceiling.excluded.length > 0 ? ` Ficaram fora da soma: ${ceiling.excluded.join('; ')}.` : ''}`, ceiling.source)] : []),
        ...(divergentBases ? [item('Bases independentes', `SPPREV: ${formatCurrency(bases.spprev)} · CBPM: ${formatCurrency(bases.cbpm)} · IRRF: ${formatCurrency(bases.irrf)}.`)] : []),
        item(pension.label, `${formatRate(pension.rate)} sobre ${formatCurrency(pension.base)}.`, pension.source),
        ...(medicalAssistance.amount > 0 ? [item(medicalAssistance.label, `${formatRate(medicalAssistance.rate)} sobre ${formatCurrency(medicalAssistance.base)}.`, medicalAssistance.source)] : []),
        ...(tax ? [item(MILITARY_INCOME_TAX_LABEL, `Base de ${formatCurrency(tax.baseCalculo)}, alíquota de ${formatRate(tax.aliquotaFaixa)}, redutor de ${formatCurrency(tax.redutorValor)}.${taxComparison}${dejemImpactText}`)] : []),
    ];
}

/** Linhas [campo, valor] da memória militar para PDF e Excel. */
export const militaryAuditRows = (state: Partial<CalculatorState>): string[][] =>
    buildMilitaryMemoryItems(state).flatMap(({ label, text, sources }) => [
        ...(text ? [[label, text]] : []),
        ...sources.map(source => [`Fonte: ${source.label === 'Norma' ? label : source.label}`, source.url]),
    ]);
