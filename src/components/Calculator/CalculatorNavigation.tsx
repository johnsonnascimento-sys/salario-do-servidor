import React, { useEffect, useId, useRef, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { CALCULATOR_SECTION_GROUPS, CALCULATOR_SECTIONS } from './calculatorSections';
import type { CalculatorStepBadge, StepBadgeTone } from './calculatorStepBadges';

interface CalculatorNavigationProps {
    step: number;
    onChange: (step: number) => void;
    mobileOpen: boolean;
    onCloseMobile: (restoreFocus?: boolean) => void;
    badges?: Partial<Record<number, CalculatorStepBadge>>;
}

const BADGE_PILL_CLASSES: Record<StepBadgeTone, string> = {
    info: 'bg-brand-blue/10 text-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky',
    success: 'bg-success-100 text-success-800 dark:bg-success-900/40 dark:text-success-300',
    warning: 'bg-warning-100 text-warning-800 dark:bg-warning-900/40 dark:text-warning-300',
    error: 'bg-error-100 text-error-800 dark:bg-error-900/40 dark:text-error-300',
    neutral: 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200',
};

const BADGE_DOT_CLASSES: Record<StepBadgeTone, string> = {
    info: 'bg-brand-blue dark:bg-brand-sky',
    success: 'bg-success-500',
    warning: 'bg-warning-500',
    error: 'bg-error-500',
    neutral: 'bg-neutral-500 dark:bg-neutral-400',
};

export const CalculatorNavigation: React.FC<CalculatorNavigationProps> = ({
    step,
    onChange,
    mobileOpen,
    onCloseMobile,
    badges,
}) => {
    const [collapsed, setCollapsed] = useState(false);
    const dialogRef = useRef<HTMLDivElement>(null);
    const navId = useId();

    useEffect(() => {
        if (!mobileOpen) return;
        dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
        const desktop = window.matchMedia('(min-width: 960px)');
        const closeAtDesktop = () => {
            if (desktop.matches) onCloseMobile(false);
        };
        desktop.addEventListener('change', closeAtDesktop);
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onCloseMobile();
            } else if (event.key === 'Tab' && dialogRef.current) {
                const buttons: NodeListOf<HTMLButtonElement> = dialogRef.current.querySelectorAll('button:not(:disabled)');
                const first = buttons[0];
                const last = buttons[buttons.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first?.focus();
                }
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            desktop.removeEventListener('change', closeAtDesktop);
        };
    }, [mobileOpen, onCloseMobile]);

    const renderGroups = (compact: boolean, surface: 'mobile' | 'desktop') => (
        <div className={compact ? 'space-y-1' : 'space-y-4'}>
            {CALCULATOR_SECTION_GROUPS.map((group, groupIndex) => (
                <div
                    key={group.id}
                    className={compact && groupIndex > 0 ? 'border-t border-neutral-200 pt-1.5 dark:border-neutral-800' : ''}
                >
                    {!compact && (
                        <p className="mb-1.5 px-3 text-overline text-neutral-500 dark:text-neutral-400">
                            {group.label}
                        </p>
                    )}
                    <div className="space-y-0.5">
                        {group.steps.map((index) => {
                            const section = CALCULATOR_SECTIONS[index];
                            if (!section) return null;
                            const { label, Icon, hint } = section;
                            const current = step === index;
                            const badge = badges?.[index];
                            const hintId = hint && !compact ? `${navId}-${surface}-${index}` : undefined;
                            const accessibleLabel = compact
                                ? [label, badge?.ariaLabel].filter(Boolean).join(' · ')
                                : hint || badge
                                    ? [label, badge?.ariaLabel].filter(Boolean).join(' · ')
                                    : undefined;

                            return (
                                <button
                                    key={label}
                                    type="button"
                                    onClick={() => {
                                        onCloseMobile(false);
                                        onChange(index);
                                    }}
                                    aria-current={current ? 'step' : undefined}
                                    aria-label={accessibleLabel}
                                    aria-describedby={hintId}
                                    title={compact ? [label, badge?.ariaLabel, hint].filter(Boolean).join(' · ') : undefined}
                                    className={`group flex min-h-11 w-full items-center rounded-xl border-l-4 py-2 text-left text-body-sm font-semibold transition-colors ${compact ? 'justify-center px-2' : 'gap-2 px-2'} ${current
                                        ? 'border-brand-blue bg-brand-blue/10 text-brand-blue dark:border-brand-sky dark:bg-brand-sky/15 dark:text-brand-sky'
                                        : 'border-transparent text-neutral-700 hover:bg-neutral-200/70 hover:text-brand-ink dark:text-neutral-200 dark:hover:bg-neutral-800 dark:hover:text-white'}`}
                                >
                                    <span className="relative shrink-0">
                                        <Icon
                                            className={`h-4 w-4 ${current ? 'text-brand-blue dark:text-brand-sky' : 'text-neutral-500 group-hover:text-brand-ink dark:text-neutral-400 dark:group-hover:text-white'}`}
                                            aria-hidden="true"
                                        />
                                        {compact && badge && (
                                            <span
                                                aria-hidden="true"
                                                className={`absolute -right-1.5 -top-1.5 h-2 w-2 rounded-full ring-2 ring-white dark:ring-neutral-900 ${BADGE_DOT_CLASSES[badge.tone]}`}
                                            />
                                        )}
                                    </span>

                                    {!compact && (
                                        <>
                                            <span className="min-w-0 flex-1 leading-snug">
                                                <span className="block break-words">{label}</span>
                                                {hint && (
                                                    <span
                                                        id={hintId}
                                                        className="mt-0.5 block text-body-xs font-normal text-neutral-500 dark:text-neutral-400"
                                                    >
                                                        {hint}
                                                    </span>
                                                )}
                                            </span>
                                            {badge && (
                                                <span
                                                    aria-hidden="true"
                                                    className={`ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-overline font-bold tracking-normal tabular-nums ${BADGE_PILL_CLASSES[badge.tone]}`}
                                                >
                                                    {badge.label}
                                                </span>
                                            )}
                                        </>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );

    return (
        <nav
            data-calculator-steps
            aria-label="Etapas da simulação"
            className={`calculator-nav border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950/60 ${mobileOpen ? 'is-mobile-open' : ''} ${collapsed ? 'is-collapsed' : ''}`}
        >
            <div className="calculator-nav-mobile">
                {mobileOpen && (
                    <div
                        className="fixed inset-0 z-modal flex items-end bg-neutral-950/65 backdrop-blur-sm"
                        onClick={event => {
                            if (event.target === event.currentTarget) onCloseMobile();
                        }}
                    >
                        <div
                            ref={dialogRef}
                            id="calculator-mobile-navigation"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="calculator-mobile-navigation-title"
                            className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border-t border-neutral-200 bg-white px-4 pb-6 pt-3 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
                            style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
                        >
                            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" aria-hidden="true" />
                            <div className="mb-2 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-overline text-brand-blue dark:text-brand-sky">Navegação</p>
                                    <h2 id="calculator-mobile-navigation-title" className="text-h4 font-bold text-brand-ink dark:text-white">
                                        Etapas da simulação
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onCloseMobile()}
                                    aria-label="Fechar menu de etapas"
                                    className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-brand-ink dark:bg-transparent dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
                                >
                                    <X className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </div>
                            <p className="mb-4 text-body-sm text-neutral-600 dark:text-neutral-400">
                                Escolha uma etapa para acessá-la diretamente.
                            </p>
                            {renderGroups(false, 'mobile')}
                        </div>
                    </div>
                )}
            </div>

            <div className="calculator-nav-desktop px-2.5 py-3">
                <div className={`mb-3 flex items-center gap-2 ${collapsed ? 'justify-center' : 'justify-between pl-2.5'}`}>
                    {!collapsed && (
                        <p className="text-overline text-neutral-500 dark:text-neutral-400">
                            Etapas da simulação
                        </p>
                    )}
                    <button
                        type="button"
                        onClick={() => setCollapsed(value => !value)}
                        aria-label={collapsed ? 'Expandir etapas' : 'Recolher etapas'}
                        aria-expanded={!collapsed}
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-neutral-600 transition-colors hover:bg-neutral-200/70 hover:text-brand-ink dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
                    >
                        {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden="true" /> : <PanelLeftClose className="h-4 w-4" aria-hidden="true" />}
                    </button>
                </div>
                {renderGroups(collapsed, 'desktop')}
            </div>
        </nav>
    );
};
