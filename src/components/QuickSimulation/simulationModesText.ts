/** Texto único da diferença entre os modos, usado na página inicial e na calculadora. */
export const SIMULATION_MODES = [
  {
    id: 'quick',
    title: 'Simulação Rápida',
    summary: 'O salário do mês em uma tela só.',
    details: 'Cargo, padrão, função, gratificação de atividade, adicional de qualificação, dependentes e previdência. O auxílio-alimentação entra sozinho.',
  },
  {
    id: 'advanced',
    title: 'Simulação Avançada',
    summary: 'A calculadora completa, em etapas.',
    details: 'Tudo da Rápida e mais: hora extra, substituição, adicional noturno, férias, 13º, diárias, Funpresp, vantagens pessoais, descontos (como consignado e plano de saúde) e muito mais, conforme o órgão.',
  },
] as const;
