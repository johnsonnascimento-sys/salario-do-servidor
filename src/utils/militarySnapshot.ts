import type { CalculatorState } from '../types';
import type { MilitaryInputs } from '../types/militaryPayroll';
import type { PayslipResultRow } from '../types/user';
import {
    cloneMilitaryEventsForNewSimulation,
    normalizeMilitaryEvents,
} from '../services/agency/engine/modules/militaryEvents';
import { activeMilitaryEventKinds } from '../services/agency/engine/modules/militaryExtraInputs';
import { hydrateCalculatorState } from './calculatorState';

export interface SavedMilitarySnapshotView {
    state: CalculatorState;
    resultRows: PayslipResultRow[];
    totals: {
        liquido: number;
        totalBruto: number;
        totalDescontos: number;
    };
}

const sumRows = (rows: PayslipResultRow[], type: 'C' | 'D') =>
    Math.round(rows.filter(row => row.type === type).reduce((acc, row) => acc + row.value, 0) * 100) / 100;

export interface MilitarySnapshotConflict {
    code: 'AVIATION_HAZARD_CONFLICT';
    message: string;
}

/**
 * Inspeciona um snapshot salvo em busca de conflitos normativos (ex.: Compensação Orgânica
 * cumulada com Insalubridade — LC nº 745/1993, art. 9º) SEM apagar silenciosamente dados em conflito.
 */
export function inspectSavedMilitarySnapshotConflicts(state: Partial<CalculatorState>): MilitarySnapshotConflict[] {
    const conflicts: MilitarySnapshotConflict[] = [];
    const military = state.military;
    if (!military) return conflicts;
    const aviationActive = Boolean(military.organicCompensation?.active) && military.organicCompensation?.phase !== 'cessacao';
    const hazardActive = military.hazardDegree ? military.hazardDegree !== 'none' : Boolean(military.hazardPay);
    if (aviationActive && hazardActive) {
        conflicts.push({
            code: 'AVIATION_HAZARD_CONFLICT',
            message: 'Conflito na reabertura: Compensação Orgânica (Aviação/CAvPM) e Adicional de Insalubridade não podem ser cumulados (LC nº 745/1993, art. 9º). Nenhum dado foi apagado automaticamente.',
        });
    }
    return conflicts;
}

/**
 * Reabre um snapshot militar salvo preservando estado, linhas de resultado e
 * totais originais SEM disparar recálculo automático pelo motor novo.
 */
export function extractSavedMilitarySnapshotView(
    snapshot: unknown,
    savedRows: PayslipResultRow[] = [],
    savedTotals?: { liquido?: number; totalBruto?: number; totalDescontos?: number },
): SavedMilitarySnapshotView {
    const state = hydrateCalculatorState(snapshot, savedRows);
    const resultRows = savedRows.map(row => ({ ...row }));
    const totalBruto = savedTotals?.totalBruto ?? state.totalBruto ?? sumRows(resultRows, 'C');
    const totalDescontos = savedTotals?.totalDescontos ?? state.totalDescontos ?? sumRows(resultRows, 'D');
    const liquido = savedTotals?.liquido ?? state.liquido ?? Math.round((totalBruto - totalDescontos) * 100) / 100;

    return {
        state: {
            ...state,
            totalBruto,
            totalDescontos,
            liquido,
        },
        resultRows,
        totals: { liquido, totalBruto, totalDescontos },
    };
}

/**
 * Converte uma cópia de snapshot militar para nova simulação preservando os
 * eventos originais uma única vez (sem duplicar créditos mensais ou acessórios).
 */
export function cloneMilitarySnapshotForNewSimulation(
    state: CalculatorState,
    competence: string,
): CalculatorState {
    if (!state.military) return state;
    const military: MilitaryInputs = structuredClone(state.military);
    const normalized = normalizeMilitaryEvents(activeMilitaryEventKinds(military), competence, military.events);
    military.events = cloneMilitaryEventsForNewSimulation(normalized);
    return {
        ...structuredClone(state),
        military,
    };
}
