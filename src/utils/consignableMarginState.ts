import type { ConsignableLoanEntry, ConsignableMarginComposition } from '../types/consignableMargin';

let loanSeq = 0;

export const createConsignableLoanEntry = (
  descricao = '',
  valor = 0,
): ConsignableLoanEntry => {
  loanSeq += 1;
  return {
    id: `loan-${Date.now().toString(36)}-${loanSeq}`,
    descricao,
    valor: Number.isFinite(valor) && valor >= 0 ? valor : 0,
  };
};

export const normalizeConsignableLoans = (
  raw: unknown,
  legacyAmount?: number,
): ConsignableLoanEntry[] => {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item, index) => ({
        id: typeof item.id === 'string' && item.id.trim() ? item.id : `loan-restored-${index + 1}`,
        descricao: typeof item.descricao === 'string' ? item.descricao : '',
        valor: typeof item.valor === 'number' && Number.isFinite(item.valor) && item.valor >= 0
          ? item.valor
          : 0,
      }));
  }
  if (typeof legacyAmount === 'number' && Number.isFinite(legacyAmount) && legacyAmount > 0) {
    return [
      {
        id: 'loan-legacy-1',
        descricao: 'Empréstimo consignado',
        valor: legacyAmount,
      },
    ];
  }
  return [];
};

export const hydrateConsignableMarginComposition = (
  raw: unknown,
): ConsignableMarginComposition | undefined => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  return raw as ConsignableMarginComposition;
};

export const sumConsignableLoans = (loans?: ConsignableLoanEntry[]): number => {
  if (!Array.isArray(loans) || loans.length === 0) return 0;
  const cents = loans.reduce((acc, entry) => {
    const val = Number(entry?.valor);
    if (!Number.isFinite(val) || val <= 0) return acc;
    return acc + Math.round((val + Number.EPSILON) * 100);
  }, 0);
  return cents / 100;
};
