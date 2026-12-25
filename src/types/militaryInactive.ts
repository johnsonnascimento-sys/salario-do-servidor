import type { MilitaryRuleVersion } from './militaryPayroll';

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

export interface MilitaryInactiveConfig {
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
    taxExemption?: { kind: 'idade' | 'doenca'; amount: number; source: string };
}

/** `global_config.retirement_tax_exemption`: parcela isenta de proventos e pensões a partir da idade indicada. */
export interface RetirementTaxExemptionConfig {
    versions: (MilitaryRuleVersion & { monthly_amount: number; min_age: number })[];
}
