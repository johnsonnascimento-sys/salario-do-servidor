import React, { useEffect, useId, useMemo, useState } from 'react';
import type { Ref } from 'react';
import { Search, X } from 'lucide-react';
import type { CourtConfig } from '../../types';
import { CALCULATOR_SECTIONS, type CalculatorSection } from './calculatorSections';
import { buildCalculatorSearchIndex, searchCalculator, type CalculatorSearchDestination, type SearchEntry } from './calculatorSearchIndex';

interface CalculatorSearchProps {
    courtConfig: CourtConfig;
    onSelect: (destination: CalculatorSearchDestination) => void;
    className?: string;
    surface?: 'dark' | 'light';
    inputRef?: Ref<HTMLInputElement>;
    onEscapeEmpty?: () => void;
    /** Índice e etapas de uma folha com tela própria; sem eles, vale a folha federal. */
    entries?: SearchEntry[];
    sections?: readonly CalculatorSection[];
}

export const CalculatorSearch = ({
    courtConfig,
    onSelect,
    className,
    surface = 'dark',
    inputRef,
    onEscapeEmpty,
    entries,
    sections = CALCULATOR_SECTIONS,
}: CalculatorSearchProps) => {
    const id = useId();
    const listId = `${id}-results`;
    const [query, setQuery] = useState('');
    const [expanded, setExpanded] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const index = useMemo(() => entries ?? buildCalculatorSearchIndex(courtConfig), [entries, courtConfig]);
    const results = useMemo(() => searchCalculator(index, query), [index, query]);
    const showResults = expanded && Boolean(query.trim());
    const hasOptions = showResults && results.length > 0;
    const activeResult = hasOptions ? results[activeIndex] : undefined;
    const activeId = activeResult ? `${listId}-${activeResult.id}` : undefined;

    useEffect(() => {
        if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
    }, [activeId]);

    const dismiss = () => {
        setExpanded(false);
        setActiveIndex(-1);
    };

    const select = (destination: CalculatorSearchDestination) => {
        dismiss();
        setQuery('');
        onSelect(destination);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape') {
            if (showResults) {
                event.preventDefault();
                dismiss();
            } else if (query) {
                event.preventDefault();
                setQuery('');
                dismiss();
            } else if (onEscapeEmpty) {
                event.preventDefault();
                onEscapeEmpty();
            }
        } else if (event.key === 'Enter' && hasOptions) {
            event.preventDefault();
            select((activeResult ?? results[0]).destination);
        } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && results.length) {
            event.preventDefault();
            setExpanded(true);
            const current = activeResult ? activeIndex : -1;
            const next = event.key === 'ArrowDown' ? current + 1 : current <= 0 ? results.length - 1 : current - 1;
            setActiveIndex(next % results.length);
        }
    };

    const isDarkSurface = surface === 'dark';
    const fieldShellClass = isDarkSurface
        ? 'border-white/15 bg-white/10 text-white focus-within:border-brand-sky focus-within:bg-white/15 focus-within:ring-2 focus-within:ring-brand-sky/40 dark:border-neutral-700 dark:bg-neutral-900/90 dark:focus-within:border-brand-sky'
        : 'border-neutral-300 bg-white text-neutral-900 focus-within:border-brand-blue focus-within:ring-2 focus-within:ring-brand-blue/30 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100';
    const iconClass = isDarkSurface ? 'text-brand-sky' : 'text-brand-blue dark:text-brand-sky';
    const inputTextClass = isDarkSurface
        ? 'text-white placeholder:text-neutral-300'
        : 'text-neutral-900 placeholder:text-neutral-500 dark:text-neutral-100 dark:placeholder:text-neutral-400';

    return (
        <div role="search" aria-label="Calculadora" className={`relative w-full ${className ?? ''}`} onBlur={dismiss}>
            <label htmlFor={id} className={`flex min-h-11 items-center gap-2.5 rounded-xl border px-3.5 transition-colors ${fieldShellClass}`}>
                <Search className={`h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
                <span className="sr-only">Buscar na calculadora</span>
                <input
                    ref={inputRef}
                    id={id}
                    data-calculator-search-input
                    type="search"
                    role="combobox"
                    autoComplete="off"
                    aria-autocomplete="list"
                    aria-expanded={hasOptions}
                    aria-controls={hasOptions ? listId : undefined}
                    aria-activedescendant={activeId}
                    placeholder="Buscar rubrica, etapa ou campo..."
                    value={query}
                    className={`min-w-0 w-full bg-transparent py-2 text-body-sm outline-none focus-visible:!outline-none ${inputTextClass}`}
                    onFocus={() => setExpanded(true)}
                    onKeyDown={handleKeyDown}
                    onChange={event => {
                        setQuery(event.target.value);
                        setActiveIndex(-1);
                        setExpanded(true);
                    }}
                />
                {query && (
                    <button
                        type="button"
                        aria-label="Limpar busca"
                        onMouseDown={event => event.preventDefault()}
                        onClick={() => {
                            setQuery('');
                            dismiss();
                        }}
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors ${isDarkSurface ? 'text-neutral-300 hover:bg-white/15 hover:text-white' : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white'}`}
                    >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                )}
            </label>
            <p role="status" className="sr-only">
                {showResults && (results.length === 0 ? 'Nenhuma opção encontrada.'
                    : results.length === 1 ? '1 opção encontrada.' : `${results.length} opções encontradas.`)}
            </p>
            {showResults && !hasOptions && (
                <p className="absolute left-0 top-full z-50 mt-2 w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-body-sm text-neutral-600 shadow-lg dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
                    Nenhuma opção encontrada.
                </p>
            )}
            {hasOptions && (
                <ul
                    id={listId}
                    role="listbox"
                    aria-label="Opções da calculadora"
                    className="absolute left-0 top-full z-50 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 text-neutral-900 shadow-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                >
                    {results.map((entry, resultIndex) => {
                        const section = sections[entry.destination.step].label;
                        const active = resultIndex === activeIndex;
                        return (
                            <li
                                key={entry.id}
                                id={`${listId}-${entry.id}`}
                                role="option"
                                aria-selected={active}
                                className={`min-h-11 cursor-pointer break-words rounded-lg px-3 py-2 text-body transition-colors ${active
                                    ? 'bg-brand-blue/10 text-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky'
                                    : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}
                                onMouseDown={event => event.preventDefault()}
                                onClick={() => select(entry.destination)}
                            >
                                <span className="block font-semibold text-neutral-900 dark:text-neutral-100">{entry.label}</span>
                                {entry.label !== section && (
                                    <span className="block text-body-xs text-neutral-600 dark:text-neutral-400">{section}</span>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
};
