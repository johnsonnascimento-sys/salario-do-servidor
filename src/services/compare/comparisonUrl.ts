import type { MilitaryHazardDegree } from '../../types/militaryPayroll';
import type { ComparisonPremises, ComparisonSelection } from './careerComparison';

export interface ComparisonUrlColumn {
  orgSlug: string;
  wanted: Partial<ComparisonSelection>;
}

const HAZARD_DEGREES: MilitaryHazardDegree[] = ['none', 'minimo', 'medio', 'maximo'];

const wholeNumber = (raw: string | null) => (raw && /^\d{1,3}$/.test(raw) ? Number(raw) : undefined);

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
  });
  if (premises.vigencia) params.set('vigencia', premises.vigencia);
  if (premises.regimePrev === 'rpc') params.set('regime', 'rpc');
  if (premises.dependentes > 0) params.set('dependentes', String(premises.dependentes));
  return params;
}
