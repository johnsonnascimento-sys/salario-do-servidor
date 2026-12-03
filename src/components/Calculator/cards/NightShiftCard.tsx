import React from 'react';
import { AlertTriangle, Clock, Moon, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { IrEaCompetencias, getDefaultEaCompetencia } from '../IrEaCompetencias';
import { IR_OPTIONS, IR_SUMMARY, TaxAdjustmentPanel, TaxChoices } from '../TaxAdjustmentPanel';
import { CourtConfig } from '../../../types';
import type { CalculatedNightShiftEntry, NightShiftEntry } from '../../../types/nightShift';

interface NightShiftCardProps {
    entry: NightShiftEntry;
    calculated?: CalculatedNightShiftEntry;
    updateEntry: (id: string, patch: Partial<NightShiftEntry>) => void;
    calculationReady?: boolean;
    competenciaReferencia: string;
    styles: any;
    courtConfig?: CourtConfig;
}

const formatHours = (value: number) =>
    Number.isFinite(value)
        ? value.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
        : '0';

export const NightShiftCard: React.FC<NightShiftCardProps> = ({
    entry: savedEntry,
    calculated,
    updateEntry: saveEntry,
    calculationReady = true,
    competenciaReferencia,
    styles,
    courtConfig,
}) => {
    const fieldId = React.useId();
    const [taxOpen, setTaxOpen] = React.useState(Boolean(savedEntry.isEA || savedEntry.excluirIR));
    const [draft, setDraft] = React.useState<NightShiftEntry | null>(null);
    const cardContentRef = React.useRef<HTMLDivElement>(null);
    const wasEditing = React.useRef(false);

    React.useLayoutEffect(() => {
        const isEditing = Boolean(draft);
        if (isEditing !== wasEditing.current) {
            cardContentRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
            wasEditing.current = isEditing;
        }
    }, [Boolean(draft)]);

    const entry = draft ?? savedEntry;
    const irRegime = entry.excluirIR ? 'excluir' : entry.isEA ? 'rra' : 'mensal';
    const updateEntry = (id: string, patch: Partial<NightShiftEntry>) => {
        if (draft) setDraft(current => current ? { ...current, ...patch } : current);
        else saveEntry(id, patch);
    };

    const nightConfig = courtConfig?.nightShift;
    const ratePercent = ((nightConfig?.rate ?? 0.25) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
    const reducedMinutes = nightConfig?.reducedHourMinutes ?? 52.5;
    const orgSlug = (courtConfig?.orgSlug || '').toLowerCase();
    const isJMU = orgSlug === 'jmu' || orgSlug === 'stm';
    const defaultJornada = isJMU ? 35 : 40;
    const defaultDivisor = courtConfig?.payrollRules?.overtimeMonthHours || (isJMU ? 175 : 200);
    const currentDivisor = entry.divisor && entry.divisor > 0 ? entry.divisor : defaultDivisor;

    const baseItems = calculated?.composicaoBase ?? [];
    const grossTotal = calculated?.valorBruto ?? 0;
    const inelegivelPorFuncao = Boolean(calculated?.inelegivelPorFuncao);
    const horasComputadas = calculated?.horasComputadas ?? (
        entry.horasJaConvertidas
            ? (Number(entry.horasRelogio) || 0)
            : (Number(entry.horasRelogio) || 0) * (60 / reducedMinutes)
    );

    const isStandardPreset = (hours?: number, div?: number): string | null => {
        if (hours === 40 && div === 200) return '40';
        if (hours === 35 && div === 175) return '35';
        if (hours === 30 && div === 150) return '30';
        if (hours === 20 && div === 100) return '20';
        return null;
    };

    const getJornadaOption = (): string => {
        if (entry.jornadaPersonalizada === true) return 'custom';
        if (entry.jornadaPersonalizada === false) {
            return isStandardPreset(entry.jornadaSemanal, currentDivisor) ?? String(defaultJornada);
        }
        if (entry.jornadaSemanal !== undefined) {
            return isStandardPreset(entry.jornadaSemanal, currentDivisor) ?? 'custom';
        }
        if (entry.divisor !== undefined) {
            return isStandardPreset(defaultJornada, entry.divisor) ?? 'custom';
        }
        return String(defaultJornada);
    };

    const selectedOption = getJornadaOption();

    const handleJornadaChange = (option: string) => {
        if (option === '40') {
            updateEntry(entry.id, { jornadaSemanal: 40, divisor: 200, jornadaPersonalizada: false });
        } else if (option === '35') {
            updateEntry(entry.id, { jornadaSemanal: 35, divisor: 175, jornadaPersonalizada: false });
        } else if (option === '30') {
            updateEntry(entry.id, { jornadaSemanal: 30, divisor: 150, jornadaPersonalizada: false });
        } else if (option === '20') {
            updateEntry(entry.id, { jornadaSemanal: 20, divisor: 100, jornadaPersonalizada: false });
        } else {
            updateEntry(entry.id, { jornadaPersonalizada: true });
        }
    };

    return (
        <div ref={cardContentRef} className="space-y-4">
            {!draft && (
                <>
                    {inelegivelPorFuncao && (
                        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-warning-300 bg-warning-50/90 p-3 text-body-xs text-warning-900 dark:border-warning-700/80 dark:bg-warning-950/40 dark:text-warning-200">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-600 dark:text-warning-400" aria-hidden="true" />
                            <div className="space-y-1">
                                <p className="font-semibold">Vedado para titular de FC ou CJ (Art. 52 da Resolução CJF nº 4/2008)</p>
                                <p>
                                    Na Justiça Federal, não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada. O cálculo continua liberado para fins de simulação.
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-body-xs text-neutral-600 dark:text-neutral-400">
                            <span className="inline-flex items-center gap-1.5 font-medium text-neutral-700 dark:text-neutral-300">
                                <Moon className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                                Horário noturno (22h às 5h) · +{ratePercent}% · Hora reduzida de 52m30s
                            </span>
                            <span>Divisor: {currentDivisor}</span>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor={`${fieldId}-horas`} className={styles.label}>
                                    {entry.horasJaConvertidas ? 'Horas noturnas computadas' : 'Horas trabalhadas (22h–5h)'}
                                </label>
                                <input
                                    id={`${fieldId}-horas`}
                                    type="number"
                                    min={0}
                                    step="any"
                                    className={styles.input}
                                    value={entry.horasRelogio || ''}
                                    placeholder="Ex.: 7 ou 7,5"
                                    onChange={e => {
                                        const val = Number(e.target.value);
                                        updateEntry(entry.id, { horasRelogio: Number.isFinite(val) ? Math.max(0, val) : 0 });
                                    }}
                                />
                            </div>
                            <div className="flex flex-col justify-end">
                                <span className="text-body-xs text-neutral-500 dark:text-neutral-400">Horas computadas (52m30s)</span>
                                <output
                                    aria-label="Horas noturnas computadas"
                                    className="py-2.5 font-mono text-body font-semibold text-neutral-800 dark:text-neutral-200"
                                >
                                    {formatHours(horasComputadas)} h
                                </output>
                            </div>
                        </div>

                        <label className="flex items-center gap-2 text-body-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={Boolean(entry.horasJaConvertidas)}
                                onChange={e => updateEntry(entry.id, { horasJaConvertidas: e.target.checked })}
                                className="rounded text-secondary focus:ring-secondary w-4 h-4"
                            />
                            <span>As horas informadas já estão convertidas (52m30s)</span>
                        </label>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-700">
                            <span className="text-body-xs text-neutral-600 dark:text-neutral-400">Subtotal bruto</span>
                            <output aria-label="Subtotal bruto de adicional noturno" className="font-mono text-body font-semibold text-neutral-900 dark:text-neutral-100">
                                {calculationReady ? grossTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Atualizando…'}
                            </output>
                        </div>
                    </div>

                    <TaxAdjustmentPanel open={taxOpen} onToggle={setTaxOpen} summary={IR_SUMMARY[irRegime]}>
                        <TaxChoices
                            title="Imposto de Renda (IR)"
                            name={`${fieldId}-tributacao`}
                            value={irRegime}
                            options={IR_OPTIONS}
                            onChange={value => updateEntry(entry.id, {
                                isEA: value === 'rra',
                                excluirIR: value === 'excluir',
                                competenciasEA: value === 'rra' && !entry.competenciasEA?.length
                                    ? [getDefaultEaCompetencia(competenciaReferencia)] : entry.competenciasEA
                            })}
                        />
                        {irRegime === 'rra' && (
                            <IrEaCompetencias
                                compact
                                tipo="horas_extras"
                                value={entry.competenciasEA}
                                onChange={competenciasEA => updateEntry(entry.id, { competenciasEA })}
                                styles={styles}
                                competenciaReferencia={competenciaReferencia}
                            />
                        )}
                    </TaxAdjustmentPanel>

                    <div className="flex justify-end border-t border-neutral-200 pt-4 dark:border-neutral-700">
                        <button
                            type="button"
                            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-neutral-300 px-4 py-2 text-body font-semibold dark:border-neutral-600"
                            onClick={() => setDraft(structuredClone(savedEntry))}
                        >
                            <SlidersHorizontal size={16} aria-hidden="true" />Personalizar cálculo
                        </button>
                    </div>
                </>
            )}

            {draft && (
                <section className="space-y-4" aria-label="Personalizar cálculo de Adicional Noturno">
                    <h4 className="text-h5 text-neutral-900 dark:text-neutral-100">Personalizar adicional noturno</h4>
                    <details className="group" open={selectedOption === 'custom' || undefined}>
                        <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/40 px-3 py-2 text-body font-semibold text-neutral-700 dark:text-neutral-300 hover:text-secondary min-h-11">
                            <Clock className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                            <span>Jornada e divisor</span>
                            <span className="font-normal text-neutral-500 dark:text-neutral-400">Divisor: {currentDivisor}</span>
                            <ChevronDown className="w-3.5 h-3.5 shrink-0 group-open:rotate-180" aria-hidden="true" />
                        </summary>
                        <div className="mt-2.5 bg-white/80 dark:bg-neutral-800/80 p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700/80 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor={`${fieldId}-jornada`} className={styles.label}>Jornada semanal</label>
                                    <select
                                        id={`${fieldId}-jornada`}
                                        className={styles.input}
                                        value={selectedOption}
                                        onChange={e => handleJornadaChange(e.target.value)}
                                    >
                                        {isJMU ? (
                                            <>
                                                <option value="35">35h semanais (Divisor 175) — Padrão da JMU</option>
                                                <option value="40">40h semanais (Divisor 200)</option>
                                            </>
                                        ) : (
                                            <>
                                                <option value="40">40h semanais (Divisor 200) — Padrão da JF</option>
                                                <option value="35">35h semanais (Divisor 175)</option>
                                            </>
                                        )}
                                        <option value="30">30h semanais (Divisor 150)</option>
                                        <option value="20">20h semanais (Divisor 100)</option>
                                        <option value="custom">Outra jornada personalizada...</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor={`${fieldId}-divisor`} className={styles.label}>Divisor mensal</label>
                                    <input
                                        id={`${fieldId}-divisor`}
                                        type="number"
                                        min={1}
                                        className={styles.input}
                                        value={currentDivisor}
                                        onChange={e => updateEntry(entry.id, {
                                            divisor: Math.max(1, Number(e.target.value) || defaultDivisor),
                                            jornadaPersonalizada: true
                                        })}
                                    />
                                </div>
                            </div>
                        </div>
                    </details>

                    {baseItems.length > 0 && (
                        <div className="space-y-3">
                            <p className="mt-3 text-body-xs text-neutral-500 dark:text-neutral-400">
                                Selecione as parcelas que compõem a remuneração para fins de cálculo do adicional noturno:
                            </p>
                            <div className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700 [&>label]:py-3">
                                {baseItems.map(part => {
                                    const checked = draft.composicaoBase?.[part.key] ?? part.selecionado;
                                    return (
                                        <label key={part.key} className={styles.checkboxLabel}>
                                            <input
                                                type="checkbox"
                                                className={styles.checkbox}
                                                checked={checked}
                                                aria-label={`Incluir ${part.label} na base do adicional noturno`}
                                                onChange={e => updateEntry(entry.id, {
                                                    composicaoBase: {
                                                        ...(entry.composicaoBase || {}),
                                                        [part.key]: e.target.checked
                                                    }
                                                })}
                                            />
                                            <span className="flex flex-1 justify-between gap-2 text-body-xs">
                                                <span>{part.label}</span>
                                                <span className="shrink-0 font-mono font-semibold text-neutral-600 dark:text-neutral-400">
                                                    {part.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                </span>
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                            <p className="mt-3 text-body-xs text-neutral-500 dark:text-neutral-400">
                                Créditos dinâmicos entram somente quando selecionados. A seleção é uma opção da simulação e deve refletir as parcelas admitidas na sua folha.
                            </p>
                        </div>
                    )}

                    <div className="flex justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-700">
                        <button
                            type="button"
                            className="min-h-11 rounded-lg border border-neutral-300 px-4 py-2 text-body font-semibold dark:border-neutral-600"
                            onClick={() => setDraft(null)}
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            className="min-h-11 rounded-lg bg-secondary px-4 py-2 text-body font-semibold text-white hover:bg-secondary/90"
                            onClick={() => {
                                saveEntry(savedEntry.id, draft);
                                setDraft(null);
                            }}
                        >
                            Aplicar alterações
                        </button>
                    </div>
                </section>
            )}
        </div>
    );
};
