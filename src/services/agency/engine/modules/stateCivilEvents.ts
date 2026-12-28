import type { CourtConfig } from '../../../../types';
import type { IncomeTaxCalculationMemory } from '../../../../types/incomeTax';
import type { StateAlimonyRow } from '../../../../types/stateAlimony';
import type { StateCivilEventId, StateCivilEventMemory, StateCivilEventOptions } from '../../../../types/stateCivilEvents';
import type {
    StateCivilBase, StateCivilDiscount, StateCivilIncidence, StateCivilMonthlyBase, StateCivilParcel, StateCivilPayrollInput, StateCivilPayrollRules,
    StateCivilPendency, StateCivilPositions, StateCivilRubric,
} from '../../../../types/stateCivilPayroll';
import { resolveMonth } from '../../../config/monthlyRule';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import type { StateAlimonyPlan } from './stateAlimony';
import { cutStateCivilEvent, type StateCivilCeilingCut } from './stateCivilCeilingParcels';
import { eventStateCivilAlimony, isStateCivilEventInAlimony } from './stateCivilAlimony';
import { calculateStateCivilBaseDiscounts, missingStateCivilTables, stateCivilEstimatedTables, type StateCivilBaseCents, type StateCivilDiscountEvent } from './stateCivilDiscounts';
import { calculateStateCivilEarnings } from './stateCivilEarnings';
import type { StateCivilPendencySource } from './stateCivilPendencies';
import { DESIGNATION_ID } from './stateCivilSubstitution';
import { contributionBase, isExtraIncluded, type ExtraCandidate } from './stateExtraComposition';
import { resolveStateReferences } from './stateRuleVersions';

/** O que todo evento recebe da folha. */
export interface StateCivilEventContext {
    params: IAgencyCalculationParams;
    config: CourtConfig;
    rules: StateCivilPayrollRules;
    positions: StateCivilPositions;
    input: StateCivilPayrollInput;
    competence: string;
    /** Parcelas do mês da folha. */
    parcels: StateCivilParcel[];
    /** Pensão alimentícia já validada. */
    alimony?: StateAlimonyPlan;
    /** Abate-teto do mês; ausente quando ele não se aplica. */
    ceilingCut?: StateCivilCeilingCut;
}

export interface StateCivilEventResult {
    event: StateCivilEventMemory;
    netCents: number;
    grossCents: number;
    discountCents: number;
    incomeTaxMemory?: IncomeTaxCalculationMemory;
    /** Linha do evento na base da pensão; ausente quando ele sai sem descontos. */
    alimonyRow?: StateAlimonyRow;
    /** Abate-teto aplicado a evento com parcelas de descontos diferentes. */
    ceilingMixed?: boolean;
    pendencies: StateCivilPendencySource[];
    notices: StateCivilPendency[];
}

const MONTHLY_BASES: StateCivilMonthlyBase[] = ['spprev', 'iamspe', 'irrf'];

/** Rubrica do evento, com o nome e as bases da configuração. */
export function requireStateCivilEventRubric(rules: StateCivilPayrollRules, id: string, label: string): StateCivilRubric {
    const rubric = rules.rubrics.find(item => item.id === id);
    if (!rubric) throw new Error(`${label}: incidências ainda não cadastradas na configuração.`);
    return rubric;
}

export const formatStateCompetence = (competence: string) => `${competence.slice(5)}/${competence.slice(0, 4)}`;

/**
 * O mês faz parte desta folha e tem todas as tabelas. A de vencimentos não tem fim previsto, mas pode mudar com o ano.
 * Mês com tabela estimada só serve de referência para uma folha que também é estimativa.
 */
const hasStateCivilTables = ({ rules, positions, config, competence: payroll }: StateCivilEventContext, competence: string) =>
    competence >= rules.first_competence && resolveMonth(positions.versions, competence) !== undefined
    && resolveStateReferences(config, competence).periodo !== undefined && missingStateCivilTables(config, rules, competence).length === 0
    && (stateCivilEstimatedTables(config, rules, competence).length === 0 || stateCivilEstimatedTables(config, rules, payroll).length > 0);

/** Mês da tabela do evento; sem tabela cadastrada, vale o da folha, com aviso. */
export function resolveReference(context: StateCivilEventContext, wanted: string) {
    const available = wanted === context.competence || hasStateCivilTables(context, wanted);
    return { reference: available ? wanted : context.competence, missing: available ? undefined : wanted };
}

/** Parcelas do mês de referência, sem a substituição, que é eventual e cada evento trata à parte. */
export const referenceParcels = ({ input, rules, positions, config }: StateCivilEventContext, reference: string) =>
    calculateStateCivilEarnings({ ...input, substitutions: undefined }, rules, positions, config, reference).parcels;

const addonCents = (parcels: StateCivilParcel[]) => sumClosedCents(parcels
    .filter(parcel => parcel.origin === 'qualificacao' || parcel.origin === 'tempo_servico').map(parcel => roundHalfUpToCents(parcel.amount)));

/**
 * Designação do mês com o AQ, os quinquênios e a sexta-parte que ela gera, em um item só: o evento inclui ou retira
 * tudo junto. `others` são as parcelas do mês sem ela.
 */
export function designationParcels({ input, rules, positions, config, competence, parcels }: StateCivilEventContext) {
    const designation = parcels.find(parcel => parcel.id === DESIGNATION_ID);
    if (!designation) return { others: parcels, designation: [] };
    const others = calculateStateCivilEarnings({ ...input, substitutions: input.substitutions?.filter(item => !item.designated) },
        rules, positions, config, competence).parcels;
    const amount = centsToCurrency(roundHalfUpToCents(designation.amount) + addonCents(parcels) - addonCents(others));
    return { others, designation: [{ ...designation, label: `${designation.label}, com os adicionais`, amount }] };
}

export const missingTableMessage = (missing: string, used: string) =>
    `Não há tabela cadastrada para ${formatStateCompetence(missing)}. A conta usa a de ${formatStateCompetence(used)}.`;

const offered: StateCivilIncidence[] = ['yes', 'average', 'option_off'];

/** Incidência da parcela no evento. Sem regra definida, o cálculo é recusado, nunca tratado como zero. */
export function stateCivilEventIncidence(parcel: StateCivilParcel, base: Extract<StateCivilBase, 'thirteenth' | 'vacation'>, target: string): StateCivilIncidence {
    const incidence = parcel.bases[base];
    if (incidence !== 'no' && !offered.includes(incidence)) throw new Error(`${target}: ${parcel.label} não tem regra definida para esta base.`);
    return incidence;
}

/** Quanto da parcela entra em cada desconto do evento, pela incidência dela no mês. */
export function stateCivilContributionParts(parcel: Pick<StateCivilParcel, 'bases'>, cents: number, input: StateCivilPayrollInput) {
    const optional = input.pension?.includeOptionalParcels === true;
    const { spprev, iamspe } = parcel.bases;
    return {
        pensionCents: spprev === 'yes' || (spprev === 'option_off' && optional) ? cents : 0,
        medicalCents: iamspe === 'yes' ? cents : 0,
    };
}

export const stateCivilEventCandidate = (parcel: StateCivilParcel, input: StateCivilPayrollInput, byDefault: boolean): ExtraCandidate => {
    const cents = roundHalfUpToCents(parcel.amount);
    return { key: parcel.id, label: parcel.label, cents, byDefault, ...stateCivilContributionParts(parcel, cents, input) };
};

/** Avisos das parcelas da composição e das bases do evento. O padrão que a pessoa trocou deixa de avisar. */
export function stateCivilEventPendencies(
    { rules }: StateCivilEventContext, rubric: StateCivilRubric, base: Extract<StateCivilBase, 'thirteenth' | 'vacation'>,
    options: StateCivilEventOptions, composition: StateCivilEventMemory['composition'], netBases: StateCivilMonthlyBase[],
): StateCivilPendencySource[] {
    return [
        ...composition.flatMap(row => {
            const parcel = rules.rubrics.find(item => item.id === row.key);
            const id = parcel?.pending?.[base];
            const byDefault = ['yes', 'average'].includes(parcel?.bases[base] ?? 'no');
            return id && isExtraIncluded(options, row.key, byDefault) === byDefault ? [{ id, subject: `${rubric.label}: ${row.label}`, affectsNet: true }] : [];
        }),
        ...MONTHLY_BASES.flatMap(item => {
            const id = rubric.pending?.[item];
            return id ? [{ id, subject: rubric.label, affectsNet: netBases.includes(item) }] : [];
        }),
    ];
}

export const stateCivilEventNotice = (id: StateCivilEventId, label: string) => (key: string, message: string): StateCivilPendency =>
    ({ id: `${id}_${key}`, message, subjects: [label], affectsNet: true });

export interface StateCivilEventAmounts {
    /** Bruto pela composição, antes do valor informado. */
    computedCents: number;
    /** Partes do bruto que entram na previdência e no IAMSPE. */
    pensionCents: number;
    medicalCents: number;
    manualCents?: number;
}

/** Bases do evento: a parte de cada parcela, na mesma proporção quando o bruto é o do demonstrativo. */
export function stateCivilEventBases(rubric: StateCivilRubric, { computedCents, pensionCents, medicalCents, manualCents }: StateCivilEventAmounts): StateCivilBaseCents {
    const grossCents = manualCents ?? computedCents;
    const part = (base: StateCivilMonthlyBase, cents: number) => {
        const incidence = rubric.bases[base];
        if (incidence !== 'yes' && incidence !== 'no' && incidence !== 'option_off') {
            throw new Error(`${rubric.label}: incidência sem regra definida.`);
        }
        return incidence === 'yes' ? contributionBase(grossCents, computedCents, cents) : 0;
    };
    return { spprev: part('spprev', pensionCents), iamspe: part('iamspe', medicalCents), irrf: part('irrf', computedCents) };
}

interface CloseEventOptions {
    rubric: StateCivilRubric;
    creditLabel: string;
    source: string;
    amounts: StateCivilEventAmounts;
    composition: StateCivilEventMemory['composition'];
    /** Ausente quando o evento não tem desconto neste pagamento. */
    discount?: { event: StateCivilDiscountEvent; bases: StateCivilBaseCents; input: StateCivilPayrollInput };
    /** Descontos que não são tributo, como a antecipação já paga. */
    others?: StateCivilDiscount[];
    /** Pensão já descontada na antecipação. */
    alimonyPaidCents?: number;
    detail?: Pick<StateCivilEventMemory, 'thirteenth' | 'vacation' | 'leaveCash'>;
}

/** Fecha o evento: descontos próprios, líquido e memória. Nada daqui entra nas bases do mês. */
export function closeStateCivilEvent(
    { params, config, rules, competence, alimony }: StateCivilEventContext, id: StateCivilEventId,
    { rubric, creditLabel, source, amounts, composition, discount, others = [], alimonyPaidCents, detail }: CloseEventOptions,
): Omit<StateCivilEventResult, 'notices'> {
    const grossCents = amounts.manualCents ?? amounts.computedCents;
    const share = eventStateCivilAlimony(alimony, id, rubric.id, creditLabel, grossCents);
    const cut = cutStateCivilEvent(config, competence, { code: rubric.id, label: creditLabel, grossCents, bases: discount?.bases });
    const result = discount && calculateStateCivilBaseDiscounts(params, config, rules, discount.input, competence, cut?.reduced ?? discount.bases, discount.event,
        share && { ...share, paidCents: alimonyPaidCents }, cut);
    const discounts = [...(result?.discounts ?? (cut ? [cut.discount] : [])), ...others];
    const discountCents = sumClosedCents(discounts.map(item => roundHalfUpToCents(item.amount)));
    return {
        event: {
            id, label: rubric.label, code: rubric.code, creditLabel, source,
            gross: centsToCurrency(grossCents), manual: amounts.manualCents !== undefined, composition,
            bases: result?.bases ?? { spprev: 0, iamspe: 0, irrf: 0 },
            discounts, net: centsToCurrency(grossCents - discountCents), ...detail,
        },
        grossCents, discountCents, netCents: grossCents - discountCents,
        incomeTaxMemory: result?.incomeTaxMemory,
        ...(cut?.mixed && { ceilingMixed: true }),
        ...(alimony && discount && grossCents > 0 && { alimonyRow: {
            key: id, label: creditLabel, amount: centsToCurrency(grossCents), included: isStateCivilEventInAlimony(alimony, id, rubric.id),
        } }),
        pendencies: [
            ...(amounts.manualCents === undefined && grossCents > 0
                ? [{ id: rules.cents_rounding.pending_id, subject: creditLabel, affectsNet: true }] : []),
            ...(result?.pendencies ?? []),
        ],
    };
}
