import React from 'react';
import { describePensionRegime, pensionRegimeText, type PensionRegimeSource } from '../utils/pensionRegimeStatus';

/** Regime usado em um líquido, para listas e telas de leitura. Nas folhas estaduais não mostra nada. */
export const PensionRegimeText: React.FC<{ source: PensionRegimeSource; className?: string }> = ({ source, className = '' }) => {
    const status = describePensionRegime(source);
    return status ? <p data-regime-previdenciario className={className}>{pensionRegimeText(status)}</p> : null;
};
