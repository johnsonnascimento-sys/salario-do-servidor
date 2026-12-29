import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import type { CalculatorCardHelp } from './CalculatorCardHeading';
import { useCalculatorTargetFocus } from './hooks/useCalculatorTargetFocus';
import { focusInvalidEntry } from './invalidEntry';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export interface RubricEditorControls {
    open: boolean;
    onOpen: () => void;
    onClose: () => void;
}

interface RubricEditorDialogProps {
    id: string;
    cardId: string;
    title: string;
    discount?: boolean;
    help?: CalculatorCardHelp;
    open: boolean;
    onClose: () => void;
    children: React.ReactNode;
}

export function RubricEditorDialog({ id, cardId, title, discount, help, open, onClose, children }: RubricEditorDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const helpButtonRef = useRef<HTMLButtonElement>(null);
    const returnScroll = useRef<number | null>(null);
    const [helpOpen, setHelpOpen] = useState(false);
    const focusCard = useCalculatorTargetFocus();
    const kind = discount ? 'Desconto' : 'Crédito';
    const actionClass = 'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-body-xs font-semibold text-neutral-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky';

    useBrowserLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!open) {
            returnScroll.current = null;
            setHelpOpen(false);
            return;
        }
        if (!dialog) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.showModal();
        headingRef.current?.focus({ preventScroll: true });

        return () => {
            if (dialog.open) dialog.close();
            document.body.style.overflow = previousOverflow;
        };
    }, [open]);

    useBrowserLayoutEffect(() => {
        if (!open || returnScroll.current === null || !scrollRef.current) return;
        scrollRef.current.scrollTop = helpOpen ? 0 : returnScroll.current;
        if (!helpOpen) returnScroll.current = null;
    }, [open, helpOpen]);

    const toggleHelp = () => {
        if (!helpOpen) returnScroll.current = scrollRef.current?.scrollTop ?? 0;
        setHelpOpen(!helpOpen);
    };

    const dismiss = () => {
        if (focusInvalidEntry()) return;
        dialogRef.current?.close();
        onClose();
        focusCard(document.getElementById(cardId), { scroll: false });
    };

    return (
        <dialog
            ref={dialogRef}
            id={id}
            aria-labelledby={`${id}-kind ${id}-title`}
            onCancel={event => {
                event.preventDefault();
                if (helpOpen) {
                    setHelpOpen(false);
                    helpButtonRef.current?.focus({ preventScroll: true });
                    return;
                }
                dismiss();
            }}
            className="fixed inset-y-0 left-auto right-0 m-0 h-screen max-h-none w-full max-w-none overflow-hidden
                bg-white text-neutral-900 backdrop:bg-brand-ink/60 dark:bg-neutral-900 dark:text-neutral-100
                lg:max-w-3xl lg:border-l lg:border-neutral-200 lg:shadow-2xl lg:dark:border-neutral-800"
        >
            <div className="flex h-full min-w-0 flex-col">
                <header
                    className="shrink-0 bg-brand-ink text-white dark:bg-neutral-950"
                    style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
                >
                    <div className="flex items-start justify-between gap-3 px-4 pb-3.5 lg:px-6">
                        <div className="min-w-0">
                            <p id={`${id}-kind`} className={`text-overline ${discount ? 'text-error-300' : 'text-brand-sky'}`}>{kind}</p>
                            <h2 ref={headingRef} id={`${id}-title`} tabIndex={-1}
                                className="mt-0.5 text-h5 font-bold tracking-tight text-white [overflow-wrap:anywhere]">{title}</h2>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                            {help && <button ref={helpButtonRef} type="button" onClick={toggleHelp}
                                aria-expanded={helpOpen} aria-controls={`${id}-help`} className={actionClass}>
                                <Info size={18} aria-hidden="true" /> Ajuda
                            </button>}
                            <button type="button" onClick={dismiss} className={actionClass}>
                                <X size={18} aria-hidden="true" /> Fechar
                            </button>
                        </div>
                    </div>
                    <div className="h-0.5 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green" />
                </header>
                <div
                    ref={scrollRef}
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-5 lg:px-6"
                    style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
                >
                    {help && <div id={`${id}-help`} role="note" hidden={!helpOpen} aria-label={help.label}
                        className="mb-4 space-y-2 rounded-xl border border-brand-blue/20 bg-brand-blue/5 p-3.5 text-body-xs leading-relaxed
                            text-neutral-700 dark:border-brand-sky/25 dark:bg-neutral-800/90 dark:text-neutral-200">
                        {helpOpen && help.content}
                    </div>}
                    {children}
                </div>
            </div>
        </dialog>
    );
}
