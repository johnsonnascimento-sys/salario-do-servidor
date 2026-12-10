import fs from 'node:fs';
import path from 'node:path';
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
    VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV4YW1wbGUiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTYwMDAwMDAwMCwiZXhwIjoxOTAwMDAwMDAwfQ.example',
};

const executed = [];
const failed = [];
const ranRunners = new Set();

for (const file of testFiles) {
    const runner = runnerByTest.get(file);
    let result;
    if (runner) {
        if (ranRunners.has(runner)) {
            executed.push(file);
            continue;
        }
        ranRunners.add(runner);
        result = spawnSync(process.execPath, [path.join('scripts', runner)], {
            stdio: 'inherit',
            cwd: root,
            env,
        });
    } else {
        const code = `import { createServer } from 'vite';
const server = await createServer({
    configFile: false,
    ssr: { noExternal: ['file-saver', 'react-router-dom'] },
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
});
try {
    await server.ssrLoadModule(${JSON.stringify(`/tests/${file}`)});
} finally {
    await server.close();
}
`;
        result = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
            stdio: 'inherit',
            cwd: root,
            env,
        });
    }
    executed.push(file);
    if (result.status !== 0) {
        failed.push(file);
    }
}

console.log(`\n=== test:all summary ===`);
console.log(`Executed ${executed.length}/${testFiles.length} test files in tests/`);
if (failed.length > 0) {
    console.error(`Failed (${failed.length}): ${failed.join(', ')}`);
    process.exit(1);
}
console.log('All test files passed.');
