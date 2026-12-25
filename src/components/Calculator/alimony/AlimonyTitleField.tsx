import React, { useId } from 'react';
import { styles } from '../styles';
import { hint } from './alimonyStyles';

interface Props {
    value?: boolean;
    /** No percentual, a resposta também vale para o IRRF do 13º e das férias. */
    percentage: boolean;
    onChange: (value: boolean | undefined) => void;
}

/** Dedução da pensão no IRRF da folha; o “Sim” depende de título (Lei nº 9.250/1995, art. 4º, II). */
export const AlimonyTitleField: React.FC<Props> = ({ value, percentage, onChange }) => {
    const fieldId = useId();
    return (
        <>
            <div>
                <label htmlFor={fieldId} className={styles.label}>Deduzir a pensão no Imposto de Renda mensal?</label>
                <select
                    id={fieldId}
                    className={styles.input}
                    value={value === undefined ? '' : value ? 'sim' : 'nao'}
                    onChange={event => onChange(event.target.value ? event.target.value === 'sim' : undefined)}
                >
                    <option value="">Selecione</option>
                    <option value="sim">Sim</option>
                    <option value="nao">Não</option>
                </select>
            </div>
            <p className={hint}>
                Responda “Sim” só se a pensão for por decisão judicial, acordo homologado ou escritura pública. Com “Não”, a pensão não reduz o IRRF.
                {percentage && ' A resposta vale também para o IRRF do 13º e das férias, quando houver.'}
            </p>
        </>
    );
};
