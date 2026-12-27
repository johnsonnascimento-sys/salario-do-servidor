import React from 'react';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../../services/agency/engine/decimalPrecision';
import type { StateCivilParcel, StateCivilPayrollMemory } from '../../types/stateCivilPayroll';
import { formatCurrency } from '../../utils/calculations';
import { stateCivilParcelCalculation } from '../../utils/stateCivilPayslip';
import { StateCivilAmountList, StateCivilPendencyNotes, stateCivilTextClass } from './StateCivilCard';

/** Avisos do próprio caso do efetivo em comissão. */
const CASE_NOTICES = ['opcao_cargo_efetivo', 'comissao_sem_diferenca'];

interface Props { parcels: StateCivilParcel[]; memory?: StateCivilPayrollMemory; emptyText: string }

/** Parcelas da tabela com o total e os avisos. */
export const StateCivilTableParcels: React.FC<Props> = ({ parcels, memory, emptyText }: Props) => {
    if (parcels.length === 0) return <p className={stateCivilTextClass}>{emptyText}</p>;
    const total = centsToCurrency(sumClosedCents(parcels.map(parcel => roundHalfUpToCents(parcel.amount))));
    return (
        <>
            <div aria-live="polite">
                <StateCivilAmountList label="Parcelas da tabela" lines={[
                    ...parcels.map(parcel => ({ label: parcel.label, detail: stateCivilParcelCalculation(parcel), value: formatCurrency(parcel.amount) })),
                    { label: 'Total da tabela', value: formatCurrency(total), emphasized: true },
                ]} />
            </div>
            {memory?.pendencies.filter(item => CASE_NOTICES.includes(item.id)).map(item => (
                <p key={item.id} role="status" className="text-body-sm font-semibold text-warning-800 dark:text-warning-200">{item.message}</p>
            ))}
            <StateCivilPendencyNotes memory={memory} subjects={parcels.map(parcel => parcel.label)} />
        </>
    );
};
