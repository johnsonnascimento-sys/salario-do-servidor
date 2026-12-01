export type LicencaBaseComponent = 'vencimento' | 'gaj' | 'funcao' | 'aqTitulo' | 'aqTreino' | 'gratificacao' | 'vpni' | 'ats';

export interface LicencaComposicaoBase {
    parcelas?: Partial<Record<LicencaBaseComponent, boolean>>;
    rubricas?: Record<string, boolean>;
}

/** Entradas independentes da licença por lotação e residência em Bagé. */
export interface LicencaBageState {
    dias: number;
    diasElegiveis?: number;
    residenciaConfirmada?: boolean;
    complementoBase?: number;
    baseLicenca: string;
    incluirAbono: boolean;
    composicaoBase?: LicencaComposicaoBase;
}

interface LeaveInputs {
    licencaModalidade?: string;
    licencaDias?: number;
    licencaDiasElegiveis?: number;
    licencaResidenciaConfirmada?: boolean;
    licencaComplementoBase?: number;
    baseLicenca?: string;
    incluirAbonoLicenca?: boolean;
    licencaComposicaoBase?: LicencaComposicaoBase;
    licencaBage?: LicencaBageState;
}

/** Migração idempotente do seletor antigo; campos novos explícitos têm precedência. */
export function splitCompensatoryLeaveInputs<T extends LeaveInputs>(source: T): T {
    if (source.licencaModalidade !== 'lotacao_bage') return source;
    return {
        ...source,
        licencaBage: source.licencaBage ?? {
            dias: source.licencaDias ?? 0,
            diasElegiveis: source.licencaDiasElegiveis,
            residenciaConfirmada: source.licencaResidenciaConfirmada === true,
            complementoBase: source.licencaComplementoBase,
            baseLicenca: source.baseLicenca ?? 'auto',
            incluirAbono: source.incluirAbonoLicenca === true,
            composicaoBase: source.licencaComposicaoBase,
        },
        licencaModalidade: 'historica',
        licencaDias: 0,
        baseLicenca: 'auto',
        incluirAbonoLicenca: true,
        licencaComposicaoBase: undefined,
        licencaDiasElegiveis: undefined,
        licencaResidenciaConfirmada: undefined,
        licencaComplementoBase: undefined,
    };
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
