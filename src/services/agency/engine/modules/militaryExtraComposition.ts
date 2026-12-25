import type { MilitaryExtraCustomization, MilitaryExtraRow } from '../../../../types/militaryPayroll';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';

/** Parcela candidata à base do 13º ou do terço. */
export interface ExtraCandidate {
    key: string;
    label: string;
    cents: number;
    /** Quanto dela sofre contribuição previdenciária. */
    pensionCents?: number;
    /** Entra sem escolha da pessoa. */
    byDefault: boolean;
}

export const OTHER_BASE_KEY = 'outras';

export function informedExtraCents(value: number | undefined, label: string): number | undefined {
    if (value === undefined) return undefined;
    if (!Number.isFinite(value) || value < 0) throw new Error(`${label} inválido.`);
    return roundHalfUpToCents(value);
}

export const isExtraIncluded = (custom: MilitaryExtraCustomization, key: string, byDefault: boolean) =>
    custom.included?.[key] ?? byDefault;

/** Aplica as escolhas às parcelas e soma as "outras parcelas" informadas. */
export function composeExtraBase(candidates: ExtraCandidate[], custom: MilitaryExtraCustomization, target: string) {
    const other = informedExtraCents(custom.otherBase, `${target}: valor de outras parcelas`) ?? 0;
    const rows = candidates
        .filter(item => item.cents > 0)
        .map(item => ({ ...item, included: isExtraIncluded(custom, item.key, item.byDefault) }));
    const all = [
        ...rows,
        ...(other > 0 ? [{ key: OTHER_BASE_KEY, label: 'Outras parcelas', cents: other, pensionCents: other, byDefault: true, included: true }] : []),
    ];
    const selected = all.filter(item => item.included);
    const customized = other > 0 || rows.some(item => item.included !== item.byDefault);
    return {
        selected,
        totalCents: sumClosedCents(selected.map(item => item.cents)),
        pensionCents: sumClosedCents(selected.map(item => item.pensionCents ?? 0)),
        composition: rows.map((item): MilitaryExtraRow => ({
            key: item.key, label: item.label, amount: centsToCurrency(item.cents), included: item.included,
        })),
        pending: customized ? [`${target}: a composição foi personalizada. Confira as parcelas e os descontos no holerite.`] : [],
    };
}

/** Bruto informado pela pessoa; zero ou vazio mantém o cálculo. */
export function manualExtraCents(custom: MilitaryExtraCustomization, target: string): number | undefined {
    return informedExtraCents(custom.manualGross, `${target}: valor do holerite`) || undefined;
}

export const manualExtraWarning = (target: string) =>
    `${target}: o bruto é o valor informado e prevalece sobre a composição.`;
