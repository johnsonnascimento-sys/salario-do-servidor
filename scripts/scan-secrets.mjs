#!/usr/bin/env node
/**
 * Varredura estática de segredos e padrões inseguros em arquivos rastreados no Git.
 * Nunca imprime o conteúdo literal encontrado — apenas arquivo, linha e identificador da regra.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const BINARY_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.pdf', '.woff', '.woff2', '.ttf', '.eot',
]);

const SKIP_FILES = new Set([
  'package-lock.json',
  'scripts/scan-secrets.mjs',
]);

const PLACEHOLDER_DB_URI_RE = /:\/\/(user|postgres|usuario):?(pass|senha|password)?@(host|localhost|127\.0\.0\.1|<[^>]+>)/i;

const RULES = [
  {
    id: 'postgres-uri-with-credentials',
    description: 'URI PostgreSQL com credenciais literais',
    test(line) {
      const match = line.match(/postgres(?:ql)?:\/\/[^:\s'"`<>]+:[^@\s'"`<>]+@[^\s'"`]+/i);
      if (!match) return false;
      return !PLACEHOLDER_DB_URI_RE.test(match[0]);
    },
  },
  {
    id: 'private-key-header',
    description: 'Cabeçalho de chave privada',
    test(line) {
      return /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(line);
    },
  },
  {
    id: 'literal-jwt-token',
    description: 'Token JWT literal no código/repositório',
    test(line) {
      return /eyJhbGci[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(line);
    },
  },
  {
    id: 'insecure-tls-flag',
    description: 'Flag rejectUnauthorized: false fora da documentação e testes de regra',
    test(line, filePath) {
      const normalized = filePath.replace(/\\/g, '/');
      if (normalized.endsWith('.md')) return false;
      if (normalized.startsWith('scripts/test-p') && normalized.endsWith('-security.mjs')) return false;
      return /rejectUnauthorized\s*:\s*false/.test(line);
    },
  },
  {
    id: 'client-gemini-key-exposure',
    description: 'Exposição de GEMINI_API_KEY em vite.config.ts ou código de src/',
    test(line, filePath) {
      const normalized = filePath.replace(/\\/g, '/');
      if (normalized.endsWith('.md') || normalized.startsWith('src/docs/')) return false;
      if (normalized !== 'vite.config.ts' && !normalized.startsWith('src/')) return false;
      return /GEMINI_API_KEY/.test(line);
    },
  },
];

function listTrackedFiles() {
  const output = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
  return output.split('\0').filter(Boolean);
}

const findings = [];
for (const relPath of listTrackedFiles()) {
  const normalized = relPath.replace(/\\/g, '/');
  if (SKIP_FILES.has(normalized)) continue;
  const ext = path.extname(normalized).toLowerCase();
  if (BINARY_EXTENSIONS.has(ext)) continue;
  if (!fs.existsSync(relPath)) continue;

  const content = fs.readFileSync(relPath, 'utf8');
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const rule of RULES) {
      if (rule.test(line, normalized)) {
        findings.push(`${normalized}:${i + 1} [${rule.id}] ${rule.description}`);
      }
    }
  }
}

if (findings.length > 0) {
  console.error('Falha na varredura de segredos e padrões inseguros:');
  for (const finding of findings) {
    console.error(` - ${finding}`);
  }
  process.exit(1);
}

console.log('Varredura de segredos concluída: 0 ocorrências detectadas nos arquivos rastreados.');
