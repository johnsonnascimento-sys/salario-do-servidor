import type { MilitaryRuleVersion } from '../../../../types/militaryPayroll';
import { resolveMonth } from '../../../config/monthlyRule';

export function requireRule<T extends MilitaryRuleVersion>(versions: T[] | undefined, competence: string, label: string): T {
    const rule = resolveMonth(versions, competence);
    if (!rule) throw new Error(`${label}: não há regra cadastrada para a competência ${competence || 'informada'}.`);
    return rule;
}
