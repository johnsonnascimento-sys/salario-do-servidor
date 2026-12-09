import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { IrEaMemory as Memory } from '../../types/irEa';
import { buildIrEaAuditRows } from '../../utils/irEaExport';

export const IrEaMemory: React.FC<{ memory?: Memory }> = ({ memory }) => {
  const rows = buildIrEaAuditRows(memory);
  if (rows.length === 0) return null;

  return (
    <details
      id="memoria-ir-ea"
      className="group scroll-mt-20 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50/70 dark:border-neutral-700 dark:bg-neutral-800/50"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-transparent px-4 py-3 text-body-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100/70 dark:bg-transparent dark:text-neutral-100 dark:hover:bg-neutral-800 select-none">
        <span>Memória do IR-EA: apuração progressiva e deduções de RRA</span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="shrink-0 text-neutral-500 transition-transform duration-200 group-open:rotate-180 dark:text-neutral-400"
        />
      </summary>
      <div className="space-y-3 border-t border-neutral-200 px-4 py-3.5 dark:border-neutral-700">
        <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
          Detalhamento da base tributável de RRA, escalonamento por competências e aplicação oficial da redução do
          imposto.
        </p>
        <dl className="divide-y divide-neutral-200/60 text-body-xs dark:divide-neutral-700/50">
          {rows.map(([label, value], index) => (
            <div key={index} className="flex flex-wrap items-baseline justify-between gap-2 py-1.5">
              <dt className="text-neutral-600 dark:text-neutral-400">{label}</dt>
              <dd className="break-words text-right font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </details>
  );
};
