import React from 'react';
import type { BaseIncomeTaxChoices } from '../../../utils/baseIncomeTax';
import { CreditCompositionRows } from './CreditCompositionRows';

interface BaseItem { key: string; label: string; valor: number; selecionado: boolean }

/** Verbas da base com o IR retirado, já com o rótulo da tela. */
const untaxedItems = (items: BaseItem[], choices?: BaseIncomeTaxChoices, alwaysTaxable: string[] = []) => items.filter(item =>
    item.selecionado && choices?.[item.key] === false && (item.valor > 0 || alwaysTaxable.includes(item.key)));

/** Aviso no card fechado quando há verba sem IR. */
export function BaseIncomeTaxNotice({ items, choices, alwaysTaxable }: {
    items: BaseItem[]; choices?: BaseIncomeTaxChoices; alwaysTaxable?: string[];
}) {
    const changed = untaxedItems(items, choices, alwaysTaxable);
    if (changed.length === 0) return null;
    return <p role="status" className="text-body-xs text-warning-700 dark:text-warning-300">
        IR retirado por você nesta parcela: {changed.map(item => item.label).join(', ')}.
    </p>;
}

/** Composição da base de um lançamento, com o IR de cada verba. */
export function BaseCompositionRows({ items, composition, choices, baseName, untaxedReason, alwaysTaxable = [], styles,
    onToggle, onChoicesChange }: {
    items: BaseItem[];
    composition?: Record<string, boolean>;
    choices?: BaseIncomeTaxChoices;
    /** Completa o nome acessível: "Incluir X na base ...". */
    baseName: string;
    /** Motivo para o ajuste por verba não se aplicar ao lançamento. */
    untaxedReason?: string;
    /** Verbas cujo valor depende de cada função do lançamento. */
    alwaysTaxable?: string[];
    styles: { checkboxLabel: string; checkbox?: string };
    onToggle: (key: string, checked: boolean) => void;
    onChoicesChange: (choices: BaseIncomeTaxChoices | undefined) => void;
}) {
    return <>
        <CreditCompositionRows<string>
            rows={items.map(item => ({
                key: item.key, label: item.label, amount: item.valor,
                ariaLabel: `Incluir ${item.label} na base ${baseName}`,
                checked: composition?.[item.key] ?? item.selecionado,
                alwaysTaxable: alwaysTaxable.includes(item.key),
                onChange: checked => onToggle(item.key, checked),
                credits: [{ id: item.key, label: item.label }],
            }))}
            styles={{ checkboxLabel: styles.checkboxLabel,
                checkbox: styles.checkbox ?? 'h-4 w-4 rounded border-neutral-300 text-secondary focus:ring-secondary' }}
            standards={untaxedReason ? undefined : Object.fromEntries(items.map(item => [item.key, { ir: true, pss: false }]))}
            choices={Object.fromEntries(Object.entries(choices ?? {}).map(([key, ir]) => [key, { ir }]))}
            helpText="O IR segue a escolha em Ajustar tributação. Desmarque o IR de uma verba só para simular ou reproduzir o contracheque: a parte dela no valor pago sai da base do imposto."
            restoreLabel="Restaurar IR padrão"
            onChoicesChange={next => {
                const entries = Object.entries(next).filter(([, choice]) => choice?.ir === false).map(([key]) => [key, false]);
                onChoicesChange(entries.length ? Object.fromEntries(entries) : undefined);
            }} />
        {untaxedReason && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">{untaxedReason}</p>}
    </>;
}

export const UNTAXED_ENTRY_REASON = 'Este lançamento está sem IR em Ajustar tributação. O IR por verba volta a valer em Mensal ou RRA.';
export const MANUAL_GROSS_REASON = 'Com valor bruto informado, o IR incide sobre o valor inteiro.';
