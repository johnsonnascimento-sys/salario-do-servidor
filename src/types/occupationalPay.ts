export type OccupationalModality = 'minimum' | 'medium' | 'maximum' | 'xray' | 'danger' | 'hardship';
export type OccupationalTax = 'mensal' | 'rra' | 'excluir';
export type OccupationalLink = 'effective' | 'external' | 'exclusive_cj';
export type OccupationalPeriodicReference = 'vacation' | 'thirteenth';

export interface OccupationalPayInput {
    modality: OccupationalModality | '';
    basicSalary?: number;
    requisitionConfirmed?: boolean;
    tax?: OccupationalTax;
    competenciasEA?: string[];
    exclusionReference?: string;
    noFunprespOption?: boolean;
    funprespOptionDate?: string;
    funprespOptionReference?: string;
    funprespEligibleAmount?: number;
    funprespEligibleBasicSalary?: number;
    dangerNoPssOption?: boolean;
    hardshipNoPssOption?: boolean;
    externalRgpsConfirmation?: string;
    periodicReferenceExclusions?: Partial<Record<OccupationalPeriodicReference, string>>;
    composicaoBase?: Record<string, boolean>;
}

export interface OccupationalCompositionItem {
    key: string;
    label: string;
    valor: number;
    selecionado: boolean;
}

export interface OccupationalPayEntry extends OccupationalPayInput {
    id: string;
}

export interface OccupationalPeriod {
    valid_from: string;
    valid_to: string | null;
    source: string;
}

export interface FederalOccupationalConfig<Modality extends OccupationalModality = Exclude<OccupationalModality, 'danger' | 'hardship'>> {
    versions: Array<OccupationalPeriod & {
        rates: Record<Modality, number>;
        pss: false;
        pssSource: string;
        incomeTaxSource: string;
        funprespSource: string;
    }>;
}

export interface CjfOccupationalConfig {
    versions: Array<OccupationalPeriod & {
        externalBase: 'limited_origin';
        exclusiveBase: 'reference';
        rgpsSource: string;
    }>;
}

export interface AnalystC13SalaryConfig {
    versions: Array<OccupationalPeriod & { amount: number }>;
}

export type OccupationalPayMemory = { status: 'pending'; entryId?: string; reason: string }
    | {
        status: 'ready';
        entryId?: string;
        months: OccupationalPayMonth[];
        modality: OccupationalModality;
        code: 'insalubridade' | 'raiosX' | 'periculosidade' | 'penosidade';
        label: string;
        competence: string;
        link: OccupationalLink;
        inputBase?: number;
        amount: number;
        tax: OccupationalTax;
        incomeTaxSource: string;
        funprespSource?: string;
        funprespOption?: { amount: number; date?: string; reference?: string };
        rgpsSource?: string;
        exclusionReference?: string;
        competenciasEA?: string[];
        irEA?: number;
        irMensal?: number;
        inss?: number;
        composicaoBase?: OccupationalCompositionItem[];
    };

export interface OccupationalPayMonth {
    competence: string;
    base: number;
    percentage: number;
    amount: number;
    federalSource: string;
    cjfSource?: string;
    salaryReference?: { amount: number; source: string };
    pssSource: string;
}
