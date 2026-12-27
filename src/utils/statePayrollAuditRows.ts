import type { CalculatorState } from '../types';
import { militaryAuditRows } from './militaryPayslip';
import { stateCivilAuditRows } from './stateCivilPayslip';

export interface StatePayrollAudit {
    /** Título da página no PDF. */
    title: string;
    /** Nome da planilha no Excel. */
    sheetName: string;
    rows: string[][];
    /** Largura fixa do rótulo no PDF: endereços longos de norma espremem a coluna. */
    pdfColumns?: Record<number, { cellWidth: number }>;
}

/** Memória da folha estadual para PDF e Excel, reconhecida pelo próprio estado: holerites salvos exportam sem a configuração. */
export function statePayrollAudit(state: Partial<CalculatorState>): StatePayrollAudit | null {
    const civil = stateCivilAuditRows(state.stateCivilMemory);
    if (civil.length) return { title: 'Memória da folha estadual', sheetName: 'Memória da folha', rows: civil, pdfColumns: { 0: { cellWidth: 45 } } };
    const military = militaryAuditRows(state);
    return military.length ? { title: 'Memória da folha militar', sheetName: 'Memória militar', rows: military } : null;
}
