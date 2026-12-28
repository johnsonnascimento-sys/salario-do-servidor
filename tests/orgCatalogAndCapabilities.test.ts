import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import React from 'react';
import { act, create } from 'react-test-renderer';
import {
  ConfigService,
  OrgComingSoonError,
  configService,
} from '../src/services/config/ConfigService';
import { resolveOrgCapabilities } from '../src/services/config/orgCapabilities';
import {
  BRANCH_TABS,
  filterOrgCatalogItems,
  getPublicOrgCatalogItem,
  listPublicOrgCatalog,
  listRawPublicOrgCatalog,
  resolveHubSearchShortcut,
  sortOrgCatalogItems,
} from '../src/services/config/orgCatalogService';
import { getCareerSearchAliases, getMatchedCareerAliases } from '../src/services/config/catalogCareerAliases';
import { careerSearchSuffix, resolveCareerSelection } from '../src/services/config/catalogCareerSelection';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';
import { useCalculatorConfig } from '../src/hooks/calculator/useCalculatorConfig';
import { OrgCatalogSection } from '../src/components/Home/OrgCatalogSection';
import type { CourtConfig, PublicOrgCatalogItem } from '../src/types';

type MockQueryArgs = {
  table: string;
  selectedColumns: string;
  isFilter: { column?: string; value?: unknown };
  eqFilters: Array<{ column: string; value: unknown }>;
  method: 'all' | 'single' | 'maybeSingle';
};

let tableHandlers: Record<string, (args: MockQueryArgs) => Promise<{ data: any; error: any }> | { data: any; error: any }> = {};
const recordedQueries: MockQueryArgs[] = [];

(globalThis as any).__routerMock = { navigate: () => {} };
(globalThis as any).__supabaseMock = {
  from: (table: string) => {
    let selectedColumns = '*';
    let isFilter: { column?: string; value?: unknown } = {};
    const eqFilters: Array<{ column: string; value: unknown }> = [];

    const run = (method: MockQueryArgs['method']) => {
      const args: MockQueryArgs = { table, selectedColumns, isFilter, eqFilters, method };
      recordedQueries.push(args);
      const handler = tableHandlers[table];
      return handler ? handler(args) : { data: null, error: null };
    };

    const builder: any = {
      select: (cols = '*') => {
        selectedColumns = cols;
        return builder;
      },
      is: (column: string, value: unknown) => {
        isFilter = { column, value };
        return builder;
      },
      eq: (column: string, value: unknown) => {
        eqFilters.push({ column, value });
        return builder;
      },
      single: async () => run('single'),
      maybeSingle: async () => run('maybeSingle'),
      then: (resolve: (value: any) => void, reject?: (err: any) => void) =>
        Promise.resolve(run('all')).then(resolve, reject),
    };
    return builder;
  },
};

test('migration de catálogo é idempotente e expõe public_org_catalog sem configuration', () => {
  const sql = readFileSync(
    new URL('../supabase/migrations/20261206120000_org_catalog_and_capabilities.sql', import.meta.url),
    'utf8'
  );
  assert.match(sql, /ADD COLUMN IF NOT EXISTS sphere/i);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS branch/i);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS status/i);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS short_name/i);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS display_order/i);
  assert.match(sql, /CREATE OR REPLACE VIEW public\.public_org_catalog/i);
  assert.match(sql, /security_invoker\s*=\s*true/i);
  assert.match(sql, /GRANT SELECT ON public\.public_org_catalog TO anon, authenticated/i);

  const viewMatch = sql.match(/CREATE OR REPLACE VIEW public\.public_org_catalog[\s\S]*?FROM public\.org_config/i);
  assert.ok(viewMatch, 'View public_org_catalog deve existir na migration');
  assert.doesNotMatch(viewMatch[0], /\bconfiguration\b/i, 'View leve não pode expor configuration');
});

test('listPublicOrgCatalog consome public_org_catalog sem selecionar configuration e usa o fallback estático apenas em caso de falha', async () => {
  recordedQueries.length = 0;
  tableHandlers = {
    public_org_catalog: () => ({
      data: [
        {
          org_slug: 'mpf',
          org_name: 'Ministério Público Federal',
          short_name: 'MPF',
          power_name: 'MPU',
          sphere: 'federal',
          branch: 'mpu',
          status: 'coming_soon',
          description: 'Em desenvolvimento',
          display_order: 210,
        },
        {
          org_slug: 'stj',
          org_name: 'Superior Tribunal de Justiça',
          short_name: 'STJ',
          power_name: 'PJU',
          sphere: 'federal',
          branch: 'pju',
          status: 'beta',
          description: 'Simulador beta',
          display_order: 15,
        },
        {
          org_slug: 'jmu',
          org_name: 'Justiça Militar da União',
          short_name: 'JMU',
          power_name: 'PJU',
          sphere: 'federal',
          branch: 'pju',
          status: 'active',
          description: 'Simulador JMU',
          display_order: 10,
        },
      ],
      error: null,
    }),
  };

  const catalog = await listPublicOrgCatalog();
  const viewQuery = recordedQueries.find((q) => q.table === 'public_org_catalog');
  assert.ok(viewQuery);
  assert.doesNotMatch(viewQuery.selectedColumns, /\bconfiguration\b/);
  assert.deepEqual(catalog.map((item) => item.org_slug), ['pju', 'mpu']);
  assert.ok(!catalog.some((item) => item.org_slug === 'executivo-federal'));
  assert.deepEqual(recordedQueries.map(({ table }) => table), ['public_org_catalog']);

  const rawCatalog = await listRawPublicOrgCatalog();
  assert.deepEqual(rawCatalog.map((item) => item.org_slug), ['jmu', 'stj', 'mpu']);

  tableHandlers.public_org_catalog = () => ({ data: [], error: null });
  assert.deepEqual(await listPublicOrgCatalog(), []);

  tableHandlers.public_org_catalog = () => ({ data: null, error: { message: 'view unavailable' } });
  const fallbackCatalog = await listPublicOrgCatalog();
  assert.ok(fallbackCatalog.some((item) => item.org_slug === 'executivo-federal'));
  assert.deepEqual(filterOrgCatalogItems(fallbackCatalog, { query: 'TRF-6' }).map((item) => item.org_slug), ['pju']);
  assert.ok(recordedQueries.every(({ table }) => table === 'public_org_catalog'));
});

test('catálogo da Home unifica o PJU em Hub, preserva lista bruta e expõe atalhos na busca', async () => {
  const rows = ['pju', 'mpu', 'legislativo', 'executivo'].flatMap((branch) => {
    const directory = new URL(`../supabase/catalogs/${branch}/`, import.meta.url);
    return readdirSync(directory).map((file) =>
      JSON.parse(readFileSync(new URL(file, directory), 'utf8')) as PublicOrgCatalogItem
    );
  });
  tableHandlers.public_org_catalog = ({ method, eqFilters }) => ({
    data: method === 'all' ? rows : rows.find((row) => row.org_slug === eqFilters[0]?.value),
    error: null,
  });

  const items = await listPublicOrgCatalog();
  const pjuHub = items.find((item) => item.org_slug === 'pju');
  assert.ok(pjuHub?.is_hub);
  assert.deepEqual(items.filter((item) => item.status === 'active').map((item) => item.org_slug), ['pju']);
  assert.deepEqual(items.filter((item) => item.status === 'beta' && item.branch === 'mpu').map((item) => item.org_slug), [
    'mpu',
  ]);
  assert.deepEqual(items.filter((item) => item.status === 'coming_soon' && ['pju', 'mpu'].includes(item.branch)).map((item) => item.org_slug), []);

  const rawItems = await listRawPublicOrgCatalog();
  assert.deepEqual(rawItems.filter((item) => item.status === 'active').map((item) => item.org_slug), ['pju-geral', 'jmu', 'cjf']);
  assert.deepEqual(rawItems.filter((item) => item.status === 'beta').map((item) => item.org_slug), ['mpu']);
  assert.deepEqual(rawItems.filter((item) => item.status === 'coming_soon' && ['pju', 'mpu'].includes(item.branch)).map((item) => item.org_slug), [
    'stf', 'stj', 'cnj', 'tst', 'tse', 'tjdft',
  ]);

  for (const [query, slug] of [
    ['TRF-6', 'pju'], ['trt24', 'pju'], ['CSJT', 'pju'], ['TRE-AC', 'pju'],
    ['tribunal regional eleitoral do acre', 'pju'], ['STF', 'pju'], ['JMU', 'pju'],
    ['MPM', 'mpu'], ['CNMP', 'mpu'], ['MPDFT', 'mpu'],
  ]) {
    assert.deepEqual(filterOrgCatalogItems(items, { query }).map((item) => item.org_slug), [slug]);
  }
  assert.equal((await getPublicOrgCatalogItem('trf6'))?.status, 'coming_soon');

  assert.equal(resolveHubSearchShortcut(pjuHub!, 'PJU'), null);
  assert.deepEqual(resolveHubSearchShortcut(pjuHub!, 'TRF-6'), {
    org_slug: 'cjf',
    label: 'Ir direto para CJF / TRFs',
  });
  assert.deepEqual(resolveHubSearchShortcut(pjuHub!, 'JMU'), {
    org_slug: 'jmu',
    label: 'Ir direto para JMU',
  });
  const trtShortcut = resolveHubSearchShortcut(pjuHub!, 'TRT-24');
  assert.equal(trtShortcut?.org_slug, 'pju-geral');
  assert.equal(trtShortcut?.is_general_fallback, true);
  assert.match(trtShortcut?.upcoming_label ?? '', /normas locais em breve/);

  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(OrgCatalogSection, { items }));
  });

  const tabs = tree.root.findAllByProps({ role: 'tab' });
  assert.deepEqual(tabs.slice(0, 3).map((tab) => tab.findAllByType('span').map((span) => span.children[0])), [
    ['Todos', '33'], ['Legislativo', '3'], ['Executivo Federal', '30'],
  ]);
  const search = tree.root.findByProps({ id: 'org-catalog-search' });
  for (const [query, label] of [
    ['CNMP', 'MPU (MPM, MPF, MPT, MPDFT e CNMP)'],
    ['MPDFT', 'MPU (MPM, MPF, MPT, MPDFT e CNMP)'],
  ]) {
    await act(async () => { search.props.onChange({ target: { value: query } }); });
    const simulatorLinks = tree.root.findAllByType('a').filter((link) => link.props.href === '/simulador/mpu');
    assert.equal(simulatorLinks.length, 1);
    assert.ok(tree.root.findAll((node) => node.children?.includes(label)).length > 0);
  }

  await act(async () => { search.props.onChange({ target: { value: 'TRT-24' } }); });
  assert.ok(tree.root.findAllByProps({ href: '/simulador/pju' }).length >= 1);
  assert.ok(tree.root.findByProps({ href: '/simulador/pju-geral' }));
  assert.equal(tree.root.findAllByType('a').filter((link) => link.props.href.startsWith('mailto:')).length, 0);

  await act(async () => { search.props.onChange({ target: { value: 'TRF-6' } }); });
  assert.ok(tree.root.findAllByProps({ href: '/simulador/pju' }).length >= 1);
  assert.ok(tree.root.findByProps({ href: '/simulador/cjf' }));
  assert.equal(tree.root.findAllByType('a').filter((link) => link.props.href.startsWith('mailto:')).length, 0);
  await act(async () => { tree.unmount(); });
});

test('ordenação, busca sem acento e abas por Poder/Ramo escalam para 300 órgãos', () => {
  const bulk: PublicOrgCatalogItem[] = [
    {
      org_slug: 'jmu',
      org_name: 'Justiça Militar da União',
      short_name: 'JMU',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'active',
      display_order: 10,
    },
    {
      org_slug: 'cjf',
      org_name: 'Conselho da Justiça Federal',
      short_name: 'CJF',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'active',
      display_order: 20,
    },
    {
      org_slug: 'stj',
      org_name: 'Superior Tribunal de Justiça',
      short_name: 'STJ',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'beta',
      display_order: 5,
    },
  ];

  for (let i = 1; i <= 297; i++) {
    const branch = i <= 70 ? 'pju' : i <= 80 ? 'mpu' : i <= 90 ? 'legislativo' : 'executivo';
    bulk.push({
      org_slug: `orgao-${i}`,
      org_name: `Órgão Federal Número ${i} da União`,
      short_name: `ORG${i}`,
      power_name: branch.toUpperCase(),
      sphere: 'federal',
      branch,
      status: 'coming_soon',
      display_order: 100 + i,
    });
  }

  const sorted = sortOrgCatalogItems(bulk);
  assert.equal(sorted.length, 300);
  // active antes de beta e beta antes de coming_soon
  assert.deepEqual(sorted.slice(0, 3).map((i) => i.org_slug), ['jmu', 'cjf', 'stj']);

  const execMatches = filterOrgCatalogItems(sorted, { branch: 'executivo', query: 'orgao federal numero 250' });
  assert.equal(execMatches.length, 1);
  assert.equal(execMatches[0].org_slug, 'orgao-250');

  const tabIds = BRANCH_TABS.map((t) => t.id);
  assert.deepEqual(tabIds, ['all', 'pju', 'mpu', 'legislativo', 'executivo']);
});

test('resolveOrgCapabilities prioriza capacidades declarativas sem depender de slug e preserva JMU/CJF', () => {
  const customOrg = {
    orgSlug: 'stj',
    powerName: 'PJU',
    capabilities: {
      dailies: {
        embarkationMode: 'segments',
        defaultAssistedAuthority: 'ministro_cjf',
      },
      overtime: {
        defaultWeeklyHours: 30,
        defaultDivisor: 150,
        monthlyHourCap: 40,
      },
      abateTeto: {
        allowSubstitutionEstimate: true,
      },
      transportIndemnity: {
        allowCommissionedAdHoc: true,
      },
      occupationalPay: {
        usesCjfCommissionReference: true,
      },
    },
  } as CourtConfig;

  const resolvedCustom = resolveOrgCapabilities(customOrg);
  assert.equal(resolvedCustom.dailies.embarkationMode, 'segments');
  assert.equal(resolvedCustom.dailies.defaultAssistedAuthority, 'ministro_cjf');
  assert.equal(resolvedCustom.overtime.defaultWeeklyHours, 30);
  assert.equal(resolvedCustom.overtime.defaultDivisor, 150);
  assert.equal(resolvedCustom.overtime.monthlyHourCap, 40);
  assert.equal(resolvedCustom.abateTeto.allowSubstitutionEstimate, true);
  assert.equal(resolvedCustom.transportIndemnity.allowCommissionedAdHoc, true);
  assert.equal(resolvedCustom.occupationalPay.usesCjfCommissionReference, true);

  const generic = resolveOrgCapabilities({ powerName: 'PJU' } as CourtConfig);
  for (const slug of ['jmu', 'stm', 'cjf', 'trf1']) {
    assert.deepEqual(resolveOrgCapabilities({ orgSlug: slug, powerName: 'PJU' } as CourtConfig), generic);
  }
  assert.deepEqual(resolveOrgCapabilities({ ...customOrg, orgSlug: 'cjf' }), resolvedCustom);
});

test('ConfigService lança OrgComingSoonError para status coming_soon e useCalculatorConfig abre órgão novo fora de ALLOWED_ORGS', async () => {
  tableHandlers = {
    public_org_catalog: ({ eqFilters }) => {
      const slug = eqFilters.find((filter) => filter.column === 'org_slug')?.value;
      if (slug === 'operational-error') return { data: null, error: { message: 'offline' } };
      if (slug === 'stj') return { data: { org_slug: slug, org_name: 'Nome no catálogo', status: 'beta' }, error: null };
      if (slug === 'senado' || slug === 'rfb') return {
        data: { org_slug: slug, org_name: slug.toUpperCase(), status: 'coming_soon' }, error: null,
      };
      return { data: null, error: null };
    },
    org_config: ({ eqFilters }) => {
      const slug = eqFilters.find((f) => f.column === 'org_slug')?.value;
      if (slug === 'stf') {
        return {
          data: {
            org_slug: 'stf',
            org_name: 'Supremo Tribunal Federal',
            power_name: 'PJU',
            status: 'coming_soon',
            configuration: {},
          },
          error: null,
        };
      }
      if (slug === 'stj') {
        return {
          data: {
            org_slug: 'stj',
            org_name: 'Superior Tribunal de Justiça',
            power_name: 'PJU',
            status: 'beta',
            short_name: 'STJ',
            configuration: {
              org_capabilities: {
                overtime: { defaultDivisor: 175, defaultWeeklyHours: 35 },
              },
            },
          },
          error: null,
        };
      }
      return { data: null, error: null };
    },
    global_config: () => ({
      data: [
        { config_key: 'ir_deduction', config_value: { '2026_jan': { deduction: 908.73, brackets: [] } } },
        { config_key: 'pss_tables', config_value: { '2026': { ceiling: 8475.55, rates: [] } } },
      ],
      error: null,
    }),
    power_config: () => ({
      data: [
        { power_name: 'PJU', config_key: 'salary_bases', config_value: { analista: { A1: 8000 } } },
      ],
      error: null,
    }),
  };

  configService.clearCache();
  await assert.rejects(
    async () => new ConfigService().getEffectiveConfig('stf'),
    (error: any) => error instanceof OrgComingSoonError && error.code === 'ORG_COMING_SOON'
  );

  recordedQueries.length = 0;
  let latest!: ReturnType<typeof useCalculatorConfig>;
  function Probe({ slug }: { slug: string }) {
    latest = useCalculatorConfig(slug);
    return null;
  }

  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(Probe, { slug: 'pju' }));
  });
  assert.equal(latest.loadingConfig, false);
  assert.equal(latest.activeHub?.hub_slug, 'pju');
  assert.equal(latest.agencyError, null);
  assert.equal(latest.configError, null);

  await act(async () => {
    tree.update(React.createElement(Probe, { slug: 'stj' }));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

  assert.equal(latest.loadingAgency, false);
  assert.equal(latest.loadingConfig, false);
  assert.equal(latest.agencyError, null);
  assert.equal(latest.configError, null);
  assert.equal(latest.agency?.slug, 'stj');
  assert.equal(latest.agency?.name, 'Superior Tribunal de Justiça');
  assert.equal(latest.courtConfig?.orgSlug, 'stj');
  assert.equal(latest.courtConfig?.orgStatus, 'beta');
  assert.equal(resolveOrgCapabilities(latest.courtConfig).overtime.defaultDivisor, 175);

  assert.deepEqual(recordedQueries.map(({ table }) => table), [
    'public_org_catalog', 'org_config', 'global_config', 'power_config',
  ]);

  for (const [slug, status, message] of [
    ['senado', 'coming_soon', /em desenvolvimento/i],
    ['rfb', 'coming_soon', /em desenvolvimento/i],
    ['unknown-org', 'not_found', /não encontrado/i],
    ['operational-error', 'error', /tente novamente/i],
  ] as const) {
    recordedQueries.length = 0;
    await act(async () => { tree.update(React.createElement(Probe, { slug })); });
    assert.equal(latest.unavailableStatus, status);
    assert.match(latest.agencyError ?? latest.configError ?? '', message);
    assert.equal(latest.loadingConfig, false);
    assert.deepEqual(recordedQueries.map(({ table }) => table), ['public_org_catalog']);
    assert.deepEqual(recordedQueries[0].eqFilters, [{ column: 'org_slug', value: slug }]);
    assert.equal(recordedQueries[0].method, 'maybeSingle');
    assert.doesNotMatch(recordedQueries[0].selectedColumns, /\bconfiguration\b/);
  }

  await act(async () => { tree.unmount(); });
});

test('OrgCatalogSection exibe estado de carregamento sem mensagem de lista vazia e renderiza os cards ao concluir', async () => {
  let resolveCatalog!: (result: { data: any; error: any }) => void;
  tableHandlers = {
    public_org_catalog: () => new Promise((resolve) => {
      resolveCatalog = resolve;
    }),
  };

  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(OrgCatalogSection));
  });

  const loadingText = JSON.stringify(tree.toJSON());
  assert.match(loadingText, /Atualizando catálogo de órgãos/);
  assert.doesNotMatch(loadingText, /Nenhum órgão encontrado/);

  await act(async () => {
    resolveCatalog({
      data: [
        {
          org_slug: 'jmu',
          org_name: 'Justiça Militar da União',
          short_name: 'JMU',
          power_name: 'PJU',
          sphere: 'federal',
          branch: 'pju',
          status: 'active',
          description: 'Simulador JMU',
          display_order: 10,
        },
      ],
      error: null,
    });
    await new Promise((resolve) => setTimeout(resolve, 10));
  });

  const loadedText = JSON.stringify(tree.toJSON());
  assert.match(loadedText, /Poder Judiciário da União/);
  assert.doesNotMatch(loadedText, /Nenhum órgão encontrado/);

  await act(async () => { tree.unmount(); });
});

test('OrgCatalogSection separa disponíveis e próximos órgãos, faz busca unificada e expõe CTA mailto de prioridade', async () => {
  const sampleItems: PublicOrgCatalogItem[] = [
    {
      org_slug: 'jmu',
      org_name: 'Justiça Militar da União',
      short_name: 'JMU',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'active',
      description: 'Simulador JMU',
      display_order: 10,
    },
    {
      org_slug: 'mpf',
      org_name: 'Ministério Público Federal',
      short_name: 'MPF',
      power_name: 'MPU',
      sphere: 'federal',
      branch: 'mpu',
      status: 'coming_soon',
      description: 'Carreira MPU',
      display_order: 210,
    },
    {
      org_slug: 'tjsp',
      org_name: 'Tribunal de Justiça de São Paulo',
      short_name: 'TJSP',
      power_name: 'ESTADUAL',
      sphere: 'estadual',
      branch: 'estadual',
      status: 'coming_soon',
      description: 'Judiciário estadual',
      display_order: 500,
    },
  ];

  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(OrgCatalogSection, { items: sampleItems, loading: false }));
  });

  const initialJson = JSON.stringify(tree.toJSON());
  assert.match(initialJson, /Disponíveis agora/);
  assert.match(initialJson, /Próximos órgãos \(Em breve\)/);
  assert.match(initialJson, /Estadual/);
  assert.match(initialJson, /mailto:contato@salariodoservidor\.com\.br/);

  const searchInput = tree.root.findByProps({ id: 'org-catalog-search' });

  // Busca por órgão em breve: não exibe estado vazio total e mostra aviso + item em preparação
  await act(async () => {
    searchInput.props.onChange({ target: { value: 'mpf' } });
  });
  const upcomingMatchJson = JSON.stringify(tree.toJSON());
  assert.match(upcomingMatchJson, /Ministério Público Federal/);
  assert.match(upcomingMatchJson, /Ainda não há simulador ativo/);
  assert.doesNotMatch(upcomingMatchJson, /Nenhum órgão encontrado para/);

  // Busca sem correspondências em nenhum bloco: exibe estado vazio + sugestão mailto
  await act(async () => {
    searchInput.props.onChange({ target: { value: 'orgao-inexistente-xyz' } });
  });
  const emptyJson = JSON.stringify(tree.toJSON());
  assert.match(emptyJson, /Nenhum órgão encontrado para/);
  assert.match(emptyJson, /Sugerir inclusão deste órgão/);
  assert.match(emptyJson, /mailto:contato@salariodoservidor\.com\.br/);

  await act(async () => { tree.unmount(); });
});

test('busca inicial encontra cargos no singular e plural, combinações cargo+órgão e preserva atalhos do Hub', async () => {
  const rows = ['pju', 'mpu', 'legislativo', 'executivo', 'estadual'].flatMap((branch) => {
    const directory = new URL(`../supabase/catalogs/${branch}/`, import.meta.url);
    return readdirSync(directory).map((file) =>
      JSON.parse(readFileSync(new URL(file, directory), 'utf8')) as PublicOrgCatalogItem
    );
  });
  tableHandlers.public_org_catalog = () => ({ data: rows, error: null });

  const items = await listPublicOrgCatalog();
  const pjuHub = items.find((item) => item.org_slug === 'pju');
  assert.ok(pjuHub?.is_hub);

  const readySlugsFor = (query: string) =>
    filterOrgCatalogItems(items, { query })
      .filter((item) => item.status === 'active' || item.status === 'beta')
      .map((item) => item.org_slug);

  const allSlugsFor = (query: string) =>
    filterOrgCatalogItems(items, { query }).map((item) => item.org_slug);

  // Cargos genéricos no singular e plural encontram os simuladores disponíveis
  for (const query of ['técnico', 'tecnicos', 'analista', 'analistas']) {
    const ready = readySlugsFor(query);
    assert.ok(ready.includes('pju'), `Esperava pju em disponíveis para "${query}"`);
    assert.ok(ready.includes('mpu'), `Esperava mpu em disponíveis para "${query}"`);
  }

  // Cargos específicos do PJU
  assert.deepEqual(readySlugsFor('policial judicial'), ['pju']);
  // O TJSP também tem o cargo de Auxiliar Judiciário
  assert.deepEqual(readySlugsFor('auxiliar judiciário').sort(), ['pju', 'tjsp']);

  // "Oficial de Justiça" mostra os dois cartões: o federal e o do TJSP, em beta
  assert.deepEqual(readySlugsFor('oficial de justiça').sort(), ['pju', 'tjsp']);
  assert.deepEqual(readySlugsFor('escrevente'), ['tjsp']);
  assert.ok(readySlugsFor('assistente social').includes('tjsp'));
  const tjspItem = items.find((item) => item.org_slug === 'tjsp')!;
  assert.equal(tjspItem.status, 'beta');
  assert.match(tjspItem.description ?? '', /ainda não conferida com holerite real/);
  assert.deepEqual(getMatchedCareerAliases(tjspItem, 'oficial de justiça'), ['Oficial de Justiça']);
  assert.ok(getMatchedCareerAliases(tjspItem, 'escrevente').includes('Escrevente'));

  // Cargos específicos do MPU
  for (const query of ['analista do mpu', 'técnico do mpu']) {
    assert.deepEqual(readySlugsFor(query), ['mpu']);
  }

  // Postos e graduações da PMESP, no singular, no plural e combinados com a sigla
  for (const query of ['soldado', 'cabos', 'sargento', '2 sargento', 'subtenente', 'tenente', 'capitães', 'major', 'coronéis', 'cadete', 'soldado pm', 'policial militar']) {
    assert.ok(readySlugsFor(query).includes('pmesp'), `Esperava pmesp em disponíveis para "${query}"`);
  }
  const pmespItem = items.find((item) => item.org_slug === 'pmesp')!;
  assert.deepEqual(getMatchedCareerAliases(pmespItem, 'soldado'), ['Soldado', 'Aluno-Soldado']);
  assert.deepEqual(getMatchedCareerAliases(pmespItem, 'cabo'), ['Cabo']);
  assert.deepEqual(getMatchedCareerAliases(pmespItem, 'PMESP'), []);

  // Siglas da corporação
  for (const query of ['sd pm', 'al sd pm', 'cb pm', 'sgt', '2º sgt pm', 'subten', 'al of pm', 'cad pm', 'asp of', 'ten pm', 'cap pm', 'maj pm', 'ten cel', 'ten-cel pm', 'cel pm', 'cmt g']) {
    assert.ok(readySlugsFor(query).includes('pmesp'), `Esperava pmesp em disponíveis para "${query}"`);
  }
  assert.deepEqual(getMatchedCareerAliases(pmespItem, 'al sd pm'), ['Al Sd PM']);
  assert.deepEqual(getMatchedCareerAliases(pmespItem, 'ten cel'), ['Ten Cel PM']);

  // Combinações cargo + órgão
  assert.deepEqual(allSlugsFor('analista jmu'), ['pju']);
  assert.deepEqual(allSlugsFor('técnico trf-6'), ['pju']);
  assert.deepEqual(allSlugsFor('tecnico trt-24'), ['pju']);
  assert.deepEqual(allSlugsFor('analista mpu'), ['mpu']);

  // Cargos em órgãos em preparação
  assert.ok(allSlugsFor('auditor fiscal').includes('rfb'));
  assert.ok(allSlugsFor('policial federal').includes('pf'));
  assert.ok(allSlugsFor('diplomata').includes('mre'));
  assert.ok(allSlugsFor('técnico do seguro social').includes('inss'));

  // Atalhos do Hub: cargo genérico não redireciona para um tribunal específico
  assert.equal(resolveHubSearchShortcut(pjuHub!, 'analista'), null);
  assert.equal(resolveHubSearchShortcut(pjuHub!, 'técnico'), null);
  assert.deepEqual(resolveHubSearchShortcut(pjuHub!, 'analista jmu'), {
    org_slug: 'jmu',
    label: 'Ir direto para JMU',
  });
  assert.deepEqual(resolveHubSearchShortcut(pjuHub!, 'técnico trf-6'), {
    org_slug: 'cjf',
    label: 'Ir direto para CJF / TRFs',
  });

  const mpuItem = items.find((item) => item.org_slug === 'mpu')!;
  const rfbItem = items.find((item) => item.org_slug === 'rfb')!;

  // getMatchedCareerAliases retorna os cargos correspondentes e ignora buscas apenas por sigla/nome do órgão
  assert.ok(getMatchedCareerAliases(pjuHub!, 'técnico').includes('Técnico Judiciário'));
  assert.ok(getMatchedCareerAliases(mpuItem, 'técnico').includes('Técnico do MPU'));
  assert.ok(getMatchedCareerAliases(pjuHub!, 'analistas').includes('Analista Judiciário'));
  assert.ok(getMatchedCareerAliases(mpuItem, 'analistas').includes('Analista do MPU'));
  assert.deepEqual(getMatchedCareerAliases(pjuHub!, 'analista jmu'), ['Analista Judiciário']);
  assert.deepEqual(getMatchedCareerAliases(pjuHub!, 'técnico trf-6'), ['Técnico Judiciário']);
  assert.ok(getMatchedCareerAliases(rfbItem, 'auditor fiscal').includes('Auditor Fiscal'));
  assert.deepEqual(getMatchedCareerAliases(pjuHub!, 'PJU'), []);
  assert.deepEqual(getMatchedCareerAliases(mpuItem, 'MPU'), []);
  assert.deepEqual(getMatchedCareerAliases(pjuHub!, ''), []);

  // Renderização na OrgCatalogSection
  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(OrgCatalogSection, { items, loading: false }));
  });
  const searchInput = tree.root.findByProps({ id: 'org-catalog-search' });
  assert.match(searchInput.props.placeholder, /cargo/i);

  await act(async () => {
    searchInput.props.onChange({ target: { value: 'analistas' } });
  });
  assert.ok(tree.root.findAllByProps({ href: '/simulador/pju?cargo=Analista%20Judici%C3%A1rio' }).length >= 1);
  assert.ok(tree.root.findAllByProps({ href: '/simulador/mpu?cargo=Analista%20do%20MPU' }).length >= 1);
  const analistasJson = JSON.stringify(tree.toJSON());
  assert.match(analistasJson, /Analista Judiciário/);
  assert.match(analistasJson, /Analista do MPU/);

  await act(async () => {
    searchInput.props.onChange({ target: { value: 'técnico' } });
  });
  const tecnicosJson = JSON.stringify(tree.toJSON());
  assert.match(tecnicosJson, /Técnico Judiciário/);
  assert.match(tecnicosJson, /Técnico do MPU/);

  await act(async () => {
    searchInput.props.onChange({ target: { value: 'oficial de justiça' } });
  });
  const oficialJson = JSON.stringify(tree.toJSON());
  assert.match(oficialJson, /Poder Judiciário da União/);
  assert.match(oficialJson, /Tribunal de Justiça do Estado de São Paulo/);
  assert.ok(tree.root.findAllByProps({ href: '/simulador/pju?cargo=Oficial%20de%20Justi%C3%A7a' }).length >= 1);
  assert.ok(tree.root.findAllByProps({ href: '/simulador/tjsp?cargo=Oficial%20de%20Justi%C3%A7a' }).length >= 1);

  await act(async () => {
    searchInput.props.onChange({ target: { value: 'auditor fiscal' } });
  });
  const auditorJson = JSON.stringify(tree.toJSON());
  assert.match(auditorJson, /Auditor Fiscal/);

  await act(async () => {
    searchInput.props.onChange({ target: { value: 'PJU' } });
  });
  const pjuOnlyJson = JSON.stringify(tree.toJSON());
  assert.doesNotMatch(pjuOnlyJson, /Cargos encontrados na busca/);

  await act(async () => { tree.unmount(); });
});

test('cargo da busca vira a seleção do simulador', () => {
  const military = mapEffectiveConfigToCourtConfig(
    militaryEffectiveConfig((path) => readFileSync(path, 'utf8')) as any
  );
  const federal = { bases: { salario: { analista: {}, tecnico: {} } } } as any;
  const aliases = getCareerSearchAliases({ org_slug: 'pmesp', branch: 'estadual' });
  const generic = ['Policial Militar', 'Praça PM', 'Oficial PM'];

  for (const alias of aliases) {
    const selection = resolveCareerSelection(alias, military);
    assert.equal(Boolean(selection), !generic.includes(alias), alias);
  }
  assert.deepEqual(resolveCareerSelection('Soldado', military), { cargo: 'praca', padrao: 'Soldado' });
  assert.deepEqual(resolveCareerSelection('Ten Cel PM', military), { cargo: 'oficial', padrao: 'Tenente-Coronel' });
  assert.deepEqual(resolveCareerSelection('Técnico Judiciário', federal), { cargo: 'tecnico' });
  assert.equal(resolveCareerSelection('Auxiliar Judiciário', federal), null);
  assert.equal(resolveCareerSelection('Soldado', federal), null);
  assert.equal(resolveCareerSelection('inexistente', military), null);
  assert.equal(careerSearchSuffix(['Policial Militar']), '');
  assert.equal(careerSearchSuffix(['Sd PM', 'Al Sd PM']), '?cargo=Sd%20PM');
});

test('cargo do TJSP vira a seleção do simulador estadual, sem mudar a do federal', () => {
  const read = (path: string) => readFileSync(path, 'utf8');
  const tjsp = stateCivilCourtConfig(read);
  for (const alias of getCareerSearchAliases({ org_slug: 'tjsp', branch: 'estadual' })) {
    assert.ok(resolveCareerSelection(alias, tjsp)?.stateCivil?.positionId, alias);
    assert.notEqual(careerSearchSuffix([alias]), '', alias);
  }
  assert.deepEqual(resolveCareerSelection('Oficial de Justiça', tjsp), {
    stateCivil: { situation: 'efetivo', positionId: 'oficial_de_justica', workplace: 'geral', step: 'A' },
  });
  assert.equal(resolveCareerSelection('Escrevente', tjsp)?.stateCivil?.positionId, 'escrevente_tecnico_judiciario');
  assert.equal(resolveCareerSelection('Diretor', tjsp)?.stateCivil?.situation, 'so_comissao');
  assert.equal(resolveCareerSelection('Soldado', tjsp), null);
  const federal = { bases: { salario: { analista: {} } } } as any;
  assert.deepEqual(resolveCareerSelection('Oficial de Justiça', federal), { cargo: 'analista' });
  assert.equal(resolveCareerSelection('Escrevente', federal), null);
});
