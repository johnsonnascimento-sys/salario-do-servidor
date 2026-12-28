/**
 * Calculos de Licenca Compensatoria - JMU
 * 
 * Responsavel por calcular:
 * - Licenca compensatoria proporcional aos dias
 * - Abono sobre licenca (opcional)
 */

import { CourtConfig } from '../../../../types';
import { splitCompensatoryLeaveInputs } from '../../../../types/licenca';
import type { LicencaBaseComponent } from '../../../../types/licenca';
import { calculatePss } from '../../../../core/calculations/taxUtils';
import { IAgencyCalculationParams } from '../types';
import { getDataForPeriod, calculateTrainingAq, normalizeAQPercent, resolveSecondaryGratificationForParams } from './baseCalculations';
import { getPayrollRules, isNoFunction } from './configRules';
import { resolveCommissionPay } from './commissionCalculations';
import { resolveCommissionAlternativePay } from './commissionContext';
import { isVrAqPeriod } from '../../../config/orgCapabilities';
import { isActiveSpecificGratification } from '../../../../utils/gratificationSelection';

const requireAgencyConfig = (params: IAgencyCalculationParams): CourtConfig => {
    if (!params.agencyConfig) {
        throw new Error('agencyConfig is required for JMU calculations.');
    }
    return params.agencyConfig;
};

/**
 * Calcula Licenca Compensatoria
 */
export function resolveCompensatoryLeaveRule(config: CourtConfig, id: string | undefined, competence: string | undefined) {
    if (!id || id === 'historica' || competence === undefined) return undefined;
    return config.compensatoryLeaveRules?.versions.filter(rule => rule.id === id &&
        rule.validFrom <= competence && (!rule.validTo || competence <= rule.validTo))
        .sort((a, b) => b.validFrom.localeCompare(a.validFrom))[0];
}

/** Regra do regime histórico do órgão, só dentro da vigência. */
export function historicalLeaveRule(config: CourtConfig, competence: string | undefined) {
    const rule = config.commission?.compensatoryLeave;
    const date = `${competence}-01`;
    return rule && competence && date >= rule.validFrom && date < rule.validTo ? rule : undefined;
}

export function acquiredLeaveDays(days: number, rule: import('../../../../types/licenca').CompensatoryLeaveRule) {
    if (!Number.isFinite(days) || days < 0 || !Number.isInteger(days) || days > 31 ||
        !(rule.acquisitionDays > 0) || !(rule.maxDaysPerMonth > 0)) return 0;
    return Math.min(days / rule.acquisitionDays, rule.maxDaysPerMonth);
}

/** Cada modalidade usa sua própria vigência e condições, sem herdar elegibilidade histórica. */
export async function calculateCompensatoryLeave(params: IAgencyCalculationParams): Promise<number> {
    const local = Boolean(params.licencaModalidade && params.licencaModalidade !== 'historica');
    if (local) {
        if (!(params.licencaDias > 0)) return 0;
        const rule = resolveCompensatoryLeaveRule(requireAgencyConfig(params), params.licencaModalidade, params.competencia);
        if (!rule || rule.conversionStatus !== 'confirmed' || rule.conversionDivisor !== 'payroll' ||
            rule.incidences?.ir !== false || rule.incidences?.pss !== false) {
            throw new Error('Licença compensatória: conversão sem regra vigente de divisor e incidências confirmadas.');
        }
        if (!Number.isFinite(params.licencaDias) || !Number.isFinite(params.licencaComplementoBase ?? 0) ||
            (params.licencaComplementoBase ?? 0) < 0) throw new Error('Licença compensatória: valores inválidos.');
    }
    return calculateCompensatoryLeaveGross(params, local);
}

/** Calcula as duas licenças uma vez cada, com entradas e composições isoladas. */
export async function calculateCompensatoryLeaves(source: IAgencyCalculationParams) {
    const params = splitCompensatoryLeaveInputs(source);
    const historical = await calculateCompensatoryLeave(params);
    const input = params.licencaBage;
    const bage = input ? await calculateCompensatoryLeave({
        ...params, licencaModalidade: 'lotacao_bage', licencaDias: input.dias,
        licencaDiasElegiveis: input.diasElegiveis, licencaResidenciaConfirmada: input.residenciaConfirmada,
        licencaComplementoBase: undefined, baseLicenca: 'auto',
        licencaBaseManual: input.baseManual, licencaBaseManualValor: input.baseManualValor,
        licencaOutrasParcelasBase: input.outrasParcelasBase,
        incluirAbonoLicenca: input.incluirAbono, licencaComposicaoBase: input.composicaoBase,
    }) : 0;
    return { historical, bage, total: Math.round((historical + bage) * 100) / 100 };
}

async function calculateCompensatoryLeaveGross(params: IAgencyCalculationParams, local = false): Promise<number> {
    if (!(params.licencaDias > 0)) return 0;
    const config = requireAgencyConfig(params);
    if (!params.commissionProfile && !local) {
        const maxDays = historicalLeaveRule(config, params.competencia)?.maxDays;
        if (maxDays !== undefined && (!Number.isInteger(params.licencaDias) || params.licencaDias > maxDays)) {
            throw new Error(`Licença compensatória pendente: informe até ${maxDays} dias inteiros.`);
        }
    }
    if (params.commissionProfile && !local) {
        if (!(params.licencaDias > 0)) return 0;
        const rule = config.commission?.compensatoryLeave;
        const competence = `${params.competencia}-01`;
        if (!rule?.source || competence < rule.validFrom || competence >= rule.validTo || params.commissionProfile.compensatoryLeaveEligible !== true) {
            throw new Error('Licença compensatória pendente: confirme o direito à indenização e a vigência da regra neste órgão.');
        }
        if (rule.eligibleFunctions && !rule.eligibleFunctions.includes(params.funcao.toLowerCase())) {
            throw new Error('Licença compensatória pendente: o nível selecionado está fora dos cargos abrangidos neste órgão.');
        }
        if (rule.maxDays !== undefined && (!Number.isInteger(params.licencaDias) || params.licencaDias > rule.maxDays)) {
            throw new Error(`Licença compensatória pendente: informe até ${rule.maxDays} dias inteiros.`);
        }
        if (rule.documentedGross) {
            const amount = params.commissionProfile.compensatoryLeaveDocumentedGross;
            if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
                throw new Error('Licença compensatória pendente: informe o valor bruto documentado na folha do Judiciário.');
            }
            return Math.round(amount * 100) / 100;
        }
    }
    const payrollRules = getPayrollRules(config);
    const { salario, funcoes, valorVR } = await getDataForPeriod(params.periodo, config);
    const commission = resolveCommissionPay(params, { funcoes });
    const baseVencimento = commission.allowCareer ? (salario[params.cargo]?.[params.padrao] || 0) : 0;
    const gaj = resolveSecondaryGratificationForParams(params, baseVencimento, config).amount;
    let originForLeave = commission.originRemuneration;
    if (params.commissionProfile?.kind === 'external' && originForLeave <= 0) {
        const documented = params.commissionProfile.compensatoryLeaveOriginRemuneration;
        if (typeof documented !== 'number' || !Number.isFinite(documented) || documented <= 0) {
            throw new Error('Licença compensatória pendente: informe a remuneração permanente documentada do vínculo de origem para a base da licença.');
        }
        originForLeave = documented;
    }

    let aqTituloVal = 0;
    let aqTreinoVal = 0;
    if (isVrAqPeriod(params.periodo, config)) {
        aqTituloVal = valorVR * params.aqTituloVR;
        aqTreinoVal = valorVR * params.aqTreinoVR;
    } else {
        aqTituloVal = baseVencimento * normalizeAQPercent(params.aqTituloPerc);
        aqTreinoVal = calculateTrainingAq(baseVencimento, params.aqTreinoPerc, config);
    }

    let gratVal = 0;
    if (isActiveSpecificGratification(params.gratEspecificaTipo)) {
        gratVal = baseVencimento * payrollRules.specificGratificationRate;
    }

    // Funcao usada na licenca
    let valFuncaoLicenca = 0;
    if (!commission.allowCareer) {
        const pay = params.baseLicenca === 'auto' ? commission : resolveCommissionAlternativePay(params, params.baseLicenca);
        if (!pay) throw new Error('Licença compensatória pendente: selecione função da mesma modalidade remuneratória da folha.');
        valFuncaoLicenca = pay.funcaoValor;
    } else if (params.baseLicenca === 'auto') {
        valFuncaoLicenca = isNoFunction(params.funcao, config) ? 0 : (funcoes[params.funcao] || 0);
    } else if (funcoes[params.baseLicenca]) {
        valFuncaoLicenca = funcoes[params.baseLicenca];
    }

    const composicao = params.licencaComposicaoBase;
    const incluir = (parcela: LicencaBaseComponent, valor: number) =>
        composicao?.parcelas?.[parcela] === false ? 0 : valor;
    let baseLicencaTotal = incluir('vencimento', baseVencimento + originForLeave) + incluir('gaj', gaj) +
        incluir('aqTitulo', aqTituloVal) + incluir('aqTreino', aqTreinoVal) +
        incluir('gratificacao', gratVal) + incluir('vpni', params.vpni_lei || 0) +
        incluir('vpni', params.vpni_decisao || 0) + incluir('ats', params.ats || 0) +
        incluir('funcao', valFuncaoLicenca);
    for (const rubrica of params.rubricasExtras ?? []) {
        const valor = Number(rubrica.valor);
        if (rubrica.tipo === 'C' && composicao?.rubricas?.[rubrica.id] === true && Number.isFinite(valor) && valor > 0) {
            baseLicencaTotal += valor;
        }
    }

    if (local && params.licencaBaseManual && Number(params.licencaBaseManualValor) > 0) {
        baseLicencaTotal = Number(params.licencaBaseManualValor);
    } else if (local) {
        baseLicencaTotal += Math.max(0, Number(params.licencaOutrasParcelasBase) || 0);
    }

    // Abono sobre licenca (opcional)
    let abonoEstimadoLicenca = 0;
    if (params.incluirAbonoLicenca) {
        const pssTable = config.historico_pss?.[params.tabelaPSS];
        if (pssTable) {
            abonoEstimadoLicenca = calculatePss(baseLicencaTotal, pssTable);
        }
    }

    // Valor da Licenca = (Base + Abono) / 30 * Dias (Regra 4.2.2: dias não aceitam valor negativo)
    const days = Number(params.licencaDias);
    const safeDias = Number.isFinite(days) ? Math.max(0, local ? days : Math.floor(days)) : 0;
    const licencaVal =
        ((baseLicencaTotal + abonoEstimadoLicenca) / payrollRules.monthDayDivisor) * safeDias;

    return Math.max(0, Math.round(licencaVal * 100) / 100);
}
