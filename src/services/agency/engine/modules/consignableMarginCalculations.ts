import type { CalculatorState } from '../../../../types';
import type {
  ConsignableLoanEntry,
  ConsignableMarginComponents,
  ConsignableMarginComposition,
  ConsignableMarginConfig,
  ConsignableMarginMemory,
  ConsignableMarginSummary,
  ConsignableSliceUsage,
  FacultativeDiscountMode,
} from '../../../../types/consignableMargin';
import type { IAgencyCalculationParams } from '../types';
import { formatCurrency, toCurrencyCents } from '../../../../utils/calculations';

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
export type ConsignableFacultativeKey = 'facultativoPlanoSaude' | 'facultativoFunprespVoluntaria';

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
  ['obrigatorioFunpresp', 'funpresp'],
  ['obrigatorioCotaTransporte', 'cotaTransporte'],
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
  for (const key of ['facultativoPlanoSaude', 'facultativoFunprespVoluntaria'] as const) {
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
const isUnclassifiedDebit = (composition: ConsignableMarginComposition | undefined, id: string) =>
  composition?.rubricasDebitoObrigatorias?.[id] !== true &&
  composition?.rubricasDebitoFacultativas?.[id] === undefined;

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

  const facultativeLimitCents = Math.round(baseCents * facultativeRate);
  const globalLimitCents = Math.round(baseCents * globalCapRate);
  const facultativeUsedCents = loansCents + otherFacultative45Cents;
  const globalUsedCents = mandatoryCents + facultativeUsedCents + otherFacultativeGlobalOnlyCents;
  // As reservas dos cartões são exclusivas: empréstimos só usam o que sobra do teto facultativo.
  const creditCardRate = config.slices?.credit_card ?? 0;
  const benefitCardRate = config.slices?.benefit_card ?? 0;
  const creditCardLimitCents = Math.round(baseCents * creditCardRate);
  const benefitCardLimitCents = Math.round(baseCents * benefitCardRate);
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
  const effectiveAvailableCents = Math.min(loansSliceLimitCents - loansSliceUsedCents, facultativeAvailableCents, globalAvailableCents);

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
    effectiveAvailable: roundCents(effectiveAvailableCents),
    exceedsFacultative: facultativeAvailableCents < 0,
    exceedsGlobal: globalAvailableCents < 0,
    reachesGlobal: baseCents > 0 && globalAvailableCents <= 0,
    unclassifiedDebits: {
      count: unclassified.length,
      total: roundCents(unclassified.reduce((acc, row) => acc + positiveCents(row.valor), 0)),
    },
    limitingFactor:
      globalAvailableCents < Math.min(loansSliceLimitCents - loansSliceUsedCents, facultativeAvailableCents)
        ? 'global' : 'facultative',
    isCustomRate: Math.abs(facultativeRate - defaultFacultativeRate) > 1e-6,
  };
}

const formatRate = (rate: number) => `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export interface ConsignableMarginAlert { key: string; severity: 'error' | 'warning'; title: string; detail: string }

/** Avisos da margem, com o mesmo texto na tela e na memória exportada. */
export function consignableMarginAlerts(summary: ConsignableMarginSummary): ConsignableMarginAlert[] {
  const alerts: ConsignableMarginAlert[] = [];
  const overSlice = (key: string, label: string, detail: string, usage: ConsignableSliceUsage) => {
    if (usage.available >= 0) return;
    alerts.push({ key, severity: 'error',
      title: `${label} excedida em ${formatCurrency(Math.abs(usage.available))}.`,
      detail: `${detail} ${formatRate(usage.rate)} da base.` });
  };
  overSlice('loans', 'Margem para empréstimos', 'Empréstimos e demais descontos facultativos ultrapassam', summary.loansSlice);
  overSlice('credit_card', 'Reserva do cartão de crédito consignado', 'O cartão de crédito ultrapassa', summary.creditCardSlice);
  overSlice('benefit_card', 'Reserva do cartão consignado de benefício', 'O cartão de benefício ultrapassa', summary.benefitCardSlice);
  if (summary.exceedsFacultative && alerts.length === 0) {
    alerts.push({ key: 'facultative', severity: 'error',
      title: `Margem facultativa excedida em ${formatCurrency(Math.abs(summary.facultativeAvailable))}.`,
      detail: `Os descontos facultativos ultrapassam ${formatRate(summary.facultativeRate)} da base.` });
  }
  if (summary.exceedsGlobal) {
    alerts.push({ key: 'global', severity: 'error',
      title: `Trava global excedida em ${formatCurrency(Math.abs(summary.globalAvailable))}.`,
      detail: `A soma de obrigatórios e facultativos ultrapassa ${formatRate(summary.globalCapRate)} da base.` });
  } else if (summary.reachesGlobal) {
    alerts.push({ key: 'global', severity: 'error', title: 'Trava global atingida.',
      detail: `A soma dos descontos chegou a ${formatRate(summary.globalCapRate)} da base, e novas consignações ficam vedadas.` });
  }
  const { count, total } = summary.unclassifiedDebits;
  if (count > 0) {
    alerts.push({ key: 'unclassified', severity: 'warning',
      title: count === 1
        ? `1 desconto avulso (${formatCurrency(total)}) ficou fora desta conta.`
        : `${count} descontos avulsos (${formatCurrency(total)}) ficaram fora desta conta.`,
      detail: 'Em “Personalizar Cálculo”, informe se cada um é obrigatório, facultativo ou não deve contar.' });
  }
  return alerts;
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
    ...splitFunprespDiscount(Number(state.valFunpresp) || 0, state.pensionMemory?.mensal?.normal),
    cotaTransporte: Math.max(0, Number(state.auxTransporteDesc) || 0),
  };
}
