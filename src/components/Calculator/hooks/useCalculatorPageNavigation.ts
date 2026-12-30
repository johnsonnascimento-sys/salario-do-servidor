import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigationType, type NavigationType } from 'react-router-dom';
import type { CourtConfig } from '../../../types';
import {
    isCalculatorShortcutHash,
    resolveCalculatorHashTarget,
    type CalculatorSearchDestination,
} from '../calculatorSearchIndex';
import { CALCULATOR_HASH_STEP_MAP } from '../calculatorSections';
import { CALCULATOR_SHORTCUT_HANDLED_STORAGE_KEY } from '../../../constants/storage';
import { unlessInvalidEntry } from '../invalidEntry';
import { useCalculatorTargetFocus } from './useCalculatorTargetFocus';

const memoryHandledShortcuts = new Set<string>();
let hasClientNavigated = false;

function readHandledShortcuts(): Set<string> {
    try {
        const raw = sessionStorage.getItem(CALCULATOR_SHORTCUT_HANDLED_STORAGE_KEY);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            return new Set(parsed.filter((item): item is string => typeof item === 'string'));
        }
        return new Set();
    } catch {
        // Fallback em memória quando sessionStorage estiver bloqueado.
        return new Set(memoryHandledShortcuts);
    }
}

function hasHistoryShortcutMark(normalizedHash: string): boolean {
    try {
        const historyState = window.history.state as { sdsShortcutHandled?: unknown } | null;
        return historyState?.sdsShortcutHandled === normalizedHash;
    } catch {
        return false;
    }
}

function markShortcutHandled(entryId: string, normalizedHash: string) {
    try {
        const currentState = window.history.state && typeof window.history.state === 'object'
            ? window.history.state
            : {};
        window.history.replaceState({ ...currentState, sdsShortcutHandled: normalizedHash }, '');
    } catch {
        // Ignora falha caso history.replaceState esteja indisponível.
    }
    try {
        const current = readHandledShortcuts();
        current.add(entryId);
        sessionStorage.setItem(CALCULATOR_SHORTCUT_HANDLED_STORAGE_KEY, JSON.stringify(Array.from(current).slice(-50)));
    } catch {
        // Fallback em memória quando sessionStorage estiver bloqueado.
        memoryHandledShortcuts.add(entryId);
    }
}

function getDocumentNavigationType(): string | undefined {
    try {
        const entry = window.performance?.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
        return entry?.type;
    } catch {
        return undefined;
    }
}

function shouldSkipHandledShortcut(
    entryId: string,
    normalizedHash: string,
    navigationType: NavigationType,
    isInitialDocumentMount: boolean,
): boolean {
    if (hasHistoryShortcutMark(normalizedHash)) return true;
    if (!readHandledShortcuts().has(entryId)) return false;
    if (!isInitialDocumentMount && navigationType === 'POP') return true;
    if (isInitialDocumentMount) {
        const docNav = getDocumentNavigationType();
        if (docNav === 'reload' || docNav === 'back_forward') return true;
        return false;
    }
    return true;
}

export function useCalculatorPageNavigation({
    step,
    setStep,
    hash,
    ready,
    pathname = '',
    locationKey = '',
    courtConfig = null,
    targetReady = ready,
}: {
    step: number;
    setStep: (step: number) => void;
    hash: string;
    ready: boolean;
    pathname?: string;
    locationKey?: string;
    courtConfig?: CourtConfig | null;
    targetReady?: boolean;
}) {
    const navigationType = useNavigationType();
    const isInitialDocumentMountRef = useRef(!hasClientNavigated);
    const [searchDestination, setSearchDestination] = useState<CalculatorSearchDestination | null>(null);
    const [shortcutNotice, setShortcutNotice] = useState('');
    const stepHeadingRef = useRef<HTMLHeadingElement>(null);
    const focusSearchTarget = useCalculatorTargetFocus();
    const initialScrollDone = useRef(false);
    const handledShortcutInEffectRef = useRef<string | null>(null);

    useEffect(() => {
        hasClientNavigated = true;
    }, []);

    useLayoutEffect(() => {
        const previous = window.history.scrollRestoration;
        window.history.scrollRestoration = 'manual';
        window.scrollTo(0, 0);
        return () => { window.history.scrollRestoration = previous; };
    }, []);

    useEffect(() => {
        if (initialScrollDone.current || !ready) return;
        initialScrollDone.current = true;
        const frame = window.requestAnimationFrame(() => window.scrollTo(0, 0));
        return () => window.cancelAnimationFrame(frame);
    }, [ready]);

    const changeStep = unlessInvalidEntry((nextStep: number) => {
        setSearchDestination(null);
        setStep(nextStep);
        window.requestAnimationFrame(() => {
            stepHeadingRef.current?.focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: 'instant' });
        });
    });

    const selectSearchResult = unlessInvalidEntry((destination: CalculatorSearchDestination) => {
        setStep(destination.step);
        setSearchDestination({ ...destination });
    });

    const focusSearchFallback = useCallback(() => {
        focusSearchTarget(stepHeadingRef.current);
    }, [focusSearchTarget]);

    const dismissShortcutNotice = useCallback(() => setShortcutNotice(''), []);

    useLayoutEffect(() => {
        if (searchDestination?.step !== step) return;
        if (searchDestination.kind !== 'preset') {
            const target = searchDestination.kind === 'element' ? document.getElementById(searchDestination.elementId) : null;
            if (target instanceof HTMLDetailsElement) target.open = true;
            if (!focusSearchTarget(target)) focusSearchFallback();
        }
        setSearchDestination(null);
    }, [searchDestination, step, focusSearchTarget, focusSearchFallback]);

    useEffect(() => {
        if (!hash) {
            setShortcutNotice('');
            handledShortcutInEffectRef.current = null;
            return;
        }
        if (isCalculatorShortcutHash(hash)) {
            if (!targetReady || !courtConfig) return;
            const normalizedHash = hash.toLowerCase();
            const entryId = `${locationKey}|${pathname}|${normalizedHash}`;
            if (handledShortcutInEffectRef.current === entryId) return;
            handledShortcutInEffectRef.current = entryId;
            if (shouldSkipHandledShortcut(entryId, normalizedHash, navigationType, isInitialDocumentMountRef.current)) return;
            markShortcutHandled(entryId, normalizedHash);
            const resolution = resolveCalculatorHashTarget(hash, courtConfig);
            if (!resolution) return;
            if (resolution.kind === 'unavailable') {
                setSearchDestination(null);
                setShortcutNotice(resolution.message);
                return;
            }
            setShortcutNotice('');
            setStep(resolution.destination.step);
            setSearchDestination({ ...resolution.destination });
            return;
        }
        setShortcutNotice('');
        setSearchDestination(null);
        if (Object.hasOwn(CALCULATOR_HASH_STEP_MAP, hash)) setStep(CALCULATOR_HASH_STEP_MAP[hash]);
    }, [hash, setStep, targetReady, courtConfig, locationKey, pathname, navigationType]);

    useEffect(() => {
        if (!hash || !ready || isCalculatorShortcutHash(hash)) return;
        const frame = window.requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
        return () => window.cancelAnimationFrame(frame);
    }, [hash, ready, step]);

    return {
        changeStep,
        selectSearchResult,
        stepHeadingRef,
        searchDestination,
        focusSearchFallback,
        shortcutNotice,
        dismissShortcutNotice,
    };
}
