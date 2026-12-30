import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CalculatorSearchDestination } from '../calculatorSearchIndex';
import { CALCULATOR_HASH_STEP_MAP } from '../calculatorSections';
import { unlessInvalidEntry } from '../invalidEntry';
import { useCalculatorTargetFocus } from './useCalculatorTargetFocus';

export function useCalculatorPageNavigation({ step, setStep, hash, ready }: {
    step: number;
    setStep: (step: number) => void;
    hash: string;
    ready: boolean;
}) {
    const [searchDestination, setSearchDestination] = useState<CalculatorSearchDestination | null>(null);
    const stepHeadingRef = useRef<HTMLHeadingElement>(null);
    const focusSearchTarget = useCalculatorTargetFocus();
    const initialScrollDone = useRef(false);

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
        if (!hash) return;
        setSearchDestination(null);
        if (Object.hasOwn(CALCULATOR_HASH_STEP_MAP, hash)) setStep(CALCULATOR_HASH_STEP_MAP[hash]);
    }, [hash, setStep]);

    useEffect(() => {
        if (!hash || !ready) return;
        const frame = window.requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
        return () => window.cancelAnimationFrame(frame);
    }, [hash, ready, step]);

    return { changeStep, selectSearchResult, stepHeadingRef, searchDestination, focusSearchFallback };
}
