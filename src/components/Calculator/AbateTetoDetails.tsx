import React from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';
import type { AbateTetoMemory } from '../../types/constitutionalCeiling';
import { abateTetoAuditRows } from '../../utils/abateTetoPresentation';

export function AbateTetoDetails({ memory }: { memory?: AbateTetoMemory }) {
  if (!memory) return null;

  if (memory.status !== 'ready') {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-2xl border border-warning-300 bg-warning-50 px-5 py-4 text-body-xs text-warning-900 dark:border-warning-700/60 dark:bg-warning-900/20 dark:text-warning-200"
      >
        <AlertCircle
          size={18}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-warning-600 dark:text-warning-300"
        />
        <p>
          <strong className="font-bold">Abate-teto não apurado.</strong> {memory.reason}
        </p>
      </div>
    );
  }

  return (
    <details className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-card dark:border-neutral-800 dark:bg-neutral-900">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-transparent px-5 py-4 text-body font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-500 dark:bg-transparent dark:text-white dark:hover:bg-neutral-800/60 select-none">
        <span>Memória do abate-teto</span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className="shrink-0 text-neutral-500 transition-transform duration-200 group-open:rotate-180 dark:text-neutral-400"
        />
      </summary>
      <dl className="divide-y divide-neutral-100 border-t border-neutral-200 px-5 py-2 text-body-xs dark:divide-neutral-800 dark:border-neutral-800">
        {abateTetoAuditRows(memory).map(([label, value], index) => (
          <div key={label + index} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
            <dt className="text-neutral-600 dark:text-neutral-400">{label}</dt>
            <dd className="break-words text-right font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
              {value.startsWith('https://') ? (
                <a
                  className="font-sans font-semibold text-secondary-600 underline hover:text-secondary-700 dark:text-secondary-400 dark:hover:text-secondary-300"
                  href={value}
                  target="_blank"
                  rel="noreferrer"
                >
                  Consultar fonte
                </a>
              ) : (
                value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
