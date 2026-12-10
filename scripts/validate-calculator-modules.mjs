import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const registry = 'src/docs/modulos';
const ui = 'src/components/Calculator';
const engine = 'src/services/agency/engine';
const rules = 'src/docs/regras';
const managed = [
    [ui + '/cards', /\.tsx?$/],
    [engine + '/modules', /\.tsx?$/],
    [rules, /\.md$/],
];

function walk(rootDir, dir) {
    return readdirSync(join(rootDir, dir), { withFileTypes: true }).flatMap(item => {
        const path = dir + '/' + item.name;
        return item.isDirectory() ? walk(rootDir, path) : item.isFile() ? [path] : [];
    });
}

function nodes(rootNode, predicate) {
    const matches = [];
    function visit(node) {
        if (predicate(node)) matches.push(node);
        ts.forEachChild(node, visit);
    }
    visit(rootNode);
    return matches;
}

const stringValue = node => node && ts.isStringLiteral(node) ? node.text : undefined;
const isText = value => typeof value === 'string' && value.trim().length > 0;
const repoPath = value => isText(value) && value.split('/').every(part => part &&
    part !== '.' && part !== '..' && !/[:\\\0]/.test(part));

export function validateModules(rootDir = root) {
    const errors = [];
    const read = path => readFileSync(join(rootDir, path), 'utf8');
    const source = path => ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true);
    const testScripts = JSON.parse(read('package.json')).scripts ?? {};
    const registeredTests = new Set();
    for (const [name, command] of Object.entries(testScripts)) {
        if (!name.startsWith('test:') || typeof command !== 'string') continue;
        for (const segment of command.split('&&')) {
            const path = segment.trim().match(/^node\s+(?:--test\s+)?((?:tests|scripts)\/[\w./-]+)(?:\s|$)/)?.[1];
            if (!repoPath(path) || !existsSync(join(rootDir, path))) continue;
            registeredTests.add(path);
            if (!/^scripts\/test-.+\.[cm]?js$/.test(path)) continue;
            for (const call of nodes(source(path), node => ts.isCallExpression(node) &&
                ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'ssrLoadModule')) {
                const target = stringValue(call.arguments[0]);
                if (target?.startsWith('/tests/')) registeredTests.add(target.slice(1));
            }
        }
    }
    const baseline = JSON.parse(read(registry + '/legado.json'));
    const indexedRules = read('PROJECT_RULES.md');
    const helper = source(ui + '/dynamicPayrollForm.helpers.ts');
    const stepsSource = source(ui + '/calculatorSections.ts');
    const presetType = nodes(helper, node => ts.isTypeAliasDeclaration(node) &&
        node.name.text === 'PredefinedRubricId')[0];
    const catalog = nodes(helper, node => ts.isVariableDeclaration(node) && node.name.getText() === 'PRESET_CATALOG')[0];
    const steps = nodes(stepsSource, node => ts.isVariableDeclaration(node) &&
        node.name.getText() === 'CALCULATOR_STEP')[0]?.initializer;
    if (!presetType || !catalog?.initializer || !steps) {
        return ['Estrutura do catálogo ou das etapas mudou. Atualize o verificador de módulos.'];
    }

    const presets = [
        ...nodes(presetType.type, ts.isLiteralTypeNode).map(node => stringValue(node.literal)),
        ...nodes(catalog.initializer, node => ts.isPropertyAssignment(node) && node.name.getText() === 'id')
            .map(node => stringValue(node.initializer))
    ];
    const stepIds = nodes(steps, ts.isPropertyAssignment).map(node => node.name.getText());
    if (presets.some(id => !id)) errors.push('Os IDs das verbas devem ser literais de texto.');

    const covered = {
        files: new Set(baseline.files),
        presets: new Set(baseline.presets),
        steps: new Set(baseline.steps),
    };
    const registered = { presets: new Set(), steps: new Set() };

    for (const name of readdirSync(join(rootDir, registry))) {
        if (!name.endsWith('.json') || name === 'legado.json') continue;
        const file = registry + '/' + name;
        const fail = message => errors.push(file + ': ' + message);
        let spec;
        try {
            spec = JSON.parse(read(file));
        } catch (error) {
            fail('JSON inválido. ' + error.message);
            continue;
        }
        if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
            fail('O registro deve ser um objeto.');
            continue;
        }

        if (!/^[a-z][a-z0-9_-]*$/.test(spec.id ?? '') || name !== spec.id + '.json') {
            fail('Use o ID estável do módulo como nome do arquivo JSON.');
        }

        function checkPath(path, label, pattern) {
            if (!repoPath(path) || !pattern.test(path) || !existsSync(join(rootDir, path)) ||
                !readdirSync(join(rootDir, posix.dirname(path)), { withFileTypes: true })
                    .some(item => item.isFile() && item.name === posix.basename(path))) {
                fail(label + ' deve apontar para um arquivo existente no local esperado: ' + JSON.stringify(path));
                return false;
            }
            return true;
        }

        function checkList(value, label, pattern) {
            if (!Array.isArray(value) || value.length === 0) {
                fail('Informe pelo menos um arquivo em ' + label + '.');
                return [];
            }
            return value.filter(path => checkPath(path, label, pattern));
        }

        function checkIntegration(layer, entryPattern, componentPattern) {
            const value = spec[layer];
            if (isText(value?.notApplicable)) {
                if (value.files !== undefined || value.entry !== undefined) fail(layer + ': escolha arquivos ou justificativa.');
                return;
            }
            const files = checkList(value?.files, layer + '.files', componentPattern);
            if (!checkPath(value?.entry, layer + '.entry', entryPattern)) return;
            const imports = ts.preProcessFile(read(value.entry), true).importedFiles
                .map(item => item.fileName)
                .filter(path => path.startsWith('.'))
                .map(path => posix.join(posix.dirname(value.entry), path));
            if (!files.some(path => path === value.entry ||
                imports.includes(path) || imports.includes(path.replace(/\.tsx?$/, '')))) {
                fail(layer + '.entry deve importar pelo menos um arquivo declarado ou ser a própria implementação compartilhada.');
                return;
            }
            files.forEach(path => covered.files.add(path));
        }

        checkIntegration('card', /^src\/(?:components\/Calculator|pages)\/.+\.tsx$/,
            /^src\/components\/Calculator\/.+\.tsx$/);
        checkIntegration('engine', /^src\/services\/agency\/engine\/.+\.ts$/,
            /^src\/services\/agency\/engine\/.+\.ts$/);

        for (const [key, known] of [['presets', presets], ['steps', stepIds]]) {
            if (!Array.isArray(spec[key])) {
                fail(key + ' deve ser uma lista (vazia quando não se aplica).');
                continue;
            }
            for (const id of spec[key]) {
                if (!isText(id) || !known.includes(id) || registered[key].has(id)) {
                    fail('ID inexistente ou duplicado em ' + key + ': ' + JSON.stringify(id));
                    continue;
                }
                registered[key].add(id);
                covered[key].add(id);
            }
        }

        if (isText(spec.configuration?.notApplicable)) {
            if (spec.configuration.files !== undefined || spec.configuration.layers !== undefined) {
                fail('configuration: escolha arquivos e camadas ou justificativa.');
            }
        } else {
            const layers = spec.configuration?.layers;
            if (!Array.isArray(layers) || !layers.length ||
                layers.some(layer => !['global', 'power', 'org'].includes(layer))) {
                fail('Informe as camadas aplicáveis em configuration.layers (global, power ou org).');
            }
            checkList(spec.configuration?.files, 'configuration.files',
                /^(?:src\/(?:services|types)\/.+\.ts|supabase\/(?:migrations|seeds)\/.+\.(?:sql|json))$/);
        }

        for (const layer of ['state', 'result']) {
            checkList(spec[layer], layer, /^src\/.+\.tsx?$/);
        }
        for (const path of checkList(spec.tests, 'tests', /^(?:tests\/.+\.test\.tsx?|scripts\/test-.+\.[cm]?js)$/)) {
            if (!registeredTests.has(path)) fail(path + ' deve ter um script de teste registrado em package.json.');
        }

        if (checkPath(spec.rule, 'rule', /^src\/docs\/regras\/[^/]+\.md$/)) {
            if (!indexedRules.includes('](' + spec.rule + ')')) {
                fail('Inclua a página de regra no índice de PROJECT_RULES.md: ' + spec.rule);
            } else {
                covered.files.add(spec.rule);
            }
        }
    }

    for (const [dir, pattern] of managed) {
        for (const path of walk(rootDir, dir).filter(path => pattern.test(path))) {
            if (!covered.files.has(path)) errors.push(path + ': declare o arquivo no registro do módulo.');
        }
    }
    for (const [key, values] of [['presets', presets], ['steps', stepIds]]) {
        for (const id of new Set(values.filter(Boolean))) {
            if (!covered[key].has(id)) errors.push(key + '/' + id + ': registre este ID no módulo correspondente.');
        }
    }
    return errors;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    const errors = validateModules();
    if (errors.length) {
        console.error(errors.join('\n'));
        process.exitCode = 1;
    } else {
        console.log('Padrão dos módulos da calculadora: OK.');
    }
}
