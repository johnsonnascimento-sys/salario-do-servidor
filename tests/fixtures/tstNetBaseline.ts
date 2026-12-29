/**
 * Líquidos medidos em produção em 29/12/2026: Justiça do Trabalho (`tst`), dezembro de 2026,
 * sem função, sem AQ, sem dependentes e sem Funpresp. Só mudam com nova medição registrada no plano.
 */
export const NET_BASELINE = [
    { nome: 'Técnico A1', cargo: 'tecnico', padrao: 'A1', liquido: { antigo: 9004.21, rpc: 9140.99 } },
    { nome: 'Técnico C13', cargo: 'tecnico', padrao: 'C13', liquido: { antigo: 12041.06, rpc: 12695.67 } },
    { nome: 'Analista A1', cargo: 'analista', padrao: 'A1', liquido: { antigo: 12865.08, rpc: 13682.51 } },
    { nome: 'Analista C13', cargo: 'analista', padrao: 'C13', liquido: { antigo: 17734.91, rpc: 19514.66 } },
] as const;
