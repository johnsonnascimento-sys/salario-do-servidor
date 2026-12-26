import type { CourtConfig } from '../../../../types';
import type { MilitaryActiveCreditMemory, MilitaryActiveCreditsMemory } from '../../../../types/militaryActiveCredits';
import type { MilitaryEventParcel, MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import type { MilitaryCeilingParcel } from './militaryCeiling';
import { makeEventParcel } from './militaryEvents';
import type { MilitaryFixedRemuneration } from './militaryFixedRemuneration';
import { calculateMilitaryInternationalTravel } from './militaryInternationalTravel';
import { calculateMilitaryLeaveCash } from './militaryLeaveCash';
import { calculateMilitaryPermanence, PERMANENCE_KEY } from './militaryPermanence';
import { calculateMilitaryRelocation } from './militaryRelocation';
import { composeMilitaryMonth } from './militaryMonthComposition';
import { calculateReserveDesignation } from './militaryReserveDesignation';
import { calculateMilitarySessionFee } from './militarySessionFee';
import { calculateMilitarySubstitution } from './militarySubstitution';

/** Códigos das parcelas; as indenizatórias só entram na base da pensão alimentícia por escolha. */
export const ACTIVE_CREDIT_CODE = {
    substitution: 'substituicao', relocation: 'ajuda_custo', sessionFee: 'jeton', permanence: PERMANENCE_KEY,
    internationalTravel: 'viagem_internacional', leaveCash: 'licenca_premio', designation: 'reserva_designada',
} as const;
export const INDEMNITY_CREDIT_CODES = [ACTIVE_CREDIT_CODE.relocation, ACTIVE_CREDIT_CODE.internationalTravel, ACTIVE_CREDIT_CODE.leaveCash];
const CEILING_CODE = {
    substitution: 'substituicao', relocation: 'ajudaCusto', sessionFee: 'jeton', permanence: 'abonoPermanencia',
    internationalTravel: 'viagemInternacional', leaveCash: 'licencaPremioPecunia', designation: 'reservaDesignada',
} as const;

export interface MilitaryActiveCredits {
    creditCents: number;
    benefitCents: number;
    pensionCents: number;
    medicalCents: number;
    taxableCents: number;
    parcels: MilitaryEventParcel[];
    ceilingParcels: MilitaryCeilingParcel[];
    pending: string[];
    memory?: MilitaryActiveCreditsMemory;
}

/** Verbas da ativa e diária da reserva designada, com as bases de cada uma. */
export function calculateMilitaryActiveCredits({ params, rules, config, competence, fixed, organicCents, medicalOn, pensionBaseCents, pensionRate }: {
    params: IAgencyCalculationParams;
    rules: MilitaryPayrollRules;
    config: CourtConfig;
    competence: string;
    fixed: MilitaryFixedRemuneration;
    organicCents: number;
    medicalOn: boolean;
    /** Base da previdência do mês sem estas verbas, para o abono de permanência. */
    pensionBaseCents: number;
    pensionRate: number;
}): MilitaryActiveCredits {
    const month = composeMilitaryMonth(competence, fixed, organicCents);
    const substitution = calculateMilitarySubstitution(params.militarySubstitutions, params, rules, config, medicalOn);
    const contributionCents = roundHalfUpToCents(mulDecimal(
        divDecimal(Math.max(0, sumClosedCents([pensionBaseCents, roundHalfUpToCents(substitution?.pensionBase ?? 0)])), 100), pensionRate));
    const permanence = calculateMilitaryPermanence(params.militaryPermanence, rules, competence, contributionCents);
    const memory: MilitaryActiveCreditsMemory = {
        substitution,
        relocation: calculateMilitaryRelocation(params.militaryRelocations, params, rules, fixed.salaryCents),
        sessionFee: calculateMilitarySessionFee(params.militarySessionFees, rules, competence),
        permanence,
        internationalTravel: calculateMilitaryInternationalTravel(params.militaryInternationalTravels, rules, competence),
        leaveCash: calculateMilitaryLeaveCash(params.militaryLeaveCash, rules, competence,
            sumClosedCents([fixed.grossCents, month.incorporatedCents, month.representationCents, organicCents]),
            roundHalfUpToCents(permanence?.amount ?? 0)),
        designation: calculateReserveDesignation(params, rules, competence),
    };
    const entries = (Object.entries(memory) as [keyof typeof CEILING_CODE, MilitaryActiveCreditMemory | undefined][])
        .flatMap(([key, item]) => item ? [{ key, item }] : []);
    const cents = (value: number) => roundHalfUpToCents(value);
    const sum = (pick: (item: MilitaryActiveCreditMemory) => number) => sumClosedCents(entries.map(({ item }) => cents(pick(item))));
    return {
        creditCents: sum(item => item.amount),
        benefitCents: sumClosedCents([memory.relocation, memory.internationalTravel, memory.leaveCash].map(item => cents(item?.amount ?? 0))),
        pensionCents: sum(item => item.pensionBase),
        medicalCents: sum(item => item.medicalBase),
        taxableCents: sum(item => item.taxBase),
        parcels: entries.filter(({ item }) => item.amount > 0).map(({ key, item }) => makeEventParcel(ACTIVE_CREDIT_CODE[key], item.label, 'C', cents(item.amount))),
        ceilingParcels: entries.map(({ key, item }) => ({
            code: CEILING_CODE[key], label: item.label, amountCents: cents(item.amount),
            pensionCents: cents(item.pensionBase), medicalCents: cents(item.medicalBase), taxableCents: cents(item.taxBase),
        })),
        pending: entries.flatMap(({ item }) => item.pending),
        ...(entries.length ? { memory: Object.fromEntries(entries.map(({ key, item }) => [key, item])) } : {}),
    };
}
