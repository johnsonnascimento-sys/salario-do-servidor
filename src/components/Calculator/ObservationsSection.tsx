
import React from 'react';
import { FileText } from 'lucide-react';
import { CalculatorState } from '../../types';

interface ObservationsSectionProps {
    state: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    styles: any;
}

export const ObservationsSection: React.FC<ObservationsSectionProps> = ({ state, update, styles }) => {
    return (
        <section id="observacoes" tabIndex={-1} className={`${styles.formSection} scroll-mt-24 space-y-4`}>
            <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-blue/10 text-brand-blue ring-1 ring-inset ring-brand-blue/20 dark:bg-brand-sky/15 dark:text-brand-sky dark:ring-brand-sky/25">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                    <h3 id="calculator-notes-label" className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">
                        Observações / Notas
                    </h3>
                    <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                        Anotações livres exibidas na impressão e exportação do contracheque.
                    </p>
                </div>
            </div>
            <textarea
                aria-labelledby="calculator-notes-label"
                className="w-full min-h-28 rounded-xl border border-neutral-300/90 dark:border-neutral-700 bg-neutral-50/70 text-body-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 hover:border-neutral-400 dark:hover:border-neutral-600 focus:bg-white dark:bg-neutral-900 dark:focus:bg-neutral-900 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/30 dark:focus:border-brand-sky dark:focus:ring-brand-sky/30 resize-y p-4 outline-none transition-all"
                placeholder="Digite aqui anotações sobre este cálculo para sair na impressão..."
                value={state.observacoes}
                onChange={e => update('observacoes', e.target.value)}
            />
        </section>
    );
};
