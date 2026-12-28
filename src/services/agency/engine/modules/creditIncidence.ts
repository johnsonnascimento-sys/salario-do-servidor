import type { CourtConfig } from '../../../../types';
import type { CreditIncidenceVersion, IncidenceCreditId } from '../../../../types/creditIncidence';

const COMPETENCE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Usado só por órgãos cujo poder ainda não tem `credit_incidence_rules`. */
const UNREGISTERED_WITHOUT_PSS: readonly IncidenceCreditId[] = ['funcao', 'aqTreino'];

const validVersion = (version: CreditIncidenceVersion) => Boolean(version) && typeof version.ir === 'boolean' &&
    (version.validFrom === undefined || COMPETENCE.test(version.validFrom)) &&
    (version.validTo == null || COMPETENCE.test(version.validTo));

/** Incidência padrão da verba na competência: cadastro do órgão, depois o do poder. */
export function resolveCreditIncidence(
    config: CourtConfig | undefined,
    event: 'thirteenth' | 'vacation',
    credit: IncidenceCreditId,
    competence = '',
): { ir: boolean; pss: boolean } {
    const versions = config?.creditIncidenceRules?.[event]?.[credit];
    if (versions === undefined) {
        return { ir: true, pss: event === 'thirteenth' && !UNREGISTERED_WITHOUT_PSS.includes(credit) };
    }
    if (!Array.isArray(versions) || versions.length === 0 || !versions.every(validVersion) ||
        (event === 'thirteenth' && versions.some(version => typeof version.pss !== 'boolean'))) {
        throw new Error(`Cadastro de incidência inválido para a verba ${credit}.`);
    }
    // Sem competência, vale a versão aberta.
    const matches = versions.filter(version => COMPETENCE.test(competence)
        ? (version.validFrom === undefined || version.validFrom <= competence) && (version.validTo == null || competence < version.validTo)
        : version.validTo == null);
    if (matches.length !== 1) throw new Error(`Cadastro de incidência sem versão única para a verba ${credit}.`);
    return { ir: matches[0].ir, pss: event === 'thirteenth' && matches[0].pss === true };
}
