import type { MilitaryResultsBonusConfig } from '../../../../types/militaryPayroll';
import { resolveMonth, validCompetence } from '../../../config/monthlyRule';

export { formatPercent, requireLimit, requireRule, resolveStateReferences as resolveMilitaryReferences } from './stateRuleVersions';

/**
 * Regra da BR do mês. Sem ato que alcance o mês e com `projection_allowed`, devolve como projeção o último ato
 * encerrado antes dele. Antes do primeiro ato, ou com vigência parcial ou sobreposta no mês, não há regra.
 */
export function resolveResultsBonusRule(config: MilitaryResultsBonusConfig | undefined, competence: string) {
    const exact = resolveMonth(config?.versions, competence);
    if (exact) return { rule: exact, projected: false };
    if (!config?.projection_allowed || !validCompetence(competence)) return undefined;
    const reaches = config.versions.some(version => version.valid_from.slice(0, 7) <= competence
        && (!version.valid_to || version.valid_to.slice(0, 7) >= competence));
    if (reaches) return undefined;
    const [previous] = config.versions
        .filter(version => version.valid_to && version.valid_to.slice(0, 7) < competence && version.source?.trim())
        .sort((a, b) => b.valid_to!.localeCompare(a.valid_to!));
    return previous ? { rule: previous, projected: true } : undefined;
}
