import assert from 'node:assert/strict';
import test from 'node:test';
import {
    absDecimal,
    addDecimal,
    applyAccountingSign,
    centsToCurrency,
    compareDecimal,
    dec,
    divDecimal,
    mulDecimal,
    negDecimal,
    roundHalfUpCurrency,
    roundHalfUpToCents,
    subDecimal,
    sumClosedCents,
} from '../src/services/agency/engine/decimalPrecision';

const REQUIRED_CASES: Array<[string, number, number]> = [
    ['1.0049', 100, 1.0],
    ['1.0050', 101, 1.01],
    ['1.0051', 101, 1.01],
    ['10.075', 1008, 10.08],
    ['791.155', 79116, 791.16],
];

test('ROUND_HALF_UP: casos obrigatórios como crédito e débito (sinal após arredondamento)', () => {
    for (const [input, expectedAbsCents, expectedCurrency] of REQUIRED_CASES) {
        assert.equal(roundHalfUpToCents(input), expectedAbsCents, `crédito centavos: ${input}`);
        assert.equal(roundHalfUpCurrency(input), expectedCurrency, `crédito moeda: ${input}`);

        const numeric = Number(input);
        assert.equal(roundHalfUpToCents(numeric), expectedAbsCents, `number crédito: ${input}`);
        assert.equal(roundHalfUpCurrency(numeric), expectedCurrency, `number moeda: ${input}`);

        const debitInput = `-${input}`;
        assert.equal(roundHalfUpToCents(debitInput), -expectedAbsCents, `débito centavos: ${debitInput}`);
        assert.equal(roundHalfUpCurrency(debitInput), -expectedCurrency, `débito moeda: ${debitInput}`);

        assert.equal(applyAccountingSign(expectedAbsCents, 'C'), expectedAbsCents);
        assert.equal(applyAccountingSign(expectedAbsCents, 'D'), -expectedAbsCents);
    }

    // Documenta a falha conhecida da expressão IEEE-754 legada (+ Number.EPSILON) em 10,075.
    const legacyResult = Math.round((10.075 + Number.EPSILON) * 100) / 100;
    assert.equal(legacyResult, 10.07);
    assert.equal(roundHalfUpCurrency(10.075), 10.08);
});

test('ROUND_HALF_UP: evita -0 e preserva sinal contábil em zero', () => {
    assert.ok(Object.is(roundHalfUpToCents('-0.004'), 0));
    assert.ok(Object.is(roundHalfUpCurrency('-0.004'), 0));
    assert.ok(Object.is(applyAccountingSign(0, 'D'), 0));
    assert.ok(Object.is(applyAccountingSign(0, 'C'), 0));
    assert.ok(Object.is(centsToCurrency(0), 0));
});

test('Casos de regressão do plano: DEJEM oficial (10 turnos) e horas-aula (10 h/a)', () => {
    // 10 turnos de oficial: 38,42 × 9,6 × 10 = 3.688,32 (motor atual arredonda por turno: 368,83 × 10 = 3.688,30).
    const dejemPerShiftExact = mulDecimal('38.42', '9.6');
    const dejemTenExact = mulDecimal(dejemPerShiftExact, 10);
    assert.equal(roundHalfUpCurrency(dejemPerShiftExact), 368.83);
    assert.equal(roundHalfUpCurrency(dejemTenExact), 3688.32);

    // 10 horas-aula de 1% sobre PM-13 (7.911,55): 791,155 -> 791,16 (não 79,12 × 10 = 791,20).
    const aula1PercExact = mulDecimal('7911.55', '0.01');
    const dezAulasExact = mulDecimal(aula1PercExact, 10);
    assert.equal(roundHalfUpCurrency(aula1PercExact), 79.12);
    assert.equal(roundHalfUpCurrency(dezAulasExact), 791.16);

    // Exemplo § 3.2 do 13º: aulas de 2,5% do PM-13 (média de 2 vs 3 em dezembro).
    const aula25 = mulDecimal('7911.55', '0.025');
    const media2 = mulDecimal(divDecimal(24, 12), aula25);
    const dez3 = mulDecimal(3, aula25);
    assert.equal(roundHalfUpCurrency(media2), 395.58);
    assert.equal(roundHalfUpCurrency(dez3), 593.37);
});

test('Frações exatas (1/6, 1/3, 1/12) e operações básicas com validação', () => {
    // 1º Sargento 20a (sem insalubridade na sexta): (7014.98 + 1403.00) / 6 = 8417.98 / 6 = 1402.99666... -> 1403.00
    assert.equal(roundHalfUpCurrency(divDecimal(addDecimal('7014.98', '1403.00'), 6)), 1403.0);
    // Coronel 30a (sem insalubridade na sexta): (18991.84 + 1177.49 + 6050.80) / 6 = 26220.13 / 6 = 4370.02166... -> 4370.02
    const coronelBase = addDecimal(addDecimal('18991.84', '1177.49'), '6050.80');
    assert.equal(roundHalfUpCurrency(divDecimal(coronelBase, 6)), 4370.02);

    assert.equal(compareDecimal(subDecimal('10.10', '0.025'), '10.075'), 0);
    assert.equal(compareDecimal(absDecimal('-5.25'), '5.25'), 0);
    assert.equal(compareDecimal(negDecimal('5.25'), '-5.25'), 0);
    assert.equal(compareDecimal(dec('1.5e2'), '150'), 0);
    assert.equal(sumClosedCents([100, -50, 25]), 75);
    assert.equal(centsToCurrency(sumClosedCents([1008, 79116])), 801.24);

    assert.throws(() => dec(Number.NaN), RangeError);
    assert.throws(() => dec(Number.POSITIVE_INFINITY), RangeError);
    assert.throws(() => dec('abc'), RangeError);
    assert.throws(() => divDecimal('10', '0'), RangeError);
    assert.throws(() => applyAccountingSign(-1, 'C'), RangeError);
    assert.throws(() => sumClosedCents([1.5]), RangeError);
});
