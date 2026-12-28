import React from 'react';
import type { CalculatorState, DailiesAbroadConfig, DailiesAbroadInput, DailiesAbroadMemory } from '../../../types';
import { formatCurrency } from '../../../utils/calculations';
import { formatUsd } from '../../../utils/dailiesAbroad';

const hintClass = 'text-body-xs text-neutral-500 dark:text-neutral-400';
const positive = (value: string) => { const number = Number(value); return Number.isFinite(number) && number > 0 ? number : undefined; };

export const DailiesDestination: React.FC<{ international: boolean; onChange: (international: boolean) => void; styles: any }> = ({ international, onChange, styles }) => {
    const id = React.useId();
    return <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className={styles.label}>Tipo de viagem</legend>
        {[{ value: false, label: 'Nacional' }, { value: true, label: 'Internacional' }].map(option => <label key={option.label} className={styles.checkboxLabel}>
            <input type="radio" name={`${id}-destination`} checked={international === option.value} onChange={() => { if (international !== option.value) onChange(option.value); }} />
            {option.label}
        </label>)}
    </fieldset>;
};

interface FieldsProps {
    state: CalculatorState;
    config: DailiesAbroadConfig;
    styles: any;
    onChange: (value: DailiesAbroadInput) => void;
    foodDiscount: boolean;
    transportDiscount: boolean;
    nationalFields: React.ReactNode;
}

export const DailiesAbroadFields: React.FC<FieldsProps> = ({ state, config, styles, onChange, foodDiscount, transportDiscount, nationalFields }) => {
    const id = React.useId();
    const input = state.diariasExterior ?? { ativo: true };
    const dias = input.dias ?? 0;
    const field = (name: 'dias' | 'cotacao' | 'diasDescAlimentacao' | 'diasDescTransporte', label: string, step: string, max?: number) => <div>
        <label htmlFor={`${id}-${name}`} className={styles.label}>{label}</label>
        <input id={`${id}-${name}`} type="number" min="0" max={max} step={step} inputMode="decimal" className={styles.input} value={input[name] ?? ''} placeholder="0"
            onChange={event => onChange({ ...input, ativo: true, [name]: positive(event.target.value) })} data-calculator="true" />
    </div>;
    return <div className="space-y-3">
        <div className="grid gap-4 sm:grid-cols-2">
            {field('dias', 'Dias no exterior', '1')}
            {field('cotacao', 'Cotação do dólar (R$)', '0.0001')}
        </div>
        <p className={hintClass}>Conte todos os dias, sem meia diária na volta. A norma usa o câmbio do dia da ordem bancária.</p>
        {dias > 0 && !input.cotacao && <p role="status" className="text-body-xs font-semibold text-warning-700 dark:text-warning-300">Informe a cotação para somar esta viagem em reais.</p>}
        {dias > 0 && (foodDiscount || transportDiscount) && <>
            <p className={hintClass}>Dias úteis no exterior em que os auxílios são descontados.</p>
            <div className="grid gap-4 sm:grid-cols-2">
                {foodDiscount && field('diasDescAlimentacao', 'Exterior: dias de desconto do auxílio-alimentação', '1', dias)}
                {transportDiscount && field('diasDescTransporte', 'Exterior: dias de desconto do auxílio-transporte', '1', dias)}
            </div>
        </>}
        {nationalFields}
        {config.notices?.map(notice => <p key={notice} className={hintClass}>{notice}</p>)}
    </div>;
};

export const DailiesAbroadSummary: React.FC<{ memory?: DailiesAbroadMemory; additionalLabel: string }> = ({ memory, additionalLabel }) => {
    if (!memory || memory.dias <= 0) return null;
    const rows = [
        { label: 'Diária no exterior', value: formatUsd(memory.valorUnitarioUsd) },
        { label: `Diárias no exterior (${memory.dias.toLocaleString('pt-BR')} ${memory.dias === 1 ? 'dia' : 'dias'})`, value: formatUsd(memory.diariasUsd) },
        memory.embarqueUsd > 0 && { label: additionalLabel, value: formatUsd(memory.embarqueUsd) },
        memory.glosaUsd > 0 && { label: 'Abatimento por benefício fornecido', value: `- ${formatUsd(memory.glosaUsd)}` },
        { label: 'Total em dólar', value: formatUsd(memory.totalUsd) },
        memory.embarqueUsd <= 0 && memory.embarqueBrl > 0 && { label: `${additionalLabel}, em reais`, value: formatCurrency(memory.embarqueBrl) },
        memory.cotacao && { label: 'Exterior em reais, já com descontos', value: formatCurrency(memory.totalBrl) },
    ].filter((row): row is { label: string; value: string } => Boolean(row));
    return <dl aria-label="Diárias no exterior" className="divide-y divide-neutral-200 dark:divide-neutral-700">
        {rows.map(row => <div key={row.label} className="flex flex-wrap justify-between gap-2 py-3 text-body-xs">
            <dt>{row.label}</dt><dd className="font-mono font-semibold">{row.value}</dd>
        </div>)}
    </dl>;
};
