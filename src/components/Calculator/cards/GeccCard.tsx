import React from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import type { GeccEntry } from '../../../types/gecc';
import { createUniqueId } from '../dynamicPayrollForm.helpers';
import { formatCurrency } from '../../../utils/calculations';
import { resolveGeccRule } from '../../../services/agency/engine/modules/geccCalculations';
import { IrEaCompetencias } from '../IrEaCompetencias';
import { IR_OPTIONS, IR_SUMMARY, TaxAdjustmentPanel, TaxChoices } from '../TaxAdjustmentPanel';
import { DecimalField, HoursField } from '../NumericTextField';

const GECC_IR_OPTIONS = IR_OPTIONS.filter(option => option.value !== 'excluir');

function GeccTaxAdjustment({ entry, edit, styles, competenciaReferencia, currentYear }: {
    entry: GeccEntry;
    edit: (patch: Partial<GeccEntry>) => void;
    styles: Props['styles'];
    competenciaReferencia: string;
    currentYear: boolean;
}) {
    const fieldId = React.useId();
    const [open, setOpen] = React.useState(Boolean(entry.isEA));
    const regime = entry.isEA ? 'rra' : 'mensal';
    return <TaxAdjustmentPanel open={open} onToggle={setOpen} summary={currentYear ? 'IR mensal · mesmo ano' : IR_SUMMARY[regime]}>
        <TaxChoices title="Imposto de Renda (IR)" name={fieldId} value={regime} options={GECC_IR_OPTIONS}
            onChange={value => edit({ isEA: value === 'rra' })} />
        {entry.isEA && <IrEaCompetencias compact tipo="rubrica" value={entry.competenciasEA}
            onChange={competenciasEA => edit({ competenciasEA })} suggestNextMonth={false}
            styles={styles} competenciaReferencia={competenciaReferencia} />}
    </TaxAdjustmentPanel>;
}

interface Props {
    state: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    styles: any;
    courtConfig: CourtConfig;
    competenciaReferencia: string;
}

export function GeccCard({ state, update, styles, courtConfig, competenciaReferencia }: Props) {
    const entries = state.geccEntries ?? [];
    const [month, year] = competenciaReferencia.split('/');
    const folha = `${year}-${month}`;
    const edit = (id: string, patch: Partial<GeccEntry>) => update('geccEntries', entries.map(entry => entry.id === id ? { ...entry, ...patch } : entry));
    const add = () => update('geccEntries', [...entries, { id: createUniqueId('gecc'), activityId: '', educationLevelId: '', hours: 0, planningPercent: 0 }]);
    const rule = resolveGeccRule(courtConfig.gecc, folha);
    const certifiedHours = rule?.hoursMode === 'certified';
    return <div className="space-y-4">
        <p className="text-body-sm text-neutral-600 dark:text-neutral-300">{certifiedHours
            ? `Informe as horas remuneráveis apuradas pelo órgão para cada atividade. A hora-aula tem ${rule.minutesPerHour} minutos. A estimativa usa o valor da hora da competência da folha selecionada.`
            : 'Informe cada atividade, formação e horas realizadas. A hora-aula corresponde ao tempo previsto na regra aplicável à competência da folha.'}</p>
        {entries.map((entry, index) => {
            const activity = rule?.activities.find(item => item.id === entry.activityId);
            const quantityLabel = activity?.unitLabel ? `Quantidade (${activity.unitLabel})` : certifiedHours ? 'Horas remuneráveis' : 'Horas realizadas';
            const QuantityField = activity?.unitLabel ? DecimalField : HoursField;
            const memory = state.geccMemory?.entries.find(item => item.id === entry.id);
            return <fieldset key={entry.id} className="space-y-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
                <div className="flex items-center justify-between gap-2 border-b border-neutral-200 pb-2 dark:border-neutral-700">
                    <legend className="px-1 font-semibold">Atividade {index + 1}</legend>
                    <button type="button" aria-label={`Remover atividade ${index + 1}`}
                        className="min-h-11 shrink-0 rounded-lg px-3 text-body-xs font-semibold text-error-700 hover:bg-error-50 dark:text-error-300 dark:hover:bg-error-950/30"
                        onClick={() => update('geccEntries', entries.filter(item => item.id !== entry.id))}>Remover</button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className={styles.label}>Atividade
                        <select className={styles.input} value={entry.activityId} onChange={e => edit(entry.id, { activityId: e.target.value, planningPercent: 0, simultaneousInstruction: undefined })}>
                            <option value="">Selecione</option>
                            {rule?.activities.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}
                        </select>
                    </label>
                    <label className={styles.label}>Formação
                        <select className={styles.input} value={entry.educationLevelId} onChange={e => edit(entry.id, { educationLevelId: e.target.value })}>
                            <option value="">Selecione</option>
                            {rule?.educationLevels.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}
                        </select>
                    </label>
                    <label className={styles.label}>{quantityLabel}
                        <QuantityField className={styles.input} value={entry.hours || undefined} aria-label={quantityLabel} onValue={value => edit(entry.id, { hours: value ?? 0 })} />
                        {activity?.hoursBasisNote && <span className="block text-body-xs">{activity.hoursBasisNote}</span>}
                    </label>
                    {activity?.maxUnitsPerContest !== undefined && <label className={styles.label}>Referência do concurso ou da seleção
                        <input className={styles.input} value={entry.contestReference ?? ''} onChange={event => edit(entry.id, { contestReference: event.target.value })} />
                        <span className="block text-body-xs">Use a mesma referência em todos os lançamentos do certame.</span>
                    </label>}
                    {activity?.simultaneousHourPercent !== undefined && <label className={styles.label}>Valor da hora na instrutoria
                        <select className={styles.input} value={entry.simultaneousInstruction ? 'simultaneous' : 'regular'} onChange={e => edit(entry.id, { simultaneousInstruction: e.target.value === 'simultaneous' })}>
                            <option value="regular">Integral ou horas proporcionais já apuradas</option>
                            <option value="simultaneous">Instrutoria simultânea — {activity.simultaneousHourPercent}% do valor da hora</option>
                        </select>
                    </label>}
                    {activity?.allowPlanning && <label className={styles.label}>Adicional de planejamento atribuído (%)
                        <DecimalField className={styles.input} value={entry.planningPercent || undefined} onValue={value => edit(entry.id, { planningPercent: value ?? 0 })} aria-label="Adicional de planejamento atribuído (%)" />
                        <span className="block text-body-xs">Até {rule?.planningMaxPercent}% das horas do evento, conforme atribuído.</span>
                    </label>}
                </div>
                {memory?.status === 'ready' && <p className="text-body-sm">{memory.payableHours} {memory.unitLabel ?? 'h'} × {formatCurrency(memory.hourValue)} = <strong>{formatCurrency(memory.amount)}</strong>{memory.referenceAmount > 0 && <> · referência {formatCurrency(memory.referenceAmount)} · {memory.percent}%</>}</p>}
                {memory?.status === 'pending' && <p role="status" className="text-body-sm text-warning-700">{memory.reason}</p>}
                <GeccTaxAdjustment entry={entry} edit={patch => edit(entry.id, patch)} styles={styles}
                    competenciaReferencia={competenciaReferencia} currentYear={Boolean(state.irEaCurrentYearKeys?.includes(`gecc:${entry.id}`))} />
                {rule?.requireExceptionalAuthorization && <label className={styles.checkboxLabel}>
                    <input className={styles.checkbox} type="checkbox" checked={entry.exceptionalAuthorizationConfirmed === true}
                        onChange={event => edit(entry.id, { exceptionalAuthorizationConfirmed: event.target.checked })} />
                    <span>Há autorização excepcional prévia e justificada para este exercício</span>
                </label>}
            </fieldset>;
        })}
        <button type="button" className="rounded-lg border border-secondary px-3 py-2 font-semibold text-secondary-800" onClick={add}>Adicionar atividade</button>
        {state.geccMemory?.warnings.map(warning => <p role="status" key={warning} className="text-body-sm text-warning-700">{warning}</p>)}
        {state.geccMemory?.reason && <p role="status" className="text-body-sm text-warning-700">{state.geccMemory.reason}</p>}
        {rule && <p className="text-body-xs text-neutral-600 dark:text-neutral-300">O limite anual é de {rule.annualHoursLimit} horas. Considere também as horas realizadas em outros órgãos; o acréscimo excepcional depende de autorização prévia. A soma desta simulação não comprova o limite anual.</p>}
    </div>;
}
