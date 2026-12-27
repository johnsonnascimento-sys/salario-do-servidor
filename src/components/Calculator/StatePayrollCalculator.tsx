import React from 'react';
import { MilitaryCalculator } from './MilitaryCalculator';
import { StateCivilCalculator } from './StateCivilCalculator';
import type { StatePayrollCalculatorProps } from './StatePayrollShell';

/** Escolhe a folha estadual pela configuração do órgão, nunca pelo endereço. */
export const StatePayrollCalculator: React.FC<StatePayrollCalculatorProps> = (props: StatePayrollCalculatorProps) => {
    if (props.courtConfig.militaryPayroll) return <MilitaryCalculator {...props} />;
    // Salvar e exportar a folha civil dependem do holerite salvo e das linhas de PDF e Excel, que entram no próximo PR.
    return <StateCivilCalculator {...props} actions={{ ...props.actions, canSaveOrExport: false }} />;
};
