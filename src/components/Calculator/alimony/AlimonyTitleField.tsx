import React, { useId } from 'react';
import { styles } from '../styles';
import { hint } from './alimonyStyles';

interface Props {
    value?: boolean;
    onChange: (value: boolean | undefined) => void;
}

/** Título que permite deduzir a pensão alimentícia do IRRF (Lei nº 9.250/1995, art. 4º, II). */
export const AlimonyTitleField: React.FC<Props> = ({ value, onChange }) => {
    const fieldId = useId();
    return (
        <>
            <div>
                <label htmlFor={fieldId} className={styles.label}>Há decisão judicial, acordo homologado ou escritura pública?</label>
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
            <p className={hint}>Só com o “Sim” o valor entra nas deduções do IRRF.</p>
        </>
    );
};
