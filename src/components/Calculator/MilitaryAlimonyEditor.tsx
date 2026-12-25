import React from 'react';
import type { MilitaryInputs } from '../../types/militaryPayroll';
import { Field, NumberField } from './MilitaryFields';
import { styles } from './styles';

interface Props {
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

/** Pensão alimentícia: valor do holerite e título que permite deduzir do IRRF. */
export const MilitaryAlimonyEditor: React.FC<Props> = ({ inputs, onChange }) => {
    const alimony = inputs.alimony ?? { amount: 0 };
    const { hasLegalTitle } = alimony;
    return (
        <div className="space-y-4">
            <NumberField
                label="Valor descontado no holerite (R$)"
                step="0.01"
                value={alimony.amount || undefined}
                onChange={amount => onChange({ alimony: { ...alimony, amount: amount ?? 0 } })}
            />
            <Field label="Há decisão judicial, acordo homologado ou escritura pública?">
                <select
                    className={styles.input}
                    value={hasLegalTitle === undefined ? '' : hasLegalTitle ? 'sim' : 'nao'}
                    onChange={event => onChange({ alimony: {
                        amount: alimony.amount,
                        ...(event.target.value ? { hasLegalTitle: event.target.value === 'sim' } : {}),
                    } })}
                >
                    <option value="">Selecione</option>
                    <option value="sim">Sim</option>
                    <option value="nao">Não</option>
                </select>
            </Field>
            <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                Só com o “Sim” o valor entra nas deduções do IRRF. Informe só a pensão da folha mensal. A parte do 13º e das férias não é calculada.
            </p>
        </div>
    );
};
