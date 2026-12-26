import type { CalculatorState } from '../types';
import type { MilitaryBenefitAccumulationMemory } from '../types/militaryInactive';
import type { MilitaryExtraPay, MilitaryPayrollMemory, MilitaryPayrollRules, MilitaryThirteenthMemory, MilitaryVacationMemory } from '../types/militaryPayroll';
import type { MilitaryInactiveMemory } from '../types/militaryInactive';
import type { IncomeTaxCalculationMemory } from '../types/incomeTax';
import type { PayslipResultRow } from '../types/user';
import { formatCurrency } from './calculations';
import { ceilingBaseRows, ceilingMemoryText, militaryCeilingOf } from './militaryCeilingMemory';

export const formatRate = (rate: number) => `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export const MILITARY_INCOME_TAX_LABEL = 'IRRF';
export const MILITARY_THIRTEENTH_TAX_LABEL = 'IRRF do 13º';
export const MILITARY_VACATION_TAX_LABEL = 'IRRF das férias';
export const MILITARY_THIRTEENTH_PENSION_LABEL = 'Previdência militar do 13º';
export const MILITARY_THIRTEENTH_MEDICAL_LABEL = 'CBPM do 13º';
export const MILITARY_VACATION_MEDICAL_LABEL = 'CBPM das férias';

/** 13º e férias da folha; holerites antigos guardavam um dos dois em `extra`. */
export function militaryExtraPays(memory?: MilitaryPayrollMemory): { thirteenth?: MilitaryExtraPay; vacation?: MilitaryExtraPay } {
    const legacyVacation = memory?.extra?.incomeTax?.tipo === 'ferias';
    return {
        thirteenth: memory?.thirteenth ?? (legacyVacation ? undefined : memory?.extra),
        vacation: memory?.vacation ?? (legacyVacation ? memory?.extra : undefined),
    };
}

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

/** Situação fora da ativa, com o posto quando ele entra na conta. */
export const militaryRoleText = (inactive: MilitaryInactiveMemory, rank: (string | undefined)[]) =>
    [inactive.label, ...(inactive.informed ? [] : rank)].filter(Boolean).join(' · ');

/** Sexta-parte como a folha paga: a da insalubridade, quando há, em linha própria. */
function sixthRows(serviceTime: MilitaryPayrollMemory['serviceTime']): [string, number | undefined][] {
    if (!serviceTime) return [];
    const { sixthLabel, sixthAmount, sixthHazardAmount } = serviceTime;
    if (!sixthHazardAmount) return [[sixthLabel, sixthAmount]];
    return [
        [sixthLabel, Math.round((sixthAmount - sixthHazardAmount) * 100) / 100],
        [`${sixthLabel} sobre a insalubridade`, sixthHazardAmount],
    ];
}

/** Linhas do holerite militar, créditos antes dos descontos; parcelas zeradas ficam de fora. */
export function buildMilitaryPayslipRows(state: CalculatorState, rules: MilitaryPayrollRules): PayslipResultRow[] {
    const memory = state.militaryMemory;
    if (!memory) return [];
    const { thirteenth, vacation } = militaryExtraPays(memory);
    const extras = [...(thirteenth?.lines ?? []), ...(vacation?.lines ?? [])];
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
            ? [[`${rules.results_bonus?.label ?? 'Bonificação por Resultados (BR)'} [NC: ${e3.resultsBonus.pendingIncidences.join('/')}]${e3.resultsBonus.projected ? ' [projeção]' : ''}`, e3.resultsBonus.totalAmount] as [string, number]]
            : []),
        ...(e3?.travelDailies && e3.travelDailies.totalAmount > 0
            ? [[rules.travel_dailies?.label ?? 'Diárias de Viagem Nacional', e3.travelDailies.totalAmount] as [string, number]]
            : []),
    ];
    const activeCredits = Object.values(memory.activeCredits ?? {}).flatMap(credit =>
        (credit?.items ?? []).map((item): [string, number | undefined] => [item.label, item.amount]));
    const credits: [string, number | undefined][] = [
        [memory.inactive?.informed ? memory.inactive.benefitLabel : `${state.remunerationModel?.baseLabel ?? 'Padrão'} (${rankLabel})`, state.vencimento],
        [state.remunerationModel?.gratificationLabel ?? '', state.gaj],
        [memory.proLabore?.label ?? '', memory.proLabore?.amount],
        [hazardLabel, memory.hazardPay.amount],
        [memory.serviceTime?.label ?? '', memory.serviceTime?.amount],
        ...sixthRows(memory.serviceTime),
        ...entrega3Credits,
        ...activeCredits,
        ...extras.map((line): [string, number | undefined] => [line.label, line.credit]),
        ...(memory.duty?.lines ?? []).map((line): [string, number | undefined] => [line.label, line.credit]),
        ...manualCredits,
    ];
    const debits: [string, number | undefined][] = [
        [memory.ceiling?.label ?? '', memory.ceiling?.amount],
        [rules.pension.label, memory.pension.amount],
        [rules.medical_assistance.label, memory.medicalAssistance.amount],
        [MILITARY_INCOME_TAX_LABEL, state.irMensal],
        [memory.alimony?.label ?? '', memory.alimony?.amount],
        ['Outros descontos em folha', state.military?.otherDiscounts],
        ['IR retido pelo município', Math.round(((memory.duty?.withheldIncomeTax ?? 0) + (e3?.representation?.withheldIncomeTax ?? 0)) * 100) / 100],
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

const formatMonth = (competence: string) => `${competence.slice(5, 7)}/${competence.slice(0, 4)}`;
const formatQuantity = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function thirteenthDetails(memory: MilitaryThirteenthMemory): string {
    const base = formatCurrency(memory.permanentBase);
    if (memory.part === 'adiantamento') {
        return memory.gross > 0
            ? `Metade das parcelas permanentes de ${formatMonth(memory.referenceCompetence)} (${base}): ${formatCurrency(memory.gross)}.` : '';
    }
    return [
        `Parcelas permanentes de ${formatMonth(memory.referenceCompetence)} (${base}) × ${memory.twelfths}/12 = ${formatCurrency(memory.permanentAmount)}.`,
        ...memory.variables.map(item => `${item.label}: ${formatQuantity(item.quantity)} ${item.unit} no ano${item.estimated ? ' (estimativa)' : ''}, média ${formatCurrency(item.average)}, mês de referência ${formatCurrency(item.referenceAmount)}; vale ${formatCurrency(item.applied)}.`),
        `Total devido: ${formatCurrency(memory.gross)}.`,
        `1ª parte${memory.advanceEstimated ? ' (estimada)' : ''}: ${formatCurrency(memory.advanceAmount ?? 0)}.`,
        memory.toCompensate ? `A compensar à parte: ${formatCurrency(memory.toCompensate)}.` : '',
    ].filter(Boolean).join(' ');
}

const contributionText = (label: string, item?: MilitaryExtraPay['pension']) => item
    ? `${label}: ${formatRate(item.rate)} sobre ${formatCurrency(item.base)}${item.advanceAmount ? `, menos ${formatCurrency(item.advanceAmount)} da 1ª parte` : ''} = ${formatCurrency(item.amount)}.` : '';

const vacationDetails = (memory: MilitaryVacationMemory) =>
    `Um terço de ${formatCurrency(memory.base)} (remuneração de ${formatMonth(memory.referenceCompetence)}) × ${memory.days}/${memory.fullDays} dias = ${formatCurrency(memory.gross)}. Base: ${memory.components.map(item => `${item.label} ${formatCurrency(item.amount)}`).join(', ')}.`;

/** Escolha entre deduções legais e desconto simplificado, para mostrar em cada apuração. */
const taxComparisonText = (tax?: IncomeTaxCalculationMemory) =>
    tax?.deducoes.deducoesLegais !== undefined && tax.deducoes.descontoSimplificadoValor !== undefined
        ? ` Deduções legais: ${formatCurrency(tax.deducoes.deducoesLegais)} vs desconto simplificado: ${formatCurrency(tax.deducoes.descontoSimplificadoValor)} (${
            tax.deducoes.empateDeducoes
                ? 'empate, mantido método legal'
                : `aplicado método ${tax.deducoes.metodoAplicado === 'simplificado' ? 'simplificado' : 'legal'}`
        }).`
        : '';

/** Outro benefício: redutor, limite único e o que ainda contribui fora deste holerite. */
const accumulationItem = (accumulation?: MilitaryBenefitAccumulationMemory): MilitaryMemoryItem[] => {
    if (!accumulation || accumulation.otherBenefit <= 0) return [];
    const { reduction } = accumulation;
    return [{
        label: accumulation.label,
        text: [
            `Outro benefício de ${formatCurrency(accumulation.otherBenefit)}.`,
            reduction && `Redutor sobre ${reduction.target === 'este' ? 'esta quota' : 'o outro benefício'}: de ${formatCurrency(reduction.before)} para ${formatCurrency(reduction.after)} (${reduction.bands.map(band => `${band.label}, ${formatCurrency(band.amount)}`).join('; ')}). Salário mínimo de ${formatCurrency(reduction.minimumWage)}.`,
            `Limite sem previdência neste holerite: ${formatCurrency(accumulation.limitHere)}. No outro benefício, ainda contribuem ${formatCurrency(accumulation.otherContributionBase)}.`,
        ].filter(Boolean).join(' '),
        sources: [{ label: 'Norma', url: accumulation.source },
            ...(reduction ? [{ label: 'Redutor', url: accumulation.reducerSource }] : []),
            ...(accumulation.minimumWageSource ? [{ label: 'Salário mínimo', url: accumulation.minimumWageSource }] : [])],
    }];
};

/** Memória de cálculo com as normas, para a tela de resultado e os arquivos exportados. */
export function buildMilitaryMemoryItems(state: Partial<CalculatorState>): MilitaryMemoryItem[] {
    const memory = state.militaryMemory;
    if (!memory) return [];
    const item = (label: string, text: string, source?: string): MilitaryMemoryItem =>
        ({ label, text, sources: source ? [{ label: 'Norma', url: source }] : [] });
    const { pension, medicalAssistance, hazardPay, proLabore, serviceTime, duty, inactive, manualRubrics, padraoDisplay, bases, consignableMargin: margin } = memory;
    const monthCeiling = militaryCeilingOf(memory);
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
    const sixthAccounts = serviceTime?.sixthHazardAmount
        ? `Em duas contas, como na folha: um sexto de ${formatCurrency(serviceTime.sixthBase - serviceTime.sixthHazardBase!)} = ${formatCurrency(serviceTime.sixthAmount - serviceTime.sixthHazardAmount)}; um sexto da insalubridade, ${formatCurrency(serviceTime.sixthHazardBase!)} = ${formatCurrency(serviceTime.sixthHazardAmount)}. Total: ${formatCurrency(serviceTime.sixthAmount)}.`
        : `Um sexto de ${formatCurrency(serviceTime?.sixthBase ?? 0)}.`;
    const sixthText = serviceTime && serviceTime.sixthAmount > 0
        ? `${sixthAccounts}${
            serviceTime.sixthHazardPremise
                ? ` ${serviceTime.sixthHazardPremise}`
                : serviceTime.hazardInSixth
                    ? ' A lei não cita a insalubridade nessa base; a folha pública a inclui.'
                    : ''
        }`
        : '';
    const taxComparison = taxComparisonText(tax);
    const dejemImpactText = tax?.dejemImpact
        ? tax.dejemImpact.excecaoJudicial
            ? ` DEJEM (${formatCurrency(tax.dejemImpact.dejemGross)}): exceção judicial marcada — sem IRRF adicional.`
            : ` Efeito DEJEM (${formatCurrency(tax.dejemImpact.dejemGross)}): IRRF ${formatCurrency(tax.dejemImpact.irrfSemDejem)} → ${formatCurrency(tax.dejemImpact.irrfComDejem)} (+${formatCurrency(tax.dejemImpact.acrescimoIrrf)} já integrado, sem segundo desconto); redutor ${formatCurrency(tax.dejemImpact.redutorSemDejem)} → ${formatCurrency(tax.dejemImpact.redutorComDejem)}; ganho líquido incremental ${formatCurrency(tax.dejemImpact.ganhoLiquidoIncremental)}.`
        : '';
    const alimonyText = memory.alimony && `${memory.alimony.percent === undefined
        ? `Desconto informado de ${formatCurrency(memory.alimony.amount)}.`
        : `${memory.alimony.percent.toLocaleString('pt-BR')}% sobre a base de ${formatCurrency(memory.alimony.composition?.base ?? 0)}: ${formatCurrency(memory.alimony.amount)}.`} ${
        !memory.alimony.deductible
            ? 'Não reduz o IRRF.'
            : tax?.deducoes.metodoAplicado === 'simplificado'
                ? 'O desconto simplificado foi mais vantajoso, e a pensão não mudou o IRRF.'
                : 'Entra nas deduções legais do IRRF mensal.'
    }`;
    const divergentBases = bases && !inactive && (bases.spprev !== bases.irrf || (medicalAssistance.amount > 0 && bases.cbpm !== bases.irrf));

    const extras = militaryExtraPays(memory);
    const extraItem = (extra: MilitaryExtraPay | undefined, details = ''): MilitaryMemoryItem[] => extra ? [{
        label: extra.label,
        text: [details, contributionText('Previdência', extra.pension), contributionText('CBPM', extra.medical), ...extra.notes].filter(Boolean).join(' '),
        sources: [{ label: 'Norma', url: extra.source },
            ...(extra.medical && extra.medical.source !== extra.source ? [{ label: `CBPM, ${extra.label}`, url: extra.medical.source }] : []),
            ...(extra.sources ?? []).map(({ label, source }) => ({ label, url: source }))],
    }] : [];
    const separateTaxItem = (label: string, separate?: IncomeTaxCalculationMemory): MilitaryMemoryItem[] => separate
        ? [item(label, `Base de ${formatCurrency(separate.baseCalculo)}, alíquota de ${formatRate(separate.aliquotaFaixa)}, redutor de ${formatCurrency(separate.redutorValor)}, imposto de ${formatCurrency(separate.impostoRetido)}.${taxComparisonText(separate)}`)]
        : [];

    const e3 = memory.entrega3;
    const entrega3Items: MilitaryMemoryItem[] = [
        ...(e3?.organicCompensation ? [item('Compensação Orgânica (CAvPM)', `${e3.organicCompensation.roleLabel} (${e3.organicCompensation.phase}): ${formatCurrency(e3.organicCompensation.amount)}. ${e3.organicCompensation.notes.join(' ')}`, e3.organicCompensation.source)] : []),
        ...(e3?.representation ? [{ label: 'Gratificações de Representação', text: e3.representation.items.map(i => `${i.organLabel} (${i.kind}): ${formatCurrency(i.amount)}. ${i.notes.join(' ')}`).join(' | '), sources: e3.representation.sources.map(({ label, source }) => ({ label, url: source })) }] : []),
        ...(e3?.teachingAndExams ? [{ label: 'Aulas, Bancas e Comissões', text: [...e3.teachingAndExams.classes.notes, ...e3.teachingAndExams.boards.notes, ...e3.teachingAndExams.commissions.notes].join(' '), sources: [
            { label: 'Norma', url: e3.teachingAndExams.source },
            ...(e3.teachingAndExams.boards.totalAmount + e3.teachingAndExams.commissions.totalAmount > 0 ? [
                { label: 'Bancas e comissões', url: e3.teachingAndExams.decreeSource },
                ...(e3.teachingAndExams.examTaxSource ? [{ label: 'IRRF de bancas e comissões', url: e3.teachingAndExams.examTaxSource }] : []),
            ] : []),
        ] }] : []),
        ...(e3?.resultsBonus ? [item('Bonificação por Resultados (BR)', e3.resultsBonus.notes.join(' '), e3.resultsBonus.source)] : []),
        ...(e3?.travelDailies ? [item('Diárias de Viagem Nacional', `${formatCurrency(e3.travelDailies.totalAmount)}. ${e3.travelDailies.notes.join(' ')}`, e3.travelDailies.source)] : []),
    ];

    return [
        ...(memory.pendingWarnings?.length ? [item('Líquido não definitivo', memory.pendingWarnings.join(' '))] : []),
        ...(inactive ? [{ label: inactive.label, text: `${inactive.informed ? `${inactive.benefitLabel}: valor informado.` : 'Proventos pela tabela do posto e pelas parcelas informadas.'} A previdência incide sobre o que passa de ${formatCurrency(inactive.accumulation?.limitHere ?? inactive.exemptLimit)}, ${inactive.accumulation?.limitPlacement === 'outro' ? 'o que sobra do teto do INSS depois do outro benefício' : 'teto do INSS'}, em ${formatCurrency(inactive.contributionTotal)}.`,
            sources: [{ label: 'Teto do INSS', url: inactive.exemptLimitSource }] }] : []),
        ...accumulationItem(inactive?.accumulation),
        ...(inactive?.taxExemption ? [item('Isenção de proventos e pensão', `${inactive.taxExemption.kind === 'doenca' ? 'Doença grave ou acidente em serviço' : 'Parcela isenta por idade'}: ${formatCurrency(inactive.taxExemption.amount)} fora da base do IRRF do mês.`, inactive.taxExemption.source)] : []),
        ...(padraoDisplay?.note ? [item(`${padraoDisplay.label}${padraoDisplay.standardCode ? ` (${padraoDisplay.standardCode})` : ''}`, padraoDisplay.note)] : []),
        ...(proLabore ? [item(proLabore.label, `${proLabore.functionLabel}, ${formatRate(proLabore.rate)} do padrão.${proLabore.pensionPremise ? ` ${proLabore.pensionPremise}` : ''}`, proLabore.source)] : []),
        ...(hazardPay.amount > 0 ? [item(hazardPay.label, `${hazardPay.degreeLabel ? `${hazardPay.degreeLabel}: ` : ''}${inactive?.hazardMonths !== undefined ? `${inactive.hazardMonths}/${inactive.hazardFullMonths} do adicional, ` : 'valor fixo de '}${formatCurrency(hazardPay.amount)}.`, inactive?.hazardSource ?? hazardPay.source)] : []),
        ...(serviceTime ? [item(serviceTime.label, `${serviceTime.periods} × ${formatRate(serviceTime.rate)} sobre ${formatCurrency(serviceTime.base)}.${serviceTime.hazardAmount ? ` Do total de ${formatCurrency(serviceTime.amount)}, ${formatCurrency(serviceTime.hazardAmount)} vêm da insalubridade; a folha paga o quinquênio numa linha só.` : ''}`, serviceTime.source)] : []),
        ...(serviceTime && serviceTime.sixthAmount > 0 ? [item(serviceTime.sixthLabel, sixthText, serviceTime.source)] : []),
        ...entrega3Items,
        ...Object.values(memory.activeCredits ?? {}).flatMap(credit => credit?.items.length ? [{
            label: credit.label,
            text: credit.items.map(entry => `${entry.label}: ${formatCurrency(entry.amount)}. ${entry.notes.join(' ')}`).join(' '),
            sources: credit.sources.map(({ label, source }) => ({ label, url: source })),
        }] : []),
        ...extraItem(extras.thirteenth, memory.thirteenth ? thirteenthDetails(memory.thirteenth) : ''),
        ...extraItem(extras.vacation, memory.vacation ? vacationDetails(memory.vacation) : ''),
        ...(duty ? [{ label: 'Extras do mês', text: duty.notes.join(' '), sources: duty.sources.map(({ label, source }) => ({ label, url: source })) }] : []),
        ...(memory.alimony ? [item(memory.alimony.label, alimonyText, memory.alimony.source)] : []),
        ...manualItems,
        ...(monthCeiling ? [{ label: monthCeiling.label, text: ceilingMemoryText(monthCeiling), sources: [
            { label: 'Norma', url: monthCeiling.source }, ...(monthCeiling.limitSource ? [{ label: 'Valor do teto', url: monthCeiling.limitSource }] : []),
        ] }] : []),
        ...(divergentBases && !(memory.ceiling && ceilingBaseRows(memory.ceiling).length) ? [item('Bases independentes', `SPPREV: ${formatCurrency(bases.spprev)} · CBPM: ${formatCurrency(bases.cbpm)} · IRRF: ${formatCurrency(bases.irrf)}.`)] : []),
        item(pension.label, `${formatRate(pension.rate)} sobre ${formatCurrency(pension.base)}.`, pension.source),
        ...(medicalAssistance.amount > 0 ? [item(medicalAssistance.label, `${formatRate(medicalAssistance.rate)} sobre ${formatCurrency(medicalAssistance.base)}.`, medicalAssistance.source)] : []),
        ...(margin ? [{ label: `${margin.label} (não é desconto)`, text: `Base de ${formatCurrency(margin.base)}. ${margin.limits.map(limit => `${limit.label}, ${formatRate(limit.rate)}: ${formatCurrency(limit.amount)}`).join('. ')}.`,
            sources: [{ label: 'Norma', url: margin.source }] }] : []),
        ...(tax ? [item(MILITARY_INCOME_TAX_LABEL, `Base de ${formatCurrency(tax.baseCalculo)}, alíquota de ${formatRate(tax.aliquotaFaixa)}, redutor de ${formatCurrency(tax.redutorValor)}.${taxComparison}${dejemImpactText}`)] : []),
        ...separateTaxItem(MILITARY_THIRTEENTH_TAX_LABEL, state.incomeTaxMemory?.thirteenth),
        ...separateTaxItem(MILITARY_VACATION_TAX_LABEL, state.incomeTaxMemory?.vacation),
        ...(memory.standaloneBenefits?.items ?? []).map(({ label, amount, text, sources }): MilitaryMemoryItem => ({
            label: `${label} (fora do líquido)`,
            text: `${amount === undefined ? '' : `${formatCurrency(amount)}. `}${text}`,
            sources: sources.map(entry => ({ label: entry.label, url: entry.source })),
        })),
    ];
}

/** Linhas [campo, valor] da memória militar para PDF e Excel. */
export const militaryAuditRows = (state: Partial<CalculatorState>): string[][] =>
    buildMilitaryMemoryItems(state).flatMap(({ label, text, sources }) => [
        ...(text ? [[label, text]] : []),
        ...sources.map(source => [`Fonte: ${source.label === 'Norma' ? label : source.label}`, source.url]),
    ]);
