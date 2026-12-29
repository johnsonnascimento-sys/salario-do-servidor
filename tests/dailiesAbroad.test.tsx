import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import React from 'react';
import { PGlite } from '@electric-sql/pglite';
import { act, create, type ReactTestInstance } from 'react-test-renderer';
import { DailiesCard } from '../src/components/Calculator/cards/DailiesCard';
import { buildDailiesGrossLines } from '../src/components/Calculator/presetGrossLinesDailies';
import { styles } from '../src/components/Calculator/styles';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { calculateDailies } from '../src/services/agency/engine/modules/dailiesCalculations';
import { mapDailiesAbroad } from '../src/services/config/mapDailiesAbroad';
import { INITIAL_STATE, type CalculatorState, type CourtConfig, type DailiesConfig } from '../src/types';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';
import { sanitizeStateForOrgSwitch } from '../src/utils/orgSwitchSanitizer';

const migration = readFileSync(new URL('../supabase/migrations/20261230230000_dailies_abroad.sql', import.meta.url), 'utf8');
const cardMigration = readFileSync(new URL('../supabase/migrations/20261230240000_dailies_card.sql', import.meta.url), 'utf8');
const seeded = JSON.parse(migration.split('$json$')[1]);
const moves = JSON.parse(cardMigration.split('$json$')[1]);
/** Tabela do exterior depois das duas migrations. */
const rules = Object.fromEntries(Object.entries<any>(seeded).map(([org, value]) => [org, { ...value,
    notices: value.notices.filter((notice: string) => notice !== moves[org].from), [moves[org].key]: moves[org].text }]));
const money = (value: number) => Math.round(value * 100) / 100;

/** Regras nacionais de cada órgão, no que interessa à viagem. */
const national: Record<string, Partial<DailiesConfig>> = {
    jmu: { normProfile: 'stm', rates: { cj: 880.17, analista: 806.82, tecnico: 660.13 }, embarkationAdditional: { completo: 586.78, metade: 293.39 },
        derivedFromMinister: { enabled: true, ministerPerDiem: 1466.95, ratesPercentages: { cj: .6, juiz: .95, analista: .55, tecnico: .45 }, embarkationPercentageFull: .4, embarkationPercentageHalf: .2, assistancePercentage: .8, fullTimeAccompanimentPercentage: .9 } },
    cjf: { normProfile: 'cjf', embarkationMode: 'segments', rates: { cj: 850.04, analista: 850.04, tecnico: 695.49, fc5: 695.49 }, embarkationAdditional: { completo: 680, metade: 340 }, embarkationLabel: 'Adicional de transporte',
        derivedFromMinister: { enabled: false, ministerPerDiem: 1545.53, ratesPercentages: { desembargador: .95, juiz_titular: .9025 }, embarkationPercentageFull: .44, assistancePercentage: .8, fullTimeAccompanimentPercentage: .9 } },
    tst: { embarkationMode: 'segments', rates: { cj: 850.04, analista: 850.04, tecnico: 695.49 }, embarkationAdditional: { completo: 680.03, metade: 340.02 },
        rateReductions: [{ id: 'outras_localidades', label: 'Destino no país', factor: .8 }, { id: 'mais_de_7_dias', label: 'Mais de 7 dias', factor: .6, serverOnly: true }] },
    mpu: { normProfile: 'mpu', rates: { analista: 763.6, tecnico: 624.76, cc5: 1468.25 }, embarkationAdditional: { completo: 463.66, metade: 231.83 },
        derivedFromMinister: { enabled: false, ministerPerDiem: 1545.53, ratesPercentages: { pgr: 1 }, embarkationPercentageFull: .3, assistancePercentage: .6, fullTimeAccompanimentPercentage: .8 } },
};
const court = (org: string): CourtConfig => ({
    orgSlug: org, bases: { salario: { analista: { A1: 6000 } }, funcoes: {} }, values: {},
    payrollRules: { transportWorkdays: 22, transportDiscountRate: .06 }, careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
    dailies: { externalGloss: { hospedagem: .5, alimentacao: 0, transporte: 0 }, ldoCap: { enabled: true, perDiemLimit: 1153.37 },
        discountRules: { foodDivisor: 22, transportDivisor: 22, excludeWeekendsAndHolidays: true, holidays: [] },
        ...national[org], abroad: mapDailiesAbroad(rules[org]) },
} as unknown as CourtConfig);
const state = (patch: Partial<CalculatorState>): CalculatorState => ({ ...INITIAL_STATE, cargo: 'analista', padrao: 'A1', funcao: '0', auxAlimentacao: 0, ...patch });
const run = (org: string, patch: Partial<CalculatorState>) => calculateDailies(mapStateToAgencyParams(state(patch), org, court(org)));
const trip = (dias: number, cotacao?: number) => ({ ativo: true, dias, ...(cotacao ? { cotacao } : {}) });

test('exterior: valor diário por cargo em cada órgão', async () => {
    const expected: Array<[string, string, string, number]> = [
        ['jmu', 'analista', '0', 527.67], ['jmu', 'analista', 'fc5', 527.67], ['jmu', 'tecnico', '0', 431.73], ['jmu', 'tecnico', 'cj3', 575.64],
        ['cjf', 'analista', 'fc5', 527.67], ['cjf', 'tecnico', 'fc5', 431.73], ['cjf', 'tecnico', 'cj3', 527.67], ['cjf', 'juiz_titular', '0', 865.86],
        ['tst', 'analista', '0', 527.67], ['tst', 'tecnico', '0', 431.73], ['tst', 'juiz_titular', '0', 863.46],
        ['mpu', 'analista', '0', 527.67], ['mpu', 'tecnico', '0', 431.73], ['mpu', 'analista', 'cc5', 911.43], ['mpu', 'tecnico', 'cc2', 527.67],
    ];
    for (const [org, cargo, funcao, rate] of expected) {
        assert.equal((await run(org, { cargo, funcao, diariasExterior: trip(1, 5) })).exterior!.valorUnitarioUsd, rate, `${org} ${cargo} ${funcao}`);
    }
});

test('exterior: percentuais da norma sobre US$ 959,40 conferem com a tabela gravada', () => {
    const share: Record<string, Record<string, number>> = {
        jmu: { cj: .6, juiz: .95, analista: .55, tecnico: .45 }, cjf: { desembargador: .95, juiz: .9025, analista: .55, tecnico: .45, fc6: .45 },
        tst: { desembargador: .95, juiz: .9, cj: .55, tecnico: .45, fc1: .45 }, mpu: { pgr: 1, cc7: .95, procurador_republica: .9025, cc4: .55, fc3: .45 },
    };
    for (const [org, rates] of Object.entries(share)) for (const [key, value] of Object.entries(rates)) assert.equal(rules[org].rates[key], money(959.4 * value), `${org} ${key}`);
});

test('exterior: dias inteiros, sem limite da LDO; adicional na moeda da norma', async () => {
    const jmu = await run('jmu', { diariasExterior: trip(5, 5.4321), diariasEmbarque: 'completo' });
    assert.equal(jmu.exterior!.diariasUsd, 2638.35);
    assert.equal(jmu.exterior!.embarqueUsd, 383.76);
    assert.equal(jmu.bruto, money(money(2638.35 * 5.4321) + money(383.76 * 5.4321)));
    assert.equal(jmu.valor, jmu.bruto);
    assert.equal(jmu.corteLdo, 0);

    const legs = ['afastamento_origem', 'afastamento_destino', 'retorno_origem', 'retorno_destino'];
    const cjf = await run('cjf', { diariasExterior: trip(2, 5), diariasTrechosTransporte: legs, diariasEmbarque: 'completo' });
    assert.equal(cjf.bruto, money(2 * 527.67 * 5 + 680));
    assert.equal(cjf.exterior!.totalUsd, 1055.34);
    for (const org of ['tst', 'mpu']) {
        assert.equal((await run(org, { diariasExterior: trip(2, 5), diariasTrechosTransporte: legs, diariasEmbarque: 'completo' })).bruto, 5276.7, org);
    }
});

test('exterior: sem cotação, mostra dólar e não soma nada em reais', async () => {
    const result = await run('cjf', { diariasExterior: { ...trip(3), diasDescAlimentacao: 3 }, auxAlimentacao: 2200, diariasQtd: 1, diariasEmbarque: 'completo' });
    assert.equal(result.exterior!.totalUsd, 1583.01);
    assert.equal(result.exterior!.totalBrl, 0);
    assert.equal(result.bruto, 850.04, 'só a diária nacional');
    assert.equal(result.descAlim, 0);
});

test('exterior: dias no Brasil seguem a regra nacional e somam no total', async () => {
    const result = await run('cjf', { diariasExterior: { ...trip(4, 5), diasDescAlimentacao: 4 }, diariasQtd: 1, diariasDiasDescontoAlimentacao: 1,
        auxAlimentacao: 2200, auxAlimentacaoModo: 'manual', diariasDescontarAlimentacao: true, diariasExtHospedagem: true } as Partial<CalculatorState>);
    assert.equal(result.bruto, money(850.04 + 4 * 527.67 * 5));
    assert.equal(result.glosa, money(425.02 + 2 * 527.67 * 5));
    assert.equal(result.descAlim, 500);
    assert.equal(result.valor, money(result.bruto - result.glosa - 500));
});

test('exterior: o total fecha com as linhas, sem sobra de centavo', async () => {
    const result = await run('cjf', { cargo: 'tecnico', diariasExterior: trip(5, 5.45), diariasQtd: 1, diariasExtHospedagem: true });
    assert.equal(result.bruto, 12460.13);
    assert.equal(result.glosa, 6230.1);
    assert.equal(result.valor, 6230.03);
});

test('exterior: benefícios fornecidos, reduções, equipe e autoridade assistida', async () => {
    const mpu = await run('mpu', { diariasExterior: trip(2, 5), diariasExtHospedagem: true, diariasExtAlimentacao: true });
    assert.equal(mpu.exterior!.glosaUsd, 527.67, 'no MPU nunca passa da metade');
    const jmu = await run('jmu', { diariasExterior: trip(1, 5), diariasExtHospedagem: true });
    assert.equal(jmu.exterior!.glosaUsd, money(527.67 * .55));
    const tst = async (id: string) => (await run('tst', { diariasExterior: trip(1, 5), diariasReducoes: [id] })).exterior!.valorUnitarioUsd;
    assert.equal(await tst('outras_localidades'), 527.67);
    assert.equal(await tst('mais_de_7_dias'), 316.6);
    assert.equal((await run('jmu', { cargo: 'tecnico', diariasExterior: trip(1, 5), diariasEquipeTrabalho: true, diariasEquipeTrabalhoMaiorCargo: 'analista' })).exterior!.valorUnitarioUsd, 527.67);
    const assisted = { diariasExterior: trip(1, 5), diariasAssessoramentoMagistrado: true };
    assert.equal((await run('jmu', { ...assisted, diariasAutoridadeAssistida: 'ministro_stm' })).exterior!.valorUnitarioUsd, 767.52);
    assert.equal((await run('cjf', { ...assisted, diariasAutoridadeAssistida: 'juiz_federal', diariasAcompanhamentoIntegral: true })).exterior!.valorUnitarioUsd, money(865.86 * .9));
    assert.equal((await run('mpu', { ...assisted, diariasAutoridadeAssistida: 'pgr_subprocurador' })).exterior!.valorUnitarioUsd, 575.64);
});

test('exterior: quem vem de fora com FC usa a tabela; sem valor na norma, fica pendente', async () => {
    const external = { cargo: 'analista', funcao: 'fc5', diariasExterior: trip(1, 5), commissionProfile: { kind: 'external' } } as unknown as Partial<CalculatorState>;
    assert.equal((await run('cjf', external)).exterior!.valorUnitarioUsd, 431.73);
    await assert.rejects(run('jmu', external), /não traz o valor da diária no exterior/);
});

test('sem tabela no órgão, o lançamento é ignorado e removido na troca', async () => {
    const config = court('jmu');
    config.dailies!.abroad = undefined;
    const patch = { diariasExterior: trip(3, 5), diariasQtd: 2 };
    const result = await calculateDailies(mapStateToAgencyParams(state(patch), 'jmu', config));
    assert.equal(result.exterior, undefined);
    assert.equal(result.bruto, 1613.64);
    assert.equal(sanitizeStateForOrgSwitch(state(patch), config).nextState.diariasExterior, undefined);
    assert.deepEqual(sanitizeStateForOrgSwitch(state(patch), court('cjf')).nextState.diariasExterior, patch.diariasExterior);
    assert.equal(mapDailiesAbroad({ ...rules.jmu, source: '' }), undefined);
});

test('exterior: linhas do resultado somam o total, e o holerite salvo guarda só o lançamento', async () => {
    const raw = state({ diariasExterior: trip(2, 5), diariasQtd: 1, diariasEmbarque: 'completo' });
    const result = await calculateDailies(mapStateToAgencyParams(raw, 'jmu', court('jmu')));
    const done = { ...raw, diariasBruto: result.bruto, diariasValorTotal: result.valor, diariasExteriorMemory: result.exterior };
    const credits = buildCalculatorResultRows(done, court('jmu'), 'jmu').dailiesResultRows.filter(row => row.type === 'C');
    assert.deepEqual(credits.map(row => money(row.value)), [806.82, 5276.7, 1918.8]);
    assert.match(credits[1].label, /DIÁRIAS NO EXTERIOR \(US\$\s*1\.055,34\)/);
    const lines = buildDailiesGrossLines(done, court('jmu'));
    assert.equal(money(lines[0].value + lines[1].value + lines[2].value), result.bruto);
    const saved = stripCalculatedFieldsFromCalculatorState(done);
    assert.ok(!('diariasExteriorMemory' in saved));
    assert.deepEqual(hydrateCalculatorState(saved).diariasExterior, raw.diariasExterior);
    assert.equal(hydrateCalculatorState({ diariasExterior: { ativo: false, dias: 3 } } as any).diariasExterior, undefined);
    assert.deepEqual(hydrateCalculatorState({ diariasExterior: { ativo: true, dias: -3, cotacao: 'x' } } as any).diariasExterior, { ativo: true });
});

const textOf = (node: ReactTestInstance): string => node.children.map(child => typeof child === 'string' ? child : textOf(child)).join('');
const labels = (root: ReactTestInstance) => root.findAllByType('label').map(textOf);
const render = (org: string, patch: Partial<CalculatorState>, config = court(org), memory?: any) => {
    const patches: any[] = [];
    let tree!: ReturnType<typeof create>;
    const raw = state(patch);
    act(() => { tree = create(<DailiesCard state={{ ...raw, diariasExteriorMemory: memory }} inputState={raw} update={(...item: any[]) => patches.push(item)}
        styles={styles} courtConfig={config} calculationReady competenciaReferencia="12/2026" />); });
    return { root: tree.root, patches };
};

test('card: escolha Nacional/Internacional só com tabela cadastrada', () => {
    const without = court('jmu');
    without.dailies!.abroad = undefined;
    assert.ok(!labels(render('jmu', {}, without).root).includes('Internacional'));

    const { root, patches } = render('jmu', { diariasQtd: 3, diariasModoDesconto: 'periodo', diariasDataInicio: '2026-12-01' });
    assert.ok(!labels(root).includes('Dias no exterior'));
    act(() => root.findAllByType('label').find(node => textOf(node) === 'Internacional')!.findByType('input').props.onChange());
    const last = Object.fromEntries(patches);
    assert.deepEqual(last.diariasExterior, { ativo: true });
    assert.equal(last.diariasModoDesconto, 'manual');
    assert.equal(last.diariasQtd, 0);
    assert.equal(last.diariasDataInicio, '');
});

test('card: viagem internacional pede dias e cotação e mostra dólar e avisos', async () => {
    const patch = { diariasExterior: trip(2) };
    const memory = (await run('mpu', patch)).exterior;
    const { root, patches } = render('mpu', patch, court('mpu'), memory);
    const shown = textOf(root);
    for (const label of ['Dias no exterior', 'Cotação do dólar (R$)', 'Dias úteis no exterior', 'Dormi no Brasil, fora da sede, na ida ou na volta']) assert.ok(labels(root).includes(label), label);
    assert.ok(!labels(root).includes('Saída'));
    assert.ok(!labels(root).includes('Diárias no Brasil'), 'só aparece quando a pessoa dormiu no Brasil');
    assert.match(shown, /Informe a cotação/);
    assert.match(shown, /2 dias no exterior × US\$\s*527,67US\$\s*1\.055,34/);
    assert.match(shown, /Total das diáriasUS\$\s*1\.055,34/);
    assert.match(shown, /não diz se, na viagem ao exterior/);
    const id = root.findAllByType('label').find(node => textOf(node) === 'Cotação do dólar (R$)')!.props.htmlFor;
    act(() => root.find(node => typeof node.type === 'string' && node.props.id === id).props.onChange({ target: { value: '5.43' } }));
    assert.deepEqual(patches.at(-1), ['diariasExterior', { ativo: true, dias: 2, cotacao: 5.43 }]);
});

test('migration: só acrescenta a tabela do exterior, repete sem efeito e recusa valor diferente', async () => {
    const db = new PGlite();
    try {
        await db.exec(`CREATE TABLE public.org_config (org_slug text PRIMARY KEY, configuration jsonb);
            CREATE TABLE public.normative_acts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), revision int NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(), document jsonb);
            INSERT INTO normative_acts (document) VALUES ('{"issuer": "CSJT", "kind": "Resolução", "number": "124", "year": "2013", "applications": [{"id": "a"}]}');
            INSERT INTO org_config SELECT slug, '{"x": 1, "dailies_rules": {"enabled": true}}' FROM unnest(ARRAY['jmu', 'cjf', 'mpu', 'pju-geral']) slug;`);
        await db.exec(migration);
        const rows = async () => Object.fromEntries((await db.query<any>('SELECT * FROM org_config')).rows.map(row => [row.org_slug, row.configuration]));
        const first = await rows();
        for (const org of ['jmu', 'cjf', 'mpu']) assert.deepEqual(first[org], { x: 1, dailies_rules: { enabled: true, abroad: seeded[org] } }, org);
        assert.deepEqual(first['pju-geral'], { x: 1, dailies_rules: { enabled: true } });
        const acts = async () => (await db.query<any>('SELECT revision, document FROM normative_acts ORDER BY id')).rows;
        const registered = await acts();
        assert.equal(registered.length, 4);
        const csjt = registered.find(row => row.document.issuer === 'CSJT');
        assert.equal(csjt.revision, 2);
        assert.deepEqual(csjt.document.applications.map((item: any) => item.org ?? item.id), ['a', 'tst']);
        await db.exec(migration);
        assert.deepEqual(await rows(), first);
        assert.deepEqual(await acts(), registered);
        await db.exec(`UPDATE org_config SET configuration = jsonb_set(configuration, '{dailies_rules,abroad,minister_per_diem}', '1') WHERE org_slug = 'cjf'`);
        await assert.rejects(db.exec(migration), /diferente do esperado/);
        await db.exec('ROLLBACK');
        assert.equal((await rows()).cjf.dailies_rules.abroad.minister_per_diem, 1);
    } finally {
        await db.close();
    }
});

test('card: cada pergunta aparece uma vez, no Brasil e no exterior', () => {
    for (const org of ['jmu', 'cjf', 'tst', 'mpu']) for (const patch of [
        { diariasExterior: { ...trip(3, 5), diasDescAlimentacao: 2 }, diariasQtd: 1 }, { diariasQtd: 2 },
        { diariasModoDesconto: 'periodo' as const, diariasDataInicio: '2026-12-14', diariasDataFim: '2026-12-16' }]) {
        const all = labels(render(org, patch).root);
        assert.deepEqual(all.filter((label, index) => all.indexOf(label) !== index), [], org);
    }
});

test('card: na JMU, o desconto no exterior só entra a pedido, com o aviso da norma', () => {
    const { root, patches } = render('jmu', { diariasExterior: trip(3, 5) });
    assert.ok(!labels(root).includes('Dias úteis no exterior'));
    assert.match(textOf(root), /Confirme com o STM antes de marcar/);
    act(() => root.findAllByType('label').find(node => textOf(node) === 'Descontar também nos dias no exterior')!.findByType('input').props.onChange({ target: { checked: true } }));
    const id = root.findAllByType('label').find(node => textOf(node) === 'Dias úteis no exterior')!.props.htmlFor;
    act(() => root.find(node => typeof node.type === 'string' && node.props.id === id).props.onChange({ target: { value: '2' } }));
    assert.deepEqual(patches.at(-1), ['diariasExterior', { ativo: true, dias: 3, cotacao: 5, diasDescAlimentacao: 2, diasDescTransporte: 2 }]);
});

test('migration do card: CJF reduz só por hospedagem; avisos mudam de lugar; repete sem efeito e recusa valor diferente', async () => {
    const db = new PGlite();
    try {
        await db.exec(`CREATE TABLE public.org_config (org_slug text PRIMARY KEY, configuration jsonb);
            CREATE TABLE public.normative_acts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), revision int NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(), document jsonb);
            INSERT INTO org_config SELECT slug, '{"dailies_rules": {"external_gloss": {"hospedagem": 0.5, "transporte": 0.25}}}' FROM unnest(ARRAY['jmu', 'cjf', 'tst', 'mpu', 'pju-geral']) slug;`);
        await db.exec(migration);
        await db.exec(cardMigration);
        const rows = async () => Object.fromEntries((await db.query<any>('SELECT * FROM org_config')).rows.map(row => [row.org_slug, row.configuration.dailies_rules]));
        const first = await rows();
        assert.deepEqual(first.cjf.external_gloss, { hospedagem: 0.5, alimentacao: 0, transporte: 0 });
        assert.deepEqual(first['pju-geral'], { external_gloss: { hospedagem: 0.5, transporte: 0.25 } });
        for (const org of ['jmu', 'cjf', 'tst', 'mpu']) assert.deepEqual(first[org].abroad, rules[org], org);
        const act340 = async () => (await db.query<any>(`SELECT revision, document FROM normative_acts WHERE document->>'number' = '340'`)).rows[0];
        const registered = await act340();
        assert.equal(registered.revision, 2);
        assert.equal(registered.document.applications.length, 2);
        await db.exec(cardMigration);
        assert.deepEqual(await rows(), first);
        assert.deepEqual(await act340(), registered);
        await db.exec(`UPDATE org_config SET configuration = jsonb_set(configuration, '{dailies_rules,external_gloss,hospedagem}', '0.4') WHERE org_slug = 'cjf'`);
        await assert.rejects(db.exec(cardMigration), /external_gloss diferente do esperado/);
        await db.exec('ROLLBACK');
    } finally {
        await db.close();
    }
});
