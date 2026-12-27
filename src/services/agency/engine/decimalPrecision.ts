/**
 * Aritmética decimal exata baseada em números racionais com BigInt.
 *
 * Política de arredondamento da calculadora PMESP:
 * - Preservar coeficientes, quantidades e frações exatas (1/6, 1/3, 1/12, 1/30, 1/60)
 *   até o fechamento de cada rubrica.
 * - Aplicar `ROUND_HALF_UP` uma única vez sobre o valor absoluto no fechamento.
 * - Truncar só as rubricas listadas em `cents_truncation`, como o pagador faz.
 * - Aplicar o sinal contábil ('C' crédito / 'D' débito) após o arredondamento.
 */

export type DecimalInput = string | number | bigint | ExactDecimal;

export interface ExactDecimal {
    readonly num: bigint;
    readonly den: bigint;
}

const ZERO: ExactDecimal = Object.freeze({ num: 0n, den: 1n });
const DECIMAL_STRING_RE = /^([+-])?(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/;

function gcd(a: bigint, b: bigint): bigint {
    let x = a < 0n ? -a : a;
    let y = b < 0n ? -b : b;
    while (y !== 0n) {
        const temp = x % y;
        x = y;
        y = temp;
    }
    return x;
}

function normalize(num: bigint, den: bigint): ExactDecimal {
    if (den === 0n) {
        throw new RangeError('Divisão por zero na aritmética decimal exata.');
    }
    if (num === 0n) {
        return ZERO;
    }
    const sign = den < 0n ? -1n : 1n;
    const n = num * sign;
    const d = den * sign;
    const divisor = gcd(n, d);
    return Object.freeze({ num: n / divisor, den: d / divisor });
}

function parseDecimalString(raw: string): ExactDecimal {
    const trimmed = raw.trim();
    const match = DECIMAL_STRING_RE.exec(trimmed);
    if (!match) {
        throw new RangeError(`Valor decimal inválido: "${raw}".`);
    }
    const sign = match[1] === '-' ? -1n : 1n;
    const intPart = match[2] ?? '0';
    const fracPart = match[3] ?? match[4] ?? '';
    const exponent = match[5] ? Number.parseInt(match[5], 10) : 0;
    if (!Number.isSafeInteger(exponent)) {
        throw new RangeError(`Expoente decimal fora do intervalo seguro: "${raw}".`);
    }

    const digits = `${intPart}${fracPart}`;
    let num = BigInt(digits) * sign;
    let scale = fracPart.length - exponent;

    if (scale < 0) {
        num *= 10n ** BigInt(-scale);
        scale = 0;
    }
    const den = scale === 0 ? 1n : 10n ** BigInt(scale);
    return normalize(num, den);
}

function isExactDecimal(value: unknown): value is ExactDecimal {
    return (
        typeof value === 'object' &&
        value !== null &&
        'num' in value &&
        'den' in value &&
        typeof (value as ExactDecimal).num === 'bigint' &&
        typeof (value as ExactDecimal).den === 'bigint'
    );
}

export function dec(value: DecimalInput): ExactDecimal {
    if (isExactDecimal(value)) {
        return normalize(value.num, value.den);
    }
    if (typeof value === 'bigint') {
        return normalize(value, 1n);
    }
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) {
            throw new RangeError(`Número inválido para aritmética decimal exata: ${String(value)}.`);
        }
        return parseDecimalString(String(value));
    }
    if (typeof value === 'string') {
        return parseDecimalString(value);
    }
    throw new RangeError(`Tipo inválido para aritmética decimal exata: ${typeof value}.`);
}

/** Valor comum para exibição; não use em conta. */
export const decimalToNumber = ({ num, den }: ExactDecimal): number => Number(num) / Number(den);

export function addDecimal(a: DecimalInput, b: DecimalInput): ExactDecimal {
    const x = dec(a);
    const y = dec(b);
    return normalize(x.num * y.den + y.num * x.den, x.den * y.den);
}

export function subDecimal(a: DecimalInput, b: DecimalInput): ExactDecimal {
    const x = dec(a);
    const y = dec(b);
    return normalize(x.num * y.den - y.num * x.den, x.den * y.den);
}

export function mulDecimal(a: DecimalInput, b: DecimalInput): ExactDecimal {
    const x = dec(a);
    const y = dec(b);
    return normalize(x.num * y.num, x.den * y.den);
}

export function divDecimal(a: DecimalInput, b: DecimalInput): ExactDecimal {
    const x = dec(a);
    const y = dec(b);
    if (y.num === 0n) {
        throw new RangeError('Divisão por zero na aritmética decimal exata.');
    }
    return normalize(x.num * y.den, x.den * y.num);
}

export function absDecimal(value: DecimalInput): ExactDecimal {
    const x = dec(value);
    return x.num < 0n ? Object.freeze({ num: -x.num, den: x.den }) : x;
}

export function negDecimal(value: DecimalInput): ExactDecimal {
    const x = dec(value);
    return x.num === 0n ? ZERO : Object.freeze({ num: -x.num, den: x.den });
}

export function compareDecimal(a: DecimalInput, b: DecimalInput): -1 | 0 | 1 {
    const x = dec(a);
    const y = dec(b);
    const left = x.num * y.den;
    const right = y.num * x.den;
    if (left < right) return -1;
    if (left > right) return 1;
    return 0;
}

/**
 * Arredonda o valor absoluto com ROUND_HALF_UP para centavos inteiros e aplica o sinal ao final.
 * Evita `-0` e erros binários IEEE-754 (ex.: `10.075 -> 1008`, `-10.075 -> -1008`).
 */
export function roundHalfUpToCents(value: DecimalInput): number {
    const x = dec(value);
    const isNegative = x.num < 0n;
    const absNum = isNegative ? -x.num : x.num;
    const scaled = absNum * 100n;
    const quotient = scaled / x.den;
    const remainder = scaled % x.den;
    const absCents = remainder * 2n >= x.den ? quotient + 1n : quotient;

    if (absCents === 0n) {
        return 0;
    }
    const signed = isNegative ? -absCents : absCents;
    const result = Number(signed);
    if (!Number.isSafeInteger(result)) {
        throw new RangeError('Valor em centavos excede o limite de inteiro seguro.');
    }
    return result;
}

/** Descarta as frações de centavo, sem arredondar. */
export function truncateToCents(value: DecimalInput): number {
    const x = dec(value);
    const absCents = Number((x.num < 0n ? -x.num : x.num) * 100n / x.den);
    if (!Number.isSafeInteger(absCents)) throw new RangeError('Valor em centavos excede o limite de inteiro seguro.');
    return absCents === 0 ? 0 : x.num < 0n ? -absCents : absCents;
}

export function roundHalfUpCurrency(value: DecimalInput): number {
    const cents = roundHalfUpToCents(value);
    return cents === 0 ? 0 : cents / 100;
}

/**
 * Aplica o sinal contábil ('C' crédito ou 'D' débito) após o arredondamento do valor absoluto.
 */
export function applyAccountingSign(absCents: number, type: 'C' | 'D'): number {
    if (!Number.isSafeInteger(absCents) || absCents < 0) {
        throw new RangeError(`Centavos absolutos inválidos: ${String(absCents)}.`);
    }
    if (type !== 'C' && type !== 'D') {
        throw new RangeError(`Tipo contábil inválido: ${String(type)}.`);
    }
    if (absCents === 0) {
        return 0;
    }
    return type === 'D' ? -absCents : absCents;
}

export function sumClosedCents(centsList: readonly number[]): number {
    let total = 0n;
    for (const cents of centsList) {
        if (!Number.isSafeInteger(cents)) {
            throw new RangeError(`Valor em centavos não é inteiro seguro: ${String(cents)}.`);
        }
        total += BigInt(cents);
    }
    const result = Number(total);
    if (!Number.isSafeInteger(result)) {
        throw new RangeError('Soma em centavos excede o limite de inteiro seguro.');
    }
    return result === 0 ? 0 : result;
}

export function centsToCurrency(cents: number): number {
    if (!Number.isSafeInteger(cents)) {
        throw new RangeError(`Valor em centavos não é inteiro seguro: ${String(cents)}.`);
    }
    return cents === 0 ? 0 : cents / 100;
}
