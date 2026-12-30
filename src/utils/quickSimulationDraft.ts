import { QUICK_SIMULATION_TAB_DRAFT_STORAGE_KEY } from '../constants/storage';
import type { CalculatorState } from '../types';
import type { QuickSelection } from '../services/compare/quickComparison';
import { readRegimeConfirmation, type PensionRegimeGroup } from './pensionRegimeStatus';
import { clearQuickSimulationDraft, nextTabDraftSeq } from './privateSessionStorage';

/**
 * Rascunho da simulação rápida, só na aba aberta (`sessionStorage`).
 * Não guarda dados pessoais, observações, documentos citados nem resultados do cálculo.
 */
export interface QuickSimulationDraft {
  version: 1;
  /** Marca da conta que preencheu; `null` para visitante. */
  account: string | null;
  /** Ordem relativa entre os rascunhos da aba, sem depender do relógio. */
  seq: number;
  slug: string;
  reference: { year: string; month: string };
  wanted: Partial<QuickSelection>;
  dependents: string;
  regimePrev: PensionRegimeGroup;
  regimePrevConfirmacao?: CalculatorState['regimePrevConfirmacao'];
  /** Órgão cujo rascunho avançado acompanha esta simulação rápida. */
  linkedAdvancedSlug?: string;
}

const DRAFT_VERSION = 1;

/** Devolve `false` quando o navegador não deixa guardar. */
export const saveQuickSimulationDraft = (
  draft: Omit<QuickSimulationDraft, 'version' | 'seq'> & { seq?: number },
): boolean => {
  try {
    const seq = draft.seq ?? nextTabDraftSeq();
    const payload: QuickSimulationDraft = { version: DRAFT_VERSION, ...draft, seq };
    window.sessionStorage.setItem(QUICK_SIMULATION_TAB_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    clearQuickSimulationDraft();
    return false;
  }
};

export const readQuickSimulationDraft = (): QuickSimulationDraft | null => {
  try {
    const raw = JSON.parse(
      window.sessionStorage.getItem(QUICK_SIMULATION_TAB_DRAFT_STORAGE_KEY) ?? 'null',
    ) as Partial<QuickSimulationDraft> | null;
    if (!raw || typeof raw !== 'object') return null;
    const validAccount = raw.account === null || typeof raw.account === 'string';
    const validSeq = typeof raw.seq === 'number' && Number.isInteger(raw.seq) && raw.seq >= 0;
    const validReference =
      Boolean(raw.reference) &&
      typeof raw.reference?.year === 'string' &&
      typeof raw.reference?.month === 'string';
    const validWanted = raw.wanted !== null && typeof raw.wanted === 'object' && !Array.isArray(raw.wanted);
    const validRegime = raw.regimePrev === 'antigo' || raw.regimePrev === 'rpc';
    const validLinked = raw.linkedAdvancedSlug === undefined || typeof raw.linkedAdvancedSlug === 'string';
    const valid =
      raw.version === DRAFT_VERSION &&
      validAccount &&
      validSeq &&
      typeof raw.slug === 'string' &&
      validReference &&
      validWanted &&
      typeof raw.dependents === 'string' &&
      validRegime &&
      validLinked;
    if (!valid) return null;
    return {
      version: DRAFT_VERSION,
      account: raw.account ?? null,
      seq: raw.seq!,
      slug: raw.slug!,
      reference: { year: raw.reference!.year, month: raw.reference!.month },
      wanted: raw.wanted!,
      dependents: raw.dependents!,
      regimePrev: raw.regimePrev!,
      regimePrevConfirmacao: readRegimeConfirmation(raw.regimePrevConfirmacao),
      ...(raw.linkedAdvancedSlug ? { linkedAdvancedSlug: raw.linkedAdvancedSlug } : {}),
    };
  } catch {
    return null;
  }
};

export const isQuickDraftFrom = (draft: QuickSimulationDraft, account: string | null): boolean =>
  draft.account === account;
