import React from 'react';
import type { PayrollTableUse } from '../../types/payrollTables';
import { payrollTablesOutdatedText, payrollTableValidity } from '../../utils/payrollTables';

/** Vigência das tabelas de previdência e de Imposto de Renda usadas, no resultado de todas as calculadoras. */
export const PayrollTablesCard: React.FC<{ tables?: PayrollTableUse[]; competence: string; className: string }> = ({ tables, competence, className }: { tables?: PayrollTableUse[]; competence: string; className: string }) => {
    if (!tables?.length) return null;
    const outdated = payrollTablesOutdatedText(tables, competence);
    return (
        <section aria-labelledby="tabelas-usadas" className={className}>
            <h3 id="tabelas-usadas" className="text-body font-bold text-brand-ink dark:text-white">Tabelas usadas</h3>
            <dl className="mt-2 space-y-1 text-body-sm text-neutral-700 dark:text-neutral-200">
                {tables.map(item => (
                    <div key={item.label} className="flex flex-wrap gap-x-1.5">
                        <dt className="font-semibold">{item.label}:</dt>
                        <dd>{payrollTableValidity(item)}</dd>
                    </div>
                ))}
            </dl>
            {outdated && <p className="mt-2 text-body-sm font-semibold text-neutral-800 dark:text-neutral-100">{outdated}</p>}
        </section>
    );
};
