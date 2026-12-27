import React from 'react';
import { Plus } from 'lucide-react';
import { stateCivilPositionOf } from '../../services/agency/adapters/stateCivilAddons';
import {
    changeStateCivilSubstitution,
    formatCompetence,
    stateCivilCompetence,
    stateCivilInputsOf,
    stateCivilParcelsOf,
    stateCivilPositionOptions,
    stateCivilSteps,
} from '../../services/agency/adapters/stateCivilStateToParams';
import { stateCivilSubstitutionProblem, DESIGNATION_ID, SUBSTITUTION_ID, substitutionRubricOf } from '../../services/agency/engine/modules/stateCivilSubstitution';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { StateCivilSubstitutionInput, StateCivilWorkplaceId } from '../../types/stateCivilPayroll';
import { getCalendarMonthBounds } from '../../utils/calendarDaySelection';
import { STATE_CIVIL_WORKPLACE_LABELS } from '../../utils/stateCivilPayslip';
import { CalendarDayEditor, CalendarDayModes } from './cards/CalendarDayEditor';
import { parseStateCivilNumber, StateCivilCard, StateCivilParcelResult, StateCivilPendencyNotes, StateCivilYesNo, type StateCivilSectionProps } from './StateCivilCard';
import { styles } from './styles';

/** Diferença por dia de substituição, em um ou mais cargos, períodos e meses. */
export const StateCivilSubstitutionSection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { rules, positions } = courtConfig.stateCivilPayroll!;
    const competence = stateCivilCompetence(state);
    const bounds = getCalendarMonthBounds(competence);
    const items = stateCivilInputsOf(state).substitutions ?? [];
    const labelOf = (id: string) => rules.rubrics.find(item => item.id === id)?.label ?? 'Substituição';
    const label = labelOf(SUBSTITUTION_ID);
    const asksKind = rules.rubrics.some(item => item.id === DESIGNATION_ID);
    const parcels = stateCivilParcelsOf(state, courtConfig, memory).filter(parcel => parcel.origin === 'substituicao');
    const problem = positions && stateCivilSubstitutionProblem(items, rules, positions, courtConfig, competence);
    const update = (id: number, patch: Partial<StateCivilSubstitutionInput>) =>
        onChange({ substitutions: changeStateCivilSubstitution(courtConfig, competence, items, id, patch) });
    const add = () => onChange({ substitutions: [...items, {
        id: Math.max(0, ...items.map(item => item.id)) + 1, positionId: '', workplace: 'geral', step: '', period: { modo: 'dias' }, quantity: null,
    }] });

    return (
        <StateCivilCard id="substituicao" title={label} source={resolveMonth(rules.substitution.versions, competence)?.source} help={
            <>
                <p>Paga, por dia, o que falta entre a sua tabela e a do cargo substituído. Quem responde por cargo vago recebe do mesmo jeito.</p>
                <p>A lei prevê substituição de Secretário, Diretor, Coordenador, Supervisor de Serviço, Chefe de Seção Técnica, Chefe de Seção e Assistente Jurídico.</p>
                <p>Na designação, a diferença entra nos quinquênios e na sexta-parte. O tutorial da folha não trata da substituição eventual, e a conta a deixa de fora.</p>
                <p>Nas suas férias, a diferença só continua para quem a recebe há mais de um ano.</p>
            </>
        }>
            {items.map((item, index) => {
                const position = stateCivilPositionOf(courtConfig, competence, item);
                const prefix = `substituicao-${item.id}`;
                const name = `Substituição ${index + 1}`;
                return (
                    <fieldset key={item.id} className="min-w-0 space-y-4 border-t border-neutral-200 pt-3 dark:border-neutral-800 sm:rounded-xl sm:border sm:p-4">
                        <legend className="pr-2 text-body font-semibold text-neutral-800 dark:text-neutral-100 sm:px-1">{name}</legend>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <label className="block md:col-span-2">
                                <span className={styles.label}>Cargo substituído</span>
                                <select className={styles.input} value={position?.id ?? ''} onChange={event => update(item.id, { positionId: event.target.value })}>
                                    {!position && <option value="">Escolha o cargo substituído</option>}
                                    {stateCivilPositionOptions(courtConfig, competence, 'so_comissao').map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
                                </select>
                            </label>
                            <label className="block">
                                <span className={styles.label}>Lotação do cargo substituído</span>
                                <select className={styles.input} value={item.workplace} disabled={!position}
                                    onChange={event => update(item.id, { workplace: event.target.value as StateCivilWorkplaceId })}>
                                    {(Object.keys(STATE_CIVIL_WORKPLACE_LABELS) as StateCivilWorkplaceId[]).map(workplace => {
                                        const offered = !position || Boolean(position.workplaces[workplace]);
                                        return <option key={workplace} value={workplace} disabled={!offered}>{STATE_CIVIL_WORKPLACE_LABELS[workplace]}{offered ? '' : ' (sem tabela para este cargo)'}</option>;
                                    })}
                                </select>
                            </label>
                            <label className="block">
                                <span className={styles.label}>Nível pago</span>
                                <select className={styles.input} value={item.step} disabled={!position} onChange={event => update(item.id, { step: event.target.value })}>
                                    {!position && <option value={item.step}>Escolha o cargo primeiro</option>}
                                    {stateCivilSteps(courtConfig, competence, position?.reference).map(([step]) => <option key={step} value={step}>{step}</option>)}
                                </select>
                            </label>
                        </div>
                        {asksKind && <StateCivilYesNo name={`${prefix}-tipo`} legend="Qual é o tipo de substituição?" value={item.designated}
                            hint="A designação aparece no contracheque com o código 011.001 (cargo vago) ou 011.002 (substituição). Na dúvida, confira a portaria ou pergunte à SGP."
                            options={{ yes: 'Designação em substituição ou em cargo vago', no: 'Substituição eventual' }} onChange={designated => update(item.id, { designated })} />}
                        <CalendarDayModes name={`${prefix}-modo`} mode={item.period.modo} context={name} styles={styles}
                            onChange={modo => update(item.id, { period: { ...item.period, modo,
                                ...(modo === 'datas' && !item.period.intervalos?.length && { intervalos: [{ dataInicio: '', dataFim: '' }] }) } })} />
                        {item.period.modo === 'dias' ? (
                            <label className="block max-w-xs">
                                <span className={styles.label}>Dias em {formatCompetence(competence)}</span>
                                <input type="number" inputMode="numeric" min={1} max={Number(bounds?.max.slice(-2))} step={1} className={styles.input}
                                    value={item.quantity ?? ''} onChange={event => update(item.id, { quantity: parseStateCivilNumber(event.target.value) })} />
                            </label>
                        ) : (
                            <CalendarDayEditor period={item.period} update={patch => update(item.id, { period: { ...item.period, ...patch } })}
                                fieldPrefix={prefix} monthEnd={bounds?.max} disabled={false} styles={styles} />
                        )}
                        <button type="button" aria-label={`Remover ${name.toLowerCase()}`} onClick={() => onChange({ substitutions: items.filter(other => other.id !== item.id) })}
                            className="min-h-11 text-body-sm font-semibold text-error-700 hover:underline dark:text-error-300">Remover substituição</button>
                    </fieldset>
                );
            })}
            {problem && <p role="status" className="text-body-sm font-semibold text-warning-800 dark:text-warning-200">{problem}</p>}
            <button type="button" onClick={add}
                className="inline-flex min-h-11 items-center gap-2 text-body-sm font-semibold text-secondary-800 hover:underline dark:text-secondary-300">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {items.length === 0 ? 'Informar substituição' : 'Adicionar outra substituição'}
            </button>
            {parcels.length > 0 ? <StateCivilParcelResult parcels={parcels} memory={memory} label={label} />
                : items.length > 0 && <StateCivilPendencyNotes memory={memory} subjects={[...new Set(items.map(item => labelOf(substitutionRubricOf(item))))]} />}
        </StateCivilCard>
    );
};
