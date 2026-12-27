import type { StateCivilDiscount, StateCivilParcel, StateCivilPayrollMemory, StateCivilPendency } from '../types/stateCivilPayroll';
import type { PayslipResultRow } from '../types/user';
import { formatCurrency } from './calculations';

export const STATE_CIVIL_WORKPLACE_LABELS = { geral: 'Lotação geral', gabinete: 'Gabinete' } as const;
export const STATE_CIVIL_SITUATION_LABELS = {
    efetivo: 'Servidor efetivo',
    efetivo_em_comissao: 'Efetivo em cargo em comissão',
    so_comissao: 'Só cargo em comissão',
} as const;
const NATURE_LABELS: Record<StateCivilParcel['nature'], string> = {
    permanente: 'permanente', incorporada: 'incorporada', nao_incorporada: 'não incorporada', indenizatoria: 'indenizatória',
};

/** Percentual como a configuração o guarda (7,5 = 7,5%). */
export const formatPercentValue = (percent: number) => `${percent.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}%`;

/** Cargo efetivo tem grau (A a R); cargo em comissão tem nível (1 ou 2). */
export const stateCivilStepName = (situation: StateCivilPayrollMemory['situation']) => situation === 'so_comissao' ? 'nível' : 'grau';

/** Cargo, referência, grau ou nível e lotação em uma linha. */
export function stateCivilRoleText({ position, situation }: Pick<StateCivilPayrollMemory, 'position' | 'situation'>): string {
    return [
        position.label,
        `Ref. ${position.reference}, ${stateCivilStepName(situation)} ${position.step}`,
        STATE_CIVIL_WORKPLACE_LABELS[position.workplace],
    ].join(' · ');
}

/** Linhas do holerite: parcelas e depois descontos, com os nomes da configuração; as zeradas ficam de fora. */
export function buildStateCivilPayslipRows(memory: StateCivilPayrollMemory): PayslipResultRow[] {
    const rows = (items: { label: string; amount: number }[], type: 'C' | 'D') => items
        .filter(item => item.amount > 0)
        .map(({ label, amount }): PayslipResultRow => ({ label, value: amount, type }));
    return [...rows(memory.parcels, 'C'), ...rows(memory.discounts, 'D')];
}

export interface StateCivilMemoryItem {
    label: string;
    text: string;
    source?: string;
}

function parcelText({ code, nature, percent, percentBase, amount }: StateCivilParcel): string {
    return [
        percent !== undefined && percentBase !== undefined
            ? `${formatPercentValue(percent)} de ${formatCurrency(percentBase)} = ${formatCurrency(amount)}.` : `${formatCurrency(amount)}.`,
        code.length > 0 ? `Código de folha ${code.join(', ')}.` : 'Código de folha a conferir.',
        `Parcela ${NATURE_LABELS[nature]}.`,
    ].join(' ');
}

/** Conta do desconto: por faixa, por percentual único ou só a base, quando a memória do IRRF traz o resto. */
export function stateCivilDiscountText({ base, percent, brackets, amount }: StateCivilDiscount): string {
    const steps = brackets?.map(item => `${formatCurrency(item.base)} × ${formatPercentValue(item.percent)}`).join(' + ');
    if (steps) return `Base ${formatCurrency(base)}: ${steps} = ${formatCurrency(amount)}.`;
    if (percent !== undefined) return `${formatCurrency(base)} × ${formatPercentValue(percent)} = ${formatCurrency(amount)}.`;
    return `Base ${formatCurrency(base)}. Valor ${formatCurrency(amount)}.`;
}

/** Memória em texto, na ordem da conta: parcelas, bases, descontos e deduções do IRRF. */
export function buildStateCivilMemoryItems(memory: StateCivilPayrollMemory): StateCivilMemoryItem[] {
    const { parcels, bases, discounts, incomeTaxDeductions: deductions, situation } = memory;
    const legal = [
        [situation === 'so_comissao' ? 'INSS' : 'SPPREV', deductions.previdencia],
        ['SP-PREVCOM', deductions.previdenciaComplementar],
        ['dependentes', deductions.dependentes],
    ] as const;
    return [
        ...parcels.map(parcel => ({ label: parcel.label, text: parcelText(parcel), source: parcel.source })),
        {
            label: 'Bases do mês',
            text: [
                ...(situation === 'so_comissao' ? [] : [`SPPREV ${formatCurrency(bases.spprev)}`]),
                `IAMSPE ${formatCurrency(bases.iamspe)}`, `rendimentos tributáveis ${formatCurrency(bases.irrf)}`,
            ].join('; ') + '. Valores antes do teto do INSS e das deduções.',
        },
        ...discounts.map(item => ({ label: item.label, text: stateCivilDiscountText(item), source: item.source })),
        {
            label: 'Dedução do Imposto de Renda',
            text: deductions.metodo === 'simplificado'
                ? 'Desconto simplificado, por ser maior que as deduções legais.'
                : `Deduções legais: ${legal.filter(([, value]) => value > 0).map(([label, value]) => `${label} ${formatCurrency(value)}`).join(' + ') || 'nenhuma'}.`,
        },
    ];
}

/** Aviso da configuração com as parcelas ou os descontos a que se refere. */
export const stateCivilPendencyText = ({ message, subjects }: StateCivilPendency) =>
    `${message}${subjects.length > 0 ? ` (${subjects.join(', ')})` : ''}`;

/** Memória com avisos e normas para os arquivos exportados. */
export function stateCivilAuditRows(memory: StateCivilPayrollMemory | undefined): string[][] {
    if (!memory) return [];
    const items = buildStateCivilMemoryItems(memory);
    return [
        ['Competência', memory.competence.split('-').reverse().join('/')],
        ['Líquido', memory.definitive ? 'Sem regra pendente que mude o valor.' : 'Não definitivo: há regra pendente que pode mudar o valor.'],
        ...memory.pendencies.map(item => ['Aviso', stateCivilPendencyText(item)]),
        ...items.map(({ label, text }) => [label, text]),
        ...items.flatMap(({ label, source }) => source ? [[`Fonte: ${label}`, source]] : []),
    ];
}

/** Cargo, lotação, previdência e situação do líquido para o cabeçalho do holerite exportado. */
export function stateCivilHeaderFields(memory: StateCivilPayrollMemory, limitedToRgpsCeiling: boolean | undefined): [string, string][] {
    const { position, situation, definitive } = memory;
    const stepName = stateCivilStepName(situation);
    return [
        ['Situação', STATE_CIVIL_SITUATION_LABELS[situation]],
        ['Cargo', position.label],
        [`Referência e ${stepName}`, `${position.reference}, ${stepName} ${position.step}`],
        ['Lotação', STATE_CIVIL_WORKPLACE_LABELS[position.workplace]],
        ['Previdência', situation === 'so_comissao' ? 'INSS' : `SPPREV ${limitedToRgpsCeiling ? 'limitada ao teto do INSS' : 'sem limite no teto do INSS'}`],
        ...(definitive ? [] : [['Líquido', 'Não definitivo (ver avisos na memória)'] as [string, string]]),
    ];
}
