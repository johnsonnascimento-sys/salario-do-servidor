import { SalaryTable, FuncoesTable, CourtConfig } from '../types';

export const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

export const toCurrencyCents = (value: number) => {
    const cents = Math.abs(value) * 100;
    return Math.sign(value) * Math.round(cents + Number.EPSILON * cents);
};

const requireConfig = (config?: CourtConfig): CourtConfig => {
    if (!config) {
        throw new Error('CourtConfig is required for calculations.');
    }
    return config;
};

interface AdjustmentEntry {
    period: number;
    percentage: number;
}

const normalizePercentage = (value: number) => (value > 1 ? value / 100 : value);

const findCorrectionTable = (periodo: number, config: CourtConfig): AdjustmentEntry[] | null => {
    const schedule =
        (config as any).adjustment_schedule ||
        (config.values as any)?.adjustment_schedule ||
        (config.values as any)?.reajustes;

    if (!Array.isArray(schedule)) {
        return null;
    }

    return schedule
        .filter((entry: AdjustmentEntry) => Number.isFinite(entry?.period) && Number.isFinite(entry?.percentage))
        .filter((entry: AdjustmentEntry) => entry.period <= periodo)
        .sort((a: AdjustmentEntry, b: AdjustmentEntry) => a.period - b.period);
};

const applyCorrections = (base: number, periodo: number, config: CourtConfig): number => {
    const schedule = findCorrectionTable(periodo, config);
    if (!schedule || schedule.length === 0) {
        return base;
    }

    return schedule.reduce((value, entry) => {
        return value * (1 + normalizePercentage(entry.percentage));
    }, base);
};

export const getTablesForPeriod = (periodo: number, config?: CourtConfig) => {
    const resolved = requireConfig(config);
    const payrollRules = resolved.payrollRules;
    if (!payrollRules) {
        throw new Error('CourtConfig.payrollRules is required for calculations.');
    }
    const BASES = resolved.bases;
    const CJ1_BASE = resolved.values?.cj1_integral_base ?? 0;

    const newSal: SalaryTable = {};
    for (let cargo in BASES.salario) {
        if (!newSal[cargo]) {
            newSal[cargo] = {};
        }
        for (let padrao in BASES.salario[cargo]) {
            newSal[cargo][padrao] = applyCorrections(BASES.salario[cargo][padrao], periodo, resolved);
        }
    }

    const newFunc: FuncoesTable = {};
    for (let key in BASES.funcoes) {
        newFunc[key] = applyCorrections(BASES.funcoes[key], periodo, resolved);
    }

    // Dynamic VR Calculation
    const cj1Adjusted = applyCorrections(CJ1_BASE, periodo, resolved);
    const valorVR = Math.round(cj1Adjusted * payrollRules.vrRateOnCj1 * 100) / 100;

    return { salario: newSal, funcoes: newFunc, valorVR };
};
