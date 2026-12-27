import type { CourtConfig } from '../../../../types';
import type { AbateTetoRubricKind } from '../../../../types/constitutionalCeiling';
import { resolveEffectiveConstitutionalCeiling } from '../../../config/constitutionalCeiling';
import { resolveMonth } from '../../../config/monthlyRule';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';

/** Enquadramento no teto. `pending`: não confirmado; fica fora da soma, com ressalva. */
export type StateCeilingKind = AbateTetoRubricKind | 'pending';

export interface StateCeilingComponent {
    code: string;
    label: string;
    amount: number;
    kind: StateCeilingKind;
    provision: string;
}

/** Composição e excesso do teto mensal. */
export interface StateCeiling {
    label: string;
    limit: number;
    limitLabel?: string;
    limitSource?: string;
    base: number;
    /** Excesso sobre o teto. Só é descontado quando `applied` é verdadeiro. */
    amount: number;
    applied: boolean;
    /** Excesso se as parcelas não confirmadas entrassem na soma. */
    amountWithPending?: number;
    components: StateCeilingComponent[];
    /** Fundamentos das parcelas que ficaram fora da soma. */
    excluded: string[];
    source: string;
}

/** O que cada folha escreve nos avisos. */
export interface StateCeilingTexts {
    /** Base da assistência médica com o artigo, como “da CBPM”. */
    medicalBase: string;
    /** Pendência do critério de corte com incidências mistas. */
    mixedPendingId: string;
}

/** Crédito da folha com o quanto dele entra nas bases da previdência, da assistência médica e do IRRF. */
export interface StateCeilingParcel {
    code: string;
    label: string;
    amountCents: number;
    pensionCents?: number;
    medicalCents?: number;
    taxableCents?: number;
}

/** `excesso`: abate não ativado. `misto`: descontos diferentes. `pendentes`: parcela não confirmada. `limite`: teto a conferir. */
export interface StateCeilingNotice {
    key: 'excesso' | 'misto' | 'pendentes' | 'limite';
    message: string;
}

export interface StateCeilingResult {
    /** Composição e excesso. `applied` diz se o abate entrou na folha. */
    ceiling?: StateCeiling;
    limitCents?: number;
    /** Redução do bruto e das bases quando o abate se aplica (ou se aplicaria, no ensaio). */
    cut: { grossCents: number; pensionCents: number; medicalCents: number; taxableCents: number };
    pending: string[];
}

/** O mesmo resultado, com os avisos identificados, para a folha que escreve parte deles de outro modo. */
export interface StateCeilingAssessment extends Omit<StateCeilingResult, 'pending'> {
    notices: StateCeilingNotice[];
}

const LABEL = 'Abate-teto constitucional';
const UNCLASSIFIED = 'Sem enquadramento cadastrado';
const EMPTY: StateCeilingAssessment = { cut: { grossCents: 0, pensionCents: 0, medicalCents: 0, taxableCents: 0 }, notices: [] };

export const formatCeilingAmount = (cents: number) =>
    centsToCurrency(cents).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const listCeilingLabels = (labels: string[]) => new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format([...new Set(labels)]);

function isActive(config: CourtConfig, competence: string): boolean {
    // A ativação não tem fonte própria: vale a única versão que cobre o mês.
    const date = `${competence}-01`;
    const active = (config.abateTetoActivation?.versions ?? []).filter(version =>
        version.valid_from <= date && (version.valid_to === null || version.valid_to >= date));
    return active.length === 1 && active[0].enabled === true;
}

/**
 * Teto da folha mensal, pela regra e pelo limite da configuração.
 * Desligado, ou com o teto do período a conferir, só mostra composição e excesso (ensaio).
 *
 * Quando o excesso envolve parcelas fora de uma das bases (caso misto), a base só cai pelo que é certo:
 * o excesso que essas parcelas não conseguem absorver. O restante vira ressalva.
 */
export function assessStateCeiling(
    config: CourtConfig,
    competence: string,
    parcels: StateCeilingParcel[],
    texts: StateCeilingTexts,
): StateCeilingAssessment {
    const active = isActive(config, competence);
    const rule = resolveMonth(config.abateTetoRules?.versions, competence);
    const [year, month] = competence.split('-').map(Number);
    const reference = resolveEffectiveConstitutionalCeiling(
        config.constitutionalCeilingReference, config.constitutionalCeilingSubcap, year, month);
    if (!rule?.source || !rule.rubrics || !reference) {
        if (active) throw new Error('Abate-teto ativo, mas sem regra ou teto para a competência.');
        return EMPTY;
    }
    const applied = active && !reference.pendingCheck;

    const present = parcels.filter(parcel => parcel.amountCents > 0);
    const kindOf = (code: string) => (rule.rubrics[code]?.kind ?? 'pending') as StateCeilingKind;
    const monthly = present.filter(parcel => kindOf(parcel.code) === 'monthly');
    const unconfirmed = present.filter(parcel => kindOf(parcel.code) === 'pending');
    const sum = (items: StateCeilingParcel[], pick: (item: StateCeilingParcel) => number) => sumClosedCents(items.map(pick));

    const limitCents = roundHalfUpToCents(reference.amount);
    const baseCents = sum(monthly, item => item.amountCents);
    const pendingCents = sum(unconfirmed, item => item.amountCents);
    const excessCents = Math.max(0, baseCents - limitCents);
    const excessWithPendingCents = Math.max(0, baseCents + pendingCents - limitCents);

    const reduction = (contributingCents: number) => ({
        certain: Math.max(0, excessCents - (baseCents - contributingCents)),
        possible: Math.min(excessCents, contributingCents),
    });
    const pension = reduction(sum(monthly, item => item.pensionCents ?? 0));
    const medical = reduction(sum(monthly, item => item.medicalCents ?? 0));
    const taxable = reduction(sum(monthly, item => item.taxableCents ?? 0));
    const uncertain = ([['da previdência', pension], [texts.medicalBase, medical], ['do IRRF', taxable]] as const)
        .map(([name, value]) => ({ name, ...value, open: value.possible - value.certain }))
        .filter(item => item.open > 0);
    const mixedText = applied
        ? `A simulação usa a maior retenção. ${uncertain
            .map(item => `A base ${item.name} pode ser até ${formatCeilingAmount(item.open)} menor`).join('. ')}.`
        : `Com o abate, ${uncertain.map(item => `a base ${item.name} cairia ${item.certain > 0
            ? `de ${formatCeilingAmount(item.certain)} a ${formatCeilingAmount(item.possible)}`
            : `até ${formatCeilingAmount(item.possible)}`}`).join('; ')}.`;

    const notices: StateCeilingNotice[] = [
        ...(excessCents > 0 && !active
            ? [{ key: 'excesso' as const, message: `${LABEL}: a remuneração passa do teto em ${formatCeilingAmount(excessCents)}, e o abate ainda não está ativado. O líquido pode ser menor.` }] : []),
        ...(excessCents > 0 && uncertain.length > 0
            ? [{ key: 'misto' as const, message: `${LABEL}: o excesso envolve parcelas com descontos diferentes e falta o critério do órgão pagador (${texts.mixedPendingId}). ${mixedText}` }] : []),
        ...(excessWithPendingCents > excessCents
            ? [{ key: 'pendentes' as const, message: `${LABEL}: ${listCeilingLabels(unconfirmed.map(item => item.label))} sem enquadramento confirmado, fora da soma. Dentro dela, o excesso seria de ${formatCeilingAmount(excessWithPendingCents)}, e não de ${formatCeilingAmount(excessCents)}.` }] : []),
        ...(excessWithPendingCents > 0 && reference.pendingCheck ? [{ key: 'limite' as const, message: `${LABEL}: ${reference.pendingCheck}` }] : []),
    ];

    const components: StateCeilingComponent[] = present.map(parcel => ({
        code: parcel.code,
        label: parcel.label,
        amount: centsToCurrency(parcel.amountCents),
        kind: kindOf(parcel.code),
        provision: rule.rubrics[parcel.code]?.provision ?? UNCLASSIFIED,
    }));
    return {
        ceiling: {
            label: LABEL,
            limit: centsToCurrency(limitCents),
            ...(reference.subcapLabel ? { limitLabel: reference.subcapLabel } : {}),
            limitSource: reference.source,
            base: centsToCurrency(baseCents),
            amount: centsToCurrency(excessCents),
            applied,
            ...(excessWithPendingCents > excessCents ? { amountWithPending: centsToCurrency(excessWithPendingCents) } : {}),
            components,
            excluded: [...new Set(components.filter(item => item.kind === 'excluded').map(item => item.provision))],
            source: rule.source,
        },
        limitCents,
        cut: { grossCents: excessCents, pensionCents: pension.certain, medicalCents: medical.certain, taxableCents: taxable.certain },
        notices,
    };
}

/** Teto da folha mensal com os avisos em texto. */
export function calculateStateCeiling(...args: Parameters<typeof assessStateCeiling>): StateCeilingResult {
    const { notices, ...result } = assessStateCeiling(...args);
    return { ...result, pending: notices.map(notice => notice.message) };
}
