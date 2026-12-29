import type { CalculatorState, CourtConfig, ResolvedOrgCapabilities } from '../types';
import type { ActiveSpecificGratificationType, SpecificGratificationType } from '../types/calculatorState';

const ACTIVE_SPECIFIC_GRATIFICATIONS = new Set<ActiveSpecificGratificationType>([
    'gae',
    'gas',
    'gas_pesquisa',
    'pericia',
    'projeto',
]);

export const isActiveSpecificGratification = (
    tipo?: string | null,
): tipo is ActiveSpecificGratificationType =>
    Boolean(tipo && ACTIVE_SPECIFIC_GRATIFICATIONS.has(tipo as ActiveSpecificGratificationType));

// The research rate is opt-in configuration for the shared MPU profile.
export const getGasPesquisaRate = (config?: CourtConfig | null): number => {
    const profile = config?.capabilities?.specificGratification?.normativeProfile
        ?? (config?.powerName === 'MPU' ? 'mpu' : 'pju');
    const rate = config?.specificGratificationRates?.gas_pesquisa;
    return profile === 'mpu' && typeof rate === 'number' && Number.isFinite(rate) && rate > 0 && rate <= 1
        ? rate
        : 0;
};

export const getSpecificGratificationRate = (tipo?: string | null, config?: CourtConfig): number =>
    tipo === 'gas_pesquisa' ? getGasPesquisaRate(config) : config?.payrollRules?.specificGratificationRate ?? 0;

export const formatSpecificGratificationRate = (tipo: string, config?: CourtConfig): string => {
    const rate = getSpecificGratificationRate(tipo, config);
    return rate > 0 ? rate.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 2 }) : 'percentual não cadastrado';
};

export const isGasGratification = (tipo?: string | null): boolean =>
    tipo === 'gas' || tipo === 'gas_pesquisa';

export const getSpecificGratificationShortLabel = (tipo?: string | null): string => {
    switch (tipo) {
        case 'gae':
            return 'GAE';
        case 'gas':
            return 'GAS';
        case 'gas_pesquisa':
            return 'GAS — Pesquisa e análise';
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
            return 'Gratificação de Atividade Externa (GAE)';
        case 'gas':
            return 'Gratificação de Atividade de Segurança (GAS)';
        case 'gas_pesquisa':
            return 'GAS — Pesquisa e análise';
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
        case 'gas_pesquisa':
            return 'GAS — PESQUISA E ANÁLISE DE INFORMAÇÕES';
        case 'pericia':
            return 'GRATIFICAÇÃO DE PERÍCIA';
        case 'projeto':
            return 'GRATIFICAÇÃO DE PROJETO';
        default:
            return 'GRATIFICAÇÃO ESPECÍFICA';
    }
};

/** A norma do órgão exclui a gratificação da previdência, do 13º e do terço de férias. */
export const isGratificationOutsideBases = (tipo?: string | null, config?: CourtConfig | null): boolean =>
    Boolean(tipo && config?.creditIncidenceRules?.gratificationsOutsideBases?.includes(tipo));

/** Defaults apply only to an explicit selection, never when restoring a snapshot. */
export const getGratificationSelectionPatch = (
    tipo: string,
    config?: CourtConfig,
): Partial<CalculatorState> => {
    if (tipo !== '0' && !isActiveSpecificGratification(tipo)) return {};
    if (tipo === 'gas_pesquisa' && !getGasPesquisaRate(config)) return {};
    const patch: Partial<CalculatorState> = { gratEspecificaTipo: tipo as SpecificGratificationType };
    if (isActiveSpecificGratification(tipo)) {
        const configured = config?.payrollRules?.specificGratificationPssDefaults?.[tipo === 'gas_pesquisa' ? 'gas' : tipo];
        if (typeof configured === 'boolean') patch.incidirPSSGrat = configured;
        if (config?.creditIncidenceRules?.gratificationsOutsideBases) {
            const outside = isGratificationOutsideBases(tipo, config);
            patch.decimoIncideGrat = !outside;
            patch.feriasIncideGrat = !outside;
            if (outside) patch.incidirPSSGrat = false;
        }
    }
    return patch;
};

/** Rótulo da gratificação específica na composição das bases, com as opções que o órgão tem. */
export function getSpecificGratificationGroupLabel({ specificGratification }: Pick<ResolvedOrgCapabilities, 'specificGratification'>): string {
    return `Gratificação Específica (${specificGratification.options.includes('gae') ? 'GAE/GAS' : 'GAS/Perícia/Projeto'})`;
}
