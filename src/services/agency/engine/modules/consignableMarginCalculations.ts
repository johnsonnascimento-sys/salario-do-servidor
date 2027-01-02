import type { CalculatorState } from '../../../../types';
import type {
  ConsignableLoanEntry,
  ConsignableMarginComponents,
  ConsignableMarginComposition,
  ConsignableMarginConfig,
  ConsignableMarginMemory,
  ConsignableTaxedCredit,
  ConsignableMarginSummary,
  ConsignableSliceUsage,
  FacultativeDiscountMode,
} from '../../../../types/consignableMargin';
import type { IAgencyCalculationParams } from '../types';
import { toCurrencyCents } from '../../../../utils/calculations';
import { addDecimal, compareDecimal, decimalToNumber, mulDecimal } from '../decimalPrecision';
import { consignableMarginAlerts } from './consignableMarginAlerts';
import { alimonyForConsignableMargin } from '../../../../utils/alimonyParts';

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
  obrigatorioFunpresp: true,
  obrigatorioCotaTransporte: true,
} as const;

export type ConsignableCreditFlagKey = keyof typeof CONSIGNABLE_MARGIN_CREDIT_DEFAULTS;
export type ConsignableMandatoryFlagKey = keyof typeof CONSIGNABLE_MARGIN_MANDATORY_DEFAULTS;
export type ConsignableFacultativeKey = 'facultativoPlanoSaude' | 'facultativoPensaoVoluntaria' | 'facultativoFunprespVoluntaria';

const CREDIT_COMPONENT_MAP: Array<[ConsignableCreditFlagKey, Exclude<keyof ConsignableMarginComponents, 'irrfPorCredito'>]> = [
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

const MANDATORY_COMPONENT_MAP: Array<[ConsignableMandatoryFlagKey, Exclude<keyof ConsignableMarginComponents, 'irrfPorCredito'>]> = [
  ['obrigatorioIRRF', 'irrf'],
  ['obrigatorioPrevidencia', 'previdencia'],
  ['obrigatorioPensao', 'pensao'],
  ['obrigatorioAbateTeto', 'abateTeto'],
  ['obrigatorioFunpresp', 'funpresp'],
  ['obrigatorioCotaTransporte', 'cotaTransporte'],
];

const TAXED_CREDITS: Array<[ConsignableCreditFlagKey, ConsignableTaxedCredit, string]> = [
  ['incideHoraExtra', 'horaExtra', 'hora extra'],
  ['incideSubstituicao', 'substituicao', 'substituição'],
  ['incideAbono', 'abono', 'abono de permanência'],
  ['incideNoturno', 'adicionalNoturno', 'adicional noturno'],
  ['incideOcupacional', 'adicionalOcupacional', 'adicional ocupacional'],
  ['incideGecc', 'gecc', 'GECC'],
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
  return 'both';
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
  for (const key of ['facultativoPlanoSaude', 'facultativoPensaoVoluntaria', 'facultativoFunprespVoluntaria'] as const) {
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

/** Separa a contribuição normal (obrigatória) da parcela voluntária descontada em folha. */
export const splitFunprespDiscount = (total: number | undefined, normal: number | undefined) => {
  const totalCents = positiveCents(total);
  const normalCents = normal === undefined ? totalCents : Math.min(totalCents, positiveCents(normal));
  return { funpresp: normalCents / 100, funprespVoluntaria: (totalCents - normalCents) / 100 };
};

/** Desconto avulso sem escolha explícita: não entra na conta e precisa ser avisado. */
export const isUnclassifiedDebit = (composition: ConsignableMarginComposition | undefined, id: string) =>
  composition?.rubricasDebitoObrigatorias?.[id] !== true &&
  composition?.rubricasDebitoFacultativas?.[id] === undefined;

export function consignableMarginRateIssue(
  config: ConsignableMarginConfig,
  customPercent?: number,
): string | undefined {
  const minimum = mulDecimal(addDecimal(config.slices?.credit_card ?? 0, config.slices?.benefit_card ?? 0), 100);
  const percent = customPercent !== undefined && Number.isFinite(customPercent) && customPercent > 0 && customPercent <= 100
    ? customPercent
    : mulDecimal(config.facultative_rate, 100);
  if (compareDecimal(percent, minimum) >= 0) return undefined;

  const label = decimalToNumber(minimum).toLocaleString('pt-BR', { maximumFractionDigits: 10 });
  return `Informe uma margem facultativa de pelo menos ${label}% para cobrir as reservas dos cartões.`;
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
  applyMode(getConsignableFacultativeMode(composition, 'facultativoPensaoVoluntaria', config), positiveCents(components.pensaoVoluntaria));
  applyMode(getConsignableFacultativeMode(composition, 'facultativoFunprespVoluntaria', config), positiveCents(components.funprespVoluntaria));

  if (composition?.rubricasDebitoFacultativas && Array.isArray(rubricasExtras)) {
    for (const row of rubricasExtras) {
      if (row.tipo === 'D' && !mandatoryManualIds.has(row.id)) {
        const mode = composition.rubricasDebitoFacultativas[row.id] ?? 'none';
        applyMode(mode, positiveCents(row.valor));
      }
    }
  }
  otherFacultative45Cents += positiveCents(composition?.outrosDescontosFacultativos);

  const unclassified = (Array.isArray(rubricasExtras) ? rubricasExtras : []).filter(
    row => row.tipo === 'D' && positiveCents(row.valor) > 0 && isUnclassifiedDebit(composition, row.id),
  );

  // Consignados lançados, separados pela fatia que consomem
  const sumKind = (matches: (kind: ConsignableLoanEntry['tipo']) => boolean) =>
    (Array.isArray(loans) ? loans : []).reduce(
      (acc, entry) => acc + (matches(entry?.tipo) ? positiveCents(entry?.valor) : 0),
      0,
    );
  const creditCardCents = sumKind(kind => kind === 'credit_card');
  const benefitCardCents = sumKind(kind => kind === 'benefit_card');
  const loanOnlyCents = sumKind(kind => kind !== 'credit_card' && kind !== 'benefit_card');
  const loansCents = loanOnlyCents + creditCardCents + benefitCardCents;

  // O imposto destes créditos conta na trava global mesmo com o crédito fora da base.
  const irrfCounts = isConsignableMandatoryEnabled(composition, 'obrigatorioIRRF') && positiveCents(components.irrf) > 0;
  const manualTaxedOffBase = (Array.isArray(rubricasExtras) ? rubricasExtras : []).some(row =>
    row.tipo === 'C' && row.incideIR && !row.isEA && positiveCents(row.valor) > 0 &&
    composition?.rubricasCreditoInclusas?.[row.id] !== true);
  const offBaseTaxedCredits = !irrfCounts ? [] : [
    ...TAXED_CREDITS
      .filter(([flag, key]) => !isConsignableCreditEnabled(composition, flag) && positiveCents(components.irrfPorCredito?.[key]) > 0)
      .map(([, , label]) => label),
    ...(manualTaxedOffBase ? ['crédito avulso'] : []),
  ];

  const facultativeLimitCents = Math.round(baseCents * facultativeRate);
  const exactGlobalLimit = mulDecimal(baseCents, globalCapRate);
  const globalLimitCents = Number(exactGlobalLimit.num / exactGlobalLimit.den);
  const facultativeUsedCents = loansCents + otherFacultative45Cents;
  const globalUsedCents = mandatoryCents + facultativeUsedCents + otherFacultativeGlobalOnlyCents;
  // As reservas dos cartões são exclusivas: empréstimos só usam o que sobra do teto facultativo.
  const creditCardRate = config.slices?.credit_card ?? 0;
  const benefitCardRate = config.slices?.benefit_card ?? 0;
  const creditCardLimitCents = Math.round(baseCents * creditCardRate);
  // Ao arredondar as duas reservas, a soma pode ganhar um centavo acima do teto.
  const benefitCardLimitCents = Math.min(
    Math.round(baseCents * benefitCardRate),
    Math.max(0, facultativeLimitCents - creditCardLimitCents),
  );
  const loansSliceLimitCents = Math.max(0, facultativeLimitCents - creditCardLimitCents - benefitCardLimitCents);
  const loansSliceRate = Math.max(0, Number((facultativeRate - creditCardRate - benefitCardRate).toFixed(6)));
  // Sem fatias cadastradas, não há reserva: cartões disputam o mesmo teto dos empréstimos.
  const loansSliceUsedCents = (config.slices ? loanOnlyCents : loansCents) + otherFacultative45Cents;
  const slice = (rate: number, limitCents: number, usedCents: number): ConsignableSliceUsage => ({
    rate,
    limit: roundCents(limitCents),
    used: roundCents(usedCents),
    available: roundCents(limitCents - usedCents),
  });
  const facultativeAvailableCents = facultativeLimitCents - facultativeUsedCents;
  const globalAvailableCents = globalLimitCents - globalUsedCents;
  const loansSliceAvailableCents = loansSliceLimitCents - loansSliceUsedCents;
  const facultativeRoomCents = Math.min(loansSliceAvailableCents, facultativeAvailableCents);
  // A lei veda alcançar a trava: a parcela que ainda cabe fica 1 centavo abaixo dela.
  const globalRoomCents = globalAvailableCents > 0 && compareDecimal(globalLimitCents, exactGlobalLimit) === 0
    ? globalAvailableCents - 1
    : globalAvailableCents;
  const limitedByGlobal = globalRoomCents < facultativeRoomCents;

  return {
    base: roundCents(baseCents),
    facultativeRate,
    defaultFacultativeRate,
    globalCapRate,
    facultativeLimit: roundCents(facultativeLimitCents),
    globalLimit: roundCents(globalLimitCents),
    loansTotal: roundCents(loansCents),
    loansSlice: slice(loansSliceRate, loansSliceLimitCents, loansSliceUsedCents),
    creditCardSlice: slice(creditCardRate, creditCardLimitCents, config.slices ? creditCardCents : 0),
    benefitCardSlice: slice(benefitCardRate, benefitCardLimitCents, config.slices ? benefitCardCents : 0),
    otherFacultative45: roundCents(otherFacultative45Cents),
    otherFacultativeGlobalOnly: roundCents(otherFacultativeGlobalOnlyCents),
    facultativeUsed: roundCents(facultativeUsedCents),
    mandatoryTotal: roundCents(mandatoryCents),
    globalUsed: roundCents(globalUsedCents),
    facultativeAvailable: roundCents(facultativeAvailableCents),
    globalAvailable: roundCents(globalAvailableCents),
    effectiveAvailable: roundCents(Math.min(facultativeRoomCents, globalRoomCents)),
    exceedsFacultative: facultativeAvailableCents < 0,
    exceedsGlobal: globalAvailableCents < 0,
    reachesGlobal: baseCents > 0 && compareDecimal(globalUsedCents, exactGlobalLimit) >= 0,
    offBaseTaxedCredits,
    unclassifiedDebits: {
      count: unclassified.length,
      total: roundCents(unclassified.reduce((acc, row) => acc + positiveCents(row.valor), 0)),
    },
    limitingFactor: limitedByGlobal ? 'global' : 'facultative',
    limitingRate: limitedByGlobal ? globalCapRate
      : facultativeAvailableCents < loansSliceAvailableCents ? facultativeRate : loansSliceRate,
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

  const rateIssue = consignableMarginRateIssue(config, params.margemConsignavelPercentual);
  if (rateIssue) return { status: 'pending', reason: rateIssue, loansTotal };

  const summary = computeConsignableMarginSummary(
    components,
    params.margemConsignavelComposicao,
    params.rubricasExtras,
    loans,
    config,
    params.margemConsignavelPercentual,
  );

  const warnings = consignableMarginAlerts(summary).map(alert => `${alert.title} ${alert.detail}`);

  return {
    status: 'ready',
    loans: loans.filter(entry => Number(entry?.valor) > 0),
    slices: config.slices,
    ruleSource: config.source,
    warnings,
    ...summary,
  };
}

export const occupationalMonthlyTax = (pays: CalculatorState['occupationalPayMemories']): number =>
  (pays ?? []).reduce((sum, item) => sum + (item.status === 'ready' ? item.irMensal ?? 0 : 0), 0);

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
    irrfPorCredito: {
      abono: state.recebeAbono ? state.abonoIr : 0,
      horaExtra: state.heIrMensal,
      substituicao: state.substIrMensal,
      adicionalNoturno: state.adicionalNoturnoIrMensal,
      adicionalOcupacional: occupationalMonthlyTax(state.occupationalPayMemories),
      gecc: state.geccMemory?.irMensal,
    },
    previdencia: Math.max(0, Number(state.pssMensal || 0) + Number(state.inssMensal || 0)),
    ...alimonyForConsignableMargin(state),
    abateTeto: state.abateTetoMemory?.status === 'ready' ? Math.max(0, Number(state.abateTetoMemory.amount) || 0) : 0,
    planoSaude: Math.max(0, Number(state.planoSaudeValor) || 0),
    ...splitFunprespDiscount(Number(state.valFunpresp) || 0, state.pensionMemory?.mensal?.normal),
    cotaTransporte: Math.max(0, Number(state.auxTransporteDesc) || 0),
  };
}
