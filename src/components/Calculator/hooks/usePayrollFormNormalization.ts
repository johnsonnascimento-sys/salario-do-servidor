import { useEffect, useRef } from 'react';
import { CalculatorState } from '../../../types';
<<<<<<< Updated upstream
import { hasConfirmedMonthlyIncomeTaxTable, type MonthlyIncomeTaxTables } from '../../../services/config/monthlyIncomeTaxTable';
=======
import type { IrTableMetadata } from '../../../types/irEa';
import { isIrTableValidForCompetence } from '../../../services/agency/engine/payrollIncomeTax';
>>>>>>> Stashed changes
import { pickBestKeyByReference, toReferenceMonthIndex } from '../referenceDateUtils';

interface UsePayrollFormNormalizationParams {
    state: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    cargoOptions: string[];
    padroes: string[];
    functionKeys: string[];
    noFunctionCode: string;
    pssOptions: string[];
    irOptions: string[];
<<<<<<< Updated upstream
    irConfig?: MonthlyIncomeTaxTables;
=======
    irMetadata?: Record<string, IrTableMetadata>;
>>>>>>> Stashed changes
    salaryTable: Record<string, Record<string, number>>;
    preserveRestoredGlobals?: boolean;
}

interface UsePayrollFormNormalizationResult {
    handleCargoChange: (nextCargo: CalculatorState['cargo']) => void;
}

export const usePayrollFormNormalization = ({
    state,
    update,
    cargoOptions,
    padroes,
    functionKeys,
    noFunctionCode,
    pssOptions,
    irOptions,
<<<<<<< Updated upstream
    irConfig,
=======
    irMetadata,
>>>>>>> Stashed changes
    salaryTable,
    preserveRestoredGlobals = false
}: UsePayrollFormNormalizationParams): UsePayrollFormNormalizationResult => {
    const restoredReference = useRef(`${state.anoRef}:${state.mesRef}`);
    const preserveSavedTables = preserveRestoredGlobals &&
        restoredReference.current === `${state.anoRef}:${state.mesRef}`;
    const handleCargoChange = (nextCargo: CalculatorState['cargo']) => {
        const nextPadroes = Object.keys(salaryTable[nextCargo] || {});
        const fallbackPadrao = nextPadroes[0] || state.padrao;

        update('cargo', nextCargo);
        update('padrao', fallbackPadrao);
    };

    useEffect(() => {
        if (cargoOptions.length === 0) return;
        if (!state.cargo || !cargoOptions.includes(state.cargo)) {
            update('cargo', cargoOptions[0]);
        }
    }, [cargoOptions, state.cargo, update]);

    useEffect(() => {
        if (padroes.length === 0) return;
        if (!state.padrao || !padroes.includes(state.padrao)) {
            update('padrao', padroes[0]);
        }
    }, [padroes, state.padrao, update]);

    useEffect(() => {
        if ((state.vpni_lei || 0) > 0 || (state.vpni_decisao || 0) > 0 || (state.ats || 0) > 0) {
            update('vpni_lei', 0);
            update('vpni_decisao', 0);
            update('ats', 0);
        }
    }, [state.vpni_lei, state.vpni_decisao, state.ats, update]);

    useEffect(() => {
        if (!noFunctionCode) return;
        const validFunctions = new Set([noFunctionCode, ...functionKeys]);
        if (!state.funcao) {
            update('funcao', noFunctionCode);
            return;
        }

        if (functionKeys.length === 0) {
            return;
        }

        if (!validFunctions.has(state.funcao)) {
            const normalizedCurrent = String(state.funcao).trim().toLowerCase();
            const matchedFunction = functionKeys.find(
                key => key.trim().toLowerCase() === normalizedCurrent
            );

            if (matchedFunction) {
                update('funcao', matchedFunction);
                return;
            }

            const sanitizedCurrent = normalizedCurrent.replace(/[^a-z0-9]/g, '');
            const matchedByToken = functionKeys.find(
                key => key.trim().toLowerCase().replace(/[^a-z0-9]/g, '') === sanitizedCurrent
            );

            if (matchedByToken) {
                update('funcao', matchedByToken);
                return;
            }

            const tokenMatch = normalizedCurrent.match(/(fc|cj)\s*[-_ ]?\s*(\d+)/i);
            if (tokenMatch) {
                const token = `${tokenMatch[1]}${tokenMatch[2]}`.toLowerCase();
                const matchedByEmbeddedToken = functionKeys.find((key) => {
                    const normalizedKey = key.trim().toLowerCase();
                    const keyToken = normalizedKey.replace(/[^a-z0-9]/g, '');
                    return normalizedKey.includes(token) || keyToken.includes(token);
                });

                if (matchedByEmbeddedToken) {
                    update('funcao', matchedByEmbeddedToken);
                    return;
                }
            }

            update('funcao', noFunctionCode);
        }
    }, [noFunctionCode, functionKeys, state.funcao, update]);

    useEffect(() => {
        if (preserveSavedTables && pssOptions.includes(state.tabelaPSS)) return;
        if (pssOptions.length === 0) return;
        const referenceMonth = toReferenceMonthIndex(state.mesRef) || 12;
        const nextTabelaPSS = pickBestKeyByReference(pssOptions, state.anoRef, referenceMonth);
        if (nextTabelaPSS && state.tabelaPSS !== nextTabelaPSS) {
            update('tabelaPSS', nextTabelaPSS);
        }
    }, [pssOptions, state.tabelaPSS, state.anoRef, state.mesRef, update, preserveSavedTables]);

    useEffect(() => {
        if (irOptions.length === 0) return;
<<<<<<< Updated upstream
        const selectedMonth = toReferenceMonthIndex(state.mesRef);
        const savedTableExists = preserveSavedTables && irOptions.includes(state.tabelaIR);
        if (irConfig && selectedMonth) {
            const competence = `${state.anoRef}-${String(selectedMonth).padStart(2, '0')}`;
            if (savedTableExists && hasConfirmedMonthlyIncomeTaxTable(irConfig, state.tabelaIR, competence)) return;
            const confirmed = irOptions.filter(key => hasConfirmedMonthlyIncomeTaxTable(irConfig, key, competence));
            if (confirmed.length === 1) {
                if (state.tabelaIR !== confirmed[0]) update('tabelaIR', confirmed[0]);
                return;
            }
        }
        if (savedTableExists) return;
        const referenceMonth = selectedMonth || 12;
=======
        const referenceMonth = toReferenceMonthIndex(state.mesRef) || 12;
        const competenceDate = `${state.anoRef}-${String(referenceMonth).padStart(2, '0')}-01`;
        const savedMeta = irMetadata?.[state.tabelaIR];
        const savedTableExpired = Boolean(savedMeta && !isIrTableValidForCompetence(savedMeta, competenceDate));
        if (preserveSavedTables && irOptions.includes(state.tabelaIR) && !savedTableExpired) return;
>>>>>>> Stashed changes
        const nextTabelaIR = pickBestKeyByReference(irOptions, state.anoRef, referenceMonth);
        if (savedTableExpired && nextTabelaIR) {
            const nextMeta = irMetadata?.[nextTabelaIR];
            if (nextMeta && !isIrTableValidForCompetence(nextMeta, competenceDate)) return;
        }
        if (nextTabelaIR && state.tabelaIR !== nextTabelaIR) {
            update('tabelaIR', nextTabelaIR);
        }
<<<<<<< Updated upstream
    }, [irOptions, irConfig, state.tabelaIR, state.anoRef, state.mesRef, update, preserveSavedTables]);
=======
    }, [irOptions, irMetadata, state.tabelaIR, state.anoRef, state.mesRef, update, preserveSavedTables]);
>>>>>>> Stashed changes

    return { handleCargoChange };
};
