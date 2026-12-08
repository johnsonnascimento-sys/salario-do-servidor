#!/usr/bin/env node
/**
 * scripts/daily_seed.mjs
 *
 * Script de seed diário – Salário do Servidor (desativado do cron automático em P2).
 * Mantido apenas para execução manual controlada com validação estrita de argumentos,
 * TLS validado e verificação opcional do host de destino (EXPECTED_DB_HOST).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPgClient } from './lib/pg-client.mjs';

const MAX_DAILY_SEED_RECORDS = 20;

function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf-8');
  content.split(/\r?\n/).forEach((line) => {
    const m = line.match(/^([^#=][^=]*)=(.*)$/);
    if (!m) return;
    const key = m[1].trim();
    const val = m[2].trim().replace(/\r$/, '').replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  });
}

/**
 * Valida entradas de CLI e ambiente de forma estrita antes de abrir conexão ao banco.
 */
export function parseDailySeedArgs(argv = [], env = {}) {
  const hasOnlyCleanFlag = argv.includes('--only-clean');
  let onlyClean = hasOnlyCleanFlag;

  if (!hasOnlyCleanFlag && env.ONLY_CLEAN !== undefined && String(env.ONLY_CLEAN).trim() !== '') {
    const normalizedBool = String(env.ONLY_CLEAN).trim().toLowerCase();
    if (normalizedBool !== 'true' && normalizedBool !== 'false') {
      throw new Error(`Valor inválido para ONLY_CLEAN: "${env.ONLY_CLEAN}". Use "true" ou "false".`);
    }
    onlyClean = normalizedBool === 'true';
  }

  let nRecordsRaw = '5';
  const nIdx = argv.indexOf('--n');
  if (nIdx !== -1) {
    nRecordsRaw = argv[nIdx + 1] ?? '';
  } else if (env.N_RECORDS !== undefined && String(env.N_RECORDS).trim() !== '') {
    nRecordsRaw = String(env.N_RECORDS).trim();
  }

  if (!onlyClean) {
    if (!/^[1-9]\d*$/.test(nRecordsRaw)) {
      throw new Error(`Valor inválido para n_records: "${nRecordsRaw}". Informe um inteiro entre 1 e ${MAX_DAILY_SEED_RECORDS}.`);
    }
    const parsed = Number(nRecordsRaw);
    if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_DAILY_SEED_RECORDS) {
      throw new Error(`Quantidade fora do limite permitido (1..${MAX_DAILY_SEED_RECORDS}): ${parsed}.`);
    }
    return { onlyClean, nRecords: parsed };
  }

  return { onlyClean: true, nRecords: 0 };
}

const PREFIXOS = ['Tribunal', 'Superior Tribunal', 'Conselho', 'Corte', 'Câmara'];
const ADJETIVOS = [
  'Regional', 'Federal', 'Estadual', 'Superior', 'Nacional',
  'Militar', 'Eleitoral', 'do Trabalho', 'de Justiça', 'de Contas',
];
const PODERES = ['Judiciário', 'Executivo', 'Legislativo', 'Ministério Público'];
const ESFERAS = ['Federal', 'Estadual', 'Municipal', 'Distrital'];
const CARREIRAS = ['analista', 'tecnico'];
const NIVEIS = ['A1', 'A2', 'A3', 'A4', 'A5', 'B6', 'B7', 'B8', 'B9', 'B10', 'C11', 'C12', 'C13'];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomSlug(name, index) {
  const base = name
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20);
  return `${base}_${Date.now().toString(36).slice(-5)}_${index}`;
}

function buildConfig(power) {
  const carreira = pick(CARREIRAS);
  const nivel = pick(NIVEIS);
  const base = parseFloat((Math.random() * 6000 + 3500).toFixed(2));
  return JSON.stringify({
    bases: { [carreira]: { [nivel]: base } },
    beneficios: {
      auxilio_alimentacao: parseFloat((Math.random() * 600 + 1200).toFixed(2)),
      auxilio_preescolar: parseFloat((Math.random() * 300 + 900).toFixed(2)),
    },
    power_name: power === 'Judiciário' ? 'PJU' : power.replace(/\s+/g, '_').toUpperCase().slice(0, 5),
    seed: true,
  });
}

function gerarTribunal(todayTag, index) {
  const name = `${pick(PREFIXOS)} ${pick(ADJETIVOS)} (Seed)`;
  const power = pick(PODERES);
  return {
    name,
    slug: randomSlug(name, index),
    power,
    sphere: pick(ESFERAS),
    visible: false,
    config: buildConfig(power),
    notes: todayTag,
  };
}

async function cleanOldSeeds(client, todayTag) {
  console.log('Removendo registros de seed anteriores...');
  const { rows } = await client.query(
    `SELECT id, slug FROM courts
     WHERE notes LIKE 'daily_seed:%' AND notes <> $1`,
    [todayTag]
  );

  if (rows.length === 0) {
    console.log('Nenhum seed antigo encontrado.');
    return;
  }

  const ids = rows.map((r) => r.id);
  await client.query(
    `DELETE FROM courts WHERE id = ANY($1::uuid[]) AND notes LIKE 'daily_seed:%'`,
    [ids]
  );
  console.log(`${ids.length} registro(s) de seed antigo(s) removido(s).`);
}

async function insertSeeds(client, todayTag, nRecords) {
  console.log(`Inserindo ${nRecords} registro(s) de seed oculto(s) [${todayTag}]...`);
  for (let i = 0; i < nRecords; i += 1) {
    const t = gerarTribunal(todayTag, i);
    await client.query(
      `INSERT INTO courts (name, slug, power, sphere, visible, config, notes)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
      [t.name, t.slug, t.power, t.sphere, t.visible, t.config, t.notes]
    );
  }
  console.log(`${nRecords} registro(s) inserido(s).`);
}

async function main() {
  loadLocalEnv();
  const { onlyClean, nRecords } = parseDailySeedArgs(process.argv.slice(2), process.env);

  if (process.env.GITHUB_ACTIONS === 'true' && !process.env.EXPECTED_DB_HOST?.trim()) {
    throw new Error('EXPECTED_DB_HOST obrigatório em execução automatizada.');
  }

  const { client, host } = createPgClient('DATABASE_URL', {
    family: 4,
    expectedHostEnv: 'EXPECTED_DB_HOST',
  });
  console.log(`Conectando com TLS validado ao host ${host}...`);
  await client.connect();

  const todayTag = `daily_seed:${new Date().toISOString().slice(0, 10)}`;
  try {
    await cleanOldSeeds(client, todayTag);
    if (!onlyClean) {
      await insertSeeds(client, todayTag, nRecords);
    } else {
      console.log('Modo only-clean ativo: inserção ignorada.');
    }
    const { rows } = await client.query(
      `SELECT COUNT(*) AS total FROM courts WHERE notes LIKE 'daily_seed:%'`
    );
    console.log(`Total de registros de seed marcados: ${rows[0].total}`);
  } finally {
    await client.end();
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error('Erro na rotina daily_seed:', err.message);
    process.exit(1);
  });
}
