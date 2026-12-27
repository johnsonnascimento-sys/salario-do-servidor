import React from 'react';
import { missingStateCivilAnswers, stateCivilCompetence, stateCivilInputsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import { VACATION_ID } from '../../services/agency/engine/modules/stateCivilVacation';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { StateCivilVacationInput } from '../../types/stateCivilEvents';
import { stateCivilVacationText } from '../../utils/stateCivilEventText';
import { MilitaryExtraShell } from './MilitaryExtraShell';
import { CheckField, NumberField, TextField } from './MilitaryFields';
import { StateCivilCard, type StateCivilSectionProps } from './StateCivilCard';
import { StateCivilEventResult } from './StateCivilEventResult';
import { styles } from './styles';

interface SelectNumberProps { label: string; value: number | undefined; options: [value: number, label: string][]; onChange: (value: number | undefined) => void }

const SelectNumber: React.FC<SelectNumberProps> = ({ label, value, options, onChange }: SelectNumberProps) => (
    <label className="block">
        <span className={styles.label}>{label}</span>
        <select className={styles.input} value={value ?? ''} onChange={event => onChange(event.target.value ? Number(event.target.value) : undefined)}>
            <option value="">Escolha</option>
            {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
        </select>
    </label>
);

/** Terço de férias: inteiro no primeiro período ou proporcional a cada um, fora das bases do mês. */
export const StateCivilVacationSection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { rules } = courtConfig.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    const { vacation } = inputs;
    const competence = stateCivilCompetence(state);
    const rule = resolveMonth(rules.vacation.versions, competence);
    const rubric = rules.rubrics.find(item => item.id === VACATION_ID);
    const event = memory?.events?.find(item => item.id === VACATION_ID);
    const problem = vacation && missingStateCivilAnswers(courtConfig, competence, inputs).find(item => item.id === 'ferias')?.message;
    const set = (patch: Partial<StateCivilVacationInput>) => vacation && onChange({ vacation: { ...vacation, ...patch } });
    const pensionByDefault = rubric?.bases.spprev === 'yes';
    const entitlement = [rule?.entitlement_days, rule?.reduced_entitlement_days].filter((days): days is number => days !== undefined);

    return (
        <StateCivilCard id="ferias" title="Terço de férias" source={rule?.source} help={rule && (
            <>
                <p>As férias podem ter até {rule.max_periods} períodos, com ao menos {rule.min_period_days} dias cada um. Só o saldo final pode ser menor.</p>
                <p>O terço sai inteiro no primeiro período. Quem fez a opção antes das férias recebe a parte de cada período.</p>
                <p>Se a remuneração ou os dias de direito mudarem depois do pagamento, o Tribunal recalcula o terço. Esta conta não faz esse acerto.</p>
            </>
        )}>
            <label className="block max-w-md">
                <span className={styles.label}>Terço nesta folha</span>
                <select className={styles.input} value={vacation?.option ?? ''} onChange={change => onChange({
                    vacation: change.target.value ? { ...vacation, option: change.target.value as StateCivilVacationInput['option'] } : undefined,
                })}>
                    <option value="">Não entra nesta folha</option>
                    <option value="integral">Inteiro, no primeiro período</option>
                    <option value="proporcional">Proporcional a este período</option>
                </select>
            </label>
            {vacation && rule && (
                <MilitaryExtraShell title="Personalizar terço de férias" saved={vacation} onApply={next => onChange({ vacation: next })} onPersonalizingChange={() => undefined}
                    composition={event?.composition} manualLabel="Valor bruto do terço no demonstrativo (R$)"
                    rows={event ? [{ label: event.creditLabel, gross: event.gross, net: event.net }] : undefined}
                    summary={(
                        <div className="grid max-w-xl grid-cols-1 items-end gap-4 sm:grid-cols-2">
                            <SelectNumber label="Dias de férias no exercício" value={vacation.entitledDays} onChange={entitledDays => set({ entitledDays })}
                                options={entitlement.map((days, index) => [days, index === 0 ? `${days} dias` : `${days} dias (mais de 10 ausências)`])} />
                            {vacation.option === 'proporcional' && (
                                <>
                                    <SelectNumber label="Período desta folha" value={vacation.period} onChange={period => set({ period, ...((period ?? 1) === 1 && { previousDays: undefined }) })}
                                        options={Array.from({ length: rule.max_periods }, (_, index) => [index + 1, `${index + 1}º período`])} />
                                    <NumberField label="Dias deste período" value={vacation.days} onChange={days => set({ days })} />
                                    {(vacation.period ?? 1) > 1 && (
                                        <NumberField label="Dias já gozados nos anteriores" value={vacation.previousDays} onChange={previousDays => set({ previousDays })} />
                                    )}
                                </>
                            )}
                            <TextField type="date" label="Início das férias, se for em outro mês" value={vacation.startDate} onChange={startDate => set({ startDate: startDate || undefined })} />
                        </div>
                    )}>
                    {(draft, change) => inputs.situation === 'so_comissao' ? null : (
                        <CheckField label="Descontar a SPPREV sobre o terço" checked={draft.pension ?? pensionByDefault}
                            onChange={checked => change({ pension: checked === pensionByDefault ? undefined : checked })} />
                    )}
                </MilitaryExtraShell>
            )}
            {problem && <p role="status" className="text-body-sm font-semibold text-warning-800 dark:text-warning-200">{problem}</p>}
            {event && <StateCivilEventResult event={event} memory={memory} detail={event.manual ? 'Valor informado por você' : event.vacation && stateCivilVacationText(event.vacation)} />}
        </StateCivilCard>
    );
};
