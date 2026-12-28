import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
    missingStateCivilAnswers,
    stateCivilCompetence,
    stateCivilCompetenceGaps,
    stateCivilInputsOf,
    withDefaultStateCivilPosition,
    type StateCivilChange,
} from '../../services/agency/adapters/stateCivilStateToParams';
import type { StateCivilInputs } from '../../types/stateCivilPayroll';
import { STATE_CIVIL_BETA_NOTICE, stateCivilEstimateText, stateCivilPendencyText, stateCivilTableValidity } from '../../utils/stateCivilPayslip';
import { CalculatorResultStep } from './CalculatorResultStep';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';
import { hasStateCivilCeilingExcess, StateCivilCeilingSection } from './StateCivilCeilingSection';
import { StateCivilMemorySection } from './StateCivilMemorySection';
import {
    buildStateCivilSearchIndex,
    STATE_CIVIL_HASH_STEP_MAP,
    STATE_CIVIL_SECTIONS,
    STATE_CIVIL_STEP,
    STATE_CIVIL_UPCOMING,
    stateCivilStepBadges,
} from './stateCivilSections';
import { StateCivilStepFields } from './StateCivilStepFields';
import { StateCivilWarrantResult } from './StateCivilWarrantResult';
import { NO_DAILIES, StatePayrollShell, type StatePayrollCalculatorProps, type StatePayrollStepView } from './StatePayrollShell';
import { styles } from './styles';

const upcoming = Object.values(STATE_CIVIL_UPCOMING).flatMap(items => items ?? []);

/** Folha de servidor civil estadual: as 12 etapas da folha federal, com os dados e avisos do Estado. */
export const StateCivilCalculator: React.FC<StatePayrollCalculatorProps> = (props: StatePayrollCalculatorProps) => {
    const { courtConfig, agencyName, state, resultRows, calculationStatus, calculationError, update, updateMany, actions, barHeight, feedback } = props;
    const inputs = stateCivilInputsOf(state);
    const competence = stateCivilCompetence(state);
    const memory = calculationStatus === 'ready' ? state.stateCivilMemory : undefined;
    const calculationReady = Boolean(memory);
    const [removed, setRemoved] = useState<{ name: string; cardId: string; previous: StateCivilInputs } | null>(null);
    const undoButtonRef = useRef<HTMLButtonElement>(null);

    const unavailable = useMemo(
        () => competence < courtConfig.stateCivilPayroll!.rules.first_competence || stateCivilCompetenceGaps(courtConfig, competence).length > 0,
        [courtConfig, competence],
    );
    // Sem lista de dependências: a troca de órgão pode limpar as respostas na mesma passada em que o cargo é preenchido.
    useEffect(() => {
        const next = withDefaultStateCivilPosition(courtConfig, competence, inputs);
        if (next) update('stateCivil', next);
    });

    // Sem as respostas não há erro: a barra diz quantas faltam, o resumo lateral diz quais e o menu marca as etapas.
    const missing = unavailable ? [] : missingStateCivilAnswers(courtConfig, competence, inputs);
    const missingIds = missing.map(item => item.id).join();
    const { mesRef, anoRef } = state;
    const badges = useMemo(
        () => stateCivilStepBadges({ mesRef, anoRef }, missing.map(item => item.id)),
        // `missing` nasce a cada leitura; os códigos dizem se ela mudou.
        [mesRef, anoRef, missingIds],
    );
    const searchEntries = useMemo(() => buildStateCivilSearchIndex(courtConfig), [courtConfig]);
    const resultMessage = missing.length > 0 ? (missing.length === 1 ? 'Falta 1 resposta' : `Faltam ${missing.length} respostas`) : props.resultMessage;

    const change = ({ inputs: next, removed: names }: StateCivilChange) => {
        update('stateCivil', next);
        setRemoved(names.length > 0 ? { name: names.join(' e '), cardId: 'dados-principais', previous: inputs } : null);
    };
    const undo = () => {
        if (!removed) return;
        update('stateCivil', removed.previous);
        setRemoved(null);
        window.requestAnimationFrame(() => document.getElementById(removed.cardId)?.focus());
    };

    const renderStep = ({ step, section, isResult }: StatePayrollStepView) => (
        <>
            {(isResult || step === STATE_CIVIL_STEP.competence) && (
                <section aria-labelledby="aviso-beta" className="rounded-xl border-2 border-warning-500 bg-warning-50 p-5 text-warning-800 dark:border-warning-500 dark:bg-warning-900/20 dark:text-warning-200">
                    <h3 id="aviso-beta" className="flex items-start gap-2 text-body-lg font-bold">
                        <AlertTriangle size={22} className="mt-0.5 shrink-0" aria-hidden="true" />
                        {STATE_CIVIL_BETA_NOTICE.title}
                    </h3>
                    <p className="mt-2 text-body">{STATE_CIVIL_BETA_NOTICE.text}</p>
                    <p className="mt-2 text-body-sm">Ficam fora da conta: {upcoming.join(', ')}.</p>
                </section>
            )}
            {calculationStatus === 'error' && missing.length === 0 && !isResult && (
                <div id="calculator-error" role="alert" className="rounded-xl border border-error-300 bg-error-50 p-4 text-body text-error-700 dark:border-error-800 dark:bg-error-900/20 dark:text-error-300">
                    <p className="font-semibold">Não foi possível calcular esta simulação</p>
                    <p className="mt-1">{calculationError}</p>
                </div>
            )}
            {isResult && memory?.tables && memory.tables.length > 0 && (
                <section aria-labelledby="tabelas-usadas" className={styles.formSection}>
                    <h3 id="tabelas-usadas" className="text-body font-bold text-brand-ink dark:text-white">Tabelas usadas</h3>
                    <dl className="mt-2 space-y-1 text-body-sm text-neutral-700 dark:text-neutral-200">
                        {memory.tables.map(item => (
                            <div key={item.label} className="flex flex-wrap gap-x-1.5">
                                <dt className="font-semibold">{item.label}:</dt>
                                <dd>{stateCivilTableValidity(item)}</dd>
                            </div>
                        ))}
                    </dl>
                    {stateCivilEstimateText(memory) && <p className="mt-2 text-body-sm font-semibold text-neutral-800 dark:text-neutral-100">{stateCivilEstimateText(memory)}</p>}
                </section>
            )}
            {!isResult && (
                <form className={`${calculatorTargetClass} space-y-5`} onSubmit={event => event.preventDefault()} aria-label={section.label}>
                    <StateCivilStepFields step={step} courtConfig={courtConfig} state={state} memory={memory}
                        update={update} updateMany={updateMany} onChange={change} />
                </form>
            )}
            {isResult && (
                <>
                    <CalculatorResultStep
                        hidden={false} calculationPending={null} onlyEmptyRetroDrafts={false} pendingRubrics={[]} pendingAction={null}
                        effectiveState={state} resultRows={resultRows} dailiesResultRows={NO_DAILIES}
                        calculationReady={calculationReady} calculationStatus={missing.length > 0 ? 'selection_required' : calculationStatus}
                        calculationError={calculationError} displayCalculationError={missing.length > 0 ? null : calculationError}
                        pensionConfigurationPending={false} resultMessage={resultMessage} isCeilingPending={false}
                        courtConfig={courtConfig} agencyName={agencyName} styles={styles} update={update} onReviewCeiling={() => undefined}
                        onExportPDF={actions.onExportPDF} onExportExcel={actions.onExportExcel} onSavePayslip={actions.onSavePayslip}
                        canSaveOrExport={actions.canSaveOrExport} savingPayslip={actions.savingPayslip}
                    />
                    {memory?.warrants && <StateCivilWarrantResult warrants={memory.warrants} memory={memory} />}
                    {hasStateCivilCeilingExcess(memory?.ceiling) && <StateCivilCeilingSection courtConfig={courtConfig} memory={memory} />}
                    {memory && memory.pendencies.length > 0 && (
                        <div className={styles.formSection}>
                            <h3 className="text-body font-bold text-brand-ink dark:text-white">Avisos</h3>
                            <ul className="mt-2 list-disc space-y-1 pl-5 text-body-sm text-neutral-700 dark:text-neutral-200">
                                {memory.pendencies.map(item => <li key={item.id}>{stateCivilPendencyText(item)}</li>)}
                            </ul>
                        </div>
                    )}
                    {memory && <StateCivilMemorySection memory={memory} />}
                </>
            )}
        </>
    );

    return (
        <StatePayrollShell
            courtConfig={courtConfig} agencyName={agencyName} state={state} resultRows={resultRows} resultMessage={resultMessage}
            actions={actions} barHeight={barHeight} feedback={feedback} calculationReady={calculationReady}
            errorDetail={missing.length > 0 ? null : calculationError} pendingDetail={missing.map(item => item.message).join(' ') || null}
            resultLabel="Líquido do holerite"
            sections={STATE_CIVIL_SECTIONS} hashSteps={STATE_CIVIL_HASH_STEP_MAP} searchEntries={searchEntries} badges={badges}
            removed={removed} undoButtonRef={undoButtonRef} onUndoRemoved={undo} onDismissRemoved={() => setRemoved(null)}
        >
            {renderStep}
        </StatePayrollShell>
    );
};
