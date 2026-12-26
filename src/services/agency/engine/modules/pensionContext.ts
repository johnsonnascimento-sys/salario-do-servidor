import type { IAgencyCalculationParams } from '../types';
import type { PensionParticipation } from '../../../../types/pension';
import type { OccupationalPayMemory } from '../../../../types/occupationalPay';
import { calculateOccupationalPayEntries } from './occupationalPayCalculations';
import { getDataForPeriod, calculateTrainingAq, normalizeAQPercent, resolveSecondaryGratificationForParams,
    specificGratificationFromBase, type BaseComponents } from './baseCalculations';
import { isNoFunction } from './configRules';
import { buildComplementaryBase, getPensionEligibility, requirePensionTable, type PensionComponents } from './pensionCalculations';
import { resolveOrgCapabilities, isVrAqPeriod, isAqTitleAllowedForCareer } from '../../../config/orgCapabilities';

export { getPensionEligibility } from './pensionCalculations';

export interface PensionContext {
    base: number;
    teto: number;
    regimePrev: IAgencyCalculationParams['regimePrev'];
    allowed: PensionParticipation[];
    unavailableReasons: Partial<Record<PensionParticipation, string>>;
    componentes: Record<string, number>;
}

/** Explicit historical bases must be supplied together with the original competence/table/regime. */
export const buildPensionContext = (
    params: IAgencyCalculationParams, base: number, componentes: Record<string, number> = {}, tipo: 'mensal' | '13' = 'mensal',
): PensionContext => {
    const table = requirePensionTable(params);
    Object.entries(componentes).forEach(([name, value]) => {
        if (!Number.isFinite(value)) throw new Error(`Previdência: componente ${name} inválido.`);
    });
    return { base, teto: table.teto_rgps, regimePrev: params.regimePrev, componentes,
        ...getPensionEligibility(params.regimePrev, base, table.teto_rgps, tipo, !!params.agencyConfig?.previdenciaComplementar?.enabled) };
};

export interface MonthlyPensionContext extends PensionContext {
    baseRppsIntegral: number;
    salaryComponents: PensionComponents;
}

/** Shared composition for deductions and eligibility; never validates the current participation or its elected salary/rate. */
export const calculateMonthlyPensionContext = async (
    params: IAgencyCalculationParams, occupationalMemories?: OccupationalPayMemory[], base?: BaseComponents,
): Promise<MonthlyPensionContext> => {
    const config = params.agencyConfig;
    if (!config) throw new Error('agencyConfig is required for JMU calculations.');
    const { salario, funcoes, valorVR } = await getDataForPeriod(params.periodo, config);
    const vencimento = salario[params.cargo]?.[params.padrao];
    if (!Number.isFinite(vencimento) || vencimento < 0) throw new Error('Previdência: base salarial indisponível ou inválida.');
    const secondary = resolveSecondaryGratificationForParams(params, vencimento, config);
    const gaj = secondary.amount;
    const useVrAq = isVrAqPeriod(params.periodo, config);
    const aqProfile = resolveOrgCapabilities(config).aq.normativeProfile;
    const aqTitulo = useVrAq
        ? valorVR * params.aqTituloVR
        : (isAqTitleAllowedForCareer(aqProfile, params.cargo, params.aqTituloPerc)
            ? vencimento * normalizeAQPercent(params.aqTituloPerc)
            : 0);
    const aqTreino = useVrAq ? valorVR * params.aqTreinoVR : calculateTrainingAq(vencimento, params.aqTreinoPerc, config);
    const fc = isNoFunction(params.funcao, config) ? 0 : funcoes[params.funcao];
    const gratificacao = await specificGratificationFromBase(params, base);
    const vantagens = (params.vpni_lei || 0) + (params.vpni_decisao || 0) + (params.ats || 0);
    let rubricas = 0;
    let rubricasRpps = 0;
    for (const rubrica of params.rubricasExtras || []) {
        const value = Number(rubrica.valor);
        if (!Number.isFinite(value)) throw new Error('Previdência: valor de rubrica inválido.');
        const signed = (rubrica.tipo === 'D' ? -1 : 1) * Math.max(0, value);
        if (rubrica.incideFunpresp && !rubrica.funprespCompetenciaSeparada) rubricas += signed;
        if (rubrica.incidePSS && !rubrica.pssCompetenciaSeparada) rubricasRpps += signed;
    }
    // The form needs the eligible base even before the participant selects a modality.
    const previewOccupationalOption = !occupationalMemories && params.funprespParticipacao === 'nao' &&
        (params.occupationalPayEntries ?? (params.occupationalPay ? [params.occupationalPay] : []))
            .some(entry => (entry.modality === 'danger' || entry.modality === 'hardship') && entry.noFunprespOption === false);
    const occupational = occupationalMemories ?? calculateOccupationalPayEntries(previewOccupationalOption
        ? { ...params, funprespParticipacao: 'patrocinado' } : params);
    const periculosidade = occupational.reduce((sum, pay) =>
        sum + (pay.status === 'ready' && pay.code !== 'penosidade' ? pay.funprespOption?.amount ?? 0 : 0), 0);
    const penosidade = occupational.reduce((sum, pay) =>
        sum + (pay.status === 'ready' && pay.code === 'penosidade' ? pay.funprespOption?.amount ?? 0 : 0), 0);
    const salaryComponents = { vencimento, gaj, aqTitulo, aqTreino, fc, gratificacao, vantagens, rubricas, periculosidade, penosidade };
    Object.entries(salaryComponents).forEach(([name, value]) => {
        if (!Number.isFinite(value)) throw new Error(`Previdência: componente ${name} inválido.`);
    });
    const complementary = buildComplementaryBase(params, salaryComponents);
    // Keep the original accumulation order, including floating-point intermediates.
    let baseRppsIntegral = vencimento + (secondary.model.secondaryIncidesOnPss ? gaj : 0) + aqTitulo + (params.vpni_lei || 0) + (params.vpni_decisao || 0) + (params.ats || 0);
    if (params.incidirPSSGrat) baseRppsIntegral += gratificacao;
    if (params.pssSobreFC) baseRppsIntegral += fc;
    baseRppsIntegral = Math.max(0, baseRppsIntegral + rubricasRpps);
    return { ...buildPensionContext(params, complementary.base, complementary.componentes), baseRppsIntegral, salaryComponents };
};
