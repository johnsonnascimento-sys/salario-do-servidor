import type { CourtConfig } from '../types';
import { getPeriodData } from '../services/agency/engine/modules/baseCalculations';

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

export const getTablesForPeriod = (periodo: number, config?: CourtConfig) => {
    const resolved = requireConfig(config);
    if (!resolved.payrollRules) {
        throw new Error('CourtConfig.payrollRules is required for calculations.');
    }
    return getPeriodData(periodo, resolved);
};
