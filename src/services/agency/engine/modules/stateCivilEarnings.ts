import type { CourtConfig } from '../../../../types';
import type {
    StateCivilParcel, StateCivilPayrollInput, StateCivilPayrollMemory, StateCivilPayrollRules, StateCivilPendency, StateCivilPosition,
    StateCivilPositions,
} from '../../../../types/stateCivilPayroll';
import { calculateStateCivilTableRemuneration, stateCivilExercise, stateCivilOwnWorkplace } from './stateCivilCommission';
import { calculateStateCivilGratifications, hasFixedAmountInTable } from './stateCivilGratifications';
import type { StateCivilAddonBase, StateCivilPendencySource } from './stateCivilPendencies';
import { calculateStateCivilPermanence } from './stateCivilPermanence';
import { calculateStateCivilQualification } from './stateCivilQualification';
import { calculateStateCivilServiceTime } from './stateCivilServiceTime';
import { calculateStateCivilSubstitution } from './stateCivilSubstitution';

export interface StateCivilEarnings extends Pick<StateCivilPayrollMemory, 'qualification' | 'serviceTime'> {
    position: StateCivilPosition;
    /** Cargo em comissão do servidor efetivo. */
    commissionPosition?: StateCivilPosition;
    parcels: StateCivilParcel[];
    /** Bases dos adicionais pagos, para os avisos. */
    addonBases: StateCivilAddonBase[];
    pendencies: StateCivilPendencySource[];
    notices: StateCivilPendency[];
}

/** Só quando os décimos abatem de uma diferença: a pessoa confere se há Gratificação Judiciária no valor. */
function incorporatedNotice(input: StateCivilPayrollInput, parcels: StateCivilParcel[]): StateCivilPendency[] {
    const differences = parcels.filter(parcel => parcel.difference?.incorporated || parcel.segments?.some(item => item.incorporated));
    return differences.length === 0 || input.incorporatedJudicialAmount ? [] : [{
        id: 'decimos_na_diferenca', subjects: differences.map(parcel => parcel.label), affectsNet: true,
        message: 'Os décimos do salário base são abatidos da diferença. Se o valor informado inclui décimos de Gratificação Judiciária, diga quanto em Vantagens pessoais: essa parte não abate.',
    }];
}

/** Créditos do mês, na ordem da conta: tabela, gratificações, substituição, AQ, quinquênios, sexta-parte e abono. Nada volta para um passo anterior. */
export function calculateStateCivilEarnings(
    input: StateCivilPayrollInput, rules: StateCivilPayrollRules, positions: StateCivilPositions, config: CourtConfig, competence: string,
    pensionCutCents = 0,
): StateCivilEarnings {
    const table = calculateStateCivilTableRemuneration(input, rules, positions, config, competence);
    const { position, initialStep, commission } = table;
    const extra = calculateStateCivilGratifications(input, rules, {
        position: commission?.position ?? position, workplace: stateCivilExercise(input).workplace,
        hasFixedAmount: hasFixedAmountInTable(position, { workplace: stateCivilOwnWorkplace(input) }),
    }, table.referenceCents, competence);
    const substitution = calculateStateCivilSubstitution(input, rules, positions, config, competence);
    const monthly = [...table.parcels, ...extra.parcels, ...substitution.parcels];
    const qualification = calculateStateCivilQualification(input, rules, competence, {
        positions: commission ? [position, commission.position] : [position],
        initialStep,
        initialCommissionStep: commission?.initialStep,
        parcels: monthly,
        substitutionsAboveInitial: substitution.atInitialStep.some((item, index) => item.step !== input.substitutions![index].step),
        parcelsAtInitialStep: () => {
            const initial = {
                ...input, step: initialStep, substitutions: substitution.atInitialStep,
                ...(input.commission && commission && { commission: { ...input.commission, step: commission.initialStep } }),
            };
            return [
                ...calculateStateCivilTableRemuneration(initial, rules, positions, config, competence).parcels,
                ...calculateStateCivilSubstitution(initial, rules, positions, config, competence).parcels,
            ];
        },
    });
    const qualified = qualification ? [...qualification.parcels, ...qualification.additions] : monthly;
    const serviceTime = calculateStateCivilServiceTime(input, rules, competence, qualified);
    const earned = serviceTime ? [...serviceTime.parcels, ...serviceTime.additions] : qualified;
    const permanence = calculateStateCivilPermanence(input, rules, config, competence, earned, position, pensionCutCents);
    const paysTime = Boolean(serviceTime?.additions.length);
    return {
        position,
        commissionPosition: commission?.position,
        parcels: [...earned, ...permanence.parcels],
        qualification: qualification?.memory,
        serviceTime: serviceTime?.memory,
        addonBases: [
            ...(qualification?.additions.length ? ['qualification' as const] : []),
            ...(paysTime ? ['service_time' as const] : []),
            ...(paysTime && serviceTime!.memory.sixthPart ? ['sixth_part' as const] : []),
        ],
        pendencies: [...extra.pendencies, ...substitution.pendencies, ...(qualification?.pendencies ?? []), ...(serviceTime?.pendencies ?? [])],
        notices: [...table.notices, ...extra.notices, ...incorporatedNotice(input, monthly), ...substitution.notices, ...(qualification?.notices ?? []),
            ...(serviceTime?.notices ?? []), ...permanence.notices],
    };
}
