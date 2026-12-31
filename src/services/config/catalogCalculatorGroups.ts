import type { PowerHubDefinition } from '../../types';

// Relação entre as fichas do catálogo e os simuladores exibidos na Home.
export const catalogCalculatorGroups = [
  {
    org_slug: 'cjf',
    org_name: 'Justiça Federal (CJF e TRFs)',
    short_name: 'CJF / TRFs',
    members: ['trf1', 'trf2', 'trf3', 'trf4', 'trf5', 'trf6'],
  },
  {
    org_slug: 'tst',
    org_name: 'Justiça do Trabalho (TST, CSJT e TRTs)',
    short_name: 'TST / CSJT / TRTs',
    members: [
      'csjt', 'trt1', 'trt2', 'trt3', 'trt4', 'trt5', 'trt6', 'trt7', 'trt8', 'trt9',
      'trt10', 'trt11', 'trt12', 'trt13', 'trt14', 'trt15', 'trt16', 'trt17', 'trt18',
      'trt19', 'trt20', 'trt21', 'trt22', 'trt23', 'trt24',
    ],
  },
  {
    org_slug: 'tse',
    org_name: 'Justiça Eleitoral (TSE e TREs)',
    short_name: 'TSE / TREs',
    members: [
      'tre-ac', 'tre-al', 'tre-am', 'tre-ap', 'tre-ba', 'tre-ce', 'tre-df', 'tre-es',
      'tre-go', 'tre-ma', 'tre-mg', 'tre-ms', 'tre-mt', 'tre-pa', 'tre-pb', 'tre-pe',
      'tre-pi', 'tre-pr', 'tre-rj', 'tre-rn', 'tre-ro', 'tre-rr', 'tre-rs', 'tre-sc',
      'tre-se', 'tre-sp', 'tre-to',
    ],
  },
  {
    org_slug: 'mpu',
    org_name: 'Ministério Público da União (MPM, MPF, MPT, MPDFT e CNMP)',
    short_name: 'MPU',
    members: ['mpf', 'mpt', 'mpm', 'mpdft', 'cnmp'],
  },
];

// Hubs de Poder: quando um ramo possui ao menos 1 simulador ativo/beta,
// o catálogo público da Home exibe um único card do Poder, concentrando os órgãos no seletor interno.
export const calculatorPowerHubs: PowerHubDefinition[] = [
  {
    hub_slug: 'pju',
    branch: 'pju',
    power_name: 'PJU',
    org_name: 'Poder Judiciário da União',
    short_name: 'PJU',
    description: 'Simulador unificado do PJU com regras próprias da JMU, da Justiça Federal, da Justiça do Trabalho, da Justiça Eleitoral, do TJDFT, do STJ e do STF e com a Regra geral da Lei nº 11.416/2006.',
    general_slug: 'pju-geral',
    display_order: 10,
  },
];

export const getPowerHubBySlug = (slug?: string): PowerHubDefinition | undefined => {
  const normalized = slug?.trim().toLowerCase();
  if (!normalized) return undefined;
  return calculatorPowerHubs.find((hub) => hub.hub_slug === normalized);
};

export const getPowerHubByBranch = (branch?: string): PowerHubDefinition | undefined => {
  const normalized = branch?.trim().toLowerCase();
  if (!normalized) return undefined;
  return calculatorPowerHubs.find((hub) => hub.branch === normalized);
};

export const isGeneralRuleOrgSlug = (orgSlug?: string, branch?: string): boolean => {
  const normalized = orgSlug?.trim().toLowerCase();
  if (!normalized) return false;
  if (branch) {
    return getPowerHubByBranch(branch)?.general_slug === normalized;
  }
  return calculatorPowerHubs.some((hub) => hub.general_slug === normalized);
};
