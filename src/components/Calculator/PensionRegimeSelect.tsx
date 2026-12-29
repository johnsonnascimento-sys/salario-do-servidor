import React, { useId } from 'react';
import type { CalculatorState } from '../../types';
import { pensionRegimeGroup, type PensionRegimeAnswer } from '../../utils/pensionRegimeStatus';
import { PENSION_HELP_CLASS, PENSION_REGIME_HELP } from './pensionHelp';

type PensionRegime = CalculatorState['regimePrev'];

export { pensionRegimeGroup };

// Presentation aliases only. Persisted regime codes remain backwards compatible.
export const selectPensionRegime = (current: PensionRegime, group: string): PensionRegime => {
    if (group !== 'antigo' && group !== 'rpc') return current;
    return pensionRegimeGroup(current) === group ? current : group;
};

export const PensionRegimeSelect: React.FC<{
    value: PensionRegime;
    onChange: (value: PensionRegime) => void;
    className?: string;
    label?: string;
    labelClassName?: string;
    disabled?: boolean;
    compact?: boolean;
    /** Mostra também se o regime foi confirmado, com a opção "Não sei". Escolher um regime confirma. */
    answer?: { confirmation: CalculatorState['regimePrevConfirmacao']; onAnswer: (answer: PensionRegimeAnswer) => void };
}> = ({ value, onChange, className, label = 'Regime previdenciário', labelClassName, disabled = false, compact = false, answer }) => {
    const id = useId();
    const selected = !answer || answer.confirmation === 'confirmado' ? pensionRegimeGroup(value) : answer.confirmation ?? '';
    const helpId = `${id}-help`;
    return <div data-pension-selection-field tabIndex={-1} role="group" aria-labelledby={`${id}-label`}>
        <label id={`${id}-label`} htmlFor={id} className={labelClassName}>{label}</label>
        <select id={id} aria-describedby={compact ? undefined : helpId} className={className} value={selected} disabled={disabled}
            onChange={event => {
                if (disabled) return;
                event.currentTarget?.focus?.();
                if (answer) answer.onAnswer(event.target.value as PensionRegimeAnswer);
                else onChange(selectPensionRegime(value, event.target.value));
            }}>
            {answer && !answer.confirmation && <option value="" disabled>Escolha para confirmar</option>}
            <option value="antigo">{compact ? 'Sem limite do teto do INSS' : 'RPPS sem teto do RGPS'}</option>
            <option value="rpc">{compact ? 'Limitada ao teto do INSS' : 'RPPS limitado ao teto do RGPS'}</option>
            {answer && <option value="nao_sei">Não sei</option>}
        </select>
        {!compact && <p id={helpId} className={PENSION_HELP_CLASS}>{PENSION_REGIME_HELP[pensionRegimeGroup(value)]}</p>}
    </div>;
};
