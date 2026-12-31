import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { formatCurrency, toCurrencyCents } from '../../../utils/calculations';

export type LastChangeEffect =
    | {
        kind: 'increase' | 'decrease';
        beforeCents: number;
        afterCents: number;
        diffCents: number;
        hasDailies: boolean;
        beforeDailiesCents: number;
        afterDailiesCents: number;
        diffDailiesCents: number;
    }
    | { kind: 'unchanged'; beforeCents: number; afterCents: number; diffCents: 0 }
    | { kind: 'dailies_only'; beforeDailiesCents: number; afterDailiesCents: number; diffDailiesCents: number };

export interface LastChangeSnapshot {
    netCents: number;
    dailiesCents: number;
    token: unknown;
}

export interface LastChangeTexts {
    headline: string;
    detail: string | null;
    dailiesDetail: string | null;
    announcement: string;
}

const NON_TYPING_INPUT_TYPES = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'file', 'hidden']);

const isTypingInput = (target: EventTarget | null): target is HTMLInputElement =>
    typeof HTMLInputElement !== 'undefined' &&
    target instanceof HTMLInputElement &&
    !target.disabled &&
    !target.readOnly &&
    !NON_TYPING_INPUT_TYPES.has((target.type || 'text').toLowerCase());

const sameLastChangeEffect = (a: LastChangeEffect | null, b: LastChangeEffect | null): boolean => {
    if (a === b) return true;
    if (!a || !b || a.kind !== b.kind) return false;
    if (a.kind === 'dailies_only' && b.kind === 'dailies_only') {
        return a.beforeDailiesCents === b.beforeDailiesCents
            && a.afterDailiesCents === b.afterDailiesCents
            && a.diffDailiesCents === b.diffDailiesCents;
    }
    if ((a.kind === 'increase' || a.kind === 'decrease') && (b.kind === 'increase' || b.kind === 'decrease')) {
        return a.beforeCents === b.beforeCents
            && a.afterCents === b.afterCents
            && a.diffCents === b.diffCents
            && a.hasDailies === b.hasDailies
            && a.beforeDailiesCents === b.beforeDailiesCents
            && a.afterDailiesCents === b.afterDailiesCents
            && a.diffDailiesCents === b.diffDailiesCents;
    }
    if (a.kind === 'unchanged' && b.kind === 'unchanged') {
        return a.beforeCents === b.beforeCents
            && a.afterCents === b.afterCents
            && a.diffCents === b.diffCents;
    }
    return false;
};

const hasVisibleInvalidEntry = (): boolean => {
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return false;
    return Array.from(document.querySelectorAll<HTMLInputElement>('input[data-invalid-entry]'))
        .some(input => !input.closest('[hidden]') && !input.disabled);
};

export function computeLastChangeEffect(
    before: Pick<LastChangeSnapshot, 'netCents' | 'dailiesCents'>,
    after: Pick<LastChangeSnapshot, 'netCents' | 'dailiesCents'>,
): LastChangeEffect {
    const diffCents = after.netCents - before.netCents;
    const diffDailiesCents = after.dailiesCents - before.dailiesCents;
    if (diffCents !== 0) {
        return {
            kind: diffCents > 0 ? 'increase' : 'decrease',
            beforeCents: before.netCents,
            afterCents: after.netCents,
            diffCents,
            hasDailies: before.dailiesCents !== 0 || after.dailiesCents !== 0,
            beforeDailiesCents: before.dailiesCents,
            afterDailiesCents: after.dailiesCents,
            diffDailiesCents,
        };
    }
    if (diffDailiesCents !== 0) {
        return {
            kind: 'dailies_only',
            beforeDailiesCents: before.dailiesCents,
            afterDailiesCents: after.dailiesCents,
            diffDailiesCents,
        };
    }
    return {
        kind: 'unchanged',
        beforeCents: before.netCents,
        afterCents: after.netCents,
        diffCents: 0,
    };
}

export function formatLastChangeTexts(effect: LastChangeEffect): LastChangeTexts {
    if (effect.kind === 'increase' || effect.kind === 'decrease') {
        const absDiff = formatCurrency(Math.abs(effect.diffCents) / 100);
        const before = formatCurrency(effect.beforeCents / 100);
        const after = formatCurrency(effect.afterCents / 100);
        const sign = effect.kind === 'increase' ? '+' : '-';
        const word = effect.kind === 'increase' ? 'aumento' : 'redução';
        if (effect.hasDailies) {
            const detail = `Líquido do contracheque: de ${before} para ${after}`;
            if (effect.diffDailiesCents !== 0) {
                const dAbsDiff = formatCurrency(Math.abs(effect.diffDailiesCents) / 100);
                const dBefore = formatCurrency(effect.beforeDailiesCents / 100);
                const dAfter = formatCurrency(effect.afterDailiesCents / 100);
                const dSign = effect.diffDailiesCents > 0 ? '+' : '-';
                const dWord = effect.diffDailiesCents > 0 ? 'aumento' : 'redução';
                return {
                    headline: `Última mudança: ${sign} ${absDiff}`,
                    detail,
                    dailiesDetail: `Diárias: ${dSign} ${dAbsDiff} (de ${dBefore} para ${dAfter})`,
                    announcement: `Última mudança: ${word} de ${absDiff}. ${detail}. Diárias: ${dWord} de ${dAbsDiff} (de ${dBefore} para ${dAfter}).`,
                };
            }
            return {
                headline: `Última mudança: ${sign} ${absDiff}`,
                detail,
                dailiesDetail: null,
                announcement: `Última mudança: ${word} de ${absDiff}. ${detail}.`,
            };
        }
        return {
            headline: `Última mudança: ${sign} ${absDiff}`,
            detail: `De ${before} para ${after}`,
            dailiesDetail: null,
            announcement: `Última mudança: ${word} de ${absDiff}. De ${before} para ${after}.`,
        };
    }
    if (effect.kind === 'dailies_only') {
        const absDiff = formatCurrency(Math.abs(effect.diffDailiesCents) / 100);
        const before = formatCurrency(effect.beforeDailiesCents / 100);
        const after = formatCurrency(effect.afterDailiesCents / 100);
        const sign = effect.diffDailiesCents > 0 ? '+' : '-';
        const word = effect.diffDailiesCents > 0 ? 'aumento' : 'redução';
        return {
            headline: `Última mudança: só nas diárias (${sign} ${absDiff})`,
            detail: `Diárias (à parte do contracheque): de ${before} para ${after}`,
            dailiesDetail: null,
            announcement: `Última mudança: só nas diárias, ${word} de ${absDiff}. De ${before} para ${after}.`,
        };
    }
    return {
        headline: 'Última mudança: sem efeito no líquido',
        detail: null,
        dailiesDetail: null,
        announcement: 'Última mudança: sem efeito no líquido.',
    };
}

export interface UseLastChangeEffectArgs {
    enabled: boolean;
    resetKey: string;
    calculationValid: boolean;
    netValue: number;
    dailiesNetValue: number;
    inputToken: unknown;
}

interface TypingSession {
    element: HTMLInputElement;
    before: LastChangeSnapshot;
    dirty: boolean;
}

/**
 * Acompanha o efeito da última mudança no líquido exibido, apenas em memória.
 * Agrupa tudo o que é digitado em um mesmo campo (focusin -> focusout) em uma única mudança
 * e anuncia no leitor de tela somente ao concluir a mudança.
 */
export function useLastChangeEffect({
    enabled,
    resetKey,
    calculationValid,
    netValue,
    dailiesNetValue,
    inputToken,
}: UseLastChangeEffectArgs): { effect: LastChangeEffect | null; announcement: string } {
    const [hasInvalidEntry, setHasInvalidEntry] = useState(false);
    const [effect, setEffect] = useState<LastChangeEffect | null>(null);
    const [announcement, setAnnouncement] = useState('');

    const baselineRef = useRef<LastChangeSnapshot | null>(null);
    const pendingBeforeRef = useRef<LastChangeSnapshot | null>(null);
    const typingRef = useRef<TypingSession | null>(null);
    const latestRef = useRef({
        isReadyToShow: false,
        snapshot: { netCents: 0, dailiesCents: 0, token: null as unknown },
    });

    const isReadyToShow = enabled &&
        calculationValid &&
        !hasInvalidEntry &&
        Number.isFinite(netValue) &&
        Number.isFinite(dailiesNetValue);

    const netCents = Number.isFinite(netValue) ? toCurrencyCents(netValue) : 0;
    const dailiesCents = Number.isFinite(dailiesNetValue) ? toCurrencyCents(dailiesNetValue) : 0;

    latestRef.current = {
        isReadyToShow,
        snapshot: { netCents, dailiesCents, token: inputToken },
    };

    // Detecta campos inválidos visíveis (data-invalid-entry) após o commit do React,
    // sem disparar setState síncrono na fase de captura antes do onChange do NumericTextField.
    useEffect(() => {
        if (!enabled || typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
            setHasInvalidEntry(false);
            return;
        }
        let active = true;
        let scheduled = false;
        const runSync = () => {
            scheduled = false;
            if (!active) return;
            const invalid = hasVisibleInvalidEntry();
            setHasInvalidEntry(prev => (prev === invalid ? prev : invalid));
        };
        const scheduleSync = () => {
            if (scheduled) return;
            scheduled = true;
            if (typeof queueMicrotask === 'function') queueMicrotask(runSync);
            else Promise.resolve().then(runSync);
        };
        const events = ['input', 'change', 'focusout'] as const;
        events.forEach(name => document.addEventListener(name, scheduleSync, false));
        return () => {
            active = false;
            events.forEach(name => document.removeEventListener(name, scheduleSync, false));
        };
    }, [enabled]);

    useEffect(() => {
        if (!enabled) return;
        const invalid = hasVisibleInvalidEntry();
        setHasInvalidEntry(prev => (prev === invalid ? prev : invalid));
    }, [enabled, inputToken, calculationValid]);

    // Reinicia referência, efeito e anúncio ao trocar órgão, limpar, restaurar ou mudar conta.
    useLayoutEffect(() => {
        baselineRef.current = null;
        pendingBeforeRef.current = null;
        typingRef.current = null;
        setEffect(null);
        setAnnouncement('');
    }, [resetKey, enabled]);

    // Agrupa teclas dentro do mesmo campo como uma única mudança e anuncia só no focusout.
    useEffect(() => {
        if (!enabled || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;

        const onFocusIn = (event: FocusEvent) => {
            if (!isTypingInput(event.target)) return;
            const before = pendingBeforeRef.current ?? baselineRef.current;
            if (!before) return;
            typingRef.current = {
                element: event.target,
                before,
                dirty: false,
            };
        };

        const onFocusOut = (event: FocusEvent) => {
            const session = typingRef.current;
            if (!session || event.target !== session.element) return;
            typingRef.current = null;

            if (!session.dirty) return;
            const { isReadyToShow: ready, snapshot } = latestRef.current;
            if (!ready) {
                pendingBeforeRef.current = session.before;
                return;
            }
            const nextEffect = computeLastChangeEffect(session.before, snapshot);
            baselineRef.current = snapshot;
            pendingBeforeRef.current = null;
            setEffect(prev => (sameLastChangeEffect(prev, nextEffect) ? prev : nextEffect));
            setAnnouncement(formatLastChangeTexts(nextEffect).announcement);
        };

        document.addEventListener('focusin', onFocusIn, true);
        document.addEventListener('focusout', onFocusOut, true);
        return () => {
            document.removeEventListener('focusin', onFocusIn, true);
            document.removeEventListener('focusout', onFocusOut, true);
        };
    }, [enabled]);

    // Atualiza referência e efeito conforme o cálculo estabiliza.
    useEffect(() => {
        if (!isReadyToShow) return;
        const current: LastChangeSnapshot = { netCents, dailiesCents, token: inputToken };
        const session = typingRef.current;

        if (!baselineRef.current) {
            baselineRef.current = current;
            pendingBeforeRef.current = null;
            setEffect(null);
            return;
        }

        if (session) {
            if (current.token !== session.before.token) {
                session.dirty = true;
                const nextEffect = computeLastChangeEffect(session.before, current);
                setEffect(prev => (sameLastChangeEffect(prev, nextEffect) ? prev : nextEffect));
            } else if (session.dirty) {
                const nextEffect = computeLastChangeEffect(session.before, current);
                setEffect(prev => (sameLastChangeEffect(prev, nextEffect) ? prev : nextEffect));
            }
            return;
        }

        if (current.token === baselineRef.current.token && !pendingBeforeRef.current) {
            return;
        }

        const compareBefore = pendingBeforeRef.current ?? baselineRef.current;
        const nextEffect = computeLastChangeEffect(compareBefore, current);
        baselineRef.current = current;
        pendingBeforeRef.current = null;
        setEffect(prev => (sameLastChangeEffect(prev, nextEffect) ? prev : nextEffect));
        setAnnouncement(formatLastChangeTexts(nextEffect).announcement);
    }, [isReadyToShow, netCents, dailiesCents, inputToken]);

    return {
        effect: isReadyToShow ? effect : null,
        announcement,
    };
}
