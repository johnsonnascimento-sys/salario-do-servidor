import type { CourtConfig } from '../../../../types';
import type { MilitaryCeiling, MilitaryCeilingComponent, MilitaryCeilingKind } from '../../../../types/militaryCeiling';
import { resolveEffectiveConstitutionalCeiling } from '../../../config/constitutionalCeiling';
import { resolveMonth } from '../../../config/monthlyRule';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';

/** Crédito da folha com o quanto dele entra nas bases da previdência, da CBPM e do IRRF. */
export interface MilitaryCeilingParcel {
    code: string;
    label: string;
    amountCents: number;
    pensionCents?: number;
    medicalCents?: number;
    taxableCents?: number;
}

export interface MilitaryCeilingResult {
    /** Composição e excesso. `applied` diz se o abate entrou na folha. */
    ceiling?: MilitaryCeiling;
    limitCents?: number;
    /** Redução do bruto e das bases quando o abate se aplica (ou se aplicaria, no ensaio). */
    cut: { grossCents: number; pensionCents: number; medicalCents: number; taxableCents: number };
    pending: string[];
}

const LABEL = 'Abate-teto constitucional';
const UNCLASSIFIED = 'Sem enquadramento cadastrado';
const EMPTY: MilitaryCeilingResult = { cut: { grossCents: 0, pensionCents: 0, medicalCents: 0, taxableCents: 0 }, pending: [] };

export const formatCeilingAmount = (cents: number) =>
    centsToCurrency(cents).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const listLabels = (labels: string[]) => new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format([...new Set(labels)]);

function isActive(config: CourtConfig, competence: string): boolean {
    // A ativação não tem fonte própria: vale a única versão que cobre o mês.
    const date = `${competence}-01`;
    const active = (config.abateTetoActivation?.versions ?? []).filter(version =>
        version.valid_from <= date && (version.valid_to === null || version.valid_to >= date));
    return active.length === 1 && active[0].enabled === true;
}

/**
 * Teto da folha mensal militar (CE/SP, art. 115, XII; STF, Tema 639).
 * Desligado, ou com o teto do período a conferir, só mostra composição e excesso (ensaio).
 *
 * Quando o excesso envolve parcelas fora de uma das bases (caso misto, P-09), a base só cai pelo que é certo:
 * o excesso que essas parcelas não conseguem absorver. O restante vira ressalva.
 */
export function calculateMilitaryCeiling(
    config: CourtConfig,
    competence: string,
    parcels: MilitaryCeilingParcel[],
): MilitaryCeilingResult {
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
    const kindOf = (code: string) => (rule.rubrics[code]?.kind ?? 'pending') as MilitaryCeilingKind;
    const monthly = present.filter(parcel => kindOf(parcel.code) === 'monthly');
    const unconfirmed = present.filter(parcel => kindOf(parcel.code) === 'pending');
    const sum = (items: MilitaryCeilingParcel[], pick: (item: MilitaryCeilingParcel) => number) => sumClosedCents(items.map(pick));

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
    const uncertain = ([['da previdência', pension], ['da CBPM', medical], ['do IRRF', taxable]] as const)
        .map(([name, value]) => ({ name, ...value, open: value.possible - value.certain }))
        .filter(item => item.open > 0);
    const mixedText = applied
        ? `A simulação usa a maior retenção. ${uncertain
            .map(item => `A base ${item.name} pode ser até ${formatCeilingAmount(item.open)} menor`).join('. ')}.`
        : `Com o abate, ${uncertain.map(item => `a base ${item.name} cairia ${item.certain > 0
            ? `de ${formatCeilingAmount(item.certain)} a ${formatCeilingAmount(item.possible)}`
            : `até ${formatCeilingAmount(item.possible)}`}`).join('; ')}.`;

    const pending = [
        ...(excessCents > 0 && !active
            ? [`${LABEL}: a remuneração passa do teto em ${formatCeilingAmount(excessCents)}, e o abate ainda não está ativado. O líquido pode ser menor.`] : []),
        ...(excessCents > 0 && uncertain.length > 0
            ? [`${LABEL}: o excesso envolve parcelas com descontos diferentes e falta o critério do órgão pagador (P-09). ${mixedText}`] : []),
        ...(excessWithPendingCents > excessCents
            ? [`${LABEL}: ${listLabels(unconfirmed.map(item => item.label))} sem enquadramento confirmado, fora da soma. Dentro dela, o excesso seria de ${formatCeilingAmount(excessWithPendingCents)}, e não de ${formatCeilingAmount(excessCents)}.`] : []),
        ...(excessWithPendingCents > 0 && reference.pendingCheck ? [`${LABEL}: ${reference.pendingCheck}`] : []),
    ];

    const components: MilitaryCeilingComponent[] = present.map(parcel => ({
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
        pending,
    };
}
