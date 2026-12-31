import type { CalculatorState, CourtConfig } from '../../types';
import type { MilitaryHazardDegree, MilitaryMealShiftCode, MilitaryMealShiftCounts } from '../../types/militaryPayroll';
import type { StateCivilTitle, StateCivilWorkplaceId } from '../../types/stateCivilPayroll';
import { isVrAqPeriod } from '../config/orgCapabilities';
import { pensionRegimeGroup } from '../../utils/pensionRegimeStatus';
import type { ComparisonActivityGratification, ComparisonPremises, ComparisonSelection } from './careerComparison';

const ACTIVITY_GRATIFICATIONS: Array<Exclude<ComparisonActivityGratification, '0'>> = ['gae', 'gas', 'gas_pesquisa'];

export interface ComparisonUrlColumn {
  orgSlug: string;
  wanted: Partial<ComparisonSelection>;
}

const HAZARD_DEGREES: MilitaryHazardDegree[] = ['none', 'minimo', 'medio', 'maximo'];

const WORKPLACES: StateCivilWorkplaceId[] = ['geral', 'gabinete'];
const TITLES: StateCivilTitle[] = ['graduacao', 'especializacao', 'mestrado', 'doutorado'];

const wholeNumber = (raw: string | null) => (raw && /^\d{1,3}$/.test(raw) ? Number(raw) : undefined);

const fraction = (raw: string | null) => (raw && /^\d(\.\d{1,3})?$/.test(raw) ? Number(raw) : undefined);

const MEAL_TIERS: MilitaryMealShiftCode[] = ['8-12', '12-18', '18-24'];

/** Turnos por faixa, na ordem de `MEAL_TIERS`: `10-0-2`. */
const parseMealShifts = (raw: string | null): MilitaryMealShiftCounts | undefined => {
  if (!raw || !/^\d{1,2}-\d{1,2}-\d{1,2}$/.test(raw)) return undefined;
  const counts = raw.split('-').map(Number);
  return Object.fromEntries(MEAL_TIERS.map((code, index) => [code, counts[index]]).filter(([, count]) => count));
};

/** Lê a comparação do endereço. Cargo, padrão e função são conferidos depois, com a configuração do órgão. */
export function parseComparisonUrl(params: URLSearchParams, resolveOrg: (slug: string) => string | undefined, maxColumns: number): {
  columns: ComparisonUrlColumn[];
  premises: ComparisonPremises;
} {
  const columns = Array.from({ length: maxColumns }, (_, index) => index + 1).flatMap((n) => {
    const orgSlug = resolveOrg(params.get(`orgao${n}`) ?? '');
    if (!orgSlug) return [];
    const hazardDegree = HAZARD_DEGREES.find((degree) => degree === params.get(`insalubridade${n}`));
    return [{
      orgSlug,
      wanted: {
        cargo: params.get(`cargo${n}`) ?? undefined,
        padrao: params.get(`padrao${n}`) ?? undefined,
        funcao: params.get(`funcao${n}`) ?? undefined,
        servicePeriods: wholeNumber(params.get(`quinquenios${n}`)),
        hazardDegree,
        aqTitle: fraction(params.get(`titulo${n}`)),
        aqTraining: fraction(params.get(`treinamento${n}`)),
        gratEspecificaTipo: ACTIVITY_GRATIFICATIONS.find((type) => type === params.get(`grat${n}`)),
        ...(params.get(`gratPss${n}`) === '1' ? { incidirPSSGrat: true }
          : params.get(`gratPss${n}`) === '0' ? { incidirPSSGrat: false } : {}),
        foodDays: wholeNumber(params.get(`alimentacao${n}`)),
        mealShifts: parseMealShifts(params.get(`turnos${n}`)),
        lotacao: WORKPLACES.find((value) => value === params.get(`lotacao${n}`)),
        title: TITLES.find((value) => value === params.get(`qualificacao${n}`)),
        workedDays: wholeNumber(params.get(`dias${n}`)),
        presentialDays: wholeNumber(params.get(`presenciais${n}`)),
      },
    }];
  });
  const vigencia = params.get('vigencia');
  return {
    columns,
    premises: {
      regimePrev: params.get('regime') === 'rpc' ? 'rpc' : 'antigo',
      dependentes: wholeNumber(params.get('dependentes')) ?? 0,
      ...(vigencia && /^\d{4}-\d{2}-\d{2}$/.test(vigencia) ? { vigencia } : {}),
    },
  };
}

/** Grava só as escolhas da comparação; valores padrão das premissas ficam fora do endereço. */
export function buildComparisonUrl(columns: ComparisonUrlColumn[], premises: ComparisonPremises): URLSearchParams {
  const params = new URLSearchParams();
  columns.forEach(({ orgSlug, wanted }, index) => {
    const n = index + 1;
    params.set(`orgao${n}`, orgSlug);
    if (wanted.cargo) params.set(`cargo${n}`, wanted.cargo);
    if (wanted.padrao) params.set(`padrao${n}`, wanted.padrao);
    if (wanted.funcao) params.set(`funcao${n}`, wanted.funcao);
    if (wanted.servicePeriods) params.set(`quinquenios${n}`, String(wanted.servicePeriods));
    if (wanted.hazardDegree) params.set(`insalubridade${n}`, wanted.hazardDegree);
    if (wanted.aqTitle) params.set(`titulo${n}`, String(wanted.aqTitle));
    if (wanted.aqTraining) params.set(`treinamento${n}`, String(wanted.aqTraining));
    if (wanted.gratEspecificaTipo && wanted.gratEspecificaTipo !== '0') {
      params.set(`grat${n}`, wanted.gratEspecificaTipo);
      if (wanted.incidirPSSGrat !== undefined) {
        params.set(`gratPss${n}`, wanted.incidirPSSGrat ? '1' : '0');
      }
    }
    if (wanted.foodDays) params.set(`alimentacao${n}`, String(wanted.foodDays));
    const shifts = MEAL_TIERS.map((code) => wanted.mealShifts?.[code] ?? 0);
    if (shifts.some(Boolean)) params.set(`turnos${n}`, shifts.join('-'));
    // A idade é dado pessoal: fica só na tela, fora do endereço.
    if (wanted.lotacao === 'gabinete') params.set(`lotacao${n}`, wanted.lotacao);
    if (wanted.title) params.set(`qualificacao${n}`, wanted.title);
    if (wanted.workedDays !== undefined) params.set(`dias${n}`, String(wanted.workedDays));
    if (wanted.presentialDays !== undefined) params.set(`presenciais${n}`, String(wanted.presentialDays));
  });
  if (premises.vigencia) params.set('vigencia', premises.vigencia);
  if (premises.regimePrev === 'rpc') params.set('regime', 'rpc');
  if (premises.dependentes > 0) params.set('dependentes', String(premises.dependentes));
  return params;
}

/** Monta link para `/comparar` com as escolhas públicas da simulação atual (sem dados pessoais). */
export function buildCompareUrlFromCalculatorState(
  orgSlug: string,
  state: CalculatorState,
  config?: CourtConfig | null
): string | undefined {
  if (!orgSlug || !state.cargo || !state.padrao) return undefined;
  const noFunctionCode = config?.careerCatalog?.noFunctionCode ?? '0';
  const usesVr = Boolean(config && isVrAqPeriod(state.periodo, config));
  const aqTitle = usesVr ? state.aqTituloVR : state.aqTituloPerc;
  const aqTraining = usesVr ? state.aqTreinoVR : state.aqTreinoPerc;
  const gratType = ACTIVITY_GRATIFICATIONS.find((type) => type === state.gratEspecificaTipo);
  const params = buildComparisonUrl(
    [{
      orgSlug,
      wanted: {
        cargo: state.cargo,
        padrao: state.padrao,
        ...(state.funcao && state.funcao !== noFunctionCode ? { funcao: state.funcao } : {}),
        ...(aqTitle ? { aqTitle } : {}),
        ...(aqTraining ? { aqTraining } : {}),
        ...(gratType ? { gratEspecificaTipo: gratType, incidirPSSGrat: Boolean(state.incidirPSSGrat) } : {}),
      },
    }],
    {
      regimePrev: pensionRegimeGroup(state.regimePrev) === 'rpc' ? 'rpc' : 'antigo',
      dependentes: Math.max(0, Math.floor(Number(state.dependentes) || 0)),
    }
  );
  return `/comparar?${params.toString()}`;
}
