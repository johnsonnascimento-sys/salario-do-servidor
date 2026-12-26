import React from 'react';
import { acceptsStandaloneBenefits } from '../../services/agency/engine/modules/militaryStandaloneBenefits';
import type { MilitaryInputs, MilitaryPayrollMemory, MilitaryPayrollRules } from '../../types/militaryPayroll';
import type { MilitaryIndemnityEvent, MilitaryStandaloneBenefitsInput } from '../../types/militaryStandaloneBenefits';
import { formatCurrency } from '../../utils/calculations';
import { MilitaryCard } from './MilitaryCard';
import { Field, NumberField } from './MilitaryFields';
import { styles } from './styles';

interface Props {
    rules: MilitaryPayrollRules;
    inputs: MilitaryInputs;
    memory?: MilitaryPayrollMemory;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

/** Auxílio-funeral, indenização e salário-família: consulta à parte, sem efeito no líquido. */
export const MilitaryStandaloneBenefitsCard: React.FC<Props> = ({ rules, inputs, memory, onChange }) => {
    const settings = rules.standalone_benefits;
    if (!settings || !acceptsStandaloneBenefits(rules, inputs)) return null;
    const input = inputs.standaloneBenefits ?? {};
    const patch = (next: Partial<MilitaryStandaloneBenefitsInput>) => onChange({ standaloneBenefits: { ...input, ...next } });
    const items = memory?.standaloneBenefits?.items ?? [];
    return (
        <MilitaryCard id="beneficios-avulsos" title={settings.label}
            help="Estimativas que não entram no holerite nem no líquido. O direito depende de pedido e de apuração. O auxílio-reclusão não é calculado, porque o critério de renda não está confirmado.">
            <p className="text-body-xs text-neutral-600 dark:text-neutral-400">Só para consulta. Nada daqui entra no líquido.</p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Field label={settings.funeral.label}>
                    <select className={styles.input} value={input.funeral ?? ''}
                        onChange={event => patch({ funeral: (event.target.value || undefined) as MilitaryStandaloneBenefitsInput['funeral'] })}>
                        <option value="">Não calcular</option>
                        <option value="comum">Morte comum</option>
                        <option value="servico">Morte por lesão em serviço</option>
                    </select>
                </Field>
                <Field label={settings.indemnity.label}>
                    <select className={styles.input} value={input.indemnity?.event ?? ''}
                        onChange={event => patch({ indemnity: event.target.value ? { ...input.indemnity, event: event.target.value as MilitaryIndemnityEvent } : undefined })}>
                        <option value="">Não calcular</option>
                        <option value="morte">Morte em serviço</option>
                        <option value="invalidez_total">Invalidez total em serviço</option>
                        <option value="invalidez_parcial">Invalidez parcial em serviço</option>
                    </select>
                </Field>
                <NumberField label={`${settings.family_allowance.label}: filhos com menos de ${settings.family_allowance.max_age} anos ou inválidos`}
                    value={input.familyChildren} onChange={familyChildren => patch({ familyChildren })} />
                {input.indemnity?.event === 'invalidez_parcial' && (
                    <NumberField label="Grau de invalidez apurado (%)" step="0.01" max={100} value={input.indemnity.percent}
                        onChange={percent => patch({ indemnity: { ...input.indemnity!, percent } })} />
                )}
                {input.indemnity && (
                    <NumberField label="Seguro do Estado já recebido (R$)" step="0.01" value={input.indemnity.insurancePaid}
                        onChange={insurancePaid => patch({ indemnity: { ...input.indemnity!, insurancePaid } })} />
                )}
            </div>
            {items.length > 0 && (
                <ul className="space-y-3" aria-live="polite">
                    {items.map(item => (
                        <li key={item.code} className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-body-sm font-semibold text-brand-ink dark:text-white">{item.label}</span>
                                {item.amount !== undefined && <span className="font-mono text-body-sm font-semibold tabular-nums">{formatCurrency(item.amount)}</span>}
                            </div>
                            <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-400">
                                {item.text}{' '}
                                {item.sources.map(({ label, source }) => (
                                    <a key={source + label} className="mr-2 underline" href={source} target="_blank" rel="noreferrer">{label}</a>
                                ))}
                            </p>
                        </li>
                    ))}
                </ul>
            )}
        </MilitaryCard>
    );
};
