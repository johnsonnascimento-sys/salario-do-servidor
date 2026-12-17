import type { CalculatorState } from '../../../../types';
import type { HealthPlanNetBaseComponents, HealthPlanNetBaseComposition } from '../../../../types/healthPlan';
import type { IAgencyCalculationParams } from '../types';

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const HEALTH_PLAN_NET_BASE_DEFAULTS = {
  incideVencimento: true,
  incideGAJ: true,
  incideFuncao: true,
  incideOrigem: true,
  incideAQTitulo: true,
  incideAQTreino: true,
  incideGrat: true,
  incideVPNI: true,
  incideATS: true,
  incideAbono: false,
  incideHoraExtra: false,
  incideSubstituicao: false,
  incideNoturno: false,
  incideOcupacional: false,
  incideGecc: false,
  incide13: false,
  incideFerias: false,
  deduzirIRRF: true,
  deduzirPrevidencia: true,
  deduzirFunpresp: false,
  deduzirPensao: true,
  deduzirAbateTeto: true,
} as const satisfies Record<
  Exclude<
    keyof HealthPlanNetBaseComposition,
    'rubricasCreditoInclusas' | 'outrasParcelas' | 'rubricasDescontoInclusas' | 'outrosAbatimentos'
  >,
  boolean
>;

type NetBaseBooleanKey = keyof typeof HEALTH_PLAN_NET_BASE_DEFAULTS;

const CREDIT_COMPONENT_MAP: Array<[NetBaseBooleanKey, keyof HealthPlanNetBaseComponents]> = [
  ['incideVencimento', 'vencimento'],
  ['incideGAJ', 'gaj'],
  ['incideFuncao', 'funcao'],
  ['incideOrigem', 'origem'],
  ['incideAQTitulo', 'aqTitulo'],
  ['incideAQTreino', 'aqTreino'],
  ['incideGrat', 'gratEspecifica'],
  ['incideVPNI', 'vpni'],
  ['incideATS', 'ats'],
  ['incideAbono', 'abono'],
  ['incideHoraExtra', 'horaExtra'],
  ['incideSubstituicao', 'substituicao'],
  ['incideNoturno', 'adicionalNoturno'],
  ['incideOcupacional', 'adicionalOcupacional'],
  ['incideGecc', 'gecc'],
  ['incide13', 'decimoTerceiro'],
  ['incideFerias', 'ferias'],
];

const DEDUCTION_COMPONENT_MAP: Array<[NetBaseBooleanKey, keyof HealthPlanNetBaseComponents]> = [
  ['deduzirIRRF', 'irrf'],
  ['deduzirPrevidencia', 'previdencia'],
  ['deduzirFunpresp', 'funpresp'],
  ['deduzirPensao', 'pensao'],
  ['deduzirAbateTeto', 'abateTeto'],
];

export const isHealthPlanNetBaseFlagEnabled = (
  composition: HealthPlanNetBaseComposition | undefined,
  key: NetBaseBooleanKey,
): boolean => composition?.[key] ?? HEALTH_PLAN_NET_BASE_DEFAULTS[key];

export function computeHealthPlanNetBase(
  components: HealthPlanNetBaseComponents,
  composition: HealthPlanNetBaseComposition | undefined,
  rubricasExtras: IAgencyCalculationParams['rubricasExtras'],
): { gross: number; deductions: number; net: number } {
  let gross = 0;
  for (const [flagKey, componentKey] of CREDIT_COMPONENT_MAP) {
    if (isHealthPlanNetBaseFlagEnabled(composition, flagKey)) {
      gross += Math.max(0, components[componentKey] || 0);
    }
  }
  if (composition?.rubricasCreditoInclusas && Array.isArray(rubricasExtras)) {
    for (const row of rubricasExtras) {
      if (row.tipo === 'C' && composition.rubricasCreditoInclusas[row.id] === true) {
        gross += Math.max(0, row.valor || 0);
      }
    }
  }
  if (typeof composition?.outrasParcelas === 'number' && Number.isFinite(composition.outrasParcelas) && composition.outrasParcelas > 0) {
    gross += composition.outrasParcelas;
  }

  let deductions = 0;
  for (const [flagKey, componentKey] of DEDUCTION_COMPONENT_MAP) {
    if (isHealthPlanNetBaseFlagEnabled(composition, flagKey)) {
      deductions += Math.max(0, components[componentKey] || 0);
    }
  }
  if (composition?.rubricasDescontoInclusas && Array.isArray(rubricasExtras)) {
    for (const row of rubricasExtras) {
      if (row.tipo === 'D' && composition.rubricasDescontoInclusas[row.id] === true) {
        deductions += Math.max(0, row.valor || 0);
      }
    }
  }
  if (typeof composition?.outrosAbatimentos === 'number' && Number.isFinite(composition.outrosAbatimentos) && composition.outrosAbatimentos > 0) {
    deductions += composition.outrosAbatimentos;
  }

  const roundedGross = round(gross);
  const roundedDeductions = round(deductions);
  return {
    gross: roundedGross,
    deductions: roundedDeductions,
    net: Math.max(0, round(roundedGross - roundedDeductions)),
  };
}

export function isHealthPlanNetBaseCustomized(
  composition: HealthPlanNetBaseComposition | undefined,
): boolean {
  if (!composition) return false;
  for (const key of Object.keys(HEALTH_PLAN_NET_BASE_DEFAULTS) as NetBaseBooleanKey[]) {
    if (composition[key] !== undefined && composition[key] !== HEALTH_PLAN_NET_BASE_DEFAULTS[key]) {
      return true;
    }
  }
  if (Object.values(composition.rubricasCreditoInclusas ?? {}).some(Boolean)) return true;
  if (Object.values(composition.rubricasDescontoInclusas ?? {}).some(Boolean)) return true;
  if ((composition.outrasParcelas ?? 0) > 0 || (composition.outrosAbatimentos ?? 0) > 0) return true;
  return false;
}

export function buildHealthPlanNetBaseComponentsFromState(state: CalculatorState): HealthPlanNetBaseComponents {
  const thirteenth = Math.max(
    0,
    Number(state.gratNatalinaTotal) ||
      (Number(state.adiant13Venc || 0) +
        Number(state.adiant13FC || 0) +
        Number(state.segunda13Venc || 0) +
        Number(state.segunda13FC || 0)),
  );
  const occupational = (state.occupationalPayMemories ?? []).reduce(
    (sum, item) => sum + (item.status === 'ready' ? item.amount : 0),
    0,
  );
  return {
    vencimento: Math.max(0, Number(state.vencimento) || 0),
    gaj: Math.max(0, Number(state.gaj) || 0),
    funcao: Math.max(0, Number(state.funcaoValor) || 0),
    origem: Math.max(0, Number(state.originRemuneration) || 0),
    aqTitulo: Math.max(0, Number(state.aqTituloValor) || 0),
    aqTreino: Math.max(0, Number(state.aqTreinoValor) || 0),
    gratEspecifica: Math.max(0, Number(state.gratEspecificaValor) || 0),
    vpni: Math.max(0, Number(state.vpni_lei) || 0) + Math.max(0, Number(state.vpni_decisao) || 0),
    ats: Math.max(0, Number(state.ats) || 0),
    abono: state.recebeAbono ? Math.max(0, Number(state.abonoPermanencia) || Number(state.pssMensal) || 0) : 0,
    horaExtra: Math.max(0, Number(state.heTotal) || 0),
    substituicao: Math.max(0, Number(state.substTotal) || 0),
    adicionalNoturno: Math.max(0, Number(state.adicionalNoturnoTotal) || 0),
    adicionalOcupacional: round(occupational),
    gecc: Math.max(0, Number(state.geccMemory?.mensalAmount ?? state.geccValor) || 0),
    decimoTerceiro: round(thirteenth),
    ferias: Math.max(0, Number(state.ferias1_3) || 0),
    irrf: Math.max(0, Number(state.irMensal) || 0),
    previdencia: Math.max(0, Number(state.pssMensal) || 0) + Math.max(0, Number(state.inssMensal) || 0),
    funpresp: Math.max(0, Number(state.valFunpresp) || 0),
    pensao: state.pensaoAlimenticiaAtiva ? Math.max(0, Number(state.pensao) || 0) : 0,
    abateTeto: Math.max(0, Number(state.abateTetoMemory?.amount) || 0),
  };
}
