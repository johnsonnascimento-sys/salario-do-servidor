import type { ConsignableLoanEntry, ConsignableLoanKind, ConsignableMarginComposition, FacultativeDiscountMode } from '../types/consignableMargin';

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

const isLoanKind = (value: unknown): value is ConsignableLoanKind =>
  value === 'loan' || value === 'credit_card' || value === 'benefit_card';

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
        ...(isLoanKind(item.tipo) ? { tipo: item.tipo } : {}),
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
  // Antes a Funpresp inteira tinha uma só escolha. Ela passa a valer para a parcela
  // facultativa, e “não considerar” também retira a contribuição normal.
  const { facultativoFunpresp, ...composition } = raw as ConsignableMarginComposition & {
    facultativoFunpresp?: FacultativeDiscountMode;
  };
  if (!facultativoFunpresp) return composition;
  return {
    facultativoFunprespVoluntaria: facultativoFunpresp,
    ...(facultativoFunpresp === 'none' ? { obrigatorioFunpresp: false } : {}),
    ...composition,
  };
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

export const CONSIGNABLE_KIND_LABELS: Record<ConsignableLoanKind, string> = {
  loan: 'Empréstimo',
  credit_card: 'Cartão de crédito consignado',
  benefit_card: 'Cartão consignado de benefício',
};

const ROW_LABELS: Record<ConsignableLoanKind, string> = {
  loan: 'EMPRÉSTIMO CONSIGNADO',
  credit_card: 'CARTÃO DE CRÉDITO CONSIGNADO',
  benefit_card: 'CARTÃO CONSIGNADO DE BENEFÍCIO',
};

export const consignableLoanRowLabel = (loan: ConsignableLoanEntry, index: number): string => {
  const prefix = ROW_LABELS[loan.tipo ?? 'loan'];
  const description = loan.descricao.trim().toUpperCase();
  return description ? `${prefix} — ${description}` : `${prefix} #${index + 1}`;
};
