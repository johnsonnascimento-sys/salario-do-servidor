import React from 'react';
import type { PresetGrossLine } from './dynamicPayrollForm.helpers';
import { formatCurrency } from '../../utils/calculations';

interface ThirteenthOverviewProps {
    lines: PresetGrossLine[];
    calculationReady: boolean;
    advanceDebit: number;
}

/** Apresenta os valores já apurados para cada parcela e o adiantamento abatido. */
export const ThirteenthOverview: React.FC<ThirteenthOverviewProps> = ({ lines, calculationReady, advanceDebit }) => {
    if (!calculationReady || lines.length === 0) {
        return <p role="status" className="text-body-xs text-neutral-500 dark:text-neutral-400">Os valores aparecem quando a simulação terminar e as pendências forem resolvidas.</p>;
    }
    return <div className="divide-y divide-neutral-200 dark:divide-neutral-700" aria-label="Totais do 13º por parcela">
        {advanceDebit > 0 && <div className="flex flex-wrap justify-between gap-2 py-3 text-body">
            <span>Já recebido e abatido nesta folha</span>
            <strong className="font-mono">{formatCurrency(advanceDebit)}</strong>
        </div>}
        {[1, 2].map(parcel => {
            const gross = lines.find(item => item.label === `Total 13º salário Bruto ${parcel}ª Parcela`)?.value;
            const net = lines.find(item => item.label === `Total 13º salário Líquido ${parcel}ª Parcela`)?.value;
            const advance = parcel === 1 ? advanceDebit : 0;
            if (gross === undefined || net === undefined || (gross === advance && net === advance)) return null;
            return <div key={parcel} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                <span className="text-body font-semibold">{parcel}ª parcela a receber neste mês</span>
                <dl className="flex flex-wrap gap-x-6 gap-y-2 text-body-xs">
                    <div className="flex gap-2"><dt>Bruto</dt><dd className="font-mono font-semibold">{formatCurrency(gross - advance)}</dd></div>
                    <div className="flex gap-2"><dt>Líquido</dt><dd className="font-mono font-semibold">{formatCurrency(net - advance)}</dd></div>
                </dl>
                {net === advance && <p className="basis-full text-body-xs text-neutral-500 dark:text-neutral-400">
                    Os descontos consumiram o valor desta parcela.
                </p>}
            </div>;
        })}
    </div>;
};
