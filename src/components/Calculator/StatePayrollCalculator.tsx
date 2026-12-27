import React from 'react';
import { MilitaryCalculator } from './MilitaryCalculator';
import { StateCivilCalculator } from './StateCivilCalculator';
import type { StatePayrollCalculatorProps } from './StatePayrollShell';

/** Escolhe a folha estadual pela configuração do órgão, nunca pelo endereço. */
export const StatePayrollCalculator: React.FC<StatePayrollCalculatorProps> = (props: StatePayrollCalculatorProps) => {
    return props.courtConfig.militaryPayroll ? <MilitaryCalculator {...props} /> : <StateCivilCalculator {...props} />;
};
