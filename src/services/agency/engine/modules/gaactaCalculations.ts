/**
 * Calculo da Gratificacao por Atuacao de Alta Complexidade, Tecnica e Administrativa (GAACTA)
 * Regulamentada pela Resolucao STM nº 397, de 19 de junho de 2026.
 * 
 * Principais regras:
 * - Privativa de servidores ocupantes de cargo em comissao (CJ-1, CJ-2, CJ-3 e CJ-4)
 * - Percentual aplicado sobre a remuneracao, conforme regra versionada do órgão
 * - Natureza indenizatoria (isencao total de PSS/Previdencia e IRPF)
 * - Incompativel com servico extraordinario (salvo no recesso judiciario)
 */

import { CourtConfig } from '../../../../types';
import { IAgencyCalculationParams } from '../types';
import { getDataForPeriod, calculateTrainingAq, normalizeAQPercent, resolveSecondaryGratificationForParams } from './baseCalculations';
import { getPayrollRules } from './configRules';
import { resolveCommissionPay } from './commissionCalculations';
import { calculateOccupationalPayEntries } from './occupationalPayCalculations';
import { calculateSubstitution } from './substitutionCalculations';
import { resolveConstitutionalCeiling } from '../../../config/constitutionalCeiling';
import { isVrAqPeriod } from '../../../config/orgCapabilities';
import { isActiveSpecificGratification } from '../../../../utils/gratificationSelection';

export interface IGaactaResult {
    baseCalculo: number;
    percentual: number;
    valor: number;
    isElegivel: boolean;
    /** Parte que passou do teto do funcionalismo. Só nos órgãos em que a verba conta no teto. */
    corteTeto?: number;
}

const isPercentage = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 1;
const roleKey = (funcao?: string) => (funcao ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^cj0/, 'cj');

/** Versões da GAACTA em vigor na competência, sem olhar a opção marcada pela pessoa. */
export const getGaactaVersions = (config: CourtConfig | undefined, competence: string) => {
    if (!config?.gaactaRules?.enabled || !/^\d{4}-(0[1-9]|1[0-2])$/.test(competence)) return [];
    const versions = config.gaactaRules.versions;
    if (!Array.isArray(versions)) return [];
    return versions.filter(version => version && typeof version === 'object' &&
        /^\d{4}-(0[1-9]|1[0-2])$/.test(version.validFrom) &&
        (version.validTo == null || /^\d{4}-(0[1-9]|1[0-2])$/.test(version.validTo)) &&
        version.validFrom <= competence && (version.validTo == null || competence < version.validTo) &&
        isPercentage(version.percentage) &&
        typeof version.reference === 'string' && version.reference.trim().length > 0
    );
};

/** Opções para a função informada e, com a competência, só as que têm regra em vigor. Vazio quando o órgão tem uma regra só. */
export const getGaactaChoices = (config: CourtConfig | undefined, funcao?: string, competence?: string) => {
    const versions = competence === undefined ? undefined : getGaactaVersions(config, competence);
    return (config?.gaactaRules?.choices ?? []).filter(choice => (!choice.roles?.length || choice.roles.includes(roleKey(funcao)))
        && (!versions || versions.some(version => version.choices?.includes(choice.id))));
};

/** Opção marcada pela pessoa. Quando só existe uma, ela vale sem pergunta no card. */
export const resolveGaactaChoice = (choices: ReturnType<typeof getGaactaChoices>, lotacao?: string): string | null =>
    choices.length === 1 ? choices[0].id : choices.find(choice => choice.id === lotacao)?.id ?? null;

/** Regra da competência, já com o percentual do CJ. Com opções no cadastro, só existe depois que a pessoa escolhe. */
export const resolveGaactaRule = (config: CourtConfig | undefined, competence: string, funcao?: string, lotacao?: string, percentualInformado?: number) => {
    const hasChoices = Boolean(config?.gaactaRules?.choices?.length);
    const choice = hasChoices ? resolveGaactaChoice(getGaactaChoices(config, funcao, competence), lotacao) : undefined;
    if (choice === null) return null;
    const matches = getGaactaVersions(config, competence).filter(version => choice === undefined || version.choices?.includes(choice));
    if (matches.length !== 1) return null;
    const own = matches[0].percentages?.[roleKey(funcao)];
    const rule = isPercentage(own) ? { ...matches[0], percentage: own } : matches[0];
    if (!config?.gaactaRules?.percentageEditable || percentualInformado === undefined) return rule;
    return { ...rule, percentage: Math.min(rule.percentage, Math.max(0, percentualInformado) / 100) };
};

const requireAgencyConfig = (params: IAgencyCalculationParams): CourtConfig => {
    if (!params.agencyConfig) {
        throw new Error('agencyConfig is required for JMU calculations.');
    }
    return params.agencyConfig;
};

export const isGaactaCommission = (funcao?: string) => /^cj[-\s]?0?[1-4]$/i.test(funcao?.trim() ?? '');

/** CJ-1 a CJ-4, ou qualquer servidor quando a norma do órgão alcança quem não tem CJ. */
export const isGaactaEligible = (config: CourtConfig | undefined, funcao?: string) =>
    config?.gaactaRules?.openToAll === true || isGaactaCommission(funcao);

const requireCeiling = (config: CourtConfig, competence: string): number => {
    const [year, month] = competence.split('-').map(Number);
    const ceiling = resolveConstitutionalCeiling(config.constitutionalCeilingReference, year, month);
    if (!ceiling) throw new Error('GAACTA pendente: falta o teto do funcionalismo cadastrado para a competência.');
    return ceiling.amount;
};

/** Base da GAACTA, limitada ao teto do funcionalismo quando a norma do órgão manda. */
const limitGaactaBase = (base: number, config: CourtConfig, competence: string): number =>
    config.gaactaRules?.baseCeiling === true ? Math.min(base, requireCeiling(config, competence)) : base;

/** Valor da GAACTA, limitado ao que falta para o teto quando ela soma na remuneração. */
const limitGaactaValue = (value: number, remuneration: number, config: CourtConfig, competence: string) => {
    if (config.gaactaRules?.valueCeiling !== true) return { valor: value };
    const room = Math.max(0, Math.round((requireCeiling(config, competence) - remuneration) * 100) / 100);
    const valor = Math.min(value, room);
    return { valor, corteTeto: Math.round((value - valor) * 100) / 100 };
};

/**
 * Periculosidade, insalubridade e substituição do próprio mês, que contam no teto fora da base da GAACTA.
 * Hora extra e adicional noturno ficam fora: a norma não os trata, e o card avisa.
 */
const resolveCeilingExtras = async (params: IAgencyCalculationParams): Promise<number> => {
    if (params.agencyConfig?.gaactaRules?.valueCeiling !== true) return 0;
    const occupational = calculateOccupationalPayEntries(params).reduce((sum, pay) => pay.status !== 'ready' ? sum
        : sum + pay.months.filter(month => month.competence === params.competencia).reduce((total, month) => total + month.amount, 0), 0);
    const substitution = (await calculateSubstitution(params)).entries.filter(entry => !entry.isEA).reduce((sum, entry) =>
        sum + (entry.origemValor === 'manual' || !entry.detalhamentoPorFuncao ? entry.total
            : entry.detalhamentoPorFuncao.filter(detail => (detail.competenciaExercicio ?? params.competencia) === params.competencia)
                .reduce((total, detail) => total + detail.subtotal, 0)), 0);
    return occupational + substitution;
};

/** Cedido ao órgão cuja norma limita a base ao valor do CJ ou da FC. */
export const usesGaactaFunctionBase = (config: CourtConfig | undefined, profileKind?: string) =>
    config?.gaactaRules?.cededFunctionOnly === true && profileKind === 'external';

export async function calculateGaacta(params: IAgencyCalculationParams): Promise<IGaactaResult> {
    const isElegivel = isGaactaEligible(params.agencyConfig, params.funcao);

    // Se nao for elegivel, nao faz jus a GAACTA conf. arts. 2º e 3º
    if (!isElegivel) {
        return {
            baseCalculo: 0,
            percentual: 0,
            valor: 0,
            isElegivel: false
        };
    }

    if (!params.gaactaAtivo) {
        return {
            baseCalculo: 0,
            percentual: 0,
            valor: 0,
            isElegivel
        };
    }

    const config = requireAgencyConfig(params);
    if (params.commissionProfile && !config.commission?.gaactaSource?.url) {
        throw new Error('GAACTA pendente: falta fonte normativa cadastrada para o órgão.');
    }
    const rule = resolveGaactaRule(config, params.competencia || '', params.funcao, params.gaactaLotacao, params.gaactaPercentualInformado);
    if (!rule) {
        if (params.commissionProfile) throw new Error('GAACTA pendente: falta regra vigente cadastrada para o órgão.');
        return { baseCalculo: 0, percentual: 0, valor: 0, isElegivel };
    }
    const percentual = rule.percentage;

    const functionOnly = usesGaactaFunctionBase(config, params.commissionProfile?.kind);
    if (!functionOnly && params.commissionProfile?.kind === 'external' && params.commissionProfile.cjOption === 'effective_plus_65' &&
        params.commissionProfile.payment === 'origin' && (!params.gaactaManualBase || !(Number(params.gaactaBaseManualValor) > 0))) {
        throw new Error('GAACTA pendente: informe a base documentada para a gratificação quando a remuneração de origem for paga em outra folha.');
    }

    const ceilingExtras = await resolveCeilingExtras(params);

    // Se o usuario travou uma base manual
    if (!functionOnly && params.gaactaManualBase && Number(params.gaactaBaseManualValor) > 0) {
        const baseManual = limitGaactaBase(Math.max(0, Number(params.gaactaBaseManualValor) || 0), config, params.competencia || '');
        const valorManual = Math.round(baseManual * percentual * 100) / 100;
        return {
            baseCalculo: baseManual,
            percentual,
            ...limitGaactaValue(valorManual, baseManual + ceilingExtras, config, params.competencia || ''),
            isElegivel
        };
    }

    const payrollRules = getPayrollRules(config);
    const { salario, funcoes, valorVR } = await getDataForPeriod(params.periodo, config);

    // 1. Vencimento e GAJ
    const commission = resolveCommissionPay(params, { funcoes });
    if (functionOnly) {
        const baseCalculo = Math.max(0, Math.round(commission.funcaoValor * 100) / 100);
        return { baseCalculo, percentual, isElegivel, ...limitGaactaValue(Math.round(baseCalculo * percentual * 100) / 100,
            baseCalculo + commission.originRemuneration + ceilingExtras, config, params.competencia || '') };
    }
    const baseVencimento = commission.allowCareer ? (salario[params.cargo]?.[params.padrao] || 0) : 0;
    const gaj = resolveSecondaryGratificationForParams(params, baseVencimento, config).amount;

    // 2. Parcela de Funcao / CJ
    const funcaoValor = commission.funcaoValor;

    // 3. Adicional de Qualificacao (AQ)
    let aqTituloVal = 0;
    let aqTreinoVal = 0;
    if (isVrAqPeriod(params.periodo, config)) {
        aqTituloVal = valorVR * (params.aqTituloVR || 0);
        aqTreinoVal = valorVR * (params.aqTreinoVR || 0);
    } else {
        aqTituloVal = baseVencimento * normalizeAQPercent(params.aqTituloPerc);
        aqTreinoVal = calculateTrainingAq(baseVencimento, params.aqTreinoPerc, config);
    }

    // 4. Gratificacao especifica (GAE/GAS/Pericia/Projeto)
    let gratVal = 0;
    if (isActiveSpecificGratification(params.gratEspecificaTipo)) {
        gratVal = baseVencimento * payrollRules.specificGratificationRate;
    }

    // 5. Composicao da Base com base nos checkboxes
    let base = 0;
    // Tudo o que conta no teto entra aqui, mesmo desmarcado da base. O abono de permanencia fica fora do teto.
    let remuneration = baseVencimento + commission.originRemuneration + gaj + funcaoValor + aqTituloVal + aqTreinoVal + gratVal
        + (params.vpni_lei || 0) + (params.vpni_decisao || 0) + (params.ats || 0) + Math.max(0, Number(params.gaactaOutrasParcelas) || 0);

    if (params.gaactaIncideVencimento !== false) {
        base += baseVencimento + commission.originRemuneration;
    }
    if (params.gaactaIncideGAJ !== false) {
        base += gaj;
    }
    if (params.gaactaIncideFuncao !== false) {
        base += funcaoValor;
    }
    if (params.gaactaIncideAQTitulo !== false) {
        base += aqTituloVal;
    }
    if (params.gaactaIncideAQTreino !== false) {
        base += aqTreinoVal;
    }
    // Rubricas Manuais Dinâmicas (Créditos selecionados)
    if (Array.isArray(params.rubricasExtras)) {
        for (const rubrica of params.rubricasExtras) {
            if (rubrica.tipo === 'C') {
                const isChecked = params.gaactaRubricasInclusas
                    ? params.gaactaRubricasInclusas[rubrica.id] !== false
                    : true;
                if (isChecked) {
                    base += Number(rubrica.valor) || 0;
                }
                if (isChecked || rubrica.vantagemPessoal) remuneration += Number(rubrica.valor) || 0;
            }
        }
    }
    if (params.gaactaIncideGrat === true && isActiveSpecificGratification(params.gratEspecificaTipo)) {
        base += gratVal;
    }
    // Abono de Permanencia so incide se o servidor efetivamente receber abono (modulo ativo)
    if (params.gaactaIncideAbono !== false && params.recebeAbono) {
        const abonoVal = Number(params.abonoPermanencia) || 0;
        base += abonoVal;
    }
    if (Number(params.gaactaOutrasParcelas) > 0) {
        base += Number(params.gaactaOutrasParcelas);
    }

    const baseFinal = limitGaactaBase(Math.max(0, Math.round(base * 100) / 100), config, params.competencia || '');
    const valor = Math.max(0, Math.round(baseFinal * percentual * 100) / 100);

    return {
        baseCalculo: baseFinal,
        percentual,
        ...limitGaactaValue(valor, remuneration + ceilingExtras, config, params.competencia || ''),
        isElegivel
    };
}
