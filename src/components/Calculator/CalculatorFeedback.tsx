import React from 'react';

interface CalculatorFeedbackProps {
    exportError: string | null;
    saveFeedback: string;
    switchFeedback?: { title: string; adjustments: string[] } | null;
    onDismiss: () => void;
}

/** Aviso de salvamento, exportação ou troca de órgão, acima dos campos da etapa. */
export const CalculatorFeedback: React.FC<CalculatorFeedbackProps> = ({ exportError, saveFeedback, switchFeedback, onDismiss }) => {
    if (!saveFeedback && !exportError && !switchFeedback) return null;
    return (
        <div role="status" aria-live="polite" className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-brand-blue/25 bg-brand-blue/5 p-4 text-body text-brand-ink dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-neutral-100">
            <div className="space-y-1">
                <p>{exportError || saveFeedback || switchFeedback?.title}</p>
                {!exportError && !saveFeedback && switchFeedback?.adjustments.length ? (
                    <ul className="list-disc pl-5 text-body-xs text-neutral-700 dark:text-neutral-300">
                        {switchFeedback.adjustments.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                ) : null}
            </div>
            {!exportError && (
                <button type="button" aria-label="Fechar mensagem" className="min-h-11 shrink-0 px-2 font-semibold text-brand-blue dark:text-brand-sky" onClick={onDismiss}>
                    Fechar
                </button>
            )}
        </div>
    );
};
