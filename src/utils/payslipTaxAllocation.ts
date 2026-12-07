import type { Rubrica } from '../types';
import type { PayslipResultRow } from '../types/user';

type RowLike = PayslipResultRow;

const roundCurrency = (value: number) => Math.round(value * 100) / 100;

export const toRow = (label: string, value: number): { label: string; value: number; type: 'D' } | null => {
  const rounded = roundCurrency(Math.max(0, Number(value || 0)));
  return rounded > 0 ? { label, value: rounded, type: 'D' } : null;
};

export const rubricaLabel = (rubrica: Rubrica, fallbackIndex: number) => {
  const descricao = (rubrica.descricao || '').trim();
  return (descricao || `RUBRICA MANUAL ${fallbackIndex + 1}`).toUpperCase();
};

export const normalizeLabel = (label: string) =>
  label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '');

export const findCreditRow = (rows: RowLike[], predicate: (row: RowLike) => boolean) =>
  rows.find((row) => row.type === 'C' && Number(row.value || 0) > 0 && predicate(row));

export const roundDetail = (value: number) => roundCurrency(Math.max(0, Number(value || 0)));

export const allocateDetailRows = (
  total: number,
  items: Array<{ label: string; base: number }>
): Array<{ label: string; value: number; type: 'D' }> => {
  const mergedItems = items.reduce<Array<{ label: string; base: number; key: string }>>((acc, item) => {
    const base = roundDetail(item.base);
    if (base <= 0) {
      return acc;
    }

    const key = normalizeLabel(item.label);
    const existing = acc.find((entry) => entry.key === key);
    if (existing) {
      existing.base = roundDetail(existing.base + base);
      return acc;
    }

    acc.push({ label: item.label, base, key });
    return acc;
  }, []);

  const positiveItems = mergedItems;

  if (positiveItems.length === 0 || total <= 0) {
    return [];
  }

  const totalBase = positiveItems.reduce((sum, item) => sum + item.base, 0);
  if (totalBase <= 0) {
    return [];
  }

  let allocated = 0;

  return positiveItems
    .map((item, index) => {
      const isLast = index === positiveItems.length - 1;
      const value = isLast
        ? roundDetail(Math.max(0, total - allocated))
        : roundDetail(total * (item.base / totalBase));
      allocated += value;
      return toRow(item.label, value);
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));
};
