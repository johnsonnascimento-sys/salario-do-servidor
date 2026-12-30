import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigationType } from 'react-router-dom';
import type { CalculatorState } from '../../../types';
import type { CalculatorNavigationState } from '../../../types/calculatorRestore';
import { applyCalculatorFormPatch } from '../../../utils/calculatorFormPatch';
import { hydrateCalculatorState } from '../../../utils/calculatorState';
import { buildDraftState, isDraftFrom, readCalculatorDraft, saveCalculatorDraft, type CalculatorDraft } from '../../../utils/calculatorDraft';
import { clearCalculatorDraft, clearCalculatorShortcutHandled, clearQuickSimulationDraft } from '../../../utils/privateSessionStorage';

export type DraftToRestore =
    /** Há rascunho, mas ainda não se sabe de quem é a sessão. */
    | { status: 'waiting' }
    | { status: 'none' }
    | { status: 'ready'; value: CalculatorDraft; locationKey: string; silent?: boolean };

interface DraftToRestoreArgs {
    slug: string | undefined;
    account: string | null;
    accountKnown: boolean;
    locationKey: string;
    savedPayslip: boolean;
    startBlank: boolean;
    /** Aberta de uma comparação ou de um exemplo de guia. */
    hasSnapshot: boolean;
    resumeAdvanced?: CalculatorNavigationState['resumeAdvanced'];
    hasInMemoryResumed?: boolean;
    /** Preserva o rascunho ao abrir a calculadora por link direto de atalho (ex.: `#horas-extras`). */
    preserveDraftOnLink?: boolean;
}

/**
 * Decide, uma vez por abertura, se o rascunho da aba volta para a tela. Volta ao recarregar, ao usar
 * o "voltar" do navegador, ao retornar do login e ao voltar da simulação rápida após recarregar.
 */
export function useDraftToRestore({
    slug, account, accountKnown, locationKey, savedPayslip, startBlank, hasSnapshot, resumeAdvanced, hasInMemoryResumed, preserveDraftOnLink,
}: DraftToRestoreArgs): DraftToRestore {
    const openedByLink = useNavigationType() === 'PUSH';
    const [stored] = useState<CalculatorDraft | null>(() => {
        const draft = savedPayslip ? null : readCalculatorDraft();
        return draft?.slug === slug?.toLowerCase() ? draft : null;
    });
    const [resumingFromDraft] = useState(() =>
        Boolean(resumeAdvanced && !hasInMemoryResumed && openedByLink && !startBlank && !savedPayslip && stored &&
            (!resumeAdvanced.slug || resumeAdvanced.slug === stored.slug)),
    );
    const [startsNew] = useState(() => {
        if (startBlank) return true;
        if (resumingFromDraft) return false;
        if (preserveDraftOnLink && !savedPayslip && !hasSnapshot && !resumeAdvanced) return false;
        if (openedByLink) return true;
        return hasSnapshot && stored?.entryKey !== locationKey;
    });
    const [result, setResult] = useState<DraftToRestore>({ status: stored && !startsNew ? 'waiting' : 'none' });

    useEffect(() => {
        if (stored && startsNew && !(resumeAdvanced && hasInMemoryResumed)) clearCalculatorDraft();
    }, [stored, startsNew, resumeAdvanced, hasInMemoryResumed]);

    useEffect(() => {
        if (result.status !== 'waiting' || !stored || !accountKnown) return;
        if (isDraftFrom(stored, account)) {
            if (resumingFromDraft && resumeAdvanced) {
                const patched = applyCalculatorFormPatch(hydrateCalculatorState(stored.state), resumeAdvanced.changes);
                const value: CalculatorDraft = {
                    ...stored, account, entryKey: locationKey, loginRequestedAt: undefined, state: buildDraftState(patched),
                };
                setResult({ status: 'ready', value, locationKey, silent: true });
            } else {
                const value: CalculatorDraft = { ...stored, account, entryKey: locationKey, loginRequestedAt: undefined };
                saveCalculatorDraft(value);
                setResult({ status: 'ready', value, locationKey, silent: false });
            }
        } else {
            clearCalculatorDraft();
            setResult({ status: 'none' });
        }
    }, [result.status, stored, accountKnown, account, locationKey, resumingFromDraft, resumeAdvanced]);

    return result;
}

interface DraftAutosaveArgs {
    enabled: boolean;
    state: CalculatorState;
    step: number;
    slug: string | undefined;
    account: string | null;
    accountKnown?: boolean;
    sessionEpoch: number;
    entryKey: string;
    persistOnEntry?: boolean;
}

const USER_EVENTS = ['click', 'keydown', 'input', 'change'] as const;

/** Guarda o preenchimento e a etapa na aba a cada mudança feita pela pessoa (e ao chegar da rápida). */
export function useCalculatorDraftAutosave({
    enabled, state, step, slug, account, accountKnown = true, sessionEpoch, entryKey, persistOnEntry = false,
}: DraftAutosaveArgs) {
    const session = `${account ?? ''}:${sessionEpoch}`;
    const savedSession = useRef<string | null>(accountKnown ? session : null);
    // Os ajustes automáticos da abertura e da limpeza não criam rascunho.
    const touched = useRef(false);
    const autoPersistedEntry = useRef<string | null>(null);
    const [blocked, setBlocked] = useState(false);

    useEffect(() => {
        const markTouched = () => { touched.current = true; };
        USER_EVENTS.forEach(name => document.addEventListener?.(name, markTouched, true));
        return () => USER_EVENTS.forEach(name => document.removeEventListener?.(name, markTouched, true));
    }, []);

    const save = (loginRequestedAt?: number) => {
        if (!enabled || !slug) return false;
        const saved = saveCalculatorDraft({
            slug: slug.toLowerCase(), step, account, entryKey, loginRequestedAt, state: buildDraftState(state),
        });
        setBlocked(!saved);
        return saved;
    };

    useEffect(() => {
        if (!accountKnown) return;
        if (savedSession.current === null) {
            savedSession.current = session;
        } else if (savedSession.current !== session) {
            // Saída ou troca de conta: o que ainda está na tela é da sessão anterior e não pode virar rascunho da nova.
            savedSession.current = session;
            touched.current = false;
            autoPersistedEntry.current = entryKey;
            return;
        }
        if (enabled && persistOnEntry && autoPersistedEntry.current !== entryKey) {
            autoPersistedEntry.current = entryKey;
            save();
        } else if (touched.current) {
            save();
        }
    }, [enabled, state, step, slug, session, accountKnown, entryKey, persistOnEntry]);

    const forget = useCallback(() => {
        touched.current = false;
        autoPersistedEntry.current = entryKey;
        clearCalculatorDraft();
        clearQuickSimulationDraft();
        clearCalculatorShortcutHandled();
    }, [entryKey]);

    return {
        blocked,
        session,
        /** Apaga e só volta a guardar depois da próxima mudança feita pela pessoa. */
        forget,
        /** Guarda agora, mesmo sem mudança. Devolve `false` quando o navegador não deixa. */
        saveNow: () => save(),
        /** Ao sair para o login: marca que o visitante volta com a conta aberta. */
        keepForLogin: () => { if (!account) save(Date.now()); },
    };
}
