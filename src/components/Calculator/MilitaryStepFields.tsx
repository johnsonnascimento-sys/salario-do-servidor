import React, { useMemo } from 'react';
import { availableMilitaryCompetences, militaryCompetence } from '../../services/agency/adapters/militaryStateToParams';
import { inactiveStatusOf, isBenefitInformed } from '../../services/agency/engine/modules/militaryInactive';
import { resolveMilitaryReferences } from '../../services/agency/engine/modules/militaryPayroll';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { CalculatorState, CourtConfig } from '../../types';
import type { MilitaryHazardDegree, MilitaryInputs, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { formatRate } from '../../utils/militaryPayslip';
import { CompetenceCeiling } from './CompetenceCeiling';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { HelpContentLinks } from './HelpContentLinks';
import { MilitaryAviationCard } from './MilitaryAviationCard';
import { MilitaryBasicSection } from './MilitaryBasicSection';
import { MilitaryBenefitsSection } from './MilitaryBenefitsSection';
import { MilitaryAccumulationCard } from './MilitaryAccumulationCard';
import { MilitaryStandaloneBenefitsCard } from './MilitaryStandaloneBenefitsCard';
import { MilitaryCard } from './MilitaryCard';
import { MilitaryConsignableMarginCard } from './MilitaryConsignableMarginCard';
import { MilitaryEventsSection, type MilitaryRemovedNotice } from './MilitaryEventsSection';
import { MILITARY_STEP } from './militarySections';
import { inactiveRule, MilitaryHazardMonths, MilitaryStatusCard, MilitaryTaxExemptionCard } from './MilitaryStatusCard';
import { MilitaryIncomeTaxSummaryDetails, MilitaryPensionSummaryDetails } from './MilitaryTaxSummaries';
import { ObservationsSection } from './ObservationsSection';
import { PresetGrossSummary } from './PresetGrossSummary';
import { styles } from './styles';

interface Props {
    step: number;
    courtConfig: CourtConfig;
    state: CalculatorState;
    calculationReady: boolean;
    calculationError?: string | null;
    ceiling?: { amount: number; subcapLabel?: string };
    aboveCeiling?: boolean;
    update: (field: keyof CalculatorState, value: any) => void;
    updateMany: (patch: Partial<CalculatorState>) => void;
    onRemoved?: (notice: MilitaryRemovedNotice) => void;
}

const MONTHS = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
const stepperClass = 'min-h-11 min-w-11 rounded-xl border border-neutral-300 bg-white text-h4 font-bold text-brand-ink transition-colors hover:border-brand-blue/50 hover:bg-brand-blue/5 hover:text-brand-blue disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky/50 dark:hover:text-brand-sky';
const INCLUDED_IN_BENEFIT = 'Já está no valor bruto informado em Dados básicos.';
const isOfficialLink = (source?: string): source is string => Boolean(source && /^https:\/\//i.test(source));
const formatScheduleDate = (date: string) => date.split('-').reverse().join('/');

/** Campos de cada etapa da folha militar; limites, rótulos e normas vêm da configuração. */
export const MilitaryStepFields: React.FC<Props> = (props: Props) => {
    const { step, courtConfig, state, calculationReady, calculationError, ceiling, aboveCeiling, update, updateMany, onRemoved } = props;
    const rules: MilitaryPayrollRules = courtConfig.militaryPayroll!;
    const inputs = state.military!;
    const memory = calculationReady ? state.militaryMemory : undefined;
    const competence = militaryCompetence(state);
    const month = Number(competence.slice(5));
    const inactive = inactiveStatusOf(rules, inputs);
    const informed = isBenefitInformed(inactive, inputs);
    const competences = useMemo(() => availableMilitaryCompetences(courtConfig), [courtConfig]);
    const marginRule = resolveMonth(rules.consignable_margin?.versions, competence);
    const setInputs = (change: Partial<MilitaryInputs>) => update('military', { ...inputs, ...change });
    const text = (content: React.ReactNode) => <p className="text-body-sm text-neutral-600 dark:text-neutral-400">{content}</p>;
    const check = (label: string, checked: boolean, change: (value: boolean) => void) => (
        <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={checked} onChange={event => change(event.target.checked)} />
            <span>{label}</span>
        </label>
    );

    switch (step) {
        case MILITARY_STEP.competence: {
            const monthsOf = (year: number) => competences.filter(item => item.startsWith(`${year}-`)).map(item => Number(item.slice(5)));
            const years = [...new Set([...competences.map(item => Number(item.slice(0, 4))), state.anoRef])].sort((a, b) => a - b);
            const months = [...new Set([...monthsOf(state.anoRef), month])].filter(item => item > 0).sort((a, b) => a - b);
            const changeYear = (year: number) => {
                const options = monthsOf(year);
                const next = !options.length || options.includes(month) ? month
                    : options.reduce((best, item) => Math.abs(item - month) < Math.abs(best - month) ? item : best);
                updateMany({ anoRef: year, mesRef: MONTHS[next - 1] });
            };
            const { periodo } = resolveMilitaryReferences(courtConfig, competence);
            const scheduleEntry = (courtConfig.adjustment_schedule ?? []).find(entry => entry.period === periodo);
            const normativeSource = isOfficialLink(scheduleEntry?.status_source) ? scheduleEntry.status_source : undefined;
            const competenceLabel = `${String(month).padStart(2, '0')}/${state.anoRef}`;
            const competenceHelp = (
                <div className="space-y-2" aria-live="polite">
                    <p><strong>Enquadramento normativo de {competenceLabel}</strong></p>
                    <p>
                        A simulação usa a tabela de padrões da carreira para esta competência
                        {scheduleEntry?.label ? ` (${scheduleEntry.label})` : ''}
                        {scheduleEntry?.date ? `, com referência em ${formatScheduleDate(scheduleEntry.date)}` : ''}.
                        {normativeSource && <> <a className="underline" href={normativeSource} target="_blank" rel="noreferrer">Fonte da tabela aplicada</a>.</>}
                    </p>
                    <p>Só aparecem os meses com tabela de padrões, Imposto de Renda e regras obrigatórias cadastradas.</p>
                    <HelpContentLinks guides={['imposto-de-renda-servidor-publico']} tables={['irrf']} />
                </div>
            );
            return (
                <MilitaryCard id="competencia" title="Competência do holerite" help={competenceHelp}>
                    <div>
                        <div className="flex max-w-md gap-2.5">
                            <select aria-label="Mês da folha" className={`${styles.input} min-w-0 flex-1`} value={MONTHS[month - 1]}
                                onChange={event => update('mesRef', event.target.value)}>
                                {months.map(item => <option key={item} value={MONTHS[item - 1]}>{MONTHS[item - 1]}</option>)}
                            </select>
                            <select aria-label="Ano da folha" className={`${styles.input} !w-24 shrink-0 font-mono font-semibold tabular-nums sm:!w-28`} value={state.anoRef}
                                onChange={event => changeYear(Number(event.target.value))}>
                                {years.map(year => <option key={year} value={year}>{year}</option>)}
                            </select>
                        </div>
                        <p className="mt-2 text-body-xs text-neutral-600 dark:text-neutral-400">
                            Seleciona automaticamente a tabela de padrões, as regras da carreira e a tabela do Imposto de Renda da época.
                        </p>
                        <CompetenceCeiling config={courtConfig} year={state.anoRef} month={month} />
                    </div>
                </MilitaryCard>
            );
        }
        case MILITARY_STEP.basic:
            return (
                <div className="space-y-4">
                    <MilitaryStatusCard rules={rules} inputs={inputs} competence={competence} memory={memory} onChange={setInputs} />
                    <MilitaryAccumulationCard rules={rules} inputs={inputs} competence={competence} memory={calculationReady ? memory : undefined} onChange={setInputs} />
                    {!informed && (
                        <MilitaryBasicSection
                            courtConfig={courtConfig}
                            rules={rules}
                            state={state}
                            competence={competence}
                            calculationReady={calculationReady}
                            onChangeInputs={setInputs}
                            updateMany={updateMany}
                        />
                    )}
                </div>
            );
        case MILITARY_STEP.personalAdvantages: {
            const service = rules.service_time;
            if (informed) return text(INCLUDED_IN_BENEFIT);
            if (!service) return text('Não há vantagem por tempo de serviço cadastrada.');
            const serviceRule = resolveMonth(service.versions, competence);
            const hazardActive = inputs.hazardDegree ? inputs.hazardDegree !== 'none' : inputs.hazardPay;
            const sixthMin = serviceRule?.sixth_min_periods;
            const sixthOnHazard = inputs.serviceSixthOnHazard ?? serviceRule?.sixth_includes_hazard ?? true;
            const setPeriods = (value: number) => setInputs({ servicePeriods: Math.max(0, Math.floor(value)) });
            return (
                <MilitaryCard id="tempo-de-servico" title="Tempo de serviço" source={serviceRule?.source}
                    help={`Cada quinquênio corresponde a 5 anos de efetivo exercício reconhecido, sem teto legal (CE/SP, art. 115, XVI).${sixthMin ? ` A sexta-parte entra automaticamente aos ${sixthMin * 5} anos (${sixthMin} quinquênios).` : ''}`}>
                    <div className="max-w-xs">
                        <label htmlFor="military-service-periods" className={styles.label}>Quinquênios</label>
                        <div className="flex items-stretch gap-2">
                            <button type="button" aria-label="Remover quinquênio" disabled={inputs.servicePeriods <= 0} onClick={() => setPeriods(inputs.servicePeriods - 1)} className={stepperClass}>−</button>
                            <input
                                id="military-service-periods"
                                aria-label="Quantidade de quinquênios"
                                type="number"
                                min={0}
                                step={1}
                                className={`${styles.input} text-center font-mono font-semibold tabular-nums`}
                                value={inputs.servicePeriods}
                                onChange={event => setPeriods(toPositiveNumber(event.target.value))}
                            />
                            <button type="button" aria-label="Adicionar quinquênio" onClick={() => setPeriods(inputs.servicePeriods + 1)} className={stepperClass}>+</button>
                        </div>
                        <p className="mt-1.5 text-body-xs text-neutral-600 dark:text-neutral-400">
                            {inputs.servicePeriods === 0 ? 'Nenhum (menos de 5 anos reconhecidos).' : `${inputs.servicePeriods * 5} anos reconhecidos (sem limite artificial).`}
                        </p>
                    </div>
                    {inputs.servicePeriods > 0 && hazardActive && check('Quinquênio também sobre a insalubridade (só se o holerite mostrar)',
                        inputs.serviceOnHazard, serviceOnHazard => setInputs({ serviceOnHazard }))}
                    {sixthMin !== undefined && inputs.servicePeriods >= sixthMin && hazardActive && (
                        <div className="space-y-1">
                            {check(
                                'Sexta-parte também sobre a insalubridade',
                                sixthOnHazard,
                                serviceSixthOnHazard => setInputs({ serviceSixthOnHazard }),
                            )}
                            <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                                Conferido em demonstrativo de 10/2026. Desmarque se o seu holerite não traz a sexta-parte sobre a insalubridade.
                            </p>
                        </div>
                    )}
                    {memory?.serviceTime && <PresetGrossSummary compact lines={[
                        { label: memory.serviceTime.label, value: memory.serviceTime.amount, isDiscount: false },
                        ...(memory.serviceTime.sixthAmount > 0 ? [{ label: memory.serviceTime.sixthLabel, value: memory.serviceTime.sixthAmount, isDiscount: false }] : []),
                    ]} />}
                </MilitaryCard>
            );
        }
        case MILITARY_STEP.benefits: {
            const standalone = <MilitaryStandaloneBenefitsCard rules={rules} inputs={inputs} memory={calculationReady ? memory : undefined} onChange={setInputs} />;
            if (inactive) return <div className="space-y-4">{text('Diária e auxílio de alimentação são só da ativa.')}{standalone}</div>;
            const mealLine = memory?.duty?.lines.find(line => line.benefit && line.label.startsWith(rules.meal_allowance?.label ?? 'Diária de alimentação'));
            const foodLine = memory?.duty?.lines.find(line => line.benefit && line.label.startsWith(rules.food_allowance?.label ?? 'Auxílio-alimentação'));
            return (
                <div className="space-y-4">
                    <MilitaryBenefitsSection
                        rules={rules}
                        inputs={inputs}
                        competence={competence}
                        calculationReady={calculationReady}
                        mealSummary={memory?.duty?.mealSummary}
                        foodAllowance={memory?.duty?.foodAllowance}
                        mealLine={mealLine}
                        foodLine={foodLine}
                        onChange={setInputs}
                    />
                    {standalone}
                </div>
            );
        }
        case MILITARY_STEP.specialCompensation: {
            if (informed) return text(INCLUDED_IN_BENEFIT);
            const hazardRule = resolveMonth(rules.hazard_pay.versions, competence);
            const currentDegree: MilitaryHazardDegree = inputs.hazardDegree ?? (inputs.hazardPay ? (hazardRule?.default_degree ?? 'maximo') : 'none');
            const degrees = hazardRule?.degrees;
            return (
                <div className="space-y-4">
                    <MilitaryCard id="insalubridade" title={rules.hazard_pay.label} source={hazardRule?.source}
                        help="Selecione ausência de concessão ou o grau fixado no laudo homologado. Os valores são fixos e iguais para todos os postos.">
                        <label className="block max-w-sm">
                            <span className={styles.label}>Grau de insalubridade</span>
                            <select
                                id="military-hazard-degree"
                                aria-label="Grau de insalubridade"
                                className={styles.input}
                                value={currentDegree}
                                onChange={event => {
                                    const degree = event.target.value as MilitaryHazardDegree;
                                    setInputs({ hazardDegree: degree, hazardPay: degree !== 'none' });
                                }}
                            >
                                <option value="none">Não concedida (R$ 0,00)</option>
                                {degrees && <option value="minimo">Grau mínimo ({formatCurrency(degrees.minimo)})</option>}
                                {degrees && <option value="medio">Grau médio ({formatCurrency(degrees.medio)})</option>}
                                <option value="maximo">Grau máximo ({formatCurrency(degrees?.maximo ?? hazardRule?.amount ?? 0)})</option>
                            </select>
                        </label>
                        {currentDegree !== 'none' && <MilitaryHazardMonths rules={rules} inputs={inputs} competence={competence} onChange={setInputs} />}
                        {memory && (
                            <PresetGrossSummary compact lines={[{ label: rules.hazard_pay.label, value: memory.hazardPay.amount, isDiscount: false }]} />
                        )}
                    </MilitaryCard>
                    {!inactive && (
                        <MilitaryAviationCard
                            rules={rules}
                            inputs={inputs}
                            competence={competence}
                            memory={memory?.entrega3?.organicCompensation}
                            onChange={setInputs}
                        />
                    )}
                </div>
            );
        }
        case MILITARY_STEP.pension:
            return (
                <div className="space-y-4">
                    <MilitaryCard id="previdencia-militar" title={rules.pension.label} source={inactive ? inactiveRule(rules, competence)?.source : resolveMonth(rules.pension.versions, competence)?.source}
                        help={inactive
                            ? 'Na inatividade e na pensão, a contribuição incide só sobre o que passa do teto do INSS. Ela reduz a base do Imposto de Renda.'
                            : 'Contribuição de alíquota única, sem teto, calculada sobre a remuneração do mês. Ela reduz a base do Imposto de Renda.'}>
                        {memory ? (
                            <dl className="space-y-1 text-body-sm text-neutral-700 dark:text-neutral-200">
                                <div className="flex flex-wrap justify-between gap-2">
                                    <dt>Alíquota</dt>
                                    <dd className="font-mono font-semibold tabular-nums">{formatRate(memory.pension.rate)}</dd>
                                </div>
                                <div className="flex flex-wrap justify-between gap-2">
                                    <dt>{memory.inactive ? `Base: o que passa de ${formatCurrency(memory.inactive.exemptLimit)}` : 'Base de cálculo'}</dt>
                                    <dd className="font-mono font-semibold tabular-nums">{formatCurrency(memory.pension.base)}</dd>
                                </div>
                                <div className="flex flex-wrap justify-between gap-2 font-bold text-brand-ink dark:text-white">
                                    <dt>Desconto mensal</dt>
                                    <dd className="font-mono tabular-nums text-error-600 dark:text-error-400">{formatCurrency(memory.pension.amount)}</dd>
                                </div>
                            </dl>
                        ) : text('O desconto aparece quando o cálculo termina.')}
                    </MilitaryCard>
                    <MilitaryCard id="assistencia-medica" title={rules.medical_assistance.label} source={resolveMonth(rules.medical_assistance.versions, competence)?.source}
                        help="Desconto para a assistência médica. Ele não reduz a base do Imposto de Renda.">
                        {check('Tenho este desconto no holerite', inputs.medicalAssistance, medicalAssistance => setInputs({ medicalAssistance }))}
                        {memory && memory.medicalAssistance.amount > 0 && (
                            <dl className="space-y-1 text-body-sm text-neutral-700 dark:text-neutral-200">
                                <div className="flex flex-wrap justify-between gap-2">
                                    <dt>Alíquota</dt>
                                    <dd className="font-mono font-semibold tabular-nums">{formatRate(memory.medicalAssistance.rate)}</dd>
                                </div>
                                <div className="flex flex-wrap justify-between gap-2 font-bold text-brand-ink dark:text-white">
                                    <dt>Desconto mensal</dt>
                                    <dd className="font-mono tabular-nums text-error-600 dark:text-error-400">{formatCurrency(memory.medicalAssistance.amount)}</dd>
                                </div>
                            </dl>
                        )}
                    </MilitaryCard>
                    <MilitaryPensionSummaryDetails state={state} calculationReady={calculationReady} calculationError={calculationError} />
                </div>
            );
        case MILITARY_STEP.incomeTax: {
            const setDependents = (value: number) => update('dependentes', Math.max(0, Math.floor(value)));
            const dependentDeduction = state.dependentes * (courtConfig.values?.deducao_dep ?? 0);
            const taxHelp = (
                <div className="space-y-2">
                    <p>Informe a quantidade de dependentes legais cadastrados para fins de Imposto de Renda Retido na Fonte (IRRF). A dedução mensal segue a tabela vigente na competência selecionada.</p>
                    <p>A partir de janeiro de 2026, aplica-se automaticamente o redutor mensal instituído pela <strong>Lei nº 15.270/2025</strong> (art. 3º-A da Lei nº 9.250/1995), conforme a tabela configurada para a competência.</p>
                    <p className="space-x-1">
                        <strong>Fundamentos legais</strong>{' '}
                        <a className="underline" href="https://www.planalto.gov.br/ccivil_03/leis/l9250.htm" target="_blank" rel="noreferrer">Lei nº 9.250/1995, arts. 4º, III, e 35</a>{' · '}
                        <a className="underline" href="https://www.planalto.gov.br/ccivil_03/_Ato2023-2026/2025/Lei/L15270.htm" target="_blank" rel="noreferrer">Lei nº 15.270/2025</a>{' · '}
                        <a className="underline" href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm" target="_blank" rel="noreferrer">Decreto nº 9.580/2018</a>
                    </p>
                    <HelpContentLinks guides={['imposto-de-renda-servidor-publico']} tables={['irrf']} />
                </div>
            );
            return (
                <div className="space-y-4">
                    <MilitaryCard id="dependentes-ir" title="Dependentes para IR" help={taxHelp}>
                        <div className="max-w-xs">
                            <label htmlFor="military-dependents" className={styles.label}>Dependentes (IR)</label>
                            <div className="flex items-stretch gap-2">
                                <button type="button" aria-label="Remover dependente" disabled={state.dependentes <= 0} onClick={() => setDependents(state.dependentes - 1)} className={stepperClass}>−</button>
                                <input id="military-dependents" type="number" min={0} step={1} className={`${styles.input} text-center font-mono font-semibold tabular-nums`}
                                    value={state.dependentes} onChange={event => setDependents(toPositiveNumber(event.target.value))} />
                                <button type="button" aria-label="Adicionar dependente" onClick={() => setDependents(state.dependentes + 1)} className={stepperClass}>+</button>
                            </div>
                        </div>
                        <div className="pt-1">
                            <PresetGrossSummary compact lines={[
                                { label: 'Abatimento mensal dos dependentes (IR)', value: dependentDeduction, isDiscount: false },
                            ]} />
                        </div>
                    </MilitaryCard>
                    <MilitaryTaxExemptionCard rules={rules} inputs={inputs} competence={competence} memory={memory}
                        config={courtConfig.retirementTaxExemption} onChange={setInputs} />
                    <MilitaryIncomeTaxSummaryDetails state={state} calculationReady={calculationReady} calculationError={calculationError} />
                </div>
            );
        }
        case MILITARY_STEP.credits:
        case MILITARY_STEP.discounts:
            return (
                <div className="space-y-5">
                    <MilitaryEventsSection
                        key={step}
                        type={step === MILITARY_STEP.credits ? 'C' : 'D'}
                        rules={rules}
                        state={state}
                        calculationReady={calculationReady}
                        ceiling={ceiling}
                        aboveCeiling={aboveCeiling}
                        onChange={setInputs}
                        onRemoved={onRemoved}
                    />
                    {step === MILITARY_STEP.discounts && marginRule && (
                        <MilitaryConsignableMarginCard
                            label={rules.consignable_margin!.label}
                            source={marginRule.source}
                            input={inputs.consignableMargin}
                            memory={memory?.consignableMargin}
                            onChange={consignableMargin => setInputs({ consignableMargin })}
                        />
                    )}
                </div>
            );
        case MILITARY_STEP.notes:
            return <ObservationsSection state={state} update={update} styles={styles} />;
        default:
            return null;
    }
};
