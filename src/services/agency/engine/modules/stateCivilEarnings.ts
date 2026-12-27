import type { CourtConfig } from '../../../../types';
import type {
    StateCivilParcel, StateCivilPayrollInput, StateCivilPayrollMemory, StateCivilPayrollRules, StateCivilPendency, StateCivilPosition,
    StateCivilPositions,
} from '../../../../types/stateCivilPayroll';
import { calculateStateCivilFixedRemuneration } from './stateCivilFixedRemuneration';
import { calculateStateCivilGratifications } from './stateCivilGratifications';
import type { StateCivilAddonBase, StateCivilPendencySource } from './stateCivilPendencies';
import { calculateStateCivilQualification } from './stateCivilQualification';
import { calculateStateCivilServiceTime } from './stateCivilServiceTime';

export interface StateCivilEarnings extends Pick<StateCivilPayrollMemory, 'qualification' | 'serviceTime'> {
    position: StateCivilPosition;
    parcels: StateCivilParcel[];
    /** Bases dos adicionais pagos, para os avisos. */
    addonBases: StateCivilAddonBase[];
    pendencies: StateCivilPendencySource[];
    notices: StateCivilPendency[];
}

/** Créditos do mês, na ordem da conta: tabela, gratificações, AQ, quinquênios e sexta-parte. Nada volta para um passo anterior. */
export function calculateStateCivilEarnings(
    input: StateCivilPayrollInput, rules: StateCivilPayrollRules, positions: StateCivilPositions, config: CourtConfig, competence: string,
): StateCivilEarnings {
    const table = calculateStateCivilFixedRemuneration(input, rules, positions, config, competence);
    const { position, initialStep } = table;
    const extra = calculateStateCivilGratifications(input, rules, position, table.referenceCents, competence);
    const monthly = [...table.parcels, ...extra.parcels];
    const qualification = calculateStateCivilQualification(input, rules, competence, {
        position, initialStep, parcels: monthly,
        parcelsAtInitialStep: () => calculateStateCivilFixedRemuneration({ ...input, step: initialStep }, rules, positions, config, competence).parcels,
    });
    const qualified = qualification ? [...qualification.parcels, ...qualification.additions] : monthly;
    const serviceTime = calculateStateCivilServiceTime(input, rules, competence, qualified);
    const paysTime = Boolean(serviceTime?.additions.length);
    return {
        position,
        parcels: serviceTime ? [...serviceTime.parcels, ...serviceTime.additions] : qualified,
        qualification: qualification?.memory,
        serviceTime: serviceTime?.memory,
        addonBases: [
            ...(qualification?.additions.length ? ['qualification' as const] : []),
            ...(paysTime ? ['service_time' as const] : []),
            ...(paysTime && serviceTime!.memory.sixthPart ? ['sixth_part' as const] : []),
        ],
        pendencies: [...extra.pendencies, ...(qualification?.pendencies ?? []), ...(serviceTime?.pendencies ?? [])],
        notices: serviceTime?.notices ?? [],
    };
}
