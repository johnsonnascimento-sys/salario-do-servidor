import { CALCULATOR_TAB_DRAFT_STORAGE_KEY } from '../constants/storage';
import type { CalculatorState } from '../types';
import { resolveBenefitValueMode } from '../services/config/benefitReference';
import { stripCalculatedFieldsFromCalculatorState } from './calculatorState';
import { clearCalculatorDraft, nextTabDraftSeq } from './privateSessionStorage';

/**
 * Rascunho da calculadora, só na aba aberta (`sessionStorage`).
 * Não guarda resultados, observações, documentos citados nem dados que digam quem é a pessoa.
 */
export interface CalculatorDraft {
    version: 1;
    slug: string;
    step: number;
    /** Marca da conta que preencheu; `null` para visitante. Não permite chegar à conta. */
    account: string | null;
    /** Entrada do histórico em que o rascunho nasceu: separa a comparação aberta da já editada. */
    entryKey: string;
    /** Ordem relativa entre os rascunhos da aba, sem depender do relógio. */
    seq?: number;
    /** O visitante pediu para entrar a partir desta simulação, neste horário. */
    loginRequestedAt?: number;
    state: Partial<CalculatorState>;
}

const DRAFT_VERSION = 1;
/** Depois disso, quem entra na conta não recebe o que o visitante deixou na aba. */
const LOGIN_RETURN_LIMIT_MS = 30 * 60 * 1000;

/** Campos de texto livre que podem dizer quem é a pessoa ou citar processo e documento, em qualquer nível. */
export const DRAFT_PRIVATE_FIELDS: ReadonlySet<string> = new Set([
    'nome', 'dadosBancarios', 'lotacao', 'observacoes', 'diariasMotivo',
    'justificativa', 'fundamento', 'fundamentoDeducaoEA',
    'pensionOptionReference', 'funprespOptionReference', 'exclusionReference', 'contestReference',
]);

const withoutPrivateFields = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(withoutPrivateFields);
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value)
        .filter(([key]) => !DRAFT_PRIVATE_FIELDS.has(key))
        .map(([key, item]) => [key, withoutPrivateFields(item)]));
};

export const buildDraftState = (state: CalculatorState): Partial<CalculatorState> => withoutPrivateFields({
    ...stripCalculatedFieldsFromCalculatorState(state),
    auxAlimentacaoModo: resolveBenefitValueMode(state.auxAlimentacaoModo, state.auxAlimentacao),
    cotaPreEscolarModo: resolveBenefitValueMode(state.cotaPreEscolarModo, state.cotaPreEscolar),
}) as Partial<CalculatorState>;

/** Devolve `false` quando o navegador não deixa guardar. */
export const saveCalculatorDraft = (draft: Omit<CalculatorDraft, 'version'>): boolean => {
    try {
        const seq = draft.seq ?? nextTabDraftSeq();
        window.sessionStorage.setItem(CALCULATOR_TAB_DRAFT_STORAGE_KEY, JSON.stringify({ version: DRAFT_VERSION, ...draft, seq }));
        return true;
    } catch {
        clearCalculatorDraft();
        return false;
    }
};

export const readCalculatorDraft = (): CalculatorDraft | null => {
    try {
        const draft = JSON.parse(window.sessionStorage.getItem(CALCULATOR_TAB_DRAFT_STORAGE_KEY) ?? 'null') as CalculatorDraft | null;
        const validSeq = draft?.seq === undefined || (Number.isInteger(draft.seq) && draft.seq >= 0);
        const valid = draft?.version === DRAFT_VERSION && typeof draft.slug === 'string' && Number.isInteger(draft.step) &&
            draft.step >= 0 && validSeq && draft.state !== null && typeof draft.state === 'object';
        return valid ? draft : null;
    } catch {
        return null;
    }
};

/** O rascunho é de quem está usando agora, ou do visitante que saiu dele para entrar na conta. */
export const isDraftFrom = (draft: CalculatorDraft, account: string | null): boolean => {
    if (draft.account === account) return true;
    const elapsed = Date.now() - (draft.loginRequestedAt ?? Number.NEGATIVE_INFINITY);
    return draft.account === null && elapsed >= 0 && elapsed <= LOGIN_RETURN_LIMIT_MS;
};
