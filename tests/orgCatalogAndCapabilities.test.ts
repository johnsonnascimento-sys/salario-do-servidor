import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import React from 'react';
import { act, create } from 'react-test-renderer';
import {
  ConfigService,
  OrgArchivedError,
  OrgComingSoonError,
  configService,
} from '../src/services/config/ConfigService';
import { resolveOrgCapabilities } from '../src/services/config/orgCapabilities';
import {
  filterOrgCatalogItems,
  getPublicOrgCatalogItem,
  listPublicOrgCatalog,
  listRawPublicOrgCatalog,
  sortOrgCatalogItems,
} from '../src/services/config/orgCatalogService';
import { getCareerSearchAliases, getMatchedCareerAliases } from '../src/services/config/catalogCareerAliases';
import { careerSearchSuffix, resolveCareerSelection } from '../src/services/config/catalogCareerSelection';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';
import { CalculatorStatusView } from '../src/components/Calculator/CalculatorStatusView';
import { listComparableOrgs, resolveComparableSlug } from '../src/services/compare/comparisonOrgs';
import { validateCatalogSheet } from '../scripts/catalog/catalogSchema.mjs';
import { useCalculatorConfig } from '../src/hooks/calculator/useCalculatorConfig';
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
  assert.ok(fallbackCatalog.every((item) => ['pju', 'mpu'].includes(item.branch)));
  assert.deepEqual(filterOrgCatalogItems(fallbackCatalog, { query: 'TRF-6' }).map((item) => item.org_slug), ['pju']);
  assert.ok(recordedQueries.every(({ table }) => table === 'public_org_catalog'));
});

test('catálogo unifica o PJU em Hub e preserva a lista bruta', async () => {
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
  assert.deepEqual(rawItems.filter((item) => item.status === 'beta').map((item) => item.org_slug), ['tst', 'tse', 'tjdft', 'stj', 'stf', 'mpu']);
  assert.deepEqual(rawItems.filter((item) => item.status === 'coming_soon' && ['pju', 'mpu'].includes(item.branch)).map((item) => item.org_slug), [
    'cnj',
  ]);

  for (const [query, slug] of [
    ['TRF-6', 'pju'], ['trt24', 'pju'], ['CSJT', 'pju'], ['TRE-AC', 'pju'],
    ['tribunal regional eleitoral do acre', 'pju'], ['STF', 'pju'], ['JMU', 'pju'],
    ['MPM', 'mpu'], ['CNMP', 'mpu'], ['MPDFT', 'mpu'],
  ]) {
    assert.deepEqual(filterOrgCatalogItems(items, { query }).map((item) => item.org_slug), [slug]);
  }
  assert.equal((await getPublicOrgCatalogItem('trf6'))?.status, 'coming_soon');

});

test('ordenação, busca sem acento e filtro por Poder/Ramo escalam para 300 órgãos', () => {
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
        data: { org_slug: slug, org_name: slug.toUpperCase(), status: 'coming_soon', branch: slug === 'senado' ? 'legislativo' : 'executivo' }, error: null,
      };
      return { data: null, error: null };
    },
    org_config: ({ eqFilters }) => {
      if (eqFilters.some((f) => f.column === 'status' && f.value === 'archived')) {
        return { data: [{ org_slug: 'tjsp', org_name: 'TJSP', status: 'archived' }], error: null };
      }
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
    ['tjsp', 'archived', /foi encerrado.*PJU e do MPU/i],
    ['unknown-org', 'not_found', /não encontrado/i],
    ['operational-error', 'error', /tente novamente/i],
  ] as const) {
    recordedQueries.length = 0;
    await act(async () => { tree.update(React.createElement(Probe, { slug })); });
    assert.equal(latest.unavailableStatus, status);
    assert.match(latest.agencyError ?? latest.configError ?? '', message);
    assert.equal(latest.loadingConfig, false);
    const askedArchive = status === 'archived' || status === 'not_found';
    assert.deepEqual(recordedQueries.map(({ table }) => table), askedArchive ? ['public_org_catalog', 'org_config'] : ['public_org_catalog']);
    assert.deepEqual(recordedQueries[0].eqFilters, [{ column: 'org_slug', value: slug }]);
    assert.equal(recordedQueries[0].method, 'maybeSingle');
    assert.doesNotMatch(recordedQueries[0].selectedColumns, /\bconfiguration\b/);
  }

  await act(async () => { tree.unmount(); });
});

test('busca do catálogo encontra cargos no singular e plural e combinações cargo+órgão', async () => {
  const rows = ['pju', 'mpu', 'legislativo', 'executivo', 'estadual'].flatMap((branch) => {
    const directory = new URL(`../supabase/catalogs/${branch}/`, import.meta.url);
    return readdirSync(directory).map((file) =>
      JSON.parse(readFileSync(new URL(file, directory), 'utf8')) as PublicOrgCatalogItem
    );
  }).map((row) => {
    // As fichas estão arquivadas; aqui, com o estado anterior, para a busca funcionar se o arquivamento for desfeito.
    if (row.status !== 'archived') return row;
    return { ...row, status: row.branch === 'estadual' ? 'beta' as const : 'coming_soon' as const };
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

test('órgão arquivado sai do público, não calcula e mostra o aviso de encerramento', async () => {
  const org = (org_slug: string, status: string) => ({
    org_slug, org_name: org_slug.toUpperCase(), short_name: org_slug, power_name: 'JUDICIARIO_SP',
    sphere: 'estadual', branch: 'estadual', status, display_order: 1, configuration: {},
  });
  tableHandlers = {
    public_org_catalog: () => ({ data: [org('tjsp', 'archived'), org('outro', 'beta')], error: null }),
    org_config: () => ({ data: org('tjsp', 'archived'), error: null }),
  };

  // Vale mesmo que a view ainda traga o arquivado.
  assert.deepEqual((await listRawPublicOrgCatalog()).map((item) => item.org_slug), ['outro']);
  assert.deepEqual((await listPublicOrgCatalog()).map((item) => item.org_slug), ['outro']);

  recordedQueries.length = 0;
  await assert.rejects(
    new ConfigService().getEffectiveConfig('tjsp'),
    (error: any) => error instanceof OrgArchivedError && error.code === 'ORG_ARCHIVED'
  );
  assert.deepEqual(recordedQueries.map(({ table }) => table), ['org_config'], 'não carrega as regras de cálculo');

  const archived = org('tjsp', 'archived') as unknown as PublicOrgCatalogItem;
  assert.deepEqual(listComparableOrgs([archived]), []);
  assert.equal(resolveComparableSlug('tjsp', [archived]), undefined);

  const sheet = JSON.parse(readFileSync(new URL('../supabase/catalogs/estadual/tjsp.json', import.meta.url), 'utf8'));
  const options = { fileName: 'tjsp.json', branchDir: 'estadual', relativePath: 'estadual/tjsp.json' };
  const statusErrors = (status: string) => JSON.stringify(validateCatalogSheet({ ...sheet, status }, options)).includes('status invalido');
  assert.equal(statusErrors('archived'), false);
  assert.equal(statusErrors('fechado'), true);

  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(CalculatorStatusView, {
      header: null, loading: false, unavailable: true, unavailableStatus: 'archived',
      message: new OrgArchivedError('tjsp').message,
    }));
  });
  assert.equal(tree.root.findByType('p').props.role, 'status');
  assert.match(JSON.stringify(tree.toJSON()), /Este simulador foi encerrado.*Ir para o início/s);
  assert.equal(tree.root.findByType('a').props.href, '/');
  await act(async () => { tree.unmount(); });
});
