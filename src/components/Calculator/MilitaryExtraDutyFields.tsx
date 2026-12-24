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
    /** Jornadas extras vão em Créditos Eventuais; a diária de alimentação, em Benefícios. */
    part: 'duty' | 'meal';
    onChange: (values: MilitaryExtraDutyValues) => void;
}

const clamp = (value: string, max: number) => Math.min(max, Math.max(0, Math.floor(Number(value) || 0)));

/** Campos de DEJEM, Atividade Delegada ou diária; os limites vêm da configuração. */
export const MilitaryExtraDutyFields: React.FC<Props> = (props: Props) => {
    const { rules, competence, padrao, values, part, onChange } = props;
    const duty = rules.duty_shift && !rules.duty_shift.excluded_padroes.includes(padrao)
        ? resolveMonth(rules.duty_shift.versions, competence) : undefined;
    const delegated = rules.delegated_activity && !rules.delegated_activity.excluded_padroes.includes(padrao)
        ? rules.delegated_activity : undefined;
    const meal = resolveMonth(rules.meal_allowance?.versions, competence);
    const shift = meal?.shifts.find(item => item.code === values.mealShift) ?? meal?.shifts[0];
    const set = (change: Partial<MilitaryExtraDutyValues>) => onChange({ ...values, ...change });

    const unavailable = part === 'meal' ? !(meal && shift) : !(duty || delegated);
    if (unavailable) {
        return (
            <p className="text-body-sm text-neutral-600 dark:text-neutral-400">
                {part === 'meal'
                    ? 'Não há diária de alimentação cadastrada para esta competência.'
                    : 'Não há jornada extra disponível para o posto e a competência informados.'}
            </p>
        );
    }

    return (
        <>
            {part === 'duty' && duty && (
                <label className="block">
                    <span className={styles.label}>Turnos de {rules.duty_shift!.label} no mês (até {duty.max_shifts})</span>
                    <input type="number" min={0} max={duty.max_shifts} className={styles.input} value={values.dutyShifts}
                        onChange={event => set({ dutyShifts: clamp(event.target.value, duty.max_shifts) })} />
                </label>
            )}
            {part === 'duty' && delegated && (
                <label className="block">
                    <span className={styles.label}>{delegated.label}: total no mês (R$)</span>
                    <input inputMode="decimal" className={styles.input} value={values.delegated} placeholder="0,00"
                        onChange={event => set({ delegated: event.target.value })} />
                </label>
            )}
            {part === 'meal' && meal && shift && (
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
