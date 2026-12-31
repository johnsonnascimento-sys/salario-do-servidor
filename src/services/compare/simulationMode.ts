import type { CalculatorState, CourtConfig } from '../../types';
import type { CalculatorNavigationState } from '../../types/calculatorRestore';
import { getGratificationSelectionPatch } from '../../utils/gratificationSelection';
import { pensionRegimeGroup } from '../../utils/pensionRegimeStatus';
import { toReferenceMonthIndex } from '../../utils/referenceDateUtils';
import { isVrAqPeriod } from '../config/orgCapabilities';
import {
  buildQuickSimulationState, isResolvedQuickMonth, QUICK_ACTIVITY_GRATIFICATIONS, resolveQuickSimulationMonth, resolveQuickSimulationSelection,
} from './quickComparison';

export interface AdvancedSimulationVisit {
  key: string;
  slug: string;
  step: number;
  state: CalculatorState;
  quick?: ReturnType<typeof quickInputsFromAdvanced>;
}

export function quickInputsFromAdvanced(state: CalculatorState, config: CourtConfig) {
  const usesVr = isVrAqPeriod(state.periodo, config);
  const effective = !state.commissionProfile;

  return {
    reference: { year: String(state.anoRef), month: String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0') },
    wanted: effective ? {
      cargo: state.cargo,
      padrao: state.padrao,
      funcao: state.funcao,
      aqTitle: usesVr ? state.aqTituloVR : state.aqTituloPerc,
      aqTraining: usesVr ? state.aqTreinoVR : state.aqTreinoPerc,
      gratEspecificaTipo: QUICK_ACTIVITY_GRATIFICATIONS.find(type => type === state.gratEspecificaTipo) ?? '0' as const,
      incidirPSSGrat: state.incidirPSSGrat,
    } : {},
    dependents: state.dependentes,
    regimePrev: effective ? pensionRegimeGroup(state.regimePrev) : 'antigo' as const,
    regimePrevConfirmacao: effective ? state.regimePrevConfirmacao : undefined,
  };
}

/** Compara com as entradas que a tela rápida consegue representar. As demais ficam no avançado. */
export function buildAdvancedModeNavigation(config: CourtConfig | undefined, input: CalculatorState | undefined,
  visit?: AdvancedSimulationVisit): CalculatorNavigationState | undefined {
  if (!visit) return input && { fromQuick: true, restoreSnapshot: { calculatorState: input } };

  if (visit.state.commissionProfile) {
    if (!(input?.cargo && input.padrao && config)) {
      return { fromQuick: true, resumeAdvanced: { key: visit.key, slug: visit.slug, changes: {} } };
    }
    const {
      mesRef, anoRef, periodo, tabelaPSS, tabelaIR,
      cargo, padrao, funcao,
      aqTituloVR, aqTreinoVR, aqTituloPerc, aqTreinoPerc,
      gratEspecificaTipo, incidirPSSGrat,
      dependentes, regimePrev, regimePrevConfirmacao,
    } = input;
    const changes: Partial<CalculatorState> = {
      commissionProfile: undefined,
      mesRef, anoRef, periodo, tabelaPSS, tabelaIR, simularDerrubadaVeto: false,
      cargo, padrao, funcao,
      aqTituloVR, aqTreinoVR, aqTituloPerc, aqTreinoPerc,
      ...getGratificationSelectionPatch(gratEspecificaTipo, config),
      incidirPSSGrat,
      dependentes, regimePrev, regimePrevConfirmacao,
    };
    return { fromQuick: true, restoreSnapshot: { calculatorState: input }, resumeAdvanced: { key: visit.key, slug: visit.slug, changes } };
  }

  const quick = visit.quick ?? (config ? quickInputsFromAdvanced(visit.state, config) : undefined);
  const month = config && quick && resolveQuickSimulationMonth(config, `${quick.reference.year}-${quick.reference.month}`);
  const original = config && quick && isResolvedQuickMonth(month) ? buildQuickSimulationState(config, {
    ...resolveQuickSimulationSelection(config, quick.wanted, month).selection,
    ...(!quick.wanted.cargo && { cargo: '', padrao: '' }),
  }, { regimePrev: quick.regimePrev, regimePrevConfirmacao: quick.regimePrevConfirmacao, dependentes: quick.dependents }, month) : visit.state;
  const changes: Partial<CalculatorState> = {};
  if (input && config) {
    const changedMonth = input.mesRef !== original.mesRef || input.anoRef !== original.anoRef;
    if (changedMonth) {
      const { mesRef, anoRef, periodo, tabelaPSS, tabelaIR } = input;
      Object.assign(changes, { mesRef, anoRef, periodo, tabelaPSS, tabelaIR, simularDerrubadaVeto: false });
    }
    if (input.cargo !== original.cargo) changes.cargo = input.cargo;
    if (input.padrao !== original.padrao || changes.cargo !== undefined) changes.padrao = input.padrao;
    if (input.funcao !== original.funcao) changes.funcao = input.funcao;
    if (input.dependentes !== original.dependentes) changes.dependentes = input.dependentes;
    if (input.regimePrev !== pensionRegimeGroup(original.regimePrev)) changes.regimePrev = input.regimePrev;
    if (input.regimePrevConfirmacao !== original.regimePrevConfirmacao) changes.regimePrevConfirmacao = input.regimePrevConfirmacao;
    if (input.gratEspecificaTipo !== original.gratEspecificaTipo) {
      Object.assign(changes, getGratificationSelectionPatch(input.gratEspecificaTipo, config));
      changes.incidirPSSGrat = input.incidirPSSGrat;
    } else if (input.incidirPSSGrat !== original.incidirPSSGrat) {
      changes.incidirPSSGrat = input.incidirPSSGrat;
    }
    const aqKeys = isVrAqPeriod(input.periodo, config)
      ? ['aqTituloVR', 'aqTreinoVR'] as const : ['aqTituloPerc', 'aqTreinoPerc'] as const;
    for (const key of aqKeys) {
      if (input[key] !== original[key] || changedMonth) changes[key] = input[key];
    }
  }

  return {
    fromQuick: true,
    ...(input ? { restoreSnapshot: { calculatorState: input } } : {}),
    resumeAdvanced: { key: visit.key, slug: visit.slug, changes },
  };
}
