import type { CourtConfig } from '../../../types';
import type { StateCivilPayrollInput } from '../../../types/stateCivilPayroll';
import { calculateStateCivilEarnings } from '../engine/modules/stateCivilEarnings';
import type { StateCivilEventContext } from '../engine/modules/stateCivilEvents';
import { calculateStateCivilLeaveCash } from '../engine/modules/stateCivilLeaveCash';
import { calculateStateCivilThirteenth } from '../engine/modules/stateCivilThirteenth';
import { calculateStateCivilVacation } from '../engine/modules/stateCivilVacation';
import type { IAgencyCalculationParams } from '../engine/types';

export type StateCivilEventAnswerId = 'decimo_terceiro' | 'ferias' | 'pecunia';

const EVENTS: { id: StateCivilEventAnswerId; calculate: (context: StateCivilEventContext) => unknown }[] = [
    { id: 'decimo_terceiro', calculate: calculateStateCivilThirteenth },
    { id: 'ferias', calculate: calculateStateCivilVacation },
    { id: 'pecunia', calculate: calculateStateCivilLeaveCash },
];

/** Primeira pergunta em aberto de cada evento, dita pelo próprio motor. */
export function missingStateCivilEventAnswers(config: CourtConfig, competence: string, input: StateCivilPayrollInput) {
    const { rules, positions } = config.stateCivilPayroll!;
    if (!positions || (!input.thirteenth && !input.vacation && !input.leaveCash)) return [];
    const params = { agencyConfig: config, competencia: competence, dependents: 0 } as unknown as IAgencyCalculationParams;
    let context: StateCivilEventContext;
    try {
        const { parcels } = calculateStateCivilEarnings(input, rules, positions, config, competence);
        context = { params, config, rules, positions, input, competence, parcels };
    } catch {
        return []; // Erro da folha do mês: o cálculo completo diz o motivo.
    }
    return EVENTS.flatMap(({ id, calculate }) => {
        try {
            calculate(context);
            return [];
        } catch (error) {
            return [{ id, message: error instanceof Error ? error.message : 'Revise os dados do evento.' }];
        }
    });
}
