import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { evaluateExpression, formatDisplayResult, parseInputValue } from './fieldCalculatorExpression';
import { formatValueForInput, getAnchorPosition, isEligibleInput, setNativeInputValue } from './fieldCalculatorInput';

export { evaluateExpression, formatDisplayResult, parseInputValue } from './fieldCalculatorExpression';
export { formatValueForInput, setNativeInputValue } from './fieldCalculatorInput';

export const FieldCalculator: React.FC = () => {
    const [targetInput, setTargetInput] = useState<HTMLInputElement | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [expression, setExpression] = useState('');
    const [lastResult, setLastResult] = useState<number | null>(null);
    const [hasError, setHasError] = useState(false);
    const [viewportTick, setViewportTick] = useState(0);
    const [calculatorButtonElement, setCalculatorButtonElement] = useState<HTMLDivElement | null>(null);
    const [calculatorPanelElement, setCalculatorPanelElement] = useState<HTMLDivElement | null>(null);

    const lastTargetRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        const onFocusIn = (event: FocusEvent) => {
            const target = event.target as Node | null;
            if (!target) return;

            const focusedInsideCalculator =
                (calculatorButtonElement && calculatorButtonElement.contains(target)) ||
                (calculatorPanelElement && calculatorPanelElement.contains(target));

            if (focusedInsideCalculator) {
                return;
            }

            if (isEligibleInput(event.target)) {
                setTargetInput(event.target);
                return;
            }

            setTargetInput(null);
            setIsOpen(false);
        };

        document.addEventListener('focusin', onFocusIn);
        return () => {
            document.removeEventListener('focusin', onFocusIn);
        };
    }, [calculatorButtonElement, calculatorPanelElement]);

    useEffect(() => {
        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (!target) return;

            const clickedInsideCalculator =
                (calculatorButtonElement && calculatorButtonElement.contains(target)) ||
                (calculatorPanelElement && calculatorPanelElement.contains(target));

            if (clickedInsideCalculator) {
                return;
            }

            if (isEligibleInput(event.target)) {
                return;
            }

            setIsOpen(false);
            setTargetInput(null);
        };

        document.addEventListener('pointerdown', onPointerDown, true);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown, true);
        };
    }, [calculatorButtonElement, calculatorPanelElement]);

    useEffect(() => {
        if (!targetInput) {
            return;
        }

        let frame = 0;
        const syncPosition = () => {
            if (!document.body.contains(targetInput)) {
                setIsOpen(false);
                setTargetInput(null);
                return;
            }

            if (frame) {
                return;
            }

            frame = window.requestAnimationFrame(() => {
                frame = 0;
                setViewportTick((value) => value + 1);
            });
        };

        window.addEventListener('scroll', syncPosition, true);
        window.addEventListener('resize', syncPosition);

        return () => {
            window.removeEventListener('scroll', syncPosition, true);
            window.removeEventListener('resize', syncPosition);
            if (frame) {
                window.cancelAnimationFrame(frame);
            }
        };
    }, [targetInput]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const onEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('keydown', onEscape);
        return () => {
            document.removeEventListener('keydown', onEscape);
        };
    }, [isOpen]);

    const hasTarget = useMemo(() => {
        return Boolean(targetInput && document.body.contains(targetInput));
    }, [targetInput]);

    const anchor = useMemo(() => {
        if (!hasTarget || !targetInput) {
            return null;
        }
        return getAnchorPosition(targetInput);
    }, [hasTarget, targetInput, isOpen, viewportTick]);

    useEffect(() => {
        if (!isOpen || !targetInput) {
            lastTargetRef.current = null;
            return;
        }

        if (lastTargetRef.current !== targetInput) {
            lastTargetRef.current = targetInput;
            const initialResult = parseInputValue(targetInput.value, targetInput.type === 'number');
            setExpression(initialResult !== null ? formatDisplayResult(initialResult) : '');
            setLastResult(initialResult);
            setHasError(false);
        }
    }, [isOpen, targetInput]);

    const openCalculator = () => {
        if (!targetInput) {
            return;
        }

        const initialResult = parseInputValue(targetInput.value, targetInput.type === 'number');
        lastTargetRef.current = targetInput;
        setExpression(initialResult !== null ? formatDisplayResult(initialResult) : '');
        setLastResult(initialResult);
        setHasError(false);
        setIsOpen(true);
    };

    const appendToken = (token: string) => {
        setExpression(prev => {
            if (token === ',') {
                if (prev === '' || ['+', '-', '*', '/', '(', '×', '÷'].includes(prev.slice(-1))) {
                    return `${prev}0,`;
                }
                if (prev.endsWith(',') || prev.endsWith('.')) {
                    return prev;
                }
            }
            if (['+', '-', '*', '/', '×', '÷'].includes(token) && ['+', '-', '*', '/', '×', '÷'].includes(prev.slice(-1))) {
                return `${prev.slice(0, -1)}${token}`;
            }
            return `${prev}${token}`;
        });
        setHasError(false);
    };

    const runCalculation = () => {
        const result = evaluateExpression(expression);
        if (result === null) {
            setHasError(true);
            return null;
        }
        setHasError(false);
        setLastResult(result);
        setExpression(formatDisplayResult(result));
        return result;
    };

    const applyResult = () => {
        if (!targetInput || !document.body.contains(targetInput)) {
            return;
        }

        const calculated = evaluateExpression(expression);
        const resolved = calculated !== null ? calculated : lastResult;
        if (resolved === null) {
            setHasError(true);
            return;
        }

        setHasError(false);
        setLastResult(resolved);
        setExpression(formatDisplayResult(resolved));

        const formatted = formatValueForInput(resolved, targetInput);
        setNativeInputValue(targetInput, formatted);
        targetInput.focus();
        setIsOpen(false);
    };

    if (!hasTarget || !anchor) {
        return null;
    }

    const digitKeyClass = 'rounded-xl border border-neutral-200 bg-neutral-50 px-2 py-2 font-mono text-body font-bold text-brand-ink transition-colors hover:border-brand-blue/40 hover:bg-brand-blue/5 hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:hover:border-brand-sky/40 dark:hover:bg-brand-sky/10 dark:hover:text-brand-sky';
    const operatorKeyClass = 'rounded-xl border border-brand-blue/25 bg-brand-blue/10 px-2 py-2 font-mono text-body font-bold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white dark:border-brand-sky/30 dark:bg-brand-sky/15 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink';
    const utilityKeyClass = 'rounded-xl border border-neutral-200 bg-neutral-100 px-2 py-2 text-body-xs font-bold text-neutral-700 transition-colors hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700';

    return (
        <>
            <div
                ref={setCalculatorButtonElement}
                style={{ top: anchor.buttonTop, left: anchor.buttonLeft }}
                className="fixed z-40"
            >
                <button
                    type="button"
                    onClick={() => {
                        if (!isOpen) {
                            openCalculator();
                        } else {
                            setIsOpen(false);
                        }
                    }}
                    className="rounded-full bg-brand-ink p-2.5 text-white shadow-lg ring-2 ring-brand-sky/30 transition-colors hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-sky dark:hover:text-brand-ink"
                    aria-label={isOpen ? 'Ocultar calculadora' : 'Mostrar calculadora'}
                    title={isOpen ? 'Ocultar calculadora' : 'Mostrar calculadora'}
                >
                    <Calculator className="w-4 h-4" aria-hidden="true" />
                </button>
            </div>

            {isOpen && (
                <div
                    ref={setCalculatorPanelElement}
                    style={{ top: anchor.panelTop, left: anchor.panelLeft, width: anchor.panelWidth }}
                    className="fixed z-50 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-floating dark:border-neutral-800 dark:bg-neutral-900"
                >
                    <div className="bg-brand-ink px-4 py-3 text-white dark:bg-neutral-950">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Calculator className="h-4 w-4 text-brand-sky" aria-hidden="true" />
                                <h4 className="text-body-sm font-bold text-white">
                                    Calculadora rápida
                                </h4>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-300 transition-colors hover:bg-white/10 dark:bg-transparent hover:text-white"
                                aria-label="Fechar calculadora"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                    <div className="h-0.5 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green" />

                    <div className="p-4">
                        <input
                            type="text"
                            value={expression}
                            onChange={e => {
                                setExpression(e.target.value);
                                setHasError(false);
                            }}
                            onKeyDown={e => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    runCalculation();
                                }
                            }}
                            className="mb-3 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 font-mono tabular-nums text-body font-semibold text-brand-ink outline-none transition-all focus:border-brand-blue focus:bg-white focus:ring-2 focus:ring-brand-blue/25 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:focus:border-brand-sky"
                            placeholder="Digite a conta (ex: 1500,50 + 200)"
                        />

                        {hasError && (
                            <p className="mb-2 text-body-xs font-medium text-error-600 dark:text-error-400">
                                Expressão inválida. Use apenas números e operações (+ - * /)
                            </p>
                        )}

                        <div className="grid grid-cols-4 gap-2">
                            {/* Linha 1: Parênteses e Ações de Limpeza */}
                            <button type="button" onClick={() => appendToken('(')} className={digitKeyClass}>(</button>
                            <button type="button" onClick={() => appendToken(')')} className={digitKeyClass}>)</button>
                            <button
                                type="button"
                                onClick={() => {
                                    setExpression('');
                                    setLastResult(null);
                                    setHasError(false);
                                }}
                                className={utilityKeyClass}
                            >
                                Limpar
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setExpression(prev => prev.slice(0, -1));
                                    setHasError(false);
                                }}
                                className={utilityKeyClass}
                            >
                                Apagar
                            </button>

                            {/* Linha 2: 7, 8, 9, ÷ */}
                            {['7', '8', '9'].map(digit => (
                                <button key={digit} type="button" onClick={() => appendToken(digit)} className={digitKeyClass}>
                                    {digit}
                                </button>
                            ))}
                            <button type="button" onClick={() => appendToken('/')} className={operatorKeyClass} aria-label="Dividir">÷</button>

                            {/* Linha 3: 4, 5, 6, × */}
                            {['4', '5', '6'].map(digit => (
                                <button key={digit} type="button" onClick={() => appendToken(digit)} className={digitKeyClass}>
                                    {digit}
                                </button>
                            ))}
                            <button type="button" onClick={() => appendToken('*')} className={operatorKeyClass} aria-label="Multiplicar">×</button>

                            {/* Linha 4: 1, 2, 3, − */}
                            {['1', '2', '3'].map(digit => (
                                <button key={digit} type="button" onClick={() => appendToken(digit)} className={digitKeyClass}>
                                    {digit}
                                </button>
                            ))}
                            <button type="button" onClick={() => appendToken('-')} className={operatorKeyClass} aria-label="Subtrair">−</button>

                            {/* Linha 5: 0, ,, =, + */}
                            <button type="button" onClick={() => appendToken('0')} className={digitKeyClass}>0</button>
                            <button type="button" onClick={() => appendToken(',')} className={digitKeyClass} aria-label="Vírgula decimal">,</button>
                            <button
                                type="button"
                                onClick={runCalculation}
                                className="rounded-xl border border-brand-ink bg-brand-ink px-2 py-2 font-mono text-body font-bold text-white transition-colors hover:bg-brand-blue dark:border-brand-blue dark:bg-brand-blue dark:hover:bg-brand-sky dark:hover:text-brand-ink"
                                aria-label="Calcular resultado"
                            >
                                =
                            </button>
                            <button type="button" onClick={() => appendToken('+')} className={operatorKeyClass} aria-label="Somar">+</button>
                        </div>

                        <button
                            type="button"
                            onClick={applyResult}
                            className="mt-3 w-full rounded-xl bg-gradient-to-r from-brand-blue via-brand-sky to-brand-teal px-4 py-2.5 text-body-xs font-bold uppercase tracking-wide text-white shadow-sm transition-opacity hover:opacity-95"
                        >
                            Colar resultado no campo
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};
