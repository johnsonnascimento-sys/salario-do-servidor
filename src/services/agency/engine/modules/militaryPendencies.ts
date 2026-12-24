import type { MilitaryEntrega3Memory, MilitaryExtraDuty, MilitaryExtraPay } from '../../../../types/militaryPayroll';

export const MUNICIPAL_TAX_LABEL = 'IR retido pelo município';

/** Ressalvas que impedem tratar o líquido como definitivo (incidência ou dado não confirmado). */
export function collectMilitaryPendingWarnings(
    entrega3?: MilitaryEntrega3Memory,
    duty?: MilitaryExtraDuty,
    extras: (MilitaryExtraPay | undefined)[] = [],
): string[] {
    return [...new Set([
        ...(entrega3?.pendingItems ?? []).map(item => `${item.rubric}: ${item.message}`),
        ...(duty?.pending ?? []),
        ...extras.flatMap(extra => extra?.pending ?? []),
    ])];
}
