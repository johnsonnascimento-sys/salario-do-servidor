import type { CourtConfig } from '../../../../types';
import type { MilitaryPayrollRules, MilitaryRepresentationEntryInput } from '../../../../types/militaryPayroll';
import { roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { calculateMilitaryAviation } from './militaryAviation';
import { calculateMilitaryFixedRemuneration, type MilitaryFixedRemuneration } from './militaryFixedRemuneration';

/** Remuneração de um mês separada como o 13º e as férias precisam. */
export interface MilitaryMonthComposition {
    competence: string;
    fixed: MilitaryFixedRemuneration;
    incorporatedCents: number;
    /** Padrão, RETP, quinquênio, sexta-parte e representação incorporada (LC nº 644/1989, art. 1º, § 1º). */
    permanentCents: number;
    permanentPensionCents: number;
    /** Representação estadual não incorporada; a GAM (P-03) fica fora. */
    representationCents: number;
    representationPensionCents: number;
    hasPendingGam: boolean;
    organicCompensationCents: number;
}

export function composeMilitaryMonth(
    competence: string,
    fixed: MilitaryFixedRemuneration,
    organicCompensationCents: number,
): MilitaryMonthComposition {
    const items = (fixed.representation?.memory.items ?? []).map(item => ({ ...item, cents: roundHalfUpToCents(item.amount) }));
    const sum = (selected: typeof items) => sumClosedCents(selected.map(item => item.cents));
    const incorporated = items.filter(item => item.inAtsAndSixth);
    const current = items.filter(item => !item.inAtsAndSixth && item.organ !== 'gam_pmsp');
    const incorporatedCents = sum(incorporated);
    const permanentCents = sumClosedCents([
        fixed.salaryCents, fixed.gratificationCents, fixed.atsCents, fixed.sixthCents, incorporatedCents,
    ]);
    return {
        competence,
        fixed,
        incorporatedCents,
        permanentCents,
        permanentPensionCents: permanentCents - sum(incorporated.filter(item => item.spprevStatus !== 'included')),
        representationCents: sum(current),
        representationPensionCents: sum(current.filter(item => item.spprevStatus === 'included')),
        hasPendingGam: items.some(item => item.organ === 'gam_pmsp'),
        organicCompensationCents,
    };
}

const coversMonth = (entry: MilitaryRepresentationEntryInput, competence: string) =>
    entry.organ !== 'gam_pmsp'
    && entry.periodStart.slice(0, 7) <= competence
    && (!entry.periodEnd || entry.periodEnd.slice(0, 7) >= competence);

/** Recalcula as mesmas escolhas em outro mês, com a tabela e as regras dele. */
export function calculateMilitaryMonthComposition(
    params: IAgencyCalculationParams,
    rules: MilitaryPayrollRules,
    config: CourtConfig,
    competence: string,
    periodo: number,
): MilitaryMonthComposition {
    const monthParams: IAgencyCalculationParams = {
        ...params,
        competencia: competence,
        periodo,
        militaryRepresentations: params.militaryRepresentations?.filter(entry => coversMonth(entry, competence)),
    };
    const fixed = calculateMilitaryFixedRemuneration(monthParams, rules, config);
    const aviation = calculateMilitaryAviation(
        params.militaryOrganicCompensation, rules, competence,
        sumClosedCents([fixed.salaryCents, fixed.gratificationCents]), fixed.hazard.cents,
    );
    return composeMilitaryMonth(competence, fixed, aviation?.amountCents ?? 0);
}
