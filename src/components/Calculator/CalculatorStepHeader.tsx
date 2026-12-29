import React from 'react';
import type { Ref } from 'react';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';

interface CalculatorStepHeaderProps {
    title: string;
    description: string;
    headingRef: Ref<HTMLHeadingElement>;
    mobileStep: string;
    mobileAction: React.ReactNode;
    groupLabel?: string;
    optional?: boolean;
    stepIndex?: number;
    totalSteps?: number;
}

export function CalculatorStepHeader({
    title,
    description,
    headingRef,
    mobileStep,
    mobileAction,
    groupLabel,
    optional,
    stepIndex = 0,
    totalSteps = 12,
}: CalculatorStepHeaderProps) {
    const progressPercent = Math.min(100, Math.max(0, ((stepIndex + 1) / Math.max(1, totalSteps)) * 100));

    return (
        <header className="mb-5 border-b border-neutral-200 pb-4 dark:border-neutral-800">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        {groupLabel && (
                            <span className="text-overline text-brand-blue dark:text-brand-sky">
                                {groupLabel}
                            </span>
                        )}
                        {groupLabel && (
                            <span aria-hidden="true" className="text-overline text-neutral-400 dark:text-neutral-500">
                                ·
                            </span>
                        )}
                        <p className="text-overline text-neutral-500 tabular-nums dark:text-neutral-400">
                            {mobileStep}{optional && ' · Opcional'}
                        </p>
                    </div>
                    <h2
                        ref={headingRef}
                        tabIndex={-1}
                        className={`${calculatorTargetClass} w-fit max-w-full break-words rounded text-h3 font-bold tracking-tight text-brand-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:text-white dark:focus-visible:outline-brand-sky`}
                    >
                        {title}
                    </h2>
                    {description && (
                        <p className="mt-1.5 text-body-sm text-neutral-600 dark:text-neutral-300">
                            {description}
                        </p>
                    )}
                </div>
                {mobileAction}
            </div>

            <div
                aria-hidden="true"
                className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"
            >
                <div
                    className="h-full rounded-full brand-gradient transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                />
            </div>
        </header>
    );
}
