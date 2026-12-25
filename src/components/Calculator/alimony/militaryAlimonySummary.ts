import type { MilitaryAlimonyMemory } from '../../../types/militaryPayroll';

/** Linhas do detalhamento do cálculo da pensão da folha militar. */
export function alimonySummaryLines(alimony: MilitaryAlimonyMemory) {
    const { composition } = alimony;
    return [
        ...(composition ? [{ label: 'Base líquida da pensão', value: composition.base, isDiscount: false }] : []),
        { label: alimony.label, value: alimony.amount, isDiscount: true },
        ...(alimony.thirteenthAmount ? [{ label: `${alimony.label} sobre o 13º`, value: alimony.thirteenthAmount, isDiscount: true }] : []),
        ...(alimony.vacationAmount ? [{ label: `${alimony.label} sobre as férias`, value: alimony.vacationAmount, isDiscount: true }] : []),
    ];
}
