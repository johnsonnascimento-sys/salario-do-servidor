import { roundHalfUpToCents, truncateToCents, type DecimalInput } from '../decimalPrecision';

/** Fecha a rubrica em centavos: trunca as que o pagador trunca (`truncated`) e arredonda as demais. */
export const closeStateRubricCents = <Rubric extends string>(truncated: readonly Rubric[] | undefined, rubric: Rubric, value: DecimalInput) =>
    truncated?.includes(rubric) ? truncateToCents(value) : roundHalfUpToCents(value);
