import type {
  HealthPlanAgeBandId,
  HealthPlanCoparticipationEntry,
  HealthPlanInput,
  HealthPlanNetBaseComposition,
} from '../types/healthPlan';
import type { HousingAllowanceInput, HousingAllowanceModality } from '../types/housingAllowance';

const VALID_AGE_BANDS = new Set<HealthPlanAgeBandId>([
  '00_18',
  '19_23',
  '24_28',
  '29_33',
  '34_38',
  '39_43',
  '44_48',
  '49_53',
  '54_58',
  '59_plus',
]);

export const DEFAULT_HEALTH_PLAN_INPUT: HealthPlanInput = {
  incluirTitular: true,
  faixaTitular: '34_38',
  dependentesPorFaixa: {},
  especiaisPorFaixa: {},
  coparticipacaoMensal: 0,
  modoCoparticipacao: 'estimativa',
};

export const EMPTY_COPARTICIPATION_ENTRY: HealthPlanCoparticipationEntry = {
  mesAtendimento: '',
  limiteEspecial: false,
  valorSujeitoAoLimite: 0,
  valorForaDoLimite: 0,
  acumuladoBimestre: 0,
};

function optionalAmount(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

const NET_BASE_BOOLEAN_KEYS = [
  'incideVencimento',
  'incideGAJ',
  'incideFuncao',
  'incideOrigem',
  'incideAQTitulo',
  'incideAQTreino',
  'incideGrat',
  'incideVPNI',
  'incideATS',
  'incideAbono',
  'incideHoraExtra',
  'incideSubstituicao',
  'incideNoturno',
  'incideOcupacional',
  'incideGecc',
  'incide13',
  'incideFerias',
  'deduzirIRRF',
  'deduzirPrevidencia',
  'deduzirFunpresp',
  'deduzirPensao',
  'deduzirAbateTeto',
] as const;

function sanitizeBooleanMap(raw: unknown): Record<string, boolean> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'boolean') out[key] = value;
  }
  return Object.keys(out).length ? out : undefined;
}

export function hydrateHealthPlanNetBaseComposition(raw: unknown): HealthPlanNetBaseComposition | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const out: HealthPlanNetBaseComposition = {};
  for (const key of NET_BASE_BOOLEAN_KEYS) {
    if (typeof obj[key] === 'boolean') out[key] = obj[key];
  }
  const creditMap = sanitizeBooleanMap(obj.rubricasCreditoInclusas);
  if (creditMap) out.rubricasCreditoInclusas = creditMap;
  const debitMap = sanitizeBooleanMap(obj.rubricasDescontoInclusas);
  if (debitMap) out.rubricasDescontoInclusas = debitMap;
  const outras = optionalAmount(obj.outrasParcelas);
  if (outras !== undefined && outras > 0) out.outrasParcelas = outras;
  const outros = optionalAmount(obj.outrosAbatimentos);
  if (outros !== undefined && outros > 0) out.outrosAbatimentos = outros;
  return Object.keys(out).length ? out : undefined;
}

function hydrateCoparticipationEntries(raw: unknown): HealthPlanCoparticipationEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: unknown) => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Record<string, unknown>;
    return [{
      mesAtendimento: typeof row.mesAtendimento === 'string' ? row.mesAtendimento : '',
      limiteEspecial: row.limiteEspecial === true,
      valorSujeitoAoLimite: optionalAmount(row.valorSujeitoAoLimite) ?? 0,
      valorForaDoLimite: optionalAmount(row.valorForaDoLimite) ?? 0,
      acumuladoBimestre: optionalAmount(row.acumuladoBimestre) ?? 0,
    }];
  });
}

export const DEFAULT_HOUSING_ALLOWANCE_INPUT: HousingAllowanceInput = {
  modalidade: 'hibrido',
  cargoReferencia: '',
  despesaComprovada: 0,
  diasPresenciais: 0,
  diasUteisMes: 22,
  semImovelOuAcumulacao: true,
};

function sanitizeBandCounts(raw: unknown): Partial<Record<HealthPlanAgeBandId, number>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Partial<Record<HealthPlanAgeBandId, number>> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!VALID_AGE_BANDS.has(key as HealthPlanAgeBandId)) continue;
    const numeric = Number(value);
    if (Number.isInteger(numeric) && numeric > 0) {
      out[key as HealthPlanAgeBandId] = numeric;
    }
  }
  return out;
}

function sanitizeTierBandCounts(
  raw: unknown,
): Record<string, Partial<Record<HealthPlanAgeBandId, number>>> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, Partial<Record<HealthPlanAgeBandId, number>>> = {};
  for (const [tierId, bandRaw] of Object.entries(raw)) {
    const cleanKey = tierId.trim();
    if (!cleanKey) continue;
    const sanitized = sanitizeBandCounts(bandRaw);
    if (Object.keys(sanitized).length > 0) {
      out[cleanKey] = sanitized;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function hydrateHealthPlanInput(raw: unknown): HealthPlanInput {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ...DEFAULT_HEALTH_PLAN_INPUT,
      dependentesPorFaixa: {},
      especiaisPorFaixa: {},
    };
  }
  const obj = raw as Record<string, unknown>;
  const faixaTitular = VALID_AGE_BANDS.has(obj.faixaTitular as HealthPlanAgeBandId)
    ? (obj.faixaTitular as HealthPlanAgeBandId)
    : DEFAULT_HEALTH_PLAN_INPUT.faixaTitular;
  const copart = Number(obj.coparticipacaoMensal);
  const planoTitular = typeof obj.planoTitular === 'string' && obj.planoTitular.trim() ? obj.planoTitular.trim() : undefined;
  const grupoTitular = typeof obj.grupoTitular === 'string' && obj.grupoTitular.trim() ? obj.grupoTitular.trim() : undefined;
  const dependentesPorPlanoEFaixa = sanitizeTierBandCounts(obj.dependentesPorPlanoEFaixa);
  const dependentesIndiretosPorPlanoEFaixa = sanitizeTierBandCounts(obj.dependentesIndiretosPorPlanoEFaixa);
  const especiaisPorPlanoEFaixa = sanitizeTierBandCounts(obj.especiaisPorPlanoEFaixa);
  return {
    incluirTitular: obj.incluirTitular !== false,
    faixaTitular,
    ...(planoTitular ? { planoTitular } : {}),
    ...(grupoTitular ? { grupoTitular } : {}),
    dependentesPorFaixa: sanitizeBandCounts(obj.dependentesPorFaixa),
    especiaisPorFaixa: sanitizeBandCounts(obj.especiaisPorFaixa),
    ...(dependentesPorPlanoEFaixa ? { dependentesPorPlanoEFaixa } : {}),
    ...(dependentesIndiretosPorPlanoEFaixa ? { dependentesIndiretosPorPlanoEFaixa } : {}),
    ...(especiaisPorPlanoEFaixa ? { especiaisPorPlanoEFaixa } : {}),
    coparticipacaoMensal: Number.isFinite(copart) && copart >= 0 ? copart : 0,
    descontoCoparticipacaoExtrato: optionalAmount(obj.descontoCoparticipacaoExtrato),
    modoCoparticipacao: obj.modoCoparticipacao === 'extrato' ? 'extrato' : 'estimativa',
    remuneracaoLiquidaTitular: optionalAmount(obj.remuneracaoLiquidaTitular),
    composicaoRemuneracaoLiquida: hydrateHealthPlanNetBaseComposition(obj.composicaoRemuneracaoLiquida),
    coparticipacaoPorBeneficiario: hydrateCoparticipationEntries(obj.coparticipacaoPorBeneficiario),
  };
}

export function hydrateHousingAllowanceInput(raw: unknown): HousingAllowanceInput {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_HOUSING_ALLOWANCE_INPUT };
  }
  const obj = raw as Record<string, unknown>;
  const modalidade: HousingAllowanceModality =
    obj.modalidade === 'integral' || obj.modalidade === 'hibrido'
      ? obj.modalidade
      : DEFAULT_HOUSING_ALLOWANCE_INPUT.modalidade;
  const despesa = Number(obj.despesaComprovada);
  const diasPresenciais = Number(obj.diasPresenciais);
  const diasUteisMes = Number(obj.diasUteisMes);
  return {
    modalidade,
    cargoReferencia: typeof obj.cargoReferencia === 'string' ? obj.cargoReferencia.trim().toLowerCase() : '',
    despesaComprovada: Number.isFinite(despesa) && despesa >= 0 ? despesa : 0,
    diasPresenciais: Number.isInteger(diasPresenciais) && diasPresenciais >= 0 ? diasPresenciais : 0,
    diasUteisMes: Number.isInteger(diasUteisMes) && diasUteisMes >= 1 ? diasUteisMes : 22,
    semImovelOuAcumulacao: obj.semImovelOuAcumulacao !== false,
  };
}
