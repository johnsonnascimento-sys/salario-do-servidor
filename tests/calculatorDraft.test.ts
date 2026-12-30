import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE, type CalculatorState } from '../src/types';
import { buildDraftState, isDraftFrom, readCalculatorDraft, saveCalculatorDraft } from '../src/utils/calculatorDraft';
import { CALCULATED_STATE_KEYS, hydrateCalculatorState, PERSISTED_CALCULATED_INPUT_KEYS } from '../src/utils/calculatorState';
import { clearCalculatorDraftFromOtherAccount, clearPrivateCalculatorData, draftAccountMark, nextTabDraftSeq } from '../src/utils/privateSessionStorage';
import { isQuickDraftFrom, readQuickSimulationDraft, saveQuickSimulationDraft } from '../src/utils/quickSimulationDraft';

const CHAVE = 'sds_calculator_tab_draft_v1';
const CHAVE_RAPIDA = 'sds_quick_simulation_tab_draft_v1';
const CONTA_A = '14000000-0000-4000-8000-000000000001';
const CONTA_B = '14000000-0000-4000-8000-000000000002';

/** Armazenamento de mentira: um da aba e um do site, com chaves que não podem ser tocadas. */
function comArmazenamento(acao: (aba: Map<string, string>, site: Map<string, string>) => void, bloqueado = false) {
    const armazem = (dados: Map<string, string>) => ({
        getItem: (chave: string) => dados.get(chave) ?? null,
        setItem: (chave: string, valor: string) => { if (bloqueado) throw new Error('bloqueado'); dados.set(chave, valor); },
        removeItem: (chave: string) => { dados.delete(chave); },
    });
    const aba = new Map<string, string>();
    const site = new Map([['sb-conta-auth-token', 'sessão'], ['theme', 'dark'], ['calculator_draft_state_v1', '{}']]);
    const anterior = Object.getOwnPropertyDescriptor(globalThis, 'window');
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { sessionStorage: armazem(aba), localStorage: armazem(site) } });
    try { acao(aba, site); } finally {
        if (anterior) Object.defineProperty(globalThis, 'window', anterior); else Reflect.deleteProperty(globalThis, 'window');
    }
}

const preenchido = {
    ...INITIAL_STATE,
    nome: 'SEGREDO nome', lotacao: 'SEGREDO lotação', observacoes: 'SEGREDO nota', diariasMotivo: 'SEGREDO motivo',
    dadosBancarios: { banco: 'SEGREDO', agencia: 'SEGREDO', conta: 'SEGREDO' },
    cargo: 'analista', padrao: 'C13', mesRef: 'MARÇO', anoRef: 2026, regimePrev: 'rpc', regimePrevConfirmacao: 'confirmado',
    dependentes: 2, ferias1_3: 1234.56, liquido: 99999, totalBruto: 88888,
    rubricasExtras: [{ id: 'r1', descricao: 'Quintos', valor: 500, tipo: 'C', fundamentoDeducaoEA: 'SEGREDO processo', pensionOptionReference: 'SEGREDO opção' }],
    pensionRetroEntries: [{ id: 'p1', competencia: '2026-01', modo: 'manual', justificativa: 'SEGREDO justificativa' }],
    geccEntries: [{ id: 'g1', activityId: 'aula', educationLevelId: 'superior', contestReference: 'SEGREDO edital' }],
    occupationalPayEntries: [{ id: 'o1', exclusionReference: 'SEGREDO laudo', funprespOptionReference: 'SEGREDO termo' }],
    irEaContext: { ajustes: [{ descricao: 'Honorários', valor: 10, fundamento: 'SEGREDO documento' }] },
} as unknown as CalculatorState;

const rascunho = (extra = {}) => ({ slug: 'tst', step: 3, account: null, entryKey: 'k1', state: buildDraftState(preenchido), ...extra });

test('o rascunho leva o preenchimento e deixa de fora notas, documentos, identificação e resultados', () => {
    const estado = buildDraftState(preenchido);
    assert.doesNotMatch(JSON.stringify(estado), /SEGREDO/);
    for (const chave of CALCULATED_STATE_KEYS) {
        if (!(PERSISTED_CALCULATED_INPUT_KEYS as readonly string[]).includes(chave)) assert.equal(chave in estado, false, chave);
    }
    const reaberto = hydrateCalculatorState(JSON.parse(JSON.stringify(estado)));
    for (const campo of ['cargo', 'padrao', 'mesRef', 'anoRef', 'regimePrev', 'regimePrevConfirmacao', 'dependentes', 'ferias1_3'] as const) {
        assert.equal(reaberto[campo], preenchido[campo], campo);
    }
    assert.equal(reaberto.rubricasExtras[0].descricao, 'Quintos');
    assert.equal(reaberto.rubricasExtras[0].valor, 500);
    assert.equal(reaberto.nome, INITIAL_STATE.nome);
    assert.equal(reaberto.observacoes, INITIAL_STATE.observacoes);
    assert.equal(preenchido.nome, 'SEGREDO nome', 'o estado da tela não muda');
});

test('guarda só na aba e ignora conteúdo quebrado ou de outra versão', () => {
    comArmazenamento((aba, site) => {
        const antes = new Map(site);
        assert.equal(saveCalculatorDraft(rascunho()), true);
        assert.equal(readCalculatorDraft()?.step, 3);
        assert.deepEqual(site, antes);
        for (const invalido of ['{', 'null', '{"version":2}', '{"version":1,"slug":"tst","step":-1,"state":{}}', '{"version":1,"slug":"tst","step":1,"state":null}']) {
            aba.set(CHAVE, invalido);
            assert.equal(readCalculatorDraft(), null, invalido);
        }
    });
});

test('navegador que bloqueia: não guarda, não quebra e informa', () => {
    comArmazenamento(aba => {
        assert.equal(saveCalculatorDraft(rascunho()), false);
        assert.equal(aba.size, 0);
    }, true);
    assert.equal(saveCalculatorDraft(rascunho()), false, 'sem janela');
    assert.equal(readCalculatorDraft(), null);
    clearPrivateCalculatorData();
});

test('só volta para a mesma conta, ou para o visitante que acabou de pedir para entrar', () => {
    const [a, b] = [draftAccountMark(CONTA_A), draftAccountMark(CONTA_B)];
    assert.notEqual(a, b);
    assert.equal(draftAccountMark(null), null);
    assert.equal(CONTA_A.includes(a!), false);
    const de = (extra: object) => ({ version: 1 as const, ...rascunho(extra) });
    assert.equal(isDraftFrom(de({ account: a }), a), true);
    assert.equal(isDraftFrom(de({ account: a }), b), false);
    assert.equal(isDraftFrom(de({ account: a }), null), false);
    assert.equal(isDraftFrom(de({ account: a, loginRequestedAt: Date.now() }), b), false);
    assert.equal(isDraftFrom(de({}), null), true);
    assert.equal(isDraftFrom(de({}), a), false);
    assert.equal(isDraftFrom(de({ loginRequestedAt: Date.now() - 60_000 }), a), true);
    assert.equal(isDraftFrom(de({ loginRequestedAt: Date.now() - 31 * 60_000 }), a), false);
});

test('saída, expiração e troca de conta apagam o rascunho e preservam a sessão e o tema', () => {
    comArmazenamento((aba, site) => {
        saveCalculatorDraft(rascunho({ account: draftAccountMark(CONTA_A) }));
        clearCalculatorDraftFromOtherAccount(CONTA_A);
        assert.equal(aba.has(CHAVE), true);
        clearCalculatorDraftFromOtherAccount(CONTA_B);
        assert.equal(aba.has(CHAVE), false);

        saveCalculatorDraft(rascunho({ account: draftAccountMark(CONTA_A) }));
        clearCalculatorDraftFromOtherAccount(null);
        assert.equal(aba.has(CHAVE), false);

        saveCalculatorDraft(rascunho());
        clearCalculatorDraftFromOtherAccount(CONTA_A);
        assert.equal(aba.has(CHAVE), true, 'o de visitante espera a decisão da calculadora');
        clearPrivateCalculatorData();
        assert.equal(aba.size, 0);
        assert.deepEqual([...site.keys()], ['sb-conta-auth-token', 'theme']);
    });
});

const rascunhoRapido = (extra = {}) => ({
    account: null,
    slug: 'tst',
    reference: { year: '2026', month: '12' },
    wanted: { cargo: 'analista', padrao: 'C13', funcao: '0', gratEspecificaTipo: '0' as const },
    dependents: '0',
    regimePrev: 'antigo' as const,
    ...extra,
});

test('rascunho da rápida guarda só na aba, valida formato, gera seq crescente e isola por conta', () => {
    const [a, b] = [draftAccountMark(CONTA_A), draftAccountMark(CONTA_B)];
    comArmazenamento((aba, site) => {
        const antes = new Map(site);
        assert.equal(nextTabDraftSeq(), 1);
        assert.equal(saveQuickSimulationDraft(rascunhoRapido({ account: a, linkedAdvancedSlug: 'tst' })), true);
        const lido = readQuickSimulationDraft();
        assert.ok(lido);
        assert.equal(lido.seq, 1);
        assert.equal(lido.linkedAdvancedSlug, 'tst');
        assert.equal(saveCalculatorDraft(rascunho({ account: a })), true);
        assert.equal(readCalculatorDraft()?.seq, 2);
        assert.equal(saveQuickSimulationDraft(rascunhoRapido({ account: a })), true);
        assert.equal(readQuickSimulationDraft()?.seq, 3);
        assert.deepEqual(site, antes);

        assert.equal(isQuickDraftFrom(readQuickSimulationDraft()!, a), true);
        assert.equal(isQuickDraftFrom(readQuickSimulationDraft()!, b), false);
        assert.equal(isQuickDraftFrom(readQuickSimulationDraft()!, null), false);

        clearCalculatorDraftFromOtherAccount(CONTA_A);
        assert.equal(aba.has(CHAVE_RAPIDA), true);
        assert.equal(aba.has(CHAVE), true);

        clearCalculatorDraftFromOtherAccount(CONTA_B);
        assert.equal(aba.has(CHAVE_RAPIDA), false);
        assert.equal(aba.has(CHAVE), false);

        saveQuickSimulationDraft(rascunhoRapido({ account: a }));
        saveCalculatorDraft(rascunho({ account: a }));
        clearPrivateCalculatorData();
        assert.equal(aba.size, 0);

        for (const invalido of ['{', 'null', '{"version":2}', '{"version":1,"account":null,"seq":-1,"slug":"tst","reference":{"year":"2026","month":"12"},"wanted":{},"dependents":"0","regimePrev":"antigo"}']) {
            aba.set(CHAVE_RAPIDA, invalido);
            assert.equal(readQuickSimulationDraft(), null, invalido);
        }
    });

    comArmazenamento(aba => {
        assert.equal(saveQuickSimulationDraft(rascunhoRapido()), false);
        assert.equal(aba.size, 0);
    }, true);
    assert.equal(saveQuickSimulationDraft(rascunhoRapido()), false, 'sem janela');
    assert.equal(readQuickSimulationDraft(), null);
});
