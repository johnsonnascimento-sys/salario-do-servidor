import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';

/** Escolhas da pessoa para o 13º ou o terço. */
export interface StateExtraCustomization {
    /** Escolha por parcela da composição; ausente, vale o padrão da regra. */
    included?: Record<string, boolean>;
    /** Outras parcelas somadas à base mensal. */
    otherBase?: number;
    /** Valor bruto do holerite, que prevalece sobre a composição. */
    manualGross?: number;
}

/** Parcela da composição, com o valor apurado e se ela entra no cálculo. */
export interface StateExtraRow {
    key: string;
    label: string;
    amount: number;
    included: boolean;
}

/** Parcela candidata à base do 13º ou do terço. */
export interface ExtraCandidate {
    key: string;
    label: string;
    cents: number;
    /** Quanto dela sofre contribuição previdenciária. */
    pensionCents?: number;
    /** Quanto dela entra na base da assistência médica; ausente, a parcela inteira. */
    medicalCents?: number;
    /** Entra sem escolha da pessoa. */
    byDefault: boolean;
}

export const OTHER_BASE_KEY = 'outras';

export function informedExtraCents(value: number | undefined, label: string): number | undefined {
    if (value === undefined) return undefined;
    if (!Number.isFinite(value) || value < 0) throw new Error(`${label} inválido.`);
    return roundHalfUpToCents(value);
}

export const isExtraIncluded = (custom: StateExtraCustomization, key: string, byDefault: boolean) =>
    custom.included?.[key] ?? byDefault;

/** Aplica as escolhas às parcelas e soma as "outras parcelas" informadas. */
export function composeExtraBase(candidates: ExtraCandidate[], custom: StateExtraCustomization, target: string) {
    const other = informedExtraCents(custom.otherBase, `${target}: valor de outras parcelas`) ?? 0;
    const rows = candidates
        .filter(item => item.cents > 0)
        .map(item => ({ ...item, included: isExtraIncluded(custom, item.key, item.byDefault) }));
    const all = [
        ...rows,
        ...(other > 0 ? [{ key: OTHER_BASE_KEY, label: 'Outras parcelas', cents: other, pensionCents: other, medicalCents: other, byDefault: true, included: true }] : []),
    ];
    const selected = all.filter(item => item.included);
    const customized = other > 0 || rows.some(item => item.included !== item.byDefault);
    return {
        selected,
        totalCents: sumClosedCents(selected.map(item => item.cents)),
        pensionCents: sumClosedCents(selected.map(item => item.pensionCents ?? 0)),
        medicalCents: sumClosedCents(selected.map(item => item.medicalCents ?? item.cents)),
        composition: rows.map((item): StateExtraRow => ({
            key: item.key, label: item.label, amount: centsToCurrency(item.cents), included: item.included,
        })),
        pending: customized ? [`${target}: a composição foi personalizada. Confira as parcelas e os descontos no contracheque.`] : [],
    };
}

/** Bruto informado pela pessoa; zero ou vazio mantém o cálculo. */
export function manualExtraCents(custom: StateExtraCustomization, target: string): number | undefined {
    return informedExtraCents(custom.manualGross, `${target}: valor do contracheque`) || undefined;
}

/** Parte da base que contribui, na mesma proporção quando o bruto é o do holerite. */
export const contributionBase = (grossCents: number, computedCents: number, partCents: number) =>
    grossCents === computedCents ? Math.min(computedCents, partCents)
        : computedCents === 0 ? grossCents
            : Math.round(grossCents * Math.min(computedCents, partCents) / computedCents);

export const manualExtraWarning = (target: string) =>
    `${target}: o bruto é o valor informado e prevalece sobre a composição.`;
