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
  resolveDailiesPerDiemLimit,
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
    cidades: params.diariasCidadesDestino,
    reducoes: params.diariasReducoes,
  });
  const full = resolveDailiesEmbarkationAdditional({ dailiesConfig: embarkationConfig, embarkationType: 'completo', reducoes: params.diariasReducoes });
  const half = resolveDailiesEmbarkationAdditional({ dailiesConfig: embarkationConfig, embarkationType: 'metade', reducoes: params.diariasReducoes });
  const assisted = !isMagistrate && state.diariasAssessoramentoMagistrado
    ? resolveAssistedAuthorityDailyRate(
        rateConfig,
        params.diariasAutoridadeAssistida!,
        Boolean(state.diariasAcompanhamentoIntegral),
        params.diariasReducoes
      )
    : null;

  // Quando o adicional só completa o limite da LDO, a tela mostra o valor que entra na conta.
  const ldoCap = config?.dailies?.ldoCap;
  const capped = !abroad && ldoCap?.enabled && ldoCap.additionalUpToLimit && ldoCap.perDiemLimit > 0;
  const paidAdditional = (value: number) => capped ? Math.min(value, Math.max(0, ldoCap.perDiemLimit - dailyRate)) : value;

  const ownVehicle = calculateOwnVehicleIndemnity(state.diariasVeiculoProprioKm ?? 0, config?.dailies?.ownVehicle);

  return {
    params,
    normProfile: dailiesCap.normProfile,
    embarkationMode: dailiesCap.embarkationMode,
    authorityOptions: dailiesCap.assistedAuthorities,
    teamRate: dailiesCap.teamRate !== false,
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
    paidAdditional,
    full,
    half,
    assisted,
    ownVehicle,
    ownVehicleConfig: config?.dailies?.ownVehicle,
    /** Valor que muda com a competência da folha só onde há limite anterior cadastrado. */
    perDiemLimit: resolveDailiesPerDiemLimit(config?.dailies, params.competencia),
    /** Pergunta quantas cidades: só com adicional por cidade, em viagem nacional. */
    askCities: Boolean(config?.dailies?.embarkationPerCity) && !abroad,
    label: config?.dailies?.embarkationLabel?.trim() || 'Adicional de embarque',
    weekdays: period ? enumerateDaysInRange(state.diariasDataInicio, state.diariasDataFim).filter((day) => !day.isWeekend) : [],
  };
};
