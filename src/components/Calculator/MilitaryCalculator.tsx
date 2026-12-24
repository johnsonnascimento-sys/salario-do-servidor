import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, List } from 'lucide-react';
import { AgencyCalculationEngine } from '../../services/agency/engine/AgencyCalculationEngine';
import { resolveMilitaryReferences } from '../../services/agency/engine/modules/militaryPayroll';
import type { IAgencyCalculationParams } from '../../services/agency/engine/types';
import type { ICalculationResult } from '../../services/agency/types';
import { resolveEffectiveConstitutionalCeiling } from '../../services/config/constitutionalCeiling';
import { MilitaryExtraDutyFields, type MilitaryExtraDutyValues } from './MilitaryExtraDutyFields';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { CourtConfig } from '../../types';
import type { MilitaryPayMode, MilitaryPayrollMemory, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { CalculatorNavigation } from './CalculatorNavigation';
import { CalculatorStepHeader } from './CalculatorStepHeader';
import { CALCULATOR_SECTION_GROUPS } from './calculatorSections';
import { MilitaryResultStep, percent } from './MilitaryResultStep';
import { MilitarySummary } from './MilitarySummary';
import { buildMilitaryPayslipRows } from './militaryPayslipRows';
import { MILITARY_SECTIONS, MILITARY_STEP } from './militarySections';
import { styles } from './styles';

const engine = new AgencyCalculationEngine();
const currentCompetence = () => new Date().toLocaleDateString('sv-SE').slice(0, 7);
const toNumber = (value: string) => {
    const parsed = Number(value.replace(',', '.'));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

/** Cargos e postos do maior para o menor padrão (o banco não preserva a ordem das chaves). */
function rankOptions(config: CourtConfig) {
    return Object.entries(config.bases?.salario ?? {})
        .map(([cargo, table]) => ({
            cargo,
            label: config.careerCatalog?.cargoLabels?.[cargo] ?? cargo,
            padroes: Object.entries(table).sort(([, a], [, b]) => Number(b) - Number(a)),
        }))
        .filter(group => group.padroes.length)
        .sort((a, b) => Number(b.padroes[0][1]) - Number(a.padroes[0][1]));
}

export const MilitaryCalculator: React.FC<{ courtConfig: CourtConfig }> = ({ courtConfig }) => {
    // Sem os tipos do React no projeto, as props chegam como `any`: o tipo é declarado aqui.
    const rules: MilitaryPayrollRules = courtConfig.militaryPayroll!;
    const groups = useMemo(() => rankOptions(courtConfig), [courtConfig]);
    const lowest = groups[groups.length - 1];
    const [competence, setCompetence] = useState(currentCompetence);
    const [rank, setRank] = useState(() => lowest ? `${lowest.cargo}|${lowest.padroes[lowest.padroes.length - 1][0]}` : '');
    const [dependents, setDependents] = useState('0');
    const [hazard, setHazard] = useState(rules.hazard_pay.default_enabled);
    const [medical, setMedical] = useState(rules.medical_assistance.default_enabled);
    const [discounts, setDiscounts] = useState('');
    const [periods, setPeriods] = useState(0);
    const [onHazard, setOnHazard] = useState(rules.service_time?.hazard_in_base_default ?? false);
    const [duty, setDuty] = useState('');
    const [mode, setMode] = useState<MilitaryPayMode>('mensal');
    const [extras, setExtras] = useState<MilitaryExtraDutyValues>({ dutyShifts: 0, delegated: '', mealShift: '', mealShifts: 0 });
    const [notes, setNotes] = useState('');
    const [step, setStep] = useState<number>(MILITARY_STEP.competence);
    const [mobileStepsOpen, setMobileStepsOpen] = useState(false);
    const mobileStepsTrigger = useRef<HTMLButtonElement | null>(null);
    const stepHeadingRef = useRef<HTMLHeadingElement>(null);
    const [outcome, setOutcome] = useState<{ result?: ICalculationResult; error?: string }>({});
    const [cargo, padrao] = rank.split('|');

    const dutyRule = resolveMonth(rules.pro_labore?.versions, competence);
    const functions = rules.pro_labore?.cargos.includes(cargo) ? dutyRule?.functions ?? [] : [];
    const selectedDuty = functions.some(item => item.code === duty) ? duty : '';

    useEffect(() => {
        let cancelled = false;
        setOutcome({});
        const { periodo, tabelaIR } = resolveMilitaryReferences(courtConfig, competence);
        if (periodo === undefined || !tabelaIR) {
            setOutcome({ error: 'Não há tabela cadastrada para esta competência.' });
            return;
        }
        engine.calculateTotal({
            agencyConfig: courtConfig, orgSlug: courtConfig.orgSlug ?? '', competencia: competence, periodo, tabelaIR,
            cargo, padrao, dependents: Math.floor(toNumber(dependents)), discounts: toNumber(discounts), otherDeductions: 0,
            rubricasExtras: [], tipoCalculo: 'comum', manualFerias: false, ferias1_3: 0,
            militaryHazardPay: hazard, militaryMedicalAssistance: medical,
            militaryServicePeriods: periods, militaryServiceOnHazard: onHazard, militaryFunction: selectedDuty || undefined,
            militaryPayMode: mode,
            // Quem não tem direito ao extra não o leva ao motor, mesmo que o campo tenha ficado preenchido.
            militaryDutyShifts: rules.duty_shift?.excluded_padroes.includes(padrao) ? 0 : extras.dutyShifts,
            militaryDelegatedActivity: rules.delegated_activity?.excluded_padroes.includes(padrao) ? 0 : toNumber(extras.delegated),
            militaryMealShift: extras.mealShift, militaryMealShifts: extras.mealShifts,
        } as unknown as IAgencyCalculationParams)
            .then(result => { if (!cancelled) setOutcome({ result }); })
            .catch(error => { if (!cancelled) setOutcome({ error: error instanceof Error ? error.message : 'Não foi possível calcular.' }); });
        return () => { cancelled = true; };
    }, [courtConfig, competence, cargo, padrao, dependents, hazard, medical, discounts, periods, onHazard, selectedDuty, mode, extras]);

    const result = outcome.result;
    const memory = result?.breakdown?.militaryPayrollMemory as MilitaryPayrollMemory | undefined;
    const [year, month] = competence.split('-').map(Number);
    const ceiling = resolveEffectiveConstitutionalCeiling(
        courtConfig.constitutionalCeilingReference, courtConfig.constitutionalCeilingSubcap, year, month);
    const rows = buildMilitaryPayslipRows(result, rules, padrao, toNumber(discounts));
    const rankGroup = groups.find(group => group.cargo === cargo);

    const changeStep = (nextStep: number) => {
        setStep(nextStep);
        window.requestAnimationFrame(() => {
            stepHeadingRef.current?.focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: 'instant' });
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

    const clear = () => {
        if (!window.confirm('Limpar todos os dados preenchidos da calculadora?')) return;
        setCompetence(currentCompetence());
        setRank(lowest ? `${lowest.cargo}|${lowest.padroes[lowest.padroes.length - 1][0]}` : '');
        setDependents('0');
        setHazard(rules.hazard_pay.default_enabled);
        setMedical(rules.medical_assistance.default_enabled);
        setDiscounts('');
        setPeriods(0);
        setOnHazard(rules.service_time?.hazard_in_base_default ?? false);
        setDuty('');
        setMode('mensal');
        setExtras({ dutyShifts: 0, delegated: '', mealShift: '', mealShifts: 0 });
        setNotes('');
        changeStep(MILITARY_STEP.competence);
    };

    const check = (label: string, checked: boolean, change: (value: boolean) => void) => (
        <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={checked} onChange={event => change(event.target.checked)} />
            <span>{label}</span>
        </label>
    );
    const help = (text: string) => <p className="text-body-sm text-neutral-600 dark:text-neutral-400">{text}</p>;
    const extraFields = (part: 'duty' | 'meal') => (
        <MilitaryExtraDutyFields rules={rules} competence={competence} padrao={padrao} values={extras} part={part} onChange={setExtras} />
    );

    const renderStep = () => {
        switch (step) {
            case MILITARY_STEP.competence:
                return (
                    <label className="block">
                        <span className={styles.label}>Competência</span>
                        <input type="month" className={styles.input} value={competence} onChange={event => setCompetence(event.target.value)} />
                    </label>
                );
            case MILITARY_STEP.basic:
                return (
                    <>
                        <label className="block">
                            <span className={styles.label}>Posto ou graduação</span>
                            <select className={styles.input} value={rank} onChange={event => setRank(event.target.value)}>
                                {groups.map(group => (
                                    <optgroup key={group.cargo} label={group.label}>
                                        {group.padroes.map(([name]) => <option key={name} value={`${group.cargo}|${name}`}>{name}</option>)}
                                    </optgroup>
                                ))}
                            </select>
                        </label>
                        {result && help(`Padrão na competência: ${formatCurrency(result.breakdown.vencimento)}.`)}
                    </>
                );
            case MILITARY_STEP.personalAdvantages:
                if (!rules.service_time) return help('Não há vantagem por tempo de serviço cadastrada.');
                return (
                    <div>
                        <label className="block">
                            <span className={styles.label}>Quinquênios</span>
                            <select className={styles.input} value={periods} onChange={event => setPeriods(Number(event.target.value))}>
                                {Array.from({ length: rules.service_time.max_input_periods + 1 }, (_, count) => (
                                    <option key={count} value={count}>{count === 0 ? 'Nenhum (menos de 5 anos)' : `${count} (${count * 5} anos)`}</option>
                                ))}
                            </select>
                        </label>
                        {periods > 0 && hazard && check('Quinquênio também sobre a insalubridade (só se o holerite mostrar)', onHazard, setOnHazard)}
                    </div>
                );
            case MILITARY_STEP.benefits:
                return extraFields('meal');
            case MILITARY_STEP.specialCompensation:
                return (
                    <>
                        {check(rules.hazard_pay.label, hazard, setHazard)}
                        {functions.length > 0 ? (
                            <label className="block">
                                <span className={styles.label}>Função de direção ou comando</span>
                                <select className={styles.input} value={selectedDuty} onChange={event => setDuty(event.target.value)}>
                                    <option value="">Sem pro labore</option>
                                    {functions.map(item => <option key={item.code} value={item.code}>{item.label} ({percent(item.rate)})</option>)}
                                </select>
                            </label>
                        ) : help('Não há função de direção ou comando para o posto informado.')}
                    </>
                );
            case MILITARY_STEP.pension:
                return (
                    <>
                        {memory && help(`${memory.pension.label}: ${percent(memory.pension.rate)} sobre ${formatCurrency(memory.pension.base)}, ${formatCurrency(memory.pension.amount)}.`)}
                        {check(rules.medical_assistance.label, medical, setMedical)}
                    </>
                );
            case MILITARY_STEP.incomeTax:
                return (
                    <>
                        <label className="block">
                            <span className={styles.label}>Dependentes no IR</span>
                            <input type="number" min={0} step={1} inputMode="numeric" className={styles.input}
                                value={dependents} onChange={event => setDependents(event.target.value)} />
                        </label>
                        {result?.incomeTaxMemory?.mensal && help(`IRRF do mês: ${formatCurrency(result.breakdown.irrf)}, sobre base de ${formatCurrency(result.incomeTaxMemory.mensal.baseCalculo)}.`)}
                    </>
                );
            case MILITARY_STEP.credits:
                return (
                    <>
                        {(rules.thirteenth || rules.vacation) && (
                            <label className="block">
                                <span className={styles.label}>13º ou férias junto com o mês</span>
                                <select className={styles.input} value={mode} onChange={event => setMode(event.target.value as MilitaryPayMode)}>
                                    <option value="mensal">Nenhum</option>
                                    {rules.thirteenth && <option value="natalina_1">1ª parte do 13º</option>}
                                    {rules.thirteenth && <option value="natalina_2">2ª parte do 13º</option>}
                                    {rules.vacation && <option value="ferias">1/3 de férias</option>}
                                </select>
                            </label>
                        )}
                        {extraFields('duty')}
                    </>
                );
            case MILITARY_STEP.discounts:
                return (
                    <label className="block">
                        <span className={styles.label}>Outros descontos em folha (R$)</span>
                        <input type="text" inputMode="decimal" className={styles.input} placeholder="0,00"
                            value={discounts} onChange={event => setDiscounts(event.target.value)} />
                        <span className="mt-1 block text-body-xs text-neutral-600 dark:text-neutral-400">Consignados e similares. Não reduzem o IR.</span>
                    </label>
                );
            case MILITARY_STEP.notes:
                return (
                    <label className="block">
                        <span className={styles.label}>Observações / Notas</span>
                        <textarea className={`${styles.input} min-h-28 resize-y`} value={notes} onChange={event => setNotes(event.target.value)}
                            placeholder="Digite aqui anotações sobre este cálculo..." />
                    </label>
                );
            default:
                return null;
        }
    };

    const section = MILITARY_SECTIONS[step];
    const group = CALCULATOR_SECTION_GROUPS.find(item => item.id === section.groupId);
    const isResult = step === MILITARY_STEP.result;
    const warningClass = 'rounded-xl border border-warning-300 bg-warning-50 p-4 text-body-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-200';

    return (
        <>
            <div className="calculator-layout">
                <CalculatorNavigation
                    sections={MILITARY_SECTIONS} step={step} onChange={changeStep}
                    mobileOpen={mobileStepsOpen} onCloseMobile={closeMobileSteps}
                />
                <div data-calculator-content className="calculator-content">
                    <CalculatorStepHeader
                        title={section.label} description={section.description} headingRef={stepHeadingRef}
                        groupLabel={group?.label} stepIndex={step} totalSteps={MILITARY_SECTIONS.length}
                        mobileStep={`Etapa ${step + 1} de ${MILITARY_SECTIONS.length}`}
                        mobileAction={
                            <button type="button" aria-label="Abrir etapas da simulação" {...mobileStepsTriggerProps}
                                className="calculator-mobile-grid h-11 w-11 shrink-0 place-items-center rounded-full border border-brand-blue/20 bg-brand-blue/10 text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/15 dark:text-brand-sky">
                                <ChevronDown size={20} aria-hidden="true" />
                            </button>
                        }
                    />

                    <div className="space-y-5">
                        {outcome.error && (
                            <p role="alert" className="rounded-xl border border-error-300 bg-error-50 p-4 text-body text-error-700 dark:border-error-800 dark:bg-error-900/20 dark:text-error-300">
                                {outcome.error}
                            </p>
                        )}
                        {isResult ? (
                            <MilitaryResultStep result={result} rows={rows} ceiling={ceiling} notes={notes} />
                        ) : (
                            <form className={`${styles.formSection} space-y-4`} onSubmit={event => event.preventDefault()} aria-label={section.label}>
                                {renderStep()}
                            </form>
                        )}
                        {ceiling && !memory?.ceiling && (result?.breakdown?.base ?? 0) > ceiling.amount && (
                            <p role="alert" className={warningClass}>
                                A remuneração do mês passa do teto de {formatCurrency(ceiling.amount)}. O abate-teto da PM ainda não está ativado.
                            </p>
                        )}
                        {(isResult || step === MILITARY_STEP.competence) && (
                            <p className={warningClass}>
                                Versão beta, ainda sem conferência com holerite real. Alíquota da previdência, base de incidência e valor da insalubridade estão a conferir.
                            </p>
                        )}
                    </div>

                    <div className="mt-8 flex items-center justify-between gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
                        {step > MILITARY_STEP.competence ? (
                            <button type="button" onClick={() => changeStep(step - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-body-sm font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800">
                                <ArrowLeft size={16} aria-hidden="true" />
                                <span>Voltar</span>
                            </button>
                        ) : <span />}
                        {!isResult && (
                            <button type="button" onClick={() => changeStep(step + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-ink px-5 py-2.5 text-body-sm font-bold text-white hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-blue-dark">
                                <span>{step === MILITARY_STEP.notes ? 'Ver resultado' : 'Avançar'}</span>
                                <ArrowRight size={16} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                </div>

                <MilitarySummary
                    competence={competence} rankLabel={[rankGroup?.label, padrao].filter(Boolean).join(' · ')}
                    result={result} rows={rows} pendingMessage={outcome.error ? 'Indisponível' : 'Calculando...'}
                    showSidebar={!isResult} onViewResult={() => changeStep(MILITARY_STEP.result)} onClear={clear}
                />
            </div>

            <button type="button" {...mobileStepsTriggerProps} className="calculator-mobile-fab inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-brand-ink px-4 text-body-sm font-semibold text-white shadow-xl dark:bg-brand-blue">
                <List size={18} aria-hidden="true" />
                <span>Etapas</span>
            </button>
        </>
    );
};
