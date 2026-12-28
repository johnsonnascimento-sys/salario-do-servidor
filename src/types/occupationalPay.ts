export type OccupationalModality = 'minimum' | 'medium' | 'maximum' | 'xray' | 'ionizing_min' | 'ionizing_med' | 'ionizing_max' | 'danger' | 'hardship';
export type OccupationalTax = 'mensal' | 'rra' | 'excluir';
export type OccupationalLink = 'effective' | 'external' | 'exclusive_cj';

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
    periodicReferenceExclusions?: { thirteenth?: string };
    composicaoBase?: Record<string, boolean>;
    /** Verbas da base tiradas do IR neste lançamento (`false`). */
    irPorVerba?: Record<string, boolean>;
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

export type FederalOccupationalBaseModality = 'minimum' | 'medium' | 'maximum' | 'xray';
export type FederalIonizingModality = 'ionizing_min' | 'ionizing_med' | 'ionizing_max';

export interface FederalOccupationalConfig<Modality extends OccupationalModality = FederalOccupationalBaseModality> {
    versions: Array<OccupationalPeriod & {
        rates: Record<Modality, number> & Partial<Record<FederalIonizingModality, number>>;
        ionizingSource?: string;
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
        code: 'insalubridade' | 'raiosX' | 'irradiacaoIonizante' | 'periculosidade' | 'penosidade';
        label: string;
        competence: string;
        link: OccupationalLink;
        inputBase?: number;
        amount: number;
        /** Parte do valor fora do IR pelo ajuste por verba. */
        valorSemIR?: number;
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
