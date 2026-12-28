import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Archive, ArrowLeft, Clock, Loader2 } from 'lucide-react';
import type { CalculatorUnavailableStatus } from '../../hooks/calculator/useCalculatorConfig';

interface CalculatorStatusViewProps {
    header: React.ReactNode;
    loading: boolean;
    unavailable: boolean;
    unavailableStatus?: CalculatorUnavailableStatus;
    restoreError?: string;
    message: string;
}

export const CalculatorStatusView: React.FC<CalculatorStatusViewProps> = ({
    header,
    loading,
    unavailable,
    unavailableStatus,
    restoreError,
    message,
}) => {
    const isComingSoon = !loading && unavailable && unavailableStatus === 'coming_soon';
    const isArchived = !loading && unavailable && unavailableStatus === 'archived';
    const isAlert = !loading && (unavailable || Boolean(restoreError)) && !isComingSoon && !isArchived;

    return (
        <div className="calculator-workspace calculator-shell flex flex-col">
            {header}
            <div className="flex flex-1 min-h-[45dvh] items-center justify-center p-6 text-center">
                <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-8 shadow-card dark:border-neutral-800 dark:bg-neutral-900 space-y-4">
                    {loading && (
                        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-blue/10 text-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky">
                            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                        </div>
                    )}
                    {isComingSoon && (
                        <div className="inline-flex items-center gap-2 rounded-full border border-brand-blue/25 bg-brand-blue/10 px-3.5 py-1 text-overline text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/15 dark:text-brand-sky">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            Em breve
                        </div>
                    )}
                    {isArchived && (
                        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                            <Archive className="h-6 w-6" aria-hidden="true" />
                        </div>
                    )}
                    {isAlert && (
                        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-error-50 text-error-600 dark:bg-error-900/30 dark:text-error-400">
                            <AlertCircle className="h-6 w-6" aria-hidden="true" />
                        </div>
                    )}
                    <p
                        role={isAlert ? 'alert' : 'status'}
                        className="text-body-lg font-medium text-neutral-700 dark:text-neutral-200"
                    >
                        {message}
                    </p>
                    {!loading && (unavailable || Boolean(restoreError)) && (
                        <div className="pt-2">
                            <Link
                                to={isArchived ? '/' : '/#simulators'}
                                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-ink px-5 py-2.5 text-body-sm font-semibold text-white transition-colors hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-blue-dark"
                            >
                                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                {isArchived ? 'Ir para o início' : 'Voltar à lista de órgãos'}
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
