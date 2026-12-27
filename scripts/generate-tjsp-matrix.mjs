/**
 * Valida `src/docs/tjsp/DICIONARIO_RUBRICAS.json` e gera/confere
 * `src/docs/tjsp/MATRIZ_INCIDENCIAS.md` a partir do dicionário (fonte única).
 *
 * Além do formato, confere o aceite da fase 1: toda célula tem fonte e situação,
 * as fontes existem em `FONTES_NORMATIVAS.md`, nada é afirmado sem fonte lida e
 * toda pendência citada existe em `PENDENCIAS_HOMOLOGACAO.md`.
 *
 * Uso:
 *   node scripts/generate-tjsp-matrix.mjs
 *   node scripts/generate-tjsp-matrix.mjs --check
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const DOCS = resolve(ROOT, 'src/docs/tjsp');
export const DICTIONARY_PATH = resolve(DOCS, 'DICIONARIO_RUBRICAS.json');
export const MATRIX_PATH = resolve(DOCS, 'MATRIZ_INCIDENCIAS.md');
export const SOURCES_PATH = resolve(DOCS, 'FONTES_NORMATIVAS.md');
export const PENDING_PATH = resolve(DOCS, 'PENDENCIAS_HOMOLOGACAO.md');

export const INCIDENCE_KEYS = [
    'aq',
    'ats',
    'sextaParte',
    'spprev',
    'iamspe',
    'irrf',
    'decimoTerceiro',
    'tercoFerias',
    'teto',
];

const INCIDENCE_LABELS = {
    aq: 'AQ',
    ats: 'ATS',
    sextaParte: '6ª parte',
    spprev: 'SPPREV',
    iamspe: 'IAMSPE',
    irrf: 'IRRF',
    decimoTerceiro: '13º',
    tercoFerias: 'Férias',
    teto: 'Teto',
};

const STATUS = new Set(['afirmativa', 'negativa', 'condicional', 'NC']);
const SITUATIONS = new Set(['Lida', 'Lida em parte', 'A conferir', 'Não localizada']);
const READ = new Set(['Lida', 'Lida em parte']);

const REQUIRED = {
    identificacao: ['id', 'familia', 'codigoOficial', 'descricao', 'natureza', 'orgao', 'beneficiario', 'regime', 'fontePagadora'],
    periodo: ['vigenciaInicial', 'vigenciaFinal', 'efeitosFinanceirosInicio', 'efeitosFinanceirosFim', 'competenciaAquisicao', 'competenciaReferencia', 'competenciaPagamento'],
    calculo: ['fatoGerador', 'elegibilidade', 'incompatibilidades', 'formula', 'base', 'dependencias', 'unidade', 'limites', 'arredondamento'],
    evidencia: ['ato', 'dispositivo', 'url', 'fontes', 'situacao', 'classificacaoProjeto', 'alcanceDecisaoJudicial', 'situacaoCatalogo', 'catalogoNormativoIds', 'entregaAlvo', 'testeAssociado'],
};

const isText = value => typeof value === 'string' && value.trim().length > 0;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Lê as tabelas de FONTES_NORMATIVAS.md: a referência é a 1ª coluna e a situação, a última. */
export function parseSources(markdown) {
    const sources = new Map();
    for (const line of markdown.split('\n')) {
        const cells = line.trim().split('|').slice(1, -1).map(cell => cell.trim());
        if (cells.length > 2 && /^[LTE]\d{2}$/.test(cells[0])) {
            sources.set(cells[0], cells.at(-1));
        }
    }
    return sources;
}

export function parsePendingCodes(markdown) {
    return new Set([...markdown.matchAll(/^\| `(T-\d{2})` \|/gm)].map(match => match[1]));
}

function checkEvidence(errors, where, refs, situation, sources) {
    if (!SITUATIONS.has(situation)) {
        errors.push(`${where}: situação inválida (${JSON.stringify(situation)}).`);
    }
    if (!Array.isArray(refs) || refs.length === 0) {
        errors.push(`${where}: sem fonte.`);
        return;
    }
    for (const ref of refs) {
        if (!sources.has(ref)) errors.push(`${where}: fonte "${ref}" não existe em FONTES_NORMATIVAS.md.`);
    }
    if (READ.has(situation) && !refs.some(ref => READ.has(sources.get(ref)))) {
        errors.push(`${where}: marcada como ${situation} sem nenhuma fonte lida.`);
    }
}

export function validateRubricDictionary(dictionary, sources, pendingCodes) {
    const errors = [];
    if (!isObject(dictionary) || !Array.isArray(dictionary.rubrics) || dictionary.rubrics.length === 0) {
        return { valid: false, errors: ['Dicionário inválido: "rubrics" deve ser uma lista não vazia.'] };
    }
    const checkPending = (where, code) => {
        if (!pendingCodes.has(code)) errors.push(`${where}: pendência "${code}" não existe em PENDENCIAS_HOMOLOGACAO.md.`);
    };
    const seen = new Set();

    for (const [index, rubric] of dictionary.rubrics.entries()) {
        const id = rubric?.identificacao?.id ?? `rubrics[${index}]`;
        if (seen.has(id)) errors.push(`${id}: ID duplicado.`);
        seen.add(id);

        for (const [group, fields] of Object.entries(REQUIRED)) {
            if (!isObject(rubric[group])) {
                errors.push(`${id}: grupo "${group}" obrigatório.`);
                continue;
            }
            for (const field of fields) {
                if (!(field in rubric[group])) errors.push(`${id}: ${group}.${field} obrigatório.`);
            }
        }
        if (!isObject(rubric.evidencia) || !isObject(rubric.incidencias)) continue;
        checkEvidence(errors, `${id}: evidencia`, rubric.evidencia.fontes, rubric.evidencia.situacao, sources);

        const cells = INCIDENCE_KEYS.map(key => [`incidencias.${key}`, rubric.incidencias[key]]);
        cells.push(['incorporacao', rubric.incorporacao]);
        for (const [name, cell] of cells) {
            const where = `${id}: ${name}`;
            if (!isObject(cell) || !STATUS.has(cell.status) || !isText(cell.regra)) {
                errors.push(`${where}: exige status válido e regra.`);
                continue;
            }
            checkEvidence(errors, where, cell.fontes, cell.situacao, sources);
            if (cell.status === 'NC') {
                if (!isText(cell.evidenciaFaltante)) errors.push(`${where}: NC exige "evidenciaFaltante".`);
                if (!['afirmativa', 'negativa', null].includes(cell.padraoAdotado)) {
                    errors.push(`${where}: NC exige "padraoAdotado" afirmativa, negativa ou null.`);
                }
                checkPending(where, cell.pendencia);
            } else if (!READ.has(cell.situacao)) {
                errors.push(`${where}: "${cell.status}" exige fonte lida; use NC.`);
            }
            if (cell.status === 'condicional') {
                if (!isText(cell.dadoDecisorio) || !isText(cell.ausenciaDado)) {
                    errors.push(`${where}: condicional exige "dadoDecisorio" e "ausenciaDado".`);
                }
                if (!isObject(cell.resultadoPorHipotese) || Object.keys(cell.resultadoPorHipotese).length < 2) {
                    errors.push(`${where}: condicional exige ao menos 2 hipóteses.`);
                }
            }
        }
    }

    for (const item of dictionary.descontos ?? []) {
        const where = `descontos.${item.id}`;
        if (!isText(item.descricao) || !isText(item.conta) || !isText(item.deduzIrrf)) {
            errors.push(`${where}: descricao, conta e deduzIrrf obrigatórios.`);
        }
        checkEvidence(errors, where, item.fontes, item.situacao, sources);
        if (item.pendencia) checkPending(where, item.pendencia);
    }

    return { valid: errors.length === 0, errors };
}

const escapeCell = text => String(text ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
const DEFAULT_LABEL = { afirmativa: 'S', negativa: 'N' };

function formatCell(cell) {
    if (cell.status === 'NC') {
        const fallback = DEFAULT_LABEL[cell.padraoAdotado];
        return fallback ? `NC (${fallback})*` : 'NC';
    }
    if (cell.status === 'condicional') return 'Op';
    if (cell.status === 'negativa') return 'N';
    return cell.forma ?? 'S';
}

export function renderIncidenceMatrix(dictionary, sources) {
    const lines = [
        '<!-- ARQUIVO GERADO AUTOMATICAMENTE por scripts/generate-tjsp-matrix.mjs. -->',
        '<!-- NÃO EDITAR MANUALMENTE: altere src/docs/tjsp/DICIONARIO_RUBRICAS.json e rode o gerador. -->',
        '',
        '# Matriz de incidências: TJSP (fase 1, entrega 1b)',
        '',
        `**Gerado a partir de:** \`src/docs/tjsp/DICIONARIO_RUBRICAS.json\` (schema \`${dictionary.schemaVersion}\`, commit base \`${dictionary.baseCommit}\`).  `,
        '**Validação:** `npm run tjsp:matrix:check`.  ',
        '**Fontes:** [FONTES_NORMATIVAS.md](FONTES_NORMATIVAS.md). **Pendências:** [PENDENCIAS_HOMOLOGACAO.md](PENDENCIAS_HOMOLOGACAO.md).',
        '',
        '> **Governança:** visualização de revisão. Não substitui `/admin/normas`, `*_config` nem o `AgencyCalculationEngine`.',
        '',
        '**Legenda:** `S` entra · `N` não entra · `Op` depende de opção ou dado do servidor · `1/12` entra pela média do ano · `NC (S)*` e `NC (N)*` não confirmado, com o padrão adotado e aviso na tela · `NC` não confirmado e sem padrão. `NC` **nunca** equivale a zero ou isenção.',
        'A coluna AQ diz se a parcela entra na base do AQ. Os códigos de folha vêm do tutorial da SGP, lido só em cópia (T25).',
        '',
        '## 1. Rubricas',
        '',
        `| Rubrica | Código | ${INCIDENCE_KEYS.map(key => INCIDENCE_LABELS[key]).join(' | ')} | Incorp. | Ficha |`,
        `| --- | --- | ${INCIDENCE_KEYS.map(() => ':---:').join(' | ')} | :---: | --- |`,
    ];
    const conditionals = [];
    const pending = [];
    const grounds = [];

    for (const rubric of dictionary.rubrics) {
        const { identificacao: id, incidencias, incorporacao, evidencia } = rubric;
        const cells = [...INCIDENCE_KEYS.map(key => [INCIDENCE_LABELS[key], incidencias[key]]), ['Incorporação', incorporacao]];
        lines.push(`| ${[
            escapeCell(id.descricao),
            escapeCell(id.codigoOficial),
            ...cells.map(([, cell]) => formatCell(cell)),
            `${evidencia.fontes.join(', ')} (${evidencia.situacao})`,
        ].join(' | ')} |`);

        for (const [label, cell] of cells) {
            grounds.push({ rubric: id.descricao, label, cell });
            if (cell.status === 'condicional') conditionals.push({ rubric: id.descricao, label, cell });
            if (cell.status === 'NC') pending.push({ rubric: id.descricao, label, cell });
        }
    }

    lines.push('', '## 2. Incidências que dependem de opção ou dado', '',
        '| Rubrica | Campo | Dado decisório | Sem o dado |', '| --- | --- | --- | --- |');
    for (const { rubric, label, cell } of conditionals) {
        lines.push(`| ${escapeCell(rubric)} | ${label} | ${escapeCell(cell.dadoDecisorio)} | ${escapeCell(cell.ausenciaDado)} |`);
    }

    lines.push('', '## 3. Não confirmado', '',
        '| Pendência | Rubrica | Campo | Padrão | O que falta |', '| --- | --- | --- | :---: | --- |');
    pending.sort((a, b) => a.cell.pendencia.localeCompare(b.cell.pendencia));
    for (const { rubric, label, cell } of pending) {
        lines.push(`| ${cell.pendencia} | ${escapeCell(rubric)} | ${label} | ${DEFAULT_LABEL[cell.padraoAdotado] ?? '—'} | ${escapeCell(cell.evidenciaFaltante)} |`);
    }

    lines.push('', '## 4. Descontos', '',
        '| Desconto | Conta | Deduz do IRRF | Fontes | Situação | Pendência |', '| --- | --- | --- | --- | --- | --- |');
    for (const item of dictionary.descontos) {
        lines.push(`| ${escapeCell(item.descricao)} | ${escapeCell(item.conta)} | ${escapeCell(item.deduzIrrf)} | ${item.fontes.join(', ')} | ${item.situacao} | ${item.pendencia ?? ''} |`);
    }

    lines.push('', '## 5. Fundamento de cada célula', '',
        '| Rubrica | Campo | Marca | Regra | Fontes | Situação |', '| --- | --- | :---: | --- | --- | --- |');
    for (const { rubric, label, cell } of grounds) {
        lines.push(`| ${escapeCell(rubric)} | ${label} | ${formatCell(cell)} | ${escapeCell(cell.regra)} | ${cell.fontes.join(', ')} | ${cell.situacao} |`);
    }

    const used = new Set(grounds.flatMap(({ cell }) => cell.fontes));
    lines.push('', '## 6. Situação das fontes citadas', '', '| Fonte | Situação |', '| --- | --- |');
    for (const ref of [...used].sort()) {
        lines.push(`| ${ref} | ${sources.get(ref)} |`);
    }
    lines.push('');
    return lines.join('\n');
}

export function buildMatrix() {
    const read = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
    const dictionary = JSON.parse(read(DICTIONARY_PATH));
    const sources = parseSources(read(SOURCES_PATH));
    const validation = validateRubricDictionary(dictionary, sources, parsePendingCodes(read(PENDING_PATH)));
    const rendered = validation.valid ? renderIncidenceMatrix(dictionary, sources) : null;
    return { dictionary, validation, rendered };
}

function main() {
    const { dictionary, validation, rendered } = buildMatrix();
    if (!validation.valid) {
        console.error('Erros no dicionário de rubricas do TJSP:');
        for (const error of validation.errors) console.error(`  - ${error}`);
        process.exitCode = 1;
        return;
    }
    if (process.argv.includes('--check')) {
        if (readFileSync(MATRIX_PATH, 'utf8').replace(/\r\n/g, '\n') !== rendered) {
            console.error('MATRIZ_INCIDENCIAS.md está divergente do dicionário. Rode: npm run tjsp:matrix');
            process.exitCode = 1;
            return;
        }
        console.log(`Matriz do TJSP em dia (${dictionary.rubrics.length} rubricas validadas).`);
        return;
    }
    writeFileSync(MATRIX_PATH, rendered, 'utf8');
    console.log(`MATRIZ_INCIDENCIAS.md gerada com ${dictionary.rubrics.length} rubricas.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    main();
}
