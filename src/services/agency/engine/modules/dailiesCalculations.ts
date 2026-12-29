/**
 * Calculos de Diarias de Viagem - JMU
 *
 * Responsavel por calcular:
 * - Diarias de viagem
 * - Adicional de embarque
 * - Corte por teto LDO (configuravel)
 * - Glosas externas (art. 4)
 * - Deducoes internas (auxilio-alimentacao/transporte)
 */

import type { DailiesAbroadMemory } from '../../../../types';
import { isDailiesAbroad } from '../../../../utils/dailiesAbroad';
import { IAgencyCalculationParams } from '../types';
import { calculateAbroadDailies } from './dailiesAbroadCalculations';
import {
    applyLdoCapToDailiesGross,
    calculateOwnVehicleIndemnity,
    countDeductibleDaysInRange,
    countCalendarDaysInRange,
    enumerateDaysInRange,
    resolveDailiesDailyRate,
    resolveDailiesDiscountDays,
    resolveDailiesDiscountRules,
    resolveDailiesEmbarkationAdditional,
    resolveDailiesPerDiemLimit,
    summarizeDailiesPeriodMode
} from '../../../../utils/dailiesRules';
import { applyAdditionalUpToLimit, applyPotentialDayCap, applyTripTotalCap, splitTravelDays, spreadDiscountDays } from '../../../../utils/dailiesDayCap';
import { calculateBenefits } from './benefitsCalculations';
import { getPayrollRules } from './configRules';
import { transportAttendanceMaxDays } from '../../../config/benefitReference';

export interface DailiesResult {
    valorUnitario: number;
    valor: number;
    bruto: number;
    glosa: number;
    corteLdo: number;
    deducoes: number;
    descAlim: number;
    descTransp: number;
    descTranspRetorno: number;
    diasDescontoAlim: number;
    diasDescontoTransp: number;
    veiculoProprioKmConsiderado: number;
    veiculoProprioValor: number;
    exterior?: DailiesAbroadMemory;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

function validateAirCostComparison(comparison: IAgencyCalculationParams['diariasComparacaoAerea'], vehicleIndemnity: number) {
    if (typeof comparison?.vooRegular !== 'boolean') {
        throw new Error('Veículo próprio: informe se há voo regular na sede.');
    }
    if (!comparison.vooRegular) return;
    const { custoVeiculo, custoAereo } = comparison;
    if (typeof custoVeiculo !== 'number' || !Number.isFinite(custoVeiculo) || round2(custoVeiculo) < vehicleIndemnity
        || typeof custoAereo !== 'number' || !Number.isFinite(custoAereo) || custoAereo <= 0) {
        throw new Error('Veículo próprio: informe os custos totais comparáveis. Inclua a indenização no custo em veículo próprio.');
    }
    if (round2(custoVeiculo) > round2(custoAereo)) {
        throw new Error('Veículo próprio: o custo total do deslocamento supera o custo por transporte aéreo.');
    }
}

/** Dias no Brasil pela regra nacional, sem o adicional, mais os dias no exterior pela tabela em dólar. */
async function calculateTripAbroad(params: IAgencyCalculationParams): Promise<DailiesResult> {
    const national = await calculateDailies({
        ...params,
        diariasExterior: undefined,
        diariasModoDesconto: 'manual',
        diariasEmbarque: 'nenhum',
        diariasEmbarqueSentido: undefined,
        diariasTrechosTransporte: undefined,
    });
    const abroad = await calculateAbroadDailies(params);
    const sum = (...values: number[]) => round2(values.reduce((total, value) => total + value, 0));
    const counted = abroad.cotacao ? params.diariasExterior : undefined;
    const bruto = sum(national.bruto, abroad.diariasBrl, abroad.embarqueBrl);
    const glosa = sum(national.glosa, abroad.glosaBrl);
    const deducoes = sum(national.deducoes, abroad.descAlim, abroad.descTransp);
    const parts = sum(national.valor, abroad.totalBrl);
    const byLines = sum(bruto, -glosa, -national.corteLdo, -deducoes);
    return {
        ...national,
        // O total fecha com as linhas exibidas. Só difere quando um desconto zera uma das partes.
        valor: Math.abs(parts - byLines) < 0.05 ? byLines : parts,
        bruto,
        glosa,
        deducoes,
        descAlim: sum(national.descAlim, abroad.descAlim),
        descTransp: sum(national.descTransp, abroad.descTransp),
        diasDescontoAlim: sum(national.diasDescontoAlim, abroad.descAlim > 0 ? Number(counted?.diasDescAlimentacao) || 0 : 0),
        diasDescontoTransp: sum(national.diasDescontoTransp, abroad.descTransp > 0 ? Number(counted?.diasDescTransporte) || 0 : 0),
        exterior: abroad,
    };
}

/**
 * Calcula Diarias de Viagem
 */
export async function calculateDailies(params: IAgencyCalculationParams): Promise<DailiesResult> {
    const dailiesConfig = params.agencyConfig?.dailies;
    if (
        !dailiesConfig ||
        dailiesConfig.enabled === false ||
        params.agencyConfig?.capabilities?.dailies?.enabled === false
    ) {
        return {
            valorUnitario: 0,
            valor: 0,
            bruto: 0,
            glosa: 0,
            corteLdo: 0,
            deducoes: 0,
            descAlim: 0,
            descTransp: 0,
            descTranspRetorno: 0,
            diasDescontoAlim: 0,
            diasDescontoTransp: 0,
            veiculoProprioKmConsiderado: 0,
            veiculoProprioValor: 0,
        };
    }
    if (isDailiesAbroad(params.diariasExterior, dailiesConfig)) return calculateTripAbroad(params);
    const payrollRules = getPayrollRules(params.agencyConfig);
    const manualDailiesQty = Math.max(0, Number(params.diariasQtd) || 0);
    const discountRules = resolveDailiesDiscountRules(
        dailiesConfig,
        Number(payrollRules.transportWorkdays || 0)
    );
    const manualHolidays = Array.isArray(params.diariasFeriados) ? params.diariasFeriados : null;
    const effectiveHolidays = manualHolidays !== null
        ? manualHolidays
        : (discountRules.holidays || []);

    const effectiveDiscountRules = params.diariasModoDesconto === 'periodo'
        ? { ...discountRules, excludeWeekendsAndHolidays: true, holidays: effectiveHolidays }
        : { ...discountRules, holidays: effectiveHolidays };
    const periodSummary = params.diariasModoDesconto === 'periodo'
        ? summarizeDailiesPeriodMode(
            params.diariasDataInicio,
            params.diariasDataFim,
            effectiveDiscountRules
        )
        : null;
    const periodCalendarDays = params.diariasModoDesconto === 'periodo'
        ? countCalendarDaysInRange(params.diariasDataInicio, params.diariasDataFim)
        : null;
    const dailiesQty = params.diariasModoDesconto === 'periodo'
        ? (periodSummary?.payableDays ?? periodCalendarDays ?? manualDailiesQty)
        : manualDailiesQty;

    // 1. Determinar valor da diaria por cargo/funcao
    const externalFc = params.commissionProfile?.kind === 'external' && params.funcao.toLowerCase().startsWith('fc');
    const fcRule = externalFc ? params.agencyConfig?.commission?.dailiesFc : undefined;
    const serviceStart = params.diariasModoDesconto === 'periodo' && params.diariasDataInicio
        ? params.diariasDataInicio : `${params.competencia}-01`;
    const declaredRate = externalFc && params.commissionProfile?.kind === 'external'
        ? params.commissionProfile.documentedDailyRate ?? (fcRule?.source && serviceStart >= fcRule.validFrom ? fcRule.amount : undefined)
        : undefined;
    const documentedRegularRate = typeof declaredRate === 'number' && Number.isFinite(declaredRate) && declaredRate > 0
        ? declaredRate : undefined;
    const fnLower = (params.funcao || '').toLowerCase();
    const valorDiaria = resolveDailiesDailyRate({
        dailiesConfig,
        cargo: params.cargo,
        funcao: params.funcao,
        hasCommissionRole: Boolean(fnLower.startsWith('cj') || fnLower.startsWith('cc') || fnLower === 'cne'),
        foraDaCarreira: params.commissionProfile?.kind === 'external',
        documentedRegularRate,
        documentedRateFromTable: params.commissionProfile?.kind === 'external' && params.commissionProfile.documentedDailyRate === undefined,
        assessoramentoMagistrado: Boolean(params.diariasAssessoramentoMagistrado),
        acompanhamentoIntegral: Boolean(params.diariasAcompanhamentoIntegral),
        autoridadeAssistida: params.diariasAutoridadeAssistida,
        reducoes: params.diariasReducoes,
        equipeTrabalho: Boolean(params.diariasEquipeTrabalho),
        equipeTrabalhoMaiorCargo: params.diariasEquipeTrabalhoMaiorCargo
    });
    if (params.diariasAssessoramentoMagistrado && dailiesQty > 0 && valorDiaria <= 0) {
        throw new Error('Diárias pendentes: a diária da autoridade assistida ou o percentual de assessoramento não está cadastrado para este órgão.');
    }
    if (params.commissionProfile && dailiesQty > 0 && valorDiaria <= 0) {
        throw new Error('Diárias pendentes: indique o valor unitário documentado ou use uma regra de diária configurada para este vínculo.');
    }

    // 2. Adicional de embarque
    const adicionalEmbarque = resolveDailiesEmbarkationAdditional({
        dailiesConfig,
        embarkationType: params.diariasEmbarque,
        trechosTransporte: params.diariasTrechosTransporte,
        reducoes: params.diariasReducoes,
        cidades: params.diariasCidadesDestino
    });
    const perDiemLimit = resolveDailiesPerDiemLimit(dailiesConfig, params.competencia);

    // 3. Bruto + corte por teto LDO
    const capAfterDiscounts = dailiesConfig?.ldoCap?.afterDiscountsByDay === true;
    const capOnTripTotal = dailiesConfig?.ldoCap?.afterDiscountsTotal === true;
    const embarkationDay = dailiesConfig?.ldoCap?.allocateEmbarkationByDay
        ? params.diariasEmbarque === 'completo' ? 'ida_e_volta' as const : params.diariasEmbarqueSentido ?? 'indefinido' as const
        : undefined;
    const cappedGross = applyLdoCapToDailiesGross({
        dailiesQty,
        dailiesRate: valorDiaria,
        embarkationAdditional: adicionalEmbarque,
        enabled: Boolean(dailiesConfig?.ldoCap?.enabled) && !capAfterDiscounts && !capOnTripTotal,
        perDiemLimit,
        embarkationDay,
    });
    const diariasBruto = cappedGross.gross;
    let corteLdo = cappedGross.cut;
    const upToLimit = dailiesConfig?.ldoCap?.enabled && dailiesConfig.ldoCap.additionalUpToLimit
        ? applyAdditionalUpToLimit({
            dailiesQty, dailiesRate: valorDiaria, embarkationAdditional: adicionalEmbarque,
            perDiemLimit,
            lodgingGloss: params.diariasExtHospedagem ? dailiesConfig.externalGloss?.hospedagem ?? 0 : 0,
        }) : null;
    if (upToLimit) corteLdo = upToLimit.cut;

    // 4. Glosa Externa (reducoes percentuais)
    let percentGlosa = 0;
    if (params.diariasExtHospedagem) percentGlosa += dailiesConfig?.externalGloss?.hospedagem ?? 0;
    if (params.diariasExtAlimentacao) percentGlosa += dailiesConfig?.externalGloss?.alimentacao ?? 0;
    if (params.diariasExtTransporte) percentGlosa += dailiesConfig?.externalGloss?.transporte ?? 0;
    let glosaExterno = (dailiesQty * valorDiaria) * percentGlosa;
    if (upToLimit && params.diariasExtHospedagem) glosaExterno = upToLimit.gloss;

    // 5. Deducoes Internas
    const benefits = await calculateBenefits(params);
    const periodDiscountDays = params.diariasModoDesconto === 'periodo'
        ? (
            periodSummary?.discountDays ??
            countDeductibleDaysInRange(params.diariasDataInicio, params.diariasDataFim, effectiveDiscountRules) ??
            dailiesQty
        )
        : null;

    const mandatoryDiscounts = dailiesConfig.discountRules?.mandatoryBenefitDiscounts === true;
    const transportAlreadyProrated = Boolean(params.auxTransportePresencial
        && transportAttendanceMaxDays(params.agencyConfig, params.competencia));
    const applyFoodDiscount = mandatoryDiscounts ? dailiesQty > 0 : params.diariasDescontarAlimentacao;
    const applyTransportDiscount = mandatoryDiscounts
        ? dailiesQty > 0 && !transportAlreadyProrated
        : params.diariasDescontarTransporte;
    const discountDays = params.diariasModoDesconto === 'periodo'
        ? {
            foodDays: applyFoodDiscount ? periodDiscountDays || 0 : 0,
            transportDays: applyTransportDiscount ? periodDiscountDays || 0 : 0
        }
        : resolveDailiesDiscountDays({
            mode: params.diariasModoDesconto,
            startDate: params.diariasDataInicio,
            endDate: params.diariasDataFim,
            manualFoodDays: params.diariasDiasDescontoAlimentacao,
            manualTransportDays: params.diariasDiasDescontoTransporte,
            applyFoodDiscount,
            applyTransportDiscount,
            fallbackDays: dailiesQty,
            rules: effectiveDiscountRules,
        });

    if ((discountDays.foodDays > 0 && benefits.auxAlimentacao > 0 && !(discountRules.foodDivisor > 0)) ||
        (applyTransportDiscount && (discountDays.transportDays > 0 || periodSummary?.halfDiscountApplied) && benefits.auxTransporte > 0 && !(discountRules.transportDivisor > 0))) {
        throw new Error('Diárias pendentes: o divisor do desconto dos auxílios não está cadastrado para este órgão.');
    }
    const deducaoAlimentacao = discountDays.foodDays > 0 && discountRules.foodDivisor > 0
        ? (benefits.auxAlimentacao / discountRules.foodDivisor) * discountDays.foodDays : 0;
    const auxTransporteLiquido = round2(benefits.auxTransporte - benefits.auxTransporteDebito);
    const auxTransportePorDia = discountRules.transportDivisor > 0 ? auxTransporteLiquido / discountRules.transportDivisor : 0;
    const deducaoTransporte = auxTransportePorDia * discountDays.transportDays;
    const deducaoTransporteRetorno = periodSummary?.halfDiscountApplied && applyTransportDiscount
        ? auxTransportePorDia * 0.5
        : 0;
    const totalDeducoes = deducaoAlimentacao + deducaoTransporte;
    /** Desconto dos auxílios em cada dia da viagem, na ordem das datas. */
    const resolveDayDeductions = () => {
        const travelDays = splitTravelDays(dailiesQty).length;
        const periodShares = periodSummary ? enumerateDaysInRange(params.diariasDataInicio, params.diariasDataFim)
            .map(day => day.isWeekend || effectiveHolidays.includes(day.isoDate) ? 0
                : day.isoDate === periodSummary.returnDate && periodSummary.halfDiscountApplied ? 0.5 : 1) : null;
        const foodShares = periodShares ?? spreadDiscountDays(discountDays.foodDays, travelDays);
        const transportShares = periodShares ?? spreadDiscountDays(discountDays.transportDays, travelDays);
        const foodPerDay = discountDays.foodDays > 0 ? deducaoAlimentacao / discountDays.foodDays : 0;
        const transportPerDay = discountDays.transportDays > 0 ? auxTransportePorDia : 0;
        return foodShares.map((share, index) => share * foodPerDay + (transportShares[index] ?? 0) * transportPerDay);
    };
    if (capAfterDiscounts && dailiesQty > 0) {
        const capped = applyPotentialDayCap({
            dailiesQty, dailiesRate: valorDiaria, embarkationAdditional: adicionalEmbarque, embarkationDay,
            perDiemLimit: dailiesConfig.ldoCap?.enabled ? perDiemLimit : 0,
            lodgingGloss: params.diariasExtHospedagem ? percentGlosa : 0,
            dayDeductions: resolveDayDeductions(),
        });
        corteLdo = capped.cut;
        if (params.diariasExtHospedagem) glosaExterno = capped.gloss;
    }
    if (capOnTripTotal && dailiesQty > 0) {
        const capped = applyTripTotalCap({
            dailiesQty, dailiesRate: valorDiaria, embarkationAdditional: adicionalEmbarque, deductions: totalDeducoes,
            perDiemLimit: dailiesConfig.ldoCap?.enabled ? perDiemLimit : 0,
            lodgingGloss: params.diariasExtHospedagem ? percentGlosa : 0,
            dayDeductions: dailiesConfig.ldoCap?.assistedByDay && params.diariasAssessoramentoMagistrado ? resolveDayDeductions() : undefined,
        });
        corteLdo = capped.cut;
        if (params.diariasExtHospedagem) glosaExterno = capped.gloss;
    }

    // 6. Veiculo proprio e Liquido (minimo zero nas diarias antes do ressarcimento por km)
    const ownVehicle = calculateOwnVehicleIndemnity(params.diariasVeiculoProprioKm ?? 0, dailiesConfig.ownVehicle);
    if (ownVehicle.valor > 0 && dailiesConfig.ownVehicle?.requireAirCostComparison) {
        validateAirCostComparison(params.diariasComparacaoAerea, ownVehicle.valor);
    }
    const diariasLiquido = Math.max(0, diariasBruto - corteLdo - glosaExterno - totalDeducoes);
    const brutoTotal = diariasBruto + ownVehicle.valor;
    const valorTotal = diariasLiquido + ownVehicle.valor;

    return {
        valorUnitario: round2(valorDiaria),
        valor: round2(valorTotal),
        bruto: round2(brutoTotal),
        glosa: round2(glosaExterno),
        corteLdo: round2(corteLdo),
        deducoes: round2(totalDeducoes),
        descAlim: round2(deducaoAlimentacao),
        descTransp: round2(deducaoTransporte),
        descTranspRetorno: round2(deducaoTransporteRetorno),
        diasDescontoAlim: round2(discountDays.foodDays),
        diasDescontoTransp: round2(discountDays.transportDays),
        veiculoProprioKmConsiderado: ownVehicle.kmConsiderado,
        veiculoProprioValor: ownVehicle.valor,
    };
}
