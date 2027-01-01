import type { CalculatorState } from '../../../../types';
import type {
  ConsignableLoanEntry,
  ConsignableMarginComponents,
  ConsignableMarginComposition,
  ConsignableMarginConfig,
  ConsignableMarginMemory,
  ConsignableMarginSummary,
  FacultativeDiscountMode,
} from '../../../../types/consignableMargin';
import type { IAgencyCalculationParams } from '../types';
import { toCurrencyCents } from '../../../../utils/calculations';

const roundCents = (cents: number) => Math.round(cents) / 100;
const positiveCents = (value: number | undefined) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? toCurrencyCents(value) : 0;

export const CONSIGNABLE_MARGIN_CREDIT_DEFAULTS = {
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
  incideGaacta: false,
  incideLicenca: false,
  incide13: false,
  incideFerias: false,
  incideAuxAlimentacao: false,
  incideAuxPreEscolar: false,
  incideAuxTransporte: false,
  incideAuxNatalidade: false,
  incideAuxMoradia: false,
  incideIndenizacaoTransporte: false,
  incideDiarias: false,
} as const;

export const CONSIGNABLE_MARGIN_MANDATORY_DEFAULTS = {
  obrigatorioIRRF: true,
  obrigatorioPrevidencia: true,
  obrigatorioPensao: true,
  obrigatorioAbateTeto: true,
} as const;

export type ConsignableCreditFlagKey = keyof typeof CONSIGNABLE_MARGIN_CREDIT_DEFAULTS;
export type ConsignableMandatoryFlagKey = keyof typeof CONSIGNABLE_MARGIN_MANDATORY_DEFAULTS;
export type ConsignableFacultativeKey = 'facultativoPlanoSaude' | 'facultativoFunpresp';

const CREDIT_COMPONENT_MAP: Array<[ConsignableCreditFlagKey, keyof ConsignableMarginComponents]> = [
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
  ['incideGaacta', 'gaacta'],
  ['incideLicenca', 'licenca'],
  ['incide13', 'decimoTerceiro'],
  ['incideFerias', 'ferias'],
  ['incideAuxAlimentacao', 'auxAlimentacao'],
  ['incideAuxPreEscolar', 'auxPreEscolar'],
  ['incideAuxTransporte', 'auxTransporte'],
  ['incideAuxNatalidade', 'auxNatalidade'],
  ['incideAuxMoradia', 'auxMoradia'],
  ['incideIndenizacaoTransporte', 'indenizacaoTransporte'],
  ['incideDiarias', 'diarias'],
];

const MANDATORY_COMPONENT_MAP: Array<[ConsignableMandatoryFlagKey, keyof ConsignableMarginComponents]> = [
  ['obrigatorioIRRF', 'irrf'],
  ['obrigatorioPrevidencia', 'previdencia'],
  ['obrigatorioPensao', 'pensao'],
  ['obrigatorioAbateTeto', 'abateTeto'],
];

export const isConsignableCreditEnabled = (
  composition: ConsignableMarginComposition | undefined,
  key: ConsignableCreditFlagKey,
): boolean => composition?.[key] ?? CONSIGNABLE_MARGIN_CREDIT_DEFAULTS[key];

export const isConsignableMandatoryEnabled = (
  composition: ConsignableMarginComposition | undefined,
  key: ConsignableMandatoryFlagKey,
): boolean => composition?.[key] ?? CONSIGNABLE_MARGIN_MANDATORY_DEFAULTS[key];

export const getDefaultFacultativeMode = (
  key: ConsignableFacultativeKey,
  config?: ConsignableMarginConfig,
): FacultativeDiscountMode => {
  if (key === 'facultativoPlanoSaude') {
    return config?.default_health_plan_mode ?? 'global_only';
  }
  return 'global_only';
};

export const getConsignableFacultativeMode = (
  composition: ConsignableMarginComposition | undefined,
  key: ConsignableFacultativeKey,
  config?: ConsignableMarginConfig,
): FacultativeDiscountMode => composition?.[key] ?? getDefaultFacultativeMode(key, config);

export function isConsignableMarginCustomized(
  composition: ConsignableMarginComposition | undefined,
  config?: ConsignableMarginConfig,
): boolean {
  if (!composition) return false;
  for (const key of Object.keys(CONSIGNABLE_MARGIN_CREDIT_DEFAULTS) as ConsignableCreditFlagKey[]) {
    if (composition[key] !== undefined && composition[key] !== CONSIGNABLE_MARGIN_CREDIT_DEFAULTS[key]) {
      return true;
    }
  }
  for (const key of Object.keys(CONSIGNABLE_MARGIN_MANDATORY_DEFAULTS) as ConsignableMandatoryFlagKey[]) {
    if (composition[key] !== undefined && composition[key] !== CONSIGNABLE_MARGIN_MANDATORY_DEFAULTS[key]) {
      return true;
    }
  }
  for (const key of ['facultativoPlanoSaude', 'facultativoFunpresp'] as const) {
    if (composition[key] !== undefined && composition[key] !== getDefaultFacultativeMode(key, config)) {
      return true;
    }
  }
  if (Object.values(composition.rubricasCreditoInclusas ?? {}).some(Boolean)) return true;
  if (Object.values(composition.rubricasDebitoObrigatorias ?? {}).some(Boolean)) return true;
  if (Object.values(composition.rubricasDebitoFacultativas ?? {}).some(mode => mode && mode !== 'none')) return true;
  if ((composition.outrasParcelasCredito ?? 0) > 0) return true;
  if ((composition.outrosDescontosObrigatorios ?? 0) > 0) return true;
  if ((composition.outrosDescontosFacultativos ?? 0) > 0) return true;
  return false;
}

export function computeConsignableMarginSummary(
  components: ConsignableMarginComponents,
  composition: ConsignableMarginComposition | undefined,
  rubricasExtras: IAgencyCalculationParams['rubricasExtras'],
  loans: ConsignableLoanEntry[] | undefined,
  config: ConsignableMarginConfig,
  customFacultativePercent?: number,
): ConsignableMarginSummary {
  const defaultFacultativeRate = config.facultative_rate;
  const globalCapRate = config.global_cap_rate;
  const validCustom =
    typeof customFacultativePercent === 'number' &&
    Number.isFinite(customFacultativePercent) &&
    customFacultativePercent > 0 &&
    customFacultativePercent <= 100;
  const facultativeRate = validCustom ? customFacultativePercent / 100 : defaultFacultativeRate;

  // Bloco 1: Base de créditos
  let baseCents = 0;
  for (const [flagKey, componentKey] of CREDIT_COMPONENT_MAP) {
    if (isConsignableCreditEnabled(composition, flagKey)) {
      baseCents += positiveCents(components[componentKey]);
    }
  }
  if (composition?.rubricasCreditoInclusas && Array.isArray(rubricasExtras)) {
    for (const row of rubricasExtras) {
      if (row.tipo === 'C' && composition.rubricasCreditoInclusas[row.id] === true) {
        baseCents += positiveCents(row.valor);
      }
    }
  }
  baseCents += positiveCents(composition?.outrasParcelasCredito);

  // Bloco 2: Descontos obrigatórios (entram apenas na trava global de 70%)
  let mandatoryCents = 0;
  for (const [flagKey, componentKey] of MANDATORY_COMPONENT_MAP) {
    if (isConsignableMandatoryEnabled(composition, flagKey)) {
      mandatoryCents += positiveCents(components[componentKey]);
    }
  }
  const mandatoryManualIds = new Set<string>();
  if (composition?.rubricasDebitoObrigatorias && Array.isArray(rubricasExtras)) {
    for (const row of rubricasExtras) {
      if (row.tipo === 'D' && composition.rubricasDebitoObrigatorias[row.id] === true) {
        mandatoryManualIds.add(row.id);
        mandatoryCents += positiveCents(row.valor);
      }
    }
  }
  mandatoryCents += positiveCents(composition?.outrosDescontosObrigatorios);

  // Bloco 3: Outros descontos facultativos (evitando dupla contagem com obrigatórios)
  let otherFacultative45Cents = 0;
  let otherFacultativeGlobalOnlyCents = 0;
  const applyMode = (mode: FacultativeDiscountMode, cents: number) => {
    if (cents <= 0) return;
    if (mode === 'both') otherFacultative45Cents += cents;
    else if (mode === 'global_only') otherFacultativeGlobalOnlyCents += cents;
  };
  applyMode(getConsignableFacultativeMode(composition, 'facultativoPlanoSaude', config), positiveCents(components.planoSaude));
  applyMode(getConsignableFacultativeMode(composition, 'facultativoFunpresp', config), positiveCents(components.funpresp));

  if (composition?.rubricasDebitoFacultativas && Array.isArray(rubricasExtras)) {
    for (const row of rubricasExtras) {
      if (row.tipo === 'D' && !mandatoryManualIds.has(row.id)) {
        const mode = composition.rubricasDebitoFacultativas[row.id] ?? 'none';
        applyMode(mode, positiveCents(row.valor));
      }
    }
  }
  otherFacultative45Cents += positiveCents(composition?.outrosDescontosFacultativos);

  // Soma dos empréstimos consignados
  const loansCents = (Array.isArray(loans) ? loans : []).reduce(
    (acc, entry) => acc + positiveCents(entry?.valor),
    0,
  );

  const facultativeLimitCents = Math.round(baseCents * facultativeRate);
  const globalLimitCents = Math.round(baseCents * globalCapRate);
  const facultativeUsedCents = loansCents + otherFacultative45Cents;
  const globalUsedCents = mandatoryCents + facultativeUsedCents + otherFacultativeGlobalOnlyCents;
  const facultativeAvailableCents = facultativeLimitCents - facultativeUsedCents;
  const globalAvailableCents = globalLimitCents - globalUsedCents;
  const effectiveAvailableCents = Math.min(facultativeAvailableCents, globalAvailableCents);

  return {
    base: roundCents(baseCents),
    facultativeRate,
    defaultFacultativeRate,
    globalCapRate,
    facultativeLimit: roundCents(facultativeLimitCents),
    globalLimit: roundCents(globalLimitCents),
    loansTotal: roundCents(loansCents),
    otherFacultative45: roundCents(otherFacultative45Cents),
    otherFacultativeGlobalOnly: roundCents(otherFacultativeGlobalOnlyCents),
    facultativeUsed: roundCents(facultativeUsedCents),
    mandatoryTotal: roundCents(mandatoryCents),
    globalUsed: roundCents(globalUsedCents),
    facultativeAvailable: roundCents(facultativeAvailableCents),
    globalAvailable: roundCents(globalAvailableCents),
    effectiveAvailable: roundCents(effectiveAvailableCents),
    exceedsFacultative: facultativeAvailableCents < 0,
    exceedsGlobal: globalAvailableCents < 0,
    limitingFactor: globalAvailableCents < facultativeAvailableCents ? 'global' : 'facultative',
    isCustomRate: Math.abs(facultativeRate - defaultFacultativeRate) > 1e-6,
  };
}

export function calculateConsignableMargin(
  params: IAgencyCalculationParams,
  components: ConsignableMarginComponents,
): ConsignableMarginMemory {
  const active = params.emprestimosConsignadosAtivo === true ||
    (Array.isArray(params.emprestimosConsignadosLista) && params.emprestimosConsignadosLista.length > 0);
  if (!active) {
    return { status: 'inactive', loansTotal: 0 };
  }

  const loans = Array.isArray(params.emprestimosConsignadosLista) ? params.emprestimosConsignadosLista : [];
  const loansTotal = roundCents(loans.reduce((acc, entry) => acc + positiveCents(entry?.valor), 0));
  const config = params.agencyConfig?.consignableMargin;
  if (!config || !Number.isFinite(config.facultative_rate) || !Number.isFinite(config.global_cap_rate)) {
    return {
      status: 'pending',
      reason: 'Parâmetros normativos da margem consignável não encontrados na configuração global (consignable_margin).',
      loansTotal,
    };
  }

  const summary = computeConsignableMarginSummary(
    components,
    params.margemConsignavelComposicao,
    params.rubricasExtras,
    loans,
    config,
    params.margemConsignavelPercentual,
  );

  const warnings: string[] = [];
  if (summary.exceedsFacultative) {
    warnings.push(
      `Os descontos facultativos excedem o limite de ${(summary.facultativeRate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% da base. A extrapolação não bloqueia a simulação e não extingue o saldo devedor.`,
    );
  }
  if (summary.exceedsGlobal) {
    warnings.push(
      `A soma de descontos obrigatórios e facultativos excede a trava global de ${(summary.globalCapRate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% da base (Lei nº 14.509/2022, art. 5º).`,
    );
  }

  return {
    status: 'ready',
    loans: loans.filter(entry => Number(entry?.valor) > 0),
    slices: config.slices,
    ruleSource: config.source,
    warnings,
    ...summary,
  };
}

export function buildConsignableMarginComponentsFromState(state: CalculatorState): ConsignableMarginComponents {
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
    vpni: Math.max(0, Number(state.vpni_lei || 0) + Number(state.vpni_decisao || 0)),
    ats: Math.max(0, Number(state.ats) || 0),
    abono: state.recebeAbono ? Math.max(0, Number(state.abonoPermanencia) || Number(state.pssMensal) || 0) : 0,
    horaExtra: Math.max(0, Number(state.heTotal) || 0),
    substituicao: Math.max(0, Number(state.substTotal) || 0),
    adicionalNoturno: Math.max(0, Number(state.adicionalNoturnoTotal) || 0),
    adicionalOcupacional: occupational,
    gecc: Math.max(0, Number(state.geccValor) || 0),
    gaacta: state.gaactaAtivo ? Math.max(0, Number(state.gaactaValor) || 0) : 0,
    licenca: Math.max(0, Number(state.licencaValor || 0) + Number(state.licencaBageValor || 0)),
    decimoTerceiro: thirteenth,
    ferias: Math.max(0, Number(state.ferias1_3) || 0),
    auxAlimentacao: Math.max(0, Number(state.auxAlimentacaoValor) || 0),
    auxPreEscolar: Math.max(0, Number(state.auxPreEscolarValor) || 0),
    auxTransporte: Math.max(0, Number(state.auxTransporteValor) || 0),
    auxNatalidade: Math.max(0, Number(state.auxilioNatalidade) || 0),
    auxMoradia: Math.max(0, Number(state.auxilioMoradia) || 0),
    indenizacaoTransporte: Math.max(0, Number(state.transporteIndenizacaoValor) || 0),
    diarias: Math.max(0, Number(state.diariasValorTotal) || 0),
    irrf: Math.max(0, Number(state.irMensal) || 0),
    previdencia: Math.max(0, Number(state.pssMensal || 0) + Number(state.inssMensal || 0)),
    pensao: state.pensaoAlimenticiaAtiva ? Math.max(0, Number(state.pensao) || 0) : 0,
    abateTeto: state.abateTetoMemory?.status === 'ready' ? Math.max(0, Number(state.abateTetoMemory.amount) || 0) : 0,
    planoSaude: Math.max(0, Number(state.planoSaudeValor) || 0),
    funpresp: Math.max(0, Number(state.valFunpresp) || 0),
  };
}
