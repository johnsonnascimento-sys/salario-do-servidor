import type { CalculatorState, CourtConfig } from '../types';
import { resolveOrgCapabilities } from '../services/config/orgCapabilities';
import { stateCivilHeaderFields } from './stateCivilPayslip';
import { payrollTableRows } from './payrollTables';
import { toReferenceMonthIndex } from './referenceDateUtils';
import { describePensionRegime, FUNPRESP_EXCLUDED_TEXT, pensionRegimeFormalText } from './pensionRegimeStatus';

const DEFAULT_CARGO_LABELS: Record<string, string> = {
  analista: 'Analista Judiciário',
  tecnico: 'Técnico Judiciário',
  auxiliar: 'Auxiliar Judiciário',
};

const resolveCargoLabel = (cargo: string | undefined, courtConfig: CourtConfig | null): string => {
  const raw = (cargo || '').trim();
  if (!raw) return '';
  return courtConfig?.careerCatalog?.cargoLabels?.[raw] || DEFAULT_CARGO_LABELS[raw] || raw.toUpperCase();
};

/** Frase impressa junto do líquido no PDF e no Excel. Vazia nas folhas estaduais. */
export const netRegimeText = (state: CalculatorState): string => {
  const status = describePensionRegime(state);
  if (!status) return '';
  return `Regime previdenciário: ${pensionRegimeFormalText(status)}.${status.funprespExcluded ? ` ${FUNPRESP_EXCLUDED_TEXT}.` : ''}`;
};

/** Build ordered functional header [label, value] pairs for exported payslips. */
export const buildPayslipHeaderFields = (
  state: CalculatorState,
  courtConfig: CourtConfig | null,
  options?: { orgName?: string },
): Array<[string, string]> => {
  const fields: Array<[string, string]> = [];

  const orgName = (options?.orgName || courtConfig?.orgName || courtConfig?.orgShortName || '').trim();
  if (orgName) {
    fields.push(['Órgão', orgName]);
  }

  const servidor = (state.nome || '').trim();
  if (servidor) {
    fields.push(['Servidor', servidor]);
  }

  const dependents = String(Math.max(0, Math.trunc(Number(state.dependentes) || 0)));
  const tables = payrollTableRows(state.tablesUsed, `${state.anoRef}-${String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0')}`);
  // Holerites salvos são exportados sem a configuração: a folha estadual é reconhecida pelo próprio estado.
  if (state.stateCivilMemory) {
    return [...fields, ...stateCivilHeaderFields(state.stateCivilMemory, state.stateCivil?.limitedToRgpsCeiling), ['Dependentes (IR)', dependents], ...tables];
  }
  if (state.military) {
    const rankLabel = state.militaryMemory?.padraoDisplay?.label ?? state.padrao;
    const inactive = state.militaryMemory?.inactive;
    if (inactive) fields.push(['Situação', inactive.label]);
    if (rankLabel && !inactive?.informed) fields.push(['Posto / Graduação', rankLabel]);
    if (state.militaryMemory) fields.push(['Previdência', state.militaryMemory.pension.label]);
    fields.push(['Dependentes (IR)', dependents]);
    return [...fields, ...tables];
  }

  const careerCap = resolveOrgCapabilities(courtConfig).career;
  const isMpu = careerCap.normativeProfile === 'mpu';

  if (state.commissionProfile) {
    const vinculo =
      state.commissionProfile.kind === 'exclusive_cj'
        ? 'Cargo em comissão sem vínculo efetivo'
        : isMpu ? 'Cargo efetivo ou emprego público fora do MPU' : 'Cargo efetivo ou emprego público fora do PJU';
    fields.push(['Vínculo', vinculo]);
  } else {
    const cargoLabel = resolveCargoLabel(state.cargo, courtConfig);
    const padrao = (state.padrao || '').trim();
    const cargoPadrao = cargoLabel && padrao ? `${cargoLabel} — ${padrao}` : cargoLabel || padrao;
    if (cargoPadrao) {
      fields.push(['Cargo / Padrão', cargoPadrao]);
    }
  }

  const noFunctionCode = courtConfig?.careerCatalog?.noFunctionCode ?? '0';
  const noFunctionLabel = courtConfig?.careerCatalog?.noFunctionLabel || 'Sem função';
  const funcaoRaw = (state.funcao || '').trim();
  const funcaoLabel = !funcaoRaw || funcaoRaw === noFunctionCode ? noFunctionLabel : funcaoRaw.toUpperCase();
  fields.push([isMpu ? 'Função / CC' : 'Função / CJ', funcaoLabel]);

  const regime = describePensionRegime(state);
  if (regime) fields.push(['Regime previdenciário', pensionRegimeFormalText(regime)]);
  if (regime?.funprespExcluded) fields.push(['Funpresp', 'Não incluída']);
  fields.push(['Dependentes (IR)', dependents]);

  return [...fields, ...tables];
};

/** Pair header fields into two-column rows for the compact PDF metadata box. */
export const pairHeaderFieldsForPdf = (fields: Array<[string, string]>): Array<[string, string]> => {
  const paired: Array<[string, string]> = [];
  for (let i = 0; i < fields.length; i += 2) {
    const left = `${fields[i][0]}: ${fields[i][1]}`;
    const right = fields[i + 1] ? `${fields[i + 1][0]}: ${fields[i + 1][1]}` : '';
    paired.push([left, right]);
  }
  return paired;
};
