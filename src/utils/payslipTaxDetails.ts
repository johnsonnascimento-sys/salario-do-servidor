import { taxableAmount } from './baseIncomeTax';
import { CalculatorState } from '../types';
import type { PayslipResultRow } from '../types/user';
import { getRemunerationLabels } from './remunerationPresentation';
import { allocateDetailRows, findCreditRow, normalizeLabel, roundDetail, rubricaLabel, toRow } from './payslipTaxAllocation';

const BASIC_PAY_LABELS = {
  role: 'FUNÇÃO COMISSIONADA / CARGO EM COMISSÃO',
};

export const buildPssDetails = (
  rows: PayslipResultRow[],
  state?: Pick<
    CalculatorState,
    | 'periodo'
    | 'vencimento'
    | 'gaj'
    | 'remunerationModel'
    | 'aqTituloValor'
    | 'gratEspecificaValor'
    | 'vpni_lei'
    | 'vpni_decisao'
    | 'ats'
    | 'incidirPSSGrat'
    | 'pssSobreFC'
    | 'rubricasExtras'
    | 'pssMensal'
  >
): Array<{ label: string; value: number; type: 'D' }> => {
  if (!state || Number(state.pssMensal || 0) <= 0) return [];

  const functionRow = findCreditRow(rows, (row) =>
    normalizeLabel(row.label).includes('FUNCAOCOMISSIONADA') ||
    normalizeLabel(row.label).includes('CARGOEMCOMISSAO')
  );
  const aqTitleRow = findCreditRow(rows, (row) =>
    normalizeLabel(row.label).includes('AQTITULOS') ||
    normalizeLabel(row.label).includes('ADICIONALQUALIFICACAO') ||
    normalizeLabel(row.label).includes('ADICIONALDEQUALIFICACAO1XVRJANEIROAJUNHO')
  );

  const aqTitleUsesLaw15292 = aqTitleRow
    ? aqTitleRow.label.includes('15.292')
    : state.periodo >= 1;
  const labels = getRemunerationLabels(state.remunerationModel);
  const items = [
    { label: labels.payslipBase, base: state.vencimento || 0 },
    ...(labels.hasGratification && state.remunerationModel?.secondaryIncidesOnPss !== false
      ? [{ label: labels.payslipGratification, base: state.gaj || 0 }] : []),
    { label: BASIC_PAY_LABELS.role, base: state.pssSobreFC === false ? 0 : (functionRow?.value || 0) },
    {
      label: aqTitleUsesLaw15292 ? 'AQ TÍTULOS (LEI 15.292)' : 'AQ TÍTULOS',
      base: aqTitleRow?.value || 0,
    },
    { label: 'GRATIFICAÇÃO ESPECÍFICA', base: state.incidirPSSGrat ? (state.gratEspecificaValor || 0) : 0 },
    { label: 'VPNI - LEI 9.527/97', base: state.vpni_lei || 0 },
    { label: 'VPNI - DECISÃO JUDICIAL', base: state.vpni_decisao || 0 },
    { label: 'ADICIONAL TEMPO DE SERVIÇO', base: state.ats || 0 },
    ...(state.rubricasExtras || [])
      .filter((rubrica) => rubrica.incidePSS && !rubrica.pssCompetenciaSeparada && !rubrica.isEA && Number(rubrica.valor) > 0 && rubrica.tipo !== 'D')
      .map((rubrica, index) => ({
        label: rubricaLabel(rubrica, index),
        base: rubrica.valor,
      })),
  ];

  return allocateDetailRows(state.pssMensal || 0, items);
};

export const buildIrrfDetails = (
  rows: PayslipResultRow[],
  state?: Pick<
    CalculatorState,
    | 'periodo'
    | 'vencimento'
    | 'gaj'
    | 'remunerationModel'
    | 'aqTituloValor'
    | 'aqTreinoValor'
    | 'gratEspecificaValor'
    | 'vpni_lei'
    | 'vpni_decisao'
    | 'ats'
    | 'abonoPermanencia'
    | 'heTotal'
    | 'substTotal'
    | 'rubricasExtras'
    | 'irMensal'
    | 'irEA'
    | 'irEaEntryTax'
    | 'irEaCurrentYearKeys'
    | 'overtimeCalculatedEntries'
    | 'nightShiftCalculatedEntries'
    | 'substitutionCalculatedEntries'
  >,
  isEa = false
): Array<{ label: string; value: number; type: 'D' }> => {
  if (!state) return [];
  if (isEa) {
    const items = [
      ...(state.overtimeCalculatedEntries ?? []).filter(entry => entry.isEA && !entry.excluirIR).map((entry, index) => toRow(`HORA EXTRA (IR EA) #${index + 1}`, state.irEaEntryTax?.[`he:${entry.id}`] ?? 0)),
      ...(state.nightShiftCalculatedEntries ?? []).filter(entry => entry.isEA && !entry.excluirIR).map((entry, index) => toRow(`ADICIONAL NOTURNO (IR EA) #${index + 1}`, state.irEaEntryTax?.[`noturno:${entry.id}`] ?? 0)),
      ...(state.substitutionCalculatedEntries ?? []).filter(entry => entry.isEA && !entry.excluirIR).map((entry, index) => toRow(`SUBSTITUIÇÃO (IR EA) #${index + 1}`, state.irEaEntryTax?.[`subst:${entry.id}`] ?? 0)),
      ...(state.rubricasExtras ?? []).filter(entry => entry.tipo === 'C' && entry.isEA && !state.irEaCurrentYearKeys?.includes(`rubrica:${entry.id}`)).map((entry, index) => toRow(rubricaLabel(entry, index), state.irEaEntryTax?.[`rubrica:${entry.id}`] ?? 0)),
    ];
    return items.filter((row): row is NonNullable<typeof row> => Boolean(row));
  }

  const functionRow = findCreditRow(rows, (row) =>
    normalizeLabel(row.label).includes('FUNCAOCOMISSIONADA') ||
    normalizeLabel(row.label).includes('CARGOEMCOMISSAO')
  );
  const aqTitleRow = findCreditRow(rows, (row) =>
    normalizeLabel(row.label).includes('AQTITULOS') ||
    normalizeLabel(row.label).includes('ADICIONALQUALIFICACAO') ||
    normalizeLabel(row.label).includes('ADICIONALDEQUALIFICACAO1XVRJANEIROAJUNHO')
  );
  const aqTreinoRow = findCreditRow(rows, (row) =>
    normalizeLabel(row.label).includes('AQTREINAMENTO') ||
    normalizeLabel(row.label).includes('ADICIONALQUALIFICACAO') ||
    normalizeLabel(row.label).includes('ADICIONALDEQUALIFICACAO1XVRJANEIROAJUNHO')
  );
  // Mesmo lançamento da linha de hora extra abaixo: o primeiro que não é RRA.
  const heMonthlyEntry = (state.overtimeCalculatedEntries ?? []).find(entry => entry.heTotal > 0 && (entry.excluirIR || !entry.isEA));
  const heMonthlyRow = findCreditRow(
    rows,
    (row) => normalizeLabel(row.label).includes('SERVICOEXTRAORDINARIO') && !normalizeLabel(row.label).includes('IREA')
  );
  const substMonthlyRow = findCreditRow(
    rows,
    (row) => normalizeLabel(row.label).includes('SUBSTITUICAODEFUNCAO') && !normalizeLabel(row.label).includes('IREA')
  );
  const aqTitleUsesLaw15292 = aqTitleRow ? aqTitleRow.label.includes('15.292') : state.periodo >= 1;
  const aqTreinoUsesLaw15292 = aqTreinoRow ? aqTreinoRow.label.includes('15.292') : state.periodo >= 1;
  const labels = getRemunerationLabels(state.remunerationModel);
  const items = [
        { label: labels.payslipBase, base: state.vencimento || 0 },
        ...(labels.hasGratification ? [{ label: labels.payslipGratification, base: state.gaj || 0 }] : []),
        { label: BASIC_PAY_LABELS.role, base: functionRow?.value || 0 },
        {
          label: aqTitleUsesLaw15292 ? 'AQ TÍTULOS (LEI 15.292)' : 'AQ TÍTULOS',
          base: aqTitleRow?.value || 0,
        },
        { label: aqTreinoUsesLaw15292 ? 'AQ TREINAMENTO (LEI 15.292)' : 'AQ TREINAMENTO', base: aqTreinoRow?.value || 0 },
        { label: 'GRATIFICAÇÃO ESPECÍFICA', base: state.gratEspecificaValor || 0 },
        { label: 'VPNI - LEI 9.527/97', base: state.vpni_lei || 0 },
        { label: 'VPNI - DECISÃO JUDICIAL', base: state.vpni_decisao || 0 },
        { label: 'ADICIONAL TEMPO DE SERVIÇO', base: state.ats || 0 },
        { label: 'ABONO DE PERMANÊNCIA', base: state.abonoPermanencia || 0 },
        { label: 'HORA EXTRA (IR MENSAL)', base: taxableAmount(heMonthlyRow?.value || 0, heMonthlyEntry?.valorSemIR) },
        { label: 'SUBSTITUIÇÃO (IR MENSAL)', base: substMonthlyRow?.value || 0 },
        ...(state.rubricasExtras || [])
          .filter((rubrica) => (rubrica.incideIR && !rubrica.isEA || state.irEaCurrentYearKeys?.includes(`rubrica:${rubrica.id}`)) && Number(rubrica.valor) > 0 && rubrica.tipo !== 'D')
          .map((rubrica, index) => ({
            label: rubricaLabel(rubrica, index),
            base: rubrica.valor,
          })),
      ];

  return allocateDetailRows(state.irMensal || 0, items);
};

export const getBasicPayTaxDetails = (
  rows: PayslipResultRow[],
  state: CalculatorState,
  configuredModel = state.remunerationModel,
  functionShortLabel = 'FC/CJ',
) => {
  const labels = getRemunerationLabels(configuredModel);
  const irDetails = buildIrrfDetails(rows, state);
  const pssDetails = buildPssDetails(rows, state);
  return [
    { label: labels.summaryBase, payslipLabel: labels.payslipBase },
    ...(labels.hasGratification ? [{ label: labels.gratification, payslipLabel: labels.payslipGratification }] : []),
    { label: functionShortLabel, payslipLabel: BASIC_PAY_LABELS.role },
  ].map(({ label, payslipLabel }) => ({
    label,
    ir: irDetails.find(row => row.label === payslipLabel)?.value ?? 0,
    pss: pssDetails.find(row => row.label === payslipLabel)?.value ?? 0,
  }));
};

export const buildPssEaDetails = (
  rows: PayslipResultRow[],
  state?: Pick<CalculatorState, 'pssEA' | 'heTotal' | 'substTotal' | 'hePssIsEA' | 'substPssIsEA' | 'rubricasExtras'>
): Array<{ label: string; value: number; type: 'D' }> => {
  if (!state || Number(state.pssEA || 0) <= 0) return [];

  const heEaRow = findCreditRow(rows, (row) =>
    normalizeLabel(row.label).includes('SERVICOEXTRAORDINARIO') && normalizeLabel(row.label).includes('IREA')
  );
  const substEaRow = findCreditRow(rows, (row) =>
    normalizeLabel(row.label).includes('SUBSTITUICAODEFUNCAO') && normalizeLabel(row.label).includes('IREA')
  );

  const items = [
    { label: 'HORA EXTRA (BASE PSS-EA)', base: state.hePssIsEA ? (heEaRow?.value || 0) : 0 },
    { label: 'SUBSTITUIÇÃO (BASE PSS-EA)', base: state.substPssIsEA ? (substEaRow?.value || 0) : 0 },
    ...(state.rubricasExtras || [])
      .filter((rubrica) => rubrica.pssCompetenciaSeparada && Number(rubrica.valor) > 0 && rubrica.tipo !== 'D')
      .map((rubrica, index) => ({
        label: rubricaLabel(rubrica, index),
        base: rubrica.valor,
      })),
  ];

  return allocateDetailRows(state.pssEA || 0, items);
};

export const buildThirteenthPssDetails = (
  state?: Pick<CalculatorState, 'pss13' | 'remunerationModel'>
): Array<{ label: string; value: number; type: 'D' }> => {
  const pss13 = roundDetail(state?.pss13 || 0);
  if (pss13 <= 0) return [];

  // PSS do 13º incide exclusivamente sobre a base contributiva do cargo (vencimento)
  // e é cobrado na 2ª parcela (Regras 4.3.1 e 4.3.2). Não incide sobre FC/CJ nem na 1ª parcela.
  return [
    {
      label: 'PSS DA GRATIFICAÇÃO NATALINA - 2ª PARCELA - ' +
        (state?.remunerationModel?.type === 'subsidy' ? state.remunerationModel.baseLabel : 'VENCIMENTO/ATIVO EC'),
      value: pss13,
      type: 'D',
    },
  ];
};
