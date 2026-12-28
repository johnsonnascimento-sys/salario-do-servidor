/**
 * Calculos de Base Salarial - JMU
 *
 * Responsavel por calcular:
 * - Vencimento base
 * - GAJ (Gratificacao de Atividade Judiciaria)
 * - Funcao Comissionada
 * - AQ (Adicional de Qualificacao) - Sistema antigo e novo
 * - Gratificacoes Especificas (GAE/GAS)
 * - VPNI e ATS
 *
 * REFATORADO: Agora usa params.agencyConfig para buscar dados.
 */

import { IAgencyCalculationParams } from '../types';
import { CourtConfig } from '../../../../types';
import { centsToCurrency, mulDecimal, roundHalfUpToCents } from '../decimalPrecision';
import { getPayrollRules, isNoFunction } from './configRules';
import { resolveCommissionPay } from './commissionCalculations';
import { commissionGasOptions, resolveCommissionGasReference, resolveCommissionGasSelection } from './commissionGas';
import {
    isAqTitleAllowedForCareer,
    isSpecificGratificationAllowedForCareer,
    isVrAqPeriod,
    resolveOrgCapabilities,
} from '../../../config/orgCapabilities';
import { getSpecificGratificationRate, isActiveSpecificGratification } from '../../../../utils/gratificationSelection';
import {
    calculateSecondaryGratification,
    resolveRemunerationModel,
    toRemunerationModelMemory,
    type SecondaryGratificationCalculation,
} from '../remunerationModel';

interface AdjustmentEntry {
    period: number;
    percentage: number;
}

interface PeriodData {
    salario: Record<string, Record<string, number>>;
    funcoes: Record<string, number>;
    valorVR: number;
}

const periodDataCache = new WeakMap<CourtConfig, Map<number, PeriodData>>();

const normalizePercentage = (value?: number) => (Number(value) > 1 ? Number(value) / 100 : Number(value) || 0);

export const normalizeAQPercent = (value?: number) => (Number(value) > 1 ? Number(value) / 100 : Number(value) || 0);

/**
 * AQ de treinamento em percentual. Com a fração de cada conjunto de ações cadastrada
 * (`aq_rules.treinamento_coef`), cada conjunto fecha em centavos antes da soma, como na folha da JMU de 10/2025.
 */
export const calculateTrainingAq = (baseVencimento: number, percent: number | undefined, config?: Pick<CourtConfig, 'aqRules'>) => {
    const rate = normalizeAQPercent(percent);
    const setRate = config?.aqRules?.trainingSetRate ?? 0;
    const sets = setRate > 0 ? Math.round(rate / setRate) : 0;
    if (sets < 1 || Math.abs(sets * setRate - rate) > 1e-9) return baseVencimento * rate;
    return centsToCurrency(sets * roundHalfUpToCents(mulDecimal(baseVencimento.toFixed(6), setRate)));
};

const roundCurrency = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

const findCorrectionTable = (periodo: number, config: CourtConfig, afterPeriod = -Infinity): AdjustmentEntry[] | null => {
    const schedule =
        (config as any).adjustment_schedule ||
        (config.values as any)?.adjustment_schedule ||
        (config.values as any)?.reajustes;

    if (!Array.isArray(schedule)) {
        return null;
    }

    return schedule
        .filter((entry: AdjustmentEntry) => Number.isFinite(entry?.period) && Number.isFinite(entry?.percentage))
        .filter((entry: AdjustmentEntry) => entry.period > afterPeriod && entry.period <= periodo)
        .sort((a: AdjustmentEntry, b: AdjustmentEntry) => a.period - b.period);
};

const applyCorrections = (base: number, periodo: number, config: CourtConfig, afterPeriod = -Infinity): number => {
    const schedule = findCorrectionTable(periodo, config, afterPeriod);
    if (!schedule || schedule.length === 0) {
        return base;
    }

    return schedule.reduce((value, entry) => {
        return value * (1 + normalizePercentage(entry.percentage));
    }, base);
};

const requireAgencyConfig = (params: IAgencyCalculationParams): CourtConfig => {
    if (!params.agencyConfig) {
        throw new Error('agencyConfig is required for JMU calculations.');
    }
    return params.agencyConfig;
};

/**
 * Obtem dados ajustados para o periodo (bases salariais e VR)
 * usando a configuracao do orgao ja carregada.
 */
export function getPeriodData(periodo: number, agencyConfig: CourtConfig) {
    const cachedByConfig = periodDataCache.get(agencyConfig);
    if (cachedByConfig?.has(periodo)) {
        return cachedByConfig.get(periodo)!;
    }

    const config = agencyConfig;
    const payrollRules = getPayrollRules(config);
    const roundBase = resolveRemunerationModel(config).roundBaseBeforeGratification === true;

    const salario: any = {};
    const salaryBases = config.bases?.salario || {};
    for (const [cargo, padroes] of Object.entries(salaryBases)) {
        salario[cargo] = {};
        for (const [padrao, valor] of Object.entries(padroes || {})) {
            const adjusted = applyCorrections(Number(valor), periodo, config);
            salario[cargo][padrao] = roundBase ? roundCurrency(adjusted) : adjusted;
        }
    }

    const funcoesByPeriod = config.bases?.funcoesByPeriod;
    const matchedNominalPeriod = funcoesByPeriod
        ? Object.keys(funcoesByPeriod)
            .map(Number)
            .filter(p => Number.isFinite(p) && p <= periodo && funcoesByPeriod[p])
            .sort((a, b) => b - a)[0]
        : undefined;
    const baseFuncoes = matchedNominalPeriod !== undefined
        ? funcoesByPeriod![matchedNominalPeriod]
        : (config.bases?.funcoes || {});
    const afterPeriod = matchedNominalPeriod !== undefined ? matchedNominalPeriod : -Infinity;
    const funcoes: Record<string, number> = {};
    for (const [key, valor] of Object.entries(baseFuncoes || {})) {
        const adjusted = applyCorrections(Number(valor), periodo, config, afterPeriod);
        funcoes[key] = roundBase && config.remunerationModel?.roundBaseBeforeGratification === true
            ? roundCurrency(adjusted) : adjusted;
    }

    const cj1Base = config.values?.cj1_integral_base || 0;
    const cj1Adjusted = applyCorrections(cj1Base, periodo, config);
    const valorVR = Math.round(cj1Adjusted * payrollRules.vrRateOnCj1 * 100) / 100;

    const computed: PeriodData = { salario, funcoes, valorVR };

    if (cachedByConfig) {
        cachedByConfig.set(periodo, computed);
    } else {
        periodDataCache.set(agencyConfig, new Map([[periodo, computed]]));
    }

    return computed;
}

export async function getDataForPeriod(periodo: number, agencyConfig: CourtConfig) {
    return getPeriodData(periodo, agencyConfig);
}

export function getEffectiveBasicSalary(periodo: number, config: CourtConfig, cargo: string, padrao: string) {
    return getPeriodData(periodo, config).salario[cargo]?.[padrao];
}

export function calculateCommissionGas(params: IAgencyCalculationParams): number {
    const config = params.agencyConfig;
    const type = resolveCommissionGasSelection(config, params.commissionProfile, params.funcao);
    if (!type || !config) return 0;
    const reference = resolveCommissionGasReference(config, params.commissionProfile, params.funcao)!;
    const salary = getEffectiveBasicSalary(params.periodo, config, reference.cargo, reference.padrao);
    const rate = type === 'gas' ? config.payrollRules?.specificGratificationRate : config.specificGratificationRates?.gas_pesquisa;
    if (!commissionGasOptions(config).includes(type) || !salary || !Number.isFinite(salary) || salary <= 0 ||
        !rate || !Number.isFinite(rate) || rate <= 0 || rate > 1) {
        throw new Error('GAS: falta a alíquota ou o vencimento básico de referência da competência.');
    }
    const cents = salary * rate * 100;
    return Math.round(cents + Number.EPSILON * cents) / 100;
}

export function resolveSecondaryGratificationForParams(
    params: IAgencyCalculationParams,
    baseVencimento: number,
    config: CourtConfig,
): SecondaryGratificationCalculation {
    return calculateSecondaryGratification(params, baseVencimento, config, {
        applyCorrections: (value: number) => applyCorrections(value, params.periodo, config),
    });
}

export function resolveGratificationValue(
    params: IAgencyCalculationParams,
    baseVencimento: number,
    gaj: number,
    funcaoValor: number,
    aqTituloVal: number,
    aqTreinoVal: number,
): number {
    if (params.commissionProfile) return calculateCommissionGas(params);
    if (!isActiveSpecificGratification(params.gratEspecificaTipo)) {
        return params.gratEspecificaValor || 0;
    }
    if (!isSpecificGratificationAllowedForCareer(
        resolveOrgCapabilities(params.agencyConfig).specificGratification.normativeProfile,
        params.cargo,
        params.gratEspecificaTipo,
    )) {
        return 0;
    }

    const incideVenc = params.gratIncideVencimento !== false;
    const incideGAJ = params.gratIncideGAJ === true;
    const incideFuncao = params.gratIncideFuncao === true;
    const incideAQTitulo = params.gratIncideAQTitulo === true;
    const incideAQTreino = params.gratIncideAQTreino === true;
    const incideVPNI = params.gratIncideVPNI === true;
    const incideATS = params.gratIncideATS === true;
    const incideAbono = params.gratIncideAbono === true;

    let baseGrat = 0;
    if (incideVenc) baseGrat += baseVencimento;
    if (incideGAJ) baseGrat += gaj;
    if (incideFuncao) baseGrat += funcaoValor;
    if (incideAQTitulo) baseGrat += aqTituloVal;
    if (incideAQTreino) baseGrat += aqTreinoVal;
    if (incideVPNI) baseGrat += ((params.vpni_lei || 0) + (params.vpni_decisao || 0));
    if (incideATS) baseGrat += (params.ats || 0);
    if (incideAbono && params.recebeAbono) {
        baseGrat += (params.abonoPermanencia || params.pssMensal || 0);
    }

    if (params.gratRubricasInclusas && Array.isArray(params.rubricasExtras)) {
        params.rubricasExtras
            .filter(r => r.tipo === 'C' && params.gratRubricasInclusas?.[r.id] === true)
            .forEach(r => {
                baseGrat += (r.valor || 0);
            });
    }

    if (params.gratOutrasParcelas && params.gratOutrasParcelas > 0) {
        baseGrat += params.gratOutrasParcelas;
    }

    const rate = getSpecificGratificationRate(params.gratEspecificaTipo, params.agencyConfig);
    return Math.round(baseGrat * rate * 100) / 100;
}

/** The function substitution comparison uses the standard gratification on basic salary. */
export function substitutionReferenceGratification(
    params: IAgencyCalculationParams, basicSalary: number,
): number {
    if (params.commissionProfile || !isActiveSpecificGratification(params.gratEspecificaTipo)) return 0;
    if (!isSpecificGratificationAllowedForCareer(
        resolveOrgCapabilities(params.agencyConfig).specificGratification.normativeProfile,
        params.cargo,
        params.gratEspecificaTipo,
    )) {
        return 0;
    }
    return Math.round(basicSalary * getSpecificGratificationRate(params.gratEspecificaTipo, params.agencyConfig) * 100) / 100;
}

export type BaseComponents = Awaited<ReturnType<typeof calculateBaseComponents>>;

/** Resolve the named GAE/GAS without treating other legacy amounts as this gratuity. */
export async function specificGratificationFromBase(params: IAgencyCalculationParams, base?: BaseComponents): Promise<number> {
    if (params.commissionProfile) return base?.gratEspecifica ?? calculateCommissionGas(params);
    if (!isActiveSpecificGratification(params.gratEspecificaTipo)) return 0;
    return (base ?? await calculateBaseComponents(params)).gratEspecifica;
}

/**
 * Calcula a remuneracao base total
 */
export async function calculateBase(params: IAgencyCalculationParams): Promise<number> {
    return sumBaseComponents(await calculateBaseComponents(params));
}

export function sumBaseComponents(base: BaseComponents): number {
    const extras = base.vpniLei + base.vpniDecisao + base.ats;
    return base.vencimento + base.gaj + base.funcaoValor + (base.originRemuneration ?? 0) +
        base.aqTitulo + base.aqTreino + base.gratEspecifica + extras;
}

/**
 * Calcula componentes individuais da base para breakdown detalhado
 */
export async function calculateBaseComponents(params: IAgencyCalculationParams) {
    const config = requireAgencyConfig(params);
    if (params.commissionProfile) {
        const pay = resolveCommissionPay(params);
        return { vencimento: 0, gaj: 0, funcaoValor: pay.funcaoValor,
            aqTitulo: 0, aqTreino: 0, gratEspecifica: calculateCommissionGas(params), vpniLei: 0, vpniDecisao: 0, ats: 0,
            originRemuneration: pay.originRemuneration, commissionMemory: pay.memory,
            remunerationModel: toRemunerationModelMemory(calculateSecondaryGratification(params, 0, config)) };
    }
    const { salario, funcoes, valorVR } = await getDataForPeriod(params.periodo, config);

    const baseVencimento = salario[params.cargo]?.[params.padrao] || 0;
    const secondary = resolveSecondaryGratificationForParams(params, baseVencimento, config);
    const gaj = secondary.amount;
    const funcaoValor = isNoFunction(params.funcao, config) ? 0 : (funcoes[params.funcao] || 0);

    let aqTituloVal = 0;
    let aqTreinoVal = 0;
    if (isVrAqPeriod(params.periodo, config)) {
        aqTituloVal = valorVR * params.aqTituloVR;
        aqTreinoVal = valorVR * params.aqTreinoVR;
    } else {
        const aqProfile = resolveOrgCapabilities(config).aq.normativeProfile;
        if (isAqTitleAllowedForCareer(aqProfile, params.cargo, params.aqTituloPerc)) {
            aqTituloVal = baseVencimento * normalizeAQPercent(params.aqTituloPerc);
        }
        aqTreinoVal = calculateTrainingAq(baseVencimento, params.aqTreinoPerc, config);
    }

    const gratVal = resolveGratificationValue(
        params,
        baseVencimento,
        gaj,
        funcaoValor,
        aqTituloVal,
        aqTreinoVal,
    );

    return {
        vencimento: baseVencimento,
        gaj,
        funcaoValor,
        aqTitulo: aqTituloVal,
        aqTreino: aqTreinoVal,
        gratEspecifica: gratVal,
        vpniLei: params.vpni_lei || 0,
        vpniDecisao: params.vpni_decisao || 0,
        ats: params.ats || 0,
        remunerationModel: toRemunerationModelMemory(secondary),
    };
}
