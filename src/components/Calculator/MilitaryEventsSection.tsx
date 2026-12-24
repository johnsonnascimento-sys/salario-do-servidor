import React, { useCallback, useState } from 'react';
import { Clock, FileSpreadsheet, Gift, Handshake, Plus, Sun } from 'lucide-react';
import { militaryCompetence } from '../../services/agency/adapters/militaryStateToParams';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { CalculatorState } from '../../types';
import type { MilitaryInputs, MilitaryPayMode, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';
import { MilitaryHelp } from './MilitaryCard';
import { militaryEventElementId, militaryEvents, type MilitaryEvent, type MilitaryEventId } from './militarySections';
import { RubricCardHeading } from './RubricCardHeading';
import { RubricEditorDialog } from './RubricEditorDialog';
import { styles } from './styles';

interface Props {
    type: 'C' | 'D';
    rules: MilitaryPayrollRules;
    state: CalculatorState;
    calculationReady: boolean;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

const ICONS: Record<MilitaryEventId, typeof Clock> = { decimo: Gift, ferias: Sun, jornada: Clock, delegada: Handshake, outros: FileSpreadsheet };

const HELP: Record<MilitaryEventId, string> = {
    decimo: 'Simula a 1ª ou a 2ª parte do 13º junto com o mês, supondo o ano inteiro igual à competência escolhida.',
    ferias: 'Simula o terço constitucional de férias junto com o mês. O imposto é calculado à parte.',
    jornada: 'Informe os turnos extras do mês. O valor soma ao líquido e não entra na base da previdência, da assistência médica nem do imposto.',
    delegada: 'Informe o total recebido no mês pelo convênio. O valor soma ao líquido; o simulador não calcula descontos sobre ele.',
    outros: 'Some consignados e demais descontos da folha. Eles não reduzem o Imposto de Renda.',
};

const ADDED: Record<MilitaryEventId, Partial<MilitaryInputs>> = {
    decimo: { payMode: 'natalina_1' }, ferias: { payMode: 'ferias' }, jornada: { dutyShifts: 0 }, delegada: { delegatedActivity: 0 }, outros: { otherDiscounts: 0 },
};
const REMOVED: Record<MilitaryEventId, Partial<MilitaryInputs>> = {
    decimo: { payMode: 'mensal' }, ferias: { payMode: 'mensal' }, jornada: { dutyShifts: undefined }, delegada: { delegatedActivity: undefined }, outros: { otherDiscounts: undefined },
};

/** Créditos eventuais ou descontos: lançamentos adicionados e atalhos para incluir, como na folha federal. */
export const MilitaryEventsSection: React.FC<Props> = (props: Props) => {
    const { type, rules, state, calculationReady, onChange } = props;
    const [editing, setEditing] = useState<MilitaryEventId | null>(null);
    const closeEditor = useCallback(() => setEditing(null), []);
    const credit = type === 'C';
    const inputs = state.military!;
    const memory = state.militaryMemory;
    const competence = militaryCompetence(state);
    const dutyRule = resolveMonth(rules.duty_shift?.versions, competence);
    const events = militaryEvents(rules, state).filter(event => event.type === type);
    const added = events.filter(event => event.added);
    const available = events.filter(event => !event.added);

    const amount = (id: MilitaryEventId): { value: number; kind: 'gross' | 'discount' } | undefined => {
        if (!calculationReady) return undefined;
        if (id === 'outros') return { value: inputs.otherDiscounts ?? 0, kind: 'discount' };
        if (id === 'delegada') return { value: inputs.delegatedActivity ?? 0, kind: 'gross' };
        if (id === 'jornada') {
            const label = rules.duty_shift?.label ?? '';
            return { value: memory?.duty?.lines.find(line => line.label.startsWith(label))?.credit ?? 0, kind: 'gross' };
        }
        return { value: (memory?.extra?.lines ?? []).reduce((total, line) => total + (line.credit ?? 0), 0), kind: 'gross' };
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
    const add = (event: MilitaryEvent) => {
        onChange(ADDED[event.id]);
        setEditing(event.id);
    };

    return (
        <div id={credit ? 'creditos-eventuais' : 'descontos'} tabIndex={-1} className="min-w-0 space-y-5">
            <h3 className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">
                {credit ? 'Créditos adicionados' : 'Descontos adicionados'} ({added.length})
            </h3>
            {added.length > 0 && (
                <div className="border-t border-neutral-200 dark:border-neutral-700">
                    {added.map(event => {
                        const cardId = militaryEventElementId(event.id);
                        const panelId = `${cardId}-editor`;
                        const help = { label: `Explicação sobre ${event.label}`, content: <MilitaryHelp source={source(event.id)}>{HELP[event.id]}</MilitaryHelp> };
                        return (
                            <div key={event.id} id={cardId} tabIndex={-1} className={`${styles.statementRow} ${calculatorTargetClass}`}>
                                <RubricCardHeading title={event.label} icon={ICONS[event.id]} discount={!credit} amount={amount(event.id)} help={help}
                                    remove={{ label: `Remover ${event.label}`, onClick: () => onChange(REMOVED[event.id]) }}
                                    panelId={panelId} onEdit={() => setEditing(event.id)} />
                                <RubricEditorDialog id={panelId} cardId={cardId} title={event.label} discount={!credit} help={help}
                                    open={editing === event.id} onClose={closeEditor}>
                                    <div className="space-y-4">{fields(event.id)}</div>
                                </RubricEditorDialog>
                            </div>
                        );
                    })}
                </div>
            )}
            {available.length > 0 && (
                <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/80 p-5 dark:border-neutral-700 dark:bg-neutral-900/50">
                    <p className="text-body font-bold text-brand-ink dark:text-white">
                        {added.length ? (credit ? 'Adicionar crédito' : 'Adicionar desconto') : 'Nenhum lançamento adicionado.'}
                    </p>
                    {!added.length && (
                        <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-300">
                            {credit ? 'Use um atalho abaixo para incluir uma verba do mês.' : 'Use o atalho abaixo para incluir um desconto.'}
                        </p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={credit ? 'Atalhos de créditos' : 'Atalhos de descontos'}>
                        {available.map(event => {
                            const Icon = ICONS[event.id];
                            return (
                                <button key={event.id} id={militaryEventElementId(event.id)} type="button" disabled={Boolean(event.blocked)} onClick={() => add(event)}
                                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-body-xs font-semibold text-brand-ink shadow-xs transition-all disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 ${credit
                                        ? 'enabled:hover:border-brand-blue/50 enabled:hover:text-brand-blue dark:enabled:hover:border-brand-sky/50 dark:enabled:hover:text-brand-sky'
                                        : 'enabled:hover:border-error-400/60 enabled:hover:text-error-700 dark:enabled:hover:border-error-700 dark:enabled:hover:text-error-300'}`}>
                                    <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                                    <span>{event.label}</span>
                                    <Plus className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                                </button>
                            );
                        })}
                    </div>
                    {available.filter(event => event.blocked).slice(0, 1).map(event => (
                        <p key={event.id} className="mt-3 text-body-xs text-neutral-600 dark:text-neutral-300">{event.blocked}</p>
                    ))}
                </div>
            )}
        </div>
    );
};
