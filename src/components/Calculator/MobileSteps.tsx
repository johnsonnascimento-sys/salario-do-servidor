import React, { useCallback, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, List } from 'lucide-react';

/** Abre e fecha a lista de etapas do celular, devolvendo o foco ao botão que a abriu. */
export function useMobileSteps() {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement | null>(null);

    const close = useCallback((restoreFocus = true) => {
        setOpen(false);
        if (restoreFocus) trigger.current?.focus({ preventScroll: true });
    }, []);

    return {
        open,
        close,
        triggerProps: {
            'aria-haspopup': 'dialog' as const,
            'aria-expanded': open,
            'aria-controls': open ? 'calculator-mobile-navigation' : undefined,
            onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
                trigger.current = event.currentTarget;
                setOpen(true);
            },
        },
    };
}

type TriggerProps = ReturnType<typeof useMobileSteps>['triggerProps'];

/** No alto da etapa, ao lado do título. */
export const MobileStepsButton: React.FC<{ triggerProps: TriggerProps }> = ({ triggerProps }) => (
    <button
        type="button" aria-label="Abrir etapas da simulação" {...triggerProps}
        className="calculator-mobile-grid h-11 w-11 shrink-0 place-items-center rounded-full border border-brand-blue/20 bg-brand-blue/10 text-brand-blue transition-colors hover:bg-brand-blue/15 dark:border-brand-sky/30 dark:bg-brand-sky/15 dark:text-brand-sky"
    >
        <ChevronDown size={20} aria-hidden="true" />
    </button>
);

interface StepActionsProps {
    step: number;
    lastStep: number;
    onChange: (step: number) => void;
    triggerProps: TriggerProps;
}

/** Fim da etapa: Voltar e Avançar e, no celular, Etapas logo abaixo. */
export const StepActions: React.FC<StepActionsProps> = ({ step, lastStep, onChange, triggerProps }) => (
    <div data-calculator-step-actions className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
        {step > 0 ? (
            <button type="button" onClick={() => onChange(step - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-body-sm font-semibold text-neutral-700 transition-colors hover:border-brand-blue/40 hover:bg-neutral-50 hover:text-brand-ink dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-brand-sky/50 dark:hover:bg-neutral-800 dark:hover:text-white">
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Voltar</span>
            </button>
        ) : <span />}
        {step < lastStep && (
            <button type="button" onClick={() => onChange(step + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-ink px-5 py-2.5 text-body-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-blue-dark">
                <span>{step === lastStep - 1 ? 'Ver resultado' : 'Avançar'}</span>
                <ArrowRight size={16} aria-hidden="true" />
            </button>
        )}
        <button
            type="button" {...triggerProps}
            className="calculator-mobile-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-body-sm font-semibold text-neutral-700 transition-colors hover:border-brand-blue/40 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-brand-sky/50 dark:hover:bg-neutral-800"
        >
            <List size={18} aria-hidden="true" />
            <span>Etapas</span>
        </button>
    </div>
);
