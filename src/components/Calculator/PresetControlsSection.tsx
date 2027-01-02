import React, { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownRight, Plus, Search, X } from 'lucide-react';
import type { Rubrica } from '../../types';
import {
    MULTI_INSTANCE_PRESETS, PRESET_CATEGORIES, PRESET_CATALOG,
    type PredefinedRubricId, type PresetInstance
} from './dynamicPayrollForm.helpers';
import { rubricIcon } from './RubricCardHeading';
import type { PresetSearchDestination } from './calculatorSearchIndex';
import { useCalculatorTargetFocus } from './hooks/useCalculatorTargetFocus';

interface PresetControlsSectionProps {
    mode: Rubrica['tipo'] | null;
    instanceCount: number;
    enabledPresets: PresetInstance[];
    transportIndemnityEnabled: boolean;
    birthAllowanceEnabled?: boolean;
    healthPlanEnabled?: boolean;
    housingAllowanceEnabled?: boolean;
    healthPlanLabel?: string;
    dailiesEnabled?: boolean;
    geccEnabled?: boolean;
    occupationalPayEnabled?: boolean;
    dangerPayEnabled?: boolean;
    hardshipPayEnabled?: boolean;
    nightShiftEnabled?: boolean;
    searchDestination?: PresetSearchDestination | null;
    onSearchFallback?: () => void;
    includePreset: (presetId: PredefinedRubricId) => string | undefined;
    addRubrica: (payload: Partial<Rubrica>) => string | void;
    onEditCard: (id: string) => void;
    children: React.ReactNode;
}

const normalizeSearch = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PREFERRED_QUICK_IDS: PredefinedRubricId[] = ['hora_extra', 'substituicao', 'ferias', 'decimo', 'diarias', 'emprestimos', 'pensao', 'plano_saude'];
const MAX_QUICK_SUGGESTIONS = 5;
const actionClass = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-brand-blue/30 bg-brand-blue/5 px-3.5 py-2 text-body-xs font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink';
const secondaryActionClass = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-body-xs font-semibold text-neutral-700 transition-colors hover:border-brand-blue/40 hover:bg-neutral-50 hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:border-brand-sky/40 dark:hover:text-brand-sky';

export const PresetControlsSection: React.FC<PresetControlsSectionProps> = ({
    mode, instanceCount, enabledPresets, transportIndemnityEnabled, birthAllowanceEnabled = false, healthPlanEnabled = false, housingAllowanceEnabled = false, healthPlanLabel, dailiesEnabled = true, geccEnabled, occupationalPayEnabled, dangerPayEnabled, hardshipPayEnabled, nightShiftEnabled, searchDestination, onSearchFallback,
    includePreset, addRubrica, onEditCard, children
}) => {
    const id = useId();
    const [openMode, setOpenMode] = useState<Rubrica['tipo'] | null>(null);
    const [focusTick, setFocusTick] = useState(0);
    const open = mode !== null && openMode === mode;
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('todos');
    const [exactSearch, setExactSearch] = useState<PresetSearchDestination | null>(null);
    const dialogRef = useRef<HTMLDialogElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const addResultRef = useRef<HTMLButtonElement>(null);
    const focusTarget = useRef<{ id: string; edit: boolean } | null>(null);
    const handledSearch = useRef<PresetSearchDestination | null>(null);
    const focusCard = useCalculatorTargetFocus();
    const credit = mode === 'C';
    const addLabel = credit ? 'Adicionar crédito' : 'Adicionar desconto';
    const term = normalizeSearch(search.trim());
    const catalog = useMemo(() => PRESET_CATALOG.filter(item =>
        (item.category === 'descontos') === !credit &&
        (item.id !== 'indenizacao_transporte' || transportIndemnityEnabled) &&
        (item.id !== 'auxilio_natalidade' || birthAllowanceEnabled) &&
        (item.id !== 'plano_saude' || healthPlanEnabled) &&
        (item.id !== 'auxilio_moradia' || housingAllowanceEnabled) &&
        (item.id !== 'diarias' || dailiesEnabled) &&
        (item.id !== 'gecc' || geccEnabled) &&
        (item.id !== 'insalubridade' || occupationalPayEnabled) &&
        (item.id !== 'periculosidade' || dangerPayEnabled) &&
        (item.id !== 'penosidade' || hardshipPayEnabled) &&
        (item.id !== 'adicional_noturno' || nightShiftEnabled)
    ).map(item => item.id === 'plano_saude' && healthPlanLabel ? { ...item, label: healthPlanLabel } : item), [credit, transportIndemnityEnabled, birthAllowanceEnabled, healthPlanEnabled, housingAllowanceEnabled, healthPlanLabel, dailiesEnabled, geccEnabled, occupationalPayEnabled, dangerPayEnabled, hardshipPayEnabled, nightShiftEnabled]);
    const quickSuggestions = useMemo(() => {
        const preferred = PREFERRED_QUICK_IDS
            .map(presetId => catalog.find(item => item.id === presetId))
            .filter((item): item is (typeof catalog)[number] => Boolean(item));
        const remaining = catalog.filter(item => !preferred.some(p => p.id === item.id));
        return [...preferred, ...remaining].slice(0, MAX_QUICK_SUGGESTIONS);
    }, [catalog]);
    const filtered = catalog.filter(item => exactSearch ? item.id === exactSearch.presetId :
        (category === 'todos' || item.category === category) &&
        normalizeSearch([item.label, item.description, ...item.tags].join(' ')).includes(term)
    );

    useLayoutEffect(() => {
        setOpenMode(current => current === mode ? current : null);
    }, [mode]);

    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!open || !dialog) return;
        dialog.showModal();
        searchRef.current?.focus({ preventScroll: true });

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            dialog.close();
            document.body.style.overflow = previousOverflow;
        };
    }, [open]);

    useLayoutEffect(() => {
        if (open || !focusTarget.current) return;
        const target = focusTarget.current;
        focusTarget.current = null;
        if (target.id === 'trigger') {
            triggerRef.current?.focus();
            return;
        }

        if (target.id === 'heading' || !focusCard(document.getElementById(target.id))) onSearchFallback?.();
        else if (target.edit) onEditCard(target.id);
    }, [open, focusTick, focusCard, onSearchFallback, onEditCard]);

    const close = useCallback((targetId = 'trigger', edit = false) => {
        focusTarget.current = { id: targetId, edit };
        setOpenMode(null);
        setFocusTick(tick => tick + 1);
    }, []);

    useLayoutEffect(() => {
        if (!searchDestination || !mode || handledSearch.current === searchDestination) return;
        handledSearch.current = searchDestination;
        const option = catalog.find(item => item.id === searchDestination.presetId);
        const first = option && enabledPresets.find(instance => instance.presetId === option.id);
        if (first) {
            const cardId = `preset-card-${first.key}`;
            if (open) close(cardId);
            else if (!focusCard(document.getElementById(cardId))) onSearchFallback?.();
        } else if (option) {
            setSearch(option.label);
            setCategory('todos');
            setExactSearch(searchDestination);
            setOpenMode(mode);
        } else if (open) {
            close('heading');
        } else {
            onSearchFallback?.();
        }
    }, [searchDestination, mode, catalog, enabledPresets, open, close, focusCard, onSearchFallback]);

    useLayoutEffect(() => {
        if (open && exactSearch) addResultRef.current?.focus();
    }, [open, exactSearch]);

    const addPreset = (presetId: PredefinedRubricId) => {
        const key = includePreset(presetId);
        if (key) close(`preset-card-${key}`, true);
    };

    const addManual = () => {
        const rubricId = addRubrica(credit ? { tipo: 'C', incideIR: true, incidePSS: true } : { tipo: 'D' });
        if (rubricId) close(`manual-rubrica-${rubricId}`, true);
    };

    return (
        <div className="min-w-0">
            {mode && <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">
                    {credit ? 'Créditos adicionados' : 'Descontos adicionados'} ({instanceCount})
                </h3>
                <div className="flex flex-wrap gap-2">
                    {!credit && <button id="add-payroll-discount" type="button" className={secondaryActionClass} onClick={addManual}>
                        <Plus className="h-4 w-4" aria-hidden="true" /> Adicionar desconto avulso
                    </button>}
                    <button ref={triggerRef} type="button" aria-expanded={open} aria-controls={`${id}-catalog`}
                        onClick={() => {
                            if (open) {
                                close();
                                return;
                            }
                            setSearch('');
                            setCategory('todos');
                            setExactSearch(null);
                            setOpenMode(mode);
                        }}
                        className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-body-sm font-semibold text-white shadow-sm transition-colors ${credit
                            ? 'bg-brand-ink hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-sky dark:hover:text-brand-ink'
                            : 'bg-brand-ink hover:bg-error-700 dark:bg-error-700 dark:hover:bg-error-600'}`}>
                        <Plus className="h-4 w-4" aria-hidden="true" />{addLabel}
                    </button>
                </div>
            </div>}
            {mode && instanceCount === 0 && (
                <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/80 p-5 dark:border-neutral-700 dark:bg-neutral-900/50">
                    <p className="text-body font-bold text-brand-ink dark:text-white">Nenhum lançamento adicionado.</p>
                    <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-300">
                        {credit
                            ? 'Use um atalho rápido abaixo para incluir uma verba comum ou abra o catálogo completo.'
                            : 'Use um atalho rápido abaixo ou abra o catálogo para incluir um desconto.'}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={credit ? 'Atalhos rápidos de créditos' : 'Atalhos rápidos de descontos'}>
                        {quickSuggestions.map(item => {
                            const Icon = rubricIcon(item.id);
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => addPreset(item.id)}
                                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl border bg-white px-3.5 py-2 text-body-xs font-semibold shadow-xs transition-all dark:bg-neutral-900 ${credit
                                        ? 'border-neutral-200 text-brand-ink hover:border-brand-blue/50 hover:bg-brand-blue/5 hover:text-brand-blue dark:border-neutral-700 dark:text-neutral-100 dark:hover:border-brand-sky/50 dark:hover:bg-brand-sky/10 dark:hover:text-brand-sky'
                                        : 'border-neutral-200 text-brand-ink hover:border-error-400/60 hover:bg-error-50 hover:text-error-700 dark:border-neutral-700 dark:text-neutral-100 dark:hover:border-error-700 dark:hover:bg-error-900/20 dark:hover:text-error-300'}`}
                                >
                                    <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                                    <span>{item.label}</span>
                                    <Plus className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                                </button>
                            );
                        })}
                        {credit && <button
                            type="button"
                            onClick={addManual}
                            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-brand-blue/40 bg-brand-blue/5 px-3.5 py-2 text-body-xs font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:bg-brand-sky/10 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink"
                        >
                            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{addLabel} avulso</span>
                        </button>}
                    </div>
                </div>
            )}
            {children}
            <dialog ref={dialogRef} id={`${id}-catalog`} aria-labelledby={`${id}-title`}
                onCancel={event => { event.preventDefault(); close(); }}
                onKeyDown={event => {
                    if (event.key === 'Escape') {
                        event.preventDefault();
                        close();
                    }
                }}
                className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-white p-0
                    text-neutral-900 backdrop:bg-brand-ink/60 dark:bg-neutral-900 dark:text-neutral-100
                    lg:m-auto lg:h-auto lg:max-h-[85vh] lg:w-11/12 lg:max-w-2xl lg:rounded-2xl
                    lg:border lg:border-neutral-200 lg:shadow-2xl lg:dark:border-neutral-800">
                <div className="flex h-full max-h-dvh flex-col lg:h-auto lg:max-h-[85vh]">
                    <header
                        className="shrink-0 bg-brand-ink text-white dark:bg-neutral-950"
                        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
                    >
                        <div className="flex items-start justify-between gap-3 px-5 pb-4 lg:px-6">
                            <div className="min-w-0">
                                <p className={`text-overline ${credit ? 'text-brand-sky' : 'text-error-300'}`}>
                                    Catálogo de rubricas
                                </p>
                                <h3 id={`${id}-title`} className="mt-0.5 text-h5 font-bold tracking-tight text-white">{addLabel}</h3>
                            </div>
                            <button type="button" onClick={() => close()} aria-label="Fechar catálogo"
                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-neutral-200 transition-colors hover:bg-white/10 dark:bg-transparent hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky">
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>
                        <div className="h-0.5 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green" />
                    </header>
                    <div
                        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 lg:p-6"
                        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
                    >
                        <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 transition-all focus-within:border-brand-blue focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-blue/25 dark:border-neutral-700 dark:bg-neutral-800/80 dark:focus-within:border-brand-sky dark:focus-within:bg-neutral-900">
                            <Search className="h-4 w-4 shrink-0 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                            <input ref={searchRef} type="search" value={search} onChange={event => {
                                setSearch(event.target.value);
                                setExactSearch(null);
                            }}
                                aria-label={credit ? 'Buscar verba ou adicional' : 'Buscar desconto'}
                                placeholder={credit ? 'Buscar verba ou adicional' : 'Buscar desconto'}
                                className="w-full bg-transparent py-2 text-body text-neutral-900 placeholder:text-neutral-400 outline-none dark:text-neutral-100 dark:placeholder:text-neutral-500" />
                        </label>
                        {credit && <div role="group" aria-label="Categorias" className="flex flex-wrap gap-2">
                            {[{ id: 'todos', title: 'Todos' }, ...PRESET_CATEGORIES.filter(item => catalog.some(option => option.category === item.id))].map(item => (
                                <button key={item.id} type="button" onClick={() => {
                                    setCategory(item.id);
                                    setExactSearch(null);
                                }} aria-pressed={item.id === category}
                                    className={`rounded-full border px-3.5 py-1.5 text-body-xs font-semibold transition-colors ${item.id === category
                                        ? 'border-brand-ink bg-brand-ink text-white shadow-xs dark:border-brand-blue dark:bg-brand-blue'
                                        : 'border-neutral-200 bg-white text-neutral-700 hover:border-brand-blue/40 hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:border-brand-sky/50 dark:hover:text-brand-sky'}`}>
                                    {item.title}
                                </button>
                            ))}
                        </div>}
                        <ul className="space-y-2.5" aria-label="Rubricas disponíveis">
                            {filtered.map(item => {
                                const instances = enabledPresets.filter(instance => instance.presetId === item.id);
                                const [first] = instances;
                                const repeatable = MULTI_INSTANCE_PRESETS.has(item.id);
                                const Icon = rubricIcon(item.id);
                                return (
                                    <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3.5 transition-all hover:border-brand-blue/35 hover:shadow-xs dark:border-neutral-800 dark:bg-neutral-800/50 dark:hover:border-brand-sky/35">
                                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${credit
                                            ? 'bg-brand-blue/10 text-brand-blue ring-brand-blue/20 dark:bg-brand-sky/15 dark:text-brand-sky dark:ring-brand-sky/25'
                                            : 'bg-error-50 text-error-700 ring-error-200/80 dark:bg-error-900/30 dark:text-error-300 dark:ring-error-800/60'}`}>
                                            <Icon className="h-4 w-4" aria-hidden="true" />
                                        </span>
                                        <div className="min-w-24 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="break-words text-body font-bold text-brand-ink dark:text-white">{item.label}</h4>
                                                {first && <p className={`inline-flex items-center rounded-full px-2 py-0.5 text-body-xs font-semibold ${credit
                                                    ? 'bg-brand-blue/10 text-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky'
                                                    : 'bg-error-50 text-error-700 dark:bg-error-900/30 dark:text-error-300'}`}>
                                                    {repeatable ? `${instances.length} ${instances.length === 1 ? 'lançamento' : 'lançamentos'}` : 'Adicionado'}
                                                </p>}
                                            </div>
                                            <p className="mt-0.5 text-body-xs text-neutral-600 dark:text-neutral-300">{item.description}</p>
                                        </div>
                                        <div className="ml-auto flex flex-wrap justify-end gap-2">
                                            {first && <button type="button" className={secondaryActionClass}
                                                aria-label={`Ver lançamento de ${item.label}`}
                                                onClick={() => close(`preset-card-${first.key}`)}>
                                                {repeatable ? <ArrowDownRight aria-hidden="true" className="h-4 w-4" /> : 'Ver lançamento'}
                                            </button>}
                                            {(!first || repeatable) && <button ref={exactSearch ? addResultRef : undefined} type="button" className={actionClass}
                                                aria-label={`${first ? 'Adicionar outro lançamento de' : 'Adicionar'} ${item.label}`}
                                                onClick={() => addPreset(item.id)}>
                                                {first ? 'Adicionar outro' : 'Adicionar'}
                                            </button>}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                        {filtered.length === 0 && (
                            <p role="status" className="rounded-xl border border-dashed border-neutral-200 p-4 text-center text-body-sm text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
                                Nenhuma rubrica encontrada.
                            </p>
                        )}
                        <div className="border-t border-neutral-200 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-neutral-800 lg:pb-0">
                            <button type="button" onClick={addManual}
                                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-blue/40 bg-brand-blue/5 px-4 py-2.5 text-body-sm font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:bg-brand-sky/10 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink">
                                <Plus className="h-4 w-4" aria-hidden="true" />{addLabel} avulso
                            </button>
                        </div>
                    </div>
                </div>
            </dialog>
        </div>
    );
};
