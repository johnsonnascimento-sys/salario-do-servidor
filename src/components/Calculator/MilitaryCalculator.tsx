import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, ChevronDown, List } from 'lucide-react';
import { resolveEffectiveConstitutionalCeiling } from '../../services/config/constitutionalCeiling';
import type { CalculatorState, CourtConfig } from '../../types';
import type { MilitaryPayrollRules } from '../../types/militaryPayroll';
import type { PayslipResultRow } from '../../types/user';
import { formatCurrency } from '../../utils/calculations';
import { getPayrollTotals } from '../../utils/payrollPresentation';
import { toReferenceMonthIndex } from '../../utils/referenceDateUtils';
import { ActionFooter } from './ActionFooter';
import { CalculatorHeader } from './CalculatorHeader';
import { CalculatorNavigation } from './CalculatorNavigation';
import { CalculatorResultStep } from './CalculatorResultStep';
import type { CalculatorSearchDestination } from './calculatorSearchIndex';
import { CALCULATOR_SECTION_GROUPS } from './calculatorSections';
import { CalculatorStepHeader } from './CalculatorStepHeader';
import { FieldCalculator } from './FieldCalculator';
import { calculatorTargetClass, useCalculatorTargetFocus } from './hooks/useCalculatorTargetFocus';
import { LivePayslipSidebar } from './LivePayslipSidebar';
import type { MilitaryRemovedNotice } from './MilitaryEventsSection';
import { MilitaryMemorySection } from './MilitaryMemorySection';
import {
    buildMilitarySearchIndex,
    MILITARY_HASH_STEP_MAP,
    MILITARY_SECTIONS,
    MILITARY_STEP,
    militaryStepBadges,
} from './militarySections';
import { MilitaryStepFields } from './MilitaryStepFields';
import { MobileResultsBar } from './MobileResultsBar';
import { RemovedCardToast } from './RemovedCardToast';
import { styles } from './styles';

export interface MilitaryCalculatorProps {
    courtConfig: CourtConfig;
    agencyName?: string;
    /** Estado com o resultado do motor; as escolhas militares ficam em `state.military`. */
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

const RESULT_LABEL = 'Líquido do holerite';
const NO_DAILIES: PayslipResultRow[] = [];
const warningClass = 'rounded-xl border border-warning-300 bg-warning-50 p-4 text-body-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-200';

export const MilitaryCalculator: React.FC<MilitaryCalculatorProps> = (props: MilitaryCalculatorProps) => {
    const { courtConfig, agencyName, state, resultRows, calculationStatus, calculationError, resultMessage, update, updateMany, actions, barHeight, feedback } = props;
    const rules: MilitaryPayrollRules = courtConfig.militaryPayroll!;
    const location = useLocation();
    const calculationReady = calculationStatus === 'ready';
    const [step, setStep] = useState<number>(() => {
        if (location.hash && Object.hasOwn(MILITARY_HASH_STEP_MAP, location.hash)) {
            return MILITARY_HASH_STEP_MAP[location.hash];
        }
        return MILITARY_STEP.competence;
    });
    const [searchDestination, setSearchDestination] = useState<CalculatorSearchDestination | null>(null);
    const [mobileStepsOpen, setMobileStepsOpen] = useState(false);
    const [removedNotice, setRemovedNotice] = useState<MilitaryRemovedNotice | null>(null);
    const mobileStepsTrigger = useRef<HTMLButtonElement | null>(null);
    const undoButtonRef = useRef<HTMLButtonElement>(null);
    const stepHeadingRef = useRef<HTMLHeadingElement>(null);
    const focusTarget = useCalculatorTargetFocus();

    const { military, padrao } = state;
    const searchEntries = useMemo(() => buildMilitarySearchIndex(courtConfig, { military, padrao }), [courtConfig, military, padrao]);
    const totals = getPayrollTotals(state, resultRows, NO_DAILIES);
    const ceiling = resolveEffectiveConstitutionalCeiling(
        courtConfig.constitutionalCeilingReference, courtConfig.constitutionalCeilingSubcap, state.anoRef, toReferenceMonthIndex(state.mesRef));
    const memory = calculationReady ? state.militaryMemory : undefined;
    // Sem abate ativo, a base da previdência é a remuneração inteira do mês (descontando créditos avulsos).
    const manualPension = (memory?.manualRubrics ?? []).filter(item => item.tipo === 'C' && item.incidePrevidencia)
        .reduce((sum, item) => sum + item.amount, 0);
    const officialMonthlyBase = memory ? Math.max(0, memory.pension.base - manualPension) : 0;
    const aboveCeiling = Boolean(ceiling && memory && !memory.ceiling && officialMonthlyBase > ceiling.amount);
    const badges = useMemo(() => militaryStepBadges(rules, state, { aboveCeiling }), [rules, state, aboveCeiling]);

    const changeStep = (nextStep: number) => {
        setSearchDestination(null);
        setStep(nextStep);
        window.requestAnimationFrame(() => {
            stepHeadingRef.current?.focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: 'instant' });
        });
    };

    const selectSearchResult = (destination: CalculatorSearchDestination) => {
        setStep(destination.step);
        setSearchDestination({ ...destination });
    };

    useEffect(() => {
        if (!location.hash) return;
        setSearchDestination(null);
        if (Object.hasOwn(MILITARY_HASH_STEP_MAP, location.hash)) {
            setStep(MILITARY_HASH_STEP_MAP[location.hash]);
        }
    }, [location.hash]);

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

    useEffect(() => {
        if (removedNotice) undoButtonRef.current?.focus({ preventScroll: true });
    }, [removedNotice]);

    const handleUndoRemoved = () => {
        if (!removedNotice) return;
        const { restore, cardId } = removedNotice;
        if (state.military) update('military', { ...state.military, ...restore(state.military) });
        setRemovedNotice(null);
        window.requestAnimationFrame(() => {
            const card = document.getElementById(cardId);
            if (card?.getClientRects?.().length) card.focus();
        });
    };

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

    const section = MILITARY_SECTIONS[step];
    const group = CALCULATOR_SECTION_GROUPS.find(item => item.id === section.groupId);
    const isResult = step === MILITARY_STEP.result;
    const viewResult = () => changeStep(MILITARY_STEP.result);
    const reviewCeiling = () => selectSearchResult({
        kind: 'element', step: MILITARY_STEP.discounts, elementId: 'abate-teto-card',
    });

    return (
        <>
            <MobileResultsBar
                {...actions} resultLabel={RESULT_LABEL} calculationReady={calculationReady} resultMessage={resultMessage}
                liquido={state.liquido} totalBruto={totals.payrollCredits} totalDescontos={totals.payrollDebits}
            />
            <div className="calculator-workspace calculator-shell flex flex-col" style={{ '--calculator-bar-height': `${barHeight}px` } as React.CSSProperties}>
                <CalculatorHeader
                    agencyName={agencyName} courtConfig={courtConfig} onSelectSearchResult={selectSearchResult}
                    searchEntries={searchEntries} searchSections={MILITARY_SECTIONS}
                />
                <div className="calculator-layout">
                    <CalculatorNavigation
                        sections={MILITARY_SECTIONS} step={step} onChange={changeStep} badges={badges}
                        mobileOpen={mobileStepsOpen} onCloseMobile={closeMobileSteps}
                    />
                    <div data-calculator-content className="calculator-content">
                        <CalculatorStepHeader
                            title={section.label} description={section.description} headingRef={stepHeadingRef}
                            groupLabel={group?.label} stepIndex={step} totalSteps={MILITARY_SECTIONS.length}
                            mobileStep={`Etapa ${step + 1} de ${MILITARY_SECTIONS.length}`}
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

                        <div className="space-y-5">
                            {calculationStatus === 'error' && !isResult && (
                                <div id="calculator-error" role="alert" className="rounded-xl border border-error-300 bg-error-50 p-4 text-body text-error-700 dark:border-error-800 dark:bg-error-900/20 dark:text-error-300">
                                    <p className="font-semibold">Não foi possível calcular esta simulação</p>
                                    <p className="mt-1">{calculationError}</p>
                                </div>
                            )}
                            {Boolean(memory?.pendingWarnings?.length) && (
                                <div role="status" className="rounded-xl border border-warning-300 bg-warning-50 p-4 text-body-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-200">
                                    <p className="flex items-center gap-2 font-bold">
                                        <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
                                        Líquido não definitivo
                                    </p>
                                    <ul className="mt-2 list-disc space-y-1 pl-5">
                                        {memory!.pendingWarnings!.map(warning => <li key={warning}>{warning}</li>)}
                                    </ul>
                                </div>
                            )}
                            {!isResult && (
                                <form className={`${calculatorTargetClass} space-y-5`} onSubmit={event => event.preventDefault()} aria-label={section.label}>
                                    <MilitaryStepFields
                                        step={step}
                                        courtConfig={courtConfig}
                                        state={state}
                                        calculationReady={calculationReady}
                                        calculationError={calculationError}
                                        ceiling={ceiling}
                                        aboveCeiling={aboveCeiling}
                                        update={update}
                                        updateMany={updateMany}
                                        onRemoved={setRemovedNotice}
                                    />
                                </form>
                            )}
                            {(isResult || step === MILITARY_STEP.competence) && (
                                <p className={warningClass}>
                                    Versão beta, ainda sem conferência com holerite real. Alíquota da previdência, base de incidência e valor da insalubridade estão a conferir.
                                </p>
                            )}
                            {isResult && (
                                <>
                                    {aboveCeiling && ceiling && (
                                        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning-300 bg-warning-50 p-4 text-body-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-200">
                                            <p className="flex items-start gap-2">
                                                <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                                                <span>
                                                    A remuneração do mês passa do subteto de {formatCurrency(ceiling.amount)}. O abate-teto da PM ainda não está ativado.
                                                </span>
                                            </p>
                                            <button type="button" onClick={reviewCeiling} className="min-h-11 font-semibold underline underline-offset-4">
                                                Revisar em Descontos
                                            </button>
                                        </div>
                                    )}
                                    <CalculatorResultStep
                                        hidden={false} calculationPending={null} onlyEmptyRetroDrafts={false} pendingRubrics={[]} pendingAction={null}
                                        effectiveState={state} resultRows={resultRows} dailiesResultRows={NO_DAILIES}
                                        calculationReady={calculationReady} calculationStatus={calculationStatus}
                                        calculationError={calculationError} displayCalculationError={calculationError}
                                        pensionConfigurationPending={false} resultMessage={resultMessage} isCeilingPending={false}
                                        courtConfig={courtConfig} agencyName={agencyName} styles={styles} update={update} onReviewCeiling={reviewCeiling}
                                        onExportPDF={actions.onExportPDF} onExportExcel={actions.onExportExcel} onSavePayslip={actions.onSavePayslip}
                                        canSaveOrExport={actions.canSaveOrExport} savingPayslip={actions.savingPayslip}
                                    />
                                    {calculationReady && <MilitaryMemorySection state={state} ceiling={ceiling} />}
                                </>
                            )}
                        </div>

                        <div className="mt-8 flex items-center justify-between gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
                            {step > MILITARY_STEP.competence ? (
                                <button type="button" onClick={() => changeStep(step - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-body-sm font-semibold text-neutral-700 transition-colors hover:border-brand-blue/40 hover:bg-neutral-50 hover:text-brand-ink dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-brand-sky/50 dark:hover:bg-neutral-800 dark:hover:text-white">
                                    <ArrowLeft size={16} aria-hidden="true" />
                                    <span>Voltar</span>
                                </button>
                            ) : <span />}
                            {!isResult && (
                                <button type="button" onClick={() => changeStep(step + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-ink px-5 py-2.5 text-body-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-blue-dark">
                                    <span>{step === MILITARY_STEP.notes ? 'Ver resultado' : 'Avançar'}</span>
                                    <ArrowRight size={16} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </div>

                    {!isResult && (
                        <LivePayslipSidebar
                            {...actions} state={state} courtConfig={courtConfig} agencyName={agencyName}
                            resultRows={resultRows} dailiesResultRows={NO_DAILIES} calculationReady={calculationReady}
                            resultLabel={RESULT_LABEL} resultMessage={resultMessage} errorDetail={calculationError} onViewFullResult={viewResult}
                        />
                    )}
                </div>

                <button type="button" {...mobileStepsTriggerProps} className="calculator-mobile-fab inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-brand-ink px-4 text-body-sm font-semibold text-white shadow-xl transition-colors hover:bg-brand-blue dark:border-brand-sky/40 dark:bg-brand-blue dark:hover:bg-brand-blue-dark">
                    <List size={18} aria-hidden="true" />
                    <span>Etapas</span>
                </button>

                <ActionFooter
                    {...actions} state={state} resultLabel={RESULT_LABEL} errorDetail={calculationError}
                    calculationReady={calculationReady} resultMessage={resultMessage}
                    totalBruto={totals.payrollCredits} totalDescontos={totals.payrollDebits} alwaysShowOnXl={isResult}
                />
                <RemovedCardToast
                    removedCard={removedNotice ? { name: removedNotice.name, cardId: removedNotice.cardId, restore: () => {} } : null}
                    undoButtonRef={undoButtonRef}
                    onUndo={handleUndoRemoved}
                    onDismiss={() => setRemovedNotice(null)}
                />
                <FieldCalculator />
            </div>
        </>
    );
};
