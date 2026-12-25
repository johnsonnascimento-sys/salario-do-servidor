import type { MilitaryInputs } from '../../../../types/militaryPayroll';
import { previousCompetence } from './militaryExtraContext';

/** Marca o mês anterior ao da folha, que acompanha a troca da competência. */
export const MEAL_SERVICE_PREVIOUS_MONTH = 'anterior';

/** Mês do serviço da diária de alimentação; holerites salvos sem o campo usam o mês da folha. */
export const resolveMealServiceCompetence = (inputs: Pick<MilitaryInputs, 'mealServiceCompetence'>, competence: string): string =>
    inputs.mealServiceCompetence === MEAL_SERVICE_PREVIOUS_MONTH
        ? previousCompetence(competence)
        : inputs.mealServiceCompetence || competence;

/** Valor a guardar quando a pessoa escolhe um mês: o anterior continua acompanhando a folha. */
export const toMealServiceInput = (month: string, competence: string): string =>
    !month || month === previousCompetence(competence) ? MEAL_SERVICE_PREVIOUS_MONTH : month;
