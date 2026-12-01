export type LicencaBaseComponent = 'vencimento' | 'gaj' | 'funcao' | 'aqTitulo' | 'aqTreino' | 'gratificacao' | 'vpni' | 'ats';

export interface LicencaComposicaoBase {
    parcelas?: Partial<Record<LicencaBaseComponent, boolean>>;
    rubricas?: Record<string, boolean>;
}

export interface CompensatoryLeaveRule {
    id: string;
    label: string;
    validFrom: string;
    validTo?: string | null;
    acquisitionDays: number;
    maxDaysPerMonth: number;
    reference: string;
    conversionStatus: 'review' | 'confirmed';
    incidences?: { ir: boolean; pss: boolean };
    conversionDivisor?: 'payroll';
}

export interface CompensatoryLeaveRules {
    versions: CompensatoryLeaveRule[];
}
