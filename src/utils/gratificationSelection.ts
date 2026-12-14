import type { CalculatorState, CourtConfig } from '../types';
import type { ActiveSpecificGratificationType, SpecificGratificationType } from '../types/calculatorState';

const ACTIVE_SPECIFIC_GRATIFICATIONS = new Set<ActiveSpecificGratificationType>([
    'gae',
    'gas',
    'pericia',
    'projeto',
]);

export const isActiveSpecificGratification = (
    tipo?: string | null,
): tipo is ActiveSpecificGratificationType =>
    Boolean(tipo && ACTIVE_SPECIFIC_GRATIFICATIONS.has(tipo as ActiveSpecificGratificationType));

export const getSpecificGratificationShortLabel = (tipo?: string | null): string => {
    switch (tipo) {
        case 'gae':
            return 'GAE';
        case 'gas':
            return 'GAS';
        case 'pericia':
            return 'Gratificação de Perícia';
        case 'projeto':
            return 'Gratificação de Projeto';
        default:
            return '';
    }
};

export const getSpecificGratificationOptionLabel = (tipo: ActiveSpecificGratificationType): string => {
    switch (tipo) {
        case 'gae':
            return 'GAE — Atividade externa';
        case 'gas':
            return 'GAS — Atividade de segurança';
        case 'pericia':
            return 'Gratificação de Perícia (Analista)';
        case 'projeto':
            return 'Gratificação de Projeto';
    }
};

export const getSpecificGratificationPayslipLabel = (tipo?: string | null): string => {
    switch (tipo) {
        case 'gae':
            return 'GRATIFICAÇÃO DE ATIVIDADE EXTERNA (GAE)';
        case 'gas':
            return 'GRATIFICAÇÃO DE ATIVIDADE DE SEGURANÇA (GAS)';
        case 'pericia':
            return 'GRATIFICAÇÃO DE PERÍCIA';
        case 'projeto':
            return 'GRATIFICAÇÃO DE PROJETO';
        default:
            return 'GRATIFICAÇÃO ESPECÍFICA';
    }
};

/** Defaults apply only to an explicit selection, never when restoring a snapshot. */
export const getGratificationSelectionPatch = (
    tipo: string,
    config?: CourtConfig,
): Partial<CalculatorState> => {
    if (tipo !== '0' && !isActiveSpecificGratification(tipo)) return {};
    const patch: Partial<CalculatorState> = { gratEspecificaTipo: tipo as SpecificGratificationType };
    if (isActiveSpecificGratification(tipo)) {
        const configured = config?.payrollRules?.specificGratificationPssDefaults?.[tipo];
        if (typeof configured === 'boolean') patch.incidirPSSGrat = configured;
    }
    return patch;
};
