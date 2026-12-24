import type { MilitaryExtraPay, MilitaryPayrollRules, MilitaryRuleVersion } from '../../../../types/militaryPayroll';
import { resolveMonth } from '../../../config/monthlyRule';
import { buildIncomeTaxCalculationMemory, calculateCareerIncomeTax } from '../payrollIncomeTax';
import type { IAgencyCalculationParams } from '../types';

const toCents = (value: number) => Math.round((value + Number.EPSILON) * 100);

export function requireRule<T extends MilitaryRuleVersion>(versions: T[] | undefined, competence: string, label: string): T {
    const rule = resolveMonth(versions, competence);
    if (!rule) throw new Error(`${label}: não há regra cadastrada para a competência ${competence || 'informada'}.`);
    return rule;
}

export interface MilitaryExtraPayBase {
    /** Remuneração do mês, já limitada ao teto quando o abate está ativo. */
    grossCents: number;
    fullCents: number;
    hazardCents: number;
    proLaboreCents: number;
    pensionRate: number;
    pensionSource: string;
    dependents: number;
}

/** 13º (1ª ou 2ª parte) ou 1/3 de férias, com impostos calculados à parte do mês. Sem assistência médica. */
export function calculateMilitaryExtraPay(params: IAgencyCalculationParams, rules: MilitaryPayrollRules, base: MilitaryExtraPayBase): MilitaryExtraPay | undefined {
    const mode = params.militaryPayMode ?? 'mensal';
    if (mode === 'mensal') return undefined;
    const competence = params.competencia ?? '';
    const gross = base.grossCents / 100;

    if (mode === 'ferias') {
        if (!rules.vacation) throw new Error('1/3 de férias não disponível para esta folha.');
        const rule = requireRule(rules.vacation.versions, competence, rules.vacation.label);
        const third = Math.round(base.grossCents / rule.divisor) / 100;
        const exemptIncome = params.agencyConfig?.historico_ir_metadata?.[params.tabelaIR]?.payroll?.reduction?.exemptIncome;
        const exempt = rule.zero_tax_up_to_exempt_income && exemptIncome !== undefined && third <= exemptIncome;
        const taxResult = calculateCareerIncomeTax(params, third, base.dependents);
        const irrf = exempt ? 0 : toCents(taxResult.amount) / 100;
        const incomeTax = buildIncomeTaxCalculationMemory(
            'ferias',
            third,
            { dependentes: base.dependents, total: base.dependents },
            exempt
                ? { ...taxResult, amount: 0, reductionApplicable: true, reduction: taxResult.beforeReduction }
                : taxResult,
        );
        return {
            label: rules.vacation.label,
            lines: [{ label: rules.vacation.label, credit: third }, ...(irrf ? [{ label: 'IRRF das férias', debit: irrf }] : [])],
            notes: ['Sem previdência nem CBPM. O imposto é calculado à parte.'],
            source: rule.source,
            incomeTax,
        };
    }

    if (!rules.thirteenth) throw new Error('13º salário não disponível para esta folha.');
    const rule = requireRule(rules.thirteenth.versions, competence, rules.thirteenth.label);
    // As exclusões saem da remuneração cheia; o resultado não passa do 13º limitado ao teto.
    const advanceBaseCents = Math.min(base.grossCents, base.fullCents
        - (rule.advance_excludes_hazard ? base.hazardCents : 0)
        - (rule.advance_excludes_pro_labore ? base.proLaboreCents : 0));
    // Em centavos inteiros: meio centavo sobe, sem erro de ponto flutuante.
    const advanceCents = Math.round(advanceBaseCents * rule.advance_rate);
    const advancePensionCents = toCents(advanceCents / 100 * base.pensionRate);
    const wholeYear = 'Supõe o ano inteiro igual a este mês.';

    if (mode === 'natalina_1') {
        return {
            label: rules.thirteenth.label,
            lines: [
                { label: '13º, 1ª parte', credit: advanceCents / 100 },
                { label: 'Previdência militar do 13º', debit: advancePensionCents / 100 },
            ],
            notes: [wholeYear, 'Insalubridade e pro labore entram só na 2ª parte. O imposto de renda também.'],
            source: rule.source,
            pension: {
                base: advanceCents / 100,
                rate: base.pensionRate,
                amount: advancePensionCents / 100,
                source: base.pensionSource,
            },
        };
    }

    const pensionCents = toCents(gross * base.pensionRate);
    const taxResult = calculateCareerIncomeTax(params, gross, pensionCents / 100 + base.dependents);
    const irrf = toCents(taxResult.amount) / 100;
    const incomeTax = buildIncomeTaxCalculationMemory(
        '13',
        gross,
        { pss: pensionCents / 100, dependentes: base.dependents, total: pensionCents / 100 + base.dependents },
        taxResult,
    );
    return {
        label: rules.thirteenth.label,
        lines: [
            { label: '13º salário', credit: gross },
            { label: '1ª parte do 13º, já paga', debit: advanceCents / 100 },
            { label: 'Previdência militar do 13º', debit: (pensionCents - advancePensionCents) / 100 },
            ...(irrf ? [{ label: 'IRRF do 13º', debit: irrf }] : []),
        ],
        notes: [wholeYear, 'O imposto é calculado à parte, sobre o 13º inteiro. Sem CBPM.'],
        source: rule.source,
        pension: {
            base: gross,
            rate: base.pensionRate,
            amount: (pensionCents - advancePensionCents) / 100,
            advanceAmount: advancePensionCents / 100,
            totalAmount: pensionCents / 100,
            source: base.pensionSource,
        },
        incomeTax,
    };
}
