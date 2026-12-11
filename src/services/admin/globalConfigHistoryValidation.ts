import type { JsonObject } from '../../types/admin';
import { isConfigDate } from './configVersionValidation';

export const isPayrollHistoryKey = (key: string) =>
  key === 'ir_deduction' || key === 'pss_tables' || key === 'rgps_tables';

function validateTablePeriod(entry: unknown, requiresStart: boolean): string | undefined {
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
    throw new Error('Cada tabela histórica deve ser um objeto.');
  }
  const { valid_from: start, valid_to: end } = entry as JsonObject;
  if ((requiresStart || start != null) && !isConfigDate(start)) {
    throw new Error('Informe um início de vigência válido para a tabela histórica.');
  }
  if (end != null && (!isConfigDate(end) || (isConfigDate(start) && end < start))) {
    throw new Error('Informe um fim de vigência válido para a tabela histórica.');
  }
  return isConfigDate(start) ? start : undefined;
}

export function preservePayrollTableKeys(key: string, previous: JsonObject, next: JsonObject): void {
  if (key === 'rgps_tables') {
    if (!Array.isArray(previous.versions) || !Array.isArray(next.versions)) {
      throw new Error('Informe a lista de versões da tabela do RGPS.');
    }
    const nextDates = new Set(next.versions.map(entry => validateTablePeriod(entry, true)));
    if (nextDates.size !== next.versions.length) {
      throw new Error('As versões do RGPS precisam ter datas iniciais distintas.');
    }
    if (previous.versions.some(entry => !nextDates.has(entry?.valid_from))) {
      throw new Error('Preserve as datas iniciais das versões históricas do RGPS.');
    }
    return;
  }

  if (Object.keys(previous).some(tableKey => !Object.hasOwn(next, tableKey))) {
    throw new Error('Preserve as chaves das tabelas históricas.');
  }
  Object.values(next).forEach(entry => validateTablePeriod(entry, false));
}
