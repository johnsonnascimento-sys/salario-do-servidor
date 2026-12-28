import React from 'react';
import { stateCivilCompetence, stateCivilInputsOf, stateCivilParcelsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import { resolveMonth } from '../../services/config/monthlyRule';
import { resolveMonthOrLatest } from '../../services/agency/engine/modules/stateRuleVersions';
import type { StateCivilDiscountId, StateCivilPayrollMemory, StateCivilRates } from '../../types/stateCivilPayroll';
import { formatCurrency } from '../../utils/calculations';
import { formatPercentValue, stateCivilDiscountText } from '../../utils/stateCivilPayslip';
import {
    parseStateCivilNumber as parseNumber,
    StateCivilAmountList,
    StateCivilCard,
    StateCivilPendencyNotes,
    StateCivilYesNo,
    stateCivilTextClass,
    type StateCivilSectionProps as Props,
} from './StateCivilCard';
import { StateCivilPermanenceSection } from './StateCivilPermanenceSection';
import { styles } from './styles';

interface DiscountSummaryProps { memory?: StateCivilPayrollMemory; ids: StateCivilDiscountId[]; label: string }

/** Descontos do cartão, com a base e a conta devolvidas pelo motor. */
const DiscountSummary: React.FC<DiscountSummaryProps> = ({ memory, ids, label }: DiscountSummaryProps) => {
    if (!memory) return <p className={stateCivilTextClass}>O desconto aparece depois de responder às perguntas em aberto.</p>;
    const items = memory.discounts.filter(item => ids.includes(item.id));
    if (items.length === 0) return null;
    return (
        <>
            <StateCivilAmountList label={label} lines={items.map(item => ({
                label: item.label, detail: stateCivilDiscountText(item), value: formatCurrency(item.amount),
            }))} />
            <StateCivilPendencyNotes memory={memory} subjects={items.map(item => item.label)} />
        </>
    );
};

interface AgeInputProps { label: string; value: number | null | undefined; onChange: (age: number | null) => void }

const AgeInput: React.FC<AgeInputProps> = ({ label, value, onChange }: AgeInputProps) => (
    <label className="block w-full max-w-xs">
        <span className={styles.label}>{label}</span>
        <input type="number" inputMode="numeric" min={0} step={1} className={styles.input} value={value ?? ''} placeholder="Anos completos"
            onChange={event => onChange(parseNumber(event.target.value))} />
    </label>
);

interface AgeListProps { id: string; person: string; plural: string; ages: (number | null)[]; onChange: (ages: (number | null)[]) => void }

/** Idades de beneficiários ou agregados, uma por pessoa. */
const AgeList: React.FC<AgeListProps> = ({ id, person, plural, ages, onChange }: AgeListProps) => {
    const remove = (index: number) => {
        onChange(ages.filter((_, position) => position !== index));
        // O botão que tinha o foco some junto com a linha.
        document.getElementById(id)?.focus();
    };
    return (
        <div role="group" aria-label={plural} className="space-y-3">
            {ages.map((age, index) => (
                <div key={index} className="flex max-w-sm items-end gap-2">
                    <AgeInput label={`Idade do ${person} ${index + 1}`} value={age}
                        onChange={next => onChange(ages.map((item, position) => position === index ? next : item))} />
                    <button type="button" aria-label={`Remover ${person} ${index + 1}`} onClick={() => remove(index)}
                        className="min-h-11 shrink-0 rounded-xl px-3 text-body-sm font-semibold text-error-700 hover:bg-error-50 dark:text-error-300 dark:hover:bg-error-900/30">
                        Remover
                    </button>
                </div>
            ))}
            <button type="button" id={id} onClick={() => onChange([...ages, null])} className={`${styles.actionButton} sm:!w-auto`}>
                Adicionar {person}
            </button>
        </div>
    );
};

const rateText = (rates: StateCivilRates, seniorAge: number) => rates.base === rates.senior
    ? formatPercentValue(rates.base)
    : `${formatPercentValue(rates.base)} até ${seniorAge - 1} anos e ${formatPercentValue(rates.senior)} a partir de ${seniorAge}`;

/** Previdência (SPPREV ou INSS), previdência complementar e IAMSPE. */
export const StateCivilPensionSection: React.FC<Props> = ({ courtConfig, state, memory, onChange }: Props) => {
    const { rules } = courtConfig.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    const competence = stateCivilCompetence(state);
    const complementary = resolveMonth(rules.complementary_pension.versions, competence);
    const health = resolveMonth(rules.health_contribution.versions, competence);
    const regimeNote = rules.pendencies.find(item => item.id === rules.complementary_pension.pending_id)?.message;
    const optional = stateCivilParcelsOf(state, courtConfig, memory).filter(parcel => parcel.bases.spprev === 'option_off');
    const onlyCommission = inputs.situation === 'so_comissao';

    return (
        <div className="space-y-4">
            {onlyCommission ? (
                <StateCivilCard id="previdencia" title="INSS" source={memory?.discounts.find(item => item.id === 'inss')?.source}
                    guides={['contribuicao-previdenciaria-pss-funpresp']}
                    help={<p>Quem tem só cargo em comissão contribui ao INSS, por faixa e até o teto. A SPPREV e a SP-PREVCOM não se aplicam.</p>}>
                    <DiscountSummary memory={memory} ids={['inss']} label="Desconto do INSS" />
                </StateCivilCard>
            ) : (
                <StateCivilCard id="previdencia" title="SPPREV" source={resolveMonthOrLatest(rules.pension.versions, competence)?.version.source}
                    guides={['contribuicao-previdenciaria-pss-funpresp']} help={
                        <>
                            <p>Veja no contracheque se a base da SPPREV para no teto do INSS.</p>
                            <p>Quem ingressou depois do início do regime complementar costuma ter o limite. Quem ingressou antes só tem o limite se aderiu a ele. Quem veio de outro cargo público, sem intervalo, pode ter mantido a regra antiga.</p>
                        </>
                    }>
                    <StateCivilYesNo name="teto-inss" legend="Sua previdência é limitada ao teto do INSS?"
                        hint={['Já vem marcado “Não”. Confira no contracheque e troque, se for o seu caso.', regimeNote].filter(Boolean).join(' ')}
                        value={inputs.limitedToRgpsCeiling} options={{ yes: 'Sim, a base para no teto', no: 'Não, contribuo sobre toda a base' }}
                        onChange={limitedToRgpsCeiling => onChange({
                            limitedToRgpsCeiling, ...(!limitedToRgpsCeiling && { complementaryPercent: undefined }),
                        })} />
                    {optional.length > 0 && (
                        <label className={styles.checkboxLabel}>
                            <input type="checkbox" className={styles.checkbox} checked={inputs.includeOptionalParcels === true}
                                onChange={event => onChange({ includeOptionalParcels: event.target.checked })} />
                            <span>Optei por contribuir também sobre: {optional.map(parcel => parcel.label).join(', ')}</span>
                        </label>
                    )}
                    {optional.length > 0 && inputs.limitedToRgpsCeiling && (
                        <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                            A opção leva essas parcelas à SPPREV, até o teto do INSS, e à SP-PREVCOM, no que passar dele.
                        </p>
                    )}
                    {inputs.limitedToRgpsCeiling && complementary && (
                        <label className="block max-w-xs">
                            <span className={styles.label}>SP-PREVCOM: sua contribuição (%)</span>
                            <input type="number" inputMode="decimal" min={0} max={complementary.max_rate_percent} step={0.5} className={styles.input}
                                value={inputs.complementaryPercent ?? ''} placeholder="0"
                                onChange={event => onChange({ complementaryPercent: parseNumber(event.target.value) ?? undefined })} />
                            <span className="mt-1 block text-body-xs text-neutral-600 dark:text-neutral-400">
                                De 0 a {formatPercentValue(complementary.max_rate_percent)}, sobre o que passa do teto do INSS. Deixe em branco se não participa.
                            </span>
                        </label>
                    )}
                    <DiscountSummary memory={memory} ids={['spprev', 'previdencia_complementar']} label="Descontos da previdência" />
                </StateCivilCard>
            )}

            <StateCivilCard id="iamspe" title="IAMSPE" source={health?.source} help={
                <>
                    <p>O percentual depende da idade de cada pessoa na competência. Titular, beneficiários e agregados saem em linhas separadas.</p>
                    {health && (
                        <ul className="list-disc pl-5">
                            <li>Titular: {rateText(health.member, health.senior_age)}.</li>
                            <li>Cada beneficiário: {rateText(health.beneficiary, health.senior_age)}.</li>
                            <li>Cada agregado: {rateText(health.aggregate, health.senior_age)}.</li>
                        </ul>
                    )}
                </>
            }>
                <StateCivilYesNo name="iamspe-desconto" legend="Há desconto do IAMSPE no seu contracheque?" value={inputs.healthContributes}
                    hint="IAMSPE é a assistência médica do servidor estadual. Já vem marcado “Não desconta”: se o desconto aparece no seu contracheque, marque “Sim”."
                    options={{ yes: 'Sim, há desconto', no: 'Não desconta' }} onChange={healthContributes => onChange({ healthContributes })} />
                {inputs.healthContributes && (
                    <div className="space-y-4">
                        <AgeInput label="Sua idade" value={inputs.age} onChange={age => onChange({ age })} />
                        <AgeList id="adicionar-beneficiario" person="beneficiário" plural="Beneficiários" ages={inputs.beneficiaryAges ?? []}
                            onChange={beneficiaryAges => onChange({ beneficiaryAges })} />
                        <AgeList id="adicionar-agregado" person="agregado" plural="Agregados" ages={inputs.aggregateAges ?? []}
                            onChange={aggregateAges => onChange({ aggregateAges })} />
                    </div>
                )}
                {inputs.healthContributes !== false && (
                    <DiscountSummary memory={memory} ids={['iamspe', 'iamspe_beneficiarios', 'iamspe_agregados']} label="Descontos do IAMSPE" />
                )}
            </StateCivilCard>
            {!onlyCommission && <StateCivilPermanenceSection courtConfig={courtConfig} state={state} memory={memory} onChange={onChange} />}
        </div>
    );
};
