import { CalculatorState, CourtConfig } from '../../types';
import { mapStateToAgencyParams } from '../../services/agency/adapters/stateToParams';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import {
  calculateOwnVehicleIndemnity,
  enumerateDaysInRange,
  resolveAssistedAuthorityDailyRate,
  resolveDailiesDailyRate,
  resolveDailiesDiscountRules,
  resolveDailiesEmbarkationAdditional,
  summarizeDailiesPeriodMode,
} from '../../utils/dailiesRules';
import { formatUsd, getAbroadDailiesConfig, isDailiesAbroad, resolveAbroadDailyRate } from '../../utils/dailiesAbroad';
import { formatCurrency } from '../../utils/calculations';

export const transportLegs = [
  { id: 'afastamento_origem', label: 'Ida: residência ou trabalho → embarque' },
  { id: 'afastamento_destino', label: 'Ida: desembarque → trabalho ou hospedagem' },
  { id: 'retorno_origem', label: 'Volta: trabalho ou hospedagem → embarque' },
  { id: 'retorno_destino', label: 'Volta: desembarque → residência ou trabalho' },
] as const;

export const formatTravelDate = (date: string) => date.split('-').reverse().join('/');
export const formatTravelDates = (dates: string[]) => (dates.length ? dates.map(formatTravelDate).join(', ') : 'nenhum');

/** Presentation data uses the same normalized inputs and resolvers as the engine. */
export const getDailiesPresentation = (state: CalculatorState, config?: CourtConfig | null) => {
  const params = mapStateToAgencyParams(state, config?.orgSlug || '', config ?? undefined);
  const dailiesCap = resolveOrgCapabilities(config).dailies;
  const isMagistrate = /juiz|desembargador|magistrado/i.test(state.cargo || '');
  const rules = resolveDailiesDiscountRules(config?.dailies, config?.payrollRules?.transportWorkdays || 0);
  const abroad = isDailiesAbroad(state.diariasExterior, config?.dailies);
  /** Tabela usada nas condições da viagem: em dólar quando é ao exterior. */
  const rateConfig = abroad ? getAbroadDailiesConfig(config!.dailies!) : config?.dailies;
  const embarkationCurrency = abroad ? config!.dailies!.abroad!.embarkationCurrency : 'BRL';
  const embarkationConfig = embarkationCurrency === 'BRL' ? config?.dailies : rateConfig;
  const period = !abroad && state.diariasModoDesconto === 'periodo'
    ? summarizeDailiesPeriodMode(state.diariasDataInicio, state.diariasDataFim, {
        ...rules,
        excludeWeekendsAndHolidays: true,
        holidays: state.diariasFeriados || [],
      })
    : null;
  const rateInput = {
    cargo: state.cargo,
    funcao: state.funcao,
    hasCommissionRole: Boolean(state.funcao && /^(cj|cc|cne)/i.test(state.funcao)),
    foraDaCarreira: state.commissionProfile?.kind === 'external',
    assessoramentoMagistrado: state.diariasAssessoramentoMagistrado,
    acompanhamentoIntegral: state.diariasAcompanhamentoIntegral,
    autoridadeAssistida: params.diariasAutoridadeAssistida,
    reducoes: state.diariasReducoes,
    equipeTrabalho: state.diariasEquipeTrabalho,
    equipeTrabalhoMaiorCargo: state.diariasEquipeTrabalhoMaiorCargo,
  };
  const dailyRate = resolveDailiesDailyRate({ ...rateInput, dailiesConfig: config?.dailies });
  const abroadRate = abroad ? resolveAbroadDailyRate(config!.dailies!, rateInput) : 0;
  const additional = resolveDailiesEmbarkationAdditional({
    dailiesConfig: embarkationConfig,
    embarkationType: params.diariasEmbarque,
    trechosTransporte: params.diariasTrechosTransporte,
  });
  const full = resolveDailiesEmbarkationAdditional({ dailiesConfig: embarkationConfig, embarkationType: 'completo' });
  const half = resolveDailiesEmbarkationAdditional({ dailiesConfig: embarkationConfig, embarkationType: 'metade' });
  const assisted = !isMagistrate && state.diariasAssessoramentoMagistrado
    ? resolveAssistedAuthorityDailyRate(
        rateConfig,
        params.diariasAutoridadeAssistida!,
        Boolean(state.diariasAcompanhamentoIntegral)
      )
    : null;

  const ownVehicle = calculateOwnVehicleIndemnity(state.diariasVeiculoProprioKm ?? 0, config?.dailies?.ownVehicle);

  return {
    params,
    normProfile: dailiesCap.normProfile,
    embarkationMode: dailiesCap.embarkationMode,
    authorityOptions: dailiesCap.assistedAuthorities,
    isMagistrate,
    rules,
    period,
    abroad,
    abroadRate,
    rateConfig,
    rateMoney: abroad ? formatUsd : formatCurrency,
    embarkationCurrency,
    embarkationMoney: embarkationCurrency === 'USD' ? formatUsd : formatCurrency,
    dailyRate,
    additional,
    full,
    half,
    assisted,
    ownVehicle,
    ownVehicleConfig: config?.dailies?.ownVehicle,
    label: config?.dailies?.embarkationLabel?.trim() || 'Adicional de embarque',
    weekdays: period ? enumerateDaysInRange(state.diariasDataInicio, state.diariasDataFim).filter((day) => !day.isWeekend) : [],
  };
};
