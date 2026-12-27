import React from 'react';
import type { StateCivilEventMemory } from '../../types/stateCivilEvents';
import type { StateCivilPayrollMemory } from '../../types/stateCivilPayroll';
import { formatCurrency } from '../../utils/calculations';
import { stateCivilDiscountText } from '../../utils/stateCivilPayslip';
import { StateCivilAmountList, StateCivilPendencyNotes } from './StateCivilCard';

/** Linhas do evento: crédito, descontos próprios e líquido, com os avisos dele. */
export const StateCivilEventResult: React.FC<{ event: StateCivilEventMemory; memory?: StateCivilPayrollMemory; detail?: string }> = ({ event, memory, detail }: { event: StateCivilEventMemory; memory?: StateCivilPayrollMemory; detail?: string }) => (
    <div aria-live="polite" className="space-y-2">
        <StateCivilAmountList label={event.creditLabel} lines={[
            { label: event.creditLabel, detail, value: formatCurrency(event.gross) },
            ...event.discounts.filter(item => item.amount > 0).map(item => ({ label: item.label, detail: stateCivilDiscountText(item), value: `− ${formatCurrency(item.amount)}` })),
            { label: `Líquido: ${event.creditLabel}`, value: formatCurrency(event.net), emphasized: true },
        ]} />
        <StateCivilPendencyNotes memory={memory} subjects={[...new Set([event.label, event.creditLabel, ...event.composition.map(row => `${event.label}: ${row.label}`), ...event.discounts.map(item => item.label)])]} />
    </div>
);
