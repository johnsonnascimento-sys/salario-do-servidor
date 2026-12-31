import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { FALLBACK_PUBLIC_ORG_CATALOG, listRawPublicOrgCatalog } from '../src/services/config/orgCatalogService';
import { buildWorkplaces, searchWorkplaces, workplaceLevelText, workplaceSearchNotice } from '../src/services/config/workplaceDirectory';
import { OrgBranchList } from '../src/components/Home/OrgBranchList';
import { OrgFinder } from '../src/components/Home/OrgFinder';
import { publicAnalyticsUrl } from '../src/utils/analyticsPrivacy';
import type { PublicOrgCatalogItem } from '../src/types';

const rows = ['pju', 'mpu', 'legislativo', 'executivo', 'estadual'].flatMap((branch) => {
  const directory = new URL(`../supabase/catalogs/${branch}/`, import.meta.url);
  return readdirSync(directory).map((file) =>
    JSON.parse(readFileSync(new URL(file, directory), 'utf8')) as PublicOrgCatalogItem);
});

async function catalog(data: PublicOrgCatalogItem[] | null) {
  (globalThis as any).__supabaseMock = {
    from: () => ({ select: async () => (data ? { data, error: null } : { data: null, error: new Error('fora do ar') }) }),
  };
  return listRawPublicOrgCatalog();
}

const summary = (items: PublicOrgCatalogItem[]) => buildWorkplaces(items).map(({ id, level, target }) => [id, level, target]);

const EXPECTED = [
  ['justica-militar', 'own', 'jmu'],
  ['justica-federal', 'own', 'cjf'],
  ['justica-do-trabalho', 'own_beta', 'tst'],
  ['justica-eleitoral', 'own_beta', 'tse'],
  ['tjdft', 'own_beta', 'tjdft'],
  ['stj', 'own_beta', 'stj'],
  ['stf', 'own_beta', 'stf'],
  ['demais-tribunais', 'general', 'pju-geral'],
  ['mpu', 'own_beta', 'mpu'],
];

test('a lista traz só PJU e MPU, e a lista de reserva mostra as mesmas linhas', async () => {
  assert.deepEqual(summary(await catalog(rows)), EXPECTED);
  assert.deepEqual(summary(await catalog(null)), EXPECTED);
  assert.deepEqual(summary(FALLBACK_PUBLIC_ORG_CATALOG), EXPECTED);
});

test('a situação muda pelo cadastro', async () => {
  const withStatus = (slugs: string[], status: PublicOrgCatalogItem['status']) =>
    rows.map((row) => (slugs.includes(row.org_slug) ? { ...row, status } : row));

  const electoral = buildWorkplaces(await catalog(withStatus(['tse'], 'coming_soon'))).find((item) => item.id === 'justica-eleitoral')!;
  assert.deepEqual([electoral.level, electoral.target], ['general', 'pju-geral']);

  const split = buildWorkplaces(await catalog(withStatus(['cnj'], 'active')));
  const council = split.filter((item) => item.items.some((entry) => entry.org_slug === 'cnj'));
  assert.deepEqual(council.map(({ name, level, target }) => [name, level, target]), [['Conselho Nacional de Justiça', 'own', 'cnj']]);

  const offline = buildWorkplaces(await catalog(withStatus(['pju-geral'], 'coming_soon')));
  assert.equal(offline.find((item) => item.id === 'demais-tribunais')?.target, null);
});

test('todas as fichas do PJU e do MPU são encontradas e levam a um simulador', async () => {
  const workplaces = buildWorkplaces(await catalog(rows));
  for (const row of rows.filter((item) => ['pju', 'mpu'].includes(item.branch) && item.org_slug !== 'pju-geral')) {
    for (const query of [row.short_name, row.org_name]) {
      const matches = searchWorkplaces(workplaces, query);
      assert.ok(matches.length > 0 && matches.every((match) => match.path), `${row.org_slug}: "${query}"`);
    }
  }
  const pathsFor = (query: string) => searchWorkplaces(workplaces, query).map((match) => [match.workplace.id, match.path]);
  for (const query of ['TRT 2', 'trt2', 'TRT-2', 'trt 24']) {
    assert.deepEqual(pathsFor(query), [['justica-do-trabalho', '/simulacao-rapida?orgao=tst']], query);
  }
  for (const query of ['TRE-SP', 'tre sp', 'Tribunal Regional Eleitoral do Acre']) {
    assert.deepEqual(pathsFor(query), [['justica-eleitoral', '/simulacao-rapida?orgao=tse']], query);
  }
  for (const query of ['TRF-6', 'trf 3']) assert.deepEqual(pathsFor(query), [['justica-federal', '/simulacao-rapida?orgao=cjf']], query);
  assert.deepEqual(pathsFor('STM'), [['justica-militar', '/simulacao-rapida?orgao=jmu']]);
  assert.deepEqual(pathsFor('MPF'), [['mpu', '/simulacao-rapida?orgao=mpu']]);
  assert.deepEqual(pathsFor('TJDFT'), [['tjdft', '/simulacao-rapida?orgao=tjdft']]);
  assert.deepEqual(pathsFor('STJ'), [['stj', '/simulacao-rapida?orgao=stj']]);
  assert.deepEqual(pathsFor('STF'), [['stf', '/simulacao-rapida?orgao=stf']]);
  assert.deepEqual(pathsFor('CNJ'), [['demais-tribunais', '/simulacao-rapida?orgao=pju-geral']]);
  assert.deepEqual(pathsFor('analista trf-6'), [['justica-federal', '/simulacao-rapida?orgao=cjf&cargo=Analista%20Judici%C3%A1rio']]);
  assert.equal(pathsFor('analista').length, 9, 'cargo comum pede a escolha do órgão');
  assert.equal(pathsFor('regra geral').length, 1);
  for (const query of ['TJSP', 'Escrevente', 'Soldado', 'INSS', 'PF', 'PM', 'Senado', 'TCU', 'Receita Federal', 'PMESP']) {
    assert.deepEqual(pathsFor(query), [], query);
  }
});

test('o aviso de cobertura vale para os cargos, não para a cidade de Juiz de Fora', () => {
  for (const query of ['juiz', 'Juíza', 'juízes', 'juiz do trabalho', 'magistrado', 'magistradas', 'desembargadora', 'procurador', 'promotor', 'Promotora de Justiça']) {
    assert.match(workplaceSearchNotice(query) ?? '', /ficam fora da cobertura/, query);
  }
  for (const query of ['Juiz de Fora', 'juiz de fora MG', 'Juizado', 'Procuradoria da República', 'Promotoria']) {
    assert.equal(workplaceSearchNotice(query), undefined, query);
  }
});

test('a busca por estado ou cidade sede traz todos os ramos da região', async () => {
  const workplaces = buildWorkplaces(await catalog(rows));
  const regionsFor = (query: string) => searchWorkplaces(workplaces, query).map((match) => [match.workplace.id, match.region]);
  const inState = (cjm: number, trf: number, trt: string, uf: string) => [
    ['justica-militar', `${cjm}ª Circunscrição Judiciária Militar (CJM)`], ['justica-federal', `TRF-${trf}`],
    ['justica-do-trabalho', trt], ['justica-eleitoral', `TRE-${uf}`], ['mpu', undefined],
  ];
  // Estado, capital, CJM (Lei nº 8.457/1992), TRF (CJF), TRT (CLT, art. 674) e TRE.
  const states: Array<[string, string, number, number, string, string]> = [
    ['Acre', 'Rio Branco', 12, 1, 'TRT-14', 'AC'], ['Alagoas', 'Maceió', 7, 5, 'TRT-19', 'AL'],
    ['Amazonas', 'Manaus', 12, 1, 'TRT-11', 'AM'], ['Amapá', 'Macapá', 8, 1, 'TRT-8', 'AP'],
    ['Bahia', 'Salvador', 6, 1, 'TRT-5', 'BA'], ['Ceará', 'Fortaleza', 10, 5, 'TRT-7', 'CE'],
    ['Espírito Santo', 'Vitória', 1, 2, 'TRT-17', 'ES'], ['Goiás', 'Goiânia', 11, 1, 'TRT-18', 'GO'],
    ['Maranhão', 'São Luís', 8, 1, 'TRT-16', 'MA'], ['Minas Gerais', 'Belo Horizonte', 4, 6, 'TRT-3', 'MG'],
    ['Mato Grosso do Sul', 'Campo Grande', 9, 3, 'TRT-24', 'MS'], ['Mato Grosso', 'Cuiabá', 9, 1, 'TRT-23', 'MT'],
    ['Pará', 'Belém', 8, 1, 'TRT-8', 'PA'], ['Paraíba', 'João Pessoa', 7, 5, 'TRT-13', 'PB'],
    ['Pernambuco', 'Recife', 7, 5, 'TRT-6', 'PE'], ['Piauí', 'Teresina', 10, 1, 'TRT-22', 'PI'],
    ['Paraná', 'Curitiba', 5, 4, 'TRT-9', 'PR'], ['Rio de Janeiro', 'rio de janeiro', 1, 2, 'TRT-1', 'RJ'],
    ['Rio Grande do Norte', 'Natal', 7, 5, 'TRT-21', 'RN'], ['Rondônia', 'Porto Velho', 12, 1, 'TRT-14', 'RO'],
    ['Roraima', 'Boa Vista', 12, 1, 'TRT-11', 'RR'], ['Rio Grande do Sul', 'Porto Alegre', 3, 4, 'TRT-4', 'RS'],
    ['Santa Catarina', 'Florianópolis', 5, 4, 'TRT-12', 'SC'], ['Sergipe', 'Aracaju', 6, 5, 'TRT-20', 'SE'],
    ['São Paulo', 'sao paulo - sp', 2, 3, 'TRT-2 e TRT-15', 'SP'], ['Tocantins', 'Palmas', 11, 1, 'TRT-10', 'TO'],
  ];
  assert.equal(states.length, 26);
  for (const [state, capital, cjm, trf, trt, uf] of states) {
    for (const query of [state, capital, uf]) assert.deepEqual(regionsFor(query), inState(cjm, trf, trt, uf), query);
  }
  for (const query of ['Distrito Federal', 'Brasília', 'DF']) {
    assert.deepEqual(regionsFor(query).map(([id]) => id), EXPECTED.map(([id]) => id), `${query}: inclui os tribunais superiores`);
  }
  assert.deepEqual(regionsFor('Juiz de Fora'), inState(4, 6, 'TRT-3', 'MG'));
  assert.deepEqual(regionsFor('Bagé'), inState(3, 4, 'TRT-4', 'RS'));
  assert.deepEqual(regionsFor('Santa Maria'), inState(3, 4, 'TRT-4', 'RS'));
  assert.deepEqual(regionsFor('Campinas'), inState(2, 3, 'TRT-15', 'SP'));
  assert.equal(regionsFor('são pau').length, 5, 'nome incompleto');
});

test('as circunscrições militares são encontradas pelo número, pelo nome e pelo estado', async () => {
  const workplaces = buildWorkplaces(await catalog(rows));
  const found = (query: string) => searchWorkplaces(workplaces, query).map(({ workplace, region, path }) => [workplace.id, region, path]);
  const second = '2ª Circunscrição Judiciária Militar (CJM): São Paulo';
  for (const query of ['2ª CJM', '2a cjm', '2º CJM', '2 cjm', 'CJM 2', '2ª Circunscrição Judiciária Militar', '1ª Auditoria da 2ª CJM', '2ª CJM São Paulo']) {
    assert.deepEqual(found(query), [['justica-militar', second, '/simulacao-rapida?orgao=jmu']], query);
  }
  for (const query of ['CJM', 'Circunscrição Judiciária Militar', 'Auditoria Militar']) {
    assert.deepEqual(found(query), [['justica-militar', undefined, '/simulacao-rapida?orgao=jmu']], query);
  }
  for (let number = 1; number <= 12; number += 1) {
    assert.match(String(found(`${number}ª CJM`)[0]?.[1]), new RegExp(`^${number}ª Circunscrição`), `${number}ª CJM`);
  }
  assert.equal(found('12ª CJM')[0][1], '12ª Circunscrição Judiciária Militar (CJM): Amazonas, Acre, Roraima e Rondônia');
  assert.deepEqual(found('13ª CJM'), []);
  assert.deepEqual(found('Auditoria Militar em Juiz de Fora'), [['justica-militar', '4ª Circunscrição Judiciária Militar (CJM)', '/simulacao-rapida?orgao=jmu']]);
});

test('o lugar combina com o órgão e com o cargo, sem confundir outras palavras', async () => {
  const workplaces = buildWorkplaces(await catalog(rows));
  const ids = (query: string) => searchWorkplaces(workplaces, query).map((match) => match.workplace.id);
  assert.deepEqual(ids('Justiça Federal'), ['justica-federal']);
  assert.deepEqual(ids('Justiça Federal em Juiz de Fora'), ['justica-federal']);
  assert.deepEqual(ids('TRF1 Pará'), ['justica-federal']);
  assert.deepEqual(ids('TRT15 Campinas'), ['justica-do-trabalho']);
  assert.deepEqual(ids('MPF São Paulo'), ['mpu']);
  assert.deepEqual(ids('Justiça do Trabalho da Bahia'), ['justica-do-trabalho']);
  const officers = searchWorkplaces(workplaces, 'oficial de justiça São Paulo');
  assert.deepEqual(officers.map((match) => match.workplace.id), ['justica-militar', 'justica-federal', 'justica-do-trabalho', 'justica-eleitoral']);
  assert.ok(officers.every((match) => match.path?.includes('cargo=Oficial')));
  assert.deepEqual(ids('agente de segurança São Paulo'), ['justica-militar', 'justica-federal', 'justica-do-trabalho', 'justica-eleitoral', 'mpu']);
  for (const query of ['TJ SP', 'Escrevente São Paulo', 'Polícia Federal São Paulo', 'juiz São Paulo', 'cargo para']) assert.deepEqual(ids(query), [], query);
});

const text = (tree: ReactTestRenderer) => JSON.stringify(tree.toJSON());

test('a lista mostra a situação de cada ramo e o atalho para simular', async () => {
  const workplaces = buildWorkplaces(await catalog(rows));
  let tree!: ReactTestRenderer;
  await act(async () => { tree = create(<OrgBranchList workplaces={workplaces} />); });
  const hrefs = tree.root.findAllByType('a').map((link) => String(link.props.href));
  assert.deepEqual(hrefs.filter((href) => href.startsWith('/')), EXPECTED.map(([, , target]) => `/simulacao-rapida?orgao=${target}`));
  assert.equal(hrefs.filter((href) => href.startsWith('mailto:')).length, 1);
  assert.match(text(tree), /Em beta/);
  assert.match(workplaceLevelText({ level: 'general', rules: 'Normas do TSE' }).note, /Normas do TSE em preparação/);
  assert.doesNotMatch(text(tree), /TJSP|PMESP|Executivo|Legislativo|Em breve/);
  assert.match(workplaceLevelText({ level: 'general' }).note, /norma local/);
  await act(async () => { tree.unmount(); });
});

test('a busca abre o simulador pelo botão, pelo teclado e avisa quando o órgão está fora do escopo', async () => {
  const visited: string[] = [];
  let shownAll = 0;
  (globalThis as any).__routerMock = { navigate: (path: string) => visited.push(path) };
  const workplaces = buildWorkplaces(await catalog(rows));
  let tree!: ReactTestRenderer;
  await act(async () => { tree = create(<OrgFinder workplaces={workplaces} onShowAll={() => { shownAll += 1; }} />); });
  const input = () => tree.root.findByType('input');
  const type = (value: string) => act(async () => { input().props.onChange({ target: { value } }); });
  const submit = () => act(async () => { tree.root.findByType('form').props.onSubmit({ preventDefault() {} }); });
  const press = (key: string) => act(async () => { input().props.onKeyDown({ key, preventDefault() {} }); });

  await submit();
  assert.equal(shownAll, 1);

  await type('TRT 2');
  await submit();
  assert.deepEqual(visited, ['/simulacao-rapida?orgao=tst']);

  await type('analista');
  assert.equal(input().props['aria-expanded'], true);
  await submit();
  assert.equal(visited.length, 1, 'com várias opções, a pessoa escolhe');
  await press('ArrowUp');
  const active = input().props['aria-activedescendant'];
  assert.equal(tree.root.findByProps({ id: active }).props['aria-selected'], true);
  await submit();
  assert.match(visited[1], /^\/simulacao-rapida\?orgao=mpu&cargo=/);

  await press('Escape');
  assert.equal(input().props['aria-expanded'], false);

  await type('INSS');
  await submit();
  assert.equal(visited.length, 2);
  assert.match(text(tree), /Busque um órgão do Poder Judiciário da União ou do Ministério Público da União/);
  await act(async () => { tree.unmount(); });
});

test('a medição de acesso não leva parâmetros nem mede áreas pessoais', () => {
  const site = 'https://www.salariodoservidor.com.br';
  assert.equal(publicAnalyticsUrl(`${site}/comparar?a=1#token=x`), `${site}/comparar`);
  for (const path of ['/minha-area/holerites/1', '/admin/hub', '/acesso', '/login']) {
    assert.equal(publicAnalyticsUrl(`${site}${path}`), null);
  }
});
