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
import { calculateStateCivilPension } from './stateCivilPension';
import type { StateCivilPendencySource } from './stateCivilPendencies';
import { calculateStateMonthlyIncomeTax } from './stateIncomeTax';
import { requireLimit, resolveStateReferences } from './stateRuleVersions';

function resolveMonthTables(config: CourtConfig, rules: StateCivilPayrollRules, competence: string) {
    const [year, month] = competence.split('-').map(Number);
    const rgps = resolveMonth(config.rgps?.versions.map(version => (
        { ...version, valid_from: version.validFrom, valid_to: version.validTo ?? null })), competence);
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

/** Soma das parcelas de uma base. Incidência sem padrão definido é recusada, nunca tratada como zero. */
function baseCents(parcels: StateCivilParcel[], base: StateCivilMonthlyBase, includeOptional: boolean): number {
    return sumClosedCents(parcels.map(parcel => {
        const incidence = parcel.bases[base];
        if (incidence === 'yes' || (incidence === 'option_off' && includeOptional)) return roundHalfUpToCents(parcel.amount);
        if (incidence === 'no' || incidence === 'option_off') return 0;
        throw new Error(`${parcel.label}: incidência sem regra definida para a folha do mês.`);
    }));
}

export interface StateCivilDiscounts extends Pick<StateCivilPayrollMemory, 'bases' | 'discounts' | 'incomeTaxDeductions'> {
    totalCents: number;
    incomeTaxMemory: IncomeTaxCalculationMemory;
    pendencies: StateCivilPendencySource[];
}

/**
 * Descontos do mês sobre as parcelas já montadas. Cada base é somada em separado, pela incidência
 * de cada parcela: a opção da SPPREV não altera as bases do IAMSPE e do IRRF.
 */
export function calculateStateCivilDiscounts(
    params: IAgencyCalculationParams,
    config: CourtConfig,
    rules: StateCivilPayrollRules,
    input: StateCivilPayrollInput,
    competence: string,
    parcels: StateCivilParcel[],
): StateCivilDiscounts {
    const { rgps, tabelaIR, missing } = resolveMonthTables(config, rules, competence);
    if (!rgps || !tabelaIR || missing.length) {
        throw new Error(`Competência ${competence} não disponível: falta cadastrar ${missing.join(', ')}.`);
    }
    const dependents = params.dependents ?? 0;
    if (!Number.isInteger(dependents) || dependents < 0) throw new Error('Dependentes: informe um número inteiro, a partir de zero.');

    const spprevCents = baseCents(parcels, 'spprev', input.pension?.includeOptionalParcels === true);
    const iamspeCents = baseCents(parcels, 'iamspe', false);
    const taxableCents = baseCents(parcels, 'irrf', false);

    const pension = calculateStateCivilPension({
        // A remuneração tributável é o salário de contribuição de quem está só em comissão.
        rules, input, competence, rgps, ownBaseCents: spprevCents, rgpsBaseCents: taxableCents,
    });
    const health = calculateStateCivilHealthContribution(rules, input.health, competence, iamspeCents);

    const pensionCents = sumClosedCents(pension.map(item => roundHalfUpToCents(item.amount)));
    const dependentsCents = dependents === 0 ? 0
        : roundHalfUpToCents(mulDecimal(dependents, requireLimit(config.values?.deducao_dep, 'Dedução por dependente')));
    const tax = calculateStateMonthlyIncomeTax({ ...params, tabelaIR }, taxableCents, pensionCents, dependentsCents);
    const { pss = 0, ...otherDeductions } = tax.memory.deducoes;
    const incomeTaxMemory = input.situation === 'so_comissao'
        ? { ...tax.memory, deducoes: { ...otherDeductions, inss: pss } } : tax.memory;

    const discounts: StateCivilDiscount[] = [...pension, ...health, {
        id: 'irrf', label: 'IRRF', base: centsToCurrency(roundHalfUpToCents(tax.memory.baseCalculo)), amount: centsToCurrency(tax.taxCents),
        source: config.historico_ir_metadata?.[tabelaIR]?.reference ?? '',
    }];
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
            ...(input.situation === 'so_comissao' ? [] : [{
                id: rules.complementary_pension.pending_id, subject: 'Previdência limitada ao teto do INSS', affectsNet: false,
            }]),
        ],
    };
}
