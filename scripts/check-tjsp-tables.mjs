// Recompõe, em centavos, cada total das tabelas oficiais do TJSP.
// Uso: node scripts/check-tjsp-tables.mjs [caminho do JSON]
import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve(process.argv[2] ?? 'src/docs/tjsp/TABELAS_OFICIAIS.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const GRADES = 'ABCDEFGHIJKLMNOPQR'.split('');
const LEVELS = ['1', '2'];
// Parcela fixa da área da saúde: valor em reais, não percentual do 1-A.
const HEALTH_FIXED_CENTS = 39281;

const errors = [];
const fail = (message) => errors.push(message);

const cents = (value, where) => {
    const scaled = value * 100;
    if (typeof value !== 'number' || Math.abs(scaled - Math.round(scaled)) > 1e-6) {
        fail(`${where}: valor inválido em reais (${value})`);
    }
    return Math.round(scaled);
};

const base = cents(data.padrao_1a, 'padrao_1a');

// Percentual com uma casa, aplicado ao 1-A e truncado no centavo.
const truncated = (percent, where) => {
    const tenths = Math.round(percent * 10);
    if (typeof percent !== 'number' || Math.abs(percent * 10 - tenths) > 1e-6) {
        fail(`${where}: percentual com mais de uma casa (${percent})`);
    }
    return Math.floor((tenths * base) / 1000);
};

// Percentual com duas casas, aplicado ao padrão e arredondado no centavo.
const rounded = (percent, value) => Math.floor((value * Math.round(percent * 100) + 5000) / 10000);

const checkRow = (position, key, row, standard, where) => {
    const value = (field) => cents(row[field], `${where}.${field}`);
    const padrao = value('padrao');
    const gj = value('gj');
    const fixed = value('parcela_fixa');
    const retej = value('retej');
    const total = value('total_oficial');

    if (standard === undefined) fail(`${where}: sem padrão na escala`);
    else if (padrao !== cents(standard, `${where} (escala)`)) fail(`${where}: padrão ${padrao} diverge da escala`);
    if (gj !== truncated(position.gj_percent, where)) fail(`${where}: GJ não é ${position.gj_percent}% do 1-A truncado`);

    if (position.parcela_fixa_percent === null) {
        if (position.escala !== 'area_saude' || fixed !== HEALTH_FIXED_CENTS || !position.parcela_fixa_nota) {
            fail(`${where}: parcela fixa sem percentual fora do caso da saúde`);
        }
    } else if (fixed !== truncated(position.parcela_fixa_percent, where)) {
        fail(`${where}: parcela fixa não é ${position.parcela_fixa_percent}% do 1-A truncado`);
    }

    if (retej !== rounded(position.retej_percent, padrao)) fail(`${where}: RETEJ diverge de ${position.retej_percent}% do padrão`);
    if (padrao + gj + fixed + retej !== total) {
        fail(`${where}: parcelas somam ${padrao + gj + fixed + retej} e o total oficial é ${total} (centavos)`);
    }
};

const checkGroup = (positions, { label, expected, rowsKey, rowKeys, standardOf }) => {
    let totals = 0;
    if (positions.length !== expected) fail(`${label}: ${positions.length} itens, esperados ${expected}`);
    const ids = new Set();
    for (const position of positions) {
        if (ids.has(position.id)) fail(`${label}: id repetido (${position.id})`);
        ids.add(position.id);
        const rows = position[rowsKey] ?? {};
        if (Object.keys(rows).join() !== rowKeys.join()) fail(`${position.id}: ${rowsKey} incompletos ou fora de ordem`);
        for (const key of rowKeys) {
            if (!rows[key]) continue;
            checkRow(position, key, rows[key], standardOf(position, key), `${position.id} ${key}`);
            totals += 1;
        }
    }
    return totals;
};

for (const [id, source] of Object.entries(data.fontes)) {
    if (!source.url || !source.situacao) fail(`fontes.${id}: falta url ou situação`);
}

const effective = checkGroup(data.cargos_efetivos, {
    label: 'cargos efetivos',
    expected: 39,
    rowsKey: 'graus',
    rowKeys: GRADES,
    standardOf: (position, grade) => data.escalas[position.escala]?.[position.referencia]?.[grade],
});
const commission = checkGroup(data.cargos_comissao, {
    label: 'cargos em comissão',
    expected: 25,
    rowsKey: 'niveis',
    rowKeys: LEVELS,
    standardOf: (position, level) => data.escalas.comissao[position.referencia]?.[level],
});

if (errors.length > 0) {
    console.error(`Tabelas do TJSP: ${errors.length} diferença(s).`);
    for (const message of errors.slice(0, 30)) console.error(`- ${message}`);
    process.exit(1);
}
console.log(`Tabelas do TJSP conferidas: ${effective} totais do Anexo 03a e ${commission} do Anexo 03b, sem diferença.`);
