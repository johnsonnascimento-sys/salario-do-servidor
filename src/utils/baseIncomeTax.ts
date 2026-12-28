/** Verbas da base que a pessoa tirou do IR em um lançamento. Guarda só `false`; o restante segue o lançamento. */
export type BaseIncomeTaxChoices = Record<string, boolean>;

interface BasePart { key: string; valor: number; selecionado: boolean }

/** Descarta valores desconhecidos de simulações salvas. */
export function normalizeBaseIncomeTax(value: unknown): BaseIncomeTaxChoices | undefined {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
    const excluded = Object.entries(value).filter(([, taxed]) => taxed === false);
    return excluded.length ? Object.fromEntries(excluded) as BaseIncomeTaxChoices : undefined;
}

/** Fração da base formada por verbas sem IR. */
export function untaxedShare(parts: BasePart[], choices?: BaseIncomeTaxChoices): number {
    if (!choices) return 0;
    const selected = parts.filter(part => part.selecionado);
    const total = selected.reduce((sum, part) => sum + part.valor, 0);
    const untaxed = selected.filter(part => choices[part.key] === false).reduce((sum, part) => sum + part.valor, 0);
    return total > 0 ? untaxed / total : 0;
}

/** Parte do valor pago que fica fora do IR, em centavos inteiros. */
export const untaxedAmount = (amount: number, share: number) => Math.round((amount * share + Number.EPSILON) * 100) / 100;

/** Valor do lançamento que entra na base do IR. */
export const taxableAmount = (amount: number, untaxed = 0) => untaxed ? Math.round((amount - untaxed) * 100) / 100 : amount;
