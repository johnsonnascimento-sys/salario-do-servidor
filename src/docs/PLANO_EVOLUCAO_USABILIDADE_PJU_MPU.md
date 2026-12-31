# Plano de evolução da usabilidade: PJU e MPU

**Data:** 29/12/2026  
**Status:** entregas 0 a 3 concluídas nos PRs 235 a 238; entrega 4 concluída nos [PRs 239](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/239), [240](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/240) e [241](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/241). Entrega 5 encerrada com dispensa do teste com colegas. Entrega 6 concluída no [PR 245](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/245), com merge em 30/12/2026. Entrega 7 ainda não começou. Entrega 8 em andamento (item 1 concluído no [PR 249](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/249); item 2 entregue em 30/12/2026; item 4 entregue em 30/12/2026 e item 3 em 31/12/2026).

**Base da análise:** avaliações independentes realizadas pelo Codex e pelo Claude.  
**Referências:** [regras do projeto](../../PROJECT_RULES.md), [plano de segurança](PLANO_SEGURANCA.md) (item 09) e [plano de foco PJU/MPU](PLANO_FOCO_PJU_MPU_2026-12-28.md).

**Meta:** ninguém sair do site com um número errado sem perceber.

## Princípios

- Usar o motor de cálculo atual, sem fórmulas duplicadas.
- Manter a simulação gratuita, sem cadastro e com as funções avançadas.
- Mostrar as premissas usadas em cada resultado.
- Nunca incluir vantagem nem mudar enquadramento sem confirmação.
- Separar mudança de tela de mudança de regra de cálculo.
- Fazer entregas pequenas, um PR para cada, que possam ser revertidas sozinhas.

## Visão geral

| Entrega | Conteúdo | Esforço |
|---|---|---|
| 0 | Preparação | Pequeno |
| 1 | Campos de reais e de horas | Médio |
| 2 | Regime previdenciário | Médio |
| 3 | Celular e rascunho | Médio |
| 4 | Menos atrito | Médio |
| 5 | Google, medição e teste com colegas | Pequeno |
| 6 | Simulação rápida | Médio |
| 7 | Comparar com o contracheque | Grande |
| 8 | Atalhos e melhorias do comparador | Médio |

## Entrega 0: Preparação

- [x] Registrar o resultado atual de Técnico A1 e C13 e Analista A1 e C13, nos dois regimes.
- [x] Criar um teste pequeno em navegador, em português, no computador e no celular.

**Pronto quando:** qualquer mudança nesses valores fizer um teste falhar.

**Registro:** 29/12/2026, [PR 235](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/235), com merge no mesmo dia.

Justiça do Trabalho (`tst`), dezembro de 2026, sem função, sem AQ, sem dependentes e sem Funpresp:

| Perfil | Sem limite do INSS | Com teto do INSS |
|---|---|---|
| Técnico A1 | R$ 9.004,21 | R$ 9.140,99 |
| Técnico C13 | R$ 12.041,06 | R$ 12.695,67 |
| Analista A1 | R$ 12.865,08 | R$ 13.682,51 |
| Analista C13 | R$ 17.734,91 | R$ 19.514,66 |

- **Testes:** `npm run test:net-baseline` confere os valores no motor. `npm run test:browser` confere os mesmos valores na tela, no computador (1280x900) e no celular (390x844), e roda em cada PR.
- **Site publicado:** `E2E_BASE_URL=https://www.salariodoservidor.com.br npm run test:browser` roda os mesmos testes em produção, só com leitura. Os 12 passaram em 29/12/2026.
- **Configuração usada:** ficha do `tst` no Git e cópia das tabelas públicas de produção, em `tests/fixtures/pju-config-2026-12-29.json`.
- **Pendência:** o teste do PR não percebe tabela alterada só no banco. Para isso, rodar contra o site publicado.

## Entrega 1: Campos de reais e de horas

- [x] Criar um campo único para reais e outro para horas.
- [x] Trocar primeiro VPNI, ATS, descontos e créditos avulsos, transporte e horas extras; depois, os demais.
- [x] Mostrar como o valor foi entendido, como "1h30".
- [x] Avisar quando a entrada for inválida, sem descartar nada em silêncio.
- [x] Manter os limites de horas de cada órgão.

| Campo | Digitado | Esperado |
|---|---|---|
| Reais | `1.234,56`, `1234,56` ou `1234.56` | R$ 1.234,56 |
| Reais | `1.234` | R$ 1.234,00 |
| Horas | `1:30`, `1,5` ou `1.5` | 1h30 |
| Horas | `02:45` | 2h45 |
| Horas | `1:75` | Pedir correção |
| Horas | `130` | 130 horas, com alerta |

**Pronto quando:** a tabela passar com o navegador em português e em inglês.

**Registro:** 29/12/2026, [PR 236](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/236), com merge no mesmo dia.

- **Campos:** todos os de reais e de horas da calculadora, também nas folhas estaduais. Percentuais, meia diária, meses do RRA e outras quantidades com casas decimais tinham o mesmo erro em inglês ("12,5" virava 125) e também mudaram. Números inteiros ficaram como estavam.
- **Entrada inválida:** o texto fica no campo, com a mensagem, e não entra no cálculo. Fechar o painel, trocar de etapa, salvar ou exportar leva de volta ao campo.
- **Muda para quem usa:** nos valores manuais de férias e do 13º, `150000` valia R$ 1.500,00, porque o campo preenchia a partir dos centavos. Agora vale R$ 150.000,00, como nos outros campos.
- **Holerites salvos:** abrir, focar e sair de um campo não altera o valor guardado.
- **Testes:** `npm run test:localized-number` e `npm run test:browser`, tecla por tecla, em português e em inglês, no computador e no celular.
- **Pendência:** o botão Voltar do navegador e a troca de órgão saem da etapa sem esse aviso.

## Entrega 2: Regime previdenciário

- [x] Perguntar o regime em "Dados básicos" e manter o detalhe na etapa de Previdência, com os dois sincronizados.
- [x] Oferecer "Não sei", com orientação sobre ingresso, vínculo anterior e migração.
- [x] Avisar ao lado do líquido enquanto o regime não for confirmado.
- [x] Com "Não sei", mostrar o líquido nos dois regimes.
- [x] Lembrar que a Funpresp não está incluída, quando for o caso.
- [x] Informar o regime e se ele foi confirmado no resultado, no PDF e no Excel.

**Pronto quando:** nenhum líquido aparecer sem indicar o regime usado, e os holerites salvos continuarem iguais.

**Registro:** 29/12/2026, [PR 237](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/237), com merge no mesmo dia.

- **Pergunta:** três respostas, "Sem limite do teto do INSS", "Limitada ao teto do INSS" e "Não sei". Escolher um dos regimes já confirma. "Não sei" mantém o regime em uso e mostra o líquido nos dois.
- **Sem resposta:** o cálculo segue como antes, sem limite do teto, com o aviso "não confirmado" e o botão "Confirmar" ao lado do líquido.
- **Onde o regime aparece:** calculadora, resultado, PDF, Excel, Meus Holerites, Minha Área, comparador e exemplos calculados dos guias.
- **Só comissionado, e cedido ou requisitado de fora:** a tela informa o INSS ou o regime de origem, sem a pergunta.
- **Holerites salvos:** abrem com o mesmo regime e os mesmos valores, como não confirmados. A resposta passa a ser guardada quando a pessoa salva de novo.
- **Testes:** `tests/pensionRegimeConfirmation.test.tsx` confere os dois líquidos com a tabela da entrega 0. `tests/navegador/regimePrevidenciario.spec.ts` confere as telas no computador e no celular, com um holerite gerado pelo código anterior à mudança.
- **Pendências:** os dois líquidos do "Não sei" aparecem só na tela; PDF e Excel trazem o regime em uso. O exemplo fixo da página inicial é ilustrativo e ficou sem regime.
- **Conferido depois da publicação:** holerites reais abertos com login, no celular, em 29/12/2026.

## Entrega 3: Celular e rascunho

### Celular

- [x] Tirar "Etapas" de cima de "Avançar" e do botão de Excel, levando-o para a navegação.
- [x] Impedir que as sugestões da busca cubram "Simular".
- [x] Conferir em 320, 360, 390, 412 e 768 pixels, com teclado aberto e tela deitada.
- [x] Garantir o uso por teclado e leitor de tela.
- [x] Mostrar Meus Holerites em cartões, sem rolagem lateral e com todos os botões à vista.
- [x] Usar o texto curto do regime na lista e na barra de baixo, com "Confirmar" na mesma linha.

### Rascunho

- [x] Guardar o preenchimento e a etapa só na aba aberta (`sessionStorage`).
- [x] Recuperar ao recarregar e ao voltar do login.
- [x] Deixar de fora notas, resultados e dados que identifiquem a pessoa.
- [x] Oferecer "Apagar rascunho" e limpar na saída, na expiração e na troca de conta.
- [x] Dar prioridade a holerite salvo e a nova simulação.
- [x] Se o navegador bloquear o rascunho, seguir sem ele e avisar.
- [x] Avisar, antes do login, que o cadastro está em beta fechado.
- [x] Atualizar a página de Privacidade.

**Pronto quando:** nenhum botão ficar coberto e nenhum dado de uma conta aparecer em outra.

**Registro:** 29/12/2026, [PR 238](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/238), com merge no mesmo dia.

- **Etapas:** o botão flutuante saiu. No celular, "Etapas" fica logo abaixo de "Voltar" e "Avançar", e continua no alto de cada etapa.
- **Avisos e calculadora de campo:** "Desfazer" fica acima da barra, com espaço reservado no fim da página. O botão da calculadora some quando o campo sai da tela.
- **Meus Holerites:** cartões em telas de até 1.023 pixels, com seis botões e a escolha da ordem. A tabela continua nas maiores.
- **Rascunho, quando volta:** ao recarregar, ao usar o "voltar" do navegador e depois do login iniciado no simulador, em até 30 minutos. Um link para o simulador abre uma simulação nova e apaga o rascunho do mesmo órgão.
- **Rascunho, o que não guarda:** nome, lotação, observações, dados bancários, justificativas, números de processo ou documento e resultados. Holerite salvo aberto para edição não vira rascunho.
- **Login:** "Salvar" e "Holerites", sem conta aberta, mostram antes o aviso de beta fechado.
- **Folhas estaduais:** usam o mesmo rascunho e o mesmo botão de etapas.
- **Testes:** `tests/calculatorDraft.test.ts`, `tests/navegador/rascunho.spec.ts` e `tests/navegador/celular.spec.ts`, em 320, 360, 390, 412 e 768 pixels, com tela deitada e com a altura que sobra com o teclado aberto.
- **Pendências:** falta conferir em aparelho real o teclado virtual e o leitor de tela; os testes simulam a altura menor e conferem nomes, foco e uso por teclado. Entrar na conta por outra aba ainda zera a simulação desta.

## Entrega 4: Menos atrito

### Verbas

- [x] Férias: já marcar o recebimento ao adicionar, com a opção "já recebi antes".
- [x] 13º: separar "já recebido" de "a receber neste mês" e mostrar o adiantamento.
- [x] Explicar os resultados zerados.
- [x] Sugerir GAE a oficial de justiça e GAS a segurança, sempre com confirmação.

### Buscas

- [x] Página inicial: "TRT15 Campinas" encontra a Justiça do Trabalho, e "agente de segurança" permite escolher entre os ramos do Judiciário ou do Ministério Público.
- [x] "São Paulo" encontra todos os órgãos da região, inclusive a 2ª Circunscrição Judiciária Militar.
- [x] Juiz e procurador: explicar que o site atende servidores. "Polícia Federal": dizer que está fora da cobertura.
- [x] Calculadora: incluir décimo terceiro, plano de saúde, consignado, sindicato, quintos, pós-graduação e INSS.
- [x] Links como `/simulador/trt2` e `/simulador/cnj`: abrir o simulador que já atende o órgão.

### Textos

- [x] Usar linguagem comum junto do termo oficial, com siglas explicadas e nomes inteiros.
- [x] Marcar as etapas opcionais e recolher casos raros, como a licença de Bagé.
- [x] Mostrar a mesma situação (validado, beta ou regra geral) em todas as telas.

### Exportação

- [x] Baixar PDF e Excel na hora e mostrar o pedido de Pix depois, uma vez por sessão.
- [x] Avisar se a geração falhar e permitir tentar de novo.

**Pronto quando:** todas as buscas listadas funcionarem e o download começar em um clique.

**Registro:** 29/12/2026, [PR 239](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/239), com merge no mesmo dia.

- **Testes:** `tests/periodicCreditsBaseline.test.ts` fixa os valores de férias e 13º antes das mudanças de interface. `tests/navegador/menosAtrito.spec.ts` e `tests/navegador/exportacaoDireta.spec.ts` cobrem os fluxos novos no computador e no celular.
- O build, `typecheck`, `test:all`, `test:sorting` e `test:browser` passaram antes do PR. O navegador passou em 162 cenários da suíte completa, com os cenários exclusivos de celular no perfil correspondente. No build local, 16 cenários focados também passaram no computador e no celular. [Módulos da calculadora](https://github.com/johnsonnascimento-sys/salario-do-servidor/actions/runs/52626106764)
- A varredura de segurança, a auditoria de dependências e `test:exports` passaram. [Security Checks](https://github.com/johnsonnascimento-sys/salario-do-servidor/actions/runs/52626107159)
- **Banco descartável:** a [instalação e reaplicação no Supabase](https://github.com/johnsonnascimento-sys/salario-do-servidor/actions/runs/52623831753) passou na `main`. A rotina manual de seed foi conferida com Node 20 em um PostgreSQL descartável, com TLS e o host esperado.
- **Correções depois do merge, no [PR 240](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/240):** a busca por "Juiz de Fora" não mostra mais o aviso sobre juízes. "Magistrado", "desembargador" e "promotor" passaram a mostrá-lo. A lista de tribunais com simuladores em beta deixou de ter o título "validadas".
- **Busca por região, no [PR 241](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/241):** estados, capitais, Bagé, Campinas, Juiz de Fora e Santa Maria trazem os ramos que atendem o lugar, com a região de cada um. As 12 Circunscrições Judiciárias Militares também são encontradas pelo número. As áreas ficam em `src/services/config/workplaceRegions.ts`, com as fontes, sem mudança no banco. Outras cidades ainda não são reconhecidas, e a tela sugere buscar pelo estado.

## Entrega 5: Google, medição e colegas

- [x] Dar título e descrição próprios a cada simulador e ao comparador, e incluí-los no mapa do site.
- [x] Contar, sem identificação nem valores, quem começa, chega ao resultado e exporta. Antes, conferir se o plano da Vercel permite.
- [x] Informar essa contagem na página de Privacidade.
- [ ] Testar com três a cinco colegas, com dados fictícios (dispensado em 29/12/2026).

| Perfil | Tarefa |
|---|---|
| Recém-ingresso, no celular | Descobrir o líquido |
| Servidor experiente | Reproduzir um contracheque |
| Oficial de justiça | Incluir a GAE |
| Quem fez hora extra | Calcular 1h30 |
| Concurseiro | Comparar dois cargos |

**Encerramento:** em 29/12/2026, Johnson dispensou o teste com colegas. O item permanece desmarcado e o [roteiro está guardado](ROTEIRO_TESTE_COLEGAS.md).

**Registro:** 29/12/2026, [PR 242](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/242). HTML estático e sitemap cobrem os simuladores ativos ou beta e o comparador.

- **Medição, no [PR 244](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/244):** o plano Hobby da Vercel não aceita eventos personalizados, então as ações contam como páginas: `/simulador/<órgão>` para quem começa, e `/resultado`, `/pdf` e `/excel` no fim desse endereço para as demais. Os números ficam no painel da Vercel, em Analytics, na lista de páginas. Como o líquido já aparece ao lado ou na barra de baixo, quem só o lê ali não conta como resultado. Downloads feitos na Minha Área ficam fora.
- **Correções depois do merge, no [PR 243](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/243):** os títulos para o Google passaram a ter até 60 caracteres, com o limite conferido em `test:content`. O roteiro ganhou o líquido esperado de cada tarefa, conferido no motor e na tela, e a ficha registra o líquido encontrado.
- **Testes:** `typecheck`, `validate:calculator-modules`, `test:content`, `test:all` e `build` passaram; o build usou configuração pública fictícia. A abertura do build no computador e no celular foi conferida para TST, MPU e comparador com dados fictícios. A suíte completa de navegador passou no GitHub. Localmente, 169 passaram e 26 foram ignorados pela própria suíte; cinco falharam: três por ultrapassar 30 segundos e dois por um seletor de teste corrigido durante a execução. Os cinco passaram na repetição, com `--last-failed --timeout=90000`.

## Entrega 6: Simulação rápida

- [x] Criar a página `/simulacao-rapida` com uma única simulação.
- [x] Pedir órgão, mês e ano, cargo, padrão, função, qualificação, regime e dependentes.
- [x] Oferecer GAE e GAS quando disponíveis no órgão, com escolha sobre a contribuição previdenciária.
- [x] Manter o líquido visível na barra do celular e ao lado do formulário no computador.
- [x] Mostrar as parcelas calculadas, o que entrou automaticamente e o que fica fora.
- [x] Oferecer "Adicionar mais itens", que abre a calculadora completa já preenchida.
- [x] Oferecer acesso na página inicial e no menu, com título, descrição e endereço no sitemap.
- [x] Usar o mesmo cabeçalho azul, compacto e não fixo nos dois simuladores. O seletor **Rápido / Avançado** fica no cabeçalho, junto ao órgão. A busca por etapas fica no corpo do avançado.
- [x] Permitir a troca nos dois sentidos com os campos em comum. Os lançamentos exclusivos do avançado ficam em memória durante a troca e voltam ao reabrir a mesma simulação.

**Pronto quando:** as duas telas derem o mesmo líquido, bruto e descontos para os mesmos dados.

- [x] Johnson termina a simulação no celular, sem ajuda, em até 2 minutos.
- **Medição em 30/12/2026:** Johnson confirmou que chegou ao líquido em 50 segundos, no celular e sem ajuda. Ele testou a versão anterior à inclusão de GAE e GAS.
- **Segundo teste em 30/12/2026:** Johnson mediu 1 minuto na versão com GAE e GAS. Depois desse teste, pediu a troca entre as duas telas e o mesmo cabeçalho para ambas.

**Registro:** 29/12/2026, [PR 245](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/245), com merge em 30/12/2026.

- **Gratificações:** a pedido de Johnson após o teste, a tela oferece GAE e GAS por escolha, com os padrões previdenciários da calculadora completa e opção de ajuste. A modalidade de pesquisa e análise aparece quando cadastrada.
- **Paridade:** `tests/navegador/simulacaoRapida.spec.ts` compara os três totais com o simulador preenchido do zero em TST, JMU, CJF e MPU, de dezembro de 2025 a dezembro de 2026. Os casos incluem a troca anual de tabelas, o auxílio-alimentação proporcional de fevereiro e a troca salarial de julho.
- **Outras verificações:** os oito líquidos de referência do TST, transferência das entradas e do regime, avisos ao faltar tabela ou ao ficar pendente o cálculo, controles por teclado e ausência de sobreposição e rolagem lateral em 320, 390, 768 e 1.280 pixels. A publicação estática é conferida em `test:content` e em `tests/navegador/seoBuild.spec.ts`.
- **Comandos:** `typecheck`, `validate:calculator-modules`, `test:content`, `test:all`, `build` e `test:browser`. Os resultados ficam na descrição e nas checagens do PR.
- **Capturas:** [formulário no celular](capturas/simulacao-rapida/simulacao-rapida-390px.png), [parcelas no celular](capturas/simulacao-rapida/simulacao-rapida-390px-resultado.png) e [computador](capturas/simulacao-rapida/simulacao-rapida-1280px.png).
- **Cabeçalho nos dois modos:** [rápido no celular](capturas/simulacao-rapida/simulacao-rapida-390px.png), [avançado no celular](capturas/simulacao-rapida/simulacao-avancada-390px.png), [rápido no computador](capturas/simulacao-rapida/simulacao-rapida-1280px.png) e [avançado no computador](capturas/simulacao-rapida/simulacao-avancada-1280px.png).
- **Correção pós-merge em 30/12/2026 (troca entre rápida e avançada):** ao escolher cargo na rápida vindo de vínculo não efetivo (PJU ou MPU), o avançado passa a servidor efetivo com todos os campos representados pela rápida e aviso prévio na rápida (sem escolher cargo, preserva o avançado); a chegada ao avançado pela rápida grava o rascunho logo após restaurar (sem alterar abertura em branco, comparador ou guia); a rápida passou a persistir seus campos em `sessionStorage` reaproveitando o rascunho avançado e respeitando o que foi preenchido por último (inclusive ao voltar pelo navegador, preservando as observações mais recentes em memória sem recarregar). Trocar de órgão na rápida não leva lançamentos para outro órgão, e voltar ao órgão original antes de abrir o avançado do outro órgão retoma os lançamentos e o aviso. “Limpar” e “Apagar rascunho” limpam os dois rascunhos e a visita em memória. Testes em `tests/simulationMode.test.ts`, `tests/calculatorDraft.test.ts` e `tests/navegador/simulacaoRapida.spec.ts`.

## Entrega 7: Comparar com o contracheque

- [ ] Digitar os valores reais ao lado dos simulados, item por item.
- [ ] Destacar as diferenças e as causas prováveis.
- [ ] Permitir envio opcional das diferenças, sem nome, CPF ou matrícula.
- [ ] Usar os casos recebidos para tirar os simuladores do beta.

**Pronto quando:** houver especificação de privacidade aprovada antes do código e ao menos um órgão conferido por esse caminho.

## Entrega 8: Atalhos e comparador

- [x] Criar links diretos para horas extras, férias, 13º, função, qualificação, substituição, diárias e Funpresp.
- [x] Mostrar o efeito de cada mudança: líquido antes, depois e diferença (inclusive explicitação de `"Líquido do holerite"` quando há diárias e linha própria para diferença das diárias quando ambas mudam na mesma ação).
- [x] Comparador: manter nomes visíveis, dar acesso direto ao resultado e destacar a diferença mensal.
- [x] Simular progressão e reajustes já cadastrados.

**Registro do item 1:** 30/12/2026, branch `feat/atalhos-diretos-verbas`.

- **Endereços (só o assunto, sem valores, cargo ou dados pessoais):** `#horas-extras`, `#ferias`, `#decimo-terceiro`, `#funcao`, `#qualificacao`, `#substituicao`, `#diarias` e `#funpresp`.
- **Arquitetura reaproveitada:** `CALCULATOR_HASH_STEP_MAP` (`calculatorSections.ts`), índice da busca (`calculatorSearchIndex.ts`) e `useCalculatorPageNavigation`, sem novo sistema de navegação.
- **Comportamento:** não inclui verba, não preenche valor nem muda enquadramento; órgão sem o item abre normalmente com aviso curto; com rascunho na aba e link sem dados próprios (endereço direto ou guia), recupera os dados e o link prevalece sobre a etapa salva; vindo da simulação rápida, comporta-se como o botão “Avançado” (preservando escolhas, verbas exclusivas e observações) e depois abre o assunto; holerite salvo mantém seus dados; recarregar e "voltar" não repetem a ação nem perdem dados (marca no histórico + `sds_calculator_shortcut_handled_v1`, apagada junto com os rascunhos); hashes `#` legados continuam funcionando.
- **Onde os atalhos foram expostos:** na **Simulação rápida** (bloco "O que fica fora da simulação rápida", após escolher o órgão) e nos blocos `simulator_cta` de **4 guias temáticos** (`ferias-e-decimo-terceiro-servidor-publico`, `contribuicao-previdenciaria-pss-funpresp`, `como-e-calculado-salario-pju` e `como-e-calculado-salario-mpu`). Links do PJU nos guias apontam para `/simulador/pju-geral` (regra geral, sem diárias). A **Home** foi mantida limpa.
- **Testes:** `tests/calculatorShortcuts.test.ts` e `tests/navegador/atalhosVerbas.spec.ts` (computador `1280x900` e celular `390x844`; capturas só com `SHORTCUT_SCREENSHOTS`).
- **Capturas:** [horas extras no celular](capturas/atalhos-verbas/atalho-horas-extras-390px.png), [horas extras no computador](capturas/atalhos-verbas/atalho-horas-extras-1280px.png), [Funpresp no MPU no celular](capturas/atalhos-verbas/atalho-funpresp-mpu-390px.png), [Funpresp no MPU no computador](capturas/atalhos-verbas/atalho-funpresp-mpu-1280px.png), [atalhos na simulação rápida no celular](capturas/atalhos-verbas/simulacao-rapida-atalhos-390px.png) e [no computador](capturas/atalhos-verbas/simulacao-rapida-atalhos-1280px.png).

**Registro do item 2:** 30/12/2026, branch `feat/efeito-ultima-mudanca`.

- **Onde aparece:** no simulador avançado do PJU e do MPU (fora das folhas estaduais). No computador, em `LivePayslipSidebar` e em `ResultsOverview` na etapa **Resultado** (sem repetição). No celular, linha curta na `MobileResultsBar` e `"De R$ ... para R$ ..."` no painel expansível.
- **Lógica:** `useLastChangeEffect` e `LastChangeNotice` (apenas em memória, em centavos, usando o mesmo líquido exibido na tela e anunciando uma vez no leitor de tela ao fim de cada mudança).
- **Testes:** `tests/lastChangeEffect.test.ts` e `tests/navegador/efeitoMudanca.spec.ts` (computador `1280x900` e celular `390x844`; capturas só com `CHANGE_EFFECT_SCREENSHOTS`).
- **Capturas:** [VPNI no computador](capturas/efeito-mudanca/efeito-vpni-1280px.png), [barra recolhida no celular](capturas/efeito-mudanca/efeito-vpni-recolhida-390px.png) e [barra expandida no celular](capturas/efeito-mudanca/efeito-vpni-expandida-390px.png).

**Registro do item 4** em 30/12/2026. [PR 252](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/252)

- Em `/comparar`, o modo **Simular progressão ou reajuste** mostra o líquido antes, depois e a diferença mensal para cargos efetivos do PJU e do MPU. Na progressão, a pessoa escolhe um padrão superior do mesmo cargo, inclusive de outra classe.
- No reajuste, o padrão é o mesmo e o motor usa as tabelas imediatamente anterior e posterior à parcela escolhida. A mesma competência define o Imposto de Renda, a previdência e os benefícios dos dois cálculos. As duas datas salariais aparecem no resultado. Se a competência não tem tabela aplicável ou um dos cálculos não fecha, a tela omite os valores e mostra o motivo.
- Entram apenas reajustes promulgados no cadastro. Parcelas posteriores a uma parcela pendente ou vetada ficam indisponíveis se o motor as aplicaria de forma acumulada. A estimativa inclui auxílio-alimentação e fica restrita ao cargo efetivo, sem função, AQ, Funpresp ou lançamentos pessoais.
- Os testes em `tests/careerChange.test.ts` conferem os dois líquidos e a diferença diretamente com o motor nos dois regimes. Os testes em `tests/navegador/progressaoReajuste.spec.ts` cobrem PJU e MPU no computador e no celular.

**Registro do item 3:** 31/12/2026, [PR 253](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/253).

- **Nomes:** o cabeçalho da tabela fica preso abaixo do cabeçalho do site. Em telas com menos de 500 pixels de altura, rola junto, para não tomar a tela.
- **Diferença:** quadro antes da tabela, sempre em relação à primeira opção. Sem um dos líquidos, mostra o motivo em vez da diferença.
- **Acesso:** barra no fim do comparador com **Ver resultado**; some quando o quadro aparece e não cobre o rodapé.
- **Testes:** `tests/navegador/comparador.spec.ts`, no computador, no celular e em 320 pixels.

## Para depois

Projeção anual, histórico local, importação de simulações, nomes de cenários e Home em três caminhos. Só entram se a medição ou os testes mostrarem necessidade.

## Testes e acompanhamento

- Em cada entrega: `typecheck`, `validate:calculator-modules`, `build` e os testes das áreas afetadas.
- Registrar data, PR, testes e pendências de cada entrega neste documento.
- Mudança de cálculo exige consulta às normas e registro no `CHANGELOG.md`.
