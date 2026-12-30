import type { PayslipResultRow } from './user';
import type { CalculatorState } from './calculatorState';

export type CalculatorRestoreSource = 'blank' | 'savedPayslip' | 'navigationRestore' | 'draft';

export interface CalculatorRestoreSnapshot {
  calculatorState?: unknown;
  resultRows?: PayslipResultRow[];
  savedTotals?: { liquido: number; totalBruto: number; totalDescontos: number };
}

export interface CalculatorNavigationState {
  startBlank?: boolean;
  /** Indica chegada pela simulação rápida (habilita gravar o rascunho após restaurar). */
  fromQuick?: boolean;
  restoreSnapshot?: CalculatorRestoreSnapshot;
  resumeAdvanced?: { key: string; slug?: string; changes: Partial<CalculatorState> };
}
