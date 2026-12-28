import type { StateCivilCeilingMemory } from '../types/stateCivilCeiling';
import type { StateCivilDifferenceTotals, StateCivilDiscount, StateCivilParcel, StateCivilPayrollMemory, StateCivilPendency, StateCivilSubstitutionSegment, StateCivilTableUse, StateCivilTitle } from '../types/stateCivilPayroll';
import type { PayslipResultRow } from '../types/user';
import { formatCurrency } from './calculations';
import { ceilingMemoryText } from './militaryCeilingMemory';
import { stateCivilEventItems } from './stateCivilEventText';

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
export function stateCivilRoleText({ position, situation, commission }: Pick<StateCivilPayrollMemory, 'position' | 'situation' | 'commission'>): string {
    if (commission) {
        return [
            commission.label, `Ref. ${commission.reference}, nível ${commission.step}`, STATE_CIVIL_WORKPLACE_LABELS[commission.workplace],
            `Cargo efetivo: ${position.label}, Ref. ${position.reference}, grau ${position.step}`,
        ].join(' · ');
    }
    return [
        position.label,
        `Ref. ${position.reference}, ${stateCivilStepName(situation)} ${position.step}`,
        STATE_CIVIL_WORKPLACE_LABELS[position.workplace],
    ].join(' · ');
}

/** Linhas do holerite: parcelas, eventos e depois descontos, com os nomes da configuração; as zeradas ficam de fora. */
export function buildStateCivilPayslipRows(memory: StateCivilPayrollMemory): PayslipResultRow[] {
    const rows = (items: { label: string; amount: number }[], type: 'C' | 'D') => items
        .filter(item => item.amount > 0)
        .map(({ label, amount }): PayslipResultRow => ({ label, value: amount, type }));
    const events = memory.events ?? [];
    return [
        ...rows(memory.parcels, 'C'),
        ...rows(events.map(({ creditLabel, gross }) => ({ label: creditLabel, amount: gross })), 'C'),
        ...rows(memory.discounts, 'D'),
        ...rows(events.flatMap(event => event.discounts), 'D'),
    ];
}

export interface StateCivilMemoryItem {
    label: string;
    text: string;
    source?: string;
}

const monthLabel = (competence: string) => competence.split('-').reverse().join('/');

/** O que sai da tabela do cargo exercido: a própria, os décimos e o excesso do salário base, que não é descontado. */
const differenceRest = ({ own, incorporated, salaryExcess }: StateCivilDifferenceTotals) => [
    formatCurrency(own),
    incorporated ? `, menos décimos do salário base ${formatCurrency(incorporated)}` : '',
    salaryExcess ? `, mais ${formatCurrency(salaryExcess)} que o seu salário base${incorporated ? ', com os décimos,' : ''} passa do salário base do cargo` : '',
].join('');

/** Cargo, dias e totais de cada mês da substituição. */
export function stateCivilSubstitutionText(item: StateCivilSubstitutionSegment): string {
    const day = (date: string) => date.split('-').reverse().join('/');
    const ranges = item.ranges.map(({ start, end }) => start === end ? day(start) : `${day(start)} a ${day(end)}`).join(', ');
    return [
        `${item.position}, nível ${item.step}, ${STATE_CIVIL_WORKPLACE_LABELS[item.workplace].toLowerCase()}, em ${monthLabel(item.competence)}: ${item.days} ${item.days === 1 ? 'dia' : 'dias'}`,
        ranges ? ` (${ranges})` : '', item.paidDays === item.days ? '' : `, pagos como ${item.paidDays}`,
        `. Tabela do cargo ${formatCurrency(item.total)} menos a sua ${differenceRest(item)}.`,
    ].join('');
}

/** Conta da parcela, como "7,5% de R$ 6.782,54"; ausente quando ela é um valor da tabela. */
export function stateCivilParcelCalculation({ percent, percentBase, divisor, difference, segments, units, ageBand, source }: StateCivilParcel): string | undefined {
    if (units) return `${units.count} ${units.unit}${units.count === 1 ? '' : 's'} × ${formatCurrency(units.value)}`;
    if (ageBand) {
        if (ageBand.from === null) return `Faixa até ${ageBand.to} anos`;
        return ageBand.to === null ? `Faixa a partir de ${ageBand.from} anos` : `Faixa de ${ageBand.from} a ${ageBand.to} anos`;
    }
    if (segments) {
        return segments.map(item => `${formatCurrency(item.difference)} ÷ ${item.divisor} × ${item.paidDays} ${item.paidDays === 1 ? 'dia' : 'dias'} (${monthLabel(item.competence)})`).join(' + ');
    }
    if (difference) return `Total da classe ${formatCurrency(difference.total)} menos cargo efetivo ${differenceRest(difference)}`;
    if (percentBase !== undefined && divisor !== undefined) return `1/${divisor} de ${formatCurrency(percentBase)}`;
    if (percentBase !== undefined && percent !== undefined) return `${formatPercentValue(percent)} de ${formatCurrency(percentBase)}`;
    return source ? undefined : 'Valor informado por você';
}

function parcelText(parcel: StateCivilParcel): string {
    const { code, nature, amount } = parcel;
    const calculation = stateCivilParcelCalculation(parcel);
    return [
        calculation ? `${calculation} = ${formatCurrency(amount)}.` : `${formatCurrency(amount)}.`,
        code.length > 0 ? `Código de folha ${code.join(', ')}.` : 'Código de folha a conferir.',
        `Parcela ${NATURE_LABELS[nature]}.`,
    ].join(' ');
}

export const STATE_CIVIL_TITLE_LABELS: Record<StateCivilTitle, string> = {
    graduacao: 'Graduação', especializacao: 'Especialização', mestrado: 'Mestrado', doutorado: 'Doutorado',
};

const qualificationText = ({ qualification, situation }: StateCivilPayrollMemory) => qualification
    ? `${STATE_CIVIL_TITLE_LABELS[qualification.title]}, ${formatPercentValue(qualification.percent)}. Parcelas da tabela no ${stateCivilStepName(situation)} ${qualification.step}${qualification.commissionStep ? ` e no nível ${qualification.commissionStep} da comissão` : ''}${qualification.substitutionAtInitialStep ? ', com a substituição no nível inicial' : ''}.` : '';

/** Quinquênios e sexta-parte em uma linha. */
export const stateCivilServiceTimeText = ({ periods, sixthPart, admissionDate }: NonNullable<StateCivilPayrollMemory['serviceTime']>) => [
    periods === 0 ? 'Nenhum quinquênio completo' : `${periods} ${periods === 1 ? 'quinquênio completo' : 'quinquênios completos'}`,
    sixthPart ? ', com sexta-parte' : ', sem sexta-parte',
    admissionDate ? `. Ingresso em ${admissionDate.split('-').reverse().join('/')}.` : '.',
].join('');

/** Conta do desconto: por faixa, por percentual único ou só a base, quando a memória do IRRF traz o resto. */
export function stateCivilDiscountText({ id, base, percent, brackets, monthAmount, amount }: StateCivilDiscount): string {
    const steps = brackets?.map(item => `${formatCurrency(item.base)} × ${formatPercentValue(item.percent)}`).join(' + ');
    if (steps && monthAmount !== undefined) {
        return `Base do mês com o evento ${formatCurrency(base)}: ${steps}, menos ${formatCurrency(monthAmount)} já descontados no mês = ${formatCurrency(amount)}.`;
    }
    if (steps) return `Base ${formatCurrency(base)}: ${steps} = ${formatCurrency(amount)}.`;
    if (id === 'abate_teto') return `Remuneração sujeita ao teto ${formatCurrency(base)}, menos o limite de ${formatCurrency(Math.round((base - amount) * 100) / 100)} = ${formatCurrency(amount)}.`;
    if (id === 'antecipacao_13') return `Recebida ${formatCurrency(base)}. Abatida uma vez: ${formatCurrency(amount)}.`;
    if (id === 'pensao_alimenticia' && percent === undefined) return `Valor fixo mensal: ${formatCurrency(amount)}.`;
    if (id === 'pensao_alimenticia' && monthAmount !== undefined) {
        return `${formatCurrency(base)} × ${formatPercentValue(percent!)}, menos ${formatCurrency(monthAmount)} já descontados na antecipação = ${formatCurrency(amount)}.`;
    }
    if (id === 'irrf' && monthAmount !== undefined) {
        return `Base do mês com esta verba ${formatCurrency(base)}: imposto ${formatCurrency(Math.round((amount + monthAmount) * 100) / 100)}, menos ${formatCurrency(monthAmount)} já descontados no mês = ${formatCurrency(amount)}.`;
    }
    if (percent !== undefined) return `${formatCurrency(base)} × ${formatPercentValue(percent)} = ${formatCurrency(amount)}.`;
    return `Base ${formatCurrency(base)}. Valor ${formatCurrency(amount)}.`;
}

/** Base da pensão e efeito no imposto. */
function alimonyItems({ alimony }: StateCivilPayrollMemory): StateCivilMemoryItem[] {
    if (!alimony) return [];
    const { composition, deductible } = alimony;
    const list = (rows: { label: string; amount: number; included: boolean }[], other: number) =>
        [...rows.filter(row => row.included).map(row => `${row.label} ${formatCurrency(row.amount)}`), ...(other > 0 ? [`outros ${formatCurrency(other)}`] : [])].join('; ') || 'nada';
    return [
        ...(composition ? [{
            label: 'Pensão alimentícia: base do mês',
            text: `Créditos: ${list(composition.credits, composition.otherBase)}. Abatimentos: ${list(composition.deductions, composition.otherDeductions)}. Base ${formatCurrency(composition.base)}.`,
        }] : []),
        { label: 'Pensão alimentícia: Imposto de Renda', text: deductible ? 'Entra nas deduções legais, por haver decisão, acordo homologado ou escritura.' : 'Não reduz o imposto.' },
    ];
}

/** Quadro das diligências, marcado como fora do líquido. */
function warrantItems({ warrants }: StateCivilPayrollMemory): StateCivilMemoryItem[] {
    if (!warrants) return [];
    return [
        ...warrants.lines.map(line => ({ label: `${warrants.label}: ${line.label}`, text: `${line.detail} = ${formatCurrency(line.amount)}.`, source: line.source || undefined })),
        { label: warrants.label, text: `Total ${formatCurrency(warrants.total)}. Fora do líquido da folha.` },
    ];
}

export const STATE_CIVIL_CEILING_NOTICE = 'É uma estimativa. Nada é descontado do líquido.';

/** Bases do mês com e sem o abate; vazio sem excesso. */
export function stateCivilCeilingBaseRows({ bases }: StateCivilCeilingMemory): { label: string; before: number; after: number }[] {
    if (!bases) return [];
    return ([['Previdência', 'spprev'], ['IAMSPE', 'iamspe'], ['IRRF', 'irrf']] as const)
        .map(([label, id]) => ({ label, before: bases.before[id], after: bases.after[id] })).filter(row => row.before > 0);
}

/** Resultado do 13º ou do terço comparado sozinho com o limite. */
export const stateCivilCeilingSeparateText = ({ base, amount }: StateCivilCeilingMemory['separate'][number], limit: number) =>
    `${formatCurrency(base)} contra o limite de ${formatCurrency(limit)}: ${amount > 0 ? `excesso de ${formatCurrency(amount)}` : 'sem excesso'}`;

/** Teto do mês: composição, excesso, pagamentos à parte e bases. */
function ceilingItems({ ceiling }: StateCivilPayrollMemory): StateCivilMemoryItem[] {
    if (!ceiling) return [];
    const { bases: _bases, separate, applied, label, limit, limitSource, source, ...detail } = ceiling;
    const name = applied ? label : `${label} (estimativa)`;
    const bases = stateCivilCeilingBaseRows(ceiling);
    return [
        { label: name, text: `${applied ? '' : `${STATE_CIVIL_CEILING_NOTICE} `}${ceilingMemoryText({ ...detail, label, limit, source, applied, excluded: [] })}`, source },
        ...separate.map(item => ({ label: `${name}: ${item.label}`, text: `Conferido à parte. ${stateCivilCeilingSeparateText(item, limit)}.` })),
        ...(bases.length ? [{
            label: `${name}: bases`,
            text: `${applied ? 'Antes e depois do abate' : 'Se o abate fosse aplicado'}: ${bases.map(row => `${row.label} ${formatCurrency(row.before)} → ${formatCurrency(row.after)}`).join('; ')}.`,
        }] : []),
        ...(limitSource ? [{ label: `${name}: limite`, text: `${formatCurrency(limit)}${detail.limitLabel ? `, ${detail.limitLabel}` : ''}.`, source: limitSource }] : []),
    ];
}

/** Memória em texto, na ordem da conta: parcelas, bases, descontos e deduções do IRRF. */
export function buildStateCivilMemoryItems(memory: StateCivilPayrollMemory): StateCivilMemoryItem[] {
    const { parcels, bases, discounts, incomeTaxDeductions: deductions, situation } = memory;
    const legal = [
        [situation === 'so_comissao' ? 'INSS' : 'SPPREV', deductions.previdencia],
        ['SP-PREVCOM', deductions.previdenciaComplementar],
        ['dependentes', deductions.dependentes],
        ['pensão alimentícia', deductions.pensaoAlimenticia ?? 0],
    ] as const;
    return [
        ...parcels.map(parcel => ({ label: parcel.label, text: parcelText(parcel), source: parcel.source || undefined })),
        ...parcels.flatMap(parcel => parcel.segments ?? []).map(item => ({ label: 'Dias de substituição', text: stateCivilSubstitutionText(item) })),
        ...(memory.qualification ? [{ label: 'Título do AQ', text: qualificationText(memory) }] : []),
        ...(memory.serviceTime ? [{ label: 'Tempo de serviço', text: stateCivilServiceTimeText(memory.serviceTime) }] : []),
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
        ...alimonyItems(memory),
        ...warrantItems(memory),
        ...(memory.events ?? []).flatMap(event => [
            ...stateCivilEventItems(event, situation === 'so_comissao'),
            ...event.discounts.map(item => ({ label: item.label, text: stateCivilDiscountText(item), source: item.source || undefined })),
        ]),
        ...ceilingItems(memory),
    ];
}

/** Aviso da configuração com as parcelas ou os descontos a que se refere. */
export const stateCivilPendencyText = ({ message, subjects }: StateCivilPendency) =>
    `${message}${subjects.length > 0 ? ` (${subjects.join(', ')})` : ''}`;

const tableMonth = (date: string) => `${date.slice(5, 7)}/${date.slice(0, 4)}`;

/** Vigência de uma tabela, como em "de 01/2026 a 12/2026". */
export const stateCivilTableValidity = ({ validFrom, validTo }: StateCivilTableUse) =>
    validTo ? `vigência de ${tableMonth(validFrom)} a ${tableMonth(validTo)}` : `vigência desde ${tableMonth(validFrom)}`;

/** Frase do mês futuro, quando a previdência usa a tabela anterior. */
export const stateCivilEstimateText = ({ tables, competence }: StateCivilPayrollMemory) => tables?.some(item => item.estimated)
    ? `Ainda não há tabela de previdência para ${tableMonth(`${competence}-01`)}: a conta usa a última publicada.` : undefined;

/** Aviso do beta sem holerite real conferido: tela, PDF, Excel e comparador. Sai quando houver conferência em centavos. */
export const STATE_CIVIL_BETA_NOTICE = {
    title: 'Versão beta: cálculo ainda não conferido com holerite real',
    text: 'A conta segue as normas e as tabelas oficiais, mas nunca foi comparada com um holerite. O líquido pode sair diferente do seu, principalmente se você recebe Adicional de Qualificação ou auxílio-saúde. Use só como estimativa e confira com o seu holerite.',
    short: 'Ainda não conferida com holerite real',
} as const;

/** Memória com avisos e normas para os arquivos exportados. */
export function stateCivilAuditRows(memory: StateCivilPayrollMemory | undefined): string[][] {
    if (!memory) return [];
    const items = buildStateCivilMemoryItems(memory);
    return [
        ['Versão beta', `${STATE_CIVIL_BETA_NOTICE.short}. ${STATE_CIVIL_BETA_NOTICE.text}`],
        ['Competência', memory.competence.split('-').reverse().join('/')],
        ...(memory.tables ?? []).map(item => [`Tabela: ${item.label}`, stateCivilTableValidity(item)]),
        ...(stateCivilEstimateText(memory) ? [['Tabelas', stateCivilEstimateText(memory)!]] : []),
        ...memory.pendencies.map(item => ['Aviso', stateCivilPendencyText(item)]),
        ...items.map(({ label, text }) => [label, text]),
        ...items.flatMap(({ label, source }) => source ? [[`Fonte: ${label}`, source]] : []),
    ];
}

/** Cargo, lotação, previdência e situação do líquido para o cabeçalho do holerite exportado. */
export function stateCivilHeaderFields(memory: StateCivilPayrollMemory, limitedToRgpsCeiling: boolean | undefined): [string, string][] {
    const { position, situation, commission, tables } = memory;
    const stepName = stateCivilStepName(situation);
    return [
        ['Situação', STATE_CIVIL_SITUATION_LABELS[situation]],
        [commission ? 'Cargo efetivo' : 'Cargo', position.label],
        [`Referência e ${stepName}`, `${position.reference}, ${stepName} ${position.step}`],
        ...(commission ? [
            ['Cargo em comissão', commission.label],
            ['Referência e nível', `${commission.reference}, nível ${commission.step}`],
            ...(commission.keepsOwnPay ? [['Opção', 'Vencimento do cargo efetivo']] : []),
        ] as [string, string][] : []),
        ['Lotação', STATE_CIVIL_WORKPLACE_LABELS[(commission ?? position).workplace]],
        ['Previdência', situation === 'so_comissao' ? 'INSS' : `SPPREV ${limitedToRgpsCeiling ? 'limitada ao teto do INSS' : 'sem limite no teto do INSS'}`],
        ...(tables ?? []).map(item => [`Tabela: ${item.label}`, stateCivilTableValidity(item)] as [string, string]),
        ['Versão beta', STATE_CIVIL_BETA_NOTICE.short],
    ];
}
