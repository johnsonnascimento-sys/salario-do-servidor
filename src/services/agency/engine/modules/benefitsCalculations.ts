/**
 * Calculos de Beneficios - JMU
 * 
 * Responsavel por calcular:
 * - Auxilio Alimentacao
 * - Auxilio Pre-Escolar
 * - Auxilio Transporte (credito e debito)
 */

import { CourtConfig } from '../../../../types';
import { IAgencyCalculationParams } from '../types';
import { getDataForPeriod } from './baseCalculations';
import { getPayrollRules } from './configRules';
import { resolveCommissionPay } from './commissionCalculations';
import { resolveBenefitReference, resolveBenefitValueMode, transportAttendanceMaxDays } from '../../../config/benefitReference';

export interface BenefitsResult {
    auxAlimentacao: number;
    auxAlimentacaoRotulo?: string;
    auxPreEscolar: number;
    cotaPreEscolar: number;
    auxTransporte: number;
    auxTransporteDebito: number;
}

const requireAgencyConfig = (params: IAgencyCalculationParams): CourtConfig => {
    if (!params.agencyConfig) {
        throw new Error('agencyConfig is required for JMU calculations.');
    }
    return params.agencyConfig;
};

function validateBenefitAmount(value: number | undefined, label: string): number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        throw new Error(`${label}: informe um valor igual ou maior que zero.`);
    }
    return value;
}

/**
 * Calcula beneficios (auxilios)
 */
export async function calculateBenefits(params: IAgencyCalculationParams): Promise<BenefitsResult> {
    const config = requireAgencyConfig(params);
    const payrollRules = getPayrollRules(config);

    const reference = resolveBenefitReference(config, params.competencia);
    const foodMode = resolveBenefitValueMode(params.auxAlimentacaoModo, params.auxAlimentacao);
    const receivesFood = !params.commissionProfile || params.commissionProfile.receivesFoodAllowance;
    const foodAllowance = !receivesFood ? 0 : foodMode === 'manual'
        ? validateBenefitAmount(params.auxAlimentacao, 'Auxílio-alimentação') : reference.food;
    if (params.commissionProfile?.receivesFoodAllowance && foodMode === 'auto' && !(foodAllowance > 0)) {
        throw new Error('Auxílio-alimentação pendente: informe o valor devido na folha do Judiciário.');
    }
    if (receivesFood && foodMode === 'auto' && reference.missingWorkdays) {
        throw new Error('Auxílio-alimentação pendente: os dias do mês usados no valor proporcional não estão cadastrados para este órgão.');
    }
    const preschoolMode = resolveBenefitValueMode(params.cotaPreEscolarModo, params.cotaPreEscolar);
    const cotaPreEscolar = preschoolMode === 'manual'
        ? validateBenefitAmount(params.cotaPreEscolar, 'Auxílio pré-escolar') : reference.preschool;
    const preEscolarVal = preschoolMode === 'manual' && params.auxPreEscolarTotalSalvo !== undefined
        ? validateBenefitAmount(params.auxPreEscolarTotalSalvo, 'Auxílio pré-escolar')
        : (params.auxPreEscolarQtd || 0) * cotaPreEscolar;

    // Aux Transporte Logic
    let auxTranspCred = 0;
    let auxTranspDeb = 0;
    const maxAttendanceDays = transportAttendanceMaxDays(config, params.competencia);
    const attendance = maxAttendanceDays ? params.auxTransportePresencial : undefined;
    let transportDays = payrollRules.transportWorkdays;
    let transportExpense = params.auxTransporteGasto;
    if (attendance) {
        if (!Number.isInteger(attendance.dias) || attendance.dias < 0 || attendance.dias > maxAttendanceDays) {
            throw new Error('Auxílio-transporte: informe um número inteiro de dias presenciais dentro da competência.');
        }
        transportDays = attendance.dias;
        transportExpense = Math.round(validateBenefitAmount(attendance.gastoDiario, 'Gasto diário de transporte') * transportDays * 100) / 100;
    }
    if (transportExpense > 0) {
        auxTranspCred = transportExpense;

        // Debit logic depends on base salary
        const { salario, funcoes } = await getDataForPeriod(params.periodo, config);
        const commission = resolveCommissionPay(params, { funcoes });
        const baseVenc = commission.allowCareer ? (salario[params.cargo]?.[params.padrao] || 0) : 0;
        let baseCalculoDesc = baseVenc > 0 ? baseVenc : commission.funcaoValor;
        if (params.commissionProfile?.kind === 'external') {
            const originSalary = params.commissionProfile.originBasicSalary;
            if (typeof originSalary !== 'number' || !Number.isFinite(originSalary) || originSalary <= 0) {
                throw new Error('Auxílio-transporte pendente: informe a base documentada do cargo ou emprego de origem para a cota-parte.');
            }
            baseCalculoDesc = originSalary;
        }

        const desc =
            (baseCalculoDesc / payrollRules.monthDayDivisor * transportDays) *
            payrollRules.transportDiscountRate;
        const cotaParte = Math.round(desc * 100) / 100;

        if (cotaParte >= auxTranspCred) {
            auxTranspCred = 0;
        } else {
            auxTranspDeb = cotaParte;
        }
    }

    return {
        auxAlimentacao: foodAllowance,
        auxAlimentacaoRotulo: foodMode === 'auto' ? reference.foodLabel : params.auxAlimentacaoRotuloSalvo,
        auxPreEscolar: preEscolarVal,
        cotaPreEscolar,
        auxTransporte: auxTranspCred,
        auxTransporteDebito: auxTranspDeb
    };
}
