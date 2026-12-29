import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, List } from 'lucide-react';
import type { CalculatorState, CourtConfig } from '../../types';
import type { PayslipResultRow } from '../../types/user';
import { getPayrollTotals } from '../../utils/payrollPresentation';
import { ActionFooter } from './ActionFooter';
import { CalculatorHeader } from './CalculatorHeader';
import { CalculatorNavigation } from './CalculatorNavigation';
import type { CalculatorSearchDestination, SearchEntry } from './calculatorSearchIndex';
import { CALCULATOR_SECTION_GROUPS, type CalculatorSection } from './calculatorSections';
import type { CalculatorStepBadge } from './calculatorStepBadges';
import { CalculatorStepHeader } from './CalculatorStepHeader';
import { FieldCalculator } from './FieldCalculator';
import { useCalculatorTargetFocus } from './hooks/useCalculatorTargetFocus';
import { LivePayslipSidebar } from './LivePayslipSidebar';
import { MobileResultsBar } from './MobileResultsBar';
import { RemovedCardToast } from './RemovedCardToast';
import { focusInvalidEntry } from './invalidEntry';

/** O que a página entrega às folhas estaduais, militar e civil. */
export interface StatePayrollCalculatorProps {
    courtConfig: CourtConfig;
    agencyName?: string;
    /** Estado com o resultado do motor; as escolhas ficam em `state.military` ou `state.stateCivil`. */
    state: CalculatorState;
    resultRows: PayslipResultRow[];
    calculationStatus: string;
    calculationError: string | null;
    resultMessage: string;
    update: (field: keyof CalculatorState, value: any) => void;
    updateMany: (patch: Partial<CalculatorState>) => void;
    /** Salvar, exportar, abrir holerites e limpar: os mesmos da folha federal. */
    actions: {
        canSaveOrExport: boolean;
        savingPayslip: boolean;
        onExportPDF: () => void;
        onExportExcel: () => void;
        onSavePayslip: () => void;
        onOpenPayslips: () => void;
        onClearCalculator: () => void;
    };
    barHeight: number;
    /** Aviso de salvamento ou exportação. */
    feedback?: React.ReactNode;
}

export interface StatePayrollStepView {
    step: number;
    section: CalculatorSection;
    isResult: boolean;
    /** Abre a etapa e leva o foco ao cartão. */
    goTo: (destination: CalculatorSearchDestination) => void;
}

interface Props extends Pick<StatePayrollCalculatorProps,
    'courtConfig' | 'agencyName' | 'state' | 'resultRows' | 'resultMessage' | 'actions' | 'barHeight' | 'feedback'> {
    calculationReady: boolean;
    errorDetail: string | null;
    /** O que falta responder: aparece no resumo lateral, sem tom de erro. */
    pendingDetail?: string | null;
    resultLabel: string;
    /** Etapas da folha: a primeira é a competência, a penúltima as observações e a última o resultado. */
    sections: readonly CalculatorSection[];
    hashSteps: Record<string, number>;
    searchEntries: SearchEntry[];
    badges: Partial<Record<number, CalculatorStepBadge>>;
    removed: { name: string; cardId: string } | null;
    undoButtonRef: React.RefObject<HTMLButtonElement>;
    onUndoRemoved: () => void;
    onDismissRemoved: () => void;
    children: (view: StatePayrollStepView) => React.ReactNode;
}

export const NO_DAILIES: PayslipResultRow[] = [];

/** Casca das folhas estaduais: cabeçalho, etapas, resumo lateral, barra do celular e rodapé da folha federal. */
export const StatePayrollShell: React.FC<Props> = (props: Props) => {
    const {
        courtConfig, agencyName, state, resultRows, resultMessage, actions, barHeight, feedback, calculationReady, errorDetail, pendingDetail,
        resultLabel, sections, hashSteps, searchEntries, badges, removed, undoButtonRef, onUndoRemoved, onDismissRemoved, children,
    } = props;
    const resultStep = sections.length - 1;
    const location = useLocation();
    const [step, setStep] = useState<number>(() => (
        location.hash && Object.hasOwn(hashSteps, location.hash) ? hashSteps[location.hash] : 0
    ));
    const [searchDestination, setSearchDestination] = useState<CalculatorSearchDestination | null>(null);
    const [mobileStepsOpen, setMobileStepsOpen] = useState(false);
    const mobileStepsTrigger = useRef<HTMLButtonElement | null>(null);
    const stepHeadingRef = useRef<HTMLHeadingElement>(null);
    const focusTarget = useCalculatorTargetFocus();
    const totals = getPayrollTotals(state, resultRows, NO_DAILIES);

    const changeStep = (nextStep: number) => {
        if (focusInvalidEntry()) return;
        setSearchDestination(null);
        setStep(nextStep);
        window.requestAnimationFrame(() => {
            stepHeadingRef.current?.focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: 'instant' });
        });
    };

    const goTo = (destination: CalculatorSearchDestination) => {
        if (focusInvalidEntry()) return;
        setStep(destination.step);
        setSearchDestination({ ...destination });
    };

    useEffect(() => {
        if (!location.hash) return;
        setSearchDestination(null);
        if (Object.hasOwn(hashSteps, location.hash)) setStep(hashSteps[location.hash]);
    }, [location.hash, hashSteps]);

    useEffect(() => {
        if (!location.hash) return;
        const frame = window.requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView?.());
        return () => window.cancelAnimationFrame?.(frame);
    }, [location.hash, step]);

    useLayoutEffect(() => {
        if (!searchDestination || searchDestination.step !== step) return;
        const target = searchDestination.kind === 'element' ? document.getElementById(searchDestination.elementId) : null;
        if (!focusTarget(target)) focusTarget(stepHeadingRef.current);
        setSearchDestination(null);
    }, [searchDestination, step, focusTarget]);

    const closeMobileSteps = useCallback((restoreFocus = true) => {
        setMobileStepsOpen(false);
        if (restoreFocus) mobileStepsTrigger.current?.focus({ preventScroll: true });
    }, []);
    const mobileStepsTriggerProps = {
        'aria-haspopup': 'dialog' as const,
        'aria-expanded': mobileStepsOpen,
        'aria-controls': mobileStepsOpen ? 'calculator-mobile-navigation' : undefined,
        onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
            mobileStepsTrigger.current = event.currentTarget;
            setMobileStepsOpen(true);
        },
    };

    const section = sections[step];
    const group = CALCULATOR_SECTION_GROUPS.find(item => item.id === section.groupId);
    const isResult = step === resultStep;

    return (
        <>
            <MobileResultsBar
                {...actions} resultLabel={resultLabel} calculationReady={calculationReady} resultMessage={resultMessage}
                liquido={state.liquido} totalBruto={totals.payrollCredits} totalDescontos={totals.payrollDebits}
            />
            <div className="calculator-workspace calculator-shell flex flex-col" style={{ '--calculator-bar-height': `${barHeight}px` } as React.CSSProperties}>
                <CalculatorHeader
                    agencyName={agencyName} courtConfig={courtConfig} onSelectSearchResult={goTo}
                    searchEntries={searchEntries} searchSections={sections}
                />
                <div className="calculator-layout">
                    <CalculatorNavigation
                        sections={sections} step={step} onChange={changeStep} badges={badges}
                        mobileOpen={mobileStepsOpen} onCloseMobile={closeMobileSteps}
                    />
                    <div data-calculator-content className="calculator-content">
                        <CalculatorStepHeader
                            title={section.label} description={section.description} headingRef={stepHeadingRef}
                            groupLabel={group?.label} stepIndex={step} totalSteps={sections.length}
                            mobileStep={`Etapa ${step + 1} de ${sections.length}`}
                            mobileAction={
                                <button
                                    type="button" aria-label="Abrir etapas da simulação" {...mobileStepsTriggerProps}
                                    className="calculator-mobile-grid h-11 w-11 shrink-0 place-items-center rounded-full border border-brand-blue/20 bg-brand-blue/10 text-brand-blue transition-colors hover:bg-brand-blue/15 dark:border-brand-sky/30 dark:bg-brand-sky/15 dark:text-brand-sky"
                                >
                                    <ChevronDown size={20} aria-hidden="true" />
                                </button>
                            }
                        />
                        {feedback}

                        <div className="space-y-5">{children({ step, section, isResult, goTo })}</div>

                        <div className="mt-8 flex items-center justify-between gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
                            {step > 0 ? (
                                <button type="button" onClick={() => changeStep(step - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-body-sm font-semibold text-neutral-700 transition-colors hover:border-brand-blue/40 hover:bg-neutral-50 hover:text-brand-ink dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-brand-sky/50 dark:hover:bg-neutral-800 dark:hover:text-white">
                                    <ArrowLeft size={16} aria-hidden="true" />
                                    <span>Voltar</span>
                                </button>
                            ) : <span />}
                            {!isResult && (
                                <button type="button" onClick={() => changeStep(step + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-ink px-5 py-2.5 text-body-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-blue-dark">
                                    <span>{step === resultStep - 1 ? 'Ver resultado' : 'Avançar'}</span>
                                    <ArrowRight size={16} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </div>

                    {!isResult && (
                        <LivePayslipSidebar
                            {...actions} state={state} courtConfig={courtConfig} agencyName={agencyName}
                            resultRows={resultRows} dailiesResultRows={NO_DAILIES} calculationReady={calculationReady}
                            resultLabel={resultLabel} resultMessage={resultMessage} errorDetail={errorDetail ?? pendingDetail}
                            onViewFullResult={() => changeStep(resultStep)}
                        />
                    )}
                </div>

                <button type="button" {...mobileStepsTriggerProps} className="calculator-mobile-fab inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-brand-ink px-4 text-body-sm font-semibold text-white shadow-xl transition-colors hover:bg-brand-blue dark:border-brand-sky/40 dark:bg-brand-blue dark:hover:bg-brand-blue-dark">
                    <List size={18} aria-hidden="true" />
                    <span>Etapas</span>
                </button>

                <ActionFooter
                    {...actions} state={state} resultLabel={resultLabel} errorDetail={errorDetail}
                    calculationReady={calculationReady} resultMessage={resultMessage}
                    totalBruto={totals.payrollCredits} totalDescontos={totals.payrollDebits} alwaysShowOnXl={isResult}
                />
                <RemovedCardToast
                    removedCard={removed ? { ...removed, restore: () => {} } : null}
                    undoButtonRef={undoButtonRef}
                    onUndo={onUndoRemoved}
                    onDismiss={onDismissRemoved}
                />
                <FieldCalculator />
            </div>
        </>
    );
};
