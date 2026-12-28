/** Diárias no exterior: tabela em dólar do órgão, convertida pela cotação informada. */
import type { DailiesAbroadMemory } from '../../../../types';
import { calculateAbroadTotals, resolveAbroadDailyRate, resolveAbroadEmbarkation } from '../../../../utils/dailiesAbroad';
import { resolveDailiesDiscountRules } from '../../../../utils/dailiesRules';
import { transportAttendanceMaxDays } from '../../../config/benefitReference';
import type { IAgencyCalculationParams } from '../types';
import { calculateBenefits } from './benefitsCalculations';
import { getPayrollRules } from './configRules';

export async function calculateAbroadDailies(params: IAgencyCalculationParams): Promise<DailiesAbroadMemory> {
    const config = params.agencyConfig!.dailies!;
    const input = params.diariasExterior!;
    const dias = Math.max(0, Number(input.dias) || 0);
    const funcao = (params.funcao || '').toLowerCase();
    const valorUnitarioUsd = resolveAbroadDailyRate(config, {
        cargo: params.cargo,
        funcao: params.funcao,
        hasCommissionRole: /^(cj|cc)/.test(funcao) || funcao === 'cne',
        foraDaCarreira: params.commissionProfile?.kind === 'external',
        assessoramentoMagistrado: Boolean(params.diariasAssessoramentoMagistrado),
        acompanhamentoIntegral: Boolean(params.diariasAcompanhamentoIntegral),
        autoridadeAssistida: params.diariasAutoridadeAssistida,
        reducoes: params.diariasReducoes,
        equipeTrabalho: Boolean(params.diariasEquipeTrabalho),
        equipeTrabalhoMaiorCargo: params.diariasEquipeTrabalhoMaiorCargo,
    });
    if (dias > 0 && valorUnitarioUsd <= 0) {
        throw new Error('Diárias pendentes: a norma do órgão não traz o valor da diária no exterior para este cargo ou função.');
    }

    const rules = resolveDailiesDiscountRules(config, Number(getPayrollRules(params.agencyConfig).transportWorkdays || 0));
    const mandatory = config.discountRules?.mandatoryBenefitDiscounts === true;
    const transportProrated = Boolean(params.auxTransportePresencial
        && transportAttendanceMaxDays(params.agencyConfig, params.competencia));
    const discountDays = (enabled: boolean, days?: number) => enabled && config.abroad!.benefitDiscounts !== false ? Math.min(dias, Math.max(0, Number(days) || 0)) : 0;
    const foodDays = discountDays(mandatory || params.diariasDescontarAlimentacao, input.diasDescAlimentacao);
    const transportDays = discountDays(mandatory ? !transportProrated : params.diariasDescontarTransporte, input.diasDescTransporte);
    const benefits = await calculateBenefits(params);
    const transportNet = benefits.auxTransporte - benefits.auxTransporteDebito;
    if ((foodDays > 0 && benefits.auxAlimentacao > 0 && !(rules.foodDivisor > 0))
        || (transportDays > 0 && transportNet > 0 && !(rules.transportDivisor > 0))) {
        throw new Error('Diárias pendentes: o divisor do desconto dos auxílios não está cadastrado para este órgão.');
    }

    const gloss = config.abroad!.externalGloss;
    return calculateAbroadTotals({
        dias,
        valorUnitarioUsd,
        embarque: resolveAbroadEmbarkation(config, params.diariasEmbarque, params.diariasTrechosTransporte),
        glossFraction: Math.min(config.abroad!.externalGlossLimit ?? 1,
            (params.diariasExtHospedagem ? gloss.hospedagem : 0)
            + (params.diariasExtAlimentacao ? gloss.alimentacao : 0)
            + (params.diariasExtTransporte ? gloss.transporte : 0)),
        cotacao: input.cotacao,
        descAlim: foodDays > 0 ? benefits.auxAlimentacao / rules.foodDivisor * foodDays : 0,
        descTransp: transportDays > 0 ? transportNet / rules.transportDivisor * transportDays : 0,
    });
}
