import React from 'react';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { DecimalField, HoursField, MoneyField } from './NumericTextField';
import { styles } from './styles';

export const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <label className="block">
        <span className={styles.label}>{label}</span>
        {children}
    </label>
);

export const TextField: React.FC<{
    label: string;
    value?: string;
    type?: 'text' | 'date' | 'month' | 'time';
    onChange: (value: string) => void;
}> = ({ label, value, type = 'text', onChange }) => (
    <Field label={label}>
        <input type={type} className={styles.input} value={value ?? ''} onChange={event => onChange(event.target.value)} />
    </Field>
);

const KIND_FIELDS = { money: MoneyField, hours: HoursField, decimal: DecimalField };

/** Sem `kind`, o campo é uma quantidade inteira. Reais, horas e casas decimais usam a leitura própria. */
export const NumberField: React.FC<{
    label: string;
    value?: number;
    kind?: keyof typeof KIND_FIELDS;
    max?: number;
    onChange: (value: number | undefined) => void;
}> = ({ label, value, kind, max, onChange }) => {
    const KindField = kind && KIND_FIELDS[kind];
    return (
        <Field label={label}>
            {KindField ? <KindField aria-label={label} className={styles.input} value={value} onValue={onChange} /> : <input
                type="number"
                min={0}
                max={max}
                step={1}
                className={styles.input}
                value={value ?? ''}
                onChange={event => onChange(event.target.value === '' ? undefined : toPositiveNumber(event.target.value))}
            />}
        </Field>
    );
};

export const CheckField: React.FC<{ label: string; checked?: boolean; onChange: (checked: boolean) => void }> = ({ label, checked, onChange }) => (
    <label className={styles.checkboxLabel}>
        <input type="checkbox" className={styles.checkbox} checked={Boolean(checked)} onChange={event => onChange(event.target.checked)} />
        <span>{label}</span>
    </label>
);

/** Pergunta de sim ou não que aceita ficar sem resposta. Rótulos na ordem: sem resposta, sim, não. */
export const ChoiceField: React.FC<{
    label: string;
    value?: boolean;
    options: [string, string, string];
    onChange: (value: boolean | undefined) => void;
}> = ({ label, value, options, onChange }) => (
    <Field label={label}>
        <select className={styles.input} value={value === undefined ? '' : value ? 'sim' : 'nao'}
            onChange={event => onChange(event.target.value === '' ? undefined : event.target.value === 'sim')}>
            {['', 'sim', 'nao'].map((option, index) => <option key={option} value={option}>{options[index]}</option>)}
        </select>
    </Field>
);
