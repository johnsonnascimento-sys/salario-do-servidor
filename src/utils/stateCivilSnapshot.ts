import type { CalculatorState, CourtConfig } from '../types';
import { formatCurrency } from './calculations';
import type { SavedMilitarySnapshotView } from './militarySnapshot';

/** Holerite estadual salvo: respostas, linhas e totais do dia em que foi salvo. */
export type SavedStatePayrollView = SavedMilitarySnapshotView;

export interface SavedPayslipNotice {
    /** `salvo`: mostra os valores do dia. `recalculado`: a pessoa mudou um campo, e valem as regras atuais. */
    phase: 'salvo' | 'recalculado';
    savedNet: number;
    title: string;
    adjustments: string[];
}

/** O holerite salvo só vale para a folha que o gerou e enquanto as respostas dela existirem. */
export const isSavedStatePayrollActive = (
    view: SavedStatePayrollView | null,
    state: Pick<CalculatorState, 'military' | 'stateCivil'>,
    config: Pick<CourtConfig, 'militaryPayroll' | 'stateCivilPayroll'> | null,
): view is SavedStatePayrollView => Boolean(view && (
    (state.military && config?.militaryPayroll)
    || (state.stateCivil && view.state.stateCivilMemory && config?.stateCivilPayroll)
));

/** Aviso ao reabrir um holerite da folha civil. A folha militar mantém o comportamento anterior, sem aviso. */
export function savedStateCivilNotice(view: SavedStatePayrollView | null): SavedPayslipNotice | null {
    if (!view?.state.stateCivilMemory) return null;
    return {
        phase: 'salvo',
        savedNet: view.totals.liquido,
        title: 'Contracheque salvo: os valores são os do dia em que ele foi salvo.',
        adjustments: ['Se você mudar qualquer campo, a simulação será recalculada pelas regras atuais.'],
    };
}

/** Depois da primeira mudança, diz que o valor já não é o salvo e qual era. */
export const recalculatedNotice = (notice: SavedPayslipNotice | null): SavedPayslipNotice | null => notice?.phase === 'salvo' ? {
    ...notice,
    phase: 'recalculado',
    title: 'Simulação recalculada pelas regras atuais.',
    adjustments: [`No contracheque salvo, o líquido era ${formatCurrency(notice.savedNet)}. Ele só muda na sua área se você salvar de novo.`],
} : notice;
