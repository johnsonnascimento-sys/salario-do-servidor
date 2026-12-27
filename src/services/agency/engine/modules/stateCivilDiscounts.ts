import type { CourtConfig } from '../../../../types';
import type { IncomeTaxCalculationMemory } from '../../../../types/incomeTax';
import type {
    StateCivilDiscount,
    StateCivilMonthlyBase,
    StateCivilParcel,
    StateCivilPayrollInput,
    StateCivilPayrollMemory,
    StateCivilPayrollRules,
} from '../../../../types/stateCivilPayroll';
import { resolveEffectiveConstitutionalCeiling } from '../../../config/constitutionalCeiling';
import { resolveMonth } from '../../../config/monthlyRule';
import { centsToCurrency, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { calculateStateCivilHealthContribution } from './stateCivilHealthContribution';
import { stateCivilBaseCents } from './stateCivilParcels';
import { calculateStateCivilPension, resolveRgpsTable } from './stateCivilPension';
import type { StateCivilPendencySource } from './stateCivilPendencies';
import { calculateStateMonthlyIncomeTax, calculateStateSeparateIncomeTax } from './stateIncomeTax';
import { requireLimit, resolveStateReferences } from './stateRuleVersions';

function resolveMonthTables(config: CourtConfig, rules: StateCivilPayrollRules, competence: string) {
    const [year, month] = competence.split('-').map(Number);
    const rgps = resolveRgpsTable(config, competence);
    const { tabelaIR } = resolveStateReferences(config, competence);
    const missing = [
        !resolveMonth(rules.pension.versions, competence) && 'SPPREV',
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

export interface StateCivilDiscounts extends Pick<StateCivilPayrollMemory, 'bases' | 'discounts' | 'incomeTaxDeductions'> {
    totalCents: number;
    incomeTaxMemory: IncomeTaxCalculationMemory;
    pendencies: StateCivilPendencySource[];
}

/** Evento pago à parte do mês: imposto próprio e nome no rótulo de cada desconto. */
export interface StateCivilDiscountEvent {
    tax: '13' | 'ferias';
    /** Como em "SPPREV (13º)". */
    suffix: string;
    /** Bases do mês, quando a previdência do evento soma com a dele: o evento paga só a diferença. */
    monthBaseCents?: StateCivilBaseCents;
}

export type StateCivilBaseCents = Record<StateCivilMonthlyBase, number>;

/**
 * Descontos do mês sobre as parcelas já montadas. Cada base é somada em separado, pela incidência
 * de cada parcela: a opção da SPPREV não altera as bases do IAMSPE e do IRRF.
 */
export const calculateStateCivilDiscounts = (
    params: IAgencyCalculationParams, config: CourtConfig, rules: StateCivilPayrollRules, input: StateCivilPayrollInput, competence: string,
    parcels: StateCivilParcel[],
): StateCivilDiscounts => calculateStateCivilBaseDiscounts(params, config, rules, input, competence, {
    spprev: stateCivilBaseCents(parcels, 'spprev', input.pension?.includeOptionalParcels === true),
    iamspe: stateCivilBaseCents(parcels, 'iamspe'),
    irrf: stateCivilBaseCents(parcels, 'irrf'),
});

/** Previdência, IAMSPE e IRRF sobre bases já somadas, do mês ou de um evento. */
export function calculateStateCivilBaseDiscounts(
    params: IAgencyCalculationParams,
    config: CourtConfig,
    rules: StateCivilPayrollRules,
    input: StateCivilPayrollInput,
    competence: string,
    baseCents: StateCivilBaseCents,
    event?: StateCivilDiscountEvent,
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

    // A remuneração tributável é o salário de contribuição de quem está só em comissão.
    const contributionOf = (ownBaseCents: number, rgpsBaseCents: number) =>
        calculateStateCivilPension({ rules, input, competence, rgps, ownBaseCents, rgpsBaseCents });
    const month = event?.monthBaseCents;
    const sumsWithMonth = month && (input.situation === 'so_comissao' ? taxableCents : spprevCents) > 0;
    const pension = named(!sumsWithMonth ? contributionOf(spprevCents, taxableCents)
        : contributionOf(sumClosedCents([spprevCents, month.spprev]), sumClosedCents([taxableCents, month.irrf])).map((item, index) => {
            const monthAmount = contributionOf(month.spprev, month.irrf)[index]?.amount ?? 0;
            return { ...item, monthAmount, amount: centsToCurrency(roundHalfUpToCents(item.amount) - roundHalfUpToCents(monthAmount)) };
        }));
    const health = named(calculateStateCivilHealthContribution(rules, input.health, competence, iamspeCents));

    const pensionCents = sumClosedCents(pension.map(item => roundHalfUpToCents(item.amount)));
    const dependentsCents = dependents === 0 ? 0
        : roundHalfUpToCents(mulDecimal(dependents, requireLimit(config.values?.deducao_dep, 'Dedução por dependente')));
    const taxParams = { ...params, tabelaIR };
    const tax = event ? calculateStateSeparateIncomeTax(taxParams, event.tax, taxableCents, pensionCents, dependentsCents)
        : calculateStateMonthlyIncomeTax(taxParams, taxableCents, pensionCents, dependentsCents);
    const { pss = 0, ...otherDeductions } = tax.memory.deducoes;
    const incomeTaxMemory = input.situation === 'so_comissao'
        ? { ...tax.memory, deducoes: { ...otherDeductions, inss: pss } } : tax.memory;

    const discounts: StateCivilDiscount[] = [...pension, ...health, ...named([{
        id: 'irrf' as const, label: 'IRRF', base: centsToCurrency(roundHalfUpToCents(tax.memory.baseCalculo)), amount: centsToCurrency(tax.taxCents),
        source: config.historico_ir_metadata?.[tabelaIR]?.reference ?? '',
    }])];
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
            metodo: tax.memory.deducoes.metodoAplicado ?? 'legal',
        },
        totalCents: sumClosedCents(discounts.map(item => roundHalfUpToCents(item.amount))),
        incomeTaxMemory,
        pendencies: [
            ...rounded.map(item => ({ id: rules.cents_rounding.pending_id, subject: item.label, affectsNet: true })),
            ...(input.situation === 'so_comissao' || event ? [] : [{
                id: rules.complementary_pension.pending_id, subject: 'Previdência limitada ao teto do INSS', affectsNet: false,
            }]),
        ],
    };
}
