import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { validateModules } from './validate-calculator-modules.mjs';

function fixture(t) {
    const root = mkdtempSync(join(tmpdir(), 'calculator-modules-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const put = (path, content = '') => {
        const file = join(root, path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, content);
    };
    const ui = 'src/components/Calculator';
    const engine = 'src/services/agency/engine';
    const spec = {
        id: 'novo',
        presets: ['novo'],
        steps: ['novo'],
        card: { files: [ui + '/cards/NovoCard.tsx'], entry: ui + '/PresetCardContent.tsx' },
        engine: { files: [engine + '/modules/novo.ts'], entry: engine + '/AgencyCalculationEngine.ts' },
        configuration: { layers: ['power'], files: ['supabase/migrations/20261203000000_novo.sql'] },
        state: ['src/types.ts'],
        result: ['src/services/exportService.ts'],
        rule: 'src/docs/regras/NOVO.md',
        tests: ['tests/novo.test.ts']
    };
    put('src/docs/modulos/legado.json', JSON.stringify({ files: [], presets: ['antigo'], steps: ['antigo'] }));
    put(ui + '/dynamicPayrollForm.helpers.ts', [
        "export type PredefinedRubricId = 'novo' | 'antigo';",
        "export const PRESET_CATALOG = [{ id: 'novo' }, { id: 'antigo' }];"
    ].join('\n'));
    put(ui + '/calculatorSections.ts', 'export const CALCULATOR_STEP = { antigo: 0, novo: 1 } as const;');
    put(spec.card.entry, "import { NovoCard } from './cards/NovoCard';");
    put(spec.engine.entry, "import { calculate } from './modules/novo';");
    for (const path of [...spec.card.files, ...spec.engine.files, ...spec.configuration.files,
        ...spec.state, ...spec.result, spec.rule, ...spec.tests]) put(path);
    put('PROJECT_RULES.md', '| [Novo](' + spec.rule + ') | Verba nova |');
    put('package.json', JSON.stringify({ scripts: { 'test:novo': 'node scripts/test-novo.mjs' } }));
    put('scripts/test-novo.mjs', "await server.ssrLoadModule('/tests/novo.test.ts');");
    const save = () => put('src/docs/modulos/novo.json', JSON.stringify(spec));
    return { spec, put, save, validate: () => validateModules(root) };
}

test('aceita um módulo com as camadas registradas', t => {
    const { save, validate } = fixture(t);
    save();
    assert.deepEqual(validate(), []);
});

test('detecta arquivo, verba e etapa adicionados sem registro', t => {
    const { validate } = fixture(t);
    const errors = validate().join('\n');
    assert.match(errors, /NovoCard\.tsx: declare/);
    assert.match(errors, /novo\.ts: declare/);
    assert.match(errors, /NOVO\.md: declare/);
    assert.match(errors, /presets\/novo: registre/);
    assert.match(errors, /steps\/novo: registre/);
    assert.doesNotMatch(errors, /antigo/);
});

test('rejeita camada ausente, card desconectado e regra fora do índice', t => {
    const { spec, put, save, validate } = fixture(t);
    delete spec.configuration;
    put(spec.card.entry);
    put('PROJECT_RULES.md');
    save();
    const errors = validate().join('\n');
    assert.match(errors, /configuration\.layers/);
    assert.match(errors, /card\.entry deve importar/);
    assert.match(errors, /índice de PROJECT_RULES\.md/);
});

test('aceita exceção explícita e rejeita justificativa em branco', t => {
    const { spec, save, validate } = fixture(t);
    spec.configuration = { notApplicable: 'A rubrica recebe o valor bruto já apurado, sem parâmetros legais próprios.' };
    save();
    assert.deepEqual(validate(), []);
    spec.configuration.notApplicable = ' ';
    save();
    assert.match(validate().join('\n'), /configuration\.layers/);
});

test('rejeita caminho de teste inexistente', t => {
    const { spec, save, validate } = fixture(t);
    spec.tests = ['tests/inexistente.test.ts'];
    save();
    assert.match(validate().join('\n'), /tests deve apontar para um arquivo existente/);
});

test('rejeita teste com runner não registrado no package.json', t => {
    const { put, save, validate } = fixture(t);
    put('package.json', '{}');
    save();
    assert.match(validate().join('\n'), /novo\.test\.ts deve ter um script/);
});
