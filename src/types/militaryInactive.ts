import type { MilitaryRuleVersion } from './militaryPayroll';
import type { MilitaryStandaloneBenefitsConfig, MilitaryStandaloneBenefitsInput } from './militaryStandaloneBenefits';

/** Situação fora do serviço ativo. Holerite salvo sem o campo é da ativa. */
export type MilitaryInactiveStatus = 'reserva' | 'reforma' | 'pensao';

export interface MilitaryInactiveStatusConfig {
    code: MilitaryInactiveStatus;
    label: string;
    /** Nome da parcela quando a pessoa informa o valor bruto. */
    benefit_label: string;
    /** O benefício só existe por valor informado (quota da pensão). */
    informed_only?: boolean;
    /** Alíquota própria da assistência médica; ausente, vale a da ativa. */
    medical_rate?: number;
    medical_source?: string;
    /** A isenção por doença grave exige conferência nesta situação. */
    illness_note?: string;
}

/** Quem recebe mais de um benefício: limite único da contribuição e redutor da EC nº 103/2019, art. 24. */
export interface MilitaryBenefitAccumulationConfig {
    label: string;
    /** Situações em que o redutor pode ser aplicado. */
    reducible_statuses: MilitaryInactiveStatus[];
    versions: (MilitaryRuleVersion & {
        /** Parte mantida do que passa de `above` salários mínimos, até a faixa seguinte. */
        bands: { above: number; rate: number }[];
        reducer_source: string;
    })[];
}

export interface MilitaryBenefitAccumulationInput {
    /** Valor bruto mensal do outro benefício, antes do redutor. */
    otherBenefit?: number;
    /** A pessoa confirmou que o redutor vale para o caso dela. */
    reduce?: boolean;
    /** Onde o limite sem contribuição é usado primeiro; ausente, neste holerite. */
    limitPlacement?: 'aqui' | 'outro';
}

export interface MilitaryBenefitAccumulationMemory {
    label: string;
    otherBenefit: number;
    /** O outro benefício depois do redutor, quando ele é o menor. */
    otherEffective: number;
    reduction?: { target: 'este' | 'outro'; before: number; after: number; bands: { label: string; amount: number }[]; minimumWage: number };
    limitPlacement: 'aqui' | 'outro';
    /** Parte do limite que sobra para este holerite. */
    limitHere: number;
    /** Base da contribuição que sobra para o outro benefício. */
    otherContributionBase: number;
    source: string;
    reducerSource: string;
    minimumWageSource?: string;
}

/** Militar da reserva designado: diária em UBV e férias (Decreto-Lei nº 260/1970, art. 26-A; Decreto nº 69.059/2024). */
export interface MilitaryReserveDesignationConfig {
    label: string;
    status: MilitaryInactiveStatus;
    versions: (MilitaryRuleVersion & {
        /** Coeficiente em UBV por quadro. */
        coefficients: { cargo: string; label: string; coefficient: number }[];
        max_monthly_days: number;
        /** Diárias que formam o mês de referência das férias. */
        vacation_days: number;
        law_source: string;
        tax_source: string;
    })[];
}

export interface MilitaryReserveDesignationInput {
    /** Dias trabalhados no mês; nas férias, as diárias do mês de referência. */
    days?: number;
    /** Quadro, quando os proventos vêm do holerite. */
    cargo?: string;
    /** O 1/3 de férias da designação é pago nesta folha. */
    vacationThird?: boolean;
}

/** `global_config.minimum_wage`: salário mínimo nacional por vigência. */
export interface MinimumWageConfig {
    versions: (MilitaryRuleVersion & { amount: number })[];
}

export interface MilitaryInactiveConfig {
    benefit_accumulation?: MilitaryBenefitAccumulationConfig;
    reserve_designation?: MilitaryReserveDesignationConfig;
    standalone_benefits?: MilitaryStandaloneBenefitsConfig;
    /** Reserva, reforma e pensão; ausente, a folha só atende a ativa. */
    inactive?: {
        label: string;
        statuses: MilitaryInactiveStatusConfig[];
        versions: (MilitaryRuleVersion & {
            /** Contribuição sobre o que passa do teto do RGPS. */
            pension_rate: number;
            /** Meses que completam a insalubridade nos proventos. */
            hazard_full_months: number;
            hazard_source: string;
            pending?: string;
        })[];
    };
}

export interface MilitaryInactiveInputs {
    /** Ausente ou `ativa`: serviço ativo. */
    functionalStatus?: MilitaryInactiveStatus | 'ativa';
    /** Proventos pela tabela ou pelo valor do holerite; a pensão é sempre informada. */
    benefitMode?: 'tabela' | 'informado';
    benefitAmount?: number;
    /** Meses com insalubridade nos 60 anteriores à inatividade. */
    hazardMonths?: number;
    taxExemptSenior?: boolean;
    taxExemptIllness?: boolean;
    accumulation?: MilitaryBenefitAccumulationInput;
    reserveDesignation?: MilitaryReserveDesignationInput;
    standaloneBenefits?: MilitaryStandaloneBenefitsInput;
}

export interface MilitaryInactiveMemory {
    status: MilitaryInactiveStatus;
    label: string;
    informed: boolean;
    benefitLabel: string;
    /** Total que entra na contribuição antes de descontar o limite. */
    contributionTotal: number;
    exemptLimit: number;
    exemptLimitSource: string;
    hazardMonths?: number;
    hazardFullMonths?: number;
    hazardSource?: string;
    accumulation?: MilitaryBenefitAccumulationMemory;
    taxExemption?: { kind: 'idade' | 'doenca'; amount: number; source: string };
}

/** `global_config.retirement_tax_exemption`: parcela isenta de proventos e pensões a partir da idade indicada. */
export interface RetirementTaxExemptionConfig {
    versions: (MilitaryRuleVersion & { monthly_amount: number; min_age: number })[];
}
