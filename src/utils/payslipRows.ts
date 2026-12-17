import { CalculatorState } from '../types';
import type { PayslipResultRow } from '../types/user';
import { buildPssDetails, buildIrrfDetails, buildPssEaDetails, buildThirteenthPssDetails } from './payslipTaxDetails';
import { buildHealthPlanDetails } from './healthAndHousingExport';
export { getBasicPayTaxDetails } from './payslipTaxDetails';

export interface PayslipDisplayRow {
  label: string;
  value: number;
  type: 'C' | 'D';
  details?: Array<{ label: string; value: number; type: 'C' | 'D' }>;
}

type RowLike = PayslipResultRow;

const THIRTEENTH_LEGACY_CREDITS = new Set([
  'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA ATIVO EC',
  'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA FC/CJ ATIVO EC',
  'GRATIFICACAO NATALINA-2a PARCELA ATIVO EC',
  'GRATIFICACAO NATALINA-2a PARCELA FC/CJ ATIVO EC',
]);

// Old snapshots have no origin tag. Avoid absorbing an ambiguously named manual entry.
const thirteenthGroup = (row: RowLike, manualLabels: Set<string>) => {
  if (row.displayGroup === 'thirteenth-credit' && row.type === 'C') return row.displayGroup;
  if (row.displayGroup === 'thirteenth-advance' && row.type === 'D') return row.displayGroup;
  if (manualLabels.has(row.label.trim().toUpperCase())) return undefined;
  if (row.type === 'C' && (THIRTEENTH_LEGACY_CREDITS.has(row.label) ||
    row.label.startsWith('GRATIFICAÇÃO NATALINA — 1ª PARCELA — ') ||
    row.label.startsWith('GRATIFICAÇÃO NATALINA — 2ª PARCELA — '))) return 'thirteenth-credit';
  if (row.type === 'D' && (row.label === 'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA (ABATIMENTO)' ||
    row.label.startsWith('ABATIMENTO DO ADIANTAMENTO DO 13º — '))) return 'thirteenth-advance';
  return undefined;
};

const IR_GROUPS = [
  {
    detailPrefix: 'IMPOSTO DE RENDA-EC (',
    totalLabel: 'IMPOSTO DE RENDA-EC (EXERCÍCIO CORRENTE)',
    isEa: false,
  },
  {
    detailPrefix: 'IMPOSTO DE RENDA-EA (',
    totalLabel: 'IMPOSTO DE RENDA-EA (EXERCÍCIO ANTERIOR)',
    isEa: true,
  },
] as const;

const PSS_TOTAL_LABEL = 'CONTRIBUIÇÃO RPPS (PSS)';
const PSS_EA_TOTAL_LABEL = 'CONTRIBUIÇÃO RPPS-EA';
const PSS_13_TOTAL_LABEL = 'CONTRIBUIÇÃO RPPS-GN(13º) ATIVO EC';

const roundCurrency = (value: number) => Math.round(value * 100) / 100;

export const groupPayslipRowsForDisplay = <T extends RowLike>(
  rows: T[],
  calculatorState?: Pick<
    CalculatorState,
    | 'periodo'
    | 'vencimento'
    | 'gaj'
    | 'remunerationModel'
    | 'aqTituloValor'
    | 'aqTreinoValor'
    | 'gratEspecificaValor'
    | 'incidirPSSGrat'
    | 'pssSobreFC'
    | 'vpni_lei'
    | 'vpni_decisao'
    | 'ats'
    | 'abonoPermanencia'
    | 'heTotal'
    | 'substTotal'
    | 'hePssIsEA'
    | 'substPssIsEA'
    | 'irMensal'
    | 'irEA'
    | 'irEaEntryTax'
    | 'irEaCurrentYearKeys'
    | 'overtimeCalculatedEntries'
    | 'nightShiftCalculatedEntries'
    | 'substitutionCalculatedEntries'
    | 'pssMensal'
    | 'pssEA'
    | 'pss13'
    | 'adiant13Venc'
    | 'adiant13FC'
    | 'segunda13Venc'
    | 'segunda13FC'
    | 'rubricasExtras'
    | 'healthPlanMemory'
  >
): PayslipDisplayRow[] => {
  const groupedRowsByIndex = new Map<number, PayslipDisplayRow>();
  const consumedIndexes = new Set<number>();

  const manualLabels = new Set((calculatorState?.rubricasExtras || []).map(row => (row.descricao || '').trim().toUpperCase()));
  for (const group of ['thirteenth-credit', 'thirteenth-advance'] as const) {
    const entries = rows.map((row, index) => ({ row, index }))
      .filter(({ row }) => thirteenthGroup(row, manualLabels) === group);
    if (entries.length === 0) continue;
    entries.forEach(({ index }) => consumedIndexes.add(index));
    groupedRowsByIndex.set(entries[0].index, {
      label: group === 'thirteenth-credit' ? 'GRATIFICAÇÃO NATALINA (13º SALÁRIO)' : 'ABATIMENTO DO ADIANTAMENTO DO 13º',
      value: roundCurrency(entries.reduce((sum, { row }) => sum + Number(row.value || 0), 0)),
      type: group === 'thirteenth-credit' ? 'C' : 'D',
      details: entries.map(({ row }) => ({ label: row.label, value: row.value, type: row.type })),
    });
  }

  IR_GROUPS.forEach((group) => {
    const detailRows = rows
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => row.type === 'D' && row.label.startsWith(group.detailPrefix));

    if (detailRows.length === 0) return;

    detailRows.forEach(({ index }) => consumedIndexes.add(index));

    groupedRowsByIndex.set(detailRows[0].index, {
      label: group.totalLabel,
      value: detailRows.reduce((sum, { row }) => sum + Number(row.value || 0), 0),
      type: 'D',
      details: buildIrrfDetails(rows, calculatorState, group.isEa),
    });
  });

  const pssParent = rows.find((row) => row.type === 'D' && row.label === PSS_TOTAL_LABEL);
  if (pssParent) {
    const pssDetails = buildPssDetails(rows, calculatorState);
    if (pssDetails.length > 0) {
      const index = rows.findIndex((row) => row.type === 'D' && row.label === PSS_TOTAL_LABEL);
      groupedRowsByIndex.set(index, {
        label: PSS_TOTAL_LABEL,
        value: Number(pssParent.value || 0),
        type: 'D',
        details: pssDetails,
      });
    }
  }

  const pssEaParent = rows.find((row) => row.type === 'D' && row.label === PSS_EA_TOTAL_LABEL);
  if (pssEaParent) {
    const pssEaDetails = buildPssEaDetails(rows, calculatorState);
    if (pssEaDetails.length > 0) {
      const index = rows.findIndex((row) => row.type === 'D' && row.label === PSS_EA_TOTAL_LABEL);
      groupedRowsByIndex.set(index, {
        label: PSS_EA_TOTAL_LABEL,
        value: Number(pssEaParent.value || 0),
        type: 'D',
        details: pssEaDetails,
      });
    }
  }

  const pss13Parent = rows.find((row) => row.type === 'D' && row.label === PSS_13_TOTAL_LABEL);
  if (pss13Parent) {
    const pss13Details = buildThirteenthPssDetails(calculatorState);
    if (pss13Details.length > 0) {
      const index = rows.findIndex((row) => row.type === 'D' && row.label === PSS_13_TOTAL_LABEL);
      groupedRowsByIndex.set(index, {
        label: PSS_13_TOTAL_LABEL,
        value: Number(pss13Parent.value || 0),
        type: 'D',
        details: pss13Details,
      });
    }
  }

  const healthPlanDetails = buildHealthPlanDetails(calculatorState?.healthPlanMemory);
  if (healthPlanDetails.length > 0) {
    let healthPlanIndex = rows.findIndex(
      (row) => row.type === 'D' && row.displayGroup === 'health-plan',
    );
    if (healthPlanIndex === -1 && calculatorState?.healthPlanMemory?.status === 'ready') {
      const expectedLabel = (calculatorState.healthPlanMemory.planName || 'PLANO DE SAÚDE').toUpperCase();
      healthPlanIndex = rows.findIndex(
        (row) => row.type === 'D' && !manualLabels.has(row.label.trim().toUpperCase()) && row.label === expectedLabel,
      );
    }
    if (healthPlanIndex !== -1) {
      const healthPlanRow = rows[healthPlanIndex];
      groupedRowsByIndex.set(healthPlanIndex, {
        label: healthPlanRow.label,
        value: Number(healthPlanRow.value || 0),
        type: 'D',
        details: healthPlanDetails,
      });
    }
  }

  return rows.reduce<PayslipDisplayRow[]>((acc, row, index) => {
    const groupedRow = groupedRowsByIndex.get(index);
    if (groupedRow) {
      acc.push(groupedRow);
      return acc;
    }

    if (!consumedIndexes.has(index)) {
      acc.push({
        label: row.label,
        value: Number(row.value || 0),
        type: row.type,
      });
    }

    return acc;
  }, []).sort((a, b) => a.type === b.type ? 0 : a.type === 'C' ? -1 : 1);
};
