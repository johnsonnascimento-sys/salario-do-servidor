import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { getPayrollTotals } from '../utils/payrollPresentation';
import { useCalculator } from '../hooks/useCalculator';
import { styles } from '../components/Calculator/styles';
import { GlobalSettings } from '../components/Calculator/GlobalSettings';
import { CalculatorHeader } from '../components/Calculator/CalculatorHeader';
import { CalculatorStepHeader } from '../components/Calculator/CalculatorStepHeader';
import { DynamicPayrollForm } from '../components/Calculator/DynamicPayrollForm';
import { ObservationsSection } from '../components/Calculator/ObservationsSection';
import { CalculatorNavigation } from '../components/Calculator/CalculatorNavigation';
import { MobileStepsButton, StepActions, useMobileSteps } from '../components/Calculator/MobileSteps';
import { DraftNotice } from '../components/Calculator/DraftNotice';
import { LoginNoticeDialog } from '../components/Calculator/LoginNoticeDialog';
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
import { CalculatorFeedback } from '../components/Calculator/CalculatorFeedback';
import { CalculatorStatusView } from '../components/Calculator/CalculatorStatusView';
import { CalculatorResultStep } from '../components/Calculator/CalculatorResultStep';
import { LivePayslipSidebar } from '../components/Calculator/LivePayslipSidebar';
import { useCalculatorRestore } from '../components/Calculator/hooks/useCalculatorRestore';
import { useCalculatorDraftAutosave } from '../components/Calculator/hooks/useCalculatorDraft';
import { ActionFooter } from '../components/Calculator/ActionFooter';
import { MobileResultsBar } from '../components/Calculator/MobileResultsBar';
import { FieldCalculator } from '../components/Calculator/FieldCalculator';
import { unlessInvalidEntry } from '../components/Calculator/invalidEntry';
import { HubOrgSelectorView } from '../components/Calculator/HubOrgSelectorView';
import { HubOrgSwitcherModal } from '../components/Calculator/HubOrgSwitcherModal';
import { useCalculatorHub } from '../components/Calculator/hooks/useCalculatorHub';
import { StatePayrollCalculator } from '../components/Calculator/StatePayrollCalculator';
import { resolveOrgCapabilities } from '../services/config/orgCapabilities';
import { CAREER_PARAM, suggestedCareerGratification } from '../services/config/catalogCareerSelection';
import { getSpecificGratificationOptionLabel, isActiveSpecificGratification } from '../utils/gratificationSelection';
import DonationModal from '../components/DonationModal';
import { INITIAL_STATE } from '../types';
import { clearLegacyCalculatorStorage } from '../utils/privateSessionStorage';
import { hydrateCalculatorState } from '../utils/calculatorState';
import { describePensionRegime } from '../utils/pensionRegimeStatus';
import { PENSION_REGIME_QUESTION_ID } from '../components/Calculator/PensionRegimeQuestion';
import { CalculatorNavigationState } from '../types/calculatorRestore';

export default function Calculator() {
    const {
        state, effectiveState, calculationStatus, calculationError, calculationPending,
        pensionContexts, regimeNets, calculationReady, isCeilingEstimate, canSaveOrExport,
        loadingAgency, agencyError, update, updateMany, updateSubstDays,
        courtConfig, loadingConfig, resultRows, dailiesResultRows, failedExport,
        donationModalOpen, setDonationModalOpen, exportPayslip, navigate,
        addRubrica, removeRubrica, updateRubrica, setState, agencyName, activeHub, savedNotice, dismissSavedNotice,
        configError, unavailableStatus, saveCurrentPayslip, savingPayslip, restoreSavedView,
        slug, account, sessionEpoch, draftToRestore, selectingCareer,
    } = useCalculator();

    const location = useLocation();
    const navigationState = location.state as CalculatorNavigationState | null;
    const editPayslipId = new URLSearchParams(location.search).get('editPayslipId') || '';
    const startBlank = Boolean(navigationState?.startBlank);
    const restoreSnapshot = navigationState?.restoreSnapshot;
    const preserveRestoredGlobals = Boolean(editPayslipId || restoreSnapshot?.calculatorState);
    const [step, setStep] = useState<number>(CALCULATOR_STEP.competence);
    const [restoredDraft, setRestoredDraft] = useState<{ step: number; session: string } | null>(null);
    const { formKey, restoreReady, restoreError, markCleared } = useCalculatorRestore({
        editPayslipId, locationKey: location.key, startBlank, restoreSnapshot, setState, onSavedView: restoreSavedView,
        draft: draftToRestore,
        onDraftRestored: savedStep => {
            const nextStep = Math.min(savedStep, CALCULATOR_STEP.result);
            setStep(nextStep);
            setRestoredDraft({ step: nextStep, session: draft.session });
        },
    });
    const draft = useCalculatorDraftAutosave({
        enabled: restoreReady && !editPayslipId && courtConfig?.orgSlug === slug?.toLowerCase(),
        state, step, slug, account, sessionEpoch, entryKey: location.key,
    });

    const [saveFeedback, setSaveFeedback] = useState('');
    const [loginTarget, setLoginTarget] = useState<{ path: string; draftKept: boolean } | null>(null);
    const [barHeight, setBarHeight] = useState(120);
    const mobileSteps = useMobileSteps();
    const [searchDestination, setSearchDestination] = useState<CalculatorSearchDestination | null>(null);
    const stepHeadingRef = useRef<HTMLHeadingElement>(null);
    const focusSearchTarget = useCalculatorTargetFocus();
    const initialScrollDone = useRef(false);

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
    }, [loadingAgency, loadingConfig, restoreReady, restoreError, agencyError, configError, step, formKey]);

    const askForLogin = (path: string) => setLoginTarget({ path, draftKept: draft.saveNow() });

    const handleSavePayslip = async () => {
        try {
            const result = await saveCurrentPayslip();
            if (result.success) {
                setSaveFeedback(result.mode === 'updated'
                    ? 'Holerite atualizado com sucesso na sua área.'
                    : 'Holerite salvo com sucesso na sua área.');
            } else if (result.reason === 'auth') {
                askForLogin(`/acesso?redirect=${encodeURIComponent(location.pathname)}`);
            } else {
                setSaveFeedback('Aguarde a conclusão do cálculo antes de salvar.');
            }
        } catch (error) {
            setSaveFeedback((error as Error).message || 'Falha ao salvar holerite. Tente novamente.');
        }
    };

    const openMyPayslips = () => {
        if (account) navigate('/minha-area/holerites');
        else askForLogin('/minha-area/holerites');
    };

    const clearCalculator = (question: string, feedback: string) => {
        if (!window.confirm(question)) return;
        clearLegacyCalculatorStorage();
        draft.forget();
        setRestoredDraft(null);
        restoreSavedView(null); setState(hydrateCalculatorState(INITIAL_STATE));
        setSaveFeedback(feedback);
        markCleared();
    };
    const handleClearCalculator = () =>
        clearCalculator('Limpar todos os dados preenchidos da calculadora?', 'Os dados da calculadora foram limpos.');
    const discardDraft = () =>
        clearCalculator('Apagar o rascunho e limpar os dados preenchidos?', 'Rascunho apagado. Os dados da calculadora foram limpos.');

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
    const loading = loadingConfig || loadingAgency || selectingCareer || draftToRestore.status === 'waiting';
    const unavailable = Boolean(agencyError || configError || !courtConfig);
    const resolvedAgencyName = activeHub ? activeHub.org_name : loadingAgency || agencyError || configError ? undefined : agencyName;
    const header = (
        <CalculatorHeader
            agencyName={resolvedAgencyName} courtConfig={courtConfig ?? undefined} onSelectSearchResult={selectSearchResult}
            onOpenOrgSwitcher={hub && !activeHub ? openSwitcher : undefined}
            orgSwitcherLabel={hub && !activeHub ? 'Trocar tribunal' : undefined} onOpenAccount={draft.keepForLogin}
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

    const gratification = step === CALCULATOR_STEP.basic && !preserveRestoredGlobals && !state.commissionProfile
        && !isActiveSpecificGratification(state.gratEspecificaTipo)
        ? suggestedCareerGratification(new URLSearchParams(location.search).get(CAREER_PARAM), state.cargo, courtConfig) : undefined;
    const showGratification = gratification && resolveOrgCapabilities(courtConfig).specificGratification.options.includes(gratification);
    const regimeStatus = describePensionRegime(effectiveState);
    const regimeNotice = regimeStatus && { status: regimeStatus, nets: regimeNets, onConfirm: () => selectSearchResult({ kind: 'element', step: CALCULATOR_STEP.basic, elementId: PENSION_REGIME_QUESTION_ID }) };
    const onExportPDF = unlessInvalidEntry(() => exportPayslip('pdf'));
    const onExportExcel = unlessInvalidEntry(() => exportPayslip('excel'));
    const payslipActions = {
        regimeNotice, canSaveOrExport, savingPayslip, onExportPDF, onExportExcel,
        onSavePayslip: unlessInvalidEntry(handleSavePayslip), onOpenPayslips: openMyPayslips, onOpenAccount: draft.keepForLogin, onClearCalculator: handleClearCalculator,
    };
    const feedback = (
        <>
            <DraftNotice restored={restoredDraft?.session === draft.session} blocked={draft.blocked} onDiscard={discardDraft} />
            <CalculatorFeedback
                failedExport={failedExport} onRetryExport={canSaveOrExport ? (failedExport === 'pdf' ? onExportPDF : onExportExcel) : undefined} saveFeedback={saveFeedback} switchFeedback={switchFeedback ?? savedNotice}
                onDismiss={() => { setSaveFeedback(''); dismissSwitchFeedback(); dismissSavedNotice(); }}
            />
        </>
    );
    const dialogs = (
        <>
            <DonationModal
                isOpen={donationModalOpen} onClose={() => setDonationModalOpen(false)}
            />
            <LoginNoticeDialog
                open={Boolean(loginTarget)} draftKept={Boolean(loginTarget?.draftKept)}
                onClose={() => setLoginTarget(null)}
                onLogin={() => { if (loginTarget) { draft.keepForLogin(); navigate(loginTarget.path); } }}
            />
        </>
    );

    // Folhas estaduais, militar e civil: etapas próprias, com o mesmo estado, resumo e ações da folha federal.
    if (courtConfig.militaryPayroll || courtConfig.stateCivilPayroll) {
        return (
            <React.Fragment key={courtConfig.orgSlug}>
                <StatePayrollCalculator
                    key={formKey} courtConfig={courtConfig} agencyName={resolvedAgencyName} state={effectiveState}
                    resultRows={resultRows} calculationStatus={calculationStatus} calculationError={calculationError} resultMessage={resultMessage}
                    update={update} updateMany={updateMany} actions={payslipActions} barHeight={barHeight} feedback={feedback}
                    restoredStep={restoredDraft?.step} onStepChange={setStep}
                />
                {dialogs}
            </React.Fragment>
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
    const pendingRubrics = calculationPending ? state.rubricasExtras.filter(rubrica => calculationPending.rubricaIds.includes(rubrica.id)) : [];

    return (
        <>
            <MobileResultsBar
                {...payslipActions} resultLabel={resultLabel} calculationReady={calculationReady}
                resultMessage={resultMessage} liquido={effectiveState.liquido}
                totalBruto={payrollTotals.payrollCredits} totalDescontos={payrollTotals.payrollDebits}
            />

            <div className="calculator-workspace calculator-shell flex flex-col" style={{ '--calculator-bar-height': `${barHeight}px` } as React.CSSProperties}>
                {header}
                <div className="calculator-layout">
                    <CalculatorNavigation
                        step={step} onChange={changeStep} mobileOpen={mobileSteps.open}
                        onCloseMobile={mobileSteps.close} badges={stepBadges}
                    />
                    <div data-calculator-content className="calculator-content">
                        <CalculatorStepHeader
                            title={currentSection.label} description={stepDescription} headingRef={stepHeadingRef}
                            groupLabel={currentGroup.label} optional={currentSection.optional} stepIndex={step} totalSteps={CALCULATOR_SECTIONS.length}
                            mobileStep={`Etapa ${step + 1} de ${CALCULATOR_SECTIONS.length}`}
                            mobileAction={<MobileStepsButton triggerProps={mobileSteps.triggerProps} />}
                        />

                        {feedback}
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

                            {showGratification && <div className="flex flex-wrap items-center justify-between gap-x-4 rounded-xl border border-brand-blue/25 bg-brand-blue/5 px-4 py-2 text-body-sm dark:border-brand-sky/30 dark:bg-brand-sky/10">
                                <p>Recebe {getSpecificGratificationOptionLabel(gratification)}? Confira se ela aparece no seu contracheque.</p>
                                <button type="button" className="min-h-11 font-semibold text-brand-blue underline dark:text-brand-sky"
                                    onClick={() => selectSearchResult({ kind: 'element', step: CALCULATOR_STEP.specialCompensation, elementId: 'gratificacao-especifica' })}>
                                    Conferir gratificação
                                </button>
                            </div>}

                            <DynamicPayrollForm
                                step={step}
                                presetSearchDestination={searchDestination?.kind === 'preset' && searchDestination.step === step ? searchDestination : null}
                                onSearchFallback={focusSearchFallback} calculationReady={calculationReady}
                                pensionPending={Boolean(calculationPending)} updateMany={updateMany}
                                pensionContexts={pensionContexts} regimeNets={regimeNets} calculationError={calculationError}
                                key={`dynamic-payroll-form-${formKey}`} inputState={state}
                                preserveRestoredGlobals={preserveRestoredGlobals} resultRows={resultRows}
                                state={effectiveState} update={update} updateSubstDays={updateSubstDays}
                                courtConfig={courtConfig} addRubrica={addRubrica} removeRubrica={removeRubrica}
                                updateRubrica={updateRubrica} styles={styles}
                            />

                            {step === CALCULATOR_STEP.notes && <ObservationsSection state={effectiveState} update={update} styles={styles} />}

                            <CalculatorResultStep
                                hidden={!isResultStep} regimeNotice={regimeNotice} calculationPending={calculationPending}
                                onlyEmptyRetroDrafts={onlyEmptyRetroDrafts} pendingRubrics={pendingRubrics}
                                pendingAction={pendingAction} effectiveState={effectiveState}
                                resultRows={resultRows} dailiesResultRows={dailiesResultRows}
                                calculationReady={calculationReady} calculationStatus={calculationStatus}
                                calculationError={calculationError} displayCalculationError={displayCalculationError}
                                pensionConfigurationPending={Boolean(pensionFeedback?.configuration)}
                                resultMessage={resultMessage} isCeilingPending={isCeilingPending}
                                courtConfig={courtConfig} agencyName={resolvedAgencyName} styles={styles} update={update}
                                onReviewCeiling={reviewCeilingAssessment} onExportPDF={onExportPDF}
                                onExportExcel={onExportExcel} onSavePayslip={handleSavePayslip}
                                canSaveOrExport={canSaveOrExport} savingPayslip={savingPayslip}
                            />
                        </div>

                        <StepActions step={step} lastStep={CALCULATOR_STEP.result} onChange={changeStep} triggerProps={mobileSteps.triggerProps} />
                    </div>

                    {!isResultStep && (
                        <LivePayslipSidebar
                            {...payslipActions} state={effectiveState} courtConfig={courtConfig} agencyName={resolvedAgencyName}
                            resultRows={resultRows} dailiesResultRows={dailiesResultRows} calculationReady={calculationReady}
                            resultLabel={resultLabel} resultMessage={resultMessage} errorDetail={errorDetail}
                            onViewFullResult={() => changeStep(CALCULATOR_STEP.result)}
                        />
                    )}
                </div>

                <ActionFooter
                    {...payslipActions} resultLabel={resultLabel} errorDetail={errorDetail} calculationReady={calculationReady}
                    resultMessage={resultMessage} state={effectiveState}
                    totalBruto={payrollTotals.payrollCredits} totalDescontos={payrollTotals.payrollDebits}
                    alwaysShowOnXl={isResultStep}
                />

                {dialogs}
                <FieldCalculator />
                {hub && <HubOrgSwitcherModal open={switcherOpen} onClose={closeSwitcher} hub={hub} members={hubMembers} currentOrgSlug={courtConfig.orgSlug} onSelectOrg={selectHubOrg} />}
            </div>
        </>
    );
}
