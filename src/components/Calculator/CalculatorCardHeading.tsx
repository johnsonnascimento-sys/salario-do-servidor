import React, { useId, useRef, useState } from 'react';
import { Info, Trash2 } from 'lucide-react';

export interface CalculatorCardHelp {
    label: string;
    content: React.ReactNode;
}

interface CalculatorCardHeadingProps {
    children: React.ReactNode;
    help?: CalculatorCardHelp;
    remove?: { label: string; onClick: () => void };
    statement?: { amount: React.ReactNode; edit: React.ReactNode };
}

const actionClass = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-500 transition-colors hover:bg-brand-blue/10 hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:text-neutral-400 dark:hover:bg-brand-sky/15 dark:hover:text-brand-sky dark:focus-visible:outline-brand-sky';

export function CalculatorCardHeading({ children, help, remove, statement }: CalculatorCardHeadingProps) {
    const [helpOpen, setHelpOpen] = useState(false);
    const helpId = useId();
    const helpButton = useRef<HTMLButtonElement>(null);

    return (
        <div onKeyDown={event => {
            if (event.key === 'Escape' && helpOpen) {
                event.stopPropagation();
                setHelpOpen(false);
                helpButton.current?.focus();
            }
        }}>
            <div className={statement
                ? 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1.5 min-[960px]:grid-cols-[minmax(0,1fr)_11rem_12rem]'
                : 'flex items-start justify-between gap-2.5'}>
                <div className={`min-w-0 flex-1 self-center [overflow-wrap:anywhere] ${statement ? 'col-span-2 min-[960px]:col-span-1' : ''}`}>{children}</div>
                {statement && <div className={'min-w-0 min-[960px]:text-right'}>{statement.amount}</div>}
                {(help || remove || statement) && <div className="flex shrink-0 items-center justify-end gap-1">
                    {statement?.edit}
                    {help && <button type="button" ref={helpButton}
                        className={`${actionClass} ${helpOpen ? 'bg-brand-blue/10 text-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky' : ''}`}
                        id={`${helpId}-trigger`} aria-label={help.label} aria-expanded={helpOpen} aria-controls={helpId}
                        onClick={() => setHelpOpen(open => !open)}>
                        <Info className="h-5 w-5" aria-hidden="true" />
                    </button>}
                    {remove && <button type="button" className={`${actionClass} hover:bg-error-50 hover:text-error-700 dark:hover:bg-error-900/30 dark:hover:text-error-300`}
                        aria-label={remove.label} title="Remover da simulação" onClick={remove.onClick}>
                        <Trash2 className="h-5 w-5" aria-hidden="true" />
                    </button>}
                </div>}
            </div>
            {help && <div id={helpId} hidden={!helpOpen} role="note" aria-labelledby={`${helpId}-trigger`}
                className="mt-3 space-y-2 rounded-xl border border-brand-blue/20 bg-brand-blue/5 p-3.5 text-body-xs leading-relaxed text-neutral-700 dark:border-brand-sky/25 dark:bg-neutral-800/90 dark:text-neutral-200">
                {helpOpen && help.content}
            </div>}
        </div>
    );
}
