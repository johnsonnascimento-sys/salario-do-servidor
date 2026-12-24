import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { MilitaryEvent, MilitaryEventId } from './militarySections';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface MilitaryCatalogDialogProps {
    open: boolean;
    type: 'C' | 'D';
    events: MilitaryEvent[];
    icons: Record<MilitaryEventId, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>>;
    initialQuery?: string;
    onClose: () => void;
    onAddEvent: (event: MilitaryEvent) => void;
    onViewEvent: (event: MilitaryEvent) => void;
    onAddManual: () => void;
}

const normalizeSearch = (value: string) =>
    value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const actionClass = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-brand-blue/30 bg-brand-blue/5 px-3.5 py-2 text-body-xs font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink';
const secondaryActionClass = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-body-xs font-semibold text-neutral-700 transition-colors hover:border-brand-blue/40 hover:bg-neutral-50 hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:border-brand-sky/40 dark:hover:text-brand-sky';

/** Catálogo modal de créditos e descontos da folha militar no padrão da JMU. */
export const MilitaryCatalogDialog: React.FC<MilitaryCatalogDialogProps> = ({
    open,
    type,
    events,
    icons,
    initialQuery = '',
    onClose,
    onAddEvent,
    onViewEvent,
    onAddManual,
}) => {
    const id = useId();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const [search, setSearch] = useState(initialQuery);
    const credit = type === 'C';
    const addLabel = credit ? 'Adicionar crédito' : 'Adicionar desconto';

    useBrowserLayoutEffect(() => {
        if (open) setSearch(initialQuery);
    }, [open, initialQuery]);

    useBrowserLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!open || !dialog) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        if (!dialog.open) dialog.showModal();
        searchRef.current?.focus({ preventScroll: true });
        return () => {
            if (dialog.open) dialog.close();
            document.body.style.overflow = previousOverflow;
        };
    }, [open]);

    const term = normalizeSearch(search.trim());
    const filtered = events.filter(event =>
        normalizeSearch([event.label, event.description, ...event.aliases].join(' ')).includes(term),
    );

    return (
        <dialog
            ref={dialogRef}
            id={`${id}-catalog`}
            aria-labelledby={`${id}-title`}
            onCancel={event => { event.preventDefault(); onClose(); }}
            onKeyDown={event => {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    onClose();
                }
            }}
            className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-white p-0 text-neutral-900 backdrop:bg-brand-ink/60 dark:bg-neutral-900 dark:text-neutral-100 lg:m-auto lg:h-auto lg:max-h-[85vh] lg:w-11/12 lg:max-w-2xl lg:rounded-2xl lg:border lg:border-neutral-200 lg:shadow-2xl lg:dark:border-neutral-800"
        >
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
                            <h3 id={`${id}-title`} className="mt-0.5 text-h5 font-bold tracking-tight text-white">
                                {addLabel}
                            </h3>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Fechar catálogo"
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-neutral-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky"
                        >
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
                        <input
                            ref={searchRef}
                            type="search"
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                            aria-label={credit ? 'Buscar verba ou adicional' : 'Buscar desconto'}
                            placeholder={credit ? 'Buscar verba ou adicional' : 'Buscar desconto'}
                            className="w-full bg-transparent py-2 text-body text-neutral-900 placeholder:text-neutral-400 outline-none dark:text-neutral-100 dark:placeholder:text-neutral-500"
                        />
                    </label>

                    <ul className="space-y-2.5" aria-label="Rubricas disponíveis">
                        {filtered.map(item => {
                            const Icon = icons[item.id];
                            return (
                                <li
                                    key={item.id}
                                    className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3.5 transition-all hover:border-brand-blue/35 hover:shadow-xs dark:border-neutral-800 dark:bg-neutral-800/50 dark:hover:border-brand-sky/35"
                                >
                                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${credit
                                        ? 'bg-brand-blue/10 text-brand-blue ring-brand-blue/20 dark:bg-brand-sky/15 dark:text-brand-sky dark:ring-brand-sky/25'
                                        : 'bg-error-50 text-error-700 ring-error-200/80 dark:bg-error-900/30 dark:text-error-300 dark:ring-error-800/60'}`}>
                                        <Icon className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-24 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h4 className="break-words text-body font-bold text-brand-ink dark:text-white">{item.label}</h4>
                                            {item.added && (
                                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-body-xs font-semibold ${credit
                                                    ? 'bg-brand-blue/10 text-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky'
                                                    : 'bg-error-50 text-error-700 dark:bg-error-900/30 dark:text-error-300'}`}>
                                                    Adicionado
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-0.5 text-body-xs text-neutral-600 dark:text-neutral-300">{item.description}</p>
                                        {item.blocked && (
                                            <p className="mt-1 text-body-xs text-warning-700 dark:text-warning-300">{item.blocked}</p>
                                        )}
                                    </div>
                                    <div className="ml-auto flex flex-wrap justify-end gap-2">
                                        {item.added ? (
                                            <button type="button" className={secondaryActionClass} onClick={() => onViewEvent(item)}>
                                                Ver lançamento
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={Boolean(item.blocked)}
                                                className={actionClass}
                                                onClick={() => onAddEvent(item)}
                                            >
                                                Adicionar
                                            </button>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>

                    {filtered.length === 0 && events.length > 0 && (
                        <p role="status" className="rounded-xl border border-dashed border-neutral-200 p-4 text-center text-body-sm text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
                            Nenhuma rubrica encontrada.
                        </p>
                    )}

                    <div className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
                        <button
                            type="button"
                            onClick={onAddManual}
                            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-blue/40 bg-brand-blue/5 px-4 py-2.5 text-body-sm font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:bg-brand-sky/10 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>{addLabel} avulso</span>
                        </button>
                    </div>
                </div>
            </div>
        </dialog>
    );
};
