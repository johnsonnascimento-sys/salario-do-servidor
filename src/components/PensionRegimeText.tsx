import React from 'react';
import { describePensionRegime, pensionRegimeShortText, pensionRegimeText, type PensionRegimeSource } from '../utils/pensionRegimeStatus';

interface PensionRegimeTextProps {
    source: PensionRegimeSource;
    /** Uma linha, para listas: "Sem teto do INSS (confirmado)". */
    short?: boolean;
    className?: string;
}

/** Regime usado em um líquido, para listas e telas de leitura. Nas folhas estaduais não mostra nada. */
export const PensionRegimeText: React.FC<PensionRegimeTextProps> = ({ source, short = false, className = '' }) => {
    const status = describePensionRegime(source);
    if (!status) return null;
    return (
        <p data-regime-previdenciario className={className}>
            {short ? <><span className="sr-only">Regime: </span>{pensionRegimeShortText(status)}</> : pensionRegimeText(status)}
        </p>
    );
};
