import { IrEaCompetencias, getDefaultEaCompetencia } from '../IrEaCompetencias';
import React from 'react';
import { AlertTriangle, Minus, Plus } from 'lucide-react';
import { IR_OPTIONS, IR_SUMMARY, TaxAdjustmentPanel, TaxChoices } from '../TaxAdjustmentPanel';
import type { SubstitutionEntry, SubstitutionPeriod } from '../../../types';
import type { SubstitutionFunctionDetail } from '../../../types/irEa';
import { getCalendarMonthBounds, resolveCalendarDays } from '../../../utils/calendarDaySelection';
import { getSpecificGratificationShortLabel, isActiveSpecificGratification } from '../../../utils/gratificationSelection';
import { CalendarDayEditor, CalendarDayModes } from './CalendarDayEditor';

const DAY_STEP_BUTTON = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-neutral-300 text-neutral-600 disabled:opacity-40 dark:border-neutral-600 dark:text-neutral-300';

interface SubstitutionCardProps {
    entry: SubstitutionEntry;
    updateEntry: (id: string, patch: Partial<SubstitutionEntry>) => void;
    functionKeys: string[];
    eligibleFunctionKeys?: string[];
    functionDetails?: SubstitutionFunctionDetail[];
    gratEspecificaTipo?: string;
    calculationReady?: boolean;
    calculationPending?: boolean;
    competenciaReferencia: string;
    /** Aviso do órgão sobre a própria regra de substituição. */
    notice?: string;
    styles: any;
}

export const SubstitutionCard: React.FC<SubstitutionCardProps> = ({
    entry, updateEntry, functionKeys, eligibleFunctionKeys = [], functionDetails = [],
    gratEspecificaTipo, calculationReady = true, calculationPending = false, competenciaReferencia, notice, styles
}) => {
    const fieldId = React.useId();
    const irRegime = entry.excluirIR ? 'excluir' : entry.isEA ? 'rra' : 'mensal';
    const [taxOpen, setTaxOpen] = React.useState(Boolean(entry.isEA || entry.excluirIR || entry.valorBrutoManual !== undefined));
    const [functionToAdd, setFunctionToAdd] = React.useState('');
    const selectRef = React.useRef<HTMLSelectElement>(null);
    const daysRefs = React.useRef<Record<string, HTMLInputElement | null>>({});
    const addedFunctionRef = React.useRef<string | null>(null);
    const focusSelectRef = React.useRef(false);
    const selectedFunctions = Object.keys(entry.dias || {});
    const availableFunctions = functionKeys.filter(key => !selectedFunctions.includes(key));
    const canAdd = calculationReady && availableFunctions.some(key => eligibleFunctionKeys.includes(key));
    const hasManualGross = entry.valorBrutoManual !== undefined;
    const hasGratification = isActiveSpecificGratification(gratEspecificaTipo);
    const gratLabel = getSpecificGratificationShortLabel(gratEspecificaTipo);
    const deductGratification = entry.descontarGratEspecifica !== false;
    const paymentMonth = getCalendarMonthBounds(competenciaReferencia);
    const selections = selectedFunctions.map(key => {
        const period = entry.periodosPorFuncao?.[key];
        const selection = period && period.modo !== 'dias' ? resolveCalendarDays(period, competenciaReferencia) : null;
        return { key, period, selection };
    });
    const hasPendingPeriod = !hasManualGross && selections.some(({ selection }) => selection?.error !== undefined);
    React.useLayoutEffect(() => {
        if (focusSelectRef.current && canAdd) {
            selectRef.current?.focus();
            focusSelectRef.current = false;
        }
    }, [canAdd, entry.dias]);
    React.useLayoutEffect(() => {
        const key = addedFunctionRef.current;
        if (key && daysRefs.current[key] && !daysRefs.current[key]?.disabled) {
            daysRefs.current[key]?.focus();
            addedFunctionRef.current = null;
        }
    }, [entry.dias, calculationReady]);
    const addFunction = () => {
        if (!canAdd || !availableFunctions.includes(functionToAdd) || !eligibleFunctionKeys.includes(functionToAdd)) return;
        addedFunctionRef.current = functionToAdd;
        focusSelectRef.current = false;
        updateEntry(entry.id, { dias: { ...entry.dias, [functionToAdd]: 0 } });
        setFunctionToAdd('');
    };
    const removeFunction = (key: string) => {
        const next = { ...entry.dias };
        delete next[key];
        focusSelectRef.current = true;
        const periods = { ...entry.periodosPorFuncao };
        delete periods[key];
        updateEntry(entry.id, { dias: next, periodosPorFuncao: Object.keys(periods).length ? periods : undefined });
    };
    const updatePeriod = (key: string, patch: Partial<SubstitutionPeriod>) => {
        const current = entry.periodosPorFuncao?.[key] ?? { modo: 'dias', dataInicio: '', dataFim: '' };
        updateEntry(entry.id, { periodosPorFuncao: { ...entry.periodosPorFuncao, [key]: { ...current, ...patch } } });
    };

    return (
        <div className="space-y-4">
            {hasGratification && (
                <div role="note" className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-body-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200 space-y-2.5">
                    <div className="flex items-start gap-2 leading-relaxed">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                        <p>
                            {gratEspecificaTipo === 'gae' ? (
                                <>
                                    <strong>{gratLabel} marcada na simulação:</strong> a Lei nº 11.416/2006 (art. 16, § 2º) veda a percepção da GAE pelo servidor designado para função comissionada (FC) ou nomeado para cargo em comissão (CJ).
                                </>
                            ) : gratEspecificaTipo === 'gas' ? (
                                <>
                                    <strong>{gratLabel} marcada na simulação:</strong> a Lei nº 11.416/2006 (art. 17, § 2º — Lei nº 15.285/2025) e o art. 17 da Lei nº 13.316/2016 disciplinam a percepção da GAS no exercício de função ou cargo em comissão. Confira o enquadramento aplicável ao órgão.
                                </>
                            ) : (
                                <>
                                    <strong>{gratLabel} marcada na simulação:</strong> confira se há compatibilidade legal com o exercício da função ou cargo substituído na Lei nº 13.316/2016.
                                </>
                            )}
                        </p>
                    </div>
                    <label htmlFor={`${fieldId}-deduct-grat`} className={`${styles.checkboxLabel} pt-1 border-t border-amber-200/80 dark:border-amber-800/60`}>
                        <input
                            id={`${fieldId}-deduct-grat`}
                            type="checkbox"
                            className={styles.checkbox}
                            checked={deductGratification}
                            onChange={event => updateEntry(entry.id, { descontarGratEspecifica: event.target.checked })}
                        />
                        <span className="flex-1 space-y-0.5">
                            <span className="block font-medium text-amber-950 dark:text-amber-100">
                                Descontar proporcionalmente a {gratLabel} nos dias substituídos de FC/CJ
                            </span>
                            <span className="block text-amber-800/90 dark:text-amber-200/80 font-normal">
                                Quando marcado, a {gratLabel} é abatida da diferença da função substituída proporcionalmente aos dias. Desmarque se houver exceção legal aplicável{gratEspecificaTipo === 'gas' ? ' (ex.: segurança institucional)' : ''}.
                            </span>
                        </span>
                    </label>
                </div>
            )}
            <div>
                <div className="py-3 space-y-2 border-y border-neutral-200 dark:border-neutral-700">
                    <label htmlFor={`${fieldId}-function-select`} className={styles.label}>Selecione a função substituída</label>
                    <div className="flex flex-col sm:flex-row gap-2">
                        <select id={`${fieldId}-function-select`} ref={selectRef} className={`${styles.input} min-w-0 flex-1`}
                            value={availableFunctions.includes(functionToAdd) ? functionToAdd : ''} disabled={!canAdd}
                            onChange={event => setFunctionToAdd(event.target.value)}>
                            <option value="">Selecione uma função</option>
                            {availableFunctions.map(key => <option key={key} value={key} disabled={!eligibleFunctionKeys.includes(key)}>
                                {key.toUpperCase()}{calculationReady && !eligibleFunctionKeys.includes(key) ? ' — Sem diferença de substituição' : ''}
                            </option>)}
                        </select>
                        <button type="button" onClick={addFunction}
                            disabled={!canAdd || !availableFunctions.includes(functionToAdd) || !eligibleFunctionKeys.includes(functionToAdd)}
                            className="min-h-11 shrink-0 rounded-lg bg-neutral-800 px-4 py-2 font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed dark:bg-neutral-200 dark:text-neutral-900">
                            Adicionar função
                        </button>
                    </div>
                    <p role="status" className="text-body-xs text-neutral-500 dark:text-neutral-400">
                        {hasPendingPeriod ? 'Revise as datas selecionadas para concluir o cálculo.'
                            : calculationPending ? 'A apuração do abate-teto está pendente. Você pode ajustar os dias; o resultado só será liberado após resolver essa pendência.'
                            : !calculationReady ? 'Atualizando cálculo e funções elegíveis…'
                            : functionKeys.length === 0 ? 'Catálogo de funções indisponível para esta simulação.'
                            : !eligibleFunctionKeys.length ? 'Nenhuma função gera diferença de substituição nesta simulação.'
                            : !canAdd ? 'Todas as funções elegíveis já foram adicionadas.'
                            : selectedFunctions.length === 0 ? 'Adicione uma função para informar a quantidade de dias ou as datas.' : 'Você pode adicionar outra função, se necessário.'}
                    </p>
                    {notice && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">{notice}</p>}
                    {hasManualGross && <p className="text-body-xs text-warning-700 dark:text-warning-300">
                        O valor bruto documentado substitui o cálculo por dias. Os subtotais por função são apenas referência. Para usar o cálculo por dias, limpe o valor documentado em Ajustar tributação.
                    </p>}
                </div>
                <div className="divide-y divide-neutral-200 dark:divide-neutral-700" aria-busy={!calculationReady && !hasPendingPeriod && !calculationPending}>
                    {selections.map(({ key, period, selection }) => {
                        const inCatalog = functionKeys.includes(key);
                        const details = functionDetails.filter(item => item.funcao === key);
                        const subtotal = details.reduce((sum, item) => sum + Math.round(item.subtotal * 100), 0) / 100;
                        const eligible = selection && details.length
                            ? details.some(detail => detail.elegivel) : eligibleFunctionKeys.includes(key);
                        const fieldPrefix = `${fieldId}-${key}`;
                        const disableDays = !inCatalog || (calculationReady && !eligible);
                        const daysReadOnly = !calculationReady && !calculationPending && !hasPendingPeriod;
                        const quantity = Number(entry.dias[key]) || 0;
                        const updateQuantity = (value: number) => updateEntry(entry.id, {
                            dias: { ...entry.dias, [key]: Number.isFinite(value) ? Math.max(0, value) : 0 }
                        });
                        const stepQuantity = (change: number) => updateQuantity(Number((quantity + change).toPrecision(15)));
                        return <div key={key} className="border-b border-neutral-200 dark:border-neutral-700 py-3 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0 text-body-xs font-semibold text-neutral-700 dark:text-neutral-300 break-words">
                                    {key.toUpperCase()}
                                    {!inCatalog && <span className="block font-normal text-warning-700 dark:text-warning-300">Função indisponível no catálogo. Revise este lançamento.</span>}
                                    {inCatalog && calculationReady && !eligible && <span className="block font-normal text-neutral-500 dark:text-neutral-400">Sem diferença de substituição. Dias preservados, sem valor pelo cálculo por dias.</span>}
                                </div>
                                <button type="button" aria-label={`Remover ${key.toUpperCase()}`} onClick={() => removeFunction(key)}
                                    className="min-h-11 shrink-0 rounded-lg px-3 text-body-xs font-semibold text-error-700 hover:bg-error-50 dark:text-error-300 dark:hover:bg-error-950/30">Remover</button>
                            </div>
                            <CalendarDayModes name={`${fieldPrefix}-modo`} mode={period?.modo ?? 'dias'} context={key.toUpperCase()}
                                disabled={!inCatalog} onChange={modo => updatePeriod(key, { modo })} styles={styles} />
                            {period && selection && <div className="space-y-2">
                                <CalendarDayEditor period={period} update={patch => updatePeriod(key, patch)} fieldPrefix={fieldPrefix}
                                    monthEnd={paymentMonth?.max} disabled={!inCatalog} styles={styles} />
                                <p id={`${fieldPrefix}-periodo-status`} role="status" className="text-body-xs text-neutral-600 dark:text-neutral-400">
                                    {selection.error ?? `${selection.dias} ${selection.dias === 1 ? 'dia selecionado' : 'dias selecionados'} no total`}
                                </p>
                                {selection.meses && <ul aria-label="Dias selecionados por mês" className="max-h-40 space-y-1 overflow-y-auto text-body-xs text-neutral-600 dark:text-neutral-400">
                                    {selection.meses.map(month => <li key={month.competencia}>
                                        {month.competencia.split('-').reverse().join('/')} · {month.dias} {month.dias === 1 ? 'dia' : 'dias'}
                                        {period.modo === 'avulsos' && ` (${month.intervalos.map(({ dataInicio, dataFim }) => dataInicio === dataFim
                                            ? dataInicio.slice(-2) : `${dataInicio.slice(-2)}–${dataFim.slice(-2)}`).join(', ')})`}
                                    </li>)}
                                </ul>}
                                {selection.meses?.[0] && paymentMonth && selection.meses[0].competencia < paymentMonth.min.slice(0, 7) &&
                                    <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                                        O cálculo usa a tabela do mês de exercício e os dados funcionais do holerite. Se esses dados eram diferentes na época, informe o valor bruto documentado em Ajustar tributação.
                                    </p>}
                            </div>}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:items-end">
                                {!selection && <div className="min-w-0 max-w-xs">
                                    <label htmlFor={`${fieldPrefix}-dias`} className={styles.label}>Dias de substituição</label>
                                    <div className="flex items-center gap-2">
                                        <button type="button" className={DAY_STEP_BUTTON} aria-label={`${key.toUpperCase()} — Diminuir dias de substituição`}
                                            disabled={disableDays || daysReadOnly || quantity <= 0} onClick={() => stepQuantity(-1)}>
                                            <Minus className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                        <input id={`${fieldPrefix}-dias`} ref={node => { daysRefs.current[key] = node; }} type="number" min="0" step="any"
                                            inputMode="decimal" className={`${styles.input} text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                                            value={quantity || ''} placeholder="0" aria-label={`${key.toUpperCase()} — Dias de substituição`}
                                            disabled={disableDays} readOnly={daysReadOnly} onChange={event => updateQuantity(Number(event.target.value))} />
                                        <button type="button" className={DAY_STEP_BUTTON} aria-label={`${key.toUpperCase()} — Aumentar dias de substituição`}
                                            disabled={disableDays || daysReadOnly} onClick={() => stepQuantity(1)}>
                                            <Plus className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>}
                                <div className="min-w-0 text-body-xs text-neutral-600 dark:text-neutral-400">
                                    <span className="block">{hasManualGross ? 'Subtotal por dias (referência)' : 'Subtotal bruto'}</span>
                                    <output aria-label={`${key.toUpperCase()} — Subtotal bruto`} className="block py-3 font-mono font-semibold text-neutral-800 dark:text-neutral-200 break-words">
                                        {selection?.error ? 'Datas a revisar' : !calculationReady ? (calculationPending ? 'Apuração pendente' : hasPendingPeriod ? 'Aguardando revisão…' : 'Calculando…') : details.length
                                            ? subtotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : hasManualGross ? 'Sem subtotal de referência' : 'Aguardando cálculo…'}
                                    </output>
                                </div>
                            </div>
                        </div>;
                    })}
                </div>
            </div>
            <TaxAdjustmentPanel open={taxOpen} onToggle={setTaxOpen} summary={IR_SUMMARY[irRegime]}>
                <p className="text-body-xs text-neutral-600 dark:text-neutral-400">Use cards separados quando os lançamentos tiverem tratamentos tributários diferentes.</p>
                <TaxChoices title="Imposto de Renda (IR)" name={`${fieldId}-tributacao`} value={irRegime}
                    options={IR_OPTIONS} onChange={value => updateEntry(entry.id, {
                        isEA: value === 'rra',
                        excluirIR: value === 'excluir',
                        competenciasEA: value === 'rra' && !entry.competenciasEA?.length
                            ? [getDefaultEaCompetencia(competenciaReferencia)] : entry.competenciasEA
                    })} />
                {irRegime === 'rra' && (
                    <IrEaCompetencias compact tipo="substituicao" value={entry.competenciasEA}
                        onChange={competenciasEA => updateEntry(entry.id, { competenciasEA })}
                        styles={styles} competenciaReferencia={competenciaReferencia} />
                )}
                <div className="space-y-2">
                    <label htmlFor={`${fieldId}-manual-gross`} className={styles.label}>Valor bruto documentado da substituição (R$, opcional)</label>
                    <input id={`${fieldId}-manual-gross`} type="number" min="0" step="0.01" className={styles.input}
                        value={entry.valorBrutoManual ?? ''} placeholder="0,00" onChange={event => updateEntry(entry.id, {
                            valorBrutoManual: event.target.value === '' ? undefined : Math.max(0, Number(event.target.value) || 0)
                        })} />
                    {hasManualGross && <button type="button" className="min-h-11 text-body-xs font-semibold text-secondary-800 hover:underline dark:text-secondary-300"
                        onClick={() => updateEntry(entry.id, { valorBrutoManual: undefined })}>Usar cálculo por dias</button>}
                </div>
            </TaxAdjustmentPanel>
        </div>
    );
};
