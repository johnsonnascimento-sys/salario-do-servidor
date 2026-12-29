import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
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
import { MobileStepsButton, StepActions, useMobileSteps } from './MobileSteps';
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
        onOpenAccount?: () => void;
    };
    barHeight: number;
    /** Aviso de salvamento ou exportação. */
    feedback?: React.ReactNode;
    /** Etapa recuperada do rascunho da aba: vale mais que a do endereço. */
    restoredStep?: number;
    onStepChange?: (step: number) => void;
}

export interface StatePayrollStepView {
    step: number;
    section: CalculatorSection;
    isResult: boolean;
    /** Abre a etapa e leva o foco ao cartão. */
    goTo: (destination: CalculatorSearchDestination) => void;
}

interface Props extends Pick<StatePayrollCalculatorProps,
    'courtConfig' | 'agencyName' | 'state' | 'resultRows' | 'resultMessage' | 'actions' | 'barHeight' | 'feedback' | 'restoredStep' | 'onStepChange'> {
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
        restoredStep, onStepChange,
    } = props;
    const resultStep = sections.length - 1;
    const location = useLocation();
    const [step, setStep] = useState<number>(() => (
        restoredStep !== undefined ? Math.min(restoredStep, resultStep)
            : location.hash && Object.hasOwn(hashSteps, location.hash) ? hashSteps[location.hash] : 0
    ));
    const openedHash = useRef(restoredStep !== undefined ? location.hash : null);
    const [searchDestination, setSearchDestination] = useState<CalculatorSearchDestination | null>(null);
    const mobileSteps = useMobileSteps();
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

    useEffect(() => { onStepChange?.(step); }, [step, onStepChange]);

    useEffect(() => {
        if (!location.hash || location.hash === openedHash.current) return;
        openedHash.current = null;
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
                    searchEntries={searchEntries} searchSections={sections} onOpenAccount={actions.onOpenAccount}
                />
                <div className="calculator-layout">
                    <CalculatorNavigation
                        sections={sections} step={step} onChange={changeStep} badges={badges}
                        mobileOpen={mobileSteps.open} onCloseMobile={mobileSteps.close}
                    />
                    <div data-calculator-content className="calculator-content">
                        <CalculatorStepHeader
                            title={section.label} description={section.description} headingRef={stepHeadingRef}
                            groupLabel={group?.label} stepIndex={step} totalSteps={sections.length}
                            mobileStep={`Etapa ${step + 1} de ${sections.length}`}
                            mobileAction={<MobileStepsButton triggerProps={mobileSteps.triggerProps} />}
                        />
                        {feedback}

                        <div className="space-y-5">{children({ step, section, isResult, goTo })}</div>

                        <StepActions step={step} lastStep={resultStep} onChange={changeStep} triggerProps={mobileSteps.triggerProps} />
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
