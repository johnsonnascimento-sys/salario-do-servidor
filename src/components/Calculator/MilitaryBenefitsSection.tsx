import React from 'react';
import { resolveMealServiceCompetence, toMealServiceInput } from '../../services/agency/engine/modules/militaryMealService';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { MilitaryInputs, MilitaryMealShiftCode, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { MilitaryCard } from './MilitaryCard';
import { MilitaryShiftRecordsCard } from './MilitaryShiftRecordsCard';
import { PresetGrossSummary } from './PresetGrossSummary';
import { styles } from './styles';

interface Props {
    rules: MilitaryPayrollRules;
    inputs: MilitaryInputs;
    competence: string;
    calculationReady: boolean;
    mealSummary?: { totalUnits: number; maxUnits: number; maxAmount: number; byTier: Array<{ code: string; label: string; shifts: number; units: number; credit: number }> };
    foodAllowance?: { status: 'not_requested' | 'eligible' | 'ineligible_income' | 'pending_income'; days: number; dailyValue: number; limitUfesp: number; limitAmount: number; priorMonthGross: number | null; credit: number; competence: string };
    mealLine?: { label: string; credit: number };
    foodLine?: { label: string; credit: number };
    onChange: (change: Partial<MilitaryInputs>) => void;
}

const MEAL_TIERS: MilitaryMealShiftCode[] = ['8-12', '12-18', '18-24'];

/** Etapa Benefícios da folha militar: diária de alimentação (múltiplas faixas ≤ 30 UFESPs) e auxílio-alimentação. */
export const MilitaryBenefitsSection: React.FC<Props> = ({
    rules,
    inputs,
    competence,
    calculationReady,
    mealSummary,
    foodAllowance,
    mealLine,
    foodLine,
    onChange,
}) => {
    const meal = rules.meal_allowance
        ? resolveMonth<NonNullable<MilitaryPayrollRules['meal_allowance']>['versions'][number]>(rules.meal_allowance.versions, competence)
        : undefined;
    const unitValueOf = (month: string) => rules.reference_unit
        ? resolveMonth<NonNullable<MilitaryPayrollRules['reference_unit']>['versions'][number]>(rules.reference_unit.versions, month)?.value
        : undefined;
    const mealServiceMonth = resolveMealServiceCompetence(inputs, competence);
    const unitValue = unitValueOf(mealServiceMonth);
    const foodUnitValue = unitValueOf(competence);
    const foodRule = rules.food_allowance
        ? resolveMonth<NonNullable<MilitaryPayrollRules['food_allowance']>['versions'][number]>(rules.food_allowance.versions, competence)
        : undefined;
    const maxMonthlyUnits = meal?.max_monthly_units;

    const counts: Record<MilitaryMealShiftCode, number> = {
        '8-12': inputs.mealShiftCounts?.['8-12'] ?? (inputs.mealShift === '8-12' ? inputs.mealShifts : 0),
        '12-18': inputs.mealShiftCounts?.['12-18'] ?? (inputs.mealShift === '12-18' ? inputs.mealShifts : 0),
        '18-24': inputs.mealShiftCounts?.['18-24'] ?? (inputs.mealShift === '18-24' ? inputs.mealShifts : 0),
    };

    const usedUnits = meal
        ? MEAL_TIERS.reduce((sum, code) => {
            const def = meal.shifts.find(item => item.code === code);
            return sum + (def ? counts[code] * def.units : 0);
        }, 0)
        : 0;

    const setTierCount = (code: MilitaryMealShiftCode, rawValue: number, maxShifts: number) => {
        const nextVal = Math.min(maxShifts, Math.floor(Math.max(0, rawValue)));
        const nextCounts = { ...counts, [code]: nextVal };
        onChange({
            mealShiftCounts: nextCounts,
            mealShift: '',
            mealShifts: 0,
        });
    };

    const foodLimit = foodUnitValue && foodRule ? Math.round(foodUnitValue * foodRule.income_limit_ufesp * 100) / 100 : undefined;

    return (
        <div className="space-y-4">
            {meal && (
                <MilitaryCard
                    id="diaria-alimentacao"
                    title={rules.meal_allowance!.label}
                    source={meal.source}
                    help={`Permite combinar faixas no mesmo mês, respeitando o teto combinado${maxMonthlyUnits ? ` de ${maxMonthlyUnits} UFESPs/mês` : ''} (Decreto nº 64.744/2020, art. 3º, parágrafo único). Vedada com alimentação fornecida ou diária de diligência no mesmo serviço.`}
                >
                    <label className="block md:max-w-xs">
                        <span className={styles.label}>Mês do serviço</span>
                        <input
                            type="month"
                            max={competence}
                            className={styles.input}
                            value={mealServiceMonth}
                            onChange={event => onChange({ mealServiceCompetence: toMealServiceInput(event.target.value, competence) })}
                        />
                        <span className="mt-1 block text-body-xs text-neutral-500 dark:text-neutral-400">
                            Define o valor da UFESP. Costuma ser o mês anterior ao da folha.
                        </span>
                    </label>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        {meal.shifts.map(item => {
                            const code = item.code as MilitaryMealShiftCode;
                            const valuePerShift = unitValue ? formatCurrency(Math.round(unitValue * item.units * 100) / 100) : null;
                            return (
                                <label key={item.code} className="block">
                                    <span className={styles.label}>
                                        {item.label}
                                        {valuePerShift ? ` (${valuePerShift})` : ''}
                                    </span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={item.max_shifts}
                                        step={1}
                                        className={styles.input}
                                        value={counts[code] ?? 0}
                                        onChange={event => setTierCount(code, toPositiveNumber(event.target.value), item.max_shifts)}
                                    />
                                    <span className="mt-1 block text-body-xs text-neutral-500 dark:text-neutral-400">
                                        {item.units} UFESP/turno · máx. {item.max_shifts}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                    {maxMonthlyUnits !== undefined && (
                        <p className={`text-body-xs ${usedUnits > maxMonthlyUnits ? 'font-semibold text-error-600 dark:text-error-400' : 'text-neutral-600 dark:text-neutral-400'}`}>
                            Uso mensal combinado: <strong>{usedUnits} / {maxMonthlyUnits} UFESPs</strong>
                            {unitValue ? ` (teto: ${formatCurrency(Math.round(unitValue * maxMonthlyUnits * 100) / 100)})` : ''}.
                        </p>
                    )}
                    <div className="flex flex-col gap-2 pt-1">
                        <label className={styles.checkboxLabel}>
                            <input
                                type="checkbox"
                                className={styles.checkbox}
                                checked={Boolean(inputs.mealProvided)}
                                onChange={event => onChange({ mealProvided: event.target.checked })}
                            />
                            <span>Alimentação fornecida no mesmo serviço (veda diária)</span>
                        </label>
                        <label className={styles.checkboxLabel}>
                            <input
                                type="checkbox"
                                className={styles.checkbox}
                                checked={Boolean(inputs.mealTravelAllowanceConflict)}
                                onChange={event => onChange({ mealTravelAllowanceConflict: event.target.checked })}
                            />
                            <span>Recebeu diária de diligência/viagem no mesmo serviço (veda diária)</span>
                        </label>
                    </div>
                    {calculationReady && mealLine && (
                        <PresetGrossSummary
                            compact
                            lines={[
                                ...(mealSummary && mealSummary.byTier.length > 1
                                    ? mealSummary.byTier.map(t => ({ label: `${t.label} (${t.shifts} turno${t.shifts === 1 ? '' : 's'})`, value: t.credit, isDiscount: false }))
                                    : []),
                                { label: mealLine.label, value: mealLine.credit, isDiscount: false },
                            ]}
                        />
                    )}
                </MilitaryCard>
            )}

            {foodRule && (
                <MilitaryCard
                    id="auxilio-alimentacao"
                    title={rules.food_allowance!.label}
                    source={foodRule.source}
                    help={`Pago por dia efetivamente elegível (${formatCurrency(foodRule.daily_value)}/dia). Elegibilidade avaliada pela retribuição global do mês anterior frente ao limite de ${foodRule.income_limit_ufesp} UFESPs do 1º dia útil do mês de referência (LC nº 1.425/2025, arts. 7º e 9º, II).`}
                >
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <label className="block">
                            <span className={styles.label}>Dias efetivamente elegíveis</span>
                            <input
                                type="number"
                                min={0}
                                max={31}
                                step={1}
                                className={styles.input}
                                value={inputs.foodAllowanceDays ?? 0}
                                onChange={event => onChange({ foodAllowanceDays: Math.min(31, Math.floor(toPositiveNumber(event.target.value))) })}
                            />
                        </label>
                        <label className="block">
                            <span className={styles.label}>Retribuição global do mês anterior (R$)</span>
                            <input
                                type="number"
                                min={0}
                                step="0.01"
                                inputMode="decimal"
                                placeholder="Deixe vazio se desconhecida"
                                className={styles.input}
                                value={inputs.foodAllowancePriorMonthGross ?? ''}
                                onChange={event => {
                                    const raw = event.target.value.trim();
                                    onChange({ foodAllowancePriorMonthGross: raw === '' ? null : toPositiveNumber(raw) });
                                }}
                            />
                            <span className="mt-1 block text-body-xs text-neutral-500 dark:text-neutral-400">
                                Limite {foodRule.income_limit_ufesp} UFESPs{foodLimit !== undefined ? `: ${formatCurrency(foodLimit)}` : ''}. Não é estimado pela folha atual nem bloqueado pelo posto.
                            </span>
                        </label>
                    </div>
                    {calculationReady && foodAllowance && foodAllowance.status === 'pending_income' && (
                        <p role="status" className="text-body-xs text-warning-700 dark:text-warning-300">
                            Elegibilidade pendente: informe a retribuição global do mês anterior.
                        </p>
                    )}
                    {calculationReady && foodAllowance && foodAllowance.status === 'ineligible_income' && (
                        <p role="status" className="text-body-xs text-error-600 dark:text-error-400">
                            Não elegível: retribuição anterior acima do limite de {formatCurrency(foodAllowance.limitAmount)}.
                        </p>
                    )}
                    {calculationReady && foodLine && (
                        <PresetGrossSummary compact lines={[{ label: foodLine.label, value: foodLine.credit, isDiscount: false }]} />
                    )}
                </MilitaryCard>
            )}

            <MilitaryShiftRecordsCard inputs={inputs} onChange={onChange} />
        </div>
    );
};
