/**
 * Calculos de Adicional Noturno (Resolucao CJF n. 4/2008, arts. 51 e 52)
 *
 * Responsavel por:
 * - Conversao de hora relogio para hora noturna reduzida (52m30s, com fracoes)
 * - Validacao de vedacao a servidores com FC/CJ (art. 52)
 * - Calculo do Adicional Noturno ordinario (+25% sobre a hora normal)
 */

import { resolveSpecificCreditAmounts } from '../specificCreditComposition';
import { specificCreditParts } from '../../../../utils/specificCredits';
import { untaxedAmount, untaxedShare } from '../../../../utils/baseIncomeTax';
import { CourtConfig } from '../../../../types';
import type { CalculatedNightShiftEntry, NightShiftEntry, NightShiftResult } from '../../../../types/nightShift';
import { IAgencyCalculationParams } from '../types';
import { getDataForPeriod, calculateTrainingAq, normalizeAQPercent, resolveSecondaryGratificationForParams,
    specificGratificationFromBase, type BaseComponents } from './baseCalculations';
import { isNoFunction } from './configRules';
import { resolveCommissionPay } from './commissionCalculations';
import { calculateMonthlyPensionContext } from './pensionContext';
import { hasPensionCeiling, roundPension } from './pensionCalculations';
import { calculatePss } from '../../../../core/calculations/taxUtils';
import { resolveOrgCapabilities, isVrAqPeriod, isAqTitleAllowedForCareer } from '../../../config/orgCapabilities';

const roundCurrency = (value: number) => Math.round(value * 100) / 100;
const sumCurrency = (values: number[]) => values.reduce((cents, value) => cents + Math.round(value * 100), 0) / 100;

/**
 * Converte horas relogio em horas noturnas computadas (art. 51, caput e § 1º).
 * Ex.: 7h relogio com hora reduzida de 52,5 min = 7 * (60 / 52,5) = 8h computadas.
 */
export function convertToNightHours(
    hours: number,
    reducedHourMinutes: number,
    alreadyConverted = false
): number {
    const safeHours = Number.isFinite(hours) ? Math.max(0, hours) : 0;
    if (safeHours === 0) return 0;
    if (alreadyConverted || !Number.isFinite(reducedHourMinutes) || reducedHourMinutes <= 0 || reducedHourMinutes >= 60) {
        return safeHours;
    }
    return safeHours * (60 / reducedHourMinutes);
}

/**
 * Verifica se o servidor esta impedido de receber adicional noturno por exercer FC ou CJ (art. 52).
 */
export function isNightShiftBlockedByCommission(
    params: IAgencyCalculationParams,
    config: CourtConfig,
    funcaoValor = 0
): boolean {
    if (config.nightShift?.blockForCommissioned === false) {
        return false;
    }
    if (params.commissionProfile) {
        return true;
    }
    if (funcaoValor > 0) {
        return true;
    }
    return !isNoFunction(params.funcao, config);
}

/**
 * Calcula Adicional Noturno ordinario (servicos prestados entre 22h e 5h).
 */
export async function calculateNightShift(params: IAgencyCalculationParams, base?: BaseComponents): Promise<NightShiftResult> {
    const config = params.agencyConfig;
    if (!config || !config.nightShift?.enabled) {
        return { total: 0, entries: [] };
    }

    const nightEntries = params.nightShiftEntries || [];
    if (nightEntries.length === 0) {
        return { total: 0, entries: [] };
    }

    const nightConfig = config.nightShift;
    const rate = Number.isFinite(nightConfig.rate) ? Math.max(0, nightConfig.rate) : 0;
    const reducedHourMinutes = Number.isFinite(nightConfig.reducedHourMinutes) && nightConfig.reducedHourMinutes > 0
        ? nightConfig.reducedHourMinutes
        : 0;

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

    let abonoMensal = 0;
    const pssTable = config.historico_pss?.[params.tabelaPSS];
    if (params.recebeAbono && pssTable) {
        const context = await calculateMonthlyPensionContext(params, undefined, base);
        abonoMensal = hasPensionCeiling(params.regimePrev)
            ? roundPension(calculatePss(Math.min(context.baseRppsIntegral, pssTable.teto_rgps), pssTable))
            : calculatePss(context.baseRppsIntegral, pssTable);
    }

    const inelegivelPorFuncao = isNightShiftBlockedByCommission(params, config, commission.funcaoValor);
    const fallbackDivisor = resolveOrgCapabilities(config).overtime.defaultDivisor;

    const specificCredits = specificCreditParts(params.specificCreditAmounts ?? await resolveSpecificCreditAmounts(params, abonoMensal));
    const buildBase = (entry: NightShiftEntry) => {
        const item = (key: string, label: string, valor: number, padrao = true) => ({
            key,
            label,
            valor: Number.isFinite(valor) ? Math.max(0, valor) : 0,
            selecionado: entry.composicaoBase?.[key] ?? padrao
        });
        const items = [
            item('vencimento', commission.allowCareer ? secondary.model.baseLabel : 'Remuneração de origem paga pelo Judiciário',
                baseVencimento + commission.originRemuneration),
            ...(secondary.model.hasSecondaryGratification
                ? [item('gaj', secondary.model.gratificationLabel || 'GAJ', gaj)]
                : []),
            item('aqTitulo', 'AQ Títulos', aqTituloVal),
            item('aqTreino', 'AQ Treinamento', aqTreinoVal),
            item('grat', 'GAE / GAS', gratVal),
            item('abono', 'Abono de Permanência', abonoMensal),
            ...specificCredits.map(part => item(part.key, part.label, part.valor, false)),
            ...(params.rubricasExtras || []).filter(r => r.tipo === 'C').map((r, index) =>
                item(`rubrica:${r.id}`, r.descricao?.trim() || `Crédito Dinâmico #${index + 1}`, Number(r.valor) || 0, false))
        ];
        return {
            items,
            total: items.reduce((sum, part) => sum + (part.selecionado ? part.valor : 0), 0)
        };
    };

    const entries: CalculatedNightShiftEntry[] = nightEntries.map((entry, index) => {
        const entryDivisor = entry.divisor && entry.divisor > 0 ? Number(entry.divisor) : fallbackDivisor;
        const base = buildBase(entry);
        const rawValorHoraNormal = entryDivisor > 0 ? base.total / entryDivisor : 0;
        const rawValorAdicionalHora = rawValorHoraNormal * rate;
        const horasRelogio = Math.max(0, Number(entry.horasRelogio || 0));
        const horasJaConvertidas = Boolean(entry.horasJaConvertidas);
        const horasComputadas = convertToNightHours(horasRelogio, reducedHourMinutes, horasJaConvertidas);

        let valorBruto = 0;
        if (entry.valorBrutoManual !== undefined) {
            if (!Number.isFinite(entry.valorBrutoManual) || entry.valorBrutoManual < 0) {
                throw new Error('Adicional Noturno: valor bruto manual inválido.');
            }
            valorBruto = roundCurrency(entry.valorBrutoManual);
        } else {
            valorBruto = roundCurrency(rawValorAdicionalHora * horasComputadas);
        }

        // O bruto informado não tem composição: o IR incide sobre o valor inteiro.
        const valorSemIR = entry.valorBrutoManual !== undefined ? 0
            : untaxedAmount(valorBruto, untaxedShare(base.items, entry.irPorVerba));

        return {
            id: entry.id || `noturno-${index}`,
            horasRelogio,
            horasComputadas: Math.round(horasComputadas * 10000) / 10000,
            horasJaConvertidas,
            valorBruto,
            ...(valorSemIR > 0 ? { valorSemIR } : {}),
            isEA: Boolean(entry.isEA),
            excluirIR: Boolean(entry.excluirIR),
            inelegivelPorFuncao,
            divisor: entryDivisor,
            valorHoraNormal: roundCurrency(rawValorHoraNormal),
            valorAdicionalHora: roundCurrency(rawValorAdicionalHora),
            aliquota: rate,
            minutosHoraNoturna: reducedHourMinutes,
            composicaoBase: base.items,
            baseRemuneracao: base.total,
            normReference: nightConfig.normReference,
        };
    });

    const total = sumCurrency(entries.map(item => item.valorBruto));
    return { total, entries };
}
