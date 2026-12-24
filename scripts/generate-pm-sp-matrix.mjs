/**
 * Valida `src/docs/pm-sp/DICIONARIO_RUBRICAS.json` e gera/confere
 * `src/docs/pm-sp/MATRIZ_INCIDENCIAS.md` a partir do dicionário (fonte única).
 *
 * Uso:
 *   node scripts/generate-pm-sp-matrix.mjs
 *   node scripts/generate-pm-sp-matrix.mjs --check
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
export const DICTIONARY_PATH = resolve(ROOT, 'src/docs/pm-sp/DICIONARIO_RUBRICAS.json');
export const MATRIX_PATH = resolve(ROOT, 'src/docs/pm-sp/MATRIZ_INCIDENCIAS.md');

export const INCIDENCE_KEYS = [
    'retp',
    'ats',
    'sextaParte',
    'decimoTerceiro',
    'tercoFerias',
    'irrf',
    'spprev',
    'cbpm',
    'teto',
];

const INCIDENCE_LABELS = {
    retp: 'RETP',
    ats: 'ATS',
    sextaParte: '6ª parte',
    decimoTerceiro: '13º',
    tercoFerias: '1/3 férias',
    irrf: 'IRRF',
    spprev: 'SPPREV',
    cbpm: 'CBPM',
    teto: 'Teto',
};

const VALID_INCIDENCE_STATUS = new Set(['afirmativa', 'negativa', 'condicional', 'NC']);
const VALID_EVIDENCE_CODES = new Set(['N', 'J', 'C', 'P']);
const VALID_CATALOG_STATUS = new Set(['A conferir', 'Requer atualização', 'Implementado']);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const REQUIRED_IDENTIFICACAO = [
    'id',
    'familia',
    'codigoOficial',
    'descricao',
    'natureza',
    'orgao',
    'beneficiario',
    'regime',
    'fontePagadora',
];

const REQUIRED_PERIODO = [
    'vigenciaInicial',
    'vigenciaFinal',
    'efeitosFinanceirosInicio',
    'efeitosFinanceirosFim',
    'competenciaAquisicao',
    'competenciaReferencia',
    'competenciaPagamento',
];

const REQUIRED_CALCULO = [
    'fatoGerador',
    'elegibilidade',
    'incompatibilidades',
    'formula',
    'base',
    'dependencias',
    'unidade',
    'limites',
    'arredondamento',
];

const REQUIRED_EVIDENCIA = [
    'ato',
    'dispositivo',
    'url',
    'classificacaoDocx',
    'classificacaoProjeto',
    'alcanceDecisaoJudicial',
    'situacaoCatalogo',
    'catalogoNormativoIds',
    'entregaAlvo',
    'testeAssociado',
];

const isNonEmptyString = value => typeof value === 'string' && value.trim().length > 0;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function isValidBoundaryDate(value) {
    return value === null || value === 'NC' || (typeof value === 'string' && ISO_DATE_RE.test(value));
}

function datesOverlap(aStart, aEnd, bStart, bEnd) {
    if (!ISO_DATE_RE.test(aStart ?? '') || !ISO_DATE_RE.test(bStart ?? '')) return false;
    const endA = ISO_DATE_RE.test(aEnd ?? '') ? aEnd : '9999-12-31';
    const endB = ISO_DATE_RE.test(bEnd ?? '') ? bEnd : '9999-12-31';
    return aStart <= endB && bStart <= endA;
}

export function validateRubricDictionary(dictionary) {
    const errors = [];
    if (!isObject(dictionary) || !Array.isArray(dictionary.rubrics) || dictionary.rubrics.length === 0) {
        return { valid: false, errors: ['Dicionário inválido: propriedade "rubrics" deve ser uma lista não vazia.'] };
    }

    const seenIds = new Set();
    const byFamily = new Map();

    for (const [index, rubric] of dictionary.rubrics.entries()) {
        const prefix = `rubrics[${index}] (${rubric?.identificacao?.id ?? 'sem-id'})`;
        if (!isObject(rubric)) {
            errors.push(`${prefix}: ficha deve ser um objeto.`);
            continue;
        }

        const idObj = rubric.identificacao;
        if (!isObject(idObj)) {
            errors.push(`${prefix}: grupo "identificacao" obrigatório.`);
            continue;
        }
        for (const field of REQUIRED_IDENTIFICACAO) {
            if (!isNonEmptyString(idObj[field])) {
                errors.push(`${prefix}: identificacao.${field} obrigatório e não vazio.`);
            }
        }
        if (idObj.codigoOficial === '0' || idObj.codigoOficial === 0 || idObj.codigoOficial === false) {
            errors.push(`${prefix}: identificacao.codigoOficial não pode ser zero ou falso (use "NC").`);
        }
        if (seenIds.has(idObj.id)) {
            errors.push(`${prefix}: ID duplicado "${idObj.id}".`);
        } else {
            seenIds.add(idObj.id);
        }

        const perObj = rubric.periodo;
        if (!isObject(perObj)) {
            errors.push(`${prefix}: grupo "periodo" obrigatório.`);
        } else {
            for (const field of REQUIRED_PERIODO) {
                if (!(field in perObj)) {
                    errors.push(`${prefix}: periodo.${field} obrigatório.`);
                }
            }
            for (const field of ['vigenciaInicial', 'vigenciaFinal', 'efeitosFinanceirosInicio', 'efeitosFinanceirosFim']) {
                if (!isValidBoundaryDate(perObj[field])) {
                    errors.push(`${prefix}: periodo.${field} deve ser YYYY-MM-DD, null ou "NC".`);
                }
            }
            if (
                ISO_DATE_RE.test(perObj.vigenciaInicial ?? '') &&
                ISO_DATE_RE.test(perObj.vigenciaFinal ?? '') &&
                perObj.vigenciaInicial > perObj.vigenciaFinal
            ) {
                errors.push(`${prefix}: periodo.vigenciaInicial posterior a vigenciaFinal.`);
            }
            const familyList = byFamily.get(idObj.familia) ?? [];
            familyList.push({
                id: idObj.id,
                vigenciaInicial: perObj.vigenciaInicial,
                vigenciaFinal: perObj.vigenciaFinal,
            });
            byFamily.set(idObj.familia, familyList);
        }

        const calcObj = rubric.calculo;
        if (!isObject(calcObj)) {
            errors.push(`${prefix}: grupo "calculo" obrigatório.`);
        } else {
            for (const field of REQUIRED_CALCULO) {
                const value = calcObj[field];
                const ok = field === 'dependencias'
                    ? Array.isArray(value)
                    : isNonEmptyString(value);
                if (!ok) {
                    errors.push(`${prefix}: calculo.${field} obrigatório.`);
                }
            }
        }

        const incObj = rubric.incidencias;
        if (!isObject(incObj)) {
            errors.push(`${prefix}: grupo "incidencias" obrigatório.`);
        } else {
            for (const key of INCIDENCE_KEYS) {
                const entry = incObj[key];
                if (!isObject(entry)) {
                    errors.push(`${prefix}: incidencias.${key} deve ser um objeto.`);
                    continue;
                }
                if (!VALID_INCIDENCE_STATUS.has(entry.status)) {
                    errors.push(
                        `${prefix}: incidencias.${key}.status inválido (${JSON.stringify(entry.status)}). ` +
                        `Use afirmativa, negativa, condicional ou NC.`
                    );
                    continue;
                }
                if (!isNonEmptyString(entry.regra)) {
                    errors.push(`${prefix}: incidencias.${key}.regra obrigatória.`);
                }
                if (entry.status === 'condicional') {
                    if (!isNonEmptyString(entry.dadoDecisorio)) {
                        errors.push(`${prefix}: incidencias.${key} condicional exige "dadoDecisorio".`);
                    }
                    if (!isObject(entry.resultadoPorHipotese) || Object.keys(entry.resultadoPorHipotese).length < 2) {
                        errors.push(`${prefix}: incidencias.${key} condicional exige "resultadoPorHipotese" com ao menos 2 hipóteses.`);
                    }
                    if (!isNonEmptyString(entry.ausenciaDado)) {
                        errors.push(`${prefix}: incidencias.${key} condicional exige "ausenciaDado".`);
                    }
                }
                if (entry.status === 'NC' && !isNonEmptyString(entry.evidenciaFaltante)) {
                    errors.push(`${prefix}: incidencias.${key} com status NC exige "evidenciaFaltante".`);
                }
            }
        }

        const incpObj = rubric.incorporacao;
        if (!isObject(incpObj) || !VALID_INCIDENCE_STATUS.has(incpObj.status) || !isNonEmptyString(incpObj.regra)) {
            errors.push(`${prefix}: campo separado "incorporacao" obrigatório com status válido e regra.`);
        } else if (incpObj.status === 'NC' && !isNonEmptyString(incpObj.evidenciaFaltante)) {
            errors.push(`${prefix}: incorporacao com status NC exige "evidenciaFaltante".`);
        }

        const evObj = rubric.evidencia;
        if (!isObject(evObj)) {
            errors.push(`${prefix}: grupo "evidencia" obrigatório.`);
        } else {
            for (const field of REQUIRED_EVIDENCIA) {
                if (!(field in evObj)) {
                    errors.push(`${prefix}: evidencia.${field} obrigatório.`);
                }
            }
            for (const field of ['ato', 'dispositivo', 'url', 'alcanceDecisaoJudicial', 'entregaAlvo', 'testeAssociado']) {
                if (!isNonEmptyString(evObj[field])) {
                    errors.push(`${prefix}: evidencia.${field} deve ser texto não vazio.`);
                }
            }
            for (const field of ['classificacaoDocx', 'classificacaoProjeto']) {
                const list = evObj[field];
                if (!Array.isArray(list) || list.length === 0 || list.some(code => !VALID_EVIDENCE_CODES.has(code))) {
                    errors.push(`${prefix}: evidencia.${field} deve conter apenas N, J, C ou P.`);
                }
            }
            if (!VALID_CATALOG_STATUS.has(evObj.situacaoCatalogo)) {
                errors.push(`${prefix}: evidencia.situacaoCatalogo inválido (${JSON.stringify(evObj.situacaoCatalogo)}).`);
            }
            if (!Array.isArray(evObj.catalogoNormativoIds)) {
                errors.push(`${prefix}: evidencia.catalogoNormativoIds deve ser uma lista.`);
            }
        }
    }

    for (const [familia, entries] of byFamily.entries()) {
        for (let i = 0; i < entries.length; i += 1) {
            for (let j = i + 1; j < entries.length; j += 1) {
                if (datesOverlap(
                    entries[i].vigenciaInicial,
                    entries[i].vigenciaFinal,
                    entries[j].vigenciaInicial,
                    entries[j].vigenciaFinal,
                )) {
                    errors.push(
                        `Vigências sobrepostas na família "${familia}": ${entries[i].id} e ${entries[j].id}.`
                    );
                }
            }
        }
    }

    return { valid: errors.length === 0, errors };
}

function escapeCell(text) {
    return String(text ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
}

function formatStatus(status) {
    if (status === 'afirmativa') return 'Sim';
    if (status === 'negativa') return 'Não';
    if (status === 'condicional') return 'Cond.';
    return 'NC';
}

function formatPeriod(periodo) {
    const start = periodo.vigenciaInicial ?? 'NC';
    const end = periodo.vigenciaFinal === null ? 'aberta' : (periodo.vigenciaFinal ?? 'NC');
    return `${start} → ${end}`;
}

export function renderIncidenceMatrix(dictionary) {
    const lines = [
        '<!-- ARQUIVO GERADO AUTOMATICAMENTE por scripts/generate-pm-sp-matrix.mjs. -->',
        '<!-- NÃO EDITAR MANUALMENTE: altere src/docs/pm-sp/DICIONARIO_RUBRICAS.json e rode o gerador. -->',
        '',
        '# Matriz Consolidada de Incidências — PMESP (Entrega 0)',
        '',
        `**Gerado a partir de:** \`src/docs/pm-sp/DICIONARIO_RUBRICAS.json\` (schema \`${dictionary.schemaVersion}\`, commit base \`${dictionary.baseCommit}\`).`,
        `**Validação:** \`node scripts/generate-pm-sp-matrix.mjs --check\`.`,
        '',
        '> **Governança:** Visualização de revisão gerada automaticamente. Não substitui `/admin/normas`, `*_config` nem o `AgencyCalculationEngine`.',
        '',
        '**Legenda:** `Sim` = afirmativa · `Não` = negativa · `Cond.` = condicional (ver tabela de condições abaixo) · `NC` = não confirmado (**nunca** equivale a zero ou isenção).',
        '**Evidência:** `[N]` norma · `[J]` jurisprudência · `[C]` cálculo derivado · `[P]` pendente.',
        '',
        '## 1. Visão consolidada por rubrica e vigência',
        '',
        '| ID | Rubrica | Código | Vigência | RETP | ATS | 6ª parte | 13º | 1/3 férias | IRRF | SPPREV | CBPM | Teto | Incorp. | Evid. (DOCX / Proj.) | Situação |',
        '| --- | --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | --- |',
    ];

    const conditionals = [];
    const unconfirmed = [];

    for (const rubric of dictionary.rubrics) {
        const id = rubric.identificacao;
        const ev = rubric.evidencia;
        const codeLabel = id.codigoIndicativo
            ? `${id.codigoOficial} (ind.: ${id.codigoIndicativo})`
            : id.codigoOficial;
        const docxCodes = ev.classificacaoDocx.map(c => `[${c}]`).join('');
        const projCodes = ev.classificacaoProjeto.map(c => `[${c}]`).join('');

        lines.push([
            '',
            `\`${escapeCell(id.id)}\``,
            escapeCell(id.descricao),
            escapeCell(codeLabel),
            escapeCell(formatPeriod(rubric.periodo)),
            ...INCIDENCE_KEYS.map(key => formatStatus(rubric.incidencias[key].status)),
            formatStatus(rubric.incorporacao.status),
            `${docxCodes} / ${projCodes}`,
            escapeCell(ev.situacaoCatalogo),
            '',
        ].join(' | ').trim());

        for (const key of INCIDENCE_KEYS) {
            const entry = rubric.incidencias[key];
            if (entry.status === 'condicional') {
                conditionals.push({
                    rubricId: id.id,
                    field: INCIDENCE_LABELS[key],
                    dadoDecisorio: entry.dadoDecisorio,
                    ausenciaDado: entry.ausenciaDado,
                });
            } else if (entry.status === 'NC') {
                unconfirmed.push({
                    rubricId: id.id,
                    field: INCIDENCE_LABELS[key],
                    evidenciaFaltante: entry.evidenciaFaltante,
                });
            }
        }
        if (rubric.incorporacao.status === 'NC') {
            unconfirmed.push({
                rubricId: id.id,
                field: 'Incorporação',
                evidenciaFaltante: rubric.incorporacao.evidenciaFaltante,
            });
        }
    }

    lines.push(
        '',
        '## 2. Incidências condicionais (dado decisório obrigatório)',
        '',
        '| Rubrica | Campo | Dado decisório | Tratamento na ausência do dado |',
        '| --- | --- | --- | --- |',
    );
    for (const item of conditionals) {
        lines.push(
            `| \`${escapeCell(item.rubricId)}\` | ${escapeCell(item.field)} | ${escapeCell(item.dadoDecisorio)} | ${escapeCell(item.ausenciaDado)} |`
        );
    }

    lines.push(
        '',
        '## 3. Lacunas não confirmadas (`NC` — proibida conversão em zero ou isenção)',
        '',
        '| Rubrica | Campo | Evidência faltante |',
        '| --- | --- | --- |',
    );
    for (const item of unconfirmed) {
        lines.push(
            `| \`${escapeCell(item.rubricId)}\` | ${escapeCell(item.field)} | ${escapeCell(item.evidenciaFaltante)} |`
        );
    }

    lines.push('');
    return lines.join('\n');
}

function main() {
    const checkOnly = process.argv.includes('--check');
    const dictionary = JSON.parse(readFileSync(DICTIONARY_PATH, 'utf8'));
    const validation = validateRubricDictionary(dictionary);
    if (!validation.valid) {
        console.error('Erros no dicionário de rubricas PMESP:');
        for (const err of validation.errors) {
            console.error(`  - ${err}`);
        }
        process.exitCode = 1;
        return;
    }

    const rendered = renderIncidenceMatrix(dictionary);
    if (checkOnly) {
        const existing = readFileSync(MATRIX_PATH, 'utf8').replace(/\r\n/g, '\n');
        if (existing !== rendered) {
            console.error('MATRIZ_INCIDENCIAS.md está divergente de DICIONARIO_RUBRICAS.json. Rode: node scripts/generate-pm-sp-matrix.mjs');
            process.exitCode = 1;
            return;
        }
        console.log(`PM-SP matrix check OK (${dictionary.rubrics.length} rubricas validadas).`);
        return;
    }

    writeFileSync(MATRIX_PATH, rendered, 'utf8');
    console.log(`MATRIZ_INCIDENCIAS.md gerada com ${dictionary.rubrics.length} rubricas.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    main();
}
