import fs from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const testsDir = path.resolve(root, 'tests');
const scriptsDir = path.resolve(root, 'scripts');

const testFiles = fs
    .readdirSync(testsDir)
    .filter((name) => /\.test\.(ts|tsx)$/.test(name))
    .sort();

const runnerByTest = new Map();
for (const scriptName of fs.readdirSync(scriptsDir)) {
    if (!/^test-.*\.mjs$/.test(scriptName) || scriptName === 'test-all.mjs') continue;
    const content = fs.readFileSync(path.join(scriptsDir, scriptName), 'utf8');
    for (const file of testFiles) {
        if (content.includes(`/tests/${file}`)) {
            if (!runnerByTest.has(file)) runnerByTest.set(file, scriptName);
        }
    }
}

const env = {
    ...process.env,
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL || 'https://example.supabase.co',
    VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_test_fixture',
};

const executed = new Set();
const failed = [];
const ranRunners = new Set();
const reportDir = fs.mkdtempSync(path.join(tmpdir(), 'test-all-'));
const reportPath = path.join(reportDir, 'executed.json');
function run(args) {
    fs.rmSync(reportPath, { force: true });
    const result = spawnSync(process.execPath, ['--import', './scripts/record-test-execution.mjs', ...args], {
        stdio: 'inherit',
        cwd: root,
        env: { ...env, TEST_ALL_REPORT: reportPath },
    });
    if (fs.existsSync(reportPath)) {
        for (const file of JSON.parse(fs.readFileSync(reportPath, 'utf8'))) executed.add(file);
    }
    return result;
}

try {
    for (const file of testFiles) {
        const runner = runnerByTest.get(file);
        let result;
        if (runner) {
            if (ranRunners.has(runner)) continue;
            ranRunners.add(runner);
            result = run([path.join('scripts', runner)]);
        } else {
            const code = `import { createServer } from 'vite';
    const server = await createServer({
        configFile: false,
        ssr: { noExternal: ['file-saver'] },
        resolve: { alias: ${JSON.stringify(file === 'pjuHubAndOrgSwitch.test.ts' ? [{ find: 'react-router-dom', replacement: path.join(testsDir, 'fixtures', 'react-router-dom-ssr.mjs') }] : [])} },
        server: { middlewareMode: true, hmr: false },
        appType: 'custom',
    });
    try {
        await server.ssrLoadModule(${JSON.stringify(`/tests/${file}`)});
    } finally {
        await server.close();
    }
    `;
            result = run(['--input-type=module', '-e', code]);
        }
        if (result.status !== 0) {
            failed.push(runner ?? file);
        }
    }
} finally {
    fs.rmSync(reportDir, { recursive: true, force: true });
}

const missing = testFiles.filter(file => !executed.has(file));
console.log(`\n=== test:all summary ===`);
console.log(`Executed ${testFiles.length - missing.length}/${testFiles.length} test files in tests/`);
if (failed.length || missing.length) {
    if (failed.length) console.error(`Failed: ${failed.join(', ')}`);
    if (missing.length) console.error(`Not executed: ${missing.join(', ')}`);
    process.exit(1);
}
console.log('All test files passed.');
