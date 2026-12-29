# Plano de evolução da experiência do usuário — Salário do Servidor

**Data:** 29/12/2026  
**Status:** proposta para implementação. Nenhuma fase iniciada.  
**Base da análise:** avaliações independentes realizadas pelo Codex e pelo Claude.  
**Referências:** [regras do projeto](../../PROJECT_RULES.md), [plano de segurança](PLANO_SEGURANCA.md) (item 09) e [plano de foco PJU/MPU](PLANO_FOCO_PJU_MPU_2026-12-28.md).

## 1. Objetivo e princípios

Facilitar a utilização do site por concurseiros, servidores recém-ingressos e servidores experientes, preservando a precisão dos cálculos, a identidade visual e a capacidade de personalização existente.

O plano contempla a página inicial, as calculadoras, o comparador, a navegação móvel, a pesquisa, a recuperação de simulações e a exportação de demonstrativos.

### Princípios obrigatórios

- Preservar o mecanismo de cálculo compartilhado.
- Manter a simulação gratuita e acessível sem cadastro.
- Preservar as funcionalidades avançadas.
- Priorizar a prevenção de erros que alterem resultados financeiros.
- Apresentar as premissas utilizadas na simulação.
- Manter o foco nos servidores do PJU e do MPU.
- Respeitar as regras de segurança, privacidade, identidade visual e documentação do projeto.
- Validar os problemas relatados exclusivamente pelo Claude antes de implementar suas correções.
- Separar alterações de interface das alterações de regras remuneratórias.

## 2. Cronograma de implementação

| Fase | Objetivo | Prioridade | Esforço relativo |
|---|---|---|---|
| 0 | Diagnóstico e testes de referência | Imediata | Pequeno |
| 1 | Correções críticas | Máxima | Médio |
| 2 | Prevenção de erros de preenchimento | Máxima | Médio |
| 3 | Busca, navegação e linguagem | Alta | Médio |
| 4 | Simulação rápida | Alta | Grande |
| 5 | Calculadoras específicas | Alta | Grande |
| 6 | Comparação, resultados e exportação | Alta | Médio |
| 7 | Funcionalidades avançadas | Evolutiva | Grande |
| 8 | Validação com usuários reais | Contínua | Médio |

Cada fase deverá ser dividida em entregas independentes, com critérios de aceite, testes e registro de conclusão.

## 3. Plano detalhado

### Fase 0 — Diagnóstico e testes de referência

**Objetivo:** estabelecer uma referência reproduzível antes das alterações.

- [ ] Registrar a versão do código e dos catálogos utilizados.
- [ ] Reproduzir os problemas das duas avaliações.
- [ ] Registrar capturas das telas problemáticas.
- [ ] Criar cenários de referência para Técnico A1, Técnico C13, Analista A1 e Analista C13.
- [ ] Registrar os resultados dos cenários com diferentes regimes previdenciários.
- [ ] Mapear os componentes compartilhados entre órgãos.
- [ ] Identificar problemas já corrigidos em versões posteriores às avaliações.
- [ ] Criar testes de regressão para os problemas confirmados.

**Critério de aceite:** cada problema deverá estar classificado como confirmado, corrigido anteriormente, não reproduzido ou dependente de análise normativa.

### Fase 1 — Correções críticas

#### 1.1. Navegação no celular

- [ ] Eliminar a sobreposição do botão Etapas sobre Avançar, Excel e outros controles.
- [ ] Integrar o acesso às etapas à navegação móvel.
- [ ] Preservar a barra fixa com líquido e exportação.
- [ ] Reservar espaço para a altura efetiva dos componentes fixos.
- [ ] Considerar teclado virtual, orientação horizontal e áreas de segurança do dispositivo.
- [ ] Garantir acesso por teclado e leitores de tela.

**Aceite:** todos os controles devem permanecer visíveis e acionáveis em larguras de 320, 360, 390, 412 e 768 pixels.

#### 1.2. Horas extras e campos numéricos

- [ ] Revisar os campos de horas extras diurnas, noturnas e durante substituição.
- [ ] Aceitar horas decimais com vírgula ou ponto.
- [ ] Aceitar duração no formato `HH:MM`.
- [ ] Exibir a duração interpretada antes da conclusão.
- [ ] Impedir o descarte silencioso de separadores.
- [ ] Revisar campos semelhantes nas demais calculadoras.
- [ ] Preservar os limites e alertas regulamentares de cada órgão.

| Entrada | Resultado esperado |
|---|---|
| `1:30` | 1 hora e 30 minutos |
| `1,5` | 1 hora e 30 minutos |
| `1.5` | 1 hora e 30 minutos |
| `02:45` | 2 horas e 45 minutos |
| `1:75` | Solicitar correção |
| `15` | 15 horas |
| `130` | 130 horas, com o alerta aplicável |

**Aceite:** entradas equivalentes devem produzir o mesmo valor financeiro. Entradas inválidas devem apresentar orientação explícita.

#### 1.3. Recuperação da simulação

- [ ] Preservar o preenchimento ao recarregar a página.
- [ ] Preservar dados ao acessar a autenticação e retornar.
- [ ] Informar previamente as limitações do cadastro em beta fechado.
- [ ] Disponibilizar a opção de apagar o rascunho.
- [ ] Restaurar a etapa anteriormente aberta.
- [ ] Manter a prioridade de abertura de holerites salvos e de novas simulações solicitadas explicitamente.

**Decisão técnica proposta:** utilizar armazenamento temporário por aba, com `sessionStorage`, aviso de privacidade e possibilidade de exclusão. Excluir campos identificáveis, notas livres, resultados e demonstrativos do rascunho automático.

Integrar a recuperação ao fluxo existente de `useCalculatorRestore` e `hydrateCalculatorState`. Preservar a separação entre usuários anônimos e autenticados, com limpeza na saída, expiração e troca de conta.

Caso o navegador bloqueie o armazenamento, manter a simulação em memória e informar a limitação.

**Aceite:** nenhuma simulação de uma conta poderá aparecer para outra. O recurso deverá respeitar o item 09 do plano de segurança existente.

### Fase 2 — Prevenção de erros financeiros

#### 2.1. Regime previdenciário

- [ ] Apresentar o regime já na etapa Dados básicos.
- [ ] Manter as configurações detalhadas na etapa de Previdência.
- [ ] Sincronizar os dois pontos de edição.
- [ ] Disponibilizar a opção “Não sei identificar meu regime”.
- [ ] Reaproveitar e tornar visível a ajuda previdenciária existente.
- [ ] Criar orientação baseada em ingresso, continuidade de vínculo, migração e previdência complementar.
- [ ] Exibir aviso enquanto o regime estiver sem confirmação.
- [ ] Informar a premissa previdenciária no resultado e nas exportações.

A data de ingresso deverá orientar a identificação do regime, respeitando as exceções previstas nas regras aplicáveis.

**Aceite:** o usuário deverá conseguir identificar a configuração aplicada antes de interpretar o líquido como seu salário estimado.

#### 2.2. Férias

- [ ] Apresentar claramente as opções de recebimento.
- [ ] Selecionar o recebimento no mês quando o usuário iniciar explicitamente uma nova simulação de adicional de férias.
- [ ] Disponibilizar a opção de adicional já recebido anteriormente.
- [ ] Explicar resultados zerados.
- [ ] Preservar lançamentos existentes e configurações manuais.

#### 2.3. Décimo terceiro

- [ ] Revisar os rótulos referentes à primeira e à segunda parcela.
- [ ] Distinguir valores recebidos anteriormente dos valores a receber.
- [ ] Exibir o adiantamento considerado no cálculo.
- [ ] Mostrar o valor líquido efetivamente pago na competência.

#### 2.4. Cargos e gratificações

- [ ] Transportar o contexto da pesquisa para a calculadora.
- [ ] Sugerir GAE quando a pesquisa identificar oficial de justiça.
- [ ] Sugerir GAS quando a pesquisa identificar atividade de segurança elegível.
- [ ] Solicitar confirmação antes de incluir gratificações.
- [ ] Respeitar compatibilidades, impedimentos e regras específicas dos órgãos.

**Aceite da fase:** nenhuma sugestão deverá conceder automaticamente uma vantagem sem confirmação ou alterar silenciosamente o enquadramento funcional.

### Fase 3 — Busca, navegação e linguagem

#### 3.1. Pesquisa da página inicial

Ampliar o diretório existente de órgãos e os aliases de carreiras.

| Pesquisa | Comportamento esperado |
|---|---|
| TRT 2 | Justiça do Trabalho |
| TRT15 Campinas | Justiça do Trabalho |
| São Paulo | Apresentar os ramos federais correspondentes |
| TRF3 | Justiça Federal |
| TRE-SP | Justiça Eleitoral |
| Oficial de justiça | Analista e orientação sobre GAE |
| Agente de segurança | Orientação sobre a carreira e GAS |
| Polícia Federal | Informar que o órgão está fora da cobertura |
| Juiz | Explicar a limitação às carreiras de servidores |
| Procurador | Explicar a limitação às carreiras de servidores |

- [ ] Corrigir a sobreposição das sugestões sobre o botão Simular no celular.
- [ ] Garantir navegação com setas, Enter e Esc.
- [ ] Evitar resultados baseados exclusivamente em palavras genéricas.
- [ ] Tratar links diretos de tribunais atendidos por simuladores compartilhados.
- [ ] Apresentar a regra geral disponível quando o órgão ainda não possuir regras próprias.

#### 3.2. Pesquisa interna da calculadora

Ampliar os aliases do índice existente de pesquisa.

| Termo pesquisado | Destino |
|---|---|
| Décimo terceiro | 13º salário |
| Plano de saúde | Benefícios de saúde |
| Consignado | Descontos |
| Sindicato | Descontos |
| Quintos | Vantagens pessoais |
| Pós-graduação | Adicional de qualificação |
| INSS | Previdência |
| Hora extra | Serviço extraordinário |

Respeitar as funcionalidades disponíveis para cada órgão e direcionar o usuário ao campo correspondente.

#### 3.3. Linguagem e organização

- [ ] Substituir termos internos de programação.
- [ ] Apresentar linguagem cotidiana acompanhada da terminologia oficial.
- [ ] Disponibilizar explicações para siglas.
- [ ] Permitir visualizar integralmente os nomes das rubricas.
- [ ] Recolher configurações raramente utilizadas.
- [ ] Manter todos os campos acessíveis pela pesquisa.
- [ ] Identificar as etapas opcionais.
- [ ] Diferenciar valores iniciais de valores personalizados.

#### 3.4. Situação dos simuladores

Utilizar o catálogo como fonte única da situação de cada órgão, aproveitando a classificação existente de `WorkplaceLevel`.

- [ ] Regras próprias validadas.
- [ ] Regras próprias em validação.
- [ ] Regra geral.
- [ ] Indisponível.

Aplicar os mesmos critérios e textos na página inicial, busca, seleção de órgãos, calculadora e demonstrativos.

### Fase 4 — Simulação rápida

**Objetivo:** permitir que um visitante obtenha uma estimativa compreensível em uma única tela.

#### 4.1. Formulário simplificado

| Campo | Comportamento |
|---|---|
| Órgão | Herdado da pesquisa, com possibilidade de alteração |
| Competência | Mês e ano |
| Cargo | Conforme catálogo |
| Classe e padrão | Opção de início de carreira |
| Função | Sem função ou função selecionada |
| Qualificação | Títulos e treinamentos elegíveis |
| Previdência | Escolha explícita ou orientação |
| Dependentes | Quantidade para IR |

Apresentar os benefícios incluídos automaticamente e as premissas aplicadas.

#### 4.2. Integração técnica

- [ ] Criar os modos `quick` e `complete` de apresentação.
- [ ] Utilizar o mesmo `CalculatorState`.
- [ ] Reutilizar o mecanismo de cálculo existente.
- [ ] Permitir alternância sem reinicializar campos.
- [ ] Preservar lançamentos avançados mesmo quando ocultos no modo rápido.
- [ ] Informar quando existirem configurações adicionais ativas.
- [ ] Preservar os links existentes da calculadora completa.
- [ ] Disponibilizar o modo rápido por parâmetro de navegação `modo=rapido`.

**Aceite:** os dois modos devem produzir resultados idênticos para o mesmo estado de cálculo, inclusive após alternâncias sucessivas.

### Fase 5 — Calculadoras específicas e página inicial

#### 5.1. Primeira entrega

- [ ] Horas extras.
- [ ] Férias.
- [ ] Décimo terceiro.
- [ ] Função comissionada.
- [ ] Adicional de qualificação.
- [ ] Progressão funcional.

#### 5.2. Segunda entrega

- [ ] Substituição de função.
- [ ] Previdência.
- [ ] Funpresp.
- [ ] Diárias.
- [ ] Reajustes salariais.

Cada calculadora deverá abrir diretamente o conjunto de campos necessários, utilizando as regras e componentes existentes. O usuário poderá continuar no holerite completo com os dados preservados.

Utilizar o parâmetro `foco` para identificar a funcionalidade solicitada, validando sua disponibilidade no órgão selecionado.

#### 5.3. Reorganização da página inicial

Apresentar três caminhos principais.

1. **Simulação rápida** — descobrir o salário líquido.
2. **Simulação completa** — reproduzir o contracheque.
3. **Calculadoras específicas** — calcular uma verba ou alteração.

Preservar a pesquisa por órgão, o comparador e a identidade visual. Compactar o exemplo ilustrativo em telas pequenas.

**Aceite:** as principais funcionalidades deverão estar acessíveis diretamente pela página inicial.

### Fase 6 — Resultados, comparação e exportação

#### 6.1. Impacto financeiro das alterações

- [ ] Mostrar o líquido anterior.
- [ ] Mostrar o novo líquido.
- [ ] Informar a diferença em reais.
- [ ] Detalhar os descontos adicionais.
- [ ] Permitir definir um cenário de referência para comparação.

Calcular a diferença executando o mesmo mecanismo sobre os dois estados completos, considerando os efeitos tributários e previdenciários.

#### 6.2. Comparador

- [ ] Manter os nomes dos cenários visíveis durante a rolagem.
- [ ] Disponibilizar acesso direto ao resultado.
- [ ] Permitir recolher as configurações.
- [ ] Permitir nomear os cenários.
- [ ] Destacar a diferença líquida mensal.
- [ ] Preservar os avisos sobre as limitações da comparação.

#### 6.3. Exportação e apoio ao projeto

- [ ] Iniciar a geração do PDF e do Excel imediatamente.
- [ ] Remover a contagem regressiva obrigatória.
- [ ] Apresentar o pedido de apoio após iniciar o download com sucesso.
- [ ] Manter a contribuição voluntária via Pix.
- [ ] Evitar solicitações repetitivas durante a mesma sessão.
- [ ] Informar falhas de geração e permitir nova tentativa.
- [ ] Preservar vigências, avisos e demonstrativos das exportações.

**Aceite:** o visitante deverá conseguir baixar os arquivos gratuitamente, em um único acionamento, sem necessidade de interagir com o pedido de contribuição.

### Fase 7 — Funcionalidades avançadas

Manter como melhorias futuras, posteriores à estabilização das fases anteriores.

| Funcionalidade | Primeira versão prevista |
|---|---|
| Conferência de contracheque | Digitação manual dos valores reais e comparação por rubrica |
| Projeção de carreira | Evolução por classe e padrão com tabelas disponíveis |
| Projeção anual | Consolidação de competências, férias e 13º |
| Cenários personalizados | Comparação entre estados completos da calculadora |
| Importação e exportação de simulações | Arquivo estruturado, versionado e validado |
| Histórico local opcional | Armazenamento mediante autorização específica |

Cada funcionalidade deverá receber especificação própria antes do desenvolvimento, principalmente quando envolver armazenamento de dados salariais ou novas premissas remuneratórias.

### Fase 8 — Validação com usuários reais

Realizar uma rodada de testes com cinco a oito participantes, contemplando diferentes experiências profissionais e dispositivos.

| Perfil | Tarefa |
|---|---|
| Concurseiro | Descobrir o salário inicial |
| Servidor recém-ingresso | Identificar a previdência aplicável |
| Servidor experiente | Reproduzir o contracheque |
| Oficial de justiça | Localizar e configurar a GAE |
| Servidor com horas extras | Calcular 1h30 de serviço extraordinário |
| Servidor em férias | Identificar o adicional líquido |
| Usuário de celular | Preencher e exportar a simulação |
| Interessado em concursos | Comparar dois cargos |

Utilizar dados fictícios e registrar dificuldades sem coletar informações salariais pessoais.

## 4. Testes e critérios de conclusão

### Testes automatizados

Executar as verificações aplicáveis a cada entrega, incluindo as suítes existentes.

- `npm run typecheck`
- `npm run validate:calculator-modules`
- `npm run test:calculator-modules`
- `npm run test:payslip`
- `npm run test:mpu`
- `npm run test:overtime-federal`
- `npm run test:vacation`
- `npm run test:thirteenth`
- `npm run test:compare`
- `npm run test:exports`
- `npm run build`

Adicionar testes específicos para busca, navegação móvel, recuperação de rascunho, isolamento entre contas e equivalência dos modos rápido e completo.

### Indicadores de sucesso propostos

| Indicador | Meta |
|---|---:|
| Controles sobrepostos nas telas testadas | Zero |
| Conversões incorretas de horas nos casos previstos | Zero |
| Divergências entre modos com o mesmo estado | Zero |
| Vazamento de dados entre contas | Zero |
| Perda de preenchimento nos fluxos cobertos | Zero |
| Sucesso nas pesquisas prioritárias | 100% |
| Espera artificial para exportação | Zero |
| Conclusão da simulação rápida sem ajuda | Pelo menos 80% |
| Tempo mediano da simulação rápida nos testes | Até 2 minutos |

As metas de experiência são propostas iniciais e deverão ser revisadas após a primeira rodada de testes reais.

## 5. Governança e acompanhamento

O arquivo Markdown deverá funcionar como documento permanente de acompanhamento, com caixas de seleção e registro de progresso.

Cada implementação deverá registrar:

- Identificador da tarefa.
- Situação.
- Data da conclusão.
- Componentes afetados.
- Testes realizados.
- Evidências de validação.
- Commit e pull request.
- Pendências identificadas.

### Decisões e premissas

- Adotar o planejamento completo em fases.
- Priorizar correções financeiras e de navegação antes das novas funcionalidades.
- Utilizar rascunho temporário por aba como proposta inicial, respeitando a política de segurança.
- Preservar o banco de dados e as interfaces públicas existentes nas primeiras entregas.
- Evitar duplicação de fórmulas ou criação de mecanismos independentes de cálculo.
- Manter alterações normativas sujeitas às regras específicas de cada módulo.
- Publicar mudanças gradualmente, conforme o fluxo de versionamento do projeto.
- Permitir reversão independente das entregas.

### Entrega documental

Criar o arquivo `src/docs/PLANO_EVOLUCAO_USABILIDADE_PJU_MPU.md`, seguindo o padrão dos demais planos do repositório, com referências às regras do projeto, ao plano de segurança e ao plano de foco PJU/MPU.

A primeira entrega será exclusivamente documental, sem alterações funcionais no site.

**Relatório de agentes**

- Agente principal — Codex, análise e planejamento. Modelo e esforço de raciocínio não informados pelo runtime.
- Subagentes: nenhum.
