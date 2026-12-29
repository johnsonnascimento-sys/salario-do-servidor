import React, { forwardRef, useId, useState } from 'react';
import { formatCurrency } from '../../utils/calculations';
import {
    HOURS_ALERT_THRESHOLD, formatHoursReading, formatNumericText, readNumericText, type NumericKind,
} from '../../utils/localizedNumber';

type NativeInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'type' | 'onChange' | 'min' | 'max' | 'step'>;

export interface NumericTextFieldProps extends NativeInputProps {
    /** Valor da simulação. `undefined` deixa o campo em branco. */
    value: number | undefined;
    /** Recebe `undefined` com o campo vazio ou enquanto o texto não for um número válido. */
    onValue: (value: number | undefined) => void;
    /** Horas a partir das quais o campo pede conferência. Use `Infinity` quando não fizer sentido. */
    alertFrom?: number;
}

interface Draft {
    text: string;
    /** Valor da simulação para este texto. Se mudar por fora do campo, o rascunho é descartado. */
    anchor: number | undefined;
    edited: boolean;
    left: boolean;
}

const same = (a: number | undefined, b: number | undefined) => (a ?? 0) === (b ?? 0);

const NumericTextField = forwardRef<HTMLInputElement, NumericTextFieldProps & { kind: NumericKind }>(({
    kind, value: savedValue, onValue, alertFrom = HOURS_ALERT_THRESHOLD, id, onFocus, onBlur, readOnly,
    'aria-describedby': describedBy, 'aria-invalid': ariaInvalid, ...input
}, ref) => {
    // Holerite antigo pode trazer nulo ou texto no lugar do número.
    const parsed = savedValue as unknown === '' || savedValue === null ? NaN : Number(savedValue);
    const value = Number.isFinite(parsed) ? parsed : undefined;
    const generatedId = useId();
    const noteId = `${id ?? generatedId}-leitura`;
    const [saved, setDraft] = useState<Draft | null>(null);
    const [focused, setFocused] = useState(false);
    // Com o foco no campo, o texto digitado nunca é trocado, mesmo que a simulação limite o valor.
    const draft = saved && (focused || same(saved.anchor, value)) ? saved : null;
    const text = draft?.text ?? (value === undefined ? '' : formatNumericText(kind, value));
    const reading = draft ? readNumericText(kind, draft.text) : null;

    const unread = reading?.status === 'invalid' || reading?.status === 'incomplete';
    const failed = reading?.status === 'invalid' || (reading?.status === 'incomplete' && draft?.left);
    const understood = draft?.edited && reading?.status === 'ok' && kind !== 'decimal'
        ? (kind === 'money' ? formatCurrency(reading.value) : formatHoursReading(reading.value)) : null;
    const suspicious = kind === 'hours' && (value ?? 0) >= alertFrom;

    const change = (next: string) => {
        const read = readNumericText(kind, next);
        const nextValue = read.status === 'ok' ? read.value : undefined;
        setDraft({ text: next, anchor: nextValue, edited: true, left: false });
        onValue(nextValue);
    };

    const leave = () => {
        setFocused(false);
        if (!draft) return;
        const settled = reading?.status === 'ok' && same(reading.value, value);
        if (!draft.edited || !(settled || unread)) return setDraft(null);
        // Reais voltam ao formato do holerite; horas e percentuais ficam como foram digitados.
        setDraft({ ...draft, anchor: value, left: true, text: settled && kind === 'money' ? formatNumericText(kind, value ?? 0) : draft.text });
    };

    const note = failed ? <span id={noteId} role="alert" className="mt-1 block text-body-xs font-medium normal-case tracking-normal text-error-700 dark:text-error-300">
        {(reading as { message: string }).message} Corrija para entrar no cálculo.
    </span> : suspicious ? <span id={noteId} role="status" className="mt-1 block text-body-xs font-medium normal-case tracking-normal text-warning-800 dark:text-warning-200">
        Entendido: {formatHoursReading(value ?? 0)}. Confira a quantidade. Para 1h30, digite 1:30.
    </span> : understood ? <span id={noteId} className="mt-1 block text-body-xs font-normal normal-case tracking-normal text-neutral-600 dark:text-neutral-400">
        Entendido: {understood}
    </span> : null;

    return <>
        <input
            autoComplete="off" {...input} ref={ref} id={id} type="text"
            // O bloqueio durante o recálculo não pode engolir as teclas de quem já está digitando.
            readOnly={readOnly && !(focused && draft)}
            // O teclado decimal do celular não tem dois-pontos.
            inputMode={kind === 'hours' ? 'text' : 'decimal'}
            value={text}
            data-calculator="true" data-numeric-value={value ?? ''} data-invalid-entry={unread ? 'true' : undefined}
            aria-invalid={failed ? true : ariaInvalid}
            aria-describedby={[describedBy, note && noteId].filter(Boolean).join(' ') || undefined}
            onChange={event => change(event.target.value)}
            onFocus={event => {
                setFocused(true);
                // Sem isto, digitar em um campo com "0,00" resultaria em "0,005".
                if (!draft && !value && !readOnly) setDraft({ text: '', anchor: value, edited: false, left: false });
                onFocus?.(event);
            }}
            onBlur={event => {
                leave();
                onBlur?.(event);
            }}
        />
        {note}
    </>;
});
NumericTextField.displayName = 'NumericTextField';

/** Valor em reais: aceita `1.234,56`, `1234,56`, `1234.56` e `1.234`. */
export const MoneyField = forwardRef<HTMLInputElement, NumericTextFieldProps>((props, ref) =>
    <NumericTextField placeholder="0,00" {...props} ref={ref} kind="money" />);
MoneyField.displayName = 'MoneyField';

/** Quantidade de horas: aceita `1:30`, `1h30`, `1,5` e `1.5`. Guarda horas decimais. */
export const HoursField = forwardRef<HTMLInputElement, NumericTextFieldProps>((props, ref) =>
    <NumericTextField placeholder="0:00" {...props} ref={ref} kind="hours" />);
HoursField.displayName = 'HoursField';

/** Percentuais e quantidades com casas decimais: aceita `12,5` e `12.5` em qualquer idioma do navegador. */
export const DecimalField = forwardRef<HTMLInputElement, NumericTextFieldProps>((props, ref) =>
    <NumericTextField {...props} ref={ref} kind="decimal" />);
DecimalField.displayName = 'DecimalField';
