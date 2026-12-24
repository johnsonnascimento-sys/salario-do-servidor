import type { MilitaryPayrollMemory } from '../types/militaryPayroll';
import type { MilitaryCeiling, MilitaryCeilingKind } from '../types/militaryCeiling';
import { formatCurrency } from './calculations';

/** Grupos da composição do teto, na ordem de exibição. */
export const CEILING_GROUPS: { kind: MilitaryCeilingKind; label: string }[] = [
    { kind: 'monthly', label: 'Na soma' },
    { kind: 'pending', label: 'Sem enquadramento confirmado' },
    { kind: 'excluded', label: 'Fora da soma' },
    { kind: 'separate', label: 'Apurado à parte' },
];

export const militaryCeilingOf = (memory?: MilitaryPayrollMemory): MilitaryCeiling | undefined => memory?.ceiling ?? memory?.ceilingPreview;

/** Holerites anteriores à Entrega 5 só guardavam a apuração quando o abate era aplicado. */
export const isCeilingApplied = (ceiling: MilitaryCeiling) => ceiling.applied !== false;

/** Bases antes e depois do abate; vazio quando não há excesso. */
export function ceilingBaseRows(ceiling: MilitaryCeiling): { label: string; before: number; after: number }[] {
    const { bases } = ceiling;
    if (!bases || ceiling.amount <= 0) return [];
    return [
        { label: 'Previdência', before: bases.before.spprev, after: bases.after.spprev },
        { label: 'CBPM', before: bases.before.cbpm, after: bases.after.cbpm },
        { label: 'IRRF', before: bases.before.irrf, after: bases.after.irrf },
    ].filter(row => row.before > 0);
}

/** Texto único da memória, usado na tela, no PDF e no Excel. */
export function ceilingMemoryText(ceiling: MilitaryCeiling): string {
    const applied = isCeilingApplied(ceiling);
    const limit = `${formatCurrency(ceiling.limit)}${ceiling.limitLabel ? `, ${ceiling.limitLabel}` : ''}`;
    const outcome = ceiling.amount <= 0 ? 'Sem excesso'
        : applied ? `Abate de ${formatCurrency(ceiling.amount)}` : `Excesso estimado de ${formatCurrency(ceiling.amount)}, não descontado`;
    const bases = ceilingBaseRows(ceiling);
    return [
        `Parcelas mensais de ${formatCurrency(ceiling.base)}, teto de ${limit}. ${outcome}.`,
        ceiling.amountWithPending ? `Com as parcelas não confirmadas, o excesso seria de ${formatCurrency(ceiling.amountWithPending)}.` : '',
        ...CEILING_GROUPS.map(({ kind, label }) => {
            const items = (ceiling.components ?? []).filter(item => item.kind === kind);
            return items.length ? `${label}: ${items.map(item =>
                `${item.label} ${formatCurrency(item.amount)}${kind === 'monthly' ? '' : ` (${item.provision})`}`).join('; ')}.` : '';
        }),
        !ceiling.components && ceiling.excluded.length ? `Ficaram fora da soma: ${ceiling.excluded.join('; ')}.` : '',
        bases.length ? `${applied ? 'Bases antes e depois do abate' : 'Bases, se o abate fosse aplicado'}: ${bases
            .map(row => `${row.label} ${formatCurrency(row.before)} → ${formatCurrency(row.after)}`).join('; ')}.` : '',
    ].filter(Boolean).join(' ');
}
