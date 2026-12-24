import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, ChevronDown, List } from 'lucide-react';
import { getPayrollTotals } from '../utils/payrollPresentation';
import { useCalculator } from '../hooks/useCalculator';
import { styles } from '../components/Calculator/styles';
import { GlobalSettings } from '../components/Calculator/GlobalSettings';
import { CalculatorHeader } from '../components/Calculator/CalculatorHeader';
import { CalculatorStepHeader } from '../components/Calculator/CalculatorStepHeader';
import { DynamicPayrollForm } from '../components/Calculator/DynamicPayrollForm';
import { ObservationsSection } from '../components/Calculator/ObservationsSection';
import { CalculatorNavigation } from '../components/Calculator/CalculatorNavigation';
import {
    CALCULATOR_HASH_STEP_MAP,
    CALCULATOR_SECTIONS,
    CALCULATOR_STEP,
    getCalculatorSectionGroup,
} from '../components/Calculator/calculatorSections';
import {
    computeCalculatorStepBadges,
    deriveCalculatorStatusSummary,
} from '../components/Calculator/calculatorStepBadges';
import type { CalculatorSearchDestination } from '../components/Calculator/calculatorSearchIndex';
import { calculatorTargetClass, useCalculatorTargetFocus } from '../components/Calculator/hooks/useCalculatorTargetFocus';
import { CalculatorStatusView } from '../components/Calculator/CalculatorStatusView';
import { CalculatorResultStep } from '../components/Calculator/CalculatorResultStep';
import { LivePayslipSidebar } from '../components/Calculator/LivePayslipSidebar';
import { useCalculatorRestore } from '../components/Calculator/hooks/useCalculatorRestore';
import { ActionFooter } from '../components/Calculator/ActionFooter';
import { MobileResultsBar } from '../components/Calculator/MobileResultsBar';
import { FieldCalculator } from '../components/Calculator/FieldCalculator';
import { HubOrgSelectorView } from '../components/Calculator/HubOrgSelectorView';
import { HubOrgSwitcherModal } from '../components/Calculator/HubOrgSwitcherModal';
import { useCalculatorHub } from '../components/Calculator/hooks/useCalculatorHub';
import { MilitaryCalculator } from '../components/Calculator/MilitaryCalculator';
import { resolveOrgCapabilities } from '../services/config/orgCapabilities';
import DonationModal from '../components/DonationModal';
import { INITIAL_STATE } from '../types';
import { clearLegacyCalculatorStorage } from '../utils/privateSessionStorage';
import { hydrateCalculatorState } from '../utils/calculatorState';
import { CalculatorNavigationState } from '../types/calculatorRestore';

export default function Calculator() {
    const {
        state, effectiveState, calculationStatus, calculationError, calculationPending,
        pensionContexts, calculationReady, isCeilingEstimate, canSaveOrExport,
        loadingAgency, agencyError, update, updateMany, updateSubstDays,
        courtConfig, loadingConfig, resultRows, dailiesResultRows, exportError,
        donationModalOpen, setDonationModalOpen, handleDonationComplete,
        initiateExportPDF, initiateExportExcel, navigate, pendingExportType,
        addRubrica, removeRubrica, updateRubrica, setState, agencyName, activeHub,
        configError, unavailableStatus, saveCurrentPayslip, savingPayslip,
    } = useCalculator();

    const location = useLocation();
    const navigationState = location.state as CalculatorNavigationState | null;
    const editPayslipId = new URLSearchParams(location.search).get('editPayslipId') || '';
    const startBlank = Boolean(navigationState?.startBlank);
    const restoreSnapshot = navigationState?.restoreSnapshot;
    const preserveRestoredGlobals = Boolean(editPayslipId || restoreSnapshot?.calculatorState);
    const { formKey, restoreReady, restoreError, markCleared } = useCalculatorRestore({
        editPayslipId, locationKey: location.key, startBlank, restoreSnapshot, setState,
    });

    const [saveFeedback, setSaveFeedback] = useState('');
    const [barHeight, setBarHeight] = useState(120);
    const [step, setStep] = useState<number>(CALCULATOR_STEP.competence);
    const [mobileStepsOpen, setMobileStepsOpen] = useState(false);
    const mobileStepsTrigger = useRef<HTMLButtonElement | null>(null);
    const [searchDestination, setSearchDestination] = useState<CalculatorSearchDestination | null>(null);
    const stepHeadingRef = useRef<HTMLHeadingElement>(null);
    const focusSearchTarget = useCalculatorTargetFocus();
    const initialScrollDone = useRef(false);

    const mobileStepsTriggerProps = {
        'aria-haspopup': 'dialog' as const,
        'aria-expanded': mobileStepsOpen,
        'aria-controls': mobileStepsOpen ? 'calculator-mobile-navigation' : undefined,
        onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
            mobileStepsTrigger.current = event.currentTarget;
            setMobileStepsOpen(true);
        },
    };

    const closeMobileSteps = useCallback((restoreFocus = true) => {
        setMobileStepsOpen(false);
        if (restoreFocus) mobileStepsTrigger.current?.focus({ preventScroll: true });
    }, []);

    useLayoutEffect(() => {
        const previousScrollRestoration = window.history.scrollRestoration;
        window.history.scrollRestoration = 'manual';
        window.scrollTo(0, 0);
        return () => { window.history.scrollRestoration = previousScrollRestoration; };
    }, []);

    useEffect(() => {
        if (initialScrollDone.current || loadingConfig || loadingAgency || !restoreReady) return;
        initialScrollDone.current = true;
        const frame = window.requestAnimationFrame(() => window.scrollTo(0, 0));
        return () => window.cancelAnimationFrame(frame);
    }, [loadingConfig, loadingAgency, restoreReady]);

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
        const { hash } = location;
        if (!hash) return;
        setSearchDestination(null);
        if (Object.hasOwn(CALCULATOR_HASH_STEP_MAP, hash)) {
            setStep(CALCULATOR_HASH_STEP_MAP[hash]);
        }
    }, [location.hash]);

    useEffect(() => {
        const { hash } = location;
        if (!hash || loadingConfig || loadingAgency || !restoreReady) return;
        const frame = window.requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
        return () => window.cancelAnimationFrame(frame);
    }, [location.hash, loadingConfig, loadingAgency, restoreReady, step]);

    useEffect(() => {
        if (typeof ResizeObserver === 'undefined') return;
        const bars = Array.from(document.querySelectorAll<HTMLElement>('[data-calculator-results-bar]'));
        const measure = () => setBarHeight(Math.max(0, ...bars.map(bar => bar.getBoundingClientRect().height)));
        const observer = new ResizeObserver(measure);
        bars.forEach(bar => observer.observe(bar));
        measure();
        return () => observer.disconnect();
    }, [loadingAgency, loadingConfig, restoreReady, restoreError, agencyError, configError, step]);

    const handleSavePayslip = async () => {
        try {
            const result = await saveCurrentPayslip();
            if (result.success) {
                setSaveFeedback(result.mode === 'updated'
                    ? 'Holerite atualizado com sucesso na sua área.'
                    : 'Holerite salvo com sucesso na sua área.');
            } else if (result.reason === 'auth') {
                setSaveFeedback('Faça login para salvar holerites na sua área.');
            } else {
                setSaveFeedback('Aguarde a conclusão do cálculo antes de salvar.');
            }
        } catch (error) {
            setSaveFeedback((error as Error).message || 'Falha ao salvar holerite. Tente novamente.');
        }
    };

    const openMyPayslips = () => navigate('/minha-area/holerites');

    const handleClearCalculator = () => {
        if (!window.confirm('Limpar todos os dados preenchidos da calculadora?')) return;
        clearLegacyCalculatorStorage();
        setState(hydrateCalculatorState(INITIAL_STATE));
        setSaveFeedback('Os dados da calculadora foram limpos.');
        markCleared();
    };

    const isCeilingPending = calculationStatus === 'ceiling_pending';
    const stepBadges = useMemo(
        () => computeCalculatorStepBadges({
            state: effectiveState, calculationStatus, calculationPending, calculationError, isCeilingPending,
        }),
        [effectiveState, calculationStatus, calculationPending, calculationError, isCeilingPending]
    );
    const payrollTotals = useMemo(
        () => getPayrollTotals(effectiveState, resultRows, dailiesResultRows),
        [effectiveState, resultRows, dailiesResultRows]
    );
    const {
        emptyRetroDraftIds, onlyEmptyRetroDrafts, pensionFeedback,
        displayCalculationError, errorDetail, resultMessage, resultLabel,
    } = deriveCalculatorStatusSummary({
        state, effectiveState, calculationStatus, calculationError,
        isCeilingEstimate, hasDailiesRows: dailiesResultRows.length > 0,
    });

    const {
        hub, hubMembers, loadingHubMembers, switcherOpen, openSwitcher, closeSwitcher,
        selectHubOrg, switchFeedback, dismissSwitchFeedback, isGeneralHubProfile,
    } = useCalculatorHub({ routeHub: activeHub, courtConfig, state, setState, navigate, locationSearch: location.search });
    const loading = loadingConfig || loadingAgency;
    const unavailable = Boolean(agencyError || configError || !courtConfig);
    const resolvedAgencyName = activeHub ? activeHub.org_name : loadingAgency || agencyError ? undefined : agencyName;
    const header = (
        <CalculatorHeader
            agencyName={resolvedAgencyName} courtConfig={courtConfig ?? undefined} onSelectSearchResult={selectSearchResult}
            onOpenOrgSwitcher={hub && !activeHub ? openSwitcher : undefined}
            orgSwitcherLabel={hub && !activeHub ? 'Trocar tribunal' : undefined}
        />
    );
    if (activeHub) return <HubOrgSelectorView header={header} hub={activeHub} members={hubMembers} loading={loadingHubMembers} onSelectOrg={selectHubOrg} />;

    if (loading || unavailable || !courtConfig || restoreError || !restoreReady) {
        const message = loading
            ? 'Carregando…'
            : unavailable
                ? agencyError || configError || 'Configuração indisponível.'
                : restoreError || 'Carregando holerite salvo…';
        return (
            <CalculatorStatusView
                header={header} loading={loading} unavailable={unavailable}
                unavailableStatus={unavailableStatus} restoreError={restoreError} message={message}
            />
        );
    }

    // Folha de militar estadual: tela própria, sem os campos dos servidores civis federais.
    if (courtConfig.militaryPayroll) {
        return (
            <div className="calculator-workspace calculator-shell flex flex-col" style={{ '--calculator-bar-height': '72px' } as React.CSSProperties}>
                <CalculatorHeader agencyName={resolvedAgencyName} />
                <MilitaryCalculator key={courtConfig.orgSlug} courtConfig={courtConfig} />
            </div>
        );
    }

    const currentSection = CALCULATOR_SECTIONS[step];
    const currentGroup = getCalculatorSectionGroup(step);
    const isMpu = resolveOrgCapabilities(courtConfig).career.normativeProfile === 'mpu';
    const stepDescription = isMpu && currentSection.descriptionMpu
        ? currentSection.descriptionMpu
        : courtConfig.transportIndemnity?.enabled
            ? currentSection.descriptionWithTransportIndemnity ?? currentSection.description
            : currentSection.description;
    const reviewPendingAssessment = () => selectSearchResult({
        kind: 'element', step: CALCULATOR_STEP.pension, elementId: 'pension-retro-form',
    });
    const reviewCeilingAssessment = () => selectSearchResult({
        kind: 'element', step: CALCULATOR_STEP.discounts, elementId: 'abate-teto-card',
    });
    const isResultStep = step === CALCULATOR_STEP.result;
    const pendingActionClass = isResultStep
        ? 'min-h-11 rounded-xl bg-brand-ink px-4 font-semibold text-white transition-colors hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-blue-dark'
        : 'min-h-11 font-semibold underline underline-offset-4';
    const pendingAction = onlyEmptyRetroDrafts ? (
        <button
            type="button"
            className={pendingActionClass}
            onClick={() => update('pensionRetroEntries', (state.pensionRetroEntries ?? []).filter(entry => !emptyRetroDraftIds.includes(entry.id)))}
        >
            Descartar competência vazia
        </button>
    ) : (
        <button type="button" className={pendingActionClass} onClick={reviewPendingAssessment}>
            Revisar apuração
        </button>
    );
    const pendingRubrics = calculationPending
        ? state.rubricasExtras.filter(rubrica => calculationPending.rubricaIds.includes(rubrica.id))
        : [];

    return (
        <>
            <MobileResultsBar
                resultLabel={resultLabel} calculationReady={calculationReady} canSaveOrExport={canSaveOrExport}
                resultMessage={resultMessage} savingPayslip={savingPayslip} liquido={effectiveState.liquido}
                totalBruto={payrollTotals.payrollCredits} totalDescontos={payrollTotals.payrollDebits}
                onExportPDF={initiateExportPDF} onExportExcel={initiateExportExcel}
                onSavePayslip={handleSavePayslip} onOpenPayslips={openMyPayslips} onClearCalculator={handleClearCalculator}
            />

            <div className="calculator-workspace calculator-shell flex flex-col" style={{ '--calculator-bar-height': `${barHeight}px` } as React.CSSProperties}>
                {header}
                <div className="calculator-layout">
                    <CalculatorNavigation
                        step={step} onChange={changeStep} mobileOpen={mobileStepsOpen}
                        onCloseMobile={closeMobileSteps} badges={stepBadges}
                    />
                    <div data-calculator-content className="calculator-content">
                        <CalculatorStepHeader
                            title={currentSection.label} description={stepDescription} headingRef={stepHeadingRef}
                            groupLabel={currentGroup.label} stepIndex={step} totalSteps={CALCULATOR_SECTIONS.length}
                            mobileStep={`Etapa ${step + 1} de ${CALCULATOR_SECTIONS.length}`}
                            mobileAction={
                                <button
                                    type="button" aria-label="Abrir etapas da simulação" {...mobileStepsTriggerProps}
                                    className="calculator-mobile-grid h-11 w-11 shrink-0 place-items-center rounded-full border border-brand-blue/20 bg-brand-blue/10 text-brand-blue transition-colors hover:bg-brand-blue/15 dark:border-brand-sky/30 dark:bg-brand-sky/15 dark:text-brand-sky"
                                >
                                    <ChevronDown size={20} aria-hidden="true" />
                                </button>
                            }
                        />

                        {(saveFeedback || exportError || switchFeedback) && (
                            <div role="status" aria-live="polite" className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-brand-blue/25 bg-brand-blue/5 p-4 text-body text-brand-ink dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-neutral-100">
                                <div className="space-y-1">
                                    <p>{exportError || saveFeedback || switchFeedback?.title}</p>
                                    {!exportError && !saveFeedback && switchFeedback?.adjustments.length ? (
                                        <ul className="list-disc pl-5 text-body-xs text-neutral-700 dark:text-neutral-300">
                                            {switchFeedback.adjustments.map((item) => <li key={item}>{item}</li>)}
                                        </ul>
                                    ) : null}
                                </div>
                                {!exportError && (
                                    <button type="button" aria-label="Fechar mensagem" className="min-h-11 shrink-0 px-2 font-semibold text-brand-blue dark:text-brand-sky" onClick={() => { setSaveFeedback(''); dismissSwitchFeedback(); }}>
                                        Fechar
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="space-y-5">
                            <section id="competencia" tabIndex={-1} aria-label="Competência" className={calculatorTargetClass} hidden={step !== CALCULATOR_STEP.competence}>
                                <GlobalSettings
                                    key={`global-settings-${formKey}`} state={effectiveState} update={update}
                                    courtConfig={courtConfig} styles={styles} preserveRestoredGlobals={preserveRestoredGlobals}
                                    onOpenOrgSwitcher={hub ? openSwitcher : undefined} isGeneralHubProfile={isGeneralHubProfile}
                                />
                            </section>

                            {calculationStatus === 'error' && (
                                <div id="calculator-error" role="alert" aria-live="polite" className="rounded-xl border border-error-300 bg-error-50 p-4 text-body text-error-700 dark:border-error-800 dark:bg-error-900/20 dark:text-error-300">
                                    <p className="font-semibold">{pensionFeedback?.title || 'Não foi possível calcular esta simulação'}</p>
                                    <p className="mt-1">{displayCalculationError || 'O cálculo retornou um erro sem descrição. Seus dados preenchidos foram mantidos.'}</p>
                                    {pensionFeedback && <a href="#funpresp-settings" className="mt-2 inline-block font-semibold underline">Ver dados da Funpresp</a>}
                                </div>
                            )}

                            {calculationPending && !isResultStep && (
                                <div id="calculator-pension-pending" className="flex flex-wrap items-center justify-between gap-x-4 rounded-xl border border-warning-300 bg-warning-50 px-3.5 py-2 text-body-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-200">
                                    <p className="flex items-center gap-2" role="status">
                                        <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
                                        {onlyEmptyRetroDrafts ? 'Há uma competência anterior vazia.' : 'A apuração previdenciária precisa de revisão.'}
                                    </p>
                                    {pendingAction}
                                </div>
                            )}

                            {isCeilingPending && !isResultStep && step !== CALCULATOR_STEP.discounts && (
                                <div id="calculator-ceiling-pending" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-warning-300 bg-warning-50 px-3.5 py-2 text-body-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-200">
                                    <p className="flex items-center gap-2" role="status">
                                        <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
                                        <span>{displayCalculationError || 'Abate-teto pendente: revise as parcelas incluídas na base do teto.'}</span>
                                    </p>
                                    <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={reviewCeilingAssessment}>
                                        Revisar abate-teto
                                    </button>
                                </div>
                            )}

                            <DynamicPayrollForm
                                step={step}
                                presetSearchDestination={searchDestination?.kind === 'preset' && searchDestination.step === step ? searchDestination : null}
                                onSearchFallback={focusSearchFallback} calculationReady={calculationReady}
                                pensionPending={Boolean(calculationPending)} updateMany={updateMany}
                                pensionContexts={pensionContexts} calculationError={calculationError}
                                key={`dynamic-payroll-form-${formKey}`} inputState={state}
                                preserveRestoredGlobals={preserveRestoredGlobals} resultRows={resultRows}
                                state={effectiveState} update={update} updateSubstDays={updateSubstDays}
                                courtConfig={courtConfig} addRubrica={addRubrica} removeRubrica={removeRubrica}
                                updateRubrica={updateRubrica} styles={styles}
                            />

                            {step === CALCULATOR_STEP.notes && (
                                <ObservationsSection state={effectiveState} update={update} styles={styles} />
                            )}

                            <CalculatorResultStep
                                hidden={!isResultStep} calculationPending={calculationPending}
                                onlyEmptyRetroDrafts={onlyEmptyRetroDrafts} pendingRubrics={pendingRubrics}
                                pendingAction={pendingAction} effectiveState={effectiveState}
                                resultRows={resultRows} dailiesResultRows={dailiesResultRows}
                                calculationReady={calculationReady} calculationStatus={calculationStatus}
                                calculationError={calculationError} displayCalculationError={displayCalculationError}
                                pensionConfigurationPending={Boolean(pensionFeedback?.configuration)}
                                resultMessage={resultMessage} isCeilingPending={isCeilingPending}
                                courtConfig={courtConfig} agencyName={resolvedAgencyName} styles={styles} update={update}
                                onReviewCeiling={reviewCeilingAssessment} onExportPDF={initiateExportPDF}
                                onExportExcel={initiateExportExcel} onSavePayslip={handleSavePayslip}
                                canSaveOrExport={canSaveOrExport} savingPayslip={savingPayslip}
                            />
                        </div>

                        <div className="mt-8 flex items-center justify-between gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
                            {step > CALCULATOR_STEP.competence ? (
                                <button type="button" onClick={() => changeStep(step - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-body-sm font-semibold text-neutral-700 transition-colors hover:border-brand-blue/40 hover:bg-neutral-50 hover:text-brand-ink dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-brand-sky/50 dark:hover:bg-neutral-800 dark:hover:text-white">
                                    <ArrowLeft size={16} aria-hidden="true" />
                                    <span>Voltar</span>
                                </button>
                            ) : <span />}
                            {!isResultStep && (
                                <button type="button" onClick={() => changeStep(step + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-ink px-5 py-2.5 text-body-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-blue-dark">
                                    <span>{step === CALCULATOR_STEP.notes ? 'Ver resultado' : 'Avançar'}</span>
                                    <ArrowRight size={16} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </div>

                    {!isResultStep && (
                        <LivePayslipSidebar
                            state={effectiveState} courtConfig={courtConfig} agencyName={resolvedAgencyName}
                            resultRows={resultRows} dailiesResultRows={dailiesResultRows}
                            calculationReady={calculationReady} canSaveOrExport={canSaveOrExport}
                            resultLabel={resultLabel} resultMessage={resultMessage} errorDetail={errorDetail}
                            savingPayslip={savingPayslip} onViewFullResult={() => changeStep(CALCULATOR_STEP.result)}
                            onSavePayslip={handleSavePayslip} onExportPDF={initiateExportPDF}
                            onExportExcel={initiateExportExcel} onOpenPayslips={openMyPayslips}
                            onClearCalculator={handleClearCalculator}
                        />
                    )}
                </div>

                <button type="button" {...mobileStepsTriggerProps} className="calculator-mobile-fab inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-brand-ink px-4 text-body-sm font-semibold text-white shadow-xl transition-colors hover:bg-brand-blue dark:border-brand-sky/40 dark:bg-brand-blue dark:hover:bg-brand-blue-dark">
                    <List size={18} aria-hidden="true" />
                    <span>Etapas</span>
                </button>

                <ActionFooter
                    resultLabel={resultLabel} errorDetail={errorDetail} calculationReady={calculationReady}
                    canSaveOrExport={canSaveOrExport} resultMessage={resultMessage} state={effectiveState}
                    totalBruto={payrollTotals.payrollCredits} totalDescontos={payrollTotals.payrollDebits}
                    alwaysShowOnXl={isResultStep} onExportPDF={initiateExportPDF} onExportExcel={initiateExportExcel}
                    onSavePayslip={handleSavePayslip} onOpenPayslips={openMyPayslips}
                    savingPayslip={savingPayslip} onClearCalculator={handleClearCalculator}
                />

                <DonationModal
                    isOpen={donationModalOpen && canSaveOrExport} onClose={() => setDonationModalOpen(false)}
                    onDownloadReady={handleDonationComplete} exportType={pendingExportType} countdownSeconds={10}
                />
                <FieldCalculator />
                {hub && <HubOrgSwitcherModal open={switcherOpen} onClose={closeSwitcher} hub={hub} members={hubMembers} currentOrgSlug={courtConfig.orgSlug} onSelectOrg={selectHubOrg} />}
            </div>
        </>
    );
}
