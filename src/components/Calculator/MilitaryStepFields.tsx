import React, { useMemo } from 'react';
import { availableMilitaryCompetences, militaryCompetence, militaryFunctions, militaryRankGroups } from '../../services/agency/adapters/militaryStateToParams';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { CalculatorState, CourtConfig } from '../../types';
import type { MilitaryInputs, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { formatRate } from '../../utils/militaryPayslip';
import { CompetenceCeiling } from './CompetenceCeiling';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { MilitaryCard } from './MilitaryCard';
import { MilitaryEventsSection } from './MilitaryEventsSection';
import { MILITARY_STEP } from './militarySections';
import { ObservationsSection } from './ObservationsSection';
import { PresetGrossSummary } from './PresetGrossSummary';
import { styles } from './styles';

interface Props {
    step: number;
    courtConfig: CourtConfig;
    state: CalculatorState;
    calculationReady: boolean;
    update: (field: keyof CalculatorState, value: any) => void;
    updateMany: (patch: Partial<CalculatorState>) => void;
}

const MONTHS = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
const stepperClass = 'min-h-11 min-w-11 rounded-xl border border-neutral-300 bg-white text-h4 font-bold text-brand-ink transition-colors hover:border-brand-blue/50 hover:bg-brand-blue/5 hover:text-brand-blue disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky/50 dark:hover:text-brand-sky';

/** Campos de cada etapa da folha militar; limites, rótulos e normas vêm da configuração. */
export const MilitaryStepFields: React.FC<Props> = (props: Props) => {
    const { step, courtConfig, state, calculationReady, update, updateMany } = props;
    const rules: MilitaryPayrollRules = courtConfig.militaryPayroll!;
    const inputs = state.military!;
    const memory = calculationReady ? state.militaryMemory : undefined;
    const competence = militaryCompetence(state);
    const month = Number(competence.slice(5));
    const competences = useMemo(() => availableMilitaryCompetences(courtConfig), [courtConfig]);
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
            // Uma competência salva fora da cobertura atual continua visível para a pessoa trocar.
            const years = [...new Set([...competences.map(item => Number(item.slice(0, 4))), state.anoRef])].sort((a, b) => a - b);
            const months = [...new Set([...monthsOf(state.anoRef), month])].filter(item => item > 0).sort((a, b) => a - b);
            const changeYear = (year: number) => {
                const options = monthsOf(year);
                const next = !options.length || options.includes(month) ? month
                    : options.reduce((best, item) => Math.abs(item - month) < Math.abs(best - month) ? item : best);
                updateMany({ anoRef: year, mesRef: MONTHS[next - 1] });
            };
            return (
                <MilitaryCard id="competencia" title="Competência do holerite"
                    help="A competência é o mês da folha. Ela define a tabela de padrões, as regras da carreira e a tabela do Imposto de Renda. Só aparecem os meses com todas as regras cadastradas.">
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
                <MilitaryCard id="dados-principais" title="Dados principais"
                    help="O posto ou a graduação define o padrão de vencimento. A lista vai do maior para o menor padrão.">
                    <label className="block">
                        <span className={styles.label}>Posto ou graduação</span>
                        <select className={styles.input} value={`${state.cargo}|${state.padrao}`} onChange={event => {
                            const [cargo, padrao] = event.target.value.split('|');
                            updateMany({ cargo, padrao });
                        }}>
                            {militaryRankGroups(courtConfig).map(group => (
                                <optgroup key={group.cargo} label={group.label}>
                                    {group.padroes.map(([name]) => <option key={name} value={`${group.cargo}|${name}`}>{name}</option>)}
                                </optgroup>
                            ))}
                        </select>
                    </label>
                    {memory && <PresetGrossSummary compact lines={[
                        { label: state.remunerationModel?.baseLabel ?? 'Padrão', value: state.vencimento, isDiscount: false },
                        { label: state.remunerationModel?.gratificationLabel ?? 'Gratificação', value: state.gaj, isDiscount: false },
                    ]} />}
                </MilitaryCard>
            );
        case MILITARY_STEP.personalAdvantages: {
            const service = rules.service_time;
            if (!service) return text('Não há vantagem por tempo de serviço cadastrada.');
            return (
                <MilitaryCard id="tempo-de-servico" title="Tempo de serviço" source={resolveMonth(service.versions, competence)?.source}
                    help="Cada quinquênio corresponde a 5 anos de efetivo exercício. A sexta-parte entra sozinha quando o tempo informado dá direito a ela.">
                    <label className="block">
                        <span className={styles.label}>Quinquênios</span>
                        <select className={styles.input} value={inputs.servicePeriods} onChange={event => setInputs({ servicePeriods: Number(event.target.value) })}>
                            {Array.from({ length: service.max_input_periods + 1 }, (_, count) => (
                                <option key={count} value={count}>{count === 0 ? 'Nenhum (menos de 5 anos)' : `${count} (${count * 5} anos)`}</option>
                            ))}
                        </select>
                    </label>
                    {inputs.servicePeriods > 0 && inputs.hazardPay && check('Quinquênio também sobre a insalubridade (só se o holerite mostrar)',
                        inputs.serviceOnHazard, serviceOnHazard => setInputs({ serviceOnHazard }))}
                    {memory?.serviceTime && <PresetGrossSummary compact lines={[
                        { label: memory.serviceTime.label, value: memory.serviceTime.amount, isDiscount: false },
                        ...(memory.serviceTime.sixthAmount > 0 ? [{ label: memory.serviceTime.sixthLabel, value: memory.serviceTime.sixthAmount, isDiscount: false }] : []),
                    ]} />}
                </MilitaryCard>
            );
        }
        case MILITARY_STEP.benefits: {
            const meal = resolveMonth(rules.meal_allowance?.versions, competence);
            const shift = meal?.shifts.find(item => item.code === inputs.mealShift) ?? meal?.shifts[0];
            if (!meal || !shift) return text('Não há diária de alimentação cadastrada para esta competência.');
            return (
                <MilitaryCard id="diaria-alimentacao" title={rules.meal_allowance!.label} source={meal.source}
                    help="Informe a duração do turno e quantos turnos deram direito à diária. O valor soma ao líquido e não entra em nenhuma base de desconto.">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <label className="block">
                            <span className={styles.label}>Duração do turno</span>
                            <select className={styles.input} value={shift.code} onChange={event => setInputs({ mealShift: event.target.value, mealShifts: 0 })}>
                                {meal.shifts.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}
                            </select>
                        </label>
                        <label className="block">
                            <span className={styles.label}>Turnos no mês (até {shift.max_shifts})</span>
                            <input type="number" min={0} max={shift.max_shifts} step={1} className={styles.input} value={inputs.mealShifts}
                                onChange={event => setInputs({ mealShift: shift.code, mealShifts: Math.min(shift.max_shifts, Math.floor(toPositiveNumber(event.target.value))) })} />
                        </label>
                    </div>
                </MilitaryCard>
            );
        }
        case MILITARY_STEP.specialCompensation: {
            const functions = militaryFunctions(rules, state.cargo, competence);
            return (
                <>
                    <MilitaryCard id="insalubridade" title={rules.hazard_pay.label} source={resolveMonth(rules.hazard_pay.versions, competence)?.source}
                        help="Adicional em valor fixo, igual para todos os postos. Desmarque se ele não aparece no seu holerite.">
                        {check('Recebo o adicional', inputs.hazardPay, hazardPay => setInputs({ hazardPay }))}
                        {memory && memory.hazardPay.amount > 0 && text(`Valor na competência: ${formatCurrency(memory.hazardPay.amount)}.`)}
                    </MilitaryCard>
                    {rules.pro_labore && (
                        <MilitaryCard id="pro-labore" title={rules.pro_labore.label} source={resolveMonth(rules.pro_labore.versions, competence)?.source}
                            help="Gratificação de quem exerce função de direção ou comando. É um percentual do padrão e só vale para os postos previstos na lei.">
                            {functions.length > 0 ? (
                                <label className="block">
                                    <span className={styles.label}>Função de direção ou comando</span>
                                    <select className={styles.input} value={functions.some(item => item.code === inputs.functionCode) ? inputs.functionCode : ''}
                                        onChange={event => setInputs({ functionCode: event.target.value })}>
                                        <option value="">Sem pro labore</option>
                                        {functions.map(item => <option key={item.code} value={item.code}>{item.label} ({formatRate(item.rate)})</option>)}
                                    </select>
                                </label>
                            ) : text('Não há função de direção ou comando para o posto informado.')}
                        </MilitaryCard>
                    )}
                </>
            );
        }
        case MILITARY_STEP.pension:
            return (
                <>
                    <MilitaryCard id="previdencia-militar" title={rules.pension.label} source={resolveMonth(rules.pension.versions, competence)?.source}
                        help="Contribuição de alíquota única, sem teto, calculada sobre a remuneração do mês. Ela reduz a base do Imposto de Renda.">
                        {text(memory ? `${formatRate(memory.pension.rate)} sobre ${formatCurrency(memory.pension.base)}: ${formatCurrency(memory.pension.amount)}.`
                            : 'O desconto aparece quando o cálculo termina.')}
                    </MilitaryCard>
                    <MilitaryCard id="assistencia-medica" title={rules.medical_assistance.label} source={resolveMonth(rules.medical_assistance.versions, competence)?.source}
                        help="Desconto para a assistência médica. Ele não reduz a base do Imposto de Renda.">
                        {check('Tenho este desconto no holerite', inputs.medicalAssistance, medicalAssistance => setInputs({ medicalAssistance }))}
                        {memory && memory.medicalAssistance.amount > 0 && text(`${formatRate(memory.medicalAssistance.rate)} sobre ${formatCurrency(memory.medicalAssistance.base)}: ${formatCurrency(memory.medicalAssistance.amount)}.`)}
                    </MilitaryCard>
                </>
            );
        case MILITARY_STEP.incomeTax: {
            const tax = calculationReady ? state.incomeTaxMemory?.mensal : undefined;
            const setDependents = (value: number) => update('dependentes', Math.max(0, Math.floor(value)));
            return (
                <MilitaryCard id="dependentes-ir" title="Dependentes para IR"
                    help="Informe quantos dependentes estão cadastrados para o Imposto de Renda. A dedução mensal segue a tabela da competência.">
                    <div className="max-w-xs">
                        <label htmlFor="military-dependents" className={styles.label}>Dependentes (IR)</label>
                        <div className="flex items-stretch gap-2">
                            <button type="button" aria-label="Remover dependente" disabled={state.dependentes <= 0} onClick={() => setDependents(state.dependentes - 1)} className={stepperClass}>−</button>
                            <input id="military-dependents" type="number" min={0} step={1} className={`${styles.input} text-center font-mono font-semibold tabular-nums`}
                                value={state.dependentes} onChange={event => setDependents(toPositiveNumber(event.target.value))} />
                            <button type="button" aria-label="Adicionar dependente" onClick={() => setDependents(state.dependentes + 1)} className={stepperClass}>+</button>
                        </div>
                    </div>
                    {tax && <PresetGrossSummary compact lines={[
                        { label: 'Abatimento mensal dos dependentes (IR)', value: tax.deducoes.dependentes ?? 0, isDiscount: false },
                        { label: 'Base de cálculo do mês', value: tax.baseCalculo, isDiscount: false },
                        { label: 'IRRF do mês', value: tax.impostoRetido, isDiscount: true },
                    ]} />}
                </MilitaryCard>
            );
        }
        case MILITARY_STEP.credits:
        case MILITARY_STEP.discounts:
            return <MilitaryEventsSection key={step} type={step === MILITARY_STEP.credits ? 'C' : 'D'} rules={rules} state={state}
                calculationReady={calculationReady} onChange={setInputs} />;
        case MILITARY_STEP.notes:
            return <ObservationsSection state={state} update={update} styles={styles} />;
        default:
            return null;
    }
};
