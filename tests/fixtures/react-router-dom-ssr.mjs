// Vite's SSR runner cannot infer the named re-exports of react-router-dom's
// CommonJS entry. Use the real Node-loaded package, not a router mock.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const { Link, MemoryRouter } = require('react-router-dom');
