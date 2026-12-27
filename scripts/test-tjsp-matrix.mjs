/** A matriz do TJSP acompanha o dicionário, e o dicionário passa na validação. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MATRIX_PATH, buildMatrix } from './generate-tjsp-matrix.mjs';

const { validation, rendered } = buildMatrix();
assert.deepEqual(validation.errors, []);
assert.equal(readFileSync(MATRIX_PATH, 'utf8').replace(/\r\n/g, '\n'), rendered, 'Rode: npm run tjsp:matrix');
console.log('Matriz do TJSP: OK');
