/** Cadastro do TJSP em banco limpo (PGlite): só acrescenta, reaplicar não muda e o simulador abre em beta. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { uuid_ossp } from '@electric-sql/pglite/contrib/uuid_ossp';
import { createServer } from 'vite';
import { installationMigrations } from './prepare-supabase-install.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/^\uFEFF/, '');
const sheet = JSON.parse(read('supabase/catalogs/estadual/tjsp.json'));
const tables = JSON.parse(read('src/docs/tjsp/TABELAS_OFICIAIS.json'));
// Só até a última migration do TJSP: as seguintes mudam outros órgãos e, depois, arquivam o TJSP.
const installed = [...installationMigrations()];
const migrations = installed.slice(0, installed.findLastIndex(([file]) => file.includes('tjsp')) + 1);
const firstTjsp = migrations.findIndex(([file]) => file.includes('tjsp'));
assert.ok(firstTjsp > 0, 'Migrations do TJSP ausentes.');
const tjspMigrations = migrations.slice(firstTjsp).filter(([file]) => file.includes('tjsp'));

const database = new PGlite({ extensions: { pgcrypto, uuid_ossp } });
await database.exec(read('tests/fixtures/supabase-bootstrap.sql'));
const [[, baseline], ...pending] = migrations;
await database.exec(`BEGIN;\n${baseline}\nCOMMIT;`);
for (const [, sql] of pending.slice(0, firstTjsp - 1)) await database.exec(sql);

const rows = async (sql, params) => (await database.query(sql, params)).rows;
const others = async () => ({
  global: await rows('SELECT config_key, config_value, valid_from, valid_to FROM global_config ORDER BY config_key, valid_from'),
  power: await rows("SELECT power_name, config_key, config_value, valid_from, valid_to FROM power_config WHERE power_name <> 'JUDICIARIO_SP' ORDER BY power_name, config_key, valid_from"),
  org: await rows("SELECT org_slug, power_name, status, configuration, display_order FROM org_config WHERE org_slug <> 'tjsp' ORDER BY org_slug"),
});
const acts = () => rows('SELECT id, revision, document FROM normative_acts ORDER BY id');
const everything = async () => ({
  ...(await others()),
  tjspPower: await rows("SELECT config_key, config_value, valid_from, valid_to FROM power_config WHERE power_name = 'JUDICIARIO_SP' ORDER BY config_key"),
  tjspOrg: await rows("SELECT * FROM org_config WHERE org_slug = 'tjsp'"),
  acts: await acts(),
});

const beforeOthers = await others();
const beforeActs = await acts();
let actsBeforeReview;
for (const [file, sql] of pending.slice(firstTjsp - 1)) {
  if (file.includes('tjsp_normative_review')) actsBeforeReview = await acts();
  await database.exec(sql);
}
const afterFirst = await everything();

// Nada muda nos outros órgãos.
assert.deepEqual(await others(), beforeOthers);
for (const previous of beforeActs) {
  const current = afterFirst.acts.find(act => act.id === previous.id);
  const { applications, ...document } = current.document;
  const { applications: previousApplications, ...previousDocument } = previous.document;
  assert.deepEqual(document, previousDocument);
  assert.deepEqual(applications.filter(item => item.org !== 'tjsp'), previousApplications.filter(item => item.org !== 'tjsp'));
}

// Reaplicar não muda nada.
for (const [, sql] of tjspMigrations) await database.exec(sql);
assert.deepEqual(await everything(), afterFirst);

// A correção da revisão só troca o valor antigo: o que foi editado no painel fica.
const revision = tjspMigrations.find(([file]) => file.includes('tjsp_revisao_corrections'))[1];
const editConfig = (key, from, to) => database.query(
  "UPDATE power_config SET config_value = replace(config_value::text, $2, $3)::jsonb WHERE power_name = 'JUDICIARIO_SP' AND config_key = $1", [key, from, to]);
const revised = async () => {
  const value = Object.fromEntries((await rows("SELECT config_key, config_value FROM power_config WHERE power_name = 'JUDICIARIO_SP'")).map(row => [row.config_key, row.config_value]));
  return {
    education: value.state_civil_positions.versions[0].positions.filter(item => /^(auxiliar|oficial)_de_gabinete/.test(item.id)).map(item => item.required_education),
    spprev: ['gdac', 'pesquisador', 'estenotipista', 'insalubridade'].map(id => value.state_civil_payroll_rules.rubrics.find(item => item.id === id).bases.spprev),
  };
};
assert.deepEqual(await revised(), { education: ['medio', 'medio'], spprev: Array(4).fill('option_off') });
await editConfig('state_civil_positions', '"required_education": "medio"', '"required_education": "fundamental"');
await editConfig('state_civil_payroll_rules', '"spprev": "option_off"', '"spprev": "pending"');
await database.exec(revision);
assert.deepEqual(await revised(), { education: ['fundamental', 'fundamental'], spprev: Array(4).fill('pending') });
for (const row of afterFirst.tjspPower) {
  await database.query("UPDATE power_config SET config_value = $2::jsonb WHERE power_name = 'JUDICIARIO_SP' AND config_key = $1", [row.config_key, JSON.stringify(row.config_value)]);
}
assert.deepEqual(await everything(), afterFirst);

// Órgão igual à ficha versionada, menos o estado: a ficha já está arquivada.
const [org] = afterFirst.tjspOrg;
for (const [field, value] of Object.entries(sheet)) if (field !== 'status') assert.deepEqual(org[field], value, `org_config.${field}`);
assert.equal(sheet.status, 'archived');
assert.equal(org.status, 'beta');

// Abrir em beta não troca a descrição editada no painel nem rebaixa quem já passou de beta.
const publish = tjspMigrations.find(([file]) => file.includes('tjsp_publish_beta'))[1];
const orgAfter = async (status, description) => {
  await database.query("UPDATE org_config SET status = $1, description = $2 WHERE org_slug = 'tjsp'", [status, description]);
  await database.exec(publish);
  return (await rows("SELECT status, description FROM org_config WHERE org_slug = 'tjsp'"))[0];
};
assert.deepEqual(await orgAfter('coming_soon', 'Texto do painel'), { status: 'beta', description: 'Texto do painel' });
assert.deepEqual(await orgAfter('active', 'Texto do painel'), { status: 'active', description: 'Texto do painel' });
await database.query("UPDATE org_config SET status = $1, description = $2, updated_at = $3 WHERE org_slug = 'tjsp'", [org.status, org.description, org.updated_at]);

// Padrões por referência e grau iguais à transcrição oficial.
const power = Object.fromEntries(afterFirst.tjspPower.map(row => [row.config_key, row.config_value]));
assert.deepEqual(Object.keys(power).sort(), ['abate_teto_activation', 'abate_teto_rules', 'adjustment_schedule', 'career_catalog', 'constitutional_ceiling_subcap',
  'payroll_rules', 'remuneration_model', 'salary_bases', 'state_civil_payroll_rules', 'state_civil_positions']);
const referenceKey = (scale, reference) => scale === 'efetivos_30h' ? `${reference}J-CE` : `${reference}-${scale === 'comissao' ? 'CC' : 'CE'}`;
const expectedBases = {};
for (const [scale, references] of Object.entries(tables.escalas)) {
  for (const [reference, grades] of Object.entries(references)) expectedBases[referenceKey(scale, reference)] = grades;
}
assert.deepEqual(power.salary_bases, expectedBases);
assert.deepEqual(Object.keys(power.career_catalog.cargo_labels).sort(), Object.keys(expectedBases).sort());
for (const position of tables.cargos_efetivos) {
  for (const [grade, parcels] of Object.entries(position.graus)) {
    assert.equal(power.salary_bases[referenceKey(position.escala, position.referencia)][grade], parcels.padrao);
  }
}
for (const position of tables.cargos_comissao) {
  for (const [level, parcels] of Object.entries(position.niveis)) {
    assert.equal(power.salary_bases[referenceKey('comissao', position.referencia)][level], parcels.padrao);
  }
}

// Cargos e regras: a configuração do banco limpo recompõe todos os totais oficiais.
const rules = power.state_civil_payroll_rules;
const [{ positions }] = power.state_civil_positions.versions;
const cents = value => Math.round(value * 100);
const reference1A = cents(power.salary_bases[rules.reference_salary.reference][rules.reference_salary.grade]);
const shareOf1A = percent => Math.floor(reference1A * Math.round(percent * 10) / 1000);
const officialRows = [...tables.cargos_efetivos, ...tables.cargos_comissao];
let recomposed = 0;
for (const official of officialRows) {
  const position = positions.find(item => item.id === official.id.replace(/_gabinete$/, ''));
  assert.ok(position, `Cargo ausente: ${official.id}`);
  const place = position.workplaces[official.lotacao];
  const fixed = place.fixed_amount === undefined ? shareOf1A(place.fixed_percent) : cents(place.fixed_amount);
  const steps = Object.entries(official.graus ?? official.niveis);
  assert.equal(cents(place.official_total_a), cents(steps[0][1].total_oficial), official.id);
  for (const [step, parcels] of steps) {
    const base = cents(power.salary_bases[position.reference][step]);
    const retej = Math.round(base * Math.round((position.retej_percent ?? 0) * 100) / 10000);
    assert.equal(base + shareOf1A(place.gj_percent) + fixed + retej, cents(parcels.total_oficial), `${official.id} ${step}`);
    recomposed += 1;
  }
}
assert.equal(positions.reduce((total, item) => total + Object.keys(item.workplaces).length, 0), officialRows.length);

// Faixas da SPPREV pela UFESP e UFESP igual à da PMESP.
const [military] = await rows("SELECT config_value FROM power_config WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL");
assert.deepEqual(rules.reference_unit, military.config_value.reference_unit);
for (const version of rules.pension.versions) {
  const unit = rules.reference_unit.versions.find(item => item.valid_from <= version.valid_from && item.valid_to >= version.valid_to);
  for (const bracket of version.brackets.filter(item => item.ufesp_units)) {
    assert.equal(Math.round(bracket.ufesp_units * unit.value * 100), cents(bracket.up_to));
  }
}

// Referências internas existem.
const ids = new Set(positions.map(item => item.id));
const rubricIds = new Set(rules.rubrics.map(item => item.id));
assert.equal(rubricIds.size, rules.rubrics.length);
for (const id of [...rules.representation.versions[0].eligible_position_ids, ...rules.warrant_reimbursement.eligible_position_ids,
  ...rules.permanence_allowance.versions[0].restricted_position_ids,
  ...rules.gratifications.versions[0].items.flatMap(item => item.eligible_position_ids ?? [])]) assert.ok(ids.has(id), id);
for (const item of rules.gratifications.versions[0].items) assert.ok(rubricIds.has(item.id), item.id);

// Abate-teto: desligado, com todas as verbas na matriz. Só soma ao mês a verba que a rubrica marca como sujeita ao teto.
const { rubrics: ceiling } = power.abate_teto_rules.versions[0];
assert.ok(power.abate_teto_activation.versions.every(item => item.enabled === false));
assert.deepEqual(Object.keys(ceiling).sort(), [...rubricIds].sort());
for (const { id, bases } of rules.rubrics) assert.equal(ceiling[id].kind === 'monthly', bases.ceiling === 'yes', `abate_teto_rules.${id}`);
for (const id of ['decimo_terceiro', 'terco_ferias']) assert.equal(ceiling[id].kind, 'separate', id);

// O dicionário prevalece: o afirmado entra, o negado não entra por padrão e o não confirmado leva aviso.
const dictionary = JSON.parse(read('src/docs/tjsp/DICIONARIO_RUBRICAS.json'));
const baseNames = { aq: 'qualification', ats: 'service_time', sextaParte: 'sixth_part', spprev: 'spprev', iamspe: 'iamspe',
  irrf: 'irrf', decimoTerceiro: 'thirteenth', tercoFerias: 'vacation', teto: 'ceiling' };
const rubricFor = {
  PADRAO: 'padrao', GJ_CARGO_EFETIVO: 'gj', PARCELA_FIXA_TABELA: 'parcela_fixa', DIFERENCA_GABINETE: 'diferenca_gabinete',
  RETEJ: 'retej', DECIMOS_INCORPORADOS: 'decimos', DIFERENCA_CARGO_COMISSAO: 'diferenca_comissao', GDAC: 'gdac',
  PESQUISADOR: 'pesquisador', ESTENOTIPISTA: 'estenotipista', REPRESENTACAO_GABINETE: 'representacao', REPRESENTACAO_INCORPORADA: 'representacao_incorporada',
  AQ_PERMANENTE: 'aq_permanente', AQ_NAO_INCORPORADO: 'aq_nao_incorporado', AQ_JUDICIAL_INCORPORADO: 'aq_incorporado',
  AQ_JUDICIAL_NAO_INCORPORADO: 'aq_nao_incorporado', ATS_PERMANENTE: 'quinquenio_permanente',
  ATS_NAO_INCORPORADO: 'quinquenio_nao_incorporado', SEXTA_PARTE_PERMANENTE: 'sexta_permanente',
  SEXTA_PARTE_NAO_INCORPORADA: 'sexta_nao_incorporada', INSALUBRIDADE: 'insalubridade', SUBSTITUICAO: 'substituicao', DESIGNACAO: 'designacao',
  ABONO_PERMANENCIA: 'abono_permanencia', AUXILIO_ALIMENTACAO: 'alimentacao', AUXILIO_TRANSPORTE: 'transporte',
  AUXILIO_SAUDE: 'saude', AUXILIO_CRECHE: 'creche', AUXILIO_FILHO_DEFICIENCIA: 'filho_deficiencia',
  PECUNIA_LICENCA_PREMIO_FERIAS: 'pecunia', DILIGENCIAS_OFICIAL: 'diligencias',
};
const divergences = [];
for (const entry of dictionary.rubrics) {
  const key = entry.identificacao.id;
  if (['DECIMO_TERCEIRO', 'TERCO_FERIAS'].includes(key)) continue; // eventos calculados, não parcelas do mês
  const rubric = rules.rubrics.find(item => item.id === rubricFor[key]);
  assert.ok(rubric, `Rubrica sem configuração: ${key}`);
  for (const [name, { status }] of Object.entries(entry.incidencias)) {
    const base = baseNames[name];
    const value = rubric.bases[base];
    const flagged = Boolean(rubric.pending?.[base]);
    const agrees = status.startsWith('afi') ? ['yes', 'average'].includes(value)
      : status.startsWith('neg') ? ['no', 'option_off'].includes(value)
        : status.startsWith('con') ? value !== 'no' || flagged
          : flagged;
    if (!agrees) divergences.push(`${rubric.id}.${base}: dicionário '${status}', configuração '${value}'`);
  }
}
assert.deepEqual(divergences, []);

// Fichas normativas: escopo 'tjsp' aceito pela RPC, situação conforme a conferência e evidência que existe no repositório.
const [{ definition }] = await rows("SELECT pg_get_functiondef('public.admin_save_normative_act(uuid,integer,jsonb)'::regprocedure) AS definition");
assert.match(definition, /'pmesp', 'tjsp'\)/);
const links = afterFirst.acts.flatMap(act => act.document.applications.filter(item => item.org === 'tjsp'));
const linkStatus = Object.fromEntries(['implemented', 'review', 'update'].map(status => [status, links.filter(item => item.status === status).length]));
assert.deepEqual(linkStatus, { implemented: 53, review: 40, update: 9 });
assert.equal(new Set(links.map(item => item.id)).size, links.length);
const configAt = path => path.split('.').reduce((value, key) => value?.[key], power);
for (const link of links) {
  assert.equal(Boolean(link.evidence), link.status === 'implemented', link.subject);
  // Regra com pendência que muda o valor não é Implementada; a que não está calculada diz o que falta.
  if (link.status === 'implemented') {
    const evidence = link.evidence.split('; ');
    assert.ok(evidence.some(item => item.startsWith('tests/')), link.subject);
    for (const item of evidence) {
      if (item.startsWith('power_config ')) assert.ok(configAt(item.slice(13)) !== undefined, `${link.subject}: ${item}`);
      else assert.ok(existsSync(new URL(`../${item}`, import.meta.url)), `${link.subject}: ${item}`);
    }
  }
  if (link.status === 'update') assert.match(link.impact, /não calcula|só calcula/, link.subject);
  for (const date of [link.from, link.to]) assert.match(date, /^(\d{4}-\d{2}-\d{2})?$/, link.subject);
}
const findAct = (list, kind, number, year) => list.find(({ document }) => document.kind === kind && document.number === number && document.year === year);
const repealed = findAct(afterFirst.acts, 'Lei', '12.237', '2006');
assert.equal(repealed.document.validTo, '2018-09-17');
assert.deepEqual(findAct(afterFirst.acts, 'Lei Complementar', '1.273', '2015').document.relations,
  [{ kind: 'repeals', targetId: repealed.id, applicationId: '*', provision: 'Art. 4º', from: '2018-09-18' }]);

// Todo ato do TJSP passa pelas travas do painel.
const withLinks = afterFirst.acts.filter(act => act.document.applications.some(item => item.org === 'tjsp'));
await database.exec(`BEGIN;
  CREATE OR REPLACE FUNCTION public.is_admin_user() RETURNS boolean LANGUAGE sql AS 'SELECT true';
  SELECT set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-000000000001"}', true);`);
for (const act of withLinks) await database.query('SELECT public.admin_save_normative_act($1, $2, $3::jsonb)', [act.id, act.revision, JSON.stringify(act.document)]);
await database.exec('ROLLBACK');

// O que foi editado no painel antes da migration da revisão fica; o resto do mesmo ato é corrigido.
const normativeReview = tjspMigrations.find(([file]) => file.includes('tjsp_normative_review'))[1];
const restore = act => database.query('UPDATE normative_acts SET document = $2::jsonb, revision = $3 WHERE id = $1', [act.id, JSON.stringify(act.document), act.revision]);
const edited = structuredClone(findAct(actsBeforeReview, 'Lei Complementar', '1.217', '2013'));
Object.assign(edited.document, { notes: 'Nota do painel' });
edited.document.applications[0].rule = 'Regra do painel';
await restore(edited);
await database.exec(normativeReview);
const kept = findAct(await acts(), 'Lei Complementar', '1.217', '2013').document;
const corrected = findAct(afterFirst.acts, 'Lei Complementar', '1.217', '2013');
assert.deepEqual(kept.applications, [edited.document.applications[0], ...corrected.document.applications.slice(1)]);
assert.deepEqual({ ...kept, applications: [] }, { ...corrected.document, notes: 'Nota do painel', applications: [] });
await restore(corrected);
assert.deepEqual(await everything(), afterFirst);
const thirteenthLaw = afterFirst.acts.find(act => act.document.number === '644' && act.document.year === '1989');
assert.deepEqual([...new Set(thirteenthLaw.document.applications.map(item => item.org))].sort(), ['pmesp', 'tjsp']);

// Configuração efetiva: o simulador não abre; a camada de poder é válida para quando abrir.
const tableRows = {
  org_config: await rows('SELECT * FROM org_config'),
  global_config: await rows('SELECT * FROM global_config WHERE valid_to IS NULL'),
  power_config: await rows('SELECT * FROM power_config WHERE valid_to IS NULL'),
};
globalThis.__tjspTables = tableRows;
const server = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom',
  plugins: [{
    name: 'tjsp-supabase-stub', enforce: 'pre',
    resolveId: source => source.includes('lib/supabase') ? '\0tjsp-client' : undefined,
    load: id => id === '\0tjsp-client' ? `
      const query = (table, filters = []) => {
        const data = () => globalThis.__tjspTables[table].filter(row => filters.every(([key, value]) => row[key] === value));
        const api = {
          select: () => api,
          eq: (key, value) => query(table, [...filters, [key, value]]),
          is: (key, value) => query(table, [...filters, [key, value]]),
          maybeSingle: async () => ({ data: data()[0] ?? null, error: null }),
          then: resolve => resolve({ data: data(), error: null }),
        };
        return api;
      };
      export const supabase = { from: table => query(table) };` : undefined,
  }],
});
try {
  const { ConfigService, OrgComingSoonError } = await server.ssrLoadModule('/src/services/config/ConfigService.ts');
  // Em beta, o simulador abre com o abate-teto desligado. Em preparação, não abria.
  const opened = await new ConfigService().getEffectiveConfig('tjsp');
  assert.equal(opened.org_slug, 'tjsp');
  assert.deepEqual(opened.state_civil_payroll_rules, power.state_civil_payroll_rules);
  assert.deepEqual(opened.abate_teto_activation.versions.map(version => version.enabled), [false]);
  tableRows.org_config = tableRows.org_config.map(row => row.org_slug === 'tjsp' ? { ...row, status: 'coming_soon' } : row);
  await assert.rejects(new ConfigService().getEffectiveConfig('tjsp'), OrgComingSoonError);

  const { validateDeclarativePayrollConfig } = await server.ssrLoadModule('/src/services/admin/remunerationConfigValidation.ts');
  for (const key of ['remuneration_model', 'constitutional_ceiling_subcap', 'abate_teto_rules', 'abate_teto_activation', 'state_civil_positions', 'state_civil_payroll_rules']) {
    validateDeclarativePayrollConfig(key, power[key]);
  }
  const broken = (key, change) => {
    const copy = structuredClone(power[key]);
    change(copy);
    assert.throws(() => validateDeclarativePayrollConfig(key, copy));
  };
  broken('state_civil_positions', value => value.versions[0].positions.push(value.versions[0].positions[0]));
  broken('state_civil_positions', value => { value.versions[0].source = 'sem fonte'; });
  broken('state_civil_payroll_rules', value => { value.health_contribution.versions[0].member.base = -1; });
  broken('state_civil_payroll_rules', value => { value.pension.versions.push({ ...value.pension.versions[0] }); });
  broken('state_civil_payroll_rules', value => { value.rubrics[0].bases.irrf = 'talvez'; });
  broken('state_civil_payroll_rules', value => { value.cents_rounding.pending_id = 'T-99'; });
  const { stateCivilEffectiveConfig } = await server.ssrLoadModule('/tests/fixtures/stateCivilConfig.ts');
  const fixture = stateCivilEffectiveConfig(read);
  for (const key of Object.keys(power)) assert.deepEqual(fixture[key], power[key], `fixture.${key}`);
  const { resolveEffectiveConstitutionalCeiling } = await server.ssrLoadModule('/src/services/config/constitutionalCeiling.ts');
  const reference = { versions: [{ valid_from: '2025-01-01', valid_to: null, amount: 46366.19, source: 'https://example.org' }] };
  assert.equal(resolveEffectiveConstitutionalCeiling(reference, power.constitutional_ceiling_subcap, 2026, 12).amount, 41845.49);
  const { mapEffectiveConfigToCourtConfig } = await server.ssrLoadModule('/src/services/config/mapEffectiveConfig.ts');
  const court = mapEffectiveConfigToCourtConfig({ ...power, org_slug: 'tjsp', org_name: sheet.org_name, power_name: sheet.power_name });
  assert.equal(court.bases.salario['5-CE'].A, 1968.34);
  assert.deepEqual(court.stateCivilPayroll, { rules, positions: power.state_civil_positions });
  const otherCourt = mapEffectiveConfigToCourtConfig({ ...power, state_civil_payroll_rules: undefined, state_civil_positions: undefined,
    org_slug: 'outro', org_name: 'Outro', power_name: 'PJU' });
  assert.ok(!('stateCivilPayroll' in otherCourt));
} finally {
  delete globalThis.__tjspTables;
  await server.close();
  await database.close();
}
console.log(`Cadastro do TJSP: órgão ${org.status}, ${Object.keys(expectedBases).length} referências, ${positions.length} cargos, ${recomposed} totais recompostos, ${links.length} vínculos (${linkStatus.implemented} implementados, ${linkStatus.review} a conferir e ${linkStatus.update} a atualizar) e outros órgãos sem mudança.`);
