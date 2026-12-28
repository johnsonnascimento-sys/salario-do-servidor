/** Aviso dos órgãos cuja norma da GAACTA não trata do acúmulo com horas extras. */
export const GAACTA_OVERTIME_NO_RULE = 'A norma da GAACTA deste órgão não traz regra sobre o acúmulo com horas extras. Confirme com o órgão antes de lançar as duas.';

/** Aviso do card de férias, por norma do órgão. */
export const GAACTA_VACATION_NOTES: Partial<Record<string, string>> = {
    cjf: 'O art. 4º das Resoluções CJF nº 986 e 987/2026 deixa a GAACTA fora da base de adicionais e gratificações, como o terço de férias. A opção GAACTA abaixo serve só para simulação.',
    stm: 'O art. 4º da Resolução STM nº 397/2026 deixa a GAACTA fora da base de adicionais e gratificações, como o terço de férias. A opção GAACTA abaixo serve só para simulação.',
};

/** Orientação do card do 13º, por norma do órgão. */
export const GAACTA_THIRTEENTH_NOTES: Partial<Record<string, readonly string[]>> = {
    cjf: [
        'Desde dezembro de 2026, a GAACTA entra na base do 13º (Resoluções CJF nº 1.001/2026, no Conselho, e nº 1.006/2026, no 1º e 2º graus). Ela não é somada automaticamente: em Personalizar cálculo, marque GAACTA na composição ou informe o valor do contracheque.',
        'Nesta simulação, a parte da GAACTA fica sem Imposto de Renda e sem previdência, por ser indenizatória (art. 4º). As resoluções não dizem como contar os meses de 2026: a opção da composição usa o valor mensal inteiro. Confirme com o órgão pagador os descontos e a proporção de meses.',
    ],
    stm: [
        'A folha da JMU de novembro de 2026 pagou GAACTA no 13º, em rubrica própria, mas a Resolução STM nº 397/2026 não prevê isso expressamente. Ela não é somada automaticamente: em Personalizar cálculo, prefira informar o valor do contracheque.',
        'Também é possível marcar GAACTA na composição, que usa o valor mensal inteiro e pode superar o valor pago. Nos dois casos, a GAACTA fica sem Imposto de Renda e sem previdência, por ser indenizatória (art. 4º). Confirme os descontos e o valor com o órgão pagador.',
    ],
};
