import type { CourtConfig } from '../../../../types';
import type { IncomeTaxCalculationMemory } from '../../../../types/incomeTax';
import type { StateAlimonyComposition } from '../../../../types/stateAlimony';
import type {
    StateCivilDiscount,
    StateCivilMonthlyBase,
    StateCivilParcel,
    StateCivilPayrollInput,
    StateCivilPayrollMemory,
    StateCivilPayrollRules,
    StateCivilTableUse,
} from '../../../../types/stateCivilPayroll';
import { resolveEffectiveConstitutionalCeiling } from '../../../config/constitutionalCeiling';
import { centsToCurrency, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import type { StateAlimonyPlan } from './stateAlimony';
import { calculateStateAlimony } from './stateAlimonyMonth';
import type { StateCivilCeilingCut } from './stateCivilCeilingParcels';
import { ALIMONY_ID, monthlyStateCivilAlimony, type StateCivilAlimonyShare } from './stateCivilAlimony';
import { calculateStateCivilHealthContribution } from './stateCivilHealthContribution';
import { stateCivilBaseCents } from './stateCivilParcels';
import { calculateStateCivilPension, resolveRgpsTable, resolveRgpsVersion } from './stateCivilPension';
import type { StateCivilPendencySource } from './stateCivilPendencies';
import { calculateStateMonthlyIncomeTax, calculateStateSeparateIncomeTax } from './stateIncomeTax';
import { requireLimit, resolveMonthOrLatest, resolveStateReferences } from './stateRuleVersions';

function resolveMonthTables(config: CourtConfig, rules: StateCivilPayrollRules, competence: string) {
    const [year, month] = competence.split('-').map(Number);
    const rgps = resolveRgpsTable(config, competence);
    const { tabelaIR } = resolveStateReferences(config, competence);
    const missing = [
        !resolveMonthOrLatest(rules.pension.versions, competence) && 'SPPREV',
        !rgps && 'INSS',
        !tabelaIR && 'IRRF',
        !resolveEffectiveConstitutionalCeiling(config.constitutionalCeilingReference, config.constitutionalCeilingSubcap, year, month)
            && 'teto constitucional',
    ].filter((item): item is string => Boolean(item));
    return { rgps, tabelaIR, missing };
}

/** Tabelas que faltam para oferecer a competência; vazio quando o mês pode ser calculado. */
export const missingStateCivilTables = (config: CourtConfig, rules: StateCivilPayrollRules, competence: string) =>
    resolveMonthTables(config, rules, competence).missing;

/** Tabelas da previdência que, no mês, ainda não saíram e são substituídas pela última, com o ano dela. */
export function stateCivilEstimatedTables(config: CourtConfig, rules: StateCivilPayrollRules, competence: string) {
    return [
        { table: 'SPPREV' as const, year: resolveMonthOrLatest(rules.pension.versions, competence)?.estimatedFrom },
        { table: 'INSS' as const, year: resolveRgpsVersion(config, competence)?.estimatedFrom },
    ].filter((item): item is { table: 'SPPREV' | 'INSS'; year: number } => item.year !== undefined);
}

/** Tabelas que mudam os descontos desta pessoa, com a vigência de cada uma. */
export function stateCivilTablesUsed(
    config: CourtConfig, rules: StateCivilPayrollRules, input: StateCivilPayrollInput, competence: string,
): StateCivilTableUse[] {
    const onlyCommission = input.situation === 'so_comissao';
    const use = (label: StateCivilTableUse['label'], from: string, to: string | null | undefined, estimatedFrom?: number): StateCivilTableUse =>
        ({ label, validFrom: from, validTo: to ?? null, ...(estimatedFrom !== undefined && { estimated: true }) });
    const spprev = onlyCommission ? undefined : resolveMonthOrLatest(rules.pension.versions, competence);
    const rgps = onlyCommission || input.pension?.limitedToRgpsCeiling ? resolveRgpsVersion(config, competence) : undefined;
    const { tabelaIR } = resolveStateReferences(config, competence);
    const incomeTax = tabelaIR ? config.historico_ir_metadata?.[tabelaIR] : undefined;
    return [
        ...(spprev ? [use('SPPREV', spprev.version.valid_from, spprev.version.valid_to, spprev.estimatedFrom)] : []),
        ...(rgps ? [use(onlyCommission ? 'INSS' : 'Teto do INSS', rgps.version.valid_from, rgps.version.valid_to, rgps.estimatedFrom)] : []),
        ...(incomeTax ? [use('Imposto de Renda', incomeTax.validFrom, incomeTax.validTo)] : []),
    ];
}

export interface StateCivilDiscounts extends Pick<StateCivilPayrollMemory, 'bases' | 'discounts' | 'incomeTaxDeductions'> {
    totalCents: number;
    incomeTaxMemory: IncomeTaxCalculationMemory;
    /** Base da pensão por percentual. */
    alimonyComposition?: Omit<StateAlimonyComposition, 'extraPays'>;
    pendencies: StateCivilPendencySource[];
}

/** Evento pago à parte do mês: imposto próprio e nome no rótulo de cada desconto. */
export interface StateCivilDiscountEvent {
    /** `mensal`: o rendimento soma com os do mês, e o evento paga só a diferença do imposto. */
    tax: '13' | 'ferias' | 'mensal';
    /** Como em "SPPREV (13º)". */
    suffix: string;
    /** Bases do mês, quando a previdência do evento soma com a dele: o evento paga só a diferença. */
    monthBaseCents?: StateCivilBaseCents;
    /** Descontos do mês, exigidos quando há rendimento tributado pelo imposto `mensal`. */
    month?: StateCivilDiscounts;
}

export type StateCivilBaseCents = Record<StateCivilMonthlyBase, number>;

/** Bases do mês, somadas em separado pela incidência de cada parcela e já sem o abate-teto, quando ele se aplica. */
export function stateCivilMonthBases(parcels: StateCivilParcel[], input: StateCivilPayrollInput, cut?: StateCivilCeilingCut): StateCivilBaseCents {
    const sum = (base: StateCivilMonthlyBase, optional = false) => stateCivilBaseCents(parcels, base, optional) - (cut?.bases[base] ?? 0);
    return { spprev: sum('spprev', input.pension?.includeOptionalParcels === true), iamspe: sum('iamspe'), irrf: sum('irrf') };
}

/**
 * Descontos do mês sobre as parcelas já montadas. A opção da SPPREV não altera as bases do IAMSPE e do IRRF.
 */
export const calculateStateCivilDiscounts = (
    params: IAgencyCalculationParams, config: CourtConfig, rules: StateCivilPayrollRules, input: StateCivilPayrollInput, competence: string,
    parcels: StateCivilParcel[], alimony?: StateAlimonyPlan, cut?: StateCivilCeilingCut,
): StateCivilDiscounts => calculateStateCivilBaseDiscounts(params, config, rules, input, competence,
    stateCivilMonthBases(parcels, input, cut), undefined, monthlyStateCivilAlimony(alimony, parcels), cut);

/** Desconto da pensão, sem a parte que já saiu na antecipação do 13º. */
function describeAlimonyDiscount({ plan, paidCents = 0 }: StateCivilAlimonyShare, alimonyCents: number, base: number | undefined): StateCivilDiscount {
    if (paidCents > alimonyCents) throw new Error(`${plan.label}: o valor já descontado na antecipação passa da pensão sobre o 13º inteiro. Confira.`);
    return {
        id: ALIMONY_ID, label: plan.label, base: base ?? centsToCurrency(plan.fixedCents), source: plan.source,
        ...(plan.mode === 'percentual' && { percent: plan.percent }),
        ...(paidCents > 0 && { monthAmount: centsToCurrency(paidCents) }),
        amount: centsToCurrency(alimonyCents - paidCents),
    };
}

/** Imposto do evento que soma com o mês: o do total menos o do mês. Rendimento isento não paga nem deduz. */
function calculateAddedIncomeTax(
    params: IAgencyCalculationParams, month: StateCivilDiscounts | undefined, taxableCents: number, pensionCents: number, dependentsCents: number, alimonyDeductionCents: number,
) {
    if (taxableCents === 0) return { ...calculateStateMonthlyIncomeTax(params, 0, 0, 0), monthTaxCents: undefined };
    if (!month) throw new Error('Faltam os descontos do mês para apurar o imposto desta verba.');
    const { bases, incomeTaxDeductions: deductions, discounts } = month;
    const sum = (...values: number[]) => sumClosedCents(values.map(value => roundHalfUpToCents(value)));
    const whole = calculateStateMonthlyIncomeTax(params, taxableCents + sum(bases.irrf),
        pensionCents + sum(deductions.previdencia, deductions.previdenciaComplementar), dependentsCents,
        { alimonyDeductionCents: alimonyDeductionCents + sum(deductions.pensaoAlimenticia ?? 0) });
    const monthTaxCents = sum(discounts.find(item => item.id === 'irrf')?.amount ?? 0);
    return { ...whole, taxCents: Math.max(0, whole.taxCents - monthTaxCents), monthTaxCents };
}

/** Previdência, IAMSPE, IRRF e pensão alimentícia sobre bases já somadas, do mês ou de um evento, e já sem o abate-teto. */
export function calculateStateCivilBaseDiscounts(
    params: IAgencyCalculationParams,
    config: CourtConfig,
    rules: StateCivilPayrollRules,
    input: StateCivilPayrollInput,
    competence: string,
    baseCents: StateCivilBaseCents,
    event?: StateCivilDiscountEvent,
    alimony?: StateCivilAlimonyShare,
    cut?: StateCivilCeilingCut,
): StateCivilDiscounts {
    const { rgps, tabelaIR, missing } = resolveMonthTables(config, rules, competence);
    if (!rgps || !tabelaIR || missing.length) {
        throw new Error(`Competência ${competence} não disponível: falta cadastrar ${missing.join(', ')}.`);
    }
    const dependents = params.dependents ?? 0;
    if (!Number.isInteger(dependents) || dependents < 0) throw new Error('Dependentes: informe um número inteiro, a partir de zero.');

    const { spprev: spprevCents, iamspe: iamspeCents, irrf: taxableCents } = baseCents;
    const named = <T extends { label: string }>(items: T[]) =>
        event ? items.map(item => ({ ...item, label: `${item.label} (${event.suffix})` })) : items;

    // A remuneração tributável é o salário de contribuição de quem está só em comissão, salvo a verba em dinheiro, que segue a base da previdência.
    const rgpsCents = event?.tax === 'mensal' ? spprevCents : taxableCents;
    const contributionOf = (ownBaseCents: number, rgpsBaseCents: number) =>
        calculateStateCivilPension({ rules, input, competence, rgps, ownBaseCents, rgpsBaseCents });
    const month = event?.monthBaseCents;
    const sumsWithMonth = month && (input.situation === 'so_comissao' ? rgpsCents : spprevCents) > 0;
    const pension = named(!sumsWithMonth ? contributionOf(spprevCents, rgpsCents)
        : contributionOf(sumClosedCents([spprevCents, month.spprev]), sumClosedCents([rgpsCents, month.irrf])).map((item, index) => {
            const monthAmount = contributionOf(month.spprev, month.irrf)[index]?.amount ?? 0;
            return { ...item, monthAmount, amount: centsToCurrency(roundHalfUpToCents(item.amount) - roundHalfUpToCents(monthAmount)) };
        }));
    const health = named(calculateStateCivilHealthContribution(rules, input.health, competence, iamspeCents));

    const pensionCents = sumClosedCents(pension.map(item => roundHalfUpToCents(item.amount)));
    const dependentsCents = dependents === 0 ? 0
        : roundHalfUpToCents(mulDecimal(dependents, requireLimit(config.values?.deducao_dep, 'Dedução por dependente')));
    const taxParams = { ...params, tabelaIR };
    const computeTax = (alimonyDeductionCents: number) => {
        if (event?.tax === 'mensal') return calculateAddedIncomeTax(taxParams, event.month, taxableCents, pensionCents, dependentsCents, alimonyDeductionCents);
        const result = event ? calculateStateSeparateIncomeTax(taxParams, event.tax, taxableCents, pensionCents, dependentsCents, { alimonyDeductionCents })
            : calculateStateMonthlyIncomeTax(taxParams, taxableCents, pensionCents, dependentsCents, { alimonyDeductionCents });
        return { ...result, monthTaxCents: undefined };
    };
    // O imposto depende da pensão com título, e a pensão por percentual depende do imposto: saem juntos.
    const { alimonyCents, tax, composition } = calculateStateAlimony({
        plan: alimony?.plan, credits: alimony?.credits ?? [], computeTax,
        deductions: [
            ...(cut ? [{ key: cut.discount.id, label: cut.discount.label, cents: cut.grossCents, byDefault: true }] : []),
            ...[...pension, ...health].map(item => ({ key: item.id, label: item.label, cents: roundHalfUpToCents(item.amount), byDefault: false })),
        ],
    });
    const alimonyDiscount = alimony ? named([describeAlimonyDiscount(alimony, alimonyCents, composition?.base)]) : [];
    const { pss = 0, ...otherDeductions } = tax.memory.deducoes;
    const incomeTaxMemory = input.situation === 'so_comissao'
        ? { ...tax.memory, deducoes: { ...otherDeductions, inss: pss } } : tax.memory;

    const discounts: StateCivilDiscount[] = [...(cut ? [cut.discount] : []), ...pension, ...health, ...named([{
        id: 'irrf' as const, label: 'IRRF', base: centsToCurrency(roundHalfUpToCents(tax.memory.baseCalculo)), amount: centsToCurrency(tax.taxCents),
        ...(tax.monthTaxCents !== undefined && { monthAmount: centsToCurrency(tax.monthTaxCents) }),
        source: config.historico_ir_metadata?.[tabelaIR]?.reference ?? '',
    }]), ...alimonyDiscount];
    const [main, complementary] = pension;
    // Falta holerite que confirme o fechamento em centavos dos descontos com regra própria do Estado.
    const rounded = [...pension.filter(item => item.id !== 'inss'), ...health].filter(item => item.amount > 0);
    return {
        bases: { spprev: centsToCurrency(spprevCents), iamspe: centsToCurrency(iamspeCents), irrf: centsToCurrency(taxableCents) },
        discounts,
        incomeTaxDeductions: {
            previdencia: main.amount,
            previdenciaComplementar: complementary?.amount ?? 0,
            dependentes: centsToCurrency(dependentsCents),
            ...(alimony?.plan.hasTitle && { pensaoAlimenticia: centsToCurrency(alimonyCents) }),
            metodo: tax.memory.deducoes.metodoAplicado ?? 'legal',
        },
        totalCents: sumClosedCents(discounts.map(item => roundHalfUpToCents(item.amount))),
        incomeTaxMemory,
        ...(composition && { alimonyComposition: composition }),
        pendencies: [
            ...rounded.map(item => ({ id: rules.cents_rounding.pending_id, subject: item.label, affectsNet: true })),
            ...(input.situation === 'so_comissao' || event ? [] : [{
                id: rules.complementary_pension.pending_id, subject: 'Previdência limitada ao teto do INSS', affectsNet: false,
            }]),
        ],
    };
}
