import React from 'react';
import { inactiveStatusOf, isBenefitInformed } from '../../services/agency/engine/modules/militaryInactive';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { MilitaryInactiveConfig, MilitaryInactiveInputs, RetirementTaxExemptionConfig } from '../../types/militaryInactive';
import type { MilitaryInputs, MilitaryPayrollMemory, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { MilitaryCard } from './MilitaryCard';
import { CheckField, Field, NumberField } from './MilitaryFields';
import { PresetGrossSummary } from './PresetGrossSummary';
import { styles } from './styles';

interface CardProps {
    rules: MilitaryPayrollRules;
    inputs: MilitaryInputs;
    competence: string;
    memory?: MilitaryPayrollMemory;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

type InactiveVersion = NonNullable<MilitaryInactiveConfig['inactive']>['versions'][number];
const hint = 'text-body-xs text-neutral-600 dark:text-neutral-400';
export const inactiveRule = (rules: MilitaryPayrollRules, competence: string) =>
    resolveMonth<InactiveVersion>(rules.inactive?.versions, competence);

/** Ativa, reserva, reforma ou pensão: a escolha define as verbas, os descontos e o imposto. */
export const MilitaryStatusCard: React.FC<CardProps> = ({ rules, inputs, competence, memory, onChange }) => {
    if (!rules.inactive) return null;
    const status = inactiveStatusOf(rules, inputs);
    const informed = isBenefitInformed(status, inputs);
    const reduction = memory?.inactive?.accumulation?.reduction;
    return (
        <MilitaryCard id="situacao-funcional" title={rules.inactive.label} source={status && inactiveRule(rules, competence)?.source}
            help="A situação define quais verbas entram, a base da previdência e a isenção do Imposto de Renda. O simulador não decide se há direito à reserva, à reforma ou à pensão.">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Field label="Situação">
                    <select id="military-functional-status" className={styles.input} value={status?.code ?? 'ativa'}
                        onChange={event => onChange({ functionalStatus: event.target.value as MilitaryInactiveInputs['functionalStatus'] })}>
                        <option value="ativa">Ativa</option>
                        {rules.inactive.statuses.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}
                    </select>
                </Field>
                {status && !status.informed_only && (
                    <Field label="Proventos">
                        <select className={styles.input} value={informed ? 'informado' : 'tabela'}
                            onChange={event => onChange({ benefitMode: event.target.value as MilitaryInactiveInputs['benefitMode'] })}>
                            <option value="tabela">Pela tabela</option>
                            <option value="informado">Pelo holerite</option>
                        </select>
                    </Field>
                )}
                {status && informed && (
                    <NumberField label={`${status.benefit_label}, valor bruto (R$)`} step="0.01" value={inputs.benefitAmount}
                        onChange={benefitAmount => onChange({ benefitAmount })} />
                )}
            </div>
            {status && (
                <p className={hint}>
                    {status.informed_only
                        ? 'Informe só a sua quota, antes dos descontos e do redutor de acumulação. O simulador não calcula o rateio entre dependentes.'
                        : informed
                            ? 'Some todas as parcelas permanentes dos proventos, sem o 13º.'
                            : 'Os proventos usam o posto, os quinquênios, a sexta-parte e a insalubridade que você informar. Confira com o ato de concessão.'}
                    {' '}As verbas só da ativa ficam fora da conta.
                </p>
            )}
            {status && informed && memory && (
                <PresetGrossSummary compact lines={[
                    { label: status.benefit_label, value: reduction?.target === 'este' ? reduction.after : inputs.benefitAmount ?? 0, isDiscount: false },
                    { label: `${memory.pension.label} (mensal)`, value: memory.pension.amount, isDiscount: true },
                    ...(memory.medicalAssistance.amount > 0 ? [{ label: memory.medicalAssistance.label, value: memory.medicalAssistance.amount, isDiscount: true }] : []),
                ]} />
            )}
        </MilitaryCard>
    );
};

/** Meses que mantêm a insalubridade nos proventos. */
export const MilitaryHazardMonths: React.FC<Pick<CardProps, 'rules' | 'inputs' | 'competence' | 'onChange'>> = ({ rules, inputs, competence, onChange }) => {
    const rule = inactiveRule(rules, competence);
    if (!inactiveStatusOf(rules, inputs) || !rule) return null;
    return (
        <div className="max-w-sm space-y-1">
            <NumberField label={`Meses com o adicional, nos últimos ${rule.hazard_full_months} da ativa`} max={rule.hazard_full_months}
                value={inputs.hazardMonths} onChange={hazardMonths => onChange({ hazardMonths })} />
            <p className={hint}>
                Cada mês vale 1/{rule.hazard_full_months} do adicional. Em branco, ele entra inteiro, com aviso.{' '}
                <a className="underline" href={rule.hazard_source} target="_blank" rel="noreferrer">Norma</a>
            </p>
        </div>
    );
};

/** Isenções de proventos e pensões, só fora da ativa. */
export const MilitaryTaxExemptionCard: React.FC<CardProps & { config?: RetirementTaxExemptionConfig }> = ({
    rules, inputs, competence, config, memory, onChange,
}) => {
    const status = inactiveStatusOf(rules, inputs);
    if (!status) return null;
    const rule = resolveMonth<RetirementTaxExemptionConfig['versions'][number]>(config?.versions, competence);
    const exemption = memory?.inactive?.taxExemption;
    return (
        <MilitaryCard id="isencao-ir" title="Isenção de proventos e pensão" source={rule?.source}
            help="A parcela isenta por idade vale para proventos e pensão, no mês e no 13º. A isenção por doença grave alcança todo o provento ou pensão e depende de laudo oficial. Créditos avulsos continuam tributados.">
            {rule && (
                <CheckField label={`Tenho ${rule.min_age} anos ou mais: ${formatCurrency(rule.monthly_amount)} por mês sem imposto`}
                    checked={inputs.taxExemptSenior} onChange={taxExemptSenior => onChange({ taxExemptSenior })} />
            )}
            <CheckField label="Tenho isenção reconhecida por doença grave ou acidente em serviço"
                checked={inputs.taxExemptIllness} onChange={taxExemptIllness => onChange({ taxExemptIllness })} />
            {rule && <p className={hint}>Marque a idade a partir do mês do aniversário. Se outra fonte já aplica essa parcela, não marque: ela é única por pessoa.</p>}
            {exemption && <PresetGrossSummary compact lines={[{ label: 'Parte isenta no mês', value: exemption.amount, isDiscount: false }]} />}
        </MilitaryCard>
    );
};
