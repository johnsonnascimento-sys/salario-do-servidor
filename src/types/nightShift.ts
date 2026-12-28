import type { OvertimeWeeklyPreset } from './orgCapabilities';

export interface NightShiftConfig {
    enabled: boolean;
    rate: number;
    reducedHourMinutes: number;
    /** Jornadas do card, quando diferem das cadastradas para a hora extra. */
    weeklyHoursPresets?: OvertimeWeeklyPreset[];
    blockForCommissioned: boolean;
    applyToOvertime: boolean;
    normReference?: string;
}

export interface NightShiftEntry {
    id: string;
    horasRelogio: number;
    horasJaConvertidas?: boolean;
    divisor?: number;
    jornadaSemanal?: number;
    jornadaPersonalizada?: boolean;
    composicaoBase?: Record<string, boolean>;
    /** Verbas da base tiradas do IR neste lançamento (`false`). */
    irPorVerba?: Record<string, boolean>;
    valorBrutoManual?: number;
    isEA: boolean;
    excluirIR: boolean;
    competenciasEA?: string[];
}

export interface CalculatedNightShiftEntry {
    id: string;
    horasRelogio: number;
    horasComputadas: number;
    horasJaConvertidas: boolean;
    valorBruto: number;
    /** Parte do valor fora do IR pelo ajuste por verba. */
    valorSemIR?: number;
    isEA: boolean;
    excluirIR: boolean;
    inelegivelPorFuncao: boolean;
    divisor: number;
    valorHoraNormal: number;
    valorAdicionalHora: number;
    aliquota: number;
    minutosHoraNoturna: number;
    composicaoBase?: Array<{ key: string; label: string; valor: number; selecionado: boolean }>;
    baseRemuneracao?: number;
    normReference?: string;
}

export interface NightShiftResult {
    total: number;
    entries: CalculatedNightShiftEntry[];
}
