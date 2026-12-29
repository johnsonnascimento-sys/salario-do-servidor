import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigationType } from 'react-router-dom';
import type { CalculatorState } from '../../../types';
import { buildDraftState, isDraftFrom, readCalculatorDraft, saveCalculatorDraft, type CalculatorDraft } from '../../../utils/calculatorDraft';
import { clearCalculatorDraft } from '../../../utils/privateSessionStorage';

export type DraftToRestore =
    /** Há rascunho, mas ainda não se sabe de quem é a sessão. */
    | { status: 'waiting' }
    | { status: 'none' }
    | { status: 'ready'; value: CalculatorDraft; locationKey: string };

interface DraftToRestoreArgs {
    slug: string | undefined;
    account: string | null;
    accountKnown: boolean;
    locationKey: string;
    savedPayslip: boolean;
    startBlank: boolean;
    /** Aberta de uma comparação ou de um exemplo de guia. */
    hasSnapshot: boolean;
}

/**
 * Decide, uma vez por abertura, se o rascunho da aba volta para a tela. Volta ao recarregar, ao usar
 * o "voltar" do navegador e ao retornar do login. Um link para o simulador abre uma simulação nova.
 */
export function useDraftToRestore({ slug, account, accountKnown, locationKey, savedPayslip, startBlank, hasSnapshot }: DraftToRestoreArgs): DraftToRestore {
    const openedByLink = useNavigationType() === 'PUSH';
    const [stored] = useState<CalculatorDraft | null>(() => {
        const draft = savedPayslip ? null : readCalculatorDraft();
        return draft?.slug === slug?.toLowerCase() ? draft : null;
    });
    const [startsNew] = useState(() => startBlank || openedByLink || (hasSnapshot && stored?.entryKey !== locationKey));
    const [result, setResult] = useState<DraftToRestore>({ status: stored && !startsNew ? 'waiting' : 'none' });

    useEffect(() => {
        if (stored && startsNew) clearCalculatorDraft();
    }, [stored, startsNew]);

    useEffect(() => {
        if (result.status !== 'waiting' || !stored || !accountKnown) return;
        if (isDraftFrom(stored, account)) {
            const value: CalculatorDraft = { ...stored, account, entryKey: locationKey, loginRequestedAt: undefined };
            saveCalculatorDraft(value);
            setResult({ status: 'ready', value, locationKey });
        } else {
            clearCalculatorDraft();
            setResult({ status: 'none' });
        }
    }, [result.status, stored, accountKnown, account, locationKey]);

    return result;
}

interface DraftAutosaveArgs {
    enabled: boolean;
    state: CalculatorState;
    step: number;
    slug: string | undefined;
    account: string | null;
    sessionEpoch: number;
    entryKey: string;
}

const USER_EVENTS = ['click', 'keydown', 'input', 'change'] as const;

/** Guarda o preenchimento e a etapa na aba a cada mudança feita pela pessoa. */
export function useCalculatorDraftAutosave({ enabled, state, step, slug, account, sessionEpoch, entryKey }: DraftAutosaveArgs) {
    const session = `${account ?? ''}:${sessionEpoch}`;
    const savedSession = useRef(session);
    // Os ajustes automáticos da abertura e da limpeza não criam rascunho.
    const touched = useRef(false);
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
        // Saída ou troca de conta: o que ainda está na tela é da sessão anterior e não pode virar rascunho da nova.
        if (savedSession.current !== session) {
            savedSession.current = session;
            touched.current = false;
            return;
        }
        if (touched.current) save();
    }, [enabled, state, step, slug, session, entryKey]);

    const forget = useCallback(() => {
        touched.current = false;
        clearCalculatorDraft();
    }, []);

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
