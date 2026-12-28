import type { CourtConfig } from '../types';

/** Percentual e hora reduzida cadastrados, prontos para exibição. */
export const formatNightShiftRule = (rule?: CourtConfig['nightShift']): { rate: string; hour: string } => {
    const minutes = rule?.reducedHourMinutes ?? 0;
    return {
        rate: rule && rule.rate > 0
            ? `+${(rule.rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%` : 'percentual não cadastrado',
        hour: minutes > 0
            ? `${Math.floor(minutes)}m${String(Math.round((minutes % 1) * 60)).padStart(2, '0')}s` : 'duração não cadastrada',
    };
};
