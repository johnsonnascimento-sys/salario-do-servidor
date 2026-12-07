import type { CalculatorState } from '../types';
import type { PayslipResultRow } from '../types/user';
import { toCurrencyCents } from './calculations';
import { groupPayslipRowsForDisplay } from './payslipRows';

const sumRowsInCents = (rows: PayslipResultRow[]) => {
    let credits = 0;
    let debits = 0;
    for (const row of rows) {
        const cents = toCurrencyCents(row.value);
        if (row.type === 'C') credits += cents;
        else debits += cents;
    }
    return { credits, debits };
};

export const getPayrollTotals = (
    state: Partial<Pick<CalculatorState, 'diariasValorTotal'>>,
    resultRows: PayslipResultRow[],
    dailiesResultRows = resultRows.filter(row => row.paymentGroup === 'dailies'),
) => {
    const dailyRows = new Set(dailiesResultRows);
    const payrollRows = resultRows.filter(row => !dailyRows.has(row));
    const dailiesRows = resultRows.filter(row => dailyRows.has(row));
    const payroll = sumRowsInCents(payrollRows);
    const dailies = sumRowsInCents(dailiesRows);
    const hasDailies = dailiesRows.length > 0;
    // Diárias são um pagamento separado. Conserva o líquido calculado pelo motor, inclusive o piso zero.
    const dailiesNet = hasDailies ? toCurrencyCents(state.diariasValorTotal ?? 0) : 0;

    return {
        payrollRows,
        dailiesRows,
        payrollCredits: payroll.credits / 100,
        payrollDebits: payroll.debits / 100,
        payrollNet: (payroll.credits - payroll.debits) / 100,
        dailiesCredits: dailies.credits / 100,
        dailiesDebits: dailies.debits / 100,
        dailiesNet: dailiesNet / 100,
        hasDailies,
        totalNet: (payroll.credits - payroll.debits + dailiesNet) / 100,
        totalGross: (payroll.credits + dailiesNet) / 100,
    };
};

export const getPayrollPresentation = (
    state: CalculatorState,
    resultRows: PayslipResultRow[],
    dailiesResultRows = resultRows.filter(row => row.paymentGroup === 'dailies'),
) => {
    const totals = getPayrollTotals(state, resultRows, dailiesResultRows);
    return {
        ...totals,
        payrollRows: groupPayslipRowsForDisplay(totals.payrollRows, state),
        dailiesRows: groupPayslipRowsForDisplay(totals.dailiesRows, state),
    };
};
