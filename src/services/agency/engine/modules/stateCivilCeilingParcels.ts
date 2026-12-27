import type { CourtConfig } from '../../../../types';
import type { StateCivilCeilingMemory } from '../../../../types/stateCivilCeiling';
import type { StateCivilEventId } from '../../../../types/stateCivilEvents';
import type {
    StateCivilDiscount, StateCivilMonthlyBase, StateCivilParcel, StateCivilPayrollInput, StateCivilPendency, StateCivilWarrantMemory,
} from '../../../../types/stateCivilPayroll';
import { centsToCurrency, roundHalfUpToCents } from '../decimalPrecision';
import { assessStateCeiling, formatCeilingAmount, listCeilingLabels, type StateCeilingParcel, type StateCeilingAssessment, type StateCeilingTexts } from './stateCeiling';
import type { StateCivilBaseCents } from './stateCivilDiscounts';
import type { StateCivilEventResult } from './stateCivilEvents';
import { stateCivilBaseCents } from './stateCivilParcels';
import type { StateCivilPendencySource } from './stateCivilPendencies';

export const CEILING_ID = 'abate_teto';
const PENDING_ID = 'T-07';
const WARRANT_CODE = 'diligencias';
const TEXTS: StateCeilingTexts = { medicalBase: 'do IAMSPE', mixedPendingId: PENDING_ID };
/** Código de cada evento na matriz do teto. */
const EVENT_CODES: Record<StateCivilEventId, string> = {
    decimo_terceiro: 'decimo_terceiro', terco_ferias: 'terco_ferias', pecunia_licenca: 'pecunia', pecunia_ferias: 'pecunia',
};

/** Abate de um pagamento: o desconto e quanto sai de cada base. Só existe com a ativação ligada. */
export interface StateCivilCeilingCut {
    grossCents: number;
    bases: StateCivilBaseCents;
    discount: StateCivilDiscount;
}

/** Parcelas do mês com o quanto de cada uma entra nas bases que geram desconto para esta pessoa. */
function monthlyCeilingParcels(parcels: StateCivilParcel[], input: StateCivilPayrollInput): StateCeilingParcel[] {
    const optional = input.pension?.includeOptionalParcels === true;
    return parcels.map(parcel => ({
        code: parcel.id, label: parcel.label, amountCents: roundHalfUpToCents(parcel.amount),
        // O INSS de quem está só em comissão segue a base tributável.
        pensionCents: input.situation === 'so_comissao' ? 0 : stateCivilBaseCents([parcel], 'spprev', optional),
        medicalCents: input.health?.contributes ? stateCivilBaseCents([parcel], 'iamspe') : 0,
        taxableCents: stateCivilBaseCents([parcel], 'irrf'),
    }));
}

const cutBases = ({ cut }: StateCeilingAssessment): StateCivilBaseCents => ({ spprev: cut.pensionCents, iamspe: cut.medicalCents, irrf: cut.taxableCents });

const describeCut = (label: string, baseCents: number, excessCents: number, source: string): StateCivilDiscount =>
    ({ id: CEILING_ID, label, base: centsToCurrency(baseCents), amount: centsToCurrency(excessCents), source });

/** Abate da folha do mês. Ausente com a ativação desligada ou sem excesso: nada muda nas bases nem no líquido. */
export function cutStateCivilMonth(config: CourtConfig, competence: string, parcels: StateCivilParcel[], input: StateCivilPayrollInput): StateCivilCeilingCut | undefined {
    const result = assessStateCeiling(config, competence, monthlyCeilingParcels(parcels, input), TEXTS);
    const { ceiling, cut } = result;
    if (!ceiling?.applied || cut.grossCents === 0) return undefined;
    return { grossCents: cut.grossCents, bases: cutBases(result), discount: describeCut(ceiling.label, roundHalfUpToCents(ceiling.base), cut.grossCents, ceiling.source) };
}

/**
 * Abate do 13º ou do terço, comparado sozinho com o limite. Cada base cai só até o limite: é a redução certa
 * quando parte do evento não contribui. `mixed` diz que ela poderia ser maior.
 */
export function cutStateCivilEvent(
    config: CourtConfig, competence: string,
    { code, label, grossCents, bases }: { code: string; label: string; grossCents: number; bases?: StateCivilBaseCents },
): (StateCivilCeilingCut & { reduced: StateCivilBaseCents; mixed: boolean }) | undefined {
    const { ceiling, limitCents = 0 } = assessStateCeiling(config, competence, [{ code, label, amountCents: grossCents }], TEXTS);
    if (!ceiling?.applied || ceiling.components[0]?.kind !== 'separate' || grossCents <= limitCents) return undefined;
    const before = bases ?? { spprev: 0, iamspe: 0, irrf: 0 };
    const reduce = (base: StateCivilMonthlyBase) => Math.min(before[base], limitCents);
    const reduced = { spprev: reduce('spprev'), iamspe: reduce('iamspe'), irrf: reduce('irrf') };
    return {
        grossCents: grossCents - limitCents, reduced,
        bases: { spprev: before.spprev - reduced.spprev, iamspe: before.iamspe - reduced.iamspe, irrf: before.irrf - reduced.irrf },
        discount: describeCut(`${ceiling.label} (${label})`, grossCents, grossCents - limitCents, ceiling.source),
        mixed: Object.values(before).some(cents => cents > 0 && cents < grossCents),
    };
}

interface CeilingContext {
    config: CourtConfig;
    competence: string;
    input: StateCivilPayrollInput;
    parcels: StateCivilParcel[];
    /** Bases do mês antes do abate. */
    baseCents: StateCivilBaseCents;
    events: StateCivilEventResult[];
    warrants?: StateCivilWarrantMemory;
    /** Abate já descontado do mês. */
    cut?: StateCivilCeilingCut;
}

const inCurrency = ({ spprev, iamspe, irrf }: StateCivilBaseCents) =>
    ({ spprev: centsToCurrency(spprev), iamspe: centsToCurrency(iamspe), irrf: centsToCurrency(irrf) });

/** Conferência do teto com todos os créditos da folha: composição, excesso, pagamentos à parte e avisos. */
export function describeStateCivilCeiling({ config, competence, input, parcels, baseCents, events, warrants, cut }: CeilingContext): {
    memory?: StateCivilCeilingMemory; notices: StateCivilPendency[]; pendencies: StateCivilPendencySource[];
} {
    const result = assessStateCeiling(config, competence, [
        ...monthlyCeilingParcels(parcels, input),
        ...events.map(({ event, grossCents }) => ({ code: EVENT_CODES[event.id], label: event.creditLabel, amountCents: grossCents })),
        ...(warrants ? [{ code: WARRANT_CODE, label: warrants.label, amountCents: roundHalfUpToCents(warrants.total) }] : []),
    ], TEXTS);
    const { ceiling, limitCents = 0 } = result;
    if (!ceiling) return { notices: [], pendencies: [] };
    const { label, applied, components, amountWithPending } = ceiling;
    if (applied && result.cut.grossCents !== (cut?.grossCents ?? 0)) {
        throw new Error(`${label}: a matriz soma ao mês uma verba paga à parte. Classifique-a como apurada em separado ou pendente.`);
    }

    const separate = components.filter(item => item.kind === 'separate').map(({ code, label: name, amount }) => ({
        code, label: name, base: amount, amount: centsToCurrency(Math.max(0, roundHalfUpToCents(amount) - limitCents)),
    }));
    const unclassified = components.filter(item => item.kind === 'pending').map(item => item.label);
    const mixed = events.filter(item => item.ceilingMixed).map(item => item.event.creditLabel);
    // O texto já nomeia as verbas: o aviso fica no cartão do teto e no resultado, sem se repetir no cartão de cada uma.
    const notice = (key: string, message: string, affectsNet = true): StateCivilPendency =>
        ({ id: `${CEILING_ID}_${key}`, message, subjects: [], affectsNet });
    const removed = cutBases(result);
    const { excluded: _excluded, ...detail } = ceiling;
    return {
        memory: {
            ...detail, separate,
            ...(ceiling.amount > 0 && { bases: {
                before: inCurrency(baseCents),
                after: inCurrency({ spprev: baseCents.spprev - removed.spprev, iamspe: baseCents.iamspe - removed.iamspe, irrf: baseCents.irrf - removed.irrf }),
            } }),
        },
        notices: [
            // O excesso sem corte já é o aviso da pendência, e a verba pendente avisa mesmo longe do limite.
            ...result.notices.filter(item => item.key === 'misto' || item.key === 'limite').map(item => notice(item.key, item.message)),
            ...(mixed.length > 0 ? [notice('misto_eventos',
                `${label}: falta o critério de distribuição do excesso entre parcelas com descontos diferentes (${PENDING_ID}): ${listCeilingLabels(mixed)}. A simulação usa a maior retenção.`)] : []),
            ...(unclassified.length > 0 ? [notice('pendentes', [
                `${label}: falta confirmar se entram no limite: ${listCeilingLabels(unclassified)}. Ficaram fora da soma.`,
                ...(amountWithPending === undefined ? [] : [`Dentro dela, o excesso seria de ${formatCeilingAmount(roundHalfUpToCents(amountWithPending))}, e não de ${formatCeilingAmount(roundHalfUpToCents(ceiling.amount))}.`]),
            ].join(' '), amountWithPending !== undefined)] : []),
        ],
        pendencies: applied ? [] : [
            ...(ceiling.amount > 0 ? [label] : []), ...separate.filter(item => item.amount > 0).map(item => `${label}: ${item.label}`),
        ].map(subject => ({ id: PENDING_ID, subject, affectsNet: true })),
    };
}
