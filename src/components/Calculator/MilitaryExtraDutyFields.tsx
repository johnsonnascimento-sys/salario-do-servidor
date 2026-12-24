import React from 'react';
import type { MilitaryPayrollRules } from '../../types/militaryPayroll';
import { resolveMonth } from '../../services/config/monthlyRule';
import { styles } from './styles';

export interface MilitaryExtraDutyValues {
    dutyShifts: number;
    delegated: string;
    mealShift: string;
    mealShifts: number;
}

interface Props {
    rules: MilitaryPayrollRules;
    competence: string;
    padrao: string;
    values: MilitaryExtraDutyValues;
    onChange: (values: MilitaryExtraDutyValues) => void;
}

const clamp = (value: string, max: number) => Math.min(max, Math.max(0, Math.floor(Number(value) || 0)));

/** Campos de DEJEM, Atividade Delegada e diária; os limites vêm da configuração. */
export const MilitaryExtraDutyFields: React.FC<Props> = (props: Props) => {
    const { rules, competence, padrao, values, onChange } = props;
    const duty = rules.duty_shift && !rules.duty_shift.excluded_padroes.includes(padrao)
        ? resolveMonth(rules.duty_shift.versions, competence) : undefined;
    const delegated = rules.delegated_activity && !rules.delegated_activity.excluded_padroes.includes(padrao)
        ? rules.delegated_activity : undefined;
    const meal = resolveMonth(rules.meal_allowance?.versions, competence);
    const shift = meal?.shifts.find(item => item.code === values.mealShift) ?? meal?.shifts[0];
    const set = (change: Partial<MilitaryExtraDutyValues>) => onChange({ ...values, ...change });

    return (
        <>
            {duty && (
                <label className="block">
                    <span className={styles.label}>Turnos de {rules.duty_shift!.label} no mês (até {duty.max_shifts})</span>
                    <input type="number" min={0} max={duty.max_shifts} className={styles.input} value={values.dutyShifts}
                        onChange={event => set({ dutyShifts: clamp(event.target.value, duty.max_shifts) })} />
                </label>
            )}
            {delegated && (
                <label className="block">
                    <span className={styles.label}>{delegated.label}: total no mês (R$)</span>
                    <input inputMode="decimal" className={styles.input} value={values.delegated} placeholder="0,00"
                        onChange={event => set({ delegated: event.target.value })} />
                </label>
            )}
            {meal && shift && (
                <div className="space-y-4">
                    <label className="block">
                        <span className={styles.label}>Duração do turno com diária de alimentação</span>
                        <select className={styles.input} value={shift.code}
                            onChange={event => set({ mealShift: event.target.value, mealShifts: 0 })}>
                            {meal.shifts.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}
                        </select>
                    </label>
                    <label className="block">
                        <span className={styles.label}>Turnos com diária no mês (até {shift.max_shifts})</span>
                        <input type="number" min={0} max={shift.max_shifts} className={styles.input} value={values.mealShifts}
                            onChange={event => set({ mealShift: shift.code, mealShifts: clamp(event.target.value, shift.max_shifts) })} />
                    </label>
                </div>
            )}
        </>
    );
};
