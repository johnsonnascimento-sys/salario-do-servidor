import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { resolveFiscalUnit, type ResolvedFiscalUnit } from './stateFiscalUnits';

export { resolveFiscalUnit, resolveUfespForCompetence, type ResolvedFiscalUnit } from './stateFiscalUnits';

export const resolveUbvForCompetence = (rules: MilitaryPayrollRules, competence: string): ResolvedFiscalUnit =>
    resolveFiscalUnit(rules.ubv_unit, competence, 'UBV');
