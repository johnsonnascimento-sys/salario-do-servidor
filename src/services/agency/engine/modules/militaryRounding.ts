import type { MilitaryPayrollRules, MilitaryTruncatedRubric } from '../../../../types/militaryPayroll';
import type { DecimalInput } from '../decimalPrecision';
import { closeStateRubricCents } from './stateRounding';

export const isTruncatedRubric = (rules: MilitaryPayrollRules, rubric: MilitaryTruncatedRubric) =>
    rules.cents_truncation?.rubrics.includes(rubric) === true;

/** Fecha a rubrica em centavos: trunca as que o pagador trunca e arredonda as demais. */
export const closeRubricCents = (rules: MilitaryPayrollRules, rubric: MilitaryTruncatedRubric, value: DecimalInput) =>
    closeStateRubricCents(rules.cents_truncation?.rubrics, rubric, value);
