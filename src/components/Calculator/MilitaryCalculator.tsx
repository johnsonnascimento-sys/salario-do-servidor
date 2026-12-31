import React, { useEffect, useMemo, useRef, useState } from 'react';
import { resolveEffectiveConstitutionalCeiling } from '../../services/config/constitutionalCeiling';
import type { MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { militaryCeilingOf } from '../../utils/militaryCeilingMemory';
import { toReferenceMonthIndex } from '../../utils/referenceDateUtils';
import { CalculatorResultStep } from './CalculatorResultStep';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';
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
import { NO_DAILIES, StatePayrollShell, type StatePayrollCalculatorProps, type StatePayrollStepView } from './StatePayrollShell';
import { styles } from './styles';

const RESULT_LABEL = 'Líquido do contracheque';
const warningClass = 'rounded-xl border border-warning-300 bg-warning-50 p-4 text-body-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-200';

export const MilitaryCalculator: React.FC<StatePayrollCalculatorProps> = (props: StatePayrollCalculatorProps) => {
    const { courtConfig, agencyName, state, resultRows, calculationStatus, calculationError, resultMessage, update, updateMany, actions, barHeight, feedback, restoredStep, onStepChange } = props;
    const rules: MilitaryPayrollRules = courtConfig.militaryPayroll!;
    const calculationReady = calculationStatus === 'ready';
    const [removedNotice, setRemovedNotice] = useState<MilitaryRemovedNotice | null>(null);
    const undoButtonRef = useRef<HTMLButtonElement>(null);

    const { military, padrao } = state;
    const searchEntries = useMemo(() => buildMilitarySearchIndex(courtConfig, { military, padrao }), [courtConfig, military, padrao]);
    const ceiling = resolveEffectiveConstitutionalCeiling(
        courtConfig.constitutionalCeilingReference, courtConfig.constitutionalCeilingSubcap, state.anoRef, toReferenceMonthIndex(state.mesRef));
    const memory = calculationReady ? state.militaryMemory : undefined;
    const monthCeiling = militaryCeilingOf(memory);
    // Holerite salvo antes da Entrega 5 não guarda a composição: compara a base da previdência, sem créditos avulsos.
    const savedWithoutCeiling = Boolean(memory && !monthCeiling);
    const manualPension = (memory?.manualRubrics ?? []).filter(item => item.tipo === 'C' && item.incidePrevidencia)
        .reduce((sum, item) => sum + item.amount, 0);
    const aboveCeiling = monthCeiling
        ? !memory?.ceiling && (monthCeiling.amountWithPending ?? monthCeiling.amount) > 0
        : Boolean(ceiling && memory && memory.pension.base - manualPension > ceiling.amount);
    const badges = useMemo(() => militaryStepBadges(rules, state, { aboveCeiling }), [rules, state, aboveCeiling]);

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

    const renderStep = ({ step, section, isResult, goTo }: StatePayrollStepView) => {
        const reviewCeiling = () => goTo({ kind: 'element', step: MILITARY_STEP.discounts, elementId: 'abate-teto-card' });
        return (
            <>
                {calculationStatus === 'error' && !isResult && (
                    <div id="calculator-error" role="alert" className="rounded-xl border border-error-300 bg-error-50 p-4 text-body text-error-700 dark:border-error-800 dark:bg-error-900/20 dark:text-error-300">
                        <p className="font-semibold">Não foi possível calcular esta simulação</p>
                        <p className="mt-1">{calculationError}</p>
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
                        Versão beta, conferida só com dois demonstrativos reais de Cabo (01 e 10/2026). Em outras situações, compare com o seu contracheque.
                    </p>
                )}
                {isResult && (
                    <>
                        {savedWithoutCeiling && aboveCeiling && (
                            <p role="status" className={warningClass}>
                                A remuneração do mês passa do subteto de {formatCurrency(ceiling!.amount)}. O abate-teto da PM ainda não está ativado.
                            </p>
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
                        {Boolean(memory?.pendingWarnings?.length) && (
                            <div className={styles.formSection}>
                                <h3 className="text-body font-bold text-brand-ink dark:text-white">Avisos</h3>
                                <ul className="mt-2 list-disc space-y-1 pl-5 text-body-sm text-neutral-700 dark:text-neutral-200">
                                    {memory!.pendingWarnings!.map(warning => <li key={warning}>{warning}</li>)}
                                </ul>
                                {aboveCeiling && (
                                    <button type="button" onClick={reviewCeiling} className="mt-2 min-h-11 font-semibold underline underline-offset-4">
                                        Revisar em Descontos
                                    </button>
                                )}
                            </div>
                        )}
                        {calculationReady && <MilitaryMemorySection state={state} ceiling={ceiling} />}
                    </>
                )}
            </>
        );
    };

    return (
        <StatePayrollShell
            courtConfig={courtConfig} agencyName={agencyName} state={state} resultRows={resultRows} resultMessage={resultMessage}
            restoredStep={restoredStep} onStepChange={onStepChange}
            actions={actions} barHeight={barHeight} feedback={feedback} calculationReady={calculationReady} errorDetail={calculationError}
            resultLabel={RESULT_LABEL} sections={MILITARY_SECTIONS} hashSteps={MILITARY_HASH_STEP_MAP}
            searchEntries={searchEntries} badges={badges} removed={removedNotice} undoButtonRef={undoButtonRef}
            onUndoRemoved={handleUndoRemoved} onDismissRemoved={() => setRemovedNotice(null)}
        >
            {renderStep}
        </StatePayrollShell>
    );
};
