import React from 'react';
import { Plus } from 'lucide-react';
import { missingStateCivilAnswers, stateCivilCompetence, stateCivilInputsOf, stateCivilParcelsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import { SUBSTITUTION_IDS } from '../../services/agency/engine/modules/stateCivilSubstitution';
import { THIRTEENTH_ID } from '../../services/agency/engine/modules/stateCivilThirteenth';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { StateCivilAverageInput, StateCivilThirteenthInput } from '../../types/stateCivilEvents';
import type { StateCivilRubric } from '../../types/stateCivilPayroll';
import { stateCivilThirteenthText } from '../../utils/stateCivilEventText';
import { formatPercentValue } from '../../utils/stateCivilPayslip';
import { MilitaryExtraShell } from './MilitaryExtraShell';
import { CheckField, NumberField, TextField } from './MilitaryFields';
import { StateCivilCard, StateCivilYesNo, stateCivilTextClass, type StateCivilSectionProps } from './StateCivilCard';
import { StateCivilEventResult } from './StateCivilEventResult';
import { styles } from './styles';

const removeClass = 'min-h-11 text-body-sm font-semibold text-error-700 hover:underline dark:text-error-300';
const addClass = 'inline-flex min-h-11 items-center gap-2 text-body-sm font-semibold text-secondary-800 hover:underline dark:text-secondary-300';
const hintClass = 'text-body-xs text-neutral-600 dark:text-neutral-400';

interface FieldsProps { thirteenth: StateCivilThirteenthInput; year: number; set: (patch: Partial<StateCivilThirteenthInput>) => void }

/** Ingresso, saída e afastamentos: só para quem não trabalhou o ano inteiro. */
const PartialYearFields: React.FC<FieldsProps> = ({ thirteenth, year, set }: FieldsProps) => {
    const periods = thirteenth.unpaidPeriods ?? [];
    const update = (id: string, patch: { start?: string; end?: string }) => set({ unpaidPeriods: periods.map(item => item.id === id ? { ...item, ...patch } : item) });
    return (
        <div className="space-y-4">
            <div className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField type="date" label={`Ingresso, se foi em ${year}`} value={thirteenth.startDate} onChange={startDate => set({ startDate: startDate || undefined })} />
                <TextField type="date" label={`Último dia de serviço, se saiu em ${year}`} value={thirteenth.endDate} onChange={endDate => set({ endDate: endDate || undefined })} />
            </div>
            {periods.map((item, index) => (
                <fieldset key={item.id} className="min-w-0">
                    <legend className="text-body-sm font-semibold text-neutral-800 dark:text-neutral-100">Afastamento sem vencimentos {index + 1}</legend>
                    <div className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
                        <TextField type="date" label="Início do afastamento" value={item.start} onChange={start => update(item.id, { start })} />
                        <TextField type="date" label="Fim do afastamento" value={item.end} onChange={end => update(item.id, { end })} />
                    </div>
                    <button type="button" className={removeClass} aria-label={`Remover afastamento ${index + 1}`}
                        onClick={() => set({ unpaidPeriods: periods.filter(other => other.id !== item.id) })}>Remover afastamento</button>
                </fieldset>
            ))}
            <button type="button" className={addClass} onClick={() => set({ unpaidPeriods: [...periods, { id: String(Math.max(0, ...periods.map(item => Number(item.id))) + 1), start: '', end: '' }] })}>
                <Plus className="h-4 w-4" aria-hidden="true" />Informar afastamento sem vencimentos
            </button>
        </div>
    );
};

/** Histórico do ano de cada parcela que entra pela média. */
const AverageFields: React.FC<FieldsProps & { rubrics: StateCivilRubric[]; received: string[] }> = ({ thirteenth, year, set, rubrics, received }: FieldsProps & { rubrics: StateCivilRubric[]; received: string[] }) => {
    const update = (id: string, patch: StateCivilAverageInput) => set({ averages: { ...thirteenth.averages, [id]: { ...thirteenth.averages?.[id], ...patch } } });
    const fields = ({ id, label }: StateCivilRubric) => (
        <div key={id} className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
            {SUBSTITUTION_IDS.includes(id) ? (
                <NumberField label={`${label}: total recebido em ${year} (R$)`} kind="money" value={thirteenth.averages?.[id]?.total} onChange={total => update(id, { total })} />
            ) : (
                <>
                    <NumberField label={`${label}: meses recebidos em ${year}`} max={12} value={thirteenth.averages?.[id]?.months} onChange={months => update(id, { months })} />
                    {!received.includes(id) && (
                        <NumberField label={`${label}: valor mensal (R$)`} kind="money" value={thirteenth.averages?.[id]?.monthly} onChange={monthly => update(id, { monthly })} />
                    )}
                </>
            )}
        </div>
    );
    const current = rubrics.filter(item => received.includes(item.id));
    const others = rubrics.filter(item => !received.includes(item.id));
    return (
        <div className="space-y-4">
            {current.length > 0 && <p className={hintClass}>Estas parcelas entram pela média do ano. No ano completo, vale o maior entre a média e o valor deste mês.</p>}
            {current.map(fields)}
            {others.length > 0 && (
                <details className="rounded-xl border border-neutral-200 px-4 py-2 dark:border-neutral-800">
                    <summary className="min-h-11 cursor-pointer py-2.5 text-body-sm font-semibold text-neutral-800 dark:text-neutral-100">Recebi outra parcela variável em {year}</summary>
                    <div className="space-y-4 pb-2">{others.map(fields)}</div>
                </details>
            )}
        </div>
    );
};

/** 13º salário: antecipação ou acerto, fora das bases do mês. */
export const StateCivilThirteenthSection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { rules } = courtConfig.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    const { thirteenth } = inputs;
    const competence = stateCivilCompetence(state);
    const rule = resolveMonth(rules.thirteenth.versions, competence);
    const year = Number(competence.slice(0, 4));
    const event = memory?.events?.find(item => item.id === THIRTEENTH_ID);
    const problem = thirteenth && missingStateCivilAnswers(courtConfig, competence, inputs).find(item => item.id === 'decimo_terceiro')?.message;
    const averages = rules.rubrics.filter(item => item.bases.thirteenth === 'average');
    const received = stateCivilParcelsOf(state, courtConfig, memory).map(parcel => parcel.id);
    const set = (patch: Partial<StateCivilThirteenthInput>) => thirteenth && onChange({ thirteenth: { ...thirteenth, ...patch } });
    const complementary = rules.thirteenth.complementary_pension;

    return (
        <StateCivilCard id="decimo-terceiro" title="13º salário" source={rule?.source} help={rule && (
            <>
                <p>A antecipação paga {formatPercentValue(rule.advance_percent)} das parcelas permanentes do mês anterior, sem descontos. Ela sai no mês do aniversário ou, a pedido, no início das férias.</p>
                <p>O acerto sai em dezembro ou na saída. Cada mês com {rule.min_days_per_month} dias ou mais de serviço vale um doze avos. Os descontos incidem sobre o 13º inteiro.</p>
            </>
        )}>
            <label className="block max-w-md">
                <span className={styles.label}>13º nesta folha</span>
                <select className={styles.input} value={thirteenth?.part ?? ''} onChange={change => onChange({
                    // As respostas ficam ao trocar de parte; ao retirar, o 13º recomeça sem resposta.
                    thirteenth: change.target.value ? { ...thirteenth, part: change.target.value as StateCivilThirteenthInput['part'] } : undefined,
                })}>
                    <option value="">Não entra nesta folha</option>
                    <option value="antecipacao">Antecipação</option>
                    <option value="acerto">Acerto do ano</option>
                </select>
            </label>
            {thirteenth && (
                <MilitaryExtraShell title="Personalizar 13º salário" saved={thirteenth} onApply={next => onChange({ thirteenth: next })} onPersonalizingChange={() => undefined}
                    composition={event?.composition}
                    manualLabel={thirteenth.part === 'antecipacao' ? 'Valor bruto da antecipação no demonstrativo (R$)' : 'Valor bruto do 13º inteiro no demonstrativo (R$)'}
                    rows={event ? [{ label: event.creditLabel, gross: event.gross, net: event.net }] : undefined}
                    summary={thirteenth.part === 'antecipacao' ? (
                        <div className="space-y-4">
                            <p className={stateCivilTextClass}>Insalubridade, representação e substituição entram só no acerto. Os descontos também.</p>
                            <div className="max-w-xs">
                                <TextField type="date" label={`Ingresso, se foi em ${year}`} value={thirteenth.startDate} onChange={startDate => set({ startDate: startDate || undefined })} />
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <StateCivilYesNo name="decimo-terceiro-ano" legend={`Você trabalhou o ano inteiro de ${year}?`} value={thirteenth.fullYear}
                                hint="Responda não se ingressou, saiu ou teve afastamento sem vencimentos neste ano."
                                options={{ yes: 'Sim, o ano inteiro', no: 'Não, só parte do ano' }} onChange={fullYear => set({ fullYear })} />
                            {thirteenth.fullYear === false && <PartialYearFields thirteenth={thirteenth} year={year} set={set} />}
                            <div className="max-w-xs space-y-2">
                                <NumberField label={`Antecipação já recebida em ${year}, valor bruto (R$)`} kind="money" value={thirteenth.advanceReceived} onChange={advanceReceived => set({ advanceReceived })} />
                                <p className={hintClass}>Se não recebeu, informe 0.</p>
                                {inputs.alimony?.mode === 'percentual' && (thirteenth.advanceReceived ?? 0) > 0 && (
                                    <NumberField label="Pensão alimentícia já descontada na antecipação (R$)" kind="money" value={thirteenth.alimonyPaid} onChange={alimonyPaid => set({ alimonyPaid })} />
                                )}
                            </div>
                            <AverageFields thirteenth={thirteenth} year={year} set={set} rubrics={averages} received={received} />
                        </div>
                    )}>
                    {(draft, change) => draft.part === 'acerto' ? (
                        <div className="space-y-3">
                            <p className={hintClass}>As parcelas permanentes aparecem inteiras, antes dos avos. As médias já estão divididas por 12.</p>
                            {complementary && (inputs.complementaryPercent ?? 0) > 0 && (
                                <CheckField label="Descontar a SP-PREVCOM sobre o 13º" checked={draft.complementaryPension ?? complementary.default}
                                    onChange={checked => change({ complementaryPension: checked === complementary.default ? undefined : checked })} />
                            )}
                        </div>
                    ) : null}
                </MilitaryExtraShell>
            )}
            {problem && <p role="status" className="text-body-sm font-semibold text-warning-800 dark:text-warning-200">{problem}</p>}
            {event && <StateCivilEventResult event={event} memory={memory} detail={event.manual ? 'Valor informado por você' : event.thirteenth && stateCivilThirteenthText(event.thirteenth)} />}
        </StateCivilCard>
    );
};
