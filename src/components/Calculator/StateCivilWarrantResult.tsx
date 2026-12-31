import React from 'react';
import type { StateCivilPayrollMemory, StateCivilWarrantMemory } from '../../types/stateCivilPayroll';
import { formatCurrency } from '../../utils/calculations';
import { StateCivilAmountList, StateCivilPendencyNotes, stateCivilTextClass } from './StateCivilCard';
import { styles } from './styles';

/** Quadro separado do salário: linhas e total das diligências. */
export const StateCivilWarrantResult: React.FC<{ warrants: StateCivilWarrantMemory; memory?: StateCivilPayrollMemory }> = ({ warrants, memory }: { warrants: StateCivilWarrantMemory; memory?: StateCivilPayrollMemory }) => (
    <div className={`${styles.formSection} space-y-2`} aria-live="polite">
        <h3 className="text-body font-bold text-brand-ink dark:text-white">{warrants.label}</h3>
        <p className={stateCivilTextClass}>Fora do líquido do contracheque.</p>
        <StateCivilAmountList label={warrants.label} lines={[
            ...warrants.lines.map(line => ({ label: line.label, detail: line.detail, value: formatCurrency(line.amount) })),
            { label: 'Total do ressarcimento', value: formatCurrency(warrants.total), emphasized: true },
        ]} />
        <StateCivilPendencyNotes memory={memory} subjects={[warrants.label]} />
    </div>
);
