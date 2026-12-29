import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../types';
import { isDangerPayEnabled, isHardshipPayEnabled } from '../services/agency/engine/modules/occupationalPayCalculations';
import { resolveDailiesEmbarkationAdditional } from './dailiesRules';
import { getGasPesquisaRate } from './gratificationSelection';
import { isDailiesEnabled, normalizeAssistedAuthority, resolveOrgCapabilities } from '../services/config/orgCapabilities';

export interface OrgSwitchSanitizeResult {
  nextState: CalculatorState;
  adjustments: string[];
}

export function sanitizeStateForOrgSwitch(
  state: CalculatorState,
  nextConfig: CourtConfig
): OrgSwitchSanitizeResult {
  if (nextConfig.stateCivilPayroll) {
    // Cargo, previdência e verbas da folha civil estadual não têm equivalente nas outras: começa limpa.
    const { nome, mesRef, anoRef, dependentes, observacoes } = state;
    return {
      nextState: { ...INITIAL_STATE, nome, mesRef, anoRef, dependentes, observacoes },
      adjustments: ['Dados da folha anterior removidos: este órgão tem cargos, previdência e verbas próprios. Competência, dependentes e observações foram mantidos.'],
    };
  }
  const nextCaps = resolveOrgCapabilities(nextConfig);
  const adjustments: string[] = [];
  let nextState: CalculatorState = { ...state };
  if (state.stateCivil) {
    nextState = { ...nextState, stateCivil: undefined, stateCivilMemory: undefined };
    adjustments.push('Cargo, previdência e IAMSPE da folha estadual removidos (não existem neste órgão).');
  }

  const hasDailiesData =
    state.diariasQtd > 0 ||
    state.diariasMeiaQtd > 0 ||
    Boolean(state.diariasDataInicio) ||
    Boolean(state.diariasDataFim) ||
    state.diariasModoDesconto === 'periodo' ||
    state.diariasEmbarque !== 'nenhum' ||
    (state.diariasTrechosTransporte?.length ?? 0) > 0 ||
    (state.diariasVeiculoProprioKm ?? 0) > 0 ||
    Boolean(state.diariasExterior?.ativo);

  if (!isDailiesEnabled(nextConfig)) {
    if (hasDailiesData) {
      adjustments.push('Diárias de viagem removidas (dependem de regulamento local do tribunal).');
    }
    nextState = {
      ...nextState,
      diariasQtd: 0,
      diariasMeiaQtd: 0,
      diariasEmbarque: 'nenhum',
      diariasEmbarqueSentido: undefined,
      diariasTrechosTransporte: [],
      diariasCidadesDestino: undefined,
      diariasModoDesconto: 'manual',
      diariasDataInicio: '',
      diariasDataFim: '',
      diariasFeriados: [],
      diariasDiasDescontoAlimentacao: 0,
      diariasDiasDescontoTransporte: 0,
      diariasDiasDescontoAlimentacaoCalc: 0,
      diariasDiasDescontoTransporteCalc: 0,
      diariasValorTotal: 0,
      diariasBruto: 0,
      diariasGlosa: 0,
      diariasCorteLdo: 0,
      diariasDescAlim: 0,
      diariasDescTransp: 0,
      diariasDescTranspRetorno: 0,
      diariasReducoes: [],
      diariasVeiculoProprioKm: 0,
      diariasComparacaoAerea: undefined,
      diariasVeiculoProprioKmConsiderado: 0,
      diariasVeiculoProprioValor: 0,
      diariasExterior: undefined,
      diariasExteriorMemory: undefined,
    };
  } else {
    if (!nextConfig.dailies?.ldoCap?.allocateEmbarkationByDay) nextState.diariasEmbarqueSentido = undefined;
    if (!nextConfig.dailies?.embarkationPerCity) nextState.diariasCidadesDestino = undefined;
    if (state.diariasEmbarque === 'metade' && nextCaps.dailies.embarkationMode === 'selector'
      && resolveDailiesEmbarkationAdditional({ dailiesConfig: nextConfig.dailies, embarkationType: 'metade' }) <= 0) {
      nextState.diariasEmbarque = 'nenhum';
      adjustments.push('Adicional de um só trecho removido das diárias (este órgão só tem o valor de ida e volta).');
    }
    if (!nextConfig.dailies?.ownVehicle?.requireAirCostComparison) nextState.diariasComparacaoAerea = undefined;
    const normalizedAuthority = normalizeAssistedAuthority(state.diariasAutoridadeAssistida, nextCaps.dailies);
    if (normalizedAuthority !== state.diariasAutoridadeAssistida) {
      nextState.diariasAutoridadeAssistida = normalizedAuthority;
      if (state.diariasAssessoramentoMagistrado || state.diariasAcompanhamentoIntegral) {
        adjustments.push('Autoridade assistida nas diárias ajustada ao regulamento do novo tribunal.');
      }
    }
    if (nextCaps.dailies.embarkationMode === 'selector' && (state.diariasTrechosTransporte?.length ?? 0) > 0) {
      nextState.diariasTrechosTransporte = [];
      adjustments.push('Trechos de embarque ajustados para o seletor de adicional do novo tribunal.');
    }
    const reductions = state.diariasReducoes ?? [];
    const nextReductions = reductions.filter(id => nextConfig.dailies?.rateReductions?.some(item => item.id === id));
    if (nextReductions.length !== reductions.length) {
      nextState.diariasReducoes = nextReductions;
      adjustments.push('Reduções da diária removidas (não previstas para este órgão).');
    }
    if (nextCaps.dailies.teamRate === false && state.diariasEquipeTrabalho) {
      nextState.diariasEquipeTrabalho = false;
      adjustments.push('Equipe de trabalho desmarcada nas diárias (todo servidor recebe o mesmo valor neste órgão).');
    }
    if (nextConfig.dailies?.derivedFromMinister?.fullTimeAccompanimentPercentage === 0) nextState.diariasAcompanhamentoIntegral = false;
    if (state.diariasExterior?.ativo && !nextConfig.dailies?.abroad) {
      nextState.diariasExterior = undefined;
      nextState.diariasExteriorMemory = undefined;
      adjustments.push('Viagem ao exterior removida das diárias (sem tabela cadastrada para este órgão).');
    }
    if (!nextConfig.dailies?.ownVehicle?.enabled && (state.diariasVeiculoProprioKm ?? 0) > 0) {
      nextState.diariasVeiculoProprioKm = 0;
      nextState.diariasVeiculoProprioKmConsiderado = 0;
      nextState.diariasVeiculoProprioValor = 0;
      adjustments.push('Indenização de veículo próprio removida (não habilitada para este órgão).');
    }
  }

  const occupationalEntries = state.occupationalPayEntries ?? [];
  const allowDanger = !state.commissionProfile && isDangerPayEnabled(nextConfig);
  const allowHardship = isHardshipPayEnabled(nextConfig);
  const filteredOccupational = occupationalEntries.filter((entry) => {
    if (entry.modality === 'hardship' && !allowHardship) return false;
    if (entry.modality === 'danger' && !allowDanger) return false;
    return true;
  });
  if (filteredOccupational.length !== occupationalEntries.length) {
    if (occupationalEntries.some((entry) => entry.modality === 'hardship') && !allowHardship) {
      adjustments.push('Adicional de atividade penosa removido (não habilitado neste perfil).');
    }
    if (occupationalEntries.some((entry) => entry.modality === 'danger') && !allowDanger) {
      adjustments.push('Adicional de periculosidade removido (não habilitado neste perfil).');
    }
    nextState.occupationalPayEntries = filteredOccupational;
    nextState.occupationalPay = undefined;
  }

  if (!nextConfig.nightShift?.enabled && (state.nightShiftEntries?.length ?? 0) > 0) {
    nextState.nightShiftEntries = [];
    adjustments.push('Lançamentos de adicional noturno removidos (dependem de norma local).');
  }

  if (!nextConfig.gecc?.enabled && (state.geccEntries?.length ?? 0) > 0) {
    nextState.geccEntries = [];
    adjustments.push('Lançamentos de GECC removidos (dependem de regulamento local).');
  }

  if (!nextConfig.transportIndemnity?.enabled) {
    if (state.transporteIndenizacaoAtivo || state.transporteIndenizacaoDias > 0) {
      adjustments.push('Indenização de transporte removida (não habilitada neste perfil).');
    }
    nextState.transporteIndenizacaoAtivo = false;
    nextState.transporteIndenizacaoDias = 0;
  } else {
    // Nos dois modos o número de dias tem sentido oposto: trabalhados ou não trabalhados.
    const mode = nextConfig.transportIndemnity.dayCount ?? 'service';
    if (state.transporteIndenizacaoAtivo && (state.transporteIndenizacaoMemory?.dayCount ?? 'service') !== mode) {
      nextState.transporteIndenizacaoDias = 0;
      nextState.transporteIndenizacaoSelecao = undefined;
      adjustments.push('Dias da indenização de transporte zerados (este órgão conta os dias de outra forma).');
    }
  }
  if (nextConfig.transportIndemnity?.enabled && !nextCaps.transportIndemnity.allowCommissionedAdHoc && state.commissionProfile?.transportIndemnityAdHoc) {
    nextState.commissionProfile = { ...state.commissionProfile, transportIndemnityAdHoc: false };
    adjustments.push('Designação ad hoc na indenização de transporte desmarcada para este tribunal.');
  }

  if (!nextConfig.birthAllowance?.enabled && state.auxilioNatalidadeAtivo) {
    nextState.auxilioNatalidadeAtivo = false;
    adjustments.push('Auxílio-natalidade desmarcado (não habilitado neste perfil).');
  }

  if (!nextConfig.healthPlan?.enabled && state.planoSaudeAtivo) {
    nextState.planoSaudeAtivo = false;
    nextState.planoSaudeValor = 0;
    nextState.healthPlanMemory = undefined;
    adjustments.push('Plano de saúde desmarcado (não habilitado neste perfil).');
  } else if (
    nextConfig.healthPlan?.enabled &&
    state.planoSaudeAtivo &&
    state.healthPlanMemory?.planName &&
    nextConfig.healthPlan.planName &&
    state.healthPlanMemory.planName !== nextConfig.healthPlan.planName
  ) {
    nextState.planoSaudeInput = undefined;
    nextState.planoSaudeValor = 0;
    nextState.healthPlanMemory = undefined;
    adjustments.push(`Dados do plano de saúde redefinidos para ${nextConfig.healthPlan.planName}.`);
  }

  if (!nextConfig.housingAllowance?.enabled && state.auxilioMoradiaAtivo) {
    nextState.auxilioMoradiaAtivo = false;
    nextState.auxilioMoradia = 0;
    nextState.housingAllowanceMemory = undefined;
    adjustments.push('Auxílio-moradia desmarcado (não habilitado neste perfil).');
  }

  if (!nextConfig.creditIncidenceRules?.thirteenth && Object.keys(state.decimoIncidencias ?? {}).length > 0) {
    nextState.decimoIncidencias = {};
    adjustments.push('Alterações de IR e previdência no 13º removidas (não disponíveis neste perfil).');
  }

  if (!nextConfig.creditIncidenceRules?.vacation && Object.keys(state.feriasIncidencias ?? {}).length > 0) {
    nextState.feriasIncidencias = {};
    adjustments.push('Alterações de IR nas férias removidas (não disponíveis neste perfil).');
  }

  const { gratEspecificaTipo } = state;
  if (['pericia', 'projeto', 'gas_pesquisa'].includes(gratEspecificaTipo) &&
    (gratEspecificaTipo === 'gas_pesquisa' ? !getGasPesquisaRate(nextConfig) : !nextCaps.specificGratification.options.some(option => option === gratEspecificaTipo))) {
    Object.assign(nextState, { gratEspecificaTipo: '0', gratEspecificaValor: 0, decimoIncideGrat: true, feriasIncideGrat: true });
    adjustments.push('Gratificação específica removida (não existe neste órgão).');
  }

  const allowGaacta = nextCaps.specialCompensation.gaactaAvailable || Boolean(nextConfig.gaactaRules?.enabled);
  if (!allowGaacta && state.gaactaAtivo) {
    nextState.gaactaAtivo = false;
    nextState.gaactaValor = 0;
    adjustments.push('GAACTA desativada (regra específica de tribunal).');
  }

  if (state.gaactaLotacao && !nextConfig.gaactaRules?.choices?.some(choice => choice.id === state.gaactaLotacao)) {
    nextState.gaactaLotacao = undefined;
  }

  if (!nextConfig.gaactaRules?.percentageEditable) nextState.gaactaPercentualInformado = undefined;

  if (!nextCaps.specialCompensation.historicalLicenseAvailable && state.licencaDias > 0) {
    nextState.licencaDias = 0;
    nextState.licencaValor = 0;
    adjustments.push('Licença compensatória histórica removida (regra específica de tribunal).');
  }

  const allowBage =
    nextCaps.specialCompensation.localCompensatoryLeaveId === 'lotacao_bage' ||
    Boolean(nextConfig.compensatoryLeaveRules?.versions.some((rule) => rule.id === 'lotacao_bage'));
  if (!allowBage && state.licencaBage && (state.licencaBage.dias > 0 || state.licencaBageValor)) {
    nextState.licencaBage = undefined;
    nextState.licencaBageValor = 0;
    adjustments.push('Licença compensatória de Bagé removida (exclusiva da JMU).');
  }

  if (!nextCaps.abateTeto.allowSubstitutionEstimate && state.abateTetoSubstitutionEstimate) {
    nextState.abateTetoSubstitutionEstimate = false;
    adjustments.push('Estimativa de abate-teto por substituição desmarcada para este tribunal.');
  }

  return { nextState, adjustments };
}
