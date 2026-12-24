import React, { useCallback, useState } from 'react';
import { AlertCircle, Clock, FileSpreadsheet, Gift, Handshake, Plus, Sun } from 'lucide-react';
import { militaryCompetence } from '../../services/agency/adapters/militaryStateToParams';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { CalculatorState } from '../../types';
import type { MilitaryInputs, MilitaryManualRubric, MilitaryPayMode, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { calculatorTargetClass, useCalculatorTargetFocus } from './hooks/useCalculatorTargetFocus';
import { MilitaryHelp } from './MilitaryCard';
import { MilitaryCatalogDialog } from './MilitaryCatalogDialog';
import { militaryEventElementId, militaryEvents, type MilitaryEvent, type MilitaryEventId } from './militarySections';
import { PresetGrossSummary } from './PresetGrossSummary';
import { RubricCardHeading } from './RubricCardHeading';
import { RubricEditorDialog } from './RubricEditorDialog';
import { styles } from './styles';

export interface MilitaryRemovedNotice {
    name: string;
    cardId: string;
    restore: () => void;
}

interface Props {
    type: 'C' | 'D';
    rules: MilitaryPayrollRules;
    state: CalculatorState;
    calculationReady: boolean;
    ceiling?: { amount: number; subcapLabel?: string };
    aboveCeiling?: boolean;
    onChange: (change: Partial<MilitaryInputs>) => void;
    onRemoved?: (notice: MilitaryRemovedNotice) => void;
}

const ICONS: Record<MilitaryEventId, typeof Clock> = {
    decimo: Gift,
    ferias: Sun,
    jornada: Clock,
    delegada: Handshake,
    outros: FileSpreadsheet,
};

const HELP: Record<MilitaryEventId, string> = {
    decimo: 'Simula a 1ª ou a 2ª parte do 13º junto com o mês, supondo o ano inteiro igual à competência escolhida.',
    ferias: 'Simula o terço constitucional de férias junto com o mês. O imposto é calculado à parte.',
    jornada: 'Informe os turnos extras do mês. O valor soma ao líquido e não entra na base da previdência, da assistência médica nem do imposto.',
    delegada: 'Informe o total recebido no mês pelo convênio. O valor soma ao líquido; o simulador não calcula descontos sobre ele.',
    outros: 'Desconto consolidado vindo de holerite salvo anteriormente. Ele não reduz o Imposto de Renda.',
};

const ADDED: Record<MilitaryEventId, Partial<MilitaryInputs>> = {
    decimo: { payMode: 'natalina_1' },
    ferias: { payMode: 'ferias' },
    jornada: { dutyShifts: 0 },
    delegada: { delegatedActivity: 0 },
    outros: { otherDiscounts: 0 },
};

const REMOVED: Record<MilitaryEventId, Partial<MilitaryInputs>> = {
    decimo: { payMode: 'mensal' },
    ferias: { payMode: 'mensal' },
    jornada: { dutyShifts: undefined },
    delegada: { delegatedActivity: undefined },
    outros: { otherDiscounts: undefined },
};

const CREDIT_SUGGESTIONS = ['Acerto Retroativo', 'Diferença Salarial', 'Ressarcimento'];
const DISCOUNT_SUGGESTIONS = ['Empréstimo Consignado', 'Pensão Alimentícia', 'Associação / Sindicato', 'Seguro de Vida'];

const createManualId = () =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `mil-${crypto.randomUUID()}`
        : `mil-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Créditos eventuais ou descontos: catálogo modal, atalhos no estado vazio, rubricas avulsas e card de abate-teto. */
export const MilitaryEventsSection: React.FC<Props> = ({
    type,
    rules,
    state,
    calculationReady,
    ceiling,
    aboveCeiling = false,
    onChange,
    onRemoved,
}) => {
    const [editing, setEditing] = useState<string | null>(null);
    const [catalogOpen, setCatalogOpen] = useState(false);
    const focusCard = useCalculatorTargetFocus();
    const closeEditor = useCallback(() => setEditing(null), []);
    const credit = type === 'C';
    const inputs = state.military!;
    const memory = state.militaryMemory;
    const competence = militaryCompetence(state);
    const dutyRule = rules.duty_shift
        ? resolveMonth<NonNullable<MilitaryPayrollRules['duty_shift']>['versions'][number]>(rules.duty_shift.versions, competence)
        : undefined;
    const events = militaryEvents(rules, state).filter(event => event.type === type);
    const addedEvents = events.filter(event => event.added);
    const manualAll = inputs.manualRubrics ?? [];
    const manualItems = manualAll.filter(item => item.tipo === type);
    const totalAdded = addedEvents.length + manualItems.length;
    const addLabel = credit ? 'Adicionar crédito' : 'Adicionar desconto';

    const updateManual = (id: string, patch: Partial<MilitaryManualRubric>) => {
        onChange({
            manualRubrics: manualAll.map(item => item.id === id ? { ...item, ...patch } : item),
        });
    };

    const addManual = (presetDescription = '') => {
        const entry: MilitaryManualRubric = {
            id: createManualId(),
            tipo: type,
            descricao: presetDescription,
            valor: 0,
            incideIR: credit,
            incidePrevidencia: false,
            incideAssistenciaMedica: false,
        };
        onChange({ manualRubrics: [...manualAll, entry] });
        setCatalogOpen(false);
        setEditing(`manual-${entry.id}`);
    };

    const removeManual = (entry: MilitaryManualRubric) => {
        const index = manualAll.findIndex(item => item.id === entry.id);
        onChange({ manualRubrics: manualAll.filter(item => item.id !== entry.id) });
        if (editing === `manual-${entry.id}`) setEditing(null);
        onRemoved?.({
            name: entry.descricao.trim() || (credit ? 'Crédito avulso' : 'Desconto avulso'),
            cardId: `manual-rubrica-${entry.id}`,
            restore: () => {
                const next = [...manualAll];
                next.splice(Math.max(0, index), 0, entry);
                onChange({ manualRubrics: next });
            },
        });
    };

    const removeEvent = (event: MilitaryEvent) => {
        const previous: Partial<MilitaryInputs> = event.id === 'decimo' || event.id === 'ferias'
            ? { payMode: inputs.payMode }
            : event.id === 'jornada'
                ? { dutyShifts: inputs.dutyShifts }
                : event.id === 'delegada'
                    ? { delegatedActivity: inputs.delegatedActivity }
                    : { otherDiscounts: inputs.otherDiscounts };
        onChange(REMOVED[event.id]);
        if (editing === event.id) setEditing(null);
        onRemoved?.({
            name: event.label,
            cardId: militaryEventElementId(event.id),
            restore: () => onChange(previous),
        });
    };

    const addEvent = (event: MilitaryEvent) => {
        onChange(ADDED[event.id]);
        setCatalogOpen(false);
        setEditing(event.id);
    };

    const viewEvent = (event: MilitaryEvent) => {
        setCatalogOpen(false);
        window.requestAnimationFrame(() => focusCard(document.getElementById(militaryEventElementId(event.id))));
    };

    const eventAmounts = (id: MilitaryEventId): { amount?: { value: number; kind: 'gross' | 'discount' }; net?: number } => {
        if (!calculationReady) return {};
        if (id === 'outros') return { amount: { value: inputs.otherDiscounts ?? 0, kind: 'discount' } };
        if (id === 'delegada') return { amount: { value: inputs.delegatedActivity ?? 0, kind: 'gross' } };
        if (id === 'jornada') {
            const label = rules.duty_shift?.label ?? '';
            const val = memory?.duty?.lines.find(line => line.label.startsWith(label))?.credit ?? 0;
            return { amount: { value: val, kind: 'gross' } };
        }
        const lines = memory?.extra?.lines ?? [];
        const credits = lines.reduce((total, line) => total + (line.credit ?? 0), 0);
        const debits = lines.reduce((total, line) => total + (line.debit ?? 0), 0);
        return {
            amount: { value: credits, kind: 'gross' },
            net: lines.length ? Math.round((credits - debits) * 100) / 100 : undefined,
        };
    };

    const eventSummaryLines = (id: MilitaryEventId) => {
        if (!calculationReady) return [];
        if (id === 'decimo' || id === 'ferias') {
            const lines = (memory?.extra?.lines ?? []).map(line => ({
                label: line.label,
                value: line.credit ?? line.debit ?? 0,
                isDiscount: line.debit !== undefined,
            }));
            const net = (memory?.extra?.lines ?? []).reduce((t, l) => t + (l.credit ?? 0) - (l.debit ?? 0), 0);
            return lines.length ? [...lines, { label: 'Líquido da parcela nesta folha', value: Math.round(net * 100) / 100, isDiscount: false }] : [];
        }
        if (id === 'jornada') {
            const label = rules.duty_shift?.label ?? '';
            const line = memory?.duty?.lines.find(item => item.label.startsWith(label));
            return line ? [{ label: line.label, value: line.credit, isDiscount: false }] : [];
        }
        if (id === 'delegada') {
            return (inputs.delegatedActivity ?? 0) > 0
                ? [{ label: rules.delegated_activity?.label ?? 'Atividade Delegada', value: inputs.delegatedActivity ?? 0, isDiscount: false }]
                : [];
        }
        return (inputs.otherDiscounts ?? 0) > 0
            ? [{ label: 'Outros descontos em folha', value: inputs.otherDiscounts ?? 0, isDiscount: true }]
            : [];
    };

    const source = (id: MilitaryEventId) => id === 'decimo' ? resolveMonth(rules.thirteenth?.versions, competence)?.source
        : id === 'ferias' ? resolveMonth(rules.vacation?.versions, competence)?.source
            : id === 'jornada' ? dutyRule?.source : undefined;

    const moneyField = (label: string, value: number, change: (value: number) => void) => (
        <label className="block">
            <span className={styles.label}>{label}</span>
            <input type="number" min={0} step="0.01" inputMode="decimal" className={styles.input} placeholder="0,00"
                value={value || ''} onChange={event => change(toPositiveNumber(event.target.value))} />
        </label>
    );

    const fields = (id: MilitaryEventId) => {
        switch (id) {
            case 'decimo':
                return (
                    <label className="block">
                        <span className={styles.label}>Parte do 13º</span>
                        <select className={styles.input} value={inputs.payMode} onChange={event => onChange({ payMode: event.target.value as MilitaryPayMode })}>
                            <option value="natalina_1">1ª parte do 13º</option>
                            <option value="natalina_2">2ª parte do 13º</option>
                        </select>
                    </label>
                );
            case 'ferias':
                return <p className="text-body-sm text-neutral-600 dark:text-neutral-400">O valor é calculado sobre a remuneração do mês, sem outros campos a preencher.</p>;
            case 'jornada':
                return dutyRule ? (
                    <label className="block">
                        <span className={styles.label}>Turnos no mês (até {dutyRule.max_shifts})</span>
                        <input type="number" min={0} max={dutyRule.max_shifts} step={1} className={styles.input} value={inputs.dutyShifts ?? 0}
                            onChange={event => onChange({ dutyShifts: Math.min(dutyRule.max_shifts, Math.floor(toPositiveNumber(event.target.value))) })} />
                    </label>
                ) : <p className="text-body-sm text-neutral-600 dark:text-neutral-400">Sem regra cadastrada para esta competência.</p>;
            case 'delegada':
                return moneyField('Total no mês (R$)', inputs.delegatedActivity ?? 0, delegatedActivity => onChange({ delegatedActivity }));
            default:
                return moneyField('Total dos descontos (R$)', inputs.otherDiscounts ?? 0, otherDiscounts => onChange({ otherDiscounts }));
        }
    };

    const showCeilingCard = !credit && (aboveCeiling || Boolean(memory?.ceiling && memory.ceiling.amount > 0));

    return (
        <div id={credit ? 'creditos-eventuais' : 'descontos'} tabIndex={-1} className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">
                    {credit ? 'Créditos adicionados' : 'Descontos adicionados'} ({totalAdded})
                </h3>
                <button
                    type="button"
                    onClick={() => setCatalogOpen(true)}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-body-sm font-semibold text-white shadow-sm transition-colors ${credit
                        ? 'bg-brand-ink hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-sky dark:hover:text-brand-ink'
                        : 'bg-brand-ink hover:bg-error-700 dark:bg-error-700 dark:hover:bg-error-600'}`}
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{addLabel}</span>
                </button>
            </div>

            {showCeilingCard && (
                <section id="abate-teto-card" tabIndex={-1} role="status" className={`${calculatorTargetClass} rounded-2xl border border-warning-300 bg-warning-50 p-4 text-body-sm text-warning-900 dark:border-warning-700/70 dark:bg-warning-900/20 dark:text-warning-200`}>
                    <div className="flex items-start gap-3">
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning-700 dark:text-warning-300" aria-hidden="true" />
                        <div className="space-y-1">
                            <h4 className="font-bold">Abate-teto constitucional</h4>
                            {memory?.ceiling ? (
                                <p>Parcelas mensais de <strong>{formatCurrency(memory.ceiling.base)}</strong> acima do teto de <strong>{formatCurrency(memory.ceiling.limit)}</strong>. Abate aplicado: <strong>{formatCurrency(memory.ceiling.amount)}</strong>.</p>
                            ) : (
                                <p>A remuneração do mês passa do subteto de <strong>{formatCurrency(ceiling?.amount ?? 0)}</strong>{ceiling?.subcapLabel ? ` (${ceiling.subcapLabel})` : ''}. O abate-teto da PM ainda não está ativado.</p>
                            )}
                        </div>
                    </div>
                </section>
            )}

            {totalAdded === 0 && (
                <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/80 p-5 dark:border-neutral-700 dark:bg-neutral-900/50">
                    <p className="text-body font-bold text-brand-ink dark:text-white">Nenhum lançamento adicionado.</p>
                    <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-300">
                        {credit ? 'Use um atalho rápido abaixo para incluir uma verba comum ou abra o catálogo completo.' : 'Use um atalho rápido abaixo ou abra o catálogo para incluir um desconto.'}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={credit ? 'Atalhos rápidos de créditos' : 'Atalhos rápidos de descontos'}>
                        {credit ? events.map(event => {
                            const Icon = ICONS[event.id];
                            return (
                                <button key={event.id} id={militaryEventElementId(event.id)} type="button" disabled={Boolean(event.blocked)} onClick={() => addEvent(event)}
                                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-body-xs font-semibold text-brand-ink shadow-xs transition-all hover:border-brand-blue/50 hover:bg-brand-blue/5 hover:text-brand-blue disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky/50 dark:hover:bg-brand-sky/10 dark:hover:text-brand-sky">
                                    <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                                    <span>{event.label}</span>
                                    <Plus className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                                </button>
                            );
                        }) : DISCOUNT_SUGGESTIONS.map(label => (
                            <button key={label} type="button" onClick={() => addManual(label)}
                                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-body-xs font-semibold text-brand-ink shadow-xs transition-all hover:border-error-400/60 hover:bg-error-50 hover:text-error-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-error-700 dark:hover:bg-error-900/20 dark:hover:text-error-300">
                                <FileSpreadsheet className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                                <span>{label}</span>
                                <Plus className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                            </button>
                        ))}
                        <button type="button" onClick={() => addManual('')}
                            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-brand-blue/40 bg-brand-blue/5 px-3.5 py-2 text-body-xs font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:bg-brand-sky/10 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink">
                            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{addLabel} avulso</span>
                        </button>
                    </div>
                </div>
            )}

            {totalAdded > 0 && (
                <div className="border-t border-neutral-200 dark:border-neutral-700">
                    {addedEvents.map(event => {
                        const cardId = militaryEventElementId(event.id);
                        const panelId = `${cardId}-editor`;
                        const help = { label: `Explicação sobre ${event.label}`, content: <MilitaryHelp source={source(event.id)}>{HELP[event.id]}</MilitaryHelp> };
                        const { amount, net } = eventAmounts(event.id);
                        const lines = eventSummaryLines(event.id);
                        return (
                            <div key={event.id} id={cardId} tabIndex={-1} className={`${styles.statementRow} ${calculatorTargetClass}`}>
                                <RubricCardHeading title={event.label} icon={ICONS[event.id]} discount={!credit} amount={amount} net={net} help={help}
                                    remove={{ label: `Remover ${event.label}`, onClick: () => removeEvent(event) }}
                                    panelId={panelId} onEdit={() => setEditing(event.id)} />
                                <RubricEditorDialog id={panelId} cardId={cardId} title={event.label} discount={!credit} help={help}
                                    open={editing === event.id} onClose={closeEditor}>
                                    <div className="space-y-4">
                                        {fields(event.id)}
                                        {lines.length > 0 && <PresetGrossSummary compact lines={lines} />}
                                    </div>
                                </RubricEditorDialog>
                            </div>
                        );
                    })}

                    {manualItems.map((entry, idx) => {
                        const title = entry.descricao.trim() || `${credit ? 'Crédito' : 'Desconto'} avulso · ${idx + 1}`;
                        const cardId = `manual-rubrica-${entry.id}`;
                        const panelId = `${cardId}-editor`;
                        const suggestions = credit ? CREDIT_SUGGESTIONS : DISCOUNT_SUGGESTIONS;
                        const incidenceTags = credit ? [
                            entry.incideIR && 'IRRF',
                            entry.incidePrevidencia && rules.pension.label,
                            entry.incideAssistenciaMedica && rules.medical_assistance.label,
                        ].filter(Boolean).join(', ') : '';
                        return (
                            <div key={entry.id} id={cardId} tabIndex={-1} className={`${styles.statementRow} ${calculatorTargetClass}`}>
                                <RubricCardHeading title={title} icon={FileSpreadsheet} discount={!credit}
                                    amount={entry.valor > 0 ? { value: entry.valor, kind: credit ? 'gross' : 'discount' } : undefined}
                                    remove={{ label: `Remover ${title}`, onClick: () => removeManual(entry) }}
                                    panelId={panelId} onEdit={() => setEditing(`manual-${entry.id}`)} />
                                <RubricEditorDialog id={panelId} cardId={cardId} title={title} discount={!credit}
                                    open={editing === `manual-${entry.id}`} onClose={closeEditor}>
                                    <div className="space-y-4">
                                        <div>
                                            <label htmlFor={`mil-desc-${entry.id}`} className={styles.label}>Descrição da verba</label>
                                            <input id={`mil-desc-${entry.id}`} type="text" className={styles.input} value={entry.descricao}
                                                placeholder={credit ? 'Ex.: Acerto Retroativo, Diferença Salarial...' : 'Ex.: Empréstimo Consignado, Pensão Alimentícia...'}
                                                onChange={event => updateManual(entry.id, { descricao: event.target.value })} />
                                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-body-xs text-neutral-500 dark:text-neutral-400">
                                                <span>Sugestões rápidas:</span>
                                                {suggestions.map(label => (
                                                    <button key={label} type="button" onClick={() => updateManual(entry.id, { descricao: label })}
                                                        className={`rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-neutral-700 transition-colors dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 ${credit
                                                            ? 'hover:border-brand-blue/40 hover:text-brand-blue dark:hover:border-brand-sky/40 dark:hover:text-brand-sky'
                                                            : 'hover:border-error-400/50 hover:text-error-700 dark:hover:border-error-700 dark:hover:text-error-300'}`}>
                                                        {label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        {moneyField('Valor (R$)', entry.valor, valor => updateManual(entry.id, { valor }))}
                                        {credit ? (
                                            <fieldset className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-neutral-700 dark:bg-neutral-800/50">
                                                <legend className="px-1 text-body-xs font-semibold text-brand-ink dark:text-white">Incidências tributárias</legend>
                                                <label className={styles.checkboxLabel}>
                                                    <input type="checkbox" className={styles.checkbox} checked={entry.incideIR} onChange={event => updateManual(entry.id, { incideIR: event.target.checked })} />
                                                    <span>Incide IRRF mensal</span>
                                                </label>
                                                <label className={styles.checkboxLabel}>
                                                    <input type="checkbox" className={styles.checkbox} checked={entry.incidePrevidencia} onChange={event => updateManual(entry.id, { incidePrevidencia: event.target.checked })} />
                                                    <span>Incide {rules.pension.label}</span>
                                                </label>
                                                <label className={styles.checkboxLabel}>
                                                    <input type="checkbox" className={styles.checkbox} checked={entry.incideAssistenciaMedica} onChange={event => updateManual(entry.id, { incideAssistenciaMedica: event.target.checked })} />
                                                    <span>Incide {rules.medical_assistance.label}</span>
                                                </label>
                                                <p className="text-body-xs text-neutral-600 dark:text-neutral-400">Créditos avulsos não alteram quinquênio, sexta-parte, pro labore, 13º, férias nem a soma do abate-teto.</p>
                                            </fieldset>
                                        ) : (
                                            <p className="text-body-xs text-neutral-600 dark:text-neutral-400">Descontos avulsos reduzem o líquido da folha, sem alterar bases de previdência, CBPM ou IRRF.</p>
                                        )}
                                        {entry.valor > 0 && (
                                            <PresetGrossSummary compact lines={[
                                                { label: title, value: entry.valor, isDiscount: !credit },
                                                ...(credit ? [{ label: 'Incidências ativas', value: 0, displayValue: incidenceTags || 'Nenhuma' }] : []),
                                            ]} />
                                        )}
                                    </div>
                                </RubricEditorDialog>
                            </div>
                        );
                    })}
                </div>
            )}

            <MilitaryCatalogDialog
                open={catalogOpen}
                type={type}
                events={events}
                icons={ICONS}
                onClose={() => setCatalogOpen(false)}
                onAddEvent={addEvent}
                onViewEvent={viewEvent}
                onAddManual={() => addManual('')}
            />
        </div>
    );
};
