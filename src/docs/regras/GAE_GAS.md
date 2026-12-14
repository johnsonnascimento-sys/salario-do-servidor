# GAE / GAS

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e os módulos relacionados quando a mudança os afetar.

### 4.3.2 Gratificação Específica (GAE / GAS - Lei nº 11.416/2006)

1. Conforme os arts. 16, § 1º (GAE) e 17, § 1º (GAS) da [Lei nº 11.416/2006](https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/lei/l11416.htm), as gratificações específicas de atividade externa e segurança correspondem a 35% do vencimento básico do servidor.
2. A base de cálculo da GAE/GAS suporta composição dinâmica por checkboxes com valores em tempo real: por padrão legal estrito, apenas o Vencimento Básico permanece selecionado (`gratIncideVencimento: true`).
3. Outros créditos (GAJ, FC/CJ, AQ Títulos, AQ Treinamento, VPNI, ATS, Abono de Permanência, rubricas manuais de crédito e ajustes avulsos) são exibidos para permitir seleção pelo usuário em caso de peculiaridades administrativas ou judiciais, mas **não devem ficar selecionados por padrão** (todos os demais permanecem `false` por padrão).
4. Suporte a opção de inclusão ou exclusão da gratificação na base de cálculo da contribuição previdenciária (`incidirPSSGrat`).
5. Na troca explícita de GAE/GAS, o padrão de PSS vem de `power_config.payroll_rules.specific_gratification_pss_defaults` (GAE incluída; GAS excluída por padrão, ressalvados opção e enquadramento aplicáveis). Manter ajustes manuais e snapshots ao abrir o card; não confundir estes padrões RPPS com regras de Funpresp. A migration preparada exige aplicação no banco para ativar os padrões.
6. O valor resolvido na composição da folha é reutilizado no IR mensal, no PSS e na Funpresp quando as incidências correspondentes estiverem habilitadas, e na composição de hora extra e adicional noturno quando a gratificação estiver selecionada. As opções de inclusão na Funpresp permanecem independentes da opção de PSS. Na hora extra por função substituída, a personalização afeta o valor da hora. O limite de elegibilidade continua sendo o mesmo da apuração de substituição, que usa a gratificação padrão sobre o vencimento.
7. Conforme os arts. 16, § 2º (GAE) e 17, § 2º (GAS, redação dada pela Lei nº 15.285/2025) da Lei nº 11.416/2006, é vedada a percepção da GAE e da GAS pelo servidor designado para o exercício de função comissionada ou nomeado para cargo em comissão, ressalvada para a GAS a hipótese de exercício de atribuições de segurança institucional com lotação nas unidades de segurança do Poder Judiciário. A orientação legal permanece disponível no ícone de ajuda do card (`Informações sobre Gratificação Específica (GAE / GAS)`) e o destaque de alerta na frente do card é exibido apenas quando houver FC/CJ selecionada em Dados Básicos, sem bloquear o cálculo.

### 4.3.3 Gratificações Específicas no MPU (GAS, Perícia e Projeto — Lei nº 13.316/2016)

1. Conforme os arts. 16 e 17 da [Lei nº 13.316/2016](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13316.htm), o card exibe de forma declarativa (via `org_capabilities.specificGratification`) as opções de **GAS** (35%, art. 17 — segurança institucional na Polícia Institucional do MPU, com nomenclatura atualizada pela [Lei nº 15.373/2026](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15373.htm)), **Gratificação de Perícia** (35%, art. 16 — devida ao Analista em perícia) e **Gratificação de Projeto** (35%, art. 16), ocultando a GAE.
2. Por padrão, GAS, Perícia e Projeto ficam fora da base do PSS (`specific_gratification_pss_defaults` todas `false`), ressalvada opção expressa na interface.
3. Conforme o art. 16, § 3º, da Lei nº 13.316/2016, Perícia e Projeto não são cumuláveis entre si nem com horas extras (o card de Horas Extras exibe aviso não bloqueante quando uma dessas gratificações está selecionada).

