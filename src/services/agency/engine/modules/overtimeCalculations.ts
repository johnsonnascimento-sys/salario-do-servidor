/**
 * Calculos de Hora Extra - JMU
 * 
 * Responsavel por calcular:
 * - Hora Extra 50%
 * - Hora Extra 100%
 * - Total de Hora Extra
 */

import { specificCreditParts } from '../../../../utils/specificCredits';
import { CourtConfig, OvertimeEntry } from '../../../../types';
import type { OvertimeFunctionDetail } from '../../../../types/irEa';
import type { ExternalCommissionProfile } from '../../../../types/commissionProfile';
import { resolveSpecificCreditAmounts } from '../specificCreditComposition';
import { calculateMonthlyPensionContext } from './pensionContext';
import { hasPensionCeiling, roundPension } from './pensionCalculations';
import { calculatePss } from '../../../../core/calculations/taxUtils';
import { IAgencyCalculationParams } from '../types';
import { getDataForPeriod, calculateTrainingAq, normalizeAQPercent, resolveSecondaryGratificationForParams,
    specificGratificationFromBase, substitutionReferenceGratification, type BaseComponents } from './baseCalculations';
import { getOvertimeMultipliers, isNoFunction } from './configRules';
import { isCommissionCargoCode, resolveCommissionPay } from './commissionCalculations';
import { resolveCommissionAlternativePay } from './commissionContext';
import { convertToNightHours, isNightShiftBlockedByCommission } from './nightShiftCalculations';
import { resolveOrgCapabilities, isVrAqPeriod, isAqTitleAllowedForCareer } from '../../../config/orgCapabilities';

export interface OvertimeResult {
    heVal50: number;
    heVal100: number;
    heTotal: number;
    entries: Array<{
        id: string;
        heVal50: number;
        heVal100: number;
        heVal50Noturna?: number;
        heVal100Noturna?: number;
        heTotal: number;
        isEA: boolean;
        excluirIR: boolean;
        usarSubstituicaoFuncao: boolean;
        divisor?: number;
        valorHoraNormal?: number;
        valorHora50?: number;
        valorHora100?: number;
        valorHora50Noturna?: number;
        valorHora100Noturna?: number;
        horas50NoturnasComputadas?: number;
        horas100NoturnasComputadas?: number;
        noturnoBloqueadoPorFuncao?: boolean;
        funcoesSubstituicaoElegiveis?: string[];
        composicaoBase?: Array<{ key: string; label: string; valor: number; selecionado: boolean }>;
        baseRemuneracao?: number;
        detalhamentoPorFuncao?: OvertimeFunctionDetail[];
    }>;
}

const requireAgencyConfig = (params: IAgencyCalculationParams): CourtConfig => {
    if (!params.agencyConfig) {
        throw new Error('agencyConfig is required for JMU calculations.');
    }
    return params.agencyConfig;
};

/**
 * Norma do cedido, quando a origem paga a remuneração e a pessoa a mantém junto com a FC ou os 65% do CJ.
 * Quem recebe o CJ integral fica fora: a norma não esclarece se a remuneração de origem entra.
 */
export function cededOvertimeRule(
    config: CourtConfig | undefined, profile: ExternalCommissionProfile | undefined, funcao: string,
    competence: string | undefined, entry?: Pick<OvertimeEntry, 'isEA' | 'competenciasEA'>,
) {
    const rule = resolveOrgCapabilities(config).overtime.cededOriginBase;
    const reference = (entry?.isEA && [...(entry.competenciasEA ?? [])].sort().at(-1)) || competence;
    if (!rule || !reference || reference < rule.validFrom || profile?.kind !== 'external' || profile.payment !== 'origin') return undefined;
    return isCommissionCargoCode(funcao, config?.commission?.versions) && profile.cjOption !== 'effective_plus_65' ? undefined : rule;
}

const roundCurrency = (value: number) => Math.round(value * 100) / 100;
const sumCurrency = (values: number[]) => values.reduce((cents, value) => cents + Math.round(value * 100), 0) / 100;

// A memória deve fechar com o agregado já arredondado, sem alterar a folha.
// Distribui os centavos residuais por modalidade, com desempate pelo código.
const distributeDetailCents = (
    details: OvertimeFunctionDetail[], field: 'heVal50' | 'heVal100' | 'heVal50Noturna' | 'heVal100Noturna', total: number
) => {
    const allocations = details.map(detail => {
        const cents = (detail[field] ?? 0) * 100;
        return { detail, cents: Math.floor(cents), remainder: cents - Math.floor(cents) };
    });
    let remaining = Math.round(total * 100) - allocations.reduce((sum, item) => sum + item.cents, 0);
    const ranked = allocations.filter(item => (item.detail[field] ?? 0) > 0).sort((a, b) =>
        b.remainder - a.remainder || (a.detail.funcao < b.detail.funcao ? -1 : a.detail.funcao > b.detail.funcao ? 1 : 0)
    );
    for (const item of ranked) {
        if (remaining <= 0) break;
        item.cents += 1;
        remaining -= 1;
    }
    for (const item of allocations) item.detail[field] = item.cents / 100;
};

/**
 * Calcula Hora Extra (50% e 100%)
 */
export async function calculateOvertime(params: IAgencyCalculationParams, base?: BaseComponents): Promise<OvertimeResult> {
    const config = requireAgencyConfig(params);
    const { salario, funcoes, valorVR } = await getDataForPeriod(params.periodo, config);
    const commission = resolveCommissionPay(params, { funcoes });
    const baseVencimento = commission.allowCareer ? (salario[params.cargo]?.[params.padrao] || 0) : 0;
    const secondary = resolveSecondaryGratificationForParams(params, baseVencimento, config);
    const gaj = secondary.amount;

    let aqTituloVal = 0;
    let aqTreinoVal = 0;
    if (isVrAqPeriod(params.periodo, config)) {
        aqTituloVal = valorVR * params.aqTituloVR;
        aqTreinoVal = valorVR * params.aqTreinoVR;
    } else {
        const { titleOptions } = resolveOrgCapabilities(config).aq;
        if (isAqTitleAllowedForCareer(titleOptions, params.cargo, params.aqTituloPerc)) {
            aqTituloVal = baseVencimento * normalizeAQPercent(params.aqTituloPerc);
        }
        aqTreinoVal = calculateTrainingAq(baseVencimento, params.aqTreinoPerc, config);
    }

    const gratVal = await specificGratificationFromBase(params, base);

    // Mantém o mesmo limite do card de Substituição: quando descontarGratEspecifica !== false,
    // o valor do destino precisa superar a função atual acrescida da gratificação específica.
    const functionPay = (key: string) => commission.allowCareer
        ? (isNoFunction(key, config) ? 0 : (funcoes[key] || 0))
        : (resolveCommissionAlternativePay(params, key)?.funcaoValor ?? 0);
    const eligibleFunctionsFor = (deductGratification: boolean) => {
        const baseAbatimentoSubstituicao = commission.funcaoValor +
            (deductGratification
                ? substitutionReferenceGratification(params, baseVencimento)
                : 0);
        return Object.keys(funcoes).filter(key =>
            !isNoFunction(key, config) && functionPay(key) > baseAbatimentoSubstituicao
        );
    };

    // Calculado pelas entradas atuais, sem consumir resultados de uma renderização anterior.
    let abonoMensal = 0;
    const pssTable = config.historico_pss?.[params.tabelaPSS];
    if (params.recebeAbono && pssTable) {
        const context = await calculateMonthlyPensionContext(params, undefined, base);
        abonoMensal = hasPensionCeiling(params.regimePrev)
            ? roundPension(calculatePss(Math.min(context.baseRppsIntegral, pssTable.teto_rgps), pssTable))
            : calculatePss(context.baseRppsIntegral, pssTable);
    }
    const specificCredits = params.specificCreditAmounts ?? await resolveSpecificCreditAmounts(params, abonoMensal);
    const profile = params.commissionProfile;
    const cededOrigin = profile?.kind === 'external' ? profile.overtimeOriginRemuneration : undefined;
    const buildBase = (funcKey: string, entry?: OvertimeEntry) => {
        const ceded = cededOvertimeRule(config, profile, params.funcao, params.competencia, entry);
        const item = (key: string, label: string, valor: number, padrao = true) => ({
            key, label, valor: Number.isFinite(valor) ? Math.max(0, valor) : 0,
            selecionado: entry?.composicaoBase?.[key] ?? padrao
        });
        const items = [
            item('vencimento', commission.allowCareer ? secondary.model.baseLabel
                : ceded ? 'Remuneração do órgão de origem' : 'Remuneração de origem paga pelo Judiciário',
                baseVencimento + commission.originRemuneration + (ceded ? cededOrigin ?? 0 : 0)),
            ...(secondary.model.hasSecondaryGratification
                ? [item('gaj', secondary.model.gratificationLabel || 'GAJ', gaj)]
                : []),
            item('funcao', 'Função / Cargo em Comissão (FC/CJ)', functionPay(funcKey)),
            item('aqTitulo', 'AQ Títulos', aqTituloVal),
            item('aqTreino', 'AQ Treinamento', aqTreinoVal),
            item('grat', 'GAE / GAS', gratVal),
            item('abono', 'Abono de Permanência', abonoMensal),
            ...specificCreditParts(specificCredits, config)
                .map(part => item(part.key, part.label, part.valor, false)),
            ...(params.rubricasExtras || []).filter(r => r.tipo === 'C').map((r, index) =>
                item(`rubrica:${r.id}`, r.descricao?.trim() || `Crédito Dinâmico #${index + 1}`, Number(r.valor) || 0, false))
        ];
        return { items, total: items.reduce((sum, part) => sum + (part.selecionado ? part.valor : 0), 0) };
    };
    const overtimeEntries = params.overtimeEntries || [];
    const hasOvertime = overtimeEntries.length > 0 || Boolean(params.heQtd50) || Boolean(params.heQtd100);
    const { he50, he100 } = hasOvertime ? getOvertimeMultipliers(config) : { he50: 0, he100: 0 };
    const calcHEForFunction = (funcKey: string, q50: number, q100: number, divisor: number, entry?: OvertimeEntry) => {
        const base = buildBase(funcKey, entry);
        const paramValorHora = divisor > 0 ? base.total / divisor : 0;
        return {
            base,
            v50: paramValorHora * he50 * q50,
            v100: paramValorHora * he100 * q100,
            valorHora: paramValorHora
        };
    };

    const { defaultDivisor: fallbackDivisor, gaactaIncompatibilityReference } = resolveOrgCapabilities(config).overtime;
    // Só trava onde a norma do órgão veda o acúmulo.
    const checkGaactaIncompatibility = (heTotal: number) => {
        if (gaactaIncompatibilityReference && params.commissionProfile && (specificCredits.gaacta ?? 0) > 0 && heTotal > 0 && !params.gaactaRecesso) {
            throw new Error('Serviço extraordinário pendente: reveja a acumulação com a GAACTA fora do recesso.');
        }
    };

    // Sem a remuneração de origem, a base sairia menor que a prevista na norma do cedido.
    const checkCededOrigin = (heTotal: number, entry?: OvertimeEntry) => {
        const documentedGross = entry?.valorBrutoManual !== undefined && !entry.usarSubstituicaoFuncao;
        if (heTotal <= 0 || documentedGross || entry?.composicaoBase?.vencimento === false || (cededOrigin ?? 0) > 0) return;
        if (cededOvertimeRule(config, profile, params.funcao, params.competencia, entry)) {
            throw new Error('Hora extra pendente: informe a remuneração do órgão de origem no lançamento de horas extras.');
        }
    };

    if (overtimeEntries.length > 0) {
        const entries = overtimeEntries.map((entry, index) => {
            let heVal50 = 0;
            let heVal100 = 0;
            let heVal50Noturna = 0;
            let heVal100Noturna = 0;
            let horas50NoturnasComputadas = 0;
            let horas100NoturnasComputadas = 0;
            const detalhamentoPorFuncao: OvertimeFunctionDetail[] | undefined = entry.usarSubstituicaoFuncao ? [] : undefined;

            const entryDivisor = entry.divisor && entry.divisor > 0 ? Number(entry.divisor) : fallbackDivisor;
            const deductGratification = entry.descontarGratEspecifica !== false;
            const funcoesSubstituicaoElegiveis = eligibleFunctionsFor(deductGratification);

            const nightOvertimeEnabled = Boolean(config.nightShift?.enabled && config.nightShift?.applyToOvertime);
            const nightRate = nightOvertimeEnabled && Number.isFinite(config.nightShift?.rate) ? Math.max(0, config.nightShift!.rate) : 0;
            const nightReducedMinutes = nightOvertimeEnabled && Number.isFinite(config.nightShift?.reducedHourMinutes) && config.nightShift!.reducedHourMinutes > 0
                ? config.nightShift!.reducedHourMinutes
                : 0;
            const noturnoBloqueadoPorFuncao = nightOvertimeEnabled
                ? (
                    isNightShiftBlockedByCommission(params, config, commission.funcaoValor) ||
                    (Boolean(entry.usarSubstituicaoFuncao) && config.nightShift?.blockForCommissioned !== false)
                )
                : false;
            const alreadyConv = Boolean(entry.horasNoturnasJaConvertidas);

            const qtd50Global = Math.max(0, Number(entry.qtd50 || 0));
            const qtd100Global = Math.max(0, Number(entry.qtd100 || 0));
            
            // Calcula as horas inseridas no escopo "global" do card usando a função titular
            if (!entry.usarSubstituicaoFuncao && (qtd50Global > 0 || qtd100Global > 0)) {
                const res = calcHEForFunction(params.funcao, qtd50Global, qtd100Global, entryDivisor, entry);
                heVal50 += res.v50;
                heVal100 += res.v100;
            }

            // Se houver grid de horas por função, calcula dinamicamente para cada uma
            if (entry.usarSubstituicaoFuncao && entry.horasPorFuncao) {
                for (const [funcKey, horas] of Object.entries(entry.horasPorFuncao)) {
                    const elegivel = funcoesSubstituicaoElegiveis.includes(funcKey);
                    const h50 = Math.max(0, Number(horas.qtd50 || 0));
                    const h100 = Math.max(0, Number(horas.qtd100 || 0));
                    const h50Not = nightOvertimeEnabled && entry.incluirNoturno ? Math.max(0, Number(horas.qtd50Noturna || 0)) : 0;
                    const h100Not = nightOvertimeEnabled && entry.incluirNoturno ? Math.max(0, Number(horas.qtd100Noturna || 0)) : 0;
                    if (!commission.allowCareer && (h50 > 0 || h100 > 0 || h50Not > 0 || h100Not > 0) && !functionPay(funcKey)) {
                        throw new Error('Hora extra pendente: use o modo comum e informe o bruto documentado quando a substituição alterar a modalidade de CJ/FC.');
                    }
                    const detail: OvertimeFunctionDetail = {
                        funcao: funcKey, elegivel, qtd50: h50, qtd100: h100,
                        ...(nightOvertimeEnabled && entry.incluirNoturno ? {
                            qtd50Noturna: h50Not,
                            qtd100Noturna: h100Not,
                            heVal50Noturna: 0,
                            heVal100Noturna: 0,
                        } : {}),
                        heVal50: 0, heVal100: 0, heTotal: 0
                    };
                    if (elegivel && (h50 > 0 || h100 > 0 || h50Not > 0 || h100Not > 0)) {
                        const res = calcHEForFunction(funcKey, h50, h100, entryDivisor, entry);
                        heVal50 += res.v50;
                        heVal100 += res.v100;
                        detail.heVal50 = res.v50;
                        detail.heVal100 = res.v100;
                        if (nightOvertimeEnabled && entry.incluirNoturno && (h50Not > 0 || h100Not > 0)) {
                            const exactH50Not = convertToNightHours(h50Not, nightReducedMinutes, alreadyConv);
                            const exactH100Not = convertToNightHours(h100Not, nightReducedMinutes, alreadyConv);
                            horas50NoturnasComputadas += exactH50Not;
                            horas100NoturnasComputadas += exactH100Not;
                            const v50Not = res.valorHora * he50 * (1 + nightRate) * exactH50Not;
                            const v100Not = res.valorHora * he100 * (1 + nightRate) * exactH100Not;
                            heVal50Noturna += v50Not;
                            heVal100Noturna += v100Not;
                            detail.heVal50Noturna = v50Not;
                            detail.heVal100Noturna = v100Not;
                        }
                    }
                    detalhamentoPorFuncao!.push(detail);
                }
            }

            heVal50 = roundCurrency(heVal50);
            heVal100 = roundCurrency(heVal100);
            heVal50Noturna = roundCurrency(heVal50Noturna);
            heVal100Noturna = roundCurrency(heVal100Noturna);
            if (detalhamentoPorFuncao) {
                distributeDetailCents(detalhamentoPorFuncao, 'heVal50', heVal50);
                distributeDetailCents(detalhamentoPorFuncao, 'heVal100', heVal100);
                if (nightOvertimeEnabled && entry.incluirNoturno) {
                    distributeDetailCents(detalhamentoPorFuncao, 'heVal50Noturna', heVal50Noturna);
                    distributeDetailCents(detalhamentoPorFuncao, 'heVal100Noturna', heVal100Noturna);
                }
                for (const detail of detalhamentoPorFuncao) {
                    detail.heTotal = sumCurrency([
                        detail.heVal50,
                        detail.heVal100,
                        detail.heVal50Noturna ?? 0,
                        detail.heVal100Noturna ?? 0
                    ]);
                }
            }
            let heTotal = sumCurrency([heVal50, heVal100, heVal50Noturna, heVal100Noturna]);
            if (entry.valorBrutoManual !== undefined && !entry.usarSubstituicaoFuncao) {
                if (!Number.isFinite(entry.valorBrutoManual) || entry.valorBrutoManual < 0) {
                    throw new Error('IR-EA: valor bruto manual de hora extra inválido.');
                }
                heTotal = roundCurrency(entry.valorBrutoManual);
                // An explicitly supplied gross has no inferred 50%/100% split.
                heVal50 = 0;
                heVal100 = 0;
            }

            const unitRes = calcHEForFunction(params.funcao, 1, 0, entryDivisor, entry);
            const valorHoraNormal = roundCurrency(unitRes.valorHora);
            const valorHora50 = roundCurrency(valorHoraNormal * he50);
            const valorHora100 = roundCurrency(valorHoraNormal * he100);

            if (nightOvertimeEnabled && entry.incluirNoturno && !entry.usarSubstituicaoFuncao && entry.valorBrutoManual === undefined) {
                const q50Not = Math.max(0, Number(entry.qtd50Noturna || 0));
                const q100Not = Math.max(0, Number(entry.qtd100Noturna || 0));
                const exactH50 = convertToNightHours(q50Not, nightReducedMinutes, alreadyConv);
                const exactH100 = convertToNightHours(q100Not, nightReducedMinutes, alreadyConv);
                horas50NoturnasComputadas = exactH50;
                horas100NoturnasComputadas = exactH100;
                heVal50Noturna = roundCurrency(unitRes.valorHora * he50 * (1 + nightRate) * exactH50);
                heVal100Noturna = roundCurrency(unitRes.valorHora * he100 * (1 + nightRate) * exactH100);
                heTotal = sumCurrency([heTotal, heVal50Noturna, heVal100Noturna]);
            }

            checkCededOrigin(heTotal, entry);
            horas50NoturnasComputadas = Math.round(horas50NoturnasComputadas * 10000) / 10000;
            horas100NoturnasComputadas = Math.round(horas100NoturnasComputadas * 10000) / 10000;

            const valorHora50Noturna = nightOvertimeEnabled ? roundCurrency(valorHoraNormal * he50 * (1 + nightRate)) : undefined;
            const valorHora100Noturna = nightOvertimeEnabled ? roundCurrency(valorHoraNormal * he100 * (1 + nightRate)) : undefined;

            return {
                id: entry.id || `he-${index}`,
                heVal50,
                heVal100,
                ...(nightOvertimeEnabled ? {
                    heVal50Noturna,
                    heVal100Noturna,
                    valorHora50Noturna,
                    valorHora100Noturna,
                    horas50NoturnasComputadas,
                    horas100NoturnasComputadas,
                    noturnoBloqueadoPorFuncao,
                } : {}),
                heTotal,
                isEA: Boolean(entry.isEA),
                excluirIR: Boolean(entry.excluirIR),
                usarSubstituicaoFuncao: Boolean(entry.usarSubstituicaoFuncao),
                divisor: entryDivisor,
                valorHoraNormal,
                valorHora50,
                valorHora100,
                funcoesSubstituicaoElegiveis,
                detalhamentoPorFuncao,
                composicaoBase: unitRes.base.items,
                baseRemuneracao: unitRes.base.total
            };
        });

        const heVal50 = sumCurrency(entries.map(item => item.heVal50));
        const heVal100 = sumCurrency(entries.map(item => item.heVal100));
        const heTotal = sumCurrency(entries.map(item => item.heTotal));
        checkGaactaIncompatibility(heTotal);

        return { heVal50, heVal100, heTotal, entries };
    }

    // Calcula valor para o bloco legacy-he usando sua funcao titular
    const legacyDivisor = fallbackDivisor;
    const legacyHE = calcHEForFunction(params.funcao, params.heQtd50 || 0, params.heQtd100 || 0, legacyDivisor);
    const heVal50 = roundCurrency(legacyHE.v50);
    const heVal100 = roundCurrency(legacyHE.v100);
    const heTotal = sumCurrency([heVal50, heVal100]);
    checkGaactaIncompatibility(heTotal);
    checkCededOrigin(heTotal);
    const valorHoraNormal = roundCurrency(legacyHE.valorHora);

    return {
        heVal50,
        heVal100,
        heTotal,
        entries: [
            {
                id: 'legacy-he',
                heVal50,
                heVal100,
                heTotal,
                isEA: Boolean(params.heIsEA),
                excluirIR: Boolean(params.heExcluirIR),
                usarSubstituicaoFuncao: false,
                divisor: legacyDivisor,
                valorHoraNormal,
                valorHora50: roundCurrency(valorHoraNormal * he50),
                valorHora100: roundCurrency(valorHoraNormal * he100)
            }
        ]
    };
}
