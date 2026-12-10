import { writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import * as vite from 'vite';

const executed = new Set();

export async function createServer(...args) {
    const server = await vite.createServer(...args);
    const loadModule = server.ssrLoadModule.bind(server);
    server.ssrLoadModule = async (id, ...options) => {
        const result = await loadModule(id, ...options);
        const file = id.match(/^\/tests\/([^/]+\.test\.tsx?)$/)?.[1];
        if (file) executed.add(file);
        return result;
    };
    return server;
}

// Delegate all other Vite exports to the real module.
export * from 'vite';
registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === 'vite' && context.parentURL !== import.meta.url &&
            !context.parentURL?.includes('/node_modules/')) {
            return { url: import.meta.url, shortCircuit: true };
        }
        return nextResolve(specifier, context);
    },
});

process.once('exit', () => {
    writeFileSync(process.env.TEST_ALL_REPORT, JSON.stringify([...executed]));
});
