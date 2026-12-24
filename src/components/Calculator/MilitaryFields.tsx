import React from 'react';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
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

export const NumberField: React.FC<{
    label: string;
    value?: number;
    step?: string;
    max?: number;
    onChange: (value: number | undefined) => void;
}> = ({ label, value, step = '1', max, onChange }) => (
    <Field label={label}>
        <input
            type="number"
            min={0}
            max={max}
            step={step}
            className={styles.input}
            value={value ?? ''}
            onChange={event => onChange(event.target.value === '' ? undefined : toPositiveNumber(event.target.value))}
        />
    </Field>
);

export const CheckField: React.FC<{ label: string; checked?: boolean; onChange: (checked: boolean) => void }> = ({ label, checked, onChange }) => (
    <label className={styles.checkboxLabel}>
        <input type="checkbox" className={styles.checkbox} checked={Boolean(checked)} onChange={event => onChange(event.target.checked)} />
        <span>{label}</span>
    </label>
);
