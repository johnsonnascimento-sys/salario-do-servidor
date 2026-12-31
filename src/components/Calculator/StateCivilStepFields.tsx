import React, { useMemo } from 'react';
import {
    formatCompetence,
    stateCivilCompetence,
    stateCivilCompetences,
    stateCivilInputsOf,
    stateCivilParcelsOf,
    type StateCivilChange,
} from '../../services/agency/adapters/stateCivilStateToParams';
import type { CalculatorState, CourtConfig } from '../../types';
import type { StateCivilInputs, StateCivilPayrollMemory } from '../../types/stateCivilPayroll';
import { formatCurrency } from '../../utils/calculations';
import { formatPercentValue } from '../../utils/stateCivilPayslip';
import { CompetenceCeiling } from './CompetenceCeiling';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { ObservationsSection } from './ObservationsSection';
import { StateCivilAlimonySection } from './StateCivilAlimonySection';
import { StateCivilBenefitsSection } from './StateCivilBenefitsSection';
import { StateCivilBasicSection } from './StateCivilBasicSection';
import { StateCivilAmountList, StateCivilCard, StateCivilPendencyNotes, stateCivilStepperClass, stateCivilTextClass } from './StateCivilCard';
import { StateCivilCeilingSection } from './StateCivilCeilingSection';
import { StateCivilGratificationsSection } from './StateCivilGratificationsSection';
import { StateCivilLeaveCashSection } from './StateCivilLeaveCashSection';
import { StateCivilPensionSection } from './StateCivilPensionSection';
import { StateCivilQualificationSection } from './StateCivilQualificationSection';
import { StateCivilServiceTimeSection } from './StateCivilServiceTimeSection';
import { StateCivilSubstitutionSection } from './StateCivilSubstitutionSection';
import { StateCivilThirteenthSection } from './StateCivilThirteenthSection';
import { StateCivilVacationSection } from './StateCivilVacationSection';
import { StateCivilWarrantSection } from './StateCivilWarrantSection';
import { STATE_CIVIL_STEP, STATE_CIVIL_UPCOMING } from './stateCivilSections';
import { styles } from './styles';
import { IncomeTaxCalculationMemoryBlock } from './taxBreakdownContent';

interface Props {
    step: number;
    courtConfig: CourtConfig;
    state: CalculatorState;
    /** Só com o cálculo pronto. */
    memory?: StateCivilPayrollMemory;
    update: (field: keyof CalculatorState, value: any) => void;
    updateMany: (patch: Partial<CalculatorState>) => void;
    onChange: (change: StateCivilChange) => void;
}

const MONTHS = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];

/** Verbas da etapa que ainda ficam fora da conta. */
const UpcomingCard: React.FC<{ items: readonly string[] }> = ({ items }: { items: readonly string[] }) => (
    <StateCivilCard id="em-preparacao" title="Ainda não entra na conta">
        <p className={stateCivilTextClass}>Se você recebe ou paga alguma destas verbas, o líquido será diferente:</p>
        <ul className={`${stateCivilTextClass} list-disc pl-5`}>{items.map(item => <li key={item}>{item}</li>)}</ul>
    </StateCivilCard>
);

const CompetenceFields: React.FC<Pick<Props, 'courtConfig' | 'state' | 'update' | 'updateMany'>> = ({ courtConfig, state, update, updateMany }: Pick<Props, 'courtConfig' | 'state' | 'update' | 'updateMany'>) => {
    const { available, next } = useMemo(() => stateCivilCompetences(courtConfig), [courtConfig]);
    const current = stateCivilCompetence(state);
    const month = Number(current.slice(5));
    const monthsOf = (year: number) => available.filter(item => item.startsWith(`${year}-`)).map(item => Number(item.slice(5)));
    const years = [...new Set([...available.map(item => Number(item.slice(0, 4))), state.anoRef])].sort((a, b) => a - b);
    const months = [...new Set([...monthsOf(state.anoRef), month])].filter(item => item > 0).sort((a, b) => a - b);
    const changeYear = (year: number) => {
        const options = monthsOf(year);
        const target = !options.length || options.includes(month) ? month
            : options.reduce((best, item) => Math.abs(item - month) < Math.abs(best - month) ? item : best);
        updateMany({ anoRef: year, mesRef: MONTHS[target - 1] });
    };
    const offered = (year: number, item: number) => available.includes(`${year}-${String(item).padStart(2, '0')}`);
    const { first_competence: first } = courtConfig.stateCivilPayroll!.rules;

    return (
        <StateCivilCard id="competencia" title="Competência do contracheque" guides={['imposto-de-renda-servidor-publico']}
            help={<p>O mês escolhido define a tabela de vencimentos, a previdência, o IAMSPE, o Imposto de Renda e o teto. Em mês futuro sem a tabela da previdência, a conta usa a última publicada. O resultado mostra a vigência das tabelas.</p>}>
            <div>
                <div className="flex max-w-md gap-2.5">
                    <select aria-label="Mês da folha" className={`${styles.input} min-w-0 flex-1`} value={MONTHS[month - 1]} onChange={event => update('mesRef', event.target.value)}>
                        {months.map(item => (
                            <option key={item} value={MONTHS[item - 1]} disabled={!offered(state.anoRef, item)}>
                                {MONTHS[item - 1]}{offered(state.anoRef, item) ? '' : ' (indisponível)'}
                            </option>
                        ))}
                    </select>
                    <select aria-label="Ano da folha" className={`${styles.input} !w-24 shrink-0 font-mono font-semibold tabular-nums sm:!w-28`} value={state.anoRef}
                        onChange={event => changeYear(Number(event.target.value))}>
                        {years.map(year => <option key={year} value={year}>{year}</option>)}
                    </select>
                </div>
                <p className="mt-2 text-body-xs text-neutral-600 dark:text-neutral-400">
                    A folha começa em {formatCompetence(first)}.
                    {next && ` ${formatCompetence(next.competence)} ainda não está na lista porque falta cadastrar ${next.missing.join(', ')}.`}
                </p>
                <CompetenceCeiling config={courtConfig} year={state.anoRef} month={month} />
            </div>
        </StateCivilCard>
    );
};

const IncomeTaxFields: React.FC<Pick<Props, 'courtConfig' | 'state' | 'memory' | 'update'>> = ({ courtConfig, state, memory, update }: Pick<Props, 'courtConfig' | 'state' | 'memory' | 'update'>) => {
    const setDependents = (value: number) => update('dependentes', Math.max(0, Math.floor(value)));
    const tax = memory ? state.incomeTaxMemory?.mensal : undefined;
    const complementary = (memory?.incomeTaxDeductions.previdenciaComplementar ?? 0) > 0;
    return (
        <div className="space-y-4">
            <StateCivilCard id="dependentes-ir" title="Dependentes para IR" guides={['imposto-de-renda-servidor-publico']}
                help={<p>Conte só os dependentes cadastrados na folha para o Imposto de Renda. A folha compara as deduções legais com o desconto simplificado e usa a maior.</p>}>
                <div className="max-w-xs">
                    <label htmlFor="state-civil-dependents" className={styles.label}>Dependentes (IR)</label>
                    <div className="flex items-stretch gap-2">
                        <button type="button" aria-label="Remover dependente" disabled={state.dependentes <= 0} onClick={() => setDependents(state.dependentes - 1)} className={stateCivilStepperClass}>−</button>
                        <input id="state-civil-dependents" type="number" min={0} step={1} className={`${styles.input} text-center font-mono font-semibold tabular-nums`}
                            value={state.dependentes} onChange={event => setDependents(toPositiveNumber(event.target.value))} />
                        <button type="button" aria-label="Adicionar dependente" onClick={() => setDependents(state.dependentes + 1)} className={stateCivilStepperClass}>+</button>
                    </div>
                </div>
                <StateCivilAmountList label="Dedução por dependentes" lines={[
                    { label: 'Dedução mensal dos dependentes', value: formatCurrency(state.dependentes * (courtConfig.values?.deducao_dep ?? 0)) },
                ]} />
            </StateCivilCard>
            <StateCivilCard id="imposto-de-renda" title="Imposto de Renda do mês" guides={['imposto-de-renda-servidor-publico']}
                help={<p>O imposto do mês considera as parcelas tributáveis da folha. Auxílios e diligências ficam fora. O 13º tem cálculo próprio.</p>}>
                {tax ? (
                    <IncomeTaxCalculationMemoryBlock memory={tax} totalLabel="Imposto retido (mensal)" showHeaderSummary
                        pensionLabel={complementary ? 'SPPREV e SP-PREVCOM' : 'SPPREV'} />
                ) : <p className={stateCivilTextClass}>O imposto aparece depois de responder às perguntas em aberto.</p>}
            </StateCivilCard>
        </div>
    );
};

/** Campos de cada etapa da folha civil estadual. Valores e avisos vêm do motor e da configuração. */
export const StateCivilStepFields: React.FC<Props> = ({ step, courtConfig, state, memory, update, updateMany, onChange }: Props) => {
    const upcoming = STATE_CIVIL_UPCOMING[step];
    const patch = (values: Partial<StateCivilInputs>) => onChange({ inputs: { ...stateCivilInputsOf(state), ...values }, removed: [] });
    const section = { courtConfig, state, memory, onChange: patch };
    switch (step) {
        case STATE_CIVIL_STEP.competence:
            return <CompetenceFields courtConfig={courtConfig} state={state} update={update} updateMany={updateMany} />;
        case STATE_CIVIL_STEP.basic:
            return <StateCivilBasicSection courtConfig={courtConfig} state={state} memory={memory} onChange={onChange} />;
        case STATE_CIVIL_STEP.qualification:
            return <StateCivilQualificationSection {...section} />;
        case STATE_CIVIL_STEP.personalAdvantages:
            return <StateCivilServiceTimeSection {...section} />;
        case STATE_CIVIL_STEP.benefits:
            return <StateCivilBenefitsSection {...section} />;
        case STATE_CIVIL_STEP.specialCompensation: {
            const retej = stateCivilParcelsOf(state, courtConfig, memory).find(parcel => parcel.id === 'retej');
            return (
                <div className="space-y-4">
                    <StateCivilGratificationsSection {...section} />
                    <StateCivilCard id="retej" title="RETEJ" source={retej?.source}
                        help={<p>A RETEJ acompanha o cargo que a tabela oficial indica. Ela entra sozinha no cálculo, sem campo para preencher.</p>}>
                        {retej ? (
                            <>
                                <StateCivilAmountList label="RETEJ" lines={[{
                                    label: retej.label, value: formatCurrency(retej.amount),
                                    detail: `${formatPercentValue(retej.percent ?? 0)} do padrão de ${formatCurrency(retej.percentBase ?? 0)}`,
                                }]} />
                                <StateCivilPendencyNotes memory={memory} subjects={[retej.label]} />
                            </>
                        ) : (
                            <p className={stateCivilTextClass}>
                                {stateCivilInputsOf(state).positionId ? 'O cargo escolhido não recebe a RETEJ.' : 'Escolha o cargo em Dados básicos para saber se ele recebe a RETEJ.'}
                            </p>
                        )}
                    </StateCivilCard>
                </div>
            );
        }
        case STATE_CIVIL_STEP.pension:
            return <StateCivilPensionSection {...section} />;
        case STATE_CIVIL_STEP.incomeTax:
            return <IncomeTaxFields courtConfig={courtConfig} state={state} memory={memory} update={update} />;
        case STATE_CIVIL_STEP.credits:
            return (
                <div className="space-y-4">
                    <StateCivilSubstitutionSection {...section} />
                    <StateCivilThirteenthSection {...section} />
                    <StateCivilVacationSection {...section} />
                    <StateCivilLeaveCashSection {...section} />
                    <StateCivilWarrantSection {...section} />
                    {upcoming && <UpcomingCard items={upcoming} />}
                </div>
            );
        case STATE_CIVIL_STEP.discounts:
            return (
                <div className="space-y-4">
                    <StateCivilAlimonySection {...section} />
                    <StateCivilCeilingSection {...section} />
                    {upcoming && <UpcomingCard items={upcoming} />}
                </div>
            );
        case STATE_CIVIL_STEP.notes:
            return <ObservationsSection state={state} update={update} styles={styles} />;
        default:
            return upcoming ? <UpcomingCard items={upcoming} /> : null;
    }
};
