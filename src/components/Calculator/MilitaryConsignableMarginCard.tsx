import React from 'react';
import type { MilitaryConsignableMarginInput, MilitaryConsignableMarginMemory } from '../../types/militaryActiveCredits';
import { formatCurrency } from '../../utils/calculations';
import { formatRate } from '../../utils/militaryPayslip';
import { MilitaryCard } from './MilitaryCard';
import { CheckField } from './MilitaryFields';

interface Props {
    label: string;
    source?: string;
    input?: MilitaryConsignableMarginInput;
    memory?: MilitaryConsignableMarginMemory;
    onChange: (input: MilitaryConsignableMarginInput) => void;
}

const row = 'flex items-start justify-between gap-3 py-1.5';
const money = 'shrink-0 font-mono font-semibold tabular-nums';

/** Quanto pode ser comprometido com consignados. Só informa: nada é descontado. */
export const MilitaryConsignableMarginCard: React.FC<Props> = ({ label, source, input, memory, onChange }) => {
    const optional = (memory?.parcels ?? []).filter(item => item.optional);
    return (
        <MilitaryCard id="margem-consignavel" title={label} source={source}
            help="Parcelas permanentes menos os descontos obrigatórios (Decreto nº 60.435/2014, arts. 2º e 3º). Extras, indenizações, alimentação, 13º e férias ficam fora.">
            <p className="text-body-sm text-neutral-600 dark:text-neutral-400">
                Estimativa do limite para empréstimos e cartões. Não entra como desconto. O que você já tem contratado reduz o valor disponível.
            </p>
            {memory ? (
                <>
                    <dl className="divide-y divide-neutral-200 text-body-sm text-neutral-700 dark:divide-neutral-700 dark:text-neutral-200">
                        {memory.limits.map(limit => (
                            <div key={limit.label} className={row}>
                                <dt className="min-w-0">
                                    {limit.label} ({formatRate(limit.rate)})
                                    {limit.note && <span className="block text-body-xs text-neutral-600 dark:text-neutral-400">{limit.note}</span>}
                                </dt>
                                <dd className={money}>{formatCurrency(limit.amount)}</dd>
                            </div>
                        ))}
                    </dl>
                    <details className="text-body-sm text-neutral-700 dark:text-neutral-200">
                        <summary className="cursor-pointer py-2 font-semibold text-brand-blue dark:text-brand-sky">Como cheguei à base de {formatCurrency(memory.base)}</summary>
                        <dl className="divide-y divide-neutral-200 dark:divide-neutral-700">
                            {memory.parcels.filter(item => item.included).map(item => (
                                <div key={item.key} className={row}><dt>{item.label}</dt><dd className={money}>{formatCurrency(item.amount)}</dd></div>
                            ))}
                            {memory.deductions.map(item => (
                                <div key={item.label} className={row}><dt>{item.label}</dt><dd className={money}>− {formatCurrency(item.amount)}</dd></div>
                            ))}
                        </dl>
                    </details>
                    {optional.length > 0 && (
                        <fieldset className="space-y-2">
                            <legend className="text-body-xs text-neutral-600 dark:text-neutral-400">
                                O decreto não deixa claro se estas parcelas contam. Marque se o sistema de consignação as considera:
                            </legend>
                            {optional.map(item => (
                                <CheckField key={item.key} label={`${item.label} (${formatCurrency(item.amount)})`} checked={item.included}
                                    onChange={checked => onChange({ included: { ...input?.included, [item.key]: checked } })} />
                            ))}
                        </fieldset>
                    )}
                </>
            ) : <p className="text-body-sm text-neutral-600 dark:text-neutral-400">O limite aparece quando o cálculo termina.</p>}
        </MilitaryCard>
    );
};
