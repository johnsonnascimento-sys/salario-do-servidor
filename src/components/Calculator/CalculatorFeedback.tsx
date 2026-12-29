import React, { useEffect, useRef } from 'react';
import type { CalculatorState, CourtConfig } from '../../types';
import { CAREER_PARAM, suggestedCareerGratification } from '../../services/config/catalogCareerSelection';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import { getSpecificGratificationOptionLabel, isActiveSpecificGratification } from '../../utils/gratificationSelection';
import { CALCULATOR_STEP } from './calculatorSections';
import type { CalculatorSearchDestination } from './calculatorSearchIndex';
import type { ExportFormat } from '../../hooks/calculator/useCalculatorExport';

interface CalculatorFeedbackProps {
    failedExport: ExportFormat | null;
    onRetryExport?: () => void;
    saveFeedback: string;
    switchFeedback?: { title: string; adjustments: string[] } | null;
    onDismiss: () => void;
}

/** Aviso de salvamento, exportação ou troca de órgão, acima dos campos da etapa. */
export const CalculatorFeedback: React.FC<CalculatorFeedbackProps> = ({ failedExport, onRetryExport, saveFeedback, switchFeedback, onDismiss }) => {
    const feedbackRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!failedExport) return;
        feedbackRef.current?.focus({ preventScroll: true });
        feedbackRef.current?.scrollIntoView({ block: 'nearest' });
    }, [failedExport]);

    if (!saveFeedback && !failedExport && !switchFeedback) return null;
    const format = failedExport === 'pdf' ? 'PDF' : 'Excel';
    const exportError = failedExport && `Não foi possível gerar o arquivo em ${format}. Seus dados foram mantidos.`;
    return (
        <div ref={feedbackRef} role="status" aria-live="polite" tabIndex={failedExport ? -1 : undefined} className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-xl border border-brand-blue/25 bg-brand-blue/5 p-4 text-body text-brand-ink dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-neutral-100">
            <div className="space-y-1">
                <p>{exportError || saveFeedback || switchFeedback?.title}</p>
                {!exportError && !saveFeedback && switchFeedback?.adjustments.length ? (
                    <ul className="list-disc pl-5 text-body-xs text-neutral-700 dark:text-neutral-300">
                        {switchFeedback.adjustments.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                ) : null}
            </div>
            {exportError && onRetryExport && (
                <button type="button" className="min-h-11 px-2 font-semibold text-brand-blue dark:text-brand-sky" onClick={onRetryExport}>
                    Tentar baixar {format} de novo
                </button>
            )}
            {!exportError && (
                <button type="button" aria-label="Fechar mensagem" className="min-h-11 shrink-0 px-2 font-semibold text-brand-blue dark:text-brand-sky" onClick={onDismiss}>
                    Fechar
                </button>
            )}
        </div>
    );
};

export function CareerGratificationSuggestion({ state, search, config, onSelect }: {
    state: Pick<CalculatorState, 'cargo' | 'commissionProfile' | 'gratEspecificaTipo'>;
    search: string;
    config: CourtConfig;
    onSelect: (destination: CalculatorSearchDestination) => void;
}) {
    if (state.commissionProfile || isActiveSpecificGratification(state.gratEspecificaTipo)) return null;
    const career = new URLSearchParams(search).get(CAREER_PARAM);
    const gratification = suggestedCareerGratification(career, state.cargo, config);
    if (!gratification || !resolveOrgCapabilities(config).specificGratification.options.includes(gratification)) return null;
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 rounded-xl border border-brand-blue/25 bg-brand-blue/5 px-4 py-2 text-body-sm dark:border-brand-sky/30 dark:bg-brand-sky/10">
            <p>Recebe {getSpecificGratificationOptionLabel(gratification)}? Confira se ela aparece no seu contracheque.</p>
            <button type="button" className="min-h-11 font-semibold text-brand-blue underline dark:text-brand-sky"
                onClick={() => onSelect({ kind: 'element', step: CALCULATOR_STEP.specialCompensation, elementId: 'gratificacao-especifica' })}>
                Conferir gratificação
            </button>
        </div>
    );
}
