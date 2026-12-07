import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock } from 'lucide-react';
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
  const isAlert = !loading && (unavailable || Boolean(restoreError)) && !isComingSoon;

  return (
    <div className="calculator-workspace calculator-shell">
      {header}
      <div className="flex min-h-[45dvh] items-center justify-center p-6 text-center">
        <div className="max-w-lg space-y-4">
          {isComingSoon && (
            <div className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-neutral-100 px-3 py-1 text-body-xs font-semibold uppercase tracking-wider text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Em breve
            </div>
          )}
          <p
            role={isAlert ? 'alert' : 'status'}
            className="text-body text-neutral-700 dark:text-neutral-200"
          >
            {message}
          </p>
          {!loading && (unavailable || Boolean(restoreError)) && (
            <div className="pt-2">
              <Link
                to="/beta-access#simulators"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-body-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Voltar ao catálogo de órgãos
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
