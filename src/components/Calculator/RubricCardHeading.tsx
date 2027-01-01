import React from 'react';
import { ArrowLeftRight, Baby, Car, Clock, FileSpreadsheet, Gift, HeartPulse, Home, Landmark, Moon, Pencil, Plane, Scale, Sun } from 'lucide-react';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { formatCurrency } from '../../utils/calculations';
import type { PredefinedRubricId, PresetGrossLine } from './dynamicPayrollForm.helpers';

const icons: Partial<Record<PredefinedRubricId, typeof Clock>> = {
    hora_extra: Clock,
    adicional_noturno: Moon,
    substituicao: ArrowLeftRight,
    ferias: Sun,
    decimo: Gift,
    diarias: Plane,
    indenizacao_transporte: Car,
    auxilio_natalidade: Baby,
    auxilio_moradia: Home,
    plano_saude: HeartPulse,
    emprestimos: Landmark,
    pensao: Scale
};

export const rubricIcon = (id?: PredefinedRubricId) => (id && icons[id]) || FileSpreadsheet;

const amountLabels = {
    gross: 'Bruto',
    net: 'Líquido',
    discount: 'Desconto'
};

interface RubricCardHeadingProps {
    title: string;
    presetId?: PredefinedRubricId;
    icon?: typeof Clock;
    discount?: boolean;
    amount?: { value: number; kind: NonNullable<PresetGrossLine['cardAmount']> };
    net?: number;
    notice?: string;
    help?: React.ComponentProps<typeof CalculatorCardHeading>['help'];
    remove?: React.ComponentProps<typeof CalculatorCardHeading>['remove'];
    panelId: string;
    onEdit: () => void;
}

export function RubricCardHeading({
    title, presetId, icon, discount, amount, net, notice, help, remove, panelId, onEdit
}: RubricCardHeadingProps) {
    const Icon = icon ?? rubricIcon(presetId);
    const label = (
        <div className="flex min-w-0 items-center gap-3">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${discount
                ? 'bg-error-50 text-error-700 ring-error-200/80 dark:bg-error-900/30 dark:text-error-300 dark:ring-error-800/60'
                : 'bg-brand-blue/10 text-brand-blue ring-brand-blue/20 dark:bg-brand-sky/15 dark:text-brand-sky dark:ring-brand-sky/25'}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
                <h4 className="[overflow-wrap:anywhere] text-body font-bold text-brand-ink dark:text-white">{title}</h4>
                {notice && <p className="text-body-xs font-medium text-warning-700 dark:text-warning-300">{notice}</p>}
            </div>
        </div>
    );
    const amounts = amount && (
        <dl className={`grid gap-1 tabular-nums ${discount ? 'text-error-700 dark:text-error-400' : 'text-brand-ink dark:text-neutral-100'}`}>
            <div>
                <dt className={`text-body-xs ${discount ? 'text-error-600/90 dark:text-error-300/90' : 'text-neutral-500 dark:text-neutral-400'}`}>{amountLabels[amount.kind]}</dt>
                <dd className="break-words font-mono font-bold">{formatCurrency(amount.value)}</dd>
            </div>
            {amount.kind !== 'net' && net !== undefined && <div className="text-body-xs">
                <dt className="text-body-xs text-neutral-500 dark:text-neutral-400">{amountLabels.net}</dt>
                <dd className="font-mono font-bold text-success-700 dark:text-success-400">{formatCurrency(net)}</dd>
            </div>}
        </dl>
    );
    const edit = (
        <button type="button" data-rubric-edit aria-haspopup="dialog" aria-controls={panelId}
            aria-label={`Editar ${title}`} onClick={onEdit}
            className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-brand-blue/25 bg-brand-blue/5 px-3 text-body-xs font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink">
            <Pencil className="hidden h-4 w-4 sm:block" aria-hidden="true" />
            Editar
        </button>
    );
    return (
        <CalculatorCardHeading help={help} remove={remove} statement={{ amount: amounts, edit }}>
            {label}
        </CalculatorCardHeading>
    );
}
