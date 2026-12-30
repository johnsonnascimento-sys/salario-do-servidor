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
  restoreSnapshot?: CalculatorRestoreSnapshot;
  resumeAdvanced?: { key: string; changes: Partial<CalculatorState> };
}
