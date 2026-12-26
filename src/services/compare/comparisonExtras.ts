import type { CourtConfig } from '../../types/config';
import type { CalculatorState } from '../../types/calculatorState';
import type { MilitaryMealShiftCode, MilitaryMealShiftCounts, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { calculateTrainingAq, getPeriodData } from '../agency/engine/modules/baseCalculations';
import { resolveUfespForCompetence } from '../agency/engine/modules/militaryFiscalUnits';
import { MEAL_SERVICE_PREVIOUS_MONTH, resolveMealServiceCompetence } from '../agency/engine/modules/militaryMealService';
import { resolveMonth } from '../config/monthlyRule';
import { isAqTitleAllowedForCareer, isVrAqPeriod, resolveOrgCapabilities } from '../config/orgCapabilities';
import { AQ_VR_TITLE_OPTIONS, AQ_VR_TRAINING_OPTIONS } from '../config/orgCapabilityDefaults';
import { qualificationLabel } from './comparisonLabels';

/** `value` é a fração usada pelo motor: múltiplo do valor de referência ou percentual do vencimento. */
export interface QualificationOption {
  value: number;
  label: string;
  amount: number;
}

export interface QualificationOptions {
  titles: QualificationOption[];
  training: QualificationOption[];
}

export interface MilitaryFoodOptions {
  /** Auxílio por dia de serviço, só para quem ganhou até o limite no mês anterior. */
  allowance?: { label: string; dailyValue: number; incomeLimit: number };
  /** Diária por turno, com limite por faixa e limite mensal somando as faixas. */
  meals?: {
    label: string;
    maxUnits: number;
    maxAmount: number;
    tiers: Array<{ code: MilitaryMealShiftCode; label: string; units: number; maxShifts: number; amount: number }>;
  };
}

export const MAX_FOOD_DAYS = 31;

const roundCents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const wholeUpTo = (value: number | undefined, max: number) => Math.min(max, Math.max(0, Math.floor(value ?? 0) || 0));

/** Mesmas opções do simulador, com o valor de cada uma no cargo e no padrão escolhidos. */
export function resolveQualificationOptions(config: CourtConfig, periodo: number, cargo: string, padrao: string): QualificationOptions {
  const { salario, valorVR } = getPeriodData(periodo, config);
  const base = Number(salario[cargo]?.[padrao] ?? 0);
  const { normativeProfile, titleOptions, trainingOptions } = resolveOrgCapabilities(config).aq;
  const usesVr = isVrAqPeriod(periodo, config);
  const describe = (amount: (value: number) => number) => ({ value, label }: { value: number; label: string }) =>
    ({ value, label: value === 0 ? 'Não recebe' : qualificationLabel(label), amount: roundCents(amount(value)) });

  return usesVr
    ? { titles: AQ_VR_TITLE_OPTIONS.map(describe((value) => valorVR * value)), training: AQ_VR_TRAINING_OPTIONS.map(describe((value) => valorVR * value)) }
    : {
        titles: titleOptions.filter(({ value }) => isAqTitleAllowedForCareer(normativeProfile, cargo, value)).map(describe((value) => base * value)),
        training: trainingOptions.map(describe((value) => calculateTrainingAq(base, value, config))),
      };
}

/** Campos do simulador que recebem o adicional, conforme a regra do período. */
export const qualificationState = (config: CourtConfig, periodo: number, title = 0, training = 0): Partial<CalculatorState> =>
  isVrAqPeriod(periodo, config) ? { aqTituloVR: title, aqTreinoVR: training } : { aqTituloPerc: title, aqTreinoPerc: training };

export function resolveMilitaryFoodOptions(rules: MilitaryPayrollRules, competence: string): MilitaryFoodOptions {
  // Como na simulação nova, a diária usa a unidade fiscal do mês anterior ao da folha.
  const mealMonth = resolveMealServiceCompetence({ mealServiceCompetence: MEAL_SERVICE_PREVIOUS_MONTH }, competence);
  const allowance = resolveMonth(rules.food_allowance?.versions, competence);
  const meals = resolveMonth(rules.meal_allowance?.versions, mealMonth);
  const mealUnit = meals && resolveUfespForCompetence(rules, mealMonth).value;
  return {
    ...(allowance ? {
      allowance: {
        label: rules.food_allowance!.label,
        dailyValue: allowance.daily_value,
        incomeLimit: roundCents(resolveUfespForCompetence(rules, competence).value * allowance.income_limit_ufesp),
      },
    } : {}),
    ...(meals && mealUnit && meals.max_monthly_units ? {
      meals: {
        label: rules.meal_allowance!.label,
        maxUnits: meals.max_monthly_units,
        maxAmount: roundCents(mealUnit * meals.max_monthly_units),
        tiers: meals.shifts.map((shift) => ({
          code: shift.code as MilitaryMealShiftCode, label: shift.label, units: shift.units,
          maxShifts: shift.max_shifts, amount: roundCents(mealUnit * shift.units),
        })),
      },
    } : {}),
  };
}

/** Quantos turnos cabem na faixa, dado o que as outras já usam do limite mensal. */
export function remainingMealShifts(meals: NonNullable<MilitaryFoodOptions['meals']>, counts: MilitaryMealShiftCounts, code: MilitaryMealShiftCode): number {
  const others = meals.tiers.reduce((sum, tier) => sum + (tier.code === code ? 0 : (counts[tier.code] ?? 0) * tier.units), 0);
  const tier = meals.tiers.find((item) => item.code === code);
  return tier ? Math.max(0, Math.min(tier.maxShifts, Math.floor((meals.maxUnits - others) / tier.units))) : 0;
}

/** Ajusta dias e turnos aos limites da norma, porque o motor recusa quantidades acima deles. */
export function resolveMilitaryFoodSelection(
  food: MilitaryFoodOptions, wantedDays: number | undefined, wantedShifts: MilitaryMealShiftCounts | undefined
): { foodDays: number; mealShifts: MilitaryMealShiftCounts } {
  const mealShifts = (food.meals?.tiers ?? []).reduce<MilitaryMealShiftCounts>((counts, { code }) => {
    const shifts = wholeUpTo(wantedShifts?.[code], remainingMealShifts(food.meals!, counts, code));
    return shifts > 0 ? { ...counts, [code]: shifts } : counts;
  }, {});
  return { foodDays: food.allowance ? wholeUpTo(wantedDays, MAX_FOOD_DAYS) : 0, mealShifts };
}
