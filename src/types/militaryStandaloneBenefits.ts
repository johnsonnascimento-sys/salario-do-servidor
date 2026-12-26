import type { MilitaryRuleVersion } from './militaryPayroll';

/** Benefícios calculados à parte, que nunca entram no líquido. */
export interface MilitaryStandaloneBenefitsConfig {
    label: string;
    /** Situações que não geram estes benefícios. */
    excluded_statuses: string[];
    /** Auxílio-funeral, em meses de remuneração ou proventos (LC nº 1.013/2007, art. 6º). */
    funeral: { label: string; versions: (MilitaryRuleVersion & { months: number; in_service_months: number })[] };
    /** Morte ou invalidez em serviço (Lei nº 14.984/2013; Decreto nº 59.532/2013). */
    indemnity: { label: string; versions: (MilitaryRuleVersion & { amount: number; law_source: string })[] };
    /** Cota do INSS por filho (LC nº 1.013/2007, art. 4º). */
    family_allowance: {
        label: string;
        max_age: number;
        law_source: string;
        versions: (MilitaryRuleVersion & { amount: number; income_limit: number })[];
    };
}

export type MilitaryIndemnityEvent = 'morte' | 'invalidez_total' | 'invalidez_parcial';

export interface MilitaryStandaloneBenefitsInput {
    funeral?: 'comum' | 'servico';
    indemnity?: { event: MilitaryIndemnityEvent; percent?: number; insurancePaid?: number };
    /** Filhos com menos de 14 anos ou inválidos. */
    familyChildren?: number;
}

export interface MilitaryStandaloneBenefitMemory {
    code: 'funeral' | 'indemnity' | 'family_allowance';
    label: string;
    /** Ausente quando falta um dado ou um valor cadastrado. */
    amount?: number;
    text: string;
    sources: { label: string; source: string }[];
}

export interface MilitaryStandaloneBenefitsMemory {
    label: string;
    items: MilitaryStandaloneBenefitMemory[];
}
