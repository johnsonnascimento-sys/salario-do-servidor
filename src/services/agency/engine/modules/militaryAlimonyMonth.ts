import type { MilitaryAlimonyComposition, MilitaryEventParcel } from '../../../../types/militaryPayroll';
import { roundHalfUpToCents } from '../decimalPrecision';
import type { MilitaryAlimonyParcel, MilitaryAlimonyPlan } from './militaryAlimony';
import { calculateStateAlimony } from './stateAlimonyMonth';

/** Pensão da folha mensal: valor fixo ou percentual sobre os créditos escolhidos menos os abatimentos. */
export function calculateMilitaryMonthlyAlimony<Tax extends { taxCents: number }>({ creditParcels, optionalKeys, ...input }: {
    plan?: MilitaryAlimonyPlan;
    creditParcels: MilitaryEventParcel[];
    /** Créditos que começam fora da base. */
    optionalKeys: Set<string>;
    deductions: MilitaryAlimonyParcel[];
    computeTax: (deductibleCents: number) => Tax;
}): { alimonyCents: number; tax: Tax; composition?: Omit<MilitaryAlimonyComposition, 'extraPays'> } {
    return calculateStateAlimony({
        ...input,
        // Créditos com o mesmo nome (extras) são escolhidos pelo rótulo, que não muda quando a lista muda.
        credits: creditParcels.map(parcel => ({
            key: parcel.code.startsWith('extra_') ? `extra:${parcel.label}` : parcel.code,
            label: parcel.label,
            cents: roundHalfUpToCents(parcel.amount),
            byDefault: !optionalKeys.has(parcel.code),
        })),
    });
}
