import type { OccupationalPayMemory } from '../types/occupationalPay';
import { formatCurrency } from './calculations';

export const occupationalPayAuditRows = (memory: OccupationalPayMemory | undefined): string[][] => {
    if (memory?.status !== 'ready') return [];
    const months = memory.months.flatMap(month => [
        ['Competência de origem', month.competence.split('-').reverse().join('/')],
        ['Base de cálculo', formatCurrency(month.base)],
        ['Percentual aplicado', `${month.percentage}%`],
        ['Subtotal', formatCurrency(month.amount)],
        ['Fonte federal', month.federalSource],
        ...(month.cjfSource ? [['Fonte CJF', month.cjfSource]] : []),
        ...(month.salaryReference ? [
            ['Vencimento básico Analista C13', formatCurrency(month.salaryReference.amount)],
            ['Fonte da tabela salarial', month.salaryReference.source],
        ] : []),
        ['PSS sem incidência', month.pssSource],
    ]);
    const regime = { mensal: 'IR mensal', rra: 'Exercícios anteriores (RRA)', excluir: 'Sem incidência' };
    const links = { effective: 'Cargo efetivo', external: 'Requisitado', exclusive_cj: 'Cargo em comissão sem vínculo efetivo' };
    return [
        ['Parcela', memory.label],
        ['Enquadramento reconhecido', { minimum: 'Grau mínimo', medium: 'Grau médio', maximum: 'Grau máximo', xray: 'Raios X ou substâncias radioativas', danger: 'Periculosidade', hardship: 'Penosidade' }[memory.modality]],
        ['Vínculo', links[memory.link]],
        ['Competência da folha', memory.competence.split('-').reverse().join('/')],
        ...(memory.inputBase !== undefined ? [['Vencimento básico informado', formatCurrency(memory.inputBase)]] : []),
        ...months,
        ['Total bruto', formatCurrency(memory.amount)],
        ['Tributação', regime[memory.tax]],
        ...(memory.valorSemIR && memory.tax !== 'excluir' ? [['Parte sem IR (ajuste por verba)', formatCurrency(memory.valorSemIR)]] : []),
        ['Fonte da tributação padrão', memory.incomeTaxSource],
        ...(memory.exclusionReference ? [['Documento da exclusão de IR', memory.exclusionReference]] : []),
        ...(memory.funprespOption ? [
            ['Base compartilhada da Funpresp', formatCurrency(memory.funprespOption.amount)],
            ...(memory.funprespOption.date ? [['Data do protocolo da opção', memory.funprespOption.date]] : []),
            ...(memory.funprespOption.reference ? [['Referência da opção', memory.funprespOption.reference]] : []),
            ['Fonte Funpresp', memory.funprespSource ?? ''],
        ] : memory.funprespSource ? [['Funpresp sem opção de inclusão', memory.funprespSource]] : []),
        ...(memory.rgpsSource ? [['RGPS', memory.rgpsSource]] : []),
        ...(memory.irMensal ? [['IR mensal atribuído à parcela', formatCurrency(memory.irMensal)]] : []),
        ...(memory.irEA ? [['IR de exercícios anteriores', formatCurrency(memory.irEA)]] : []),
        ...(memory.inss ? [['INSS atribuído à parcela', formatCurrency(memory.inss)]] : []),
    ];
};
