import { CalculatorState, CourtConfig } from '../../types';
import { mapStateToAgencyParams } from '../../services/agency/adapters/stateToParams';
import { normalizeAssistedAuthority, resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import {
  resolveDailiesDailyRate,
  resolveDailiesDiscountRules,
  resolveDailiesEmbarkationAdditional,
  resolveDailiesPerDiemLimit,
  summarizeDailiesPeriodMode,
} from '../../utils/dailiesRules';
import { formatUsd, isDailiesAbroad } from '../../utils/dailiesAbroad';
import { PresetGrossLine, roundCurrency } from './dynamicPayrollForm.helpers';

export const buildDailiesGrossLines = (
  state: CalculatorState,
  courtConfig: CourtConfig
): PresetGrossLine[] => {
  const transportWorkdays = Number(courtConfig?.payrollRules?.transportWorkdays || 0);
  const discountRules = resolveDailiesDiscountRules(courtConfig?.dailies, transportWorkdays);
  const manualHolidays = Array.isArray(state.diariasFeriados) ? state.diariasFeriados : null;
  const effectiveHolidays = manualHolidays !== null
    ? manualHolidays
    : (discountRules.holidays || []);
  const periodDiscountRules = {
    ...discountRules,
    excludeWeekendsAndHolidays: true,
    holidays: effectiveHolidays,
  };
  const periodSummary = state.diariasModoDesconto === 'periodo'
    ? summarizeDailiesPeriodMode(state.diariasDataInicio, state.diariasDataFim, periodDiscountRules)
    : null;

  const dailiesCap = resolveOrgCapabilities(courtConfig).dailies;
  const autoridadeAssistida = normalizeAssistedAuthority(state.diariasAutoridadeAssistida, dailiesCap);

  const dailyRate = roundCurrency(resolveDailiesDailyRate({
    dailiesConfig: courtConfig?.dailies,
    cargo: state.cargo,
    funcao: state.funcao,
    hasCommissionRole: Boolean(state.funcao && /^(cj|cc|cne)/i.test(state.funcao)),
    foraDaCarreira: state.commissionProfile?.kind === 'external',
    assessoramentoMagistrado: Boolean(state.diariasAssessoramentoMagistrado),
    acompanhamentoIntegral: Boolean(state.diariasAcompanhamentoIntegral),
    autoridadeAssistida,
    reducoes: state.diariasReducoes,
    equipeTrabalho: Boolean(state.diariasEquipeTrabalho),
    equipeTrabalhoMaiorCargo: state.diariasEquipeTrabalhoMaiorCargo,
  }));

  const dailiesParams = mapStateToAgencyParams(state, courtConfig?.orgSlug || '', courtConfig);
  const exterior = isDailiesAbroad(state.diariasExterior, courtConfig?.dailies) ? state.diariasExteriorMemory : undefined;
  const adicionalEmbarque = exterior ? exterior.embarqueBrl : roundCurrency(resolveDailiesEmbarkationAdditional({
    dailiesConfig: courtConfig?.dailies,
    embarkationType: dailiesParams.diariasEmbarque,
    trechosTransporte: dailiesParams.diariasTrechosTransporte,
    cidades: dailiesParams.diariasCidadesDestino,
    reducoes: dailiesParams.diariasReducoes,
  }));
  const veiculoProprioValor = roundCurrency(state.diariasVeiculoProprioValor || 0);
  const diariasSemEmbarque = roundCurrency(Math.max(0, (state.diariasBruto || 0) - adicionalEmbarque - veiculoProprioValor - (exterior?.diariasBrl ?? 0)));
  const meiaDiariaRetorno = periodSummary?.halfDailyApplied ? roundCurrency(dailyRate * 0.5) : 0;
  const meioDescAuxAlimRetorno = periodSummary?.halfDiscountApplied && state.diariasDescontarAlimentacao && discountRules.foodDivisor > 0
    ? roundCurrency(((state.auxAlimentacaoValor ?? state.auxAlimentacao) / discountRules.foodDivisor) * 0.5)
    : 0;
  const meioDescAuxTranspRetorno = state.diariasDescTranspRetorno || 0;
  const totalDescAuxAlim = roundCurrency(state.diariasDescAlim || 0);
  const totalDescAuxTransp = roundCurrency(state.diariasDescTransp || 0);
  const descAuxAlimDiariaInteira = roundCurrency(Math.max(0, totalDescAuxAlim - meioDescAuxAlimRetorno));
  const descAuxTranspDiariaInteira = roundCurrency(Math.max(0, totalDescAuxTransp - meioDescAuxTranspRetorno));
  const embarkationLabel = courtConfig?.dailies?.embarkationLabel?.trim() || 'Adicional de embarque';

  const lines: PresetGrossLine[] = [
    { label: exterior ? 'Diárias nacionais' : `Diárias sem ${embarkationLabel.toLowerCase()}`, value: diariasSemEmbarque },
    ...(exterior ? [{ label: `Diárias no exterior (${formatUsd(exterior.diariasUsd)})`, value: exterior.diariasBrl }] : []),
    { label: embarkationLabel, value: adicionalEmbarque },
    ...(veiculoProprioValor > 0 ? [{ label: 'Indenização veículo próprio', value: veiculoProprioValor }] : []),
    { label: 'Diárias brutas', value: roundCurrency(state.diariasBruto || 0) },
  ];

  if (meiaDiariaRetorno > 0) {
    lines.push({ label: 'Meia diária no retorno', value: meiaDiariaRetorno });
  }

  const ldoEnabled = Boolean(courtConfig?.dailies?.ldoCap?.enabled);
  const ldoLimit = roundCurrency(resolveDailiesPerDiemLimit(courtConfig?.dailies, dailiesParams.competencia));
  // Com viagem ao exterior, o bruto mistura dias fora do alcance do limite; o corte nacional segue abaixo.
  if (ldoEnabled && ldoLimit > 0 && !exterior) {
    lines.push({ label: 'Limite LDO vigente (por diária)', value: ldoLimit });
    // Quando o limite é conferido depois dos descontos, este subtotal não existe na conta.
    if (!courtConfig?.dailies?.ldoCap?.afterDiscountsTotal) lines.push({
      label: 'Valor enquadrado no limite LDO',
      value: roundCurrency(Math.max(0, (state.diariasBruto || 0) - (state.diariasCorteLdo || 0))),
    });
  }

  lines.push(
    { label: 'Corte teto LDO', value: roundCurrency(state.diariasCorteLdo || 0), isDiscount: true },
    { label: 'Abatimento benef. externo', value: roundCurrency(state.diariasGlosa || 0), isDiscount: true },
    { label: 'Desconto aux. alimentação (diária inteira)', value: descAuxAlimDiariaInteira, isDiscount: true },
    { label: 'Desconto aux. alimentação (meia diária)', value: meioDescAuxAlimRetorno, isDiscount: true },
    { label: 'Desconto aux. transporte (diária inteira)', value: descAuxTranspDiariaInteira, isDiscount: true },
    { label: 'Desconto aux. transporte (meia diária)', value: meioDescAuxTranspRetorno, isDiscount: true },
    { label: 'Desconto IR (Diárias)', value: 0, isDiscount: true },
    { label: 'Desconto PSS (Diárias)', value: 0, isDiscount: true },
    { label: 'Total diárias líquidas', value: roundCurrency(state.diariasValorTotal || 0), cardAmount: 'net' }
  );

  return lines;
};
