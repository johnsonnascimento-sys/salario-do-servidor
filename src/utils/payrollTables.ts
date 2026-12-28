import type { PayrollTableUse } from '../types/payrollTables';

export const INCOME_TAX_TABLE_LABEL = 'Imposto de Renda';

const month = (date: string) => `${date.slice(5, 7)}/${date.slice(0, 4)}`;

/** Vigência de uma tabela, como em "vigência de 01/2026 a 12/2026". */
export const payrollTableValidity = ({ validFrom, validTo }: PayrollTableUse) =>
    validTo ? `vigência de ${month(validFrom)} a ${month(validTo)}` : `vigência desde ${month(validFrom)}`;

/** Aviso de folha cujo mês (AAAA-MM) fica fora da vigência de alguma tabela usada. */
export function payrollTablesOutdatedText(tables: PayrollTableUse[], competence: string): string | undefined {
    const names = (items: PayrollTableUse[]) => [...new Set(items.map(item => item.label === INCOME_TAX_TABLE_LABEL ? 'de Imposto de Renda' : 'de previdência'))].join(' e ');
    const later = tables.filter(item => item.validTo && item.validTo.slice(0, 7) < competence);
    const earlier = tables.filter(item => item.validFrom.slice(0, 7) > competence);
    const reference = month(`${competence}-01`);
    return [
        later.length > 0 && `Ainda não há tabela ${names(later)} para ${reference}: a conta usa a última publicada.`,
        earlier.length > 0 && `Não há tabela ${names(earlier)} cadastrada para ${reference}: a conta usa a de outro período.`,
    ].filter(Boolean).join(' ') || undefined;
}

/** Linhas [rótulo, valor] das tabelas, para os arquivos exportados. */
export function payrollTableRows(tables: PayrollTableUse[] | undefined, competence: string): [string, string][] {
    if (!tables?.length) return [];
    const outdated = payrollTablesOutdatedText(tables, competence);
    return [
        ...tables.map(item => [`Tabela: ${item.label}`, payrollTableValidity(item)] as [string, string]),
        ...(outdated ? [['Atenção', outdated] as [string, string]] : []),
    ];
}
