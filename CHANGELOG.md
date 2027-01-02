## Margem de empréstimo, cartões e trava de 70% — 01/01/2027

- **Empréstimos:** a margem passa a usar o que resta dos 45% depois das reservas de 5% de cada cartão, ou seja, 35%. Antes, usava os 45% inteiros e mostrava margem maior que a permitida. Lei nº 14.509/2022, art. 2º, parágrafo único, I e II.
- **Tipo do consignado:** cada lançamento é empréstimo, cartão de crédito ou cartão de benefício, com limite e aviso próprios. Lançamentos já salvos continuam como empréstimo.
- **Trava de 70%:** passa a somar a cota-parte do auxílio-transporte e avisa também ao alcançar exatamente o limite. Lei nº 14.509/2022, art. 5º; Resolução CSJT nº 199/2017, art. 3º, VI, e art. 9º.
- **Funpresp:** a contribuição normal passa a desconto obrigatório; a parcela facultativa e os aportes em folha consomem a margem de empréstimos. Resolução CSJT nº 199/2017, art. 3º, VIII, e art. 5º, VII, aplicada a todos os órgãos.
- **Pensão:** só a judicial é obrigatória; a voluntária consome a margem. As partes do 13º e das férias deixam de contar. Portaria PGR/MPU nº 39/2014, art. 3º, III, e art. 4º, VIII; Portaria CNMP-PRESI nº 131/2015, art. 3º, III, e art. 4º, VII; Resolução CSJT nº 199/2017, art. 5º, IV.
- **Parcela que ainda cabe:** fica 1 centavo abaixo dos 70%, porque a lei veda alcançar o limite.
- **Excesso de cartão:** aparece como aviso, porque a lei não diz se ele pode usar o restante da margem.
- **Imposto de verba fora da base:** continua contando nos 70%, agora com aviso que nomeia as verbas.
- **Conta dos 45% na tela:** o card mostra a divisão entre empréstimos e cartões.
- **Descontos avulsos:** os que ainda não foram classificados geram aviso com quantidade e valor.
- **Ajuda do card:** o ícone passa a explicar limites, base, plano de saúde, Funpresp e uso do card, com link da lei e percentuais lidos da configuração.
- **Calculadora de campo no celular:** o botão flutuante some quando a barra de resultados cobre o campo, em vez de ficar atrás dela.
- **Testes de navegador:** localizadores atualizados para os nomes e etapas atuais da tela.
- Competências: todas as que exibem a margem, desde 08/2022 (`valid_from` da configuração). **Não muda:** líquido da folha, percentuais cadastrados, banco e migrations. De maio a agosto de 2026, o card avisa sobre a redução temporária da MP nº 1.355/2026, sem mudar a conta.

## Card de Empréstimos e Margem Consignável — 01/01/2027

- Adicionado o card **Empréstimos** no catálogo da etapa **Descontos** com cálculo oficial da margem consignável máxima (**45%** facultativo editável e **70%** trava global fixa via `global_config` — `consignable_margin`), fundamentado na **Lei nº 14.509/2022** (arts. 2º e 5º), após caducidade da MP nº 1.355/2026 (Ato Declaratório CN nº 89/2026).
- Inclui botão **Personalizar Cálculo** em 3 blocos dinâmicos: (1) Créditos na base, (2) Descontos obrigatórios (entram apenas nos 70%, incluindo Pensão Alimentícia) e (3) Outros descontos facultativos (com Plano de Saúde em `global_only` por padrão conforme entendimento CNJ/CSJT/STF para o PJU), além de todos os cards manuais de Crédito e Débito sem dupla contagem.
- Permite adicionar/remover múltiplos empréstimos dentro do próprio card via **Adicionar empréstimo**; cada empréstimo reduz o líquido e aparece com linha própria no Resultado, PDF e Excel, com memória de auditoria da margem consignável.

## Filtragem de licenças e GAACTA em Personalizar cálculo — 01/01/2027

- Em **Personalizar cálculo** (13º salário, férias, horas extras, adicional noturno, insalubridade, periculosidade e penosidade), `GAACTA`, `Licença compensatória por cumulação de acervo` e `Licença compensatória por lotação e residência em Bagé` passam a aparecer somente quando a verba estiver disponível na configuração do órgão selecionado (`resolveOrgCapabilities`) ou já tiver valor apurado em uma simulação salva.
- No painel de personalização de horas extras, a nota de rodapé só menciona GAACTA quando a parcela estiver presente na lista.
- **Não muda:** fórmulas, alíquotas, tabelas, catálogos, banco e migrations.

## Resultado único na Simulação Rápida — 31/12/2026

- Saiu o quadro “Seu salário no mês”, que repetia o resultado do quadro lateral. Ficam os atalhos **Abrir direto na avançada**, abaixo do formulário.
- “Ver demonstrativo completo” abre a etapa **Resultado** da Simulação Avançada, com o preenchimento.
- Com “Não sei” na previdência, os líquidos dos dois regimes aparecem no quadro lateral ou, em telas menores, abaixo da pergunta.
- O balão ficou branco com contorno azul, sem verde-água, e a seta aponta para o seletor em todas as larguras. A opção de previdência marcada também ficou azul.
- O seletor do topo passa a dizer **Rápida / Avançada**, como no resto do site.
- **Não muda:** motor de cálculo, fórmulas, alíquotas, tabelas, catálogos, banco e migrations.

## Simulação Rápida e Avançada na página inicial e na calculadora — 31/12/2026

- O menu tem um só link para os simuladores; saiu o link “Simulação rápida”.
- “Simular” e “Escolher” na página inicial abrem a Simulação Rápida já no órgão escolhido (e no cargo buscado).
- A página inicial ganhou o quadro **Duas formas de simular**; o exemplo ilustrativo compara a Rápida com a Avançada (substituição, horas extras, adicional noturno e plano de saúde).
- Na Rápida, um balão explica os dois modos, e “Adicionar mais itens” virou **Abrir simulação avançada**, com explicação.
- A Rápida passa a ter o mesmo quadro lateral, rodapé e barra do celular da Avançada, com Salvar, PDF, Excel, Holerites e Limpar.
- No celular, o botão “Simular” não perde mais o toque quando a lista de órgãos está aberta.
- **Não muda:** motor de cálculo, fórmulas, alíquotas, tabelas, catálogos, banco e migrations.

## Nomes visíveis e diferença mensal no comparador — 31/12/2026

- Em `/comparar`, os nomes das opções ficam presos abaixo do cabeçalho do site enquanto a tabela rola; no celular, abreviados (cargo, padrão, função e órgão).
- Novo quadro **Diferença mensal no líquido**, antes da tabela, com o líquido de cada opção e a diferença para a primeira.
- Uma barra no pé da tela leva ao quadro com **Ver resultado**; com duas opções, já mostra a diferença.
- No celular, o quadro substitui a lista de nomes que ficava acima da tabela.
- **Não muda:** motor de cálculo, fórmulas, alíquotas, tabelas, catálogos, banco e migrations.

## Progressão e reajustes cadastrados no comparador — 30/12/2026

- Em `/comparar`, o novo modo **Simular progressão ou reajuste** mostra o líquido antes, depois e a diferença mensal para cargos efetivos do PJU e do MPU.
- Na progressão, a pessoa escolhe um padrão superior do mesmo cargo. No reajuste, o motor usa a tabela anterior e a da parcela escolhida; o mês de referência define o Imposto de Renda, a previdência e os benefícios dos dois cálculos.
- Entram apenas reajustes promulgados já cadastrados. Sem tabela para o mês ou com cálculo pendente, a tela mostra o motivo e omite os valores.
- A estimativa inclui auxílio-alimentação, sem função, adicional de qualificação, Funpresp ou lançamentos pessoais.
- **Não muda:** motor de cálculo, fórmulas, alíquotas, tabelas, catálogos, banco e migrations.

## Efeito da última mudança no líquido — 30/12/2026

- No simulador avançado do PJU e do MPU, o efeito da última mudança no líquido exibido passa a aparecer perto do valor líquido, usando apenas valores em memória (sem gravar em `sessionStorage`, banco, holerite salvo, PDF, Excel, endereço ou medição de acesso):
  - **Computador:** em `LivePayslipSidebar` e na etapa **Resultado** (`ResultsOverview`, sem repetição).
  - **Celular:** linha curta com a diferença em `MobileResultsBar`; detalhe `"De R$ ... para R$ ..."` dentro do painel que já expande.
  - **Folhas estaduais (militar e civil):** não exibido.
- Novo hook `useLastChangeEffect` (e componente `LastChangeNotice`): agrupa tudo o que é digitado no mesmo campo (`focusin` → `focusout`) em uma única mudança, atualiza a diferença contra o mesmo `"antes"`, anuncia no leitor de tela uma única vez ao fim da mudança, preserva o efeito em campos que não entram no cálculo (`nome`, `observacoes`, troca de etapa, catálogo, exportar e salvar), informa `"Última mudança: sem efeito no líquido"` quando apropriado e distingue alterações em diárias (`"Última mudança: só nas diárias (+ R$ ...)"` quando só as diárias mudam; `"Líquido do holerite: de R$ ... para R$ ..."` quando há diárias antes ou depois; e linha própria `"Diárias: ± R$ ... (de R$ ... para R$ ...)"` quando a mesma ação altera líquido e diárias, também no anúncio para leitor de tela, mantendo o valor e o rótulo `"Total estimado"` da lateral e da barra).
- Oculta a diferença enquanto há cálculo em andamento, erro, pendência, teto pendente, estimativa ou campo inválido, sem perder o `"antes"` válido; e apaga o efeito ao abrir, restaurar rascunho/holerite/rápida/atalho/guia/comparador, Limpar, Apagar rascunho, trocar de órgão, entrar, sair ou trocar de conta.
- **Não muda:** motor de cálculo, fórmulas, alíquotas, tabelas, catálogos, banco e migrations.

## Atualização de segurança da dependência ws — 30/12/2026

- Atualizado o `ws` de 8.23.1 para 8.23.4 no `package-lock.json`, para corrigir as falhas GHSA-rx28-c24h-x234 e GHSA-w7p6-25gg-jppr apontadas pelo `npm audit`.
- **Não muda:** `package.json`, outras dependências, motor de cálculo, fórmulas, tabelas, catálogos, banco e migrations.

## Links diretos para verbas na calculadora — 30/12/2026

- Adicionados links diretos por `#` para 8 assuntos no PJU e no MPU, sem incluir verba, preencher valor ou mudar enquadramento sem confirmação: `#horas-extras`, `#ferias`, `#decimo-terceiro`, `#funcao`, `#qualificacao`, `#substituicao`, `#diarias` e `#funpresp`.
- Reaproveitados `CALCULATOR_HASH_STEP_MAP` (`calculatorSections.ts`), o índice da busca (`calculatorSearchIndex.ts`) e `useCalculatorPageNavigation`, com novos alvos de foco em Função, AQ e Funpresp e suporte a ignorar controles desabilitados em `useCalculatorTargetFocus`.
- Links com atalho conhecido preservam o rascunho existente da aba **apenas quando chegam sem dados próprios** (endereço direto ou guia) e prevalecem sobre a etapa salva; vindo da simulação rápida, seguem exatamente o comportamento do botão “Avançado” (preservando os dados recém-escolhidos, verbas exclusivas e observações) e abrem o assunto em seguida. Holerites salvos mantêm seus dados intactos.
- Recarregar e usar "voltar" não repetem a abertura do catálogo nem perdem dados, combinando marca no estado do histórico (`sdsShortcutHandled`) e `sds_calculator_shortcut_handled_v1` em `sessionStorage` (com fallback em memória). A chave `sds_calculator_shortcut_handled_v1` é documentada em Privacidade e na regra 4.6.1 e apagada junto com os rascunhos em “Limpar”, “Apagar rascunho”, saída, expiração e troca de conta.
- Quando o órgão não oferece o item (como `pju-geral#diarias`), a calculadora abre normalmente com aviso curto (`role="status"`).
- Atalhos discretos adicionados na **Simulação rápida** (dentro de "O que fica fora da simulação rápida") e nos blocos `simulator_cta` de **4 guias temáticos** (com links `(PJU — regra geral)` apontando para `/simulador/pju-geral` e sem “Diárias” no guia do PJU); a Home permaneceu limpa.
- Capturas em `tests/navegador/atalhosVerbas.spec.ts` passam a ser gravadas apenas quando `SHORTCUT_SCREENSHOTS` está definida.
- Os links com `#` legados continuam funcionando sem alterações.
- **Não muda:** motor de cálculo, fórmulas, alíquotas, catálogos, banco e migrations.

## Correção do período e das tabelas após Limpar, Apagar rascunho e saída da conta — 30/12/2026

- Corrigido um erro em que `preserveRestoredGlobals` permanecia ativo após “Limpar” (depois de trocar de modo ou abrir holerite salvo), “Apagar rascunho” após recarregar e saída da conta em outra aba, deixando `periodo` em `0` e exibindo vencimento/GAJ/líquido da tabela anterior (R$ 3.771,88 / R$ 5.280,63 / R$ 8.555,29 no TST em dezembro de 2026).
- `useCalculatorRestore` passou a controlar o estado `cleared` por `location.key` via `markCleared()`, desativando `preserveRestoredGlobals` somente após limpeza ou saída da conta e reativando automaticamente em qualquer nova restauração. Em `useCalculator`, a saída/troca de conta sinaliza `authResetCount` para acionar o mesmo fluxo (preservando o comportamento do visitante que faz login partindo do simulador). O carregamento inicial da sessão ao recarregar deixou de ser tratado como troca de conta (mantendo o aviso de rascunho recuperado e o botão “Apagar rascunho” para quem está logado), e o efeito de limpeza em `Calculator.tsx` roda uma única vez por reset.
- Holerites salvos e rascunhos restaurados continuam mantendo período e tabelas próprios.
- **Não muda:** motor de cálculo, fórmulas, alíquotas, catálogos, banco e migrations.

## Correções na troca entre simulação rápida e avançada — 30/12/2026

- Quando a pessoa vem de um vínculo não efetivo no avançado e escolhe um cargo na rápida, o avançado passa a servidor efetivo com todos os campos representados pela rápida e mantém os lançamentos exclusivos; se não escolher cargo, o vínculo e os dados do avançado ficam como estavam. A rápida passa a avisar sobre isso.
- Voltar da rápida para o avançado grava o rascunho do avançado logo na chegada, evitando perda de verbas ao recarregar. Abrir em branco, pelo comparador ou por exemplo de guia continua sem criar rascunho sozinho.
- A simulação rápida passou a guardar seus campos em `sessionStorage` (com as mesmas regras de conta, saída e expiração) e a reaproveitar o rascunho do avançado ao recarregar ou usar voltar/avançar no navegador, preservando verbas exclusivas e respeitando o que foi preenchido por último. Trocar de órgão na rápida não leva lançamentos de outro órgão.
- Ao voltar pelo navegador (`POP`) após duas trocas, os rascunhos da aba passam a prevalecer sobre a visita antiga em memória; a cópia em memória do `MainLayout` acompanha o último estado do avançado para preservar as observações mais recentes na ida e volta sem recarregar (fora de `sessionStorage`, do endereço e do estado de navegação) e segue como fallback com `sessionStorage` bloqueado.
- Trocar de órgão na rápida e voltar ao órgão original antes de abrir o avançado do outro órgão retoma o vínculo com o rascunho avançado e o aviso de parcelas extras (também após recarregar a rápida). Lançamentos continuam isolados por órgão.
- “Apagar rascunho” e “Limpar” na calculadora passam a apagar também `sds_quick_simulation_tab_draft_v1` e a visita em memória da sessão, inclusive com `sessionStorage` bloqueado.
- **Não muda:** motor de cálculo, fórmulas, alíquotas, catálogos, banco e migrations.

## Cabeçalho e troca de simulador — 30/12/2026

- A simulação rápida e a avançada usam o mesmo cabeçalho azul, compacto e não fixo, com acesso aos dois modos junto ao órgão.
- A troca mantém os campos comuns e permite retomar os itens exclusivos do avançado na mesma sessão. A busca por etapas fica no corpo do avançado.
- O plano registra o segundo teste de Johnson, em 1 minuto, na versão com GAE e GAS.

## GAE e GAS na simulação rápida — 30/12/2026

- A simulação rápida oferece as gratificações de atividade externa e de segurança conforme o cadastro do órgão, incluindo a modalidade de pesquisa e análise quando disponível.
- A contribuição sobre a gratificação começa com a seleção da calculadora completa e pode ser ajustada. “Adicionar mais itens” mantém a gratificação e a escolha previdenciária.
- O plano registra os 50 segundos que Johnson levou para chegar ao líquido no celular, sem ajuda, na versão anterior.

## Simulação rápida de salário — 29/12/2026

- Página `/simulacao-rapida` com uma folha por vez, acesso na Home e no menu, metadados e sitemap.
- Mostra líquido, bruto, descontos e parcelas com as tabelas do mês escolhido. A barra do celular tem espaço próprio. A resposta “Não sei” mostra o líquido nos dois regimes.
- “Adicionar mais itens” abre a calculadora com os mesmos dados e a mesma resposta sobre o regime previdenciário. As entradas seguem no estado de navegação.
- O teste com colegas da entrega 5 foi dispensado por Johnson em 29/12/2026. O roteiro continua guardado no plano de usabilidade.

## Contagem de resultados e downloads — 29/12/2026

- O site passa a contar quem abre a etapa Resultado e quem baixa o PDF ou o Excel, por simulador, sem identificação, valores ou respostas. Cada ação conta uma vez por carregamento da página.
- Os números aparecem no Web Analytics da Vercel, entre as páginas, como `/simulador/tst/resultado`, `/simulador/tst/pdf` e `/simulador/tst/excel`. Esses endereços só existem na contagem.
- A página de Privacidade informa a contagem.
- **Não muda:** cálculo, normas, banco e catálogo.

## Títulos curtos no Google e gabarito do teste com colegas — 29/12/2026

- Títulos dos simuladores e do comparador com até 60 caracteres, para não serem cortados na busca, e descrições reescritas com até 160. `npm run test:content` confere os limites.
- O roteiro de teste com colegas traz o líquido esperado de cada tarefa, e a ficha registra o líquido encontrado e se a pessoa percebeu o erro. O recém-ingresso passa a usar o regime limitado ao teto do INSS, o habitual de quem entra hoje.
- Separados neste arquivo os registros da busca no Google e da busca por região, que estavam misturados.
- **Não muda:** cálculo, normas, banco e catálogo.

## Busca no Google e roteiro de teste com colegas — 29/12/2026

- Páginas estáticas, metadados e sitemap para simuladores ativos ou beta e comparador, com textos compartilhados no navegador.
- Roteiro de teste com colegas e contracheque fictício calculado pelo motor; medição e testes com pessoas seguem pendentes.

## Busca por estado, cidade e circunscrição militar — 29/12/2026

- Na página inicial, buscar um estado ou a capital mostra todos os ramos que atendem o lugar. “São Paulo” traz a 2ª Circunscrição Judiciária Militar (CJM), o TRF-3, o TRT-2, o TRT-15, o TRE-SP e o Ministério Público da União.
- As 12 CJMs são encontradas pelo número, como “2ª CJM” ou “Auditoria da 2ª CJM”, e a opção mostra os estados atendidos.
- Bagé, Campinas, Juiz de Fora e Santa Maria também são reconhecidas. Para outras cidades, a tela sugere buscar pelo estado.
- O lugar pode vir com o órgão ou o cargo, como “oficial de justiça São Paulo”. “Justiça Federal” passa a mostrar só a Justiça Federal.
- **Fontes das áreas:** Lei nº 8.457/1992, arts. 2º e 102, com a Lei nº 8.719/1993 (CJMs); mapa do CJF e Lei nº 14.226/2021 (TRFs); CLT, art. 674 (TRTs).
- **Não muda:** cálculo, normas, banco e catálogo.

## Ajustes na busca e na lista de tribunais — 29/12/2026

- “Juiz de Fora” na busca da página inicial não mostra mais o aviso de que juízes ficam fora da cobertura. A busca por cidade continua pendente.
- “Magistrado”, “desembargador” e “promotor” passam a mostrar esse aviso, como “juiz” e “procurador”.
- A escolha e a troca de tribunal usam o título “Tribunais com regras próprias”, porque a lista também traz simuladores em beta.

## Menos atrito para simular e exportar — 29/12/2026

- Adicionar férias marca o terço para este mês. Se ele já foi pago, a tela explica o abatimento antecipado. O card do décimo terceiro distingue o adiantamento abatido do saldo a receber.
- Gratificações de atividade externa (GAE) e de segurança (GAS) só entram após escolha explícita. A licença de Bagé começa recolhida e pode ser aberta pela busca.
- A busca aceita nomes comuns de verbas e descontos. Endereços de órgãos atendidos por outro simulador usam o grupo do catálogo e mantêm a etapa indicada no endereço.
- Na calculadora, PDF e Excel começam a baixar em um clique. A oferta de Pix aparece depois do primeiro download da sessão. Se a geração falhar, a tela oferece nova tentativa.
- Registro e testes da [entrega 4 do plano de usabilidade](src/docs/PLANO_EVOLUCAO_USABILIDADE_PJU_MPU.md#entrega-4-menos-atrito).

## Celular e rascunho da simulação — 29/12/2026

- **Rascunho:** o preenchimento e a etapa ficam guardados só na aba aberta. Voltam ao recarregar, ao usar o “voltar” do navegador e depois do login iniciado no simulador.
- **O que o rascunho não guarda:** nome, lotação, observações, dados bancários, justificativas, números de processo ou documento e resultados.
- **Apagar:** botão “Apagar rascunho”. Sair da conta, sessão expirada e troca de conta também apagam.
- **Navegador que bloqueia o rascunho:** a simulação segue, com aviso.
- **Login:** “Salvar” e “Holerites” avisam antes que o cadastro está em beta fechado.
- **“Etapas” no celular:** saiu de cima de “Avançar” e do botão de Excel e foi para o fim da etapa.
- **Busca da página inicial:** no celular, as sugestões não cobrem mais “Simular”.
- **Meus Holerites:** em telas menores, cartões com todos os botões à vista, sem rolagem lateral.
- **Regime no celular:** texto curto na barra e na lista, com “Confirmar” na mesma linha.
- **Privacidade:** nova seção sobre o rascunho.
- **Não muda:** fórmulas, alíquotas, normas, banco, catálogo e holerites salvos.
- **Registro:** entrega 3 do [plano de usabilidade](src/docs/PLANO_EVOLUCAO_USABILIDADE_PJU_MPU.md#entrega-3-celular-e-rascunho).
- **Testes:** `tests/calculatorDraft.test.ts`, `tests/navegador/rascunho.spec.ts` e `tests/navegador/celular.spec.ts`.

## Regime previdenciário confirmado — 29/12/2026

- **Pergunta em Dados básicos:** “Sem limite do teto do INSS”, “Limitada ao teto do INSS” ou “Não sei”. A etapa de Previdência mostra a mesma resposta.
- **Aviso:** o líquido indica o regime usado e se ele foi confirmado, com o botão “Confirmar”.
- **“Não sei”:** orienta sobre ingresso, vínculo anterior e migração, e mostra o líquido nos dois regimes.
- **Funpresp:** o resultado lembra quando ela não está incluída.
- **Também informam o regime:** PDF, Excel, Meus Holerites, Minha Área, comparador e exemplos dos guias.
- **Holerites salvos:** abrem com os mesmos valores e o regime como não confirmado.
- **Não muda:** fórmulas, alíquotas, normas, banco e catálogo.
- **Registro:** entrega 2 do [plano de usabilidade](src/docs/PLANO_EVOLUCAO_USABILIDADE_PJU_MPU.md#entrega-2-regime-previdenciário).
- **Testes:** `tests/pensionRegimeConfirmation.test.tsx` e `tests/navegador/regimePrevidenciario.spec.ts`.

## Campos de reais e de horas — 29/12/2026

- **Reais:** `1.234,56`, `1234,56` e `1234.56` valem R$ 1.234,56, e `1.234` vale R$ 1.234,00, em qualquer idioma do navegador. Antes, `1.234,56` podia virar R$ 1,23.
- **Horas:** `1:30`, `1h30`, `1,5` e `1.5` valem 1h30. `130` continua 130 horas, com pedido de conferência.
- **Leitura visível:** o campo mostra “Entendido: 1h30” ou “Entendido: R$ 1.234,56”.
- **Entrada inválida:** `1:75` fica no campo com pedido de correção, fora do cálculo. Fechar o painel, trocar de etapa, salvar ou exportar leva de volta ao campo.
- **Percentuais e quantidades com casas decimais:** `12,5` não vira mais 125 em navegador em inglês.
- **Férias e 13º, valores manuais:** o campo não preenche mais a partir dos centavos. `150000` passa a valer R$ 150.000,00.
- **Horas em substituição de função:** o recálculo não engole mais teclas.
- **Não muda:** fórmulas, alíquotas, normas, banco, limites de horas de cada órgão e holerites salvos.
- **Registro:** entrega 1 do [plano de usabilidade](src/docs/PLANO_EVOLUCAO_USABILIDADE_PJU_MPU.md#entrega-1-campos-de-reais-e-de-horas).
- **Testes:** `tests/localizedNumber.test.tsx` e `tests/navegador/camposDeReaisEHoras.spec.ts`.

## Testes dos líquidos de referência e em navegador — 29/12/2026

- **Líquidos fixados:** Técnico A1 e C13 e Analista A1 e C13 na Justiça do Trabalho, dezembro de 2026, nos dois regimes previdenciários.
- **Navegador:** primeiro teste do tipo no projeto, em português, no computador e no celular. Roda em cada PR.
- **Não muda:** cálculo, telas, banco e holerites salvos.
- **Registro:** entrega 0 do [plano de usabilidade](src/docs/PLANO_EVOLUCAO_USABILIDADE_PJU_MPU.md#entrega-0-preparação).
- **Testes:** `tests/tstNetBaseline.test.ts` e `tests/navegador/liquidoReferencia.spec.ts`.

## Página inicial explica a escolha do órgão — 29/12/2026

- **Lista de órgãos:** o texto de apoio diz que a tabela salarial do PJU é uma só e que algumas verbas seguem regras de cada ramo.
- **Botão:** “Simular salário” passa a “Escolher” em cada linha.
- **Dúvidas frequentes:** nova pergunta sobre por que escolher o órgão.
- **Não muda:** cálculo, endereços e holerites salvos.

## Simulador do STF em beta — 29/12/2026

- **Alcance:** servidores do STF, com linha própria na página inicial. Em beta: falta conferir com contracheques reais.
- **GAACTA** (Resolução STF nº 919/2026): 15%, 17%, 20% ou 22,5%, conforme o CJ, desde setembro de 2026. Só o CJ-3 responde se chefia gabinete. A verba conta no teto do funcionalismo, junto com periculosidade, insalubridade e substituição, e o card mostra o corte. Horas extras e adicional noturno ficam fora dessa conta, com aviso. Agosto só tem aviso.
- **Diárias** (Instruções Normativas STF nº 291/2024 e 314/2025): R$ 1.081,87 para todo servidor, adicional de R$ 95,00 por cidade de destino, com campo próprio, e viagem ao exterior em dólar. O limite por diária é de R$ 1.164,45 desde 02/2026 e de R$ 1.116,82 antes, visto nos pagamentos. Para quem acompanha ministro, vale também em cada dia.
- **Horas extras** (Instrução Normativa STF nº 292/2024): divisor 200, com opções de 150 e 100, e recesso com 100%.
- **Outras verbas:** GECC (nº 254/2021), insalubridade do cedido sem o limite do C13 (nº 306/2024), periculosidade, substituição por 30 e adicional noturno com divisor 200, com avisos. O alerta de GAS com periculosidade diz “pode ser vedada”, e os cards avisam da proporção no trabalho híbrido.
- **Desligadas:** indenização de transporte, licença compensatória e penosidade.
- **Página inicial:** o CNJ fica em linha própria, na Regra geral, e entrou na lista usada quando o banco está fora do ar.
- **Banco:** `20261230310000_stf_beta.sql` abre a ficha `stf` e registra 10 normas em `/admin/normas`. Aplicada em produção em 29/12/2026 (versão 20261229042237) e conferida no site, no computador e no celular.
- **Não muda:** cálculo dos outros órgãos e holerites salvos.
- **Normas e pendências:** [levantamento](src/docs/stf/LEVANTAMENTO.md).
- **Testes:** `tests/stfCalculator.test.ts` e `tests/occupationalPay.test.ts`.

## Alerta de GAE ou GAS com periculosidade — 29/12/2026

- **Alerta nos dois cards**, em todas as calculadoras com GAE ou GAS. Vale para o card de Periculosidade e para rubrica manual com esse nome. Não bloqueia nem muda o cálculo.
- **GAS no Judiciário:** vedação, conforme decisão do CJF (Processo nº 0000881-13.2019.4.90.8000, de 05/08/2019) e, no STJ, a Instrução Normativa STJ/GP nº 6/2026, art. 9º, § 4º.
- **GAE e GAS do MPU:** o alerta diz que a soma “pode ser vedada”, porque nenhuma norma expressa foi encontrada.
- **Fontes e pendências:** [Periculosidade](src/docs/regras/PERICULOSIDADE.md#com-gae-ou-gas).
- **Testes:** `tests/dangerPayCumulation.test.tsx`.

## Simulador do STJ em beta — 29/12/2026

- **Alcance:** servidores do STJ, com linha própria na página inicial. Em beta: falta conferir com contracheques reais.
- **GAACTA** (Resolução STJ/GP nº 30/2026, com a nº 81/2026): 15% de junho a agosto de 2026. Desde setembro, 15%, 17%, 20% ou 22,5%, conforme o CJ. Só o CJ-3 responde se chefia gabinete. A base para no teto do funcionalismo.
- **Diárias** (Resolução STJ nº 1/2015; Portaria STJ/GDG nº 358/2025): R$ 927,32 para todo servidor, adicional de R$ 102,00 e limite de R$ 1.153,37 por diária no total da viagem. A regra fechou com 214 dos 218 pagamentos conferidos.
- **Horas extras** (Resolução STJ nº 41/2012, art. 13): divisor 175 e aviso de 44 horas por mês. O recesso entra com 100%, com aviso.
- **Outras verbas:** GECC (Resolução STJ/GP nº 22/2022), insalubridade e periculosidade (Instrução Normativa STJ/GP nº 6/2026), substituição por 30 e adicional noturno com divisor 175, com avisos.
- **Desligadas:** indenização de transporte, sem valor atual encontrado, e licença compensatória de 07/2025 a 05/2026.
- **Banco:** `20261230300000_stj_beta.sql` abre a ficha `stj` e registra 12 normas em `/admin/normas`. Aplicada em produção em 29/12/2026 (versão 20261229014228).
- **Não muda:** cálculo dos outros órgãos e holerites salvos.
- **Normas e pendências:** [levantamento](src/docs/stj/LEVANTAMENTO.md).
- **Testes:** `tests/stjCalculator.test.ts`.

## Simulador do TJDFT em beta — 28/12/2026

- **Alcance:** servidores do TJDFT, com linha própria na página inicial. Em beta: falta conferir com contracheques reais.
- **Diárias** (Portaria GPR nº 2.452/2019): limite de R$ 1.153,71 no total da viagem, já com os descontos, e viagem ao exterior em dólar. A regra fechou com 89 dos 91 pagamentos publicados em 2025 e 2026.
- **GAACTA** (Resolução do Pleno nº 7/2026, arts. 2º a 5º, desde 04/2026): 10%, que a pessoa pode reduzir. Vale também sem CJ. Para cedido, só sobre o CJ ou a FC.
- **Horas extras e recesso** (Portaria GPR nº 3.010/2022, art. 8º; Portaria Conjunta nº 75/2026, art. 14): divisor 200 e opção de 175 no recesso para quem não tem função.
- **Indenização de transporte** (Resolução nº 5/1992, art. 3º; Portarias Conjuntas nº 41 e 84/2025): valor mensal menos 1/30 por dia não trabalhado, de 05/2025 a 12/2026.
- **Outras verbas:** GECC com tabela em reais (Portaria GPR nº 2.313/2018), insalubridade e periculosidade (Portaria GPR nº 1.783/2014), substituição por 30 e adicional noturno, com avisos.
- **Banco:** `20261230290000_tjdft_beta.sql` abre a ficha `tjdft` e registra 11 normas em `/admin/normas`. Aplicada em produção em 28/12/2026 e conferida no site, no computador e no celular.
- **Não muda:** cálculo dos outros órgãos e holerites salvos.
- **Normas e pendências:** [levantamento](src/docs/tjdft/LEVANTAMENTO.md).
- **Testes:** `tests/tjdftCalculator.test.ts`.

## Hora extra do servidor cedido à JMU — 28/12/2026

- **Base:** desde 09/2026, soma a remuneração do órgão de origem à FC ou aos 65% do CJ (Resolução STM nº 374/2025, art. 7º, § 5º, incluído pela Resolução STM nº 399/2026).
- **Tela:** quando a origem paga a remuneração, o card de horas extras pede o valor. Ele entra só na base das horas extras.
- **Holerites salvos:** mantêm o resultado. Ao recalcular um holerite de cedido com horas extras desde 09/2026, falta informar esse valor.
- **Falta confirmar:** o caso do cedido que recebe o CJ integral. O cálculo segue só com o CJ.
- **Banco:** `20261230280000_jmu_ceded_overtime_base.sql` cadastra a regra na JMU e atualiza a ficha da Resolução STM nº 399/2026. Aplicada em produção em 28/12/2026 e conferida no site.
- **Não muda:** servidor de carreira, cedido com origem paga pelo Judiciário e outros órgãos.
- **Testes:** `tests/overtimeFederal.test.ts` e `tests/gaacta.test.ts`.

## Pendências de normas do PJU — 28/12/2026

- **Licença compensatória do CJF, de 01/2026 a 05/2026:** o limite de quatro dias inteiros por mês passa a valer também para servidor de carreira (Resoluções CJF nº 965 e 971/2025, art. 3º). Fora de CJ-2 a CJ-4, o card só avisa. Holerite salvo com mais de quatro dias mantém o resultado, mas pede ajuste ao recalcular.
- **Ajuda dos cards:** a licença de Bagé conta os afastamentos com remuneração mantida (Resolução STM nº 366/2025, art. 7º). A GAACTA do CJF segue nos afastamentos de efetivo exercício, menos na licença para capacitação (Resoluções CJF nº 1.001 e 1.006/2026, art. 5º).
- **Horas extras da JMU:** o limite de 50 horas no recesso está no § 3º do art. 6º da Resolução STM nº 374/2025, e não no § 1º. O limite não muda.
- **Funpresp:** a prévia da contribuição passa a considerar insalubridade e raios X quando a pessoa marca a inclusão.
- **Banco:** `20261230270000_pju_normative_followups.sql` corrige a citação do recesso, atualiza 13 fichas de `/admin/normas` e cadastra a Resolução STM nº 399/2026. Aplicada em produção em 28/12/2026.
- **Testes:** `tests/compensatoryLeave.test.ts`, `tests/gaacta.test.ts` e `tests/hardshipPay.test.tsx`.

## Notas da GAACTA na Justiça do Trabalho — 28/12/2026

- **Percentual conferido:** segue em 15% para CJ-1 a CJ-4. O Ato TST nº 661/2026 tratou de 13º, afastamentos e cedidos (arts. 4º e 5º da Resolução Administrativa nº 2.921/2026).
- **Notas do card:** passam a dizer o que vale no TST e o que vale nos TRTs. Trabalho presencial e 15% só sobre o CJ são regras dos TRTs.
- **Banco:** `20261230260000_labor_court_gaacta_notes.sql` troca as notas e registra em `/admin/normas` os Atos TST nº 661 e CSJT nº 151, 153 e 154, e a Resolução Administrativa nº 3.032. Aplicada em produção em 28/12/2026 e conferida no site.
- **Fora do cálculo:** GAACTA de servidor de folha dos TRTs sem CJ, de 01/12/2026 a 31/05/2027 (Atos CSJT nº 151 e 153). Entra como crédito avulso.
- **Não muda:** cálculo e holerites salvos.
- **Testes:** `tests/laborCourtCalculator.test.ts`.

## Simulador da Justiça Eleitoral em beta — 28/12/2026

- **Alcance:** TSE e 27 TREs, com as normas do TSE. Em beta: falta conferir com contracheques reais.
- **Diárias:** valor único para todo servidor, redução em cidade de até 200 mil habitantes, viagem ao exterior e adicional que completa o limite de R$ 1.153,37. As contas batem com pagamentos publicados pelo TSE em 2026.
- **GAACTA:** o card pergunta onde a pessoa ocupa o cargo. São 15% nos TREs e de 15% a 22,5% no TSE, conforme o CJ.
- **Outras verbas:** horas extras com divisor 200 e aviso de 60 horas por mês, GECC com tabela própria, adicional noturno pela Lei nº 8.112/1990 e substituição por 30, com avisos.
- **Fora do cálculo:** reembolso por mandado e adicional por destino a mais. Entram como crédito avulso.
- **Banco:** `20261230250000_electoral_courts_beta.sql` abre a ficha `tse` e registra 12 normas em `/admin/normas`. Aplicada em produção em 28/12/2026 e conferida no site, no computador e no celular.
- **Não muda:** cálculo dos outros órgãos e holerites salvos.
- **Normas e pendências:** [levantamento](src/docs/justica-eleitoral/LEVANTAMENTO.md).
- **Testes:** `tests/electoralCourtCalculator.test.ts`.

## Levantamento das normas da Justiça Eleitoral — 28/12/2026

- **Documento:** [normas e pendências do TSE e dos TREs](src/docs/justica-eleitoral/LEVANTAMENTO.md), etapa 1 da entrega 4b.
- **Não muda:** cálculo, telas, banco e holerites salvos. A programação espera a aprovação do levantamento.

## Visual do card de Diárias no padrão dos demais — 28/12/2026

- **Resultado:** "Como chegamos ao valor" e "Você recebe" dão lugar à linha "Total das diárias" e a "Ver detalhamento do cálculo", como nos demais cards. As normas ficam no detalhamento.
- **Tipografia:** títulos, opções e links usam os mesmos tamanhos, pesos e cores dos demais cards.
- **Auxílios:** o desconto vira a seção recolhida "Desconto dos auxílios".
- **Não muda:** cálculo, dados e holerites salvos.

## Card de Diárias em uma tela — 28/12/2026

- **Tela única:** o card de Diárias deixa de ter "Personalizar cálculo". Viagem, adicional, benefícios fornecidos, situações especiais e a conta aparecem na mesma tela, na viagem nacional e na internacional, sem pergunta repetida.
- **Lançamento por quantidade:** os dias úteis ficam ao lado da quantidade. Antes ficavam em "Personalizar cálculo", e o total saía maior, sem o desconto dos auxílios.
- **Benefícios fornecidos:** só aparece o que reduz a diária no órgão, com o percentual.
- **Justiça Federal:** só a hospedagem fornecida reduz a diária (Resolução CJF nº 340/2015, art. 6º, II, "c"). O cadastro reduzia 25% por alimentação e 25% por transporte, sem previsão na norma. Vale para qualquer competência. Quem marcou essas opções em holerite salvo verá a diária maior ao recalcular.
- **Banco:** `20261230240000_dailies_card.sql` corrige os percentuais da Justiça Federal, coloca dois avisos do exterior junto do campo e atualiza a ficha da Resolução em `/admin/normas`. Aplicada em produção em 28/12/2026 e conferida no site nos quatro órgãos.
- **Não muda:** o motor de cálculo e os dados dos holerites salvos.

## Diárias internacionais — 28/12/2026

- **Tela:** o card de Diárias ganha a escolha entre viagem nacional e internacional na JMU, na Justiça Federal, na Justiça do Trabalho e no MPU. A Regra geral do PJU não tem a opção.
- **Cálculo:** dias no exterior pela tabela em dólar do órgão, com a cotação que a pessoa informar. Sem cotação, só aparece o dólar. O pernoite no Brasil é somado pela regra nacional.
- **Regras:** diária inteira na volta e sem o limite da LDO, que vale no território nacional. O adicional é em dólar na JMU e em reais na Justiça Federal; na Justiça do Trabalho e no MPU não entra, com aviso.
- **Banco:** `20261230230000_dailies_abroad.sql` acrescenta `dailies_rules.abroad` em quatro órgãos e registra as normas em `/admin/normas`. Aplicada em produção em 28/12/2026 e conferida no site nos quatro órgãos.
- **Normas:** Ato Normativo STM nº 799/2024 (art. 11 e Anexo II), Resolução CJF nº 340/2015 (arts. 7º e 8º), Portaria CJF nº 315/2026, Resolução CSJT nº 124/2013 (arts. 17 a 20) e Portaria PGR/MPU nº 41/2014 (arts. 17 a 19). Vale para qualquer competência da folha, como nas diárias nacionais.
- **Não muda:** diárias nacionais e holerites salvos.
- **A conferir:** moeda da indenização por trecho do MPU e desconto dos auxílios no exterior na JMU. Ver [Diárias](src/docs/regras/DIARIAS.md#viagem-internacional).
- **Testes:** `tests/dailiesAbroad.test.tsx`, `tests/laborCourtCalculator.test.ts`.

## Diária do analista com função comissionada na Justiça Federal — 28/12/2026

- **Correção:** o analista com FC passa a receber a diária do cargo, R$ 850,04. Antes o site usava a da função, R$ 695,49.
- **Regra:** na carreira, a FC não muda a diária do cargo. O cargo em comissão continua com R$ 850,04. Quem vem de fora da carreira com FC continua com R$ 695,49.
- **Não muda:** técnico, auxiliar e os outros órgãos. Sem migration.
- **Norma:** Portaria CJF nº 315/2026, art. 1º, e Resolução CJF nº 340/2015, art. 10. Elas não tratam do analista com FC. Ver [Diárias](src/docs/regras/DIARIAS.md).
- **Testes:** `tests/cjfDailiesByCareer.test.ts`, `tests/dailiesPju.test.ts`.

## Simulador da Justiça do Trabalho, em beta — 28/12/2026

- **Banco:** `20261230220000_labor_courts_beta.sql` cadastra as normas do CSJT na ficha `tst`, abre o simulador em beta e registra os atos em `/admin/normas`. Aplicada em produção em 28/12/2026 (versão 20261228162237).
- **Alcance:** TST, CSJT e os 24 TRTs. A linha da home passa de "Regra geral do PJU" para "Regras próprias, em beta".
- **Cálculo:** horas extras (divisor 200), adicional noturno, GAACTA, indenização de transporte, diárias, GECC e GAS na previdência.
- **Diárias:** reduções por destino e por duração, limite conferido por dia, com metade na meia diária, e autoridade assistida pela tabela do órgão. Tudo por cadastro.
- **Tela:** avisos do TST nas diárias e dos TRTs na GAACTA. Nas etapas do simulador, órgão em beta mostra "Regras próprias, em beta" no lugar de "Regras validadas". O MPU não mostra esse quadro.
- **Não muda:** cálculo da JMU, da Justiça Federal, da Regra geral e do MPU.
- **A conferir:** contracheques de dois TRTs e os pontos de `src/docs/justica-do-trabalho/LEVANTAMENTO.md`.
- **Testes:** `tests/laborCourtCalculator.test.ts`, `tests/homeWorkplaces.test.tsx`, `tests/orgCatalogAndCapabilities.test.ts`.
## Vercel publica só a main — 28/12/2026

- **Vercel:** branches e PRs deixam de gerar prévia. A conta atingiu o limite de 100 publicações por dia, e a maior parte eram prévias sem uso.
- **Checagem:** "Padrão dos módulos da calculadora" passa a montar o site, o que antes só a prévia fazia antes do merge.
- **Não muda:** cada merge na `main` continua publicando o site.
- **Regra:** seção 15 do [PROJECT_RULES.md](PROJECT_RULES.md).
- **Testes:** `scripts/test-p2-security.mjs`.

## Tributação em um só lugar nos cinco cards — 28/12/2026

- **Tela:** "Personalizar cálculo" de horas extras, adicional noturno, insalubridade, periculosidade e penosidade volta a escolher só as verbas da base. IR, PSS e Funpresp ficam apenas em "Ajustar tributação".
- **Motivo:** a caixa de IR por verba, incluída no mesmo dia, repetia a decisão em dois lugares. O adicional pago é uma parcela única.
- **Cálculo:** simulação salva com IR retirado de alguma verba nesses cards volta a ter IR sobre o valor inteiro. As demais não mudam. Sem mudança no banco.
- **Não muda:** 13º e férias continuam com IR e previdência por verba.
- **Regra:** [Composição da base](src/docs/regras/HORAS_EXTRAS.md#composição-da-base).
- **Testes:** `tests/overtimeFederal.test.ts`.

## IR por verba nos demais cards — 28/12/2026

- **Tela:** "Personalizar cálculo" de horas extras, adicional noturno, insalubridade, periculosidade e penosidade mostra a caixa de IR em cada verba da base, com a marca "alterado" e o botão "Restaurar IR padrão". O card fechado avisa quais verbas estão sem IR.
- **Cálculo:** a parte da verba no valor pago sai da base do IR, mensal ou de RRA. O bruto, o INSS e a Funpresp não mudam.
- **Previdência:** sem caixa por verba, porque essas parcelas ficam fora do PSS.
- **Fora desta entrega:** cards sem composição por verba, como substituição, GECC, diárias e auxílios, e as licenças compensatórias, já pagas sem IR e sem previdência.
- **Não muda:** simulações sem ajuste. Sem mudança no banco.
- **Situação:** retirado no mesmo dia, conforme a entrada acima.

## Previdência da GAE/GAS no 13º do PJU — 28/12/2026

- **Banco:** `20261230210000_pju_gratification_pension_option.sql` troca só a verba GAE/GAS do cadastro do PJU. Aplicada em produção em 28/12/2026 (versão 20261228145140), depois de publicar o código.
- **Cálculo:** no regime sem teto, o 13º cobrava previdência sobre a GAE/GAS mesmo com a opção desmarcada. Passa a seguir a opção da folha mensal.
- **Exemplo:** Técnico C13, GAS de 35%, sem adicional de qualificação, 2026. A previdência do 13º cai R$ 308,63.
- **GAE:** continua cobrada, porque a opção já vem marcada.
- **Tela:** o card avisa que a escolha vale para o 13º e que, na Justiça do Trabalho, a GAS entra na base de quem ingressou depois de 31/12/2003 (Resolução CSJT nº 315/2021, art. 48).
- **Não muda:** regime com teto, comissionado sem vínculo efetivo, férias e MPU.
- **A conferir:** acórdão do CJF de 14/12/2026 sobre a GAS, conhecido só por notícias sindicais, e norma vigente da JMU.
- **Testes:** `tests/fixedRulesMigration.test.ts`, `tests/thirteenthLedger.test.ts`, `supabase/tests/baseline_install.sql`.

## IR e previdência por verba no 13º e nas férias do MPU — 28/12/2026

- **Banco:** `20261230200000_mpu_credit_incidence_rules.sql` cadastra em `power_config` do MPU a incidência de 11 verbas. Aplicada em produção em 28/12/2026 (versão 20261228143823), depois de publicar o código.
- **Tela:** com o cadastro, "Personalizar cálculo" do 13º e das férias mostra IR e previdência por verba também no MPU.
- **Rótulos:** o 13º, as férias e a pensão alimentícia usam os nomes do órgão. No MPU, FC/CC e GAS/Perícia/Projeto, no lugar de FC/CJ e GAE/GAS.
- **13º com GAS no MPU:** a previdência passa a seguir a opção da folha mensal, como manda a Portaria PGR/MPU nº 61/2016, art. 25. Antes o 13º cobrava sempre no regime sem teto.
- **Perícia e Projeto:** não entram na previdência e começam desmarcadas no 13º e no terço de férias (Portarias PGR/MPU nº 90/2019, art. 13, e nº 346/2025, art. 17).
- **Troca de órgão:** Perícia, Projeto e GAS de pesquisa saem, com aviso, quando o novo órgão não tem essas gratificações.
- **Normas do MPU:** Plan-Assiste, auxílio-moradia, GECC e diárias conferem com os textos em vigor. O guia do MPU e as regras apontam para a versão compilada da Portaria nº 61/2016; o link antigo estava quebrado.
- **Não muda:** o cálculo do PJU e as demais verbas do MPU. O teste compara o cálculo com e sem o cadastro, em dois regimes e nos dois fluxos do 13º.
- **Pendências para o MPU sair do beta:** `src/docs/mpu/PENDENCIAS_HOMOLOGACAO.md`.
- **Testes:** `tests/mpuCalculator.test.ts`, `tests/gratificationCard.test.tsx`, `tests/thirteenthCard.test.tsx`, `supabase/tests/baseline_install.sql`.

## Migration que arquiva os órgãos fora do PJU e do MPU — 28/12/2026

- **Banco:** `20261230190000_archive_orgs_outside_pju_mpu.sql` aceita o estado `archived`, tira os arquivados do catálogo público e arquiva 35 órgãos. Aplicada em produção em 28/12/2026 (versão 20261228141216), depois de publicar o código.
- **Fichas:** as 35 fichas em `supabase/catalogs` passam para `archived`.
- **Volta:** o comando fica no início da migration e é testado.
- **Teste do cadastro do TJSP:** voltou a passar. Ele falhava desde as migrations do PJU de 28/12, porque comparava também órgãos alterados depois.
- **Não muda:** nenhum cálculo, configuração ou ficha normativa.
- **Testes:** `scripts/test-clean-migrations.mjs`, `supabase/tests/baseline_install.sql`, `scripts/test-catalog-pipeline.mjs`, `scripts/test-tjsp-config.mjs`, `tests/careerComparison.test.ts`.

## Estado `archived` e textos do PJU e do MPU — 28/12/2026

- **Arquivamento:** o código passa a entender o estado `archived`. O órgão sai do catálogo e do comparador, o cálculo é recusado e o endereço do simulador avisa que ele foi encerrado. O painel mantém o órgão, com o rótulo "Arquivado". Nenhum órgão muda de estado nesta entrega: isso depende da migration da entrega 2a.
- **Guias e tabelas:** saem do site e do sitemap os guias do TJSP e da PMESP e a tabela do TJSP, guardados em `src/content/arquivo`. Os endereços redirecionam para `/guias` e `/tabelas`. O guia do teto trata só do limite federal.
- **Textos:** "Quem somos", Comparar, Guias, `metadata.json` e README citam o PJU e o MPU. O menu e o rodapé ganham "Tabelas". Abaixo de 1280 px, o menu fica no botão, porque o novo item não cabe na barra.
- **Celular:** os títulos de Guias, Tabelas e Comparar apareciam em tamanho de texto comum.
- **Não muda:** nenhum cálculo e nada no banco.
- **Testes:** `tests/orgCatalogAndCapabilities.test.ts`, `tests/stateCivilContent.test.tsx`, `tests/listings.test.ts`, `scripts/test-content.mjs`.

## Nova home do PJU e do MPU — 28/12/2026

- **Home:** a busca "Onde você trabalha?" e a lista por ramo levam ao simulador que atende cada órgão, com a situação vinda do catálogo. TJSP, PMESP e os órgãos "em breve" do Executivo e do Legislativo saem da página; os endereços dos simuladores continuam funcionando.
- **Busca:** compara com o início das palavras. "INSS" não traz mais "Inspetor".
- **Guia do MPU:** o endereço existia no sitemap, mas abria "Guia não encontrado". Agora abre, e um teste confere o registro de guias e tabelas.
- **Medição de acesso:** Vercel Web Analytics nas páginas públicas, sem cookies e sem os parâmetros do endereço. Minha Área e painel ficam fora. A página de Privacidade explica.
- **Regra:** `PROJECT_RULES.md` registra o escopo PJU e MPU.
- **Não muda:** nenhum cálculo e nada no banco.
- **Testes:** `tests/homeWorkplaces.test.tsx`, `tests/orgCatalogAndCapabilities.test.ts`, `scripts/test-content.mjs`.

## Plano de foco no PJU e no MPU — 28/12/2026

- **Proposta:** [plano](src/docs/PLANO_FOCO_PJU_MPU_2026-12-28.md) para atender só o PJU e o MPU, com nova home, arquivamento dos demais órgãos e ordem de evolução.
- **Não muda:** nada no site nem nos cálculos até a aprovação.

## IR por verba no card de férias — 28/12/2026

- **Personalizar cálculo:** nos órgãos do Judiciário, cada verba do terço mostra o IR, já no padrão do órgão, com marca "alterado", aviso no card fechado e botão "Restaurar IR padrão".
- **GAACTA:** na JMU e no CJF, o card avisa que a norma deixa a verba fora do terço e que a opção serve só para simulação.
- **Valor manual:** o IR continua sobre o adicional inteiro; as caixas por verba ficam ocultas.
- **Não muda:** simulações sem alteração mantêm o resultado. O MPU entra quando tiver cadastro.
- **Testes:** `tests/vacationCard.test.tsx`, `tests/thirteenthLedger.test.ts`, `tests/pjuHubAndOrgSwitch.test.ts`.

## IR e previdência por verba no card do 13º — 28/12/2026

- **Personalizar cálculo:** nos órgãos do Judiciário, cada verba do 13º mostra IR e previdência, já no padrão do órgão. Dá para alterar só na simulação.
- **Avisos:** a verba alterada recebe a marca "alterado", e o card fechado lista as verbas alteradas.
- **Restaurar:** um botão volta IR e previdência ao padrão, sem mexer nas verbas escolhidas nem nos valores.
- **Vínculo externo:** a previdência continua sendo a informada pela pessoa.
- **Não muda:** simulações sem alteração mantêm o resultado. A previdência complementar segue as próprias regras. O MPU entra quando tiver cadastro.
- **Testes:** `tests/thirteenthCard.test.tsx`, `tests/thirteenthLedger.test.ts`.

## IR e previdência por verba no cadastro (13º e férias) — 28/12/2026

- **Cadastro:** o IR e a previdência padrão de cada verba do 13º, e o IR de cada verba do terço de férias, saem do código e vão para `credit_incidence_rules`. O Judiciário tem o padrão geral; a JMU e o CJF têm a própria regra da GAACTA no 13º.
- **Mudança de norma:** passa a ser feita no cadastro, por órgão, verba e competência.
- **Não muda:** nenhum resultado. A comparação de 77.088 cenários com a configuração de produção deu zero diferença. O MPU segue o padrão do motor até ter cadastro.
- **Banco:** migration `20261230180000_pju_credit_incidence_rules.sql`. Aplicar antes da publicação do código.
- **Próxima etapa:** controles de IR e previdência por verba no "Personalizar cálculo".
- **Testes:** `tests/thirteenthLedger.test.ts`, `tests/commissionEngine.test.ts`, `tests/fixedRulesMigration.test.ts`.

## GAACTA no 13º da JMU sem descontos — 28/12/2026

- **JMU:** a GAACTA marcada na composição do 13º deixa de pagar IR e previdência. O bruto não muda e o líquido sobe. A previdência segue o art. 4º da Resolução STM nº 397/2026; o IR é interpretação da natureza indenizatória, ainda sem conferência em contracheque.
- **Card do 13º:** explica que a folha pagou a verba em novembro de 2026, que a norma não prevê isso expressamente e que é melhor informar o valor do contracheque.
- **Não muda:** o CJF, os demais órgãos, o valor informado do contracheque e as linhas dos holerites salvos. Uma simulação da JMU com essa opção, se recalculada, usa a regra nova.
- **Testes:** `tests/thirteenthLedger.test.ts`, `tests/commissionEngine.test.ts`, `tests/thirteenthCard.test.tsx`.

## GAACTA no 13º da Justiça Federal sem descontos — 28/12/2026

- **CJF:** a GAACTA marcada na composição do 13º deixa de pagar IR e previdência. O bruto não muda e o líquido sobe. É interpretação da natureza indenizatória da verba, ainda sem conferência em contracheque.
- **Card do 13º:** explica que a GAACTA entra na base (Resoluções CJF nº 1.001 e 1.006/2026), como incluí-la e o que confirmar com o órgão pagador.
- **Não muda:** a JMU, o valor informado do contracheque e as linhas dos holerites salvos. Uma simulação do CJF com essa opção, se recalculada, usa a regra nova.
- **Testes:** `tests/thirteenthLedger.test.ts`, `tests/commissionEngine.test.ts`, `tests/thirteenthCard.test.tsx`.

## GAACTA com hora extra no CJF sem bloqueio — 28/12/2026

- **CJF:** o cálculo deixa de travar quando um ocupante de CJ sem carreira do PJU soma GAACTA e hora extra. As Resoluções CJF nº 986 e 987/2026 não vedam o acúmulo. O aviso neutro continua, e a opção de recesso, que só servia para a trava, sai.
- **JMU:** nada muda. A trava segue o art. 6º da Resolução STM nº 397/2026.
- **Teste:** `tests/commissionEngine.test.ts`.

## Textos da GAACTA na Justiça Federal — 28/12/2026

- **Normas:** o cadastro do CJF passa a citar as Resoluções CJF nº 986/2026 (Conselho) e nº 987/2026 (1º e 2º graus), no lugar da resolução do STM.
- **Horas extras:** no CJF, sai o aviso de vedação baseado na norma do STM. Entra um aviso neutro, porque as resoluções do CJF não tratam desse acúmulo. Na JMU nada muda.
- **Ajuda do card:** inclui a Resolução nº 987/2026 e informa que, nos TRFs, a data da norma para CJ-1 é janeiro de 2027, com antecipação possível.
- **Não muda:** percentual, vigência simulada e valores.
- **Banco:** migration `20261230170000_cjf_gaacta_references.sql`. **Teste:** `tests/gaacta.test.ts`.

## AQ de 2026 no Judiciário conforme a Lei nº 15.292/2025 — 28/12/2026

- **Valor de referência na Justiça Federal:** passa de 5% para 6,5% da CJ-1, como manda o Anexo X da Lei nº 11.416/2006. O VR vai de R$ 549,54 para R$ 714,40 (janeiro a junho de 2026) e de R$ 593,50 para R$ 771,55 (desde julho de 2026). Muda também as verbas que usam o AQ na base.
- **Opções novas:** graduação, certificação profissional e as somas de 0,5 a 2 VR. A ajuda do card explica quem pode usar cada uma.
- **Banco:** migration `20261230160000_pju_aq_vr_options_and_cjf_rate.sql`. O CJF deixa de ter taxa própria e herda a do Judiciário.
- **Não muda:** os demais múltiplos, conferidos com a lei, os outros órgãos e as linhas dos holerites salvos. Uma simulação do CJF recalculada passa a usar o VR correto.
- **Teste:** `tests/fixedRulesMigration.test.ts`.

## AQ de graduação só para Técnico no Judiciário — 28/12/2026

- **Correção:** até 12/2025, a opção de graduação (5%) deixa de aparecer para Analista e Auxiliar Judiciário, e o motor não paga a parcela nesses cargos. A lei só a prevê para Técnico (Lei nº 11.416/2006, art. 15, VI, incluído pela Lei nº 13.317/2016).
- **Banco:** a migration `20261230150000_aq_graduation_technicians.sql` grava o limite em cada opção (`careers`) e completa a fonte. No MPU, o mesmo limite saiu do código e foi para o cadastro. Aplicar antes da publicação do código.
- **Ajuda do card:** explica que a parcela do Técnico é paga como VPNI desde 22/12/2023 (Lei nº 14.687/2023).
- **Não muda:** os demais percentuais, conferidos com a lei, os valores do MPU e as linhas dos holerites salvos. Uma simulação salva de Analista ou Auxiliar com 5%, se recalculada, perde a parcela.
- **Testes:** `tests/requiredParameters.test.ts`, `tests/fixedRulesMigration.test.ts`.

## Jornadas do adicional noturno da JMU no banco — 28/12/2026

- **Opção de 40h:** a jornada de 40h semanais (divisor 200) do adicional noturno saiu do código e foi para `org_config.adicional_noturno.weekly_hours_presets` da JMU, pela migration `20261230140000_jmu_night_shift_presets.sql`. Aplicar antes da publicação do código.
- **Não muda:** as opções exibidas, a lista da hora extra e os valores calculados.
- **Teste:** `tests/nightShiftCard.test.tsx`.

## Sem valores de reserva no código federal — 28/12/2026

- **Aviso em vez de número presumido:** se faltar um parâmetro usado na folha, a calculadora diz qual é, em vez de usar um valor fixo ou zero. Vale para vencimento, função, GAJ, AQ em valor de referência, GAE/GAS, divisor da hora, adicional noturno, diárias, alimentação proporcional, transporte, moradia, faixas do IR e dedução por dependente (esta, também na PM-SP).
- **Banco:** a migration `20261230130000_pju_reserve_values.sql` cadastra as opções de AQ em percentual do PJU (Lei nº 11.416/2006, arts. 14 e 15, competências até 12/2025) em `power_config.aq_rules.percent_options` e as jornadas da hora extra em `org_config` do `pju-geral`. Aplicar antes da publicação do código.
- **Auxílio-moradia (MPU):** os dias úteis iniciais passam a vir do cadastro, hoje 22.
- **Telas e arquivos:** percentuais, limites e divisores exibidos vêm do cadastro. Sem ele, aparece “não cadastrado” ou “não informado”.
- **Não muda:** nenhum valor com o cadastro atual, em nenhuma competência, nem holerites salvos.
- **Testes:** `tests/requiredParameters.test.ts`, `tests/fixedRulesMigration.test.ts`. Na referência da PM-SP, só o caso sem tabela de IR mudou: de imposto zero para aviso.

## AQ, assessoramento e hora extra lidos do banco — 28/12/2026

- **AQ em valor de referência (PJU):** as opções e os múltiplos saem do código e passam a `power_config.aq_rules.vr_multiples` (Lei nº 15.292/2025, competências desde 01/2026).
- **Diárias em assessoramento (PJU):** os 80% e os 90% passam a `power_config.dailies_rules` (Resolução CNJ nº 73/2009, art. 6º, §§ 4º e 5º). A JMU dependia do valor fixo no código; CJF e MPU já tinham os próprios.
- **Hora extra (PJU e MPU):** os acréscimos de 50% e 100% passam a `power_config.payroll_rules.overtime_multipliers` (Lei nº 8.112/1990, art. 73, e regulamento de cada órgão).
- **Sem o cadastro:** a calculadora avisa que a verba está pendente, em vez de presumir o valor.
- **Não muda:** nenhum valor, em nenhuma competência, nem holerites salvos.
- **Banco:** migration `20261230120000_pju_mpu_fixed_rules.sql`, a aplicar antes da publicação do código.
- **Testes:** `tests/fixedRulesMigration.test.ts`, `npm run test:overtime-federal`, `npm run test:clean-install`.

## GAS de pesquisa nas férias, no 13º e na hora extra, e base personalizada da insalubridade — 28/12/2026

- **GAS de pesquisa e análise (MPU):** o terço de férias e o 13º usavam os 35% da GAS de segurança. Passam a usar os 25% configurados em `power_config.specific_gratification_rates`, como a folha mensal.
- **Hora extra por função substituída (MPU):** o limite que decide quais funções geram valor também usava 35% para a GAS de pesquisa. Passa a usar 25%, como o card de Substituição de Função.
- **Insalubridade, periculosidade e penosidade:** em **Personalizar cálculo**, a função e o AQ em valor de referência entravam como R$ 0,00. Agora usam a tabela do período. Sem personalizar, o adicional não muda.
- **Norma e competências:** Lei nº 13.316/2016, art. 17, § 2º, e Portaria PGR/MPU nº 61/2016, art. 11, em todas as competências cobertas pelo simulador do MPU. O AQ em valor de referência vale desde 01/2026 (Lei nº 15.292/2025). Nenhuma norma nem configuração muda.
- **Não muda:** holerites salvos.
- **Testes:** `npm run test:vacation`, `npm run test:thirteenth`, `npm run test:overtime-federal`, `npm run test:occupational-pay`.

## Meses de 2027 para comissionado sem vínculo e militar inativo — 28/12/2026

- **O que muda:** o comissionado federal sem vínculo efetivo e a reserva, reforma e pensão da PM-SP passam a calcular meses posteriores à última tabela do INSS, com a última publicada, como no TJSP. O resultado diz que é a tabela anterior.
- **Norma e competências:** a Portaria Interministerial MPS/MF nº 13/2026 vale de 01/2026 a 12/2026. A partir de 01/2027, o uso dela é estimativa do simulador, até a portaria de 2027 ser cadastrada em `global_config.rgps_tables`. A vigência do ato no catálogo não muda.
- **Sem mudança:** meses de 2025 e 2026, folha do cedido ou requisitado e apurações históricas.

## Todas as calculadoras mostram a vigência das tabelas — 28/12/2026

- **Resultado, PDF e Excel:** PJU/MPU e demais folhas federais, PM-SP e TJSP informam a vigência da previdência e da tabela do Imposto de Renda usadas, e dizem quando não há tabela do mês.
- **PM-SP:** sai o “Líquido não definitivo”. Os avisos passam para a lista **Avisos** do resultado.
- **Dados:** `global_config.pss_tables` ganha a vigência das faixas do RPPS da União: 01/2025 a 12/2025 (Portaria Interministerial MPS/MF nº 6/2025) e 01/2026 a 12/2026 (nº 13/2026). Migração `20261230110000_pss_tables_validity.sql`. Faixas, alíquotas e teto não mudam.
- **Cálculo:** nenhum valor muda.
- **Testes:** `tests/payrollTables.test.ts`; referência da PMESP regravada (muda só o campo das tabelas e o título do aviso na memória).

## TJSP: meses futuros abrem e o resultado mostra a vigência das tabelas — 28/12/2026

- **Tela:** os meses de 2027 entram na lista. Sem as tabelas de 2027, a conta usa a **SPPREV** (LC 1.012/2007, art. 8º; LC 1.354/2020) e o **INSS** (Portaria Interministerial MPS/MF 13/2026) de 2026.
- **Resultado:** o quadro **Tabelas usadas** informa a vigência da previdência e do Imposto de Renda, também no PDF e no Excel. Em mês sem tabela, diz que a conta usa a última publicada.
- **Rótulo:** sai o “Líquido não definitivo” do TJSP. Os avisos de regra pendente continuam na lista **Avisos** do resultado.
- **Competências afetadas:** de 01/2027 em diante. Até 12/2026, nada muda.
- **Não muda:** holerites salvos, comparador e exemplos dos guias. A vigência das normas no catálogo é a mesma.
- **Testes:** `npm run test:tjsp`, `tests/tjspDescontos.test.ts`.

## Página inicial mais curta — 28/12/2026

- **Página inicial:** saem as seções **Tudo o que compõe o seu salário, em um só lugar** e **Como seu salário é calculado**, além do botão **Como o cálculo é feito**, que levava à segunda.
- **Não muda:** nenhum cálculo nem configuração.

## TJSP: sem o quadro "Para calcular, responda" — 28/12/2026

- **Cargo:** a simulação nova já vem com o **Escrevente Técnico Judiciário**, grau A, e mostra o líquido ao abrir. A pessoa troca em **Dados básicos**.
- **Tela:** o quadro amarelo sai das etapas **Competência** e **Resultado**. A barra continua dizendo quantas respostas faltam, o resumo lateral (no computador) diz quais, e o menu marca as etapas.
- **Não muda:** nenhum cálculo nem holerite salvo.
- **Testes:** `npm run test:tjsp`.

## Contador de cargos sem os cargos em comissão do TJSP — 28/12/2026

- **Página inicial:** o contador de cargos cadastrados passa a contar só os cargos efetivos do TJSP. Os cargos em comissão continuam no simulador e no comparador.
- **Não muda:** nenhum cálculo nem configuração.
- **Testes:** `tests/careerCount.test.ts`.

## Página inicial: destaque do comparador e contador de cargos — 28/12/2026

- **Destaque:** abaixo de **Simular meu salário**, um cartão leva ao comparador de cargos (`/comparar`).
- **Contador:** junto da busca do catálogo, o número de cargos cadastrados nos simuladores disponíveis. Cada cargo de carreira conta uma vez, mesmo que vários órgãos usem a mesma tabela; na PM, conta cada posto ou graduação. Se a consulta falhar, o contador não aparece.
- **Não muda:** nenhum cálculo nem configuração.
- **Testes:** `tests/careerCount.test.ts`.

## TJSP: previdência e IAMSPE já vêm marcados — 28/12/2026

- **Tela:** a simulação nova começa com a SPPREV sobre toda a base (sem o teto do INSS) e com **Não desconta** no IAMSPE. O líquido aparece assim que o cargo é escolhido, e a etapa **Previdência e abono** diz o que veio marcado.
- **Atenção:** quem tem o limite do teto ou o desconto do IAMSPE precisa trocar a resposta. Antes, a tela esperava as duas.
- **Não muda:** as fórmulas, o motor, o comparador e os holerites salvos.
- **Testes:** `npm run test:tjsp`.

## TJSP: licença-prêmio e férias em dinheiro em Créditos Eventuais — 28/12/2026

- **Tela:** o cartão **Licença-prêmio e férias em dinheiro** sai de **Gratificações e licenças** e passa para **Créditos Eventuais**, junto do 13º e do terço de férias. A busca, o link `#licenca-premio` e o aviso de pergunta em aberto levam à nova etapa.
- **Não muda:** nenhum cálculo nem holerite salvo.
- **Testes:** `npm run test:tjsp`.

## Catálogo na página inicial — 28/12/2026

- **Página inicial (`/`):** mostra o catálogo com os simuladores disponíveis. A página "Plataforma em desenvolvimento" foi removida.
- **Endereços antigos:** `/beta-access` e `/home` levam a `/`, com parâmetros e âncora. Em `vercel.json`, o redirecionamento é temporário, para permitir voltar atrás.
- **Links internos:** menu, simulador, guias, Minha Área, Quem Somos, Privacidade e Apoiar apontam para `/` e `/#simulators`.
- **Não muda:** nenhum cálculo, status de órgão ou configuração. O cadastro de novas contas segue em beta fechado.
- **Testes:** `scripts/test-p1-security.mjs` e `npm run test:catalog-pipeline`.

## TJSP: simulador em beta, sem holerite real conferido — 27/12/2026

- **Status:** o TJSP passa de **Em breve** para **Beta**, por decisão do usuário (D-09, alternativa). Passa a abrir no catálogo, na busca, no comparador e nos exemplos do guia.
- **Aviso mais forte:** o cálculo ainda não foi conferido com holerite real. Aparece no topo da competência e do resultado, no PDF, no Excel, no comparador, no cartão do catálogo e no guia.
- **Migration:** `20261230100000_tjsp_publish_beta.sql`. Só muda o status e a descrição de quem está em preparação. Aplicada em produção com autorização do usuário, depois do código publicado (versão `20261228000628`).
- **Não muda:** nenhum cálculo, de nenhum órgão. O abate-teto continua desligado.
- **Pendente:** holerite real, exigido para o status ativo.
- **Testes:** `npm run test:tjsp`, `test:org-catalog`, `test:catalog-pipeline` e `test:compare`.

## TJSP: fichas de normas e relatório da revisão independente (fase 11, entrega 11e) — 27/12/2026

- **Fichas em `/admin/normas`:** 54 atos e 102 vínculos do TJSP, conferidos na fonte oficial, menos o Comunicado SGP nº 94/2024 e o Provimento CG nº 3/2026, não localizados. 53 Implementados, 40 A conferir e 9 que Requerem atualização.
- **Atos novos para o TJSP:** 21, entre eles a Lei nº 12.237/2006, com a revogação pela LC nº 1.273/2015, art. 4º.
- **Correções nas fichas:** início do art. 177 do Estatuto (LC nº 1.437/2025), dispositivos do Decreto nº 70.310/2025 e da Portaria nº 10.855/2026, e páginas do DEJESP.
- **Relatório:** `src/docs/tjsp/REVISAO_INDEPENDENTE.md`, com as causas, as pendências e o quadro do beta. Nenhum holerite real foi conferido.
- **Comparação final:** 177 cenários, nenhuma diferença sem explicação.
- **Pendência nova:** T-32, mandados a distância, plantão, acumulação e agrupamento nas diligências (Normas de Serviço, arts. 1.036, 1.037, 1.052 e 1.053). Não muda o líquido.
- **Migration:** `20261229110000_tjsp_normative_review.sql`. Só fichas. Mantém o que foi editado no painel. Aplicada em produção em 27/12/2026, com autorização, em cinco partes (`tjsp_normative_review_1` a `_5`).
- **Não muda:** nenhum cálculo, de nenhum órgão. O TJSP continua **Em breve**, e o abate-teto, desligado.
- **Testes:** `npm run test:tjsp`, com os quatro percentuais do AQ e os quatro comunicados de diligências.

## TJSP: correções da revisão independente (fase 11, entrega 11d) — 27/12/2026

- **Comissão e substituição:** o salário base é comparado em separado, com piso zero, e os décimos já incorporados são abatidos dele (LC nº 1.111/2010, art. 6º; tutorial da SGP).
- **Designação em substituição:** a diferença entra nos quinquênios e na sexta-parte, também na média do 13º (LC nº 1.111/2010, art. 7º; tutorial da SGP, códigos 011). A tela pergunta se é designação ou substituição eventual. Na eventual, a conta não muda.
- **AQ:** Auxiliar e Oficial de Gabinete Judiciário exigem ensino médio (LC nº 1.111/2010, Anexo VII, Subanexo 2). O Oficial de Justiça que entrou antes da exigência de curso superior pode informar graduação, com aviso (LC nº 1.273/2015, arts. 1º e 4º). A substituição segue o grau inicial, como a nomeação.
- **SPPREV:** GDAC, Pesquisador, Estenotipista e insalubridade só entram por opção (LC nº 1.012/2007, art. 8º, §§ 1º e 2º; Comunicado SGP nº 87/2025, item 7).
- **Representação:** campo para a parte incorporada e para o valor do contracheque.
- **Avisos novos, sem mudar a conta:** abono sobre a SPPREV do 13º, com opção de incluir (LC nº 1.354/2020, art. 28; Portaria TJSP nº 10.703/2025, art. 1º); antecipação do 13º com diferença de comissão ou de quem entrou no ano (Decreto nº 70.310/2025, art. 1º, I; LC nº 644/1989, art. 2º); GJ menor e RETEJ na comissão (LC nº 1.111/2010, art. 37, § 3º); abono em cargo em extinção (LC nº 1.354/2020, art. 28, § 6º, item 1; Lei nº 18.373/2025); mandados fora das diligências.
- **SP-PREVCOM:** a tela diz que a opção pelas parcelas não incorporáveis vale também para ela (Lei nº 14.653/2011, art. 29, § 2º, item 2).
- **Líquido:** mudou em 26 casos da revisão. Antes e depois em `src/docs/tjsp/revisao/DIVERGENCIAS.md`, seção 10.
- **Cenário de referência do TJSP:** Escrevente em Assistente Judiciário passa de 8.817,52 para 8.832,30.
- **Pendências:** T-23 a T-31, novas.
- **Competências:** 07 a 12/2026.
- **Migration:** `20261229100000_tjsp_revisao_corrections.sql`, aplicada em produção em 27/12/2026 com autorização do usuário. Troca só o valor antigo e cadastra a ficha da Lei nº 18.373/2025, A conferir.
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**, e o abate-teto, desligado.
- **Testes:** `tests/tjspRevisao.test.ts` e `tests/tjspRevisaoTela.test.tsx`, em `npm run test:tjsp`.

## TJSP: guia, tabela e textos de ajuda (fase 10, entrega 10b) — 27/12/2026

- **Guia:** `/guias/remuneracao-servidor-tjsp`, com parcelas, adicionais, descontos, auxílios, eventos e teto. Valores só nos blocos vivos.
- **Tabela:** `/tabelas/tjsp`, com as parcelas por cargo no grau ou nível inicial (lotação geral e gabinete), calculadas pelo motor, e o padrão por referência e grau.
- **Exemplos:** Escrevente e Oficial de Justiça. Em **Em breve**, a página avisa que o simulador está em desenvolvimento; o cálculo aparece em `beta`.
- **Ajuda:** os cartões da folha do TJSP levam ao guia; o Imposto de Renda ganhou explicação.
- **Abate-teto:** os textos dizem que é só uma estimativa e não reduz o líquido.
- **Não muda:** nenhum cálculo. O órgão continua **Em breve**. Sem migration.
- **Testes:** `tests/stateCivilContent.test.tsx`, `npm run validate:content` e `npm run test:content`.

## TJSP: busca e comparador (fase 10, entrega 10a) — 27/12/2026

- **Busca:** cargos do TJSP na Home. “Oficial de Justiça” mostra o cartão federal e o do TJSP. “Escrevente” leva ao TJSP.
- **Cargo pesquisado:** o simulador abre no cargo da tabela do órgão escolhido.
- **Comparador:** ramo próprio da folha civil estadual, com linha para cada parcela e “Não informado” nos auxílios sem dados. O TJSP **não aparece** hoje: só em `beta`.
- **Abate-teto:** continua só estimativa e não reduz o líquido.
- **Tabela do comparador:** parcela ainda não informada passa a aparecer mesmo quando nenhuma opção a preencheu, também na folha militar.
- **Não muda:** nenhum cálculo. O órgão continua **Em breve**. Sem migration.
- **Testes:** `npm run test:compare` e `npm run test:org-catalog`.

## TJSP: abate-teto desligado (fase 9) — 27/12/2026

- **Estimativa:** novo cartão em Descontos, com soma, limite, excesso, verbas de cada grupo e bases. Diz que nada é descontado. Também na memória, no PDF e no Excel.
- **Desligado:** `abate_teto_activation` com `enabled: false`. Bases, descontos, linhas e líquido ficam iguais aos de antes.
- **Limite:** R$ 41.845,49 em 12/2026, da configuração (CE/SP, art. 115, XII).
- **Verbas:** classificadas pela Resolução CNJ nº 14/2006, arts. 2º a 4º. O 13º e o terço são comparados em separado.
- **Pendentes:** abono de permanência, auxílio a filho com deficiência e diligências ficam fora da soma, com aviso (T-07, T-17 e A-13, nova).
- **Conta pronta:** com a ativação ligada em teste, o corte reduz SPPREV, IAMSPE e IRRF uma vez. Ligar exige homologação.
- **Competências:** 07 a 12/2026.
- **Migration:** `20261228140000_tjsp_abate_teto_rules.sql`, aplicada em produção em 27/12/2026, com autorização.
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**.
- **Testes:** `tests/tjspAbateTeto.test.ts`, `tests/stateCivilCalculator.test.tsx` e `tests/stateCivilHolerite.test.ts`, em `npm run test:tjsp`.

## TJSP: diligências do Oficial de Justiça (fase 8, entrega 8b) — 27/12/2026

- **Quadro próprio:** valor recebido, ou cotas da justiça gratuita, antecipação e mandados pagos (NSCGJ, Tomo I, arts. 1.040, 1.045 e 1.046; Comunicado CG nº 385/2026).
- **Mandado pago:** 3 UFESPs com deslocamento e 1 sem, 95% ao Oficial. A data do depósito da guia define a UFESP.
- **Fora da folha:** não muda líquido, SPPREV, IAMSPE nem IRRF.
- **Comunicados cadastrados:** CG nº 243, 407, 774 e 960/2026 (cumprimento em 02, 04, 08 e 10/2026). Nos outros meses, só o valor informado.
- **Pendência:** T-19, com aviso.
- **Competências:** 07 a 12/2026.
- **Migration:** `20261228130000_tjsp_warrant_notices.sql`, aplicada em produção em 27/12/2026, com autorização.
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**.
- **Testes:** `tests/tjspDiligencias.test.ts` e `tests/stateCivilCalculator.test.tsx`, em `npm run test:tjsp`.

## TJSP: auxílios (fase 8, entrega 8a) — 27/12/2026

- **Auxílios:** alimentação por dia trabalhado, transporte por dia presencial, saúde pela idade, creche-escola e filho com deficiência por filho (Regulamento Interno, arts. 118 a 127; Portarias TJSP nº 10.823, 10.841, 10.854 e 10.855/2026). Todos os valores vêm da configuração.
- **Créditos isentos:** não mudam SPPREV, INSS, IAMSPE nem IRRF. Os nove líquidos completos da seção 10.1 do plano fecham em centavos.
- **Validação:** dias presenciais acima dos trabalhados e dias acima dos do mês são recusados. O painel confere a ordem das faixas de idade.
- **Pendências:** T-09 e T-20, com aviso.
- **Competências:** 07 a 12/2026.
- **Migration:** nenhuma. As da fase 7 foram aplicadas em produção em 27/12/2026.
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**.
- **Testes:** `tests/tjspAuxilios.test.ts` e `tests/stateCivilCalculator.test.tsx`, em `npm run test:tjsp`.

## TJSP: licença-prêmio e férias em dinheiro e pensão alimentícia (fase 7, entrega 7c) — 27/12/2026

- **Verbas em dinheiro:** licença-prêmio e férias são eventos separados: dias × remuneração do mês ÷ 30. O terço entra nas férias se ainda não foi pago (Portaria TJSP nº 10.809/2026, art. 8º).
- **Imposto delas:** nenhum quando os dias não foram gozados por necessidade do serviço. Nos outros casos, a verba soma com o mês e paga só a diferença. A pessoa responde, e sem resposta não há cálculo.
- **Pensão alimentícia:** percentual ou valor fixo, com a base em “Personalizar”. Só reduz o Imposto de Renda com decisão judicial, acordo homologado ou escritura (Lei nº 9.250/1995, art. 4º, II).
- **Pensão no 13º e no terço:** linha própria, deduzida no imposto de cada um. A antecipação do 13º sai sem pensão, e o que já foi descontado nela é abatido uma vez.
- **Pendências:** T-18 com aviso. T-22, nova, para a base da pensão. A-11 e A-12, novas, para o imposto da verba tributada e a pensão na antecipação.
- **Módulo comum:** a pensão do mês e o editor da base passam a servir às folhas militar e civil (`stateAlimonyMonth.ts`, `StateAlimonyEditor.tsx`).
- **Competências:** 07 a 12/2026.
- **Migration:** `20261228120000_tjsp_leave_cash_alimony_rules.sql`, aplicada em produção em 27/12/2026, com autorização.
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**.
- **Testes:** `tests/tjspEventos.test.ts`, `tests/stateCivilEvents.test.tsx` e `tests/stateCivilHolerite.test.ts`, em `npm run test:tjsp`.

## TJSP: terço de férias e abono de permanência (fase 7, entrega 7b) — 27/12/2026

- **Terço:** evento separado, com linhas, bases e Imposto de Renda próprios. A folha do mês não muda.
- **Períodos:** até três, com ao menos 10 dias. O terço sai inteiro no primeiro período ou proporcional a cada um, por opção (Lei nº 10.261/1968, art. 177-A; Portaria TJSP nº 10.809/2026, arts. 4º, 5º e 9º).
- **Abono:** 100% da SPPREV do mês em 2026, dentro do IAMSPE e do IRRF (LC nº 1.354/2020, art. 28; Portaria TJSP nº 10.703/2025).
- **Restrição por cargo:** os três cargos de agente só recebem com direito por regra anterior à EC nº 49/2020. A tela pede a confirmação.
- **Pendências:** terço sem SPPREV (T-13) e abono fora do 13º e do terço (T-17), com aviso e opção de trocar. A-10, nova, para o INSS sobre o terço de quem está só em comissão.
- **Avisos dos eventos:** passam a dizer a parcela a que se referem.
- **Competências:** 07 a 12/2026.
- **Migration:** `20261228110000_tjsp_vacation_permanence_rules.sql`, aplicada em produção em 27/12/2026, com autorização.
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**.
- **Testes:** `tests/tjspEventos.test.ts` e `tests/stateCivilEvents.test.tsx`, em `npm run test:tjsp`.

## TJSP: 13º salário (fase 7, entrega 7a) — 27/12/2026

- **Evento separado:** o 13º tem linhas, bases e Imposto de Renda próprios. A folha do mês não muda.
- **Antecipação:** 50% das parcelas permanentes do mês anterior, sem desconto (Decreto nº 70.310/2025, art. 1º, I; Portaria TJSP nº 10.809/2026, art. 10).
- **Acerto:** avos por mês com 15 dias ou mais, média das parcelas variáveis e, no ano completo, o maior entre a média e dezembro (LC nº 644/1989, arts. 1º a 3º).
- **Descontos:** sobre o 13º inteiro, no acerto. A antecipação já recebida é abatida uma única vez.
- **Sem suposição:** ano inteiro, meses de insalubridade e antecipação recebida são perguntas.
- **Pendências:** T-21, nova, para a SP-PREVCOM sobre o 13º (Lei nº 14.653/2011, art. 29). A-9 para a média da substituição, sem atualização para dezembro.
- **Personalizar:** composição por parcela, outras parcelas, SP-PREVCOM e bruto do demonstrativo.
- **Competências:** antecipação em 07 a 12/2026; acerto em 12/2026 ou no mês da saída.
- **Migration:** `20261228100000_tjsp_thirteenth_rules.sql`, aplicada em produção em 27/12/2026, com autorização.
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**.
- **Testes:** `tests/tjspEventos.test.ts` e `tests/stateCivilEvents.test.tsx`, em `npm run test:tjsp`.

## CI: menos minutos do GitHub Actions — 27/12/2026

- **Só no PR:** Módulos da calculadora e Security Checks não repetem mais as checagens no push para `main`.
- **Supabase:** a instalação local passa para `supabase_baseline.yml` e só roda quando o PR altera `supabase/`, o script de preparo ou o próprio workflow.
- **Não muda:** nenhum teste sai do PR. O merge continua dependendo de **Padrão dos módulos da calculadora**.

## TJSP: substituição (fase 6, entrega 6c) — 27/12/2026

- **Conta:** diferença entre a tabela do cargo substituído e a que a pessoa recebe, por dia (LC nº 1.111/2010, arts. 5º e 6º; Regulamento Interno, arts. 48 a 57).
- **Dias:** por quantidade, por períodos ou por dias avulsos, em um ou mais cargos. Cada mês usa a sua tabela.
- **Limites:** o mês inteiro paga a diferença inteira, e nenhum mês paga mais que ela. Data repetida, mês sem tabela e dia de ano anterior são recusados.
- **Bases:** IAMSPE e IRRF. SPPREV só com a opção pela base ampliada. Fora dos quinquênios e da sexta-parte (T-11). O AQ depende da resposta da pessoa.
- **Pendência nova (A-8):** o Regulamento não traz o divisor. A conta usa o cadastrado (30), sempre com aviso.
- **Cadastro:** a validação recusa divisor zero.
- **Calendário de dias:** o componente comum não passa mais da borda em telas de 360 px.
- **Competências:** 07 a 12/2026, com dias a partir de 03/2026.
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**. Sem migration.
- **Testes:** `tests/tjspSubstituicao.test.ts` e `tests/stateCivilSubstitution.test.tsx`, em `npm run test:tjsp`.

## TJSP: efetivo em cargo em comissão (fase 6, entrega 6b) — 27/12/2026

- **Conta:** as rubricas do cargo efetivo continuam, e uma rubrica própria paga a diferença até o total da classe. Valem as 25 classes, nos dois níveis (LC nº 1.111/2010; LC nº 1.217/2013, Anexo II).
- **Opção pelo cargo efetivo** (LC nº 1.111/2010, art. 6º): a conta paga só a tabela desse cargo, com aviso.
- **Previdência:** a SPPREV incide só sobre o cargo efetivo; a diferença entra com a opção pela base ampliada (Comunicado SGP nº 87/2025).
- **AQ:** sobre as duas partes, com título acima da escolaridade dos dois cargos (LC nº 1.111/2010, art. 37-A, § 1º).
- **Pendência:** a divisão entre as parcelas é estimada (T-11), com aviso no cartão e no resultado.
- **Trocas:** mudar de situação aproveita o cargo que continua existindo e tira só o incompatível, com desfazer.
- **Competências:** 07 a 12/2026.
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**. Sem migration.
- **Teste:** `tests/tjspComissao.test.ts`, em `npm run test:tjsp`.

## TJSP: adicionais e gratificações (fase 6, entrega 6a) — 27/12/2026

- **AQ:** um título acima da escolaridade do cargo, em rubricas separadas por natureza (LC nº 1.111/2010, arts. 37-A e 37-B; percentuais da LC nº 1.441/2026).
- **Tempo de serviço:** quinquênios por quantidade ou data de ingresso, sexta-parte automática e décimos por valor informado (LC nº 1.111/2010, art. 7º).
- **Gratificações:** GDAC, Pesquisador, Estenotipista e representação, só para cargo e lotação compatíveis (LC nº 1.111/2010, art. 36; LC nº 1.217/2013, art. 11), e insalubridade por grau.
- **Pendências:** T-01, T-02, T-03, T-10, T-12 e T-14 usam o padrão da configuração, com aviso no cartão e no resultado e opção para trocar. Sem norma, a tela pergunta: o AQ incide sobre a gratificação? A insalubridade é paga além da parcela da tabela?
- **Limite:** o quinquênio que se completa durante o mês entra no mês seguinte, com aviso.
- **Competências:** 07 a 12/2026.
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**. Sem migration.
- **Teste:** `tests/tjspAdicionais.test.ts`, em `npm run test:tjsp`.

## TJSP: holerite salvo, PDF e Excel (fase 5, entrega 5b) — 27/12/2026

- **Holerite salvo:** guarda respostas, linhas, memória e pendências do dia. Reabre igual mesmo se a configuração mudar. Ao editar, a tela avisa que recalculou pelas regras atuais e mostra o líquido salvo.
- **PDF e Excel:** cabeçalho com cargo, referência, grau, lotação e previdência; memória com avisos, códigos de folha e normas. O arquivo diz quando o líquido não é definitivo.
- **Troca de órgão:** o que não existe na outra folha é removido, com aviso.
- **Correção em “Limpar”:** depois de reabrir um holerite da PMESP, limpar mantinha o resultado salvo na tela. Agora o resultado também é limpo.
- **Competências:** 07 a 12/2026. Nenhuma regra de cálculo muda; a base normativa é a das entregas 4a e 4b.
- **Não muda:** holerites salvos, PDF e Excel do PJU, do MPU, da JMU, do CJF e da PMESP. O órgão continua **Em breve**. Sem migration.
- **Teste:** `tests/stateCivilHolerite.test.ts`, em `npm run test:tjsp`.

## TJSP: tela da folha básica (fase 5, entrega 5a) — 27/12/2026

- **Tela:** as mesmas 12 etapas da folha federal, com situação, cargo com busca, lotação, grau, RETEJ, SPPREV ou INSS, SP-PREVCOM, IAMSPE por idade e dependentes. Resumo ao vivo, resultado, avisos e memória com códigos de folha e normas.
- **Competências:** 07 a 12/2026. O mês sem tabela completa não é oferecido, e a tela diz o que falta.
- **Sem suposição:** cargo, limite ao teto do INSS e IAMSPE começam em aberto. Sem as respostas não há líquido.
- **Limites:** AQ, quinquênios, auxílios, 13º, férias, pensão alimentícia e outras verbas aparecem como fora da conta. Salvar, PDF e Excel ficam para a 5b.
- **Base normativa:** a mesma das entregas 4a e 4b (LC nº 1.111/2010; LC nº 1.012/2007, art. 8º; Lei nº 14.653/2011, arts. 29 e 30; Decreto-Lei nº 257/1970, art. 20; Lei nº 15.270/2025). Nenhuma regra de cálculo muda.
- **Folha militar:** a casca da tela foi para `StatePayrollShell.tsx`, comum às duas folhas. Nenhum resultado, texto ou etapa da PMESP muda.
- **Não muda:** o órgão continua **Em breve** e não abre pelo endereço normal. Sem migration.
- **Teste:** `tests/stateCivilCalculator.test.tsx`, em `npm run test:tjsp`.

## TJSP: descontos da folha básica no motor (fase 4, entrega 4b) — 27/12/2026

- **Previdência:** SPPREV por faixa, com ou sem o teto do RGPS (LC nº 1.012/2007, art. 8º; LC nº 1.354/2020); INSS de quem está só em comissão (Portaria Interministerial MPS/MF nº 13/2026); SP-PREVCOM até 7,5% do que passa do teto (Lei nº 14.653/2011, arts. 29 e 30).
- **IAMSPE:** titular, beneficiários e agregados pela idade, com a opção de não descontar (Decreto-Lei nº 257/1970, art. 20).
- **IRRF:** módulo paulista comum, com redutor (Lei nº 15.270/2025). A SP-PREVCOM deduz por inteiro até a alíquota do patrocinador (Lei nº 9.532/1997, art. 11, § 6º).
- **Competências:** 07 a 12/2026. O mês só abre com SPPREV, INSS, IRRF e teto cadastrados; em 01/2027 o motor diz que faltam a SPPREV e o INSS.
- **Pendências:** T-04 (centavos) mantém o líquido como não definitivo; T-16 orienta sobre o regime complementar.
- **Teste:** os nove líquidos “sem auxílios” do plano em centavos exatos (`npm run test:tjsp`).
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. O órgão continua **Em breve**, sem tela. Sem migration.

## TJSP: composição da folha básica no motor (fase 4, entrega 4a) — 27/12/2026

- **Motor:** a folha civil estadual calcula padrão, Gratificação Judiciária, parcela fixa, RETEJ e diferença de gabinete (LC nº 1.111/2010, arts. 35 e 37; LC nº 1.217/2013; LC nº 1.273/2015; Resolução TJSP nº 1.014/2026), das competências 07/2026 em diante. Todo número vem de `state_civil_positions`, `state_civil_payroll_rules` e `salary_bases`.
- **Pendências:** a parcela fixa e a diferença de gabinete seguem o padrão da T-08 e geram aviso.
- **Limite:** ainda sem previdência, IAMSPE e IRRF, que entram na 4b. O órgão continua **Em breve**, sem tela.
- **Teste:** 752 totais oficiais recompostos pelo motor, parcela por parcela (`npm run test:tjsp`).
- **Não muda:** nenhum resultado da PMESP nem dos outros órgãos. A busca das tabelas da competência saiu do arquivo militar para `stateRuleVersions.ts`. Sem migration.

## Módulos paulistas comuns: eventos (TJSP, fase 3, entrega 3b) — 27/12/2026

- **Extração:** avos do 13º, composição do 13º e do terço, conta da pensão alimentícia e corte do teto saem dos arquivos `military*` para `state*`. As validações, os abatimentos e os avisos da pensão continuam na folha militar. No teto, a folha informa o nome da assistência médica e a pendência citada no aviso.
- **Não muda:** nenhum resultado, aviso, texto ou holerite da PMESP, nem os outros órgãos. Sem migration.
- **Teste:** a mesma referência de 809 casos gravada antes da entrega 3a.

## Módulos paulistas comuns: base (TJSP, fase 3, entrega 3a) — 27/12/2026

- **Extração:** tempo reconhecido, UFESP e UBV, fechamento em centavos, regra por vigência e IRRF legal ou simplificado saem dos arquivos `military*` para `state*`, que a folha do TJSP também vai usar. Os nomes militares continuam valendo.
- **Não muda:** nenhum resultado, aviso, texto ou holerite da PMESP, nem os outros órgãos. Sem migration.
- **Teste:** `tests/pmSpReferencia.test.ts` compara 809 casos com a referência gravada antes da mudança e roda em `npm run test:pm-sp`.
- **Registro corrigido:** as três migrations do TJSP foram aplicadas em produção em 27/12/2026. O órgão segue em `coming_soon`.

## TJSP: cargos e regras da folha civil estadual (fase 2, entrega 2b) — 27/12/2026

- Chaves novas `state_civil_positions` e `state_civil_payroll_rules` no poder `JUDICIARIO_SP`: 26 cargos efetivos e 18 em comissão, incidências por parcela, pendências com aviso, SPPREV, IAMSPE, AQ (LC 1.441/2026, desde 06/2026), auxílios e demais parâmetros, cada um com vigência e fonte.
- Validação administrativa das duas chaves. O órgão continua `coming_soon`; nenhum cálculo foi habilitado e os outros órgãos não mudam.
- Migration `20261227102000` aplicada em produção em 27/12/2026, com autorização, como `tjsp_state_civil_payroll_rules` (versão `20261227035314`).

## TJSP: cadastro do órgão em preparação (fase 2, entrega 2a) — 27/12/2026

- **Catálogo:** o Tribunal de Justiça do Estado de São Paulo (TJSP) entra na aba Estadual como **Em breve**. O simulador não abre.
- **Configuração:** poder `JUDICIARIO_SP` com os padrões por referência e grau (LC nº 1.217/2013, Anexos I e II) e o subteto de 90,25% (Constituição, art. 37, XI), a partir de 03/2026. Nenhuma gratificação, desconto ou benefício é calculado.
- **Normas e vigências:** 32 fichas com vínculos do TJSP **A conferir**. Ato já cadastrado para outro órgão só ganha o vínculo novo.
- **Migrations:** `20261227100000` e `20261227101000`, aplicadas em produção em 27/12/2026, com autorização, como `register_tjsp_power_and_org` (versão `20261227035041`) e `tjsp_normative_catalog` (versão `20261227035148`).
- **Não muda:** nenhum cálculo nem a configuração dos outros órgãos.
- **Teste:** `npm run test:tjsp`.

## Comparador de cargos: qualificação, alimentação e descontos mais claros — 26/12/2026

- **PJU e MPU:** cada opção aceita adicional de qualificação por título e por treinamento, com o valor no cargo e no padrão escolhidos. O auxílio-alimentação entra sempre no bruto e no líquido; a linha **Líquido sem auxílio-alimentação** saiu.
- **PMESP:** cada opção aceita os dias de auxílio-alimentação e os turnos da diária de alimentação, nos limites da norma. A página informa o limite de renda do auxílio e avisa quando a opção passa dele.
- **Descontos:** a tabela separa **O que recebe**, **O que é descontado** e **O que sobra**. Desconto aparece com sinal negativo, e a diferença diz “a mais” ou “a menos”. Antes, o “+” ao lado da CBPM parecia crédito.
- **Não muda:** nenhum cálculo. A CBPM já era descontada do líquido.

## Comparador de cargos: nomes por extenso e PJU só pela regra geral — 26/12/2026

- **Nomes por extenso:** órgãos, cargos, classes, funções, gratificações e descontos. A sigla do contracheque fica entre parênteses, como em “Regime Especial de Trabalho Policial (RETP)”.
- **PJU:** só a regra geral aparece na lista, porque as normas próprias de cada tribunal não são comparadas. Link antigo com JMU ou CJF abre na regra geral.
- **Previdência:** o campo de regime usa termos simples e explica quem costuma ter o limite do teto do INSS.
- **Não muda:** nenhum cálculo.

## Comparador de cargos: carreiras diferentes, como PJU e PMESP — 26/12/2026

- **Tabela que fecha:** a PMESP mostra insalubridade, quinquênios, sexta-parte, pro labore e CBPM. Antes, parte desses valores entrava no total sem aparecer.
- **Novas escolhas na PMESP:** quinquênios, grau de insalubridade e função com pro labore. Os postos seguem a ordem e os nomes do simulador, e a opção inicial é o menor posto.
- **Auxílio-alimentação da PMESP:** aparece como “Não estimado”, no lugar de R$ 0,00. A linha **Líquido sem auxílio-alimentação** permite comparar com os órgãos federais.
- **Avisos:** o regime previdenciário vale só para os órgãos federais, e o órgão sem reajuste cadastrado até a vigência escolhida é sinalizado. O rodapé diz o que entra em cada tipo de folha.
- **Totais:** a diferença também aparece em percentual.
- **Celular:** as opções ficam lado a lado, sem rolagem para o lado.
- **Endereço da página:** guarda a comparação, para voltar do simulador ou compartilhar.
- **Não muda:** nenhuma regra de cálculo, valor oficial ou configuração.
- **Teste:** `npm run test:compare` confere a soma das linhas em todos os postos da PMESP.

## Busca da página inicial: simulador abre no cargo pesquisado — 26/12/2026

- **Agora:** ao abrir o cartão a partir da busca de um cargo (ex.: soldado, Ten Cel PM, Técnico Judiciário), o simulador já vem com ele selecionado.
- **Sem classe:** Sargento abre no 3º, Tenente no 2º e Cadete no 1º ano. Termos genéricos (Policial Militar, Praça PM, Oficial PM, Policial Judicial) não escolhem cargo.
- **Não muda:** nenhum cálculo; holerites salvos mantêm o cargo gravado.

## Busca da página inicial: siglas da PMESP — 26/12/2026

- **Agora:** as siglas dos postos e graduações (Sd PM, Al Sd PM, Cb PM, Sgt PM, Ten Cel PM etc.) também encontram a PMESP.
- **Não muda:** nenhum cálculo.

## Busca da página inicial: postos e graduações da PMESP — 26/12/2026

- **Antes:** buscar um cargo da PM (soldado, cabo, sargento etc.) não encontrava nenhum órgão.
- **Agora:** os postos e graduações encontram a PMESP e aparecem no cartão como “Cargo:”, como no PJU.
- **Não muda:** nenhum cálculo.

## PMESP: ajuda do quinquênio sobre a insalubridade — 26/12/2026

- **Texto:** a ajuda de tempo de serviço diz que a insalubridade fica fora do quinquênio por padrão e quando marcar a opção; na sexta-parte, ela já vem marcada.
- **Não muda:** nenhum cálculo.

## PMESP: sexta-parte da insalubridade em linha própria — 26/12/2026

- **Resultado e exportações:** com insalubridade na sexta-parte, ela aparece em duas linhas, como no demonstrativo de 10/2026.
- **Detalhamento:** mostra as duas contas da sexta-parte e quanto do quinquênio vem da insalubridade. O quinquênio segue em uma linha.
- **Não muda:** nenhum valor, desconto ou líquido; holerites salvos mantêm as linhas gravadas.

## PMESP: ajudas da calculadora mais completas — 26/12/2026

- **Textos:** todos os ícones de ajuda da folha militar explicam a verba, citam as normas e levam à seção do guia da PMESP e aos guias gerais relacionados.
- **Guias:** o atalho para uma seção (`#âncora`) passa a rolar a página até ela.
- **Não muda:** nenhum cálculo.

## Guia da PMESP no menu Guias — 26/12/2026

- **Novo:** `/guias/remuneracao-policia-militar-sp-pmesp`, sobre parcelas, verbas extras, descontos e inatividade.
- **Números:** vencimentos e exemplos vêm da configuração e do motor; o texto não repete valores.
- **Exemplos:** na folha militar, o desconto previdenciário aparece como SPPREV.
- **Não muda:** nenhum cálculo.

## PMESP: Bonificação por Resultados projetada depois do último ato — 26/12/2026

- **Antes:** em mês sem ato cadastrado (desde 01/2027), a BR era recusada.
- **Agora:** é calculada com as cotas e a participação mínima do último ato e a UBV vigente, com aviso de projeção e líquido **não definitivo**.
- **Norma:** LC nº 1.245/2014, arts. 8º e 9º; Decreto nº 70.482/2026, art. 1º, que fixa as cotas só do exercício de 2025. Os anos seguintes são suposição do simulador, não regra publicada.
- **Competências:** desde 01/2027. De 01 a 12/2026 nada muda, e 07 a 12/2025 continuam recusadas.
- **Configuração:** `results_bonus.projection_allowed` liga ou desliga a projeção.
- **Migração:** `20261226130000_pmesp_results_bonus_projection.sql`, aplicada em produção em 26/12/2026, antes da publicação do código. Também atualiza a ficha do decreto em Normas e vigências.

## PMESP: números das telas e das diárias vêm da configuração — 26/12/2026

- **Diária parcial:** as frações sem pernoite (20% e 40%) e do regresso (20% e 40%), com os horários, saem do motor e passam a `power_config`. Decreto nº 48.292/2003, art. 5º, § 2º, conferido no texto da Alesp.
- **Telas:** rótulos, textos de ajuda e catálogo leem da configuração os percentuais de aulas, Atividade Delegada e diárias, as cotas de BR, a ajuda de custo e os demais limites que citavam.
- **Sem valor reserva nos limites:** faltando na configuração um limite da Atividade Delegada, o prazo de crédito da DEJEM, o teto da diária de alimentação, os dias de férias ou os dias que contam um avo do 13º, o cálculo é recusado.
- **Mensagens:** deixam de repetir números fixos. A recusa da GAM não cita mais o valor projetado, que não está cadastrado.
- **Competências:** desde 07/2025. Nenhum valor, desconto ou líquido muda, e os holerites salvos não mudam.
- **Migração:** `20261226120000_pmesp_travel_daily_fractions.sql`, aplicada em produção em 26/12/2026, antes da publicação do código.

## AQ de treinamento no Judiciário: cada conjunto em centavos — 26/12/2026

- **Conta:** cada 1% do vencimento, que corresponde a um conjunto de ações de treinamento, é arredondado ao centavo antes da soma. Antes, os 2% ou 3% eram aplicados de uma vez.
- **Evidência:** holerite da JMU de 10/2025, com 3% sobre R$ 5.663,47: pagos R$ 169,89 (antes, R$ 169,90). A folha inteira passa a fechar no centavo.
- **Norma:** Lei nº 11.416/2006, art. 15, V e § 2º, redação original. O percentual, o limite e o vencimento não mudam.
- **Competências:** até 12/2025. Desde 2026, o AQ é uma fração do valor de referência e não muda.
- **Alcance:** JMU, CJF e PJU, na folha mensal e nas bases que incluem o AQ (previdência, Funpresp, 13º, férias, horas extras, adicional noturno, licença compensatória, GAACTA e adicionais ocupacionais). Só a JMU tem holerite que confirme.
- **Efeito:** no valor da rubrica, R$ 0,01 em 26 dos 39 padrões com 3% e em 22 com 2%, para mais ou para menos. Com 1%, nada muda.
- **Não muda:** o MPU e os valores gravados nos holerites salvos.
- **Migração:** nenhuma. Usa `aq_rules.treinamento_coef`, já cadastrado em `power_config`.

## Previdência federal: início das faixas como na portaria — 26/12/2026

- **Conta:** cada faixa da contribuição ao RPPS começa no limite publicado, um centavo acima do fim da anterior. O total continua arredondado ao centavo. Substitui as transições contínuas adotadas em 23/12/2026.
- **Evidência:** dois holerites da JMU. Em 10/2025, base de R$ 14.017,09: pagos R$ 1.802,23 (antes, R$ 1.802,24). Em 10/2026, base de R$ 16.222,82: pagos R$ 2.145,61 (antes, R$ 2.145,62).
- **Norma:** EC nº 103/2019, art. 11; Portarias Interministeriais MPS/MF nº 6/2025 e nº 13/2026, Anexo III. Alíquotas, faixas e bases não mudam.
- **Competências:** todas as tabelas cadastradas, desde 2025.
- **Alcance:** JMU, CJF, PJU e MPU, na folha mensal, no 13º, no abono de permanência e nas verbas que estimam a contribuição (horas extras, adicional noturno e licença compensatória). Só a JMU tem holerite que confirme.
- **Efeito:** em 76.752 folhas mensais simuladas, a contribuição cai R$ 0,01 em 29,8% e não muda nas demais; o líquido sobe R$ 0,01 em 24,8% e cai R$ 0,01 em 3,1%, porque o IRRF pode subir um centavo.
- **Não muda:** o INSS de comissionados sem vínculo, a folha da PMESP e os valores gravados nos holerites salvos.
- **Migração:** nenhuma.

## IRRF federal: meio centavo na faixa de 27,5% e meses fracionários — 26/12/2026

- **Folha mensal:** na faixa máxima sem redutor, o meio centavo exato passa a subir, como nas demais folhas. Base de R$ 4.665,40 em 05/2025: R$ 374,26, em vez de R$ 374,25. Entre todas as bases em centavos até R$ 60.000,00, só 43 mudam (de R$ 4.665,40 a R$ 5.085,40), sempre R$ 0,01. Bases maiores só mudam quando a soma da folha trazia ruído binário: auxiliar B9 com CJ2 na JMU, 03/2026, base de R$ 17.185,00, passa de R$ 3.817,14 para R$ 3.817,15.
- **Exercícios anteriores:** com número de meses fracionário e base exatamente no limite de uma faixa, a faixa escolhida passa a ser a correta. Com 16,2 meses e base de R$ 45.791,73, da tabela de 2025 até abril: R$ 689,45, em vez de R$ 689,43. A diferença, sempre a menos, chegava a R$ 0,15 em 120 meses. Com meses inteiros, nada muda.
- **Norma:** Lei nº 7.713/1988, art. 12-A; IN RFB nº 1.500/2014, arts. 36 a 40; Lei nº 9.250/1995, art. 3º-A. Alíquotas, faixas, deduções e redutor não mudam.
- **Competências:** meio centavo, desde 05/2025; meses fracionários, todas as tabelas cadastradas.
- **Alcance:** JMU, CJF, PJU e MPU. A folha da PMESP e os valores gravados nos holerites salvos não mudam. Em 76.752 folhas comparadas com a versão anterior, um líquido mudou, em R$ 0,01. A divisão informativa do IRRF entre as rubricas também pode variar R$ 0,01, sem alterar o total.
- **Fora desta correção:** arredondar a base da folha mensal antes da conta, à espera de holerite federal.
- **Migração:** nenhuma.

## Salário mínimo de 2027 — 26/12/2026

- **Valor:** R$ 1.743,00. Decreto nº 13.219/2026, art. 1º (DOU de 23/12/2026, edição extra).
- **Onde é usado:** só nas faixas do redutor de quem acumula pensão na PMESP (EC nº 103/2019, art. 24, § 2º). Quota de R$ 10.000,00 com outro benefício maior: R$ 4.137,40 em 2027; em 2026, R$ 3.917,80.
- **Competências:** 01/2027 a 12/2027. 2025 e 2026 não mudam.
- **Falta:** o teto do INSS de 2027. Até ser cadastrado, a folha de inativos e pensionistas de 2027 continua recusada, com aviso.
- **Migração:** `20261226110000_minimum_wage_2027.sql`, aplicada em produção em 26/12/2026.

## PMESP: homologação dos vínculos e códigos de padrão — 26/12/2026

- **Códigos de padrão corrigidos:** Soldado é PM 22 e Aluno-Soldado é PM 23 (estavam trocados); Cadetes do 2º, 3º e 4º CFO são PM 34, 35 e 36. LC nº 1.425/2025, Anexo IX; Lei nº 18.441/2026, Anexo III; Lei nº 18.442/2026. Só muda o código exibido.
- **Tabelas de padrões:** os 19 valores desde 07/2025 e os 19 desde 04/2026 foram conferidos um a um nos anexos, sem diferença.
- **Normas e vigências:** 9 vínculos passam a **Implementado** (CE/SP, arts. 115, XVI, 129 e 138; Lei nº 13.954/2019; Leis nº 18.152/2025, 18.385/2025, 18.441/2026 e 18.442/2026; LC nº 1.425/2025; LC nº 731/1993, arts. 3º, I, e 6º). Outros 14 continuam **A conferir**, com o motivo.
- **Dicionário de rubricas:** 13 implementadas e 31 a conferir. A DEJEM volta a **A conferir**, porque o IRRF e o teto não têm demonstrativo.
- **Códigos de folha:** 18 rubricas do dicionário com código confirmado no relatório da Secretaria da Fazenda, versão de 15/06/2018. O código da previdência (`070.184`) não consta nele.
- **Competências:** desde 07/2025. Nenhum valor, desconto ou líquido muda. O órgão continua em beta, e `abate_teto_activation` continua desligada.
- **Migração:** `20261226100000_pmesp_fase5_links_and_rank_codes.sql`, aplicada em produção em 26/12/2026, antes da publicação do código.

## PMESP: reserva designada, acumulação de benefícios e benefícios à parte — 25/12/2026

- **Reserva designada:** diária de 4,0 UBV (oficiais) ou 2,5 UBV (praças), e férias com 1/3 sobre 20 diárias. Decreto-Lei nº 260/1970, art. 26-A; Decreto nº 69.059/2024, art. 7º e Anexo II. Em 12/2026: R$ 506,84 e R$ 316,78 por dia. Entra no IRRF, com aviso; sem previdência, CBPM e 13º.
- **Acumulação:** o limite sem previdência vale uma vez para a soma dos benefícios (LC nº 1.013/2007, art. 8º, parágrafo único). A pessoa escolhe em qual holerite ele é usado primeiro, porque a norma não diz.
- **Redutor da pensão:** EC nº 103/2019, art. 24, só quando a pessoa marca. Quota de R$ 10.000,00 com outro benefício maior, em 2026: R$ 3.917,80.
- **Benefícios à parte:** auxílio-funeral (LC nº 1.013/2007, art. 6º), indenização por morte ou invalidez (Lei nº 14.984/2013; Decreto nº 59.532/2013) e salário-família (LC nº 1.013/2007, art. 4º). Só para consulta: não mudam o líquido.
- **Salário mínimo:** novo `global_config.minimum_wage`, com 2025 (Decreto nº 12.342/2024) e 2026 (Decreto nº 12.797/2025). O valor de 2027 falta cadastrar.
- **Competências:** desde 07/2025. Sem essas escolhas, nenhum valor muda. Holerites salvos reabrem com os valores gravados. `abate_teto_activation` continua desligada.
- **Migração:** `20261225100000_pmesp_fase4_group2.sql`, aplicada em produção em 26/12/2026, antes da publicação do código.

## PMESP: reserva, reforma e pensão — 25/12/2026

- **Situação funcional:** nova escolha em Dados básicos: ativa, reserva, reforma ou pensionista. As verbas só da ativa somem da tela, e o motor as recusa.
- **Proventos:** pela tabela do posto ou pelo valor do holerite. Insalubridade em 1/60 por mês (LC nº 432/1985, art. 6º). Pensão pela quota informada.
- **Descontos:** previdência de 11% sobre o que passa do teto do INSS (LC nº 1.013/2007, arts. 8º e 9º), com aviso, porque falta holerite para conferir. CBPM de 2% dos proventos e 1% da pensão (Lei nº 452/1974, arts. 31 e 32).
- **Imposto de Renda:** parcela isenta a partir de 65 anos, de R$ 1.903,98 por mês, e isenção por doença grave, só sobre proventos e pensão, no mês e no 13º (Lei nº 7.713/1988, art. 6º, XIV, XV e XXI).
- **13º:** LC nº 644/1989, art. 7º. Supõe a mesma situação o ano inteiro.
- **Casos em 12/2026, 1º Sargento com 30 anos:** reserva sem insalubridade, R$ 8.338,46; com insalubridade inteira e sem reflexo na sexta-parte, R$ 8.805,92; pensão de R$ 10.000,00, R$ 8.058,02.
- **Competências:** desde 07/2025. A folha da ativa e os holerites salvos não mudam. `abate_teto_activation` continua desligada.
- **Migração:** `20261225090000_pmesp_fase4_inactive_and_pension.sql`, aplicada em produção em 25/12/2026.

## PMESP: jeton, abono de permanência, viagem internacional, margem consignável e aviso de promoção — 25/12/2026

- **Jeton:** UBV × coeficiente do grupo, por sessão, até 9 por mês. Decreto-Lei nº 162/1969, arts. 2º e 4º; LC nº 1.080/2008, art. 43, I. Grupo D: R$ 25,34 por sessão. Entra no IRRF; previdência, CBPM, 13º, férias e teto a conferir, com aviso.
- **Abono de permanência:** só com decisão judicial ou ato de concessão, no valor da SPPREV do mês. A LC nº 1.354/2020, art. 28, não cita o militar. Soldado em 12/2026: R$ 604,58. Entra no IRRF e, pelo entendimento do TJSP, na base do 13º, do terço e da licença-prêmio, com opção de retirar.
- **Viagem internacional:** valor informado, indenizatório. Não há tabela pública.
- **Margem consignável:** cartão em Descontos com 35%, 5% e 15% da base. Decretos nº 60.435/2014, 61.750/2015, 61.948/2016 e 66.622/2022. É só um indicador: não muda o líquido.
- **Promoção a Cabo:** aviso para Soldado, com a data pelo ano de ingresso. Lei nº 18.442/2026, Disposições Transitórias, art. 4º. Diferença em 12/2026: R$ 400,38. Não muda a graduação.
- **Competências:** desde 07/2025. Sem essas verbas, o líquido é o mesmo. Holerites salvos reabrem com os valores gravados. `abate_teto_activation` continua desligada.
- **Migração:** `20261225080000_pmesp_fase3_group2.sql`, aplicada em produção em 25/12/2026.

## PMESP: ajustes conferidos em demonstrativo de 10/2026 — 25/12/2026

- **Sexta-parte (`P-01`, encerrada):** inclui a insalubridade, como a folha paga. LC nº 731/1993, art. 3º, III. O cálculo já era assim; sai a ressalva da tela.
- **CBPM no terço de férias (`P-06`):** começa sem o desconto, porque o demonstrativo não o traz. O Decreto nº 29.439/1988, art. 8º, prevê 2%: a folha avisa e `Personalizar cálculo` permite incluir. Previdência no terço: ausência confirmada.
- **Pensão por percentual:** a base começa depois de previdência e CBPM, sem descontar o IRRF. A parte sobre as férias passa a reduzir o IRRF do mês. Lei nº 9.250/1995, art. 4º, II. Vale para quem não escolheu a composição.
- **Centavos:** quinquênio, sexta-parte, CBPM e pensão por percentual são truncados, como nos demonstrativos de 01 e 10/2026. Diferença de até dois centavos nos demais cálculos.
- **Competências:** desde 07/2025.
- **Conferência:** o líquido de 10/2026 difere do pago em R$ 0,01, por causa do IRRF (conta exata de R$ 314,825). 1.500 folhas recalculadas fora do motor, sem divergência.
- **Holerites salvos:** reabrem com os valores gravados; se recalculados, usam as regras novas. Outros órgãos não mudam. `abate_teto_activation` continua desligada.
- **Migração:** `20261225070000_pmesp_payslip_2026_10_adjustments.sql`, aplicada em produção em 25/12/2026, antes da publicação do código.

## PMESP: sigla e endereço do simulador — 25/12/2026

- **Sigla:** o nome curto da Polícia Militar do Estado de São Paulo passa de PM-SP para PMESP, porque a sigla anterior se confunde com a da Prefeitura de São Paulo (PMSP).
- **Endereço:** o simulador passa a `/simulador/pmesp`. O link antigo `/simulador/pm-sp` redireciona, com os parâmetros da URL.
- **Normas e vigências:** os vínculos do órgão passam ao escopo `pmesp`, aceito também na gravação pelo painel.
- **Sem mudança:** nenhum valor ou regra de cálculo. Arquivos internos (testes, scripts, migrações antigas e a pasta `src/docs/pm-sp/`) mantêm o nome.
- **Migração:** `20261225060000_rename_pm_sp_to_pmesp.sql`, aplicada em produção em 25/12/2026, antes da publicação do código.

## PMESP: substituição, ajuda de custo e licença-prêmio em dinheiro — 25/12/2026

- **Substituição:** diferença por dia quando o substituído é Capitão ou superior. LC nº 731/1993, art. 4º; Decreto nº 39.169/1994. Entra no IRRF, na CBPM, no teto e no 13º; previdência só por opção. 1º Tenente por Capitão, 10 dias em 12/2026: R$ 385,88.
- **Ajuda de custo:** 100%, 75% ou 50% do padrão pela distância; 25% para praça em estância. Decreto nº 39.168/1994. Soldado acima de 150 km em 12/2026: R$ 2.486,11. Isenta de IRRF na remoção (Lei nº 7.713/1988, art. 6º, XX).
- **Licença-prêmio em dinheiro:** 30 dias por ano, no valor da remuneração do mês. LC nº 857/1999, art. 4º-A; Decreto nº 52.031/2007; Súmula 136 do STJ.
- **Competências:** desde 07/2025. Divisor da substituição, parcelas da licença-prêmio e incidências seguem a conferir em holerite, com aviso na folha.
- **Sem mudança:** sem essas verbas, o resultado é o mesmo. Holerites salvos reabrem com os valores gravados. `abate_teto_activation` continua desligada.
- **Pensão alimentícia:** registrado que o demonstrativo de 01/2026 desconta SPPREV e CBPM da base, e não o IRRF. O padrão da tela não mudou.
- **Migração:** `20261225050000_pm_sp_fase3_active_credits.sql`, aplicada em produção em 25/12/2026, antes da publicação do código.

## PMESP: CBPM no 13º e nas férias, bancas no IRRF e tabela do MPSP — 25/12/2026

- **CBPM no 13º (`P-05`):** 2% sobre o 13º inteiro, no acerto, menos o já descontado. LC nº 644/1989, art. 10; Decreto nº 70.310/2025, art. 1º, II. De 07 a 12/2025, em cada parcela (Decreto nº 42.564/1997, art. 3º). Só para quem contribui. Soldado em 12/2026: R$ 115,16.
- **CBPM no terço de férias (`P-06`):** 2%. Decreto nº 29.439/1988, art. 8º, e Lei nº 452/1974, Título III; competências desde 07/2025. Soldado, 30 dias: R$ 38,39. O terço continua sem previdência, agora com fundamento: LC nº 1.013/2007, arts. 7º, § 1º, item 8, e 9º.
- **Opção de retirar:** nos dois casos, `Personalizar cálculo` permite desmarcar a CBPM. O líquido segue não definitivo até haver holerite. A CBPM não reduz o IRRF, e representação não entra na base.
- **Bancas e comissões (`P-04`):** entram no IRRF do mês. Lei nº 7.713/1988, art. 3º, § 4º; competências desde 07/2025. Sem quinquênio, sexta-parte nem incorporação (Decreto nº 38.542/1994, art. 4º). Previdência, CBPM, 13º, férias e teto seguem a confirmar, com aviso.
- **Representação no MPSP (`P-02`, encerrada):** cálculo automático desde 08/2026. Resolução nº 2.351/2026-PGJ, republicada em 05/10/2026. Capitão: 59,97 UBVs, R$ 7.598,80.
- **Outros órgãos do Estado:** Alesp, TJSP, TJM e Casa Militar, por valor informado.
- **GAM da Prefeitura (`P-03`):** campo para o IRRF retido por ela. Desde 11/2026 a gratificação continua sem cálculo, por falta da tabela.
- **Conferência:** 3.000 folhas recalculadas fora do motor, sem divergência. Sem 13º, férias, bancas ou comissões, o resultado é igual ao anterior. `abate_teto_activation` continua desligada.
- **Holerites salvos:** reabrem com os valores gravados; se recalculados, usam as regras novas.
- **Migração:** `20261225040000_pm_sp_fase2_contributions_and_representation.sql`, aplicada em produção em 25/12/2026, antes da publicação do código.

## PMESP: UFESP de 2025, 2026 e 2027 conferida no Diário Oficial — 25/12/2026

- **Atos lidos:** Comunicados DICAR nº 88/2024 (R$ 37,02 em 2025), nº 88/2025 (R$ 38,42 em 2026) e nº 89/2026 (R$ 40,07 em 2027), publicados com base no art. 603 das Disposições Finais do RICMS. Encerra a pendência `P-07`.
- **Efeito:** os valores não mudam. Sai o aviso de UFESP a conferir em DEJEM, diária de alimentação, auxílio-alimentação e diária de viagem de 07 a 12/2025 e de 2027.
- **Continua a conferir:** qual mês da UFESP vale na diária de alimentação e o teto de 2027 (`P-08`), ainda sem lei publicada até o Diário Oficial de 23/12/2026.
- **Documentos:** pedidos de acesso à informação prontos, coeficientes do MPSP lidos na republicação de 05/10/2026 e incidências municipais da GAM registradas. O cálculo das duas gratificações ainda não mudou.
- **Migração:** `20261225030000_pm_sp_ufesp_official_acts.sql` (cadastro da UFESP e fichas dos três comunicados). A ordem em relação ao código não importa.

## PMESP: cartões de 13º e férias no padrão da folha federal — 25/12/2026

- **Frente do cartão:** 13º com `Receber 1ª parte` e `Receber 2ª parte (acerto)`; bruto e líquido por parcela; férias com dias, data de início e totais.
- **`Personalizar cálculo`:** composição da base com caixas de marcação, outras parcelas, valor bruto do holerite, `Cancelar` e `Aplicar ajustes`. Os campos de histórico do ano, ano incompleto, 1ª parte recebida e representação passaram para dentro dele.
- **Regras:** LC nº 644/1989, art. 1º, §§ 1º a 4º, e Decreto nº 29.439/1988, arts. 1º a 3º e 7º, I; competências desde 07/2025. Sem ajuste, os valores são os mesmos de antes.
- **Não levado da folha federal:** desconto de terço já recebido e abono de permanência.
- **Holerites salvos:** reabrem com os valores gravados. Sem migração.

## Pensão alimentícia: pergunta sobre a dedução no IR — 25/12/2026

- **Texto:** a pergunta passa a ser “Deduzir a pensão no Imposto de Renda mensal?”, com a exigência de decisão judicial, acordo homologado ou escritura pública na explicação. No percentual, o texto informa que vale também para o 13º e as férias. PMESP e servidores. Sem mudança de cálculo.

## Pensão alimentícia reduz o IRRF dos servidores (PJU e MPU) — 25/12/2026

- **Pergunta no cartão:** “Há decisão judicial, acordo homologado ou escritura pública?”. Com “Sim”, a pensão entra nas deduções do IRRF. Lei nº 9.250/1995, art. 4º, II; todas as competências com tabela cadastrada.
- **13º e férias:** no percentual, a parte sobre cada um é deduzida no imposto da própria apuração.
- **Alcance:** todos os órgãos que usam o cartão federal (JMU, CJF, demais do PJU e MPU).
- **Sem mudança:** sem resposta ou com “Não”, o cálculo é o mesmo de antes, inclusive nos holerites salvos. O desconto simplificado segue como estava em cada folha.

## PMESP: pensão alimentícia por percentual, com base personalizável — 25/12/2026

- **Cartão igual ao da folha federal:** Percentual (com atalhos) ou Valor fixo, e o botão `Personalizar cálculo` para escolher o que entra e o que se abate da base. Lançamento novo nasce em 30%.
- **13º e férias:** no percentual, a pensão também incide sobre eles, por escolha, e é deduzida no IRRF de cada apuração. Lei nº 9.250/1995, art. 4º, II; competências desde 07/2025.
- **Começam fora da base:** auxílio e diárias, rubricas avulsas. CBPM não é abatida, salvo se marcada.
- **Holerites salvos:** continuam como valor fixo. Sem migração.

## PMESP: pensão alimentícia no IRRF e UFESP do mês do serviço — 25/12/2026

Correções encontradas ao comparar a simulação com um demonstrativo real de 01/2026. O IRRF, a alimentação e o líquido passam a ser iguais aos pagos.

- **Pensão alimentícia:** novo item em Descontos, com o valor do holerite. Havendo decisão judicial, acordo homologado ou escritura pública, reduz a base do IRRF mensal. Lei nº 9.250/1995, art. 4º, II, e § 2º; competências desde 07/2025. No demonstrativo, o IRRF passa de R$ 533,48 para R$ 99,31. Sem resposta, não reduz e o líquido fica não definitivo. A parte sobre 13º e férias não é calculada, com aviso.
- **Diária de alimentação:** usa a UFESP do mês do serviço, e não do mês da folha. O campo “Mês do serviço” já vem com o mês anterior. Decreto nº 64.744/2020, art. 2º, que não diz o mês: o critério vem do demonstrativo. O valor só muda em folha de janeiro, e nela a folha avisa que o líquido não é definitivo e mostra o valor pelo outro critério.
- **UFESP de 07 a 12/2025:** R$ 37,02, a conferir no Comunicado DICAR nº 88/2024, com aviso. Também permite calcular a DEJEM feita em 2025 e paga em 2026. Folhas de 07 a 12/2025 com DEJEM, auxílio-alimentação ou diária de viagem, antes recusadas por falta da UFESP, passam a ser calculadas, com aviso.
- **Conferência por turno:** a alimentação é conferida no mês do serviço. DEJEM e alimentação de meses diferentes, os dois informados, deixam de pedir detalhe.
- **Sem mudança:** demais folhas sem pensão nem diária de alimentação (3.000 casos iguais aos da versão anterior), 13º, férias, órgãos federais e `abate_teto_activation`, que continua desligada.
- **Holerites salvos:** reabrem com os valores gravados; se recalculados, a alimentação sem o campo novo usa o mês da folha.
- **Revisão independente:** 7.501 folhas recalculadas fora do motor, sem divergência de valor, e 4.500 sem pensão nem alimentação iguais às da versão anterior. Corrigidos o aviso que faltava na virada do ano, a conferência por turno e o alerta de pensão lançada duas vezes.
- **Migração:** `20261225020000_pm_sp_alimony_meal_service_month.sql` (UFESP de 2025, regra da pensão e fichas da Lei nº 9.250/1995, do Decreto nº 64.744/2020 e do Comunicado DICAR nº 88/2024). Deve ser aplicada antes da publicação do código.

## IRRF: meio centavo arredondado para cima em todos os órgãos — 25/12/2026

- **Correção:** o imposto da tabela progressiva e o redutor passam a ser calculados em decimal exato, e o meio centavo da base também sobe. Antes, meio centavo exato podia ser arredondado para baixo. Cabo da PMESP, 06/2026, rendimento de R$ 5.372,60: R$ 138,47, em vez de R$ 138,46. Alíquotas, faixas, deduções e redutor não mudam. Lei nº 7.713/1988, art. 12-A; Lei nº 9.250/1995, art. 3º-A, incluído pela Lei nº 15.270/2025; competências de todas as tabelas cadastradas.
- **Alcance:** folha mensal, 13º, férias, comissão, rendimentos de exercícios anteriores e folha da PMESP.
- **Impacto no líquido:** no máximo R$ 0,01 por imposto. Casos simulados que mudam: folha mensal federal, 8 de 16.000; férias federais, 19 de 16.000; 13º federal, 22 de 16.000; comissão, 52 de 60.000; exercícios anteriores, 261 de 60.000; PMESP, 9 de 2.985. Em rendimento de exatamente R$ 7.000,00, o redutor sobe de R$ 46,60 para R$ 46,61.
- **Sem mudança:** linha de base federal e valores gravados nos holerites salvos.
- **Fora desta correção:** faixa máxima da folha mensal federal sem redutor, e exercícios anteriores com número de meses fracionário e base exatamente no limite de uma faixa. Registrados nas pendências de homologação.
- **Revisão independente:** 226.000 folhas comparadas com a versão anterior e 1.614.819 casos de tabela e redutor recalculados fora do motor. Corrigidos o meio centavo na base e o ruído no limite do redutor.

## PMESP: Entrega 5 — abate-teto em ensaio — 24/12/2026

- **Abate desligado:** `abate_teto_activation` não muda. A folha passa a mostrar composição, excesso estimado e bases simuladas, sem descontar. CE/SP, art. 115, XII; CF, art. 37, XI e § 11; STF, Tema 639; competências desde 07/2025.
- **Todos os créditos conferidos:** cada parcela aparece como na soma, não confirmada, fora ou à parte. DEJEM, Atividade Delegada, GAM, bancas, comissões, BR e rubricas avulsas ficam fora da soma, com aviso do excesso caso entrem. Antes, parte delas não era citada.
- **Incidência mista (`P-09`):** com representação sem previdência nem CBPM, o abate reduzia também essas bases, sem avisar. Agora elas só caem pelo que é certo, e a folha diz quanto ainda poderiam cair. Coronel com R$ 5.000,00 de representação: excesso de R$ 74,29, previdência e CBPM sobre R$ 31.375,82.
- **2027 (`P-08`):** a Lei nº 18.385/2025, art. 1º, vale só para 2026. O teto de 2027 tem versão própria, a conferir, e não gera abate. O PL nº 964/2026 não é usado.
- **13º e férias:** aviso quando a base passa do teto, com ou sem abate.
- **Tela, PDF e Excel:** o mesmo texto da memória, com a norma e a fonte do valor do teto. O aviso repetido no Resultado foi unido ao de líquido não definitivo.
- **Impacto no líquido:** R$ 0,00 com o abate desligado (2.542 casos iguais aos da versão anterior). Órgãos federais: sem mudança.
- **Revisão independente:** 3.322 casos recalculados fora do motor, sem divergência de valor no teto; um centavo de IRRF já registrado nas pendências. Corrigidos o aviso de incidência mista com o abate desligado, que informava queda menor que a possível, e o texto “Abate de R$ 0,00”.
- **Holerites salvos:** reabrem com os valores gravados.
- **Migrações:** `20261225010000_pm_sp_entrega5_ceiling.sql` (matriz e versão de 2027) e `20261225010500_pm_sp_entrega5_normative_acts.sql` (fichas da Constituição do Estado e das Leis nº 18.152/2025 e nº 18.385/2025, que seguem “Em revisão”).

## PMESP: pendências de BR, décimos e designações — 24/12/2026

- **BR:** a tela pergunta se a pessoa recebe vantagem de mesma natureza. Quem recebe não tem a BR; sem resposta, a cota é calculada e o líquido fica não definitivo. LC nº 1.245/2014, art. 10, I, competências de pagamento de 2026.
- **Décimos de GRI:** a soma de todos os lançamentos não passa de dez. Constituição do Estado, art. 133, competências desde 07/2025. Antes, cada lançamento era limitado sozinho.
- **Bancas e comissões:** "d1", "D1" e " D1 " contam como a mesma designação no limite de 10 horas-aula. Decreto nº 38.542/1994, art. 3º.
- **Tela da BR:** a opção "Índice de cumprimento de metas" passa a gravar o código do contrato. O valor calculado não muda.
- **Tela das aulas:** curso, nível, horas-aula e ato de designação ganham rótulo. A mensagem de banca ou comissão sem certame deixa de mostrar "()". Aulas, bancas, comissões e BR foram conferidas no navegador, em computador e em 390 px.
- **Impacto no líquido:** nenhum em lançamentos válidos. Muda só para quem declarar vantagem de mesma natureza; somas de décimos acima de dez e designações acima de 10 horas passam a ser recusadas.
- **Migração:** `20261225001000_pm_sp_pendencias_entrega3_normative_acts.sql` (fichas da LC nº 1.245/2014 e da Constituição do Estado).

## PMESP: Entrega 4 — 13º e férias — 24/12/2026

- **Folha, 13º e férias juntos:** os três entram na mesma competência, cada um com base, previdência e IRRF próprios. Editar, remover ou desfazer um não altera os outros.
- **1ª parte do 13º:** metade das parcelas permanentes do mês **anterior** (antes, do próprio mês), única no ano. Decreto nº 70.310/2025, arts. 1º, 2º e 5º, desde 01/01/2026; Decreto nº 42.564/1997, arts. 1º e 3º, até 31/12/2025.
- **Previdência do 13º:** desde 2026, retida só no acerto, sobre o total. Até 2025, em cada parcela. Falta conferir em holerite; a folha avisa na 1ª parte e no acerto quando o valor retido não é informado.
- **Acerto:** avos por mês com 15 dias ou mais (LC nº 644/1989, arts. 2º e 3º); para cada variável, o maior entre a média do ano e o mês de referência (art. 1º, §§ 2º e 3º); inclui aulas em cursos da PM, representação não incorporada e compensação orgânica (LC nº 745/1993, art. 10). Desconta a 1ª parte recebida sem deixar o 13º negativo.
- **1/3 de férias:** remuneração do mês de início, proporcional aos dias (Decreto nº 29.439/1988, arts. 1º a 3º e 7º, I). Passa a comparar o desconto simplificado.
- **Sem desconto e com aviso de líquido não definitivo:** CBPM no 13º (`P-05`) e previdência e CBPM no terço (`P-06`). Bancas, comissões (`P-04`) e GAM (`P-03`) ficam fora do 13º e do terço.
- **Impacto no líquido, competência 12/2026:** Soldado sem quinquênio, 1ª parte `6.967,50 → 7.228,54` e acerto `7.374,23 → 7.113,91`; a soma muda em R$ 0,72, do desconto simplificado no acerto. Coronel com 30 anos, férias `29.245,42 → 29.412,40`. Folha mensal e órgãos federais: R$ 0,00.
- **Holerites salvos:** reabrem com os valores gravados, sem recálculo.
- **Migrações:** `20261224235000_pm_sp_entrega4_thirteenth_vacation.sql` (regras) e `20261224235500_pm_sp_entrega4_normative_acts.sql` (fichas da LC nº 644/1989, LC nº 745/1993 e Decretos nº 29.439/1988, nº 42.564/1997 e nº 70.310/2025).
- **Revisão independente:** 3.000 casos recalculados fora do motor; 2.976 iguais, 15 recusados com mensagem e 9 com R$ 0,01 no IRRF, anterior a esta entrega e registrado nas pendências. Corrigidos o critério de ano incompleto com 12 avos, o bloqueio da folha na cessação da compensação orgânica e avisos que faltavam.
- **Sem mudança:** `calculateCareerIncomeTax`, `P-01`, `P-07` e `abate_teto_activation`, que continua desligada.

## PMESP: fichas da Bonificação por Resultados em Normas e vigências — 24/12/2026

- Cadastro da LC nº 1.245/2014 (arts. 2º, 8º, 9º e 10) e do Decreto nº 70.482/2026 (art. 1º, exercício 2025). Sem mudança de cálculo.
- Vínculo da vedação por vantagem de mesma natureza (art. 10, I) marcado como “Requer atualização”.

## PMESP: correções da auditoria das entregas 1 a 3 — 24/12/2026

- **Cálculo:** BR soma as cotas antes de aplicar os tetos (LC nº 1.245/2014); GRI apurada pela tabela paga a fração dos décimos; cessação da compensação orgânica exige o ciclo seguinte (Decreto nº 38.541/1994); representação respeita o período informado; banca e comissão exigem identificador da designação (Decreto nº 38.542/1994).
- **Ressalvas:** parcelas com incidência não confirmada marcam a folha como “Líquido não definitivo”. Nenhuma alíquota, valor ou vigência mudou; sem migração.
- **Telas:** campos que faltavam em representação, bancas, comissões, BR, viagens e Atividade Delegada; data e turno dos serviços; “Desfazer” restaura os lançamentos; remover a Atividade Delegada a retira do cálculo.
- **BR, cotas padrão e adicional:** podem conviver no ano. Cota de até 20 UBVs, ou 30 com o adicional; teto anual de 180 quando há cota adicional e 120 sem ela, sem somar (LC nº 1.245/2014, art. 8º e § 2º; Decreto nº 70.482/2026, art. 1º; exercício 2025).
- **Após revisão:** IR retido não supera o crédito também na tabela da Capital; aulas sem definição de SPPREV, UFESP de viagem informada pelo usuário e auxílio sem renda anterior entram nas ressalvas; turno de outro mês não discrimina os totais.
- **Memória:** o evento da folha mensal inclui os extras; a UFESP a conferir também avisa nas diárias de viagem.

## PMESP: Entrega 3 — gratificações e créditos (pacotes 3A a 3E) — 24/12/2026

- **Proteções preservadas:** `calculateCareerIncomeTax` (`src/services/agency/engine/payrollIncomeTax.ts`) não foi alterado (diferença de **R$ 0,00** em `tests/federalIncomeTaxBaseline.test.ts`); `abate_teto_activation` permanece `enabled: false`; Pendências `P-01` e `P-07` intactas; nenhum `NC` convertido em zero ou isenção; Entregas 4 e 5 não antecipadas.
- **Migração `supabase/migrations/20261224230000_pm_sp_entrega3_gratifications_and_credits.sql`:** adiciona as chaves data-driven `organic_compensation`, `representation_gratification`, `teaching_and_exams`, `results_bonus` e `travel_dailies` em `MILITAR_SP.military_payroll_rules` e classifica `compensacaoOrganica`, `representacaoMensal`, `aulasPm` (`monthly`) e `diariaViagem` (`excluded`) em `abate_teto_rules`.
- **3A · Compensação Orgânica / Aviação Policial (`militaryAviation.ts`, `MilitaryAviationCard.tsx`):** LC nº 745/1993, arts. 3º a 11; Decreto nº 38.541/1994, arts. 1º a 3º. Valida ato, função e horas anuais mínimas (`50/30/20 h` a `40%` e `30 h` a `20%` de `Padrão + RETP` — Soldado: `R$ 1.988,89` e `R$ 994,44`), distingue aquisição inicial, manutenção e cessação, bloqueia cumulação com insalubridade no motor, UI e reabertura (`inspectSavedMilitarySnapshotConflicts`), sem reflexos em ATS/sexta, com SPPREV/CBPM/IRRF/teto e marcação para 13º variável (Entrega 4).
- **3B · Gratificações de Representação (`militaryRepresentation.ts`):** separa função atual, diferença e décimos incorporados (GRI até `2019-11-13`, EC Estadual nº 49/2020 e Tema 25/TJSP), sem gerar novas incorporações. Nunca incide RETP e sempre exclui da CBPM (Lei nº 452/1974, art. 31, § 3º). Executivo (Decreto nº 53.966/2009): 17 grupos sobre UBV (`R$ 126,71` — III `R$ 1.634,56`, VII `R$ 1.054,23`, VIII `R$ 843,89`). MPSP (`P-02`): tabela automática suspensa (apenas valor informado). GAM Prefeitura SP (`P-03`): bloqueada para `2026-11+`, sem presumir Aspirante/alunos, incidências `NC` pendentes.
- **3C · Aulas, Bancas e Comissões (`militaryTeachingAndExams.ts`):** três tipos repetíveis distintos sobre `PM 13` (Capitão). Aulas (LC nº 731/1993, art. 9º; LC nº 1.249/2014): `4,5%/3,5%/2,5%/2%/1%` (CSP `03/2026` = `R$ 323,65`, `04/2026` = `R$ 356,02`; `10 h/a` de `1%` = `R$ 791,16`), soma semanal `≤ 10 h/a` sem teto mensal artificial de `40 h/a`, alerta pós-2019 SPPREV e sem `1/30` automático. Bancas e comissões (Decreto nº 38.542/1994, art. 3º — `P-04`): exigem designação pelo Comandante-Geral, `≤ 10 h/a` por designação, bloqueio de duplicação entre banca e comissão e sem herdar incidências de aulas (`NC` sinalizadas).
- **3D · Bonificação por Resultados — BR (`militaryResultsBonus.ts`):** LC nº 1.245/2014, Decreto nº 70.482/2026 (`exercício 2025`), PUIL 015/TJSP. Cotas `20/120` ou `30/180 UBVs` (`R$ 2.534,20` e `R$ 3.801,30`, sem somar tetos), participação mínima de `2/3` (exceção: licença-saúde policial), exclusões legais (GRI isolada não exclui), tributável no IRRF, sem SPPREV/reflexos e CBPM/teto `NC`.
- **3E · Diárias de Viagem Nacional (`militaryTravelDailies.ts`):** Decreto nº 48.292/2003 (`9/7 UFESPs`, `[P]` para Aluno-Soldado/novas denominações), faixas de destino (`100%/80%/70%/50%` com pop ≥ 200 mil e dist ≥ 70 km, ou `0%`), `+25%` apoio Governador/Vice (DF 2026: `R$ 691,56`, `R$ 537,88`, `R$ 864,45`), frações pernoite/sem pernoite/regresso, zeramento legal, agregação mensal (`>50%` exige autorização, `>100%` bloqueado), limite de `30` diárias antecipadas e integração a `militaryShiftConflicts.ts`.

## PMESP: Entrega 2 — jornadas e alimentação — 24/12/2026

- **Proteções preservadas:** `calculateCareerIncomeTax` (`src/services/agency/engine/payrollIncomeTax.ts`) não foi alterado (diferença de **R$ 0,00** em `tests/federalIncomeTaxBaseline.test.ts`); `abate_teto_activation` permanece `enabled: false`; Pendência `P-01` permanece intacta; UFESP 2027 (`R$ 40,07`) mantém `pending_check: true` (Pendência `P-07`, Comunicado DICAR nº 89/2026).
- **Migração `supabase/migrations/20261224220000_pm_sp_entrega2_duty_and_meal_rules.sql`:**
  - `reference_unit` (UFESP) e `ubv_unit` (UBV = `R$ 126,71` desde `07/2025`) versionadas separadamente (`militaryFiscalUnits.ts`), sem retroagir UFESP 2026 (`R$ 38,42`) para `07–12/2025`.
  - `duty_shift` (DEJEM): separação de mês de serviço e competência de pagamento (até o 2º mês seguinte), vedação em afastamentos salvo licença-prêmio, precisão decimal exata no fechamento do período (`decimalPrecision.ts`, 10 turnos oficial 2026 = **R$ 3.688,32**), IRRF mensal ordinário conforme PUIL 022/TJSP (sem SPPREV e sem CBPM) com exceção individual judicial opcional e aviso sobre PUIL 022 / ADI 7436 / rejulgamento TJSP de 09/09/2026.
  - `delegated_activity` (Atividade Delegada): lançamento por município e fonte pagadora sem presumir isenção (aviso de possível ajuste anual); soma de horas entre convênios (`8 h/dia` e `80 h/mês`; `12 h/96 h` somente com regra local comprovada); tabela exclusiva da Capital paulista (`3550308`, Leis Mun. SP nº 14.977/2009 e nº 18.038/2023) com `0% / 20% / 30% / 50%` sobre a hora-base sem multiplicar incentivos.
  - `food_allowance` (Auxílio-alimentação — LC nº 1.425/2025, arts. 7º e 9º, II): `R$ 12,00/dia` com retribuição global do mês anterior frente ao limite de `240 UFESPs` (`R$ 9.220,80` em 2026), sem estimar pela folha atual nem bloquear pelo posto; renda desconhecida deixa elegibilidade pendente.
  - `meal_allowance` (Diária de alimentação — Decreto nº 64.744/2020, art. 3º, parágrafo único): múltiplas faixas combinadas no mesmo mês (`8–12 h = 1 UFESP`, `12–18 h = 2 UFESPs`, `18–24 h = 3 UFESPs`), limites isolados (`30/15/10`), **teto combinado de 30 UFESPs/mês** (`R$ 1.152,60` em 2026 e `R$ 1.202,10` em 2027) e vedações (alimentação fornecida / diária de diligência).
- **Conflitos por turno e UI:** `militaryShiftConflicts.ts` cruza identificador, data e turno (bloqueando DEJEM + alimentação no mesmo turno e sinalizando `requires_discrimination` para totais agregados); novos editores em `MilitaryBenefitsSection.tsx` e `MilitaryDutyEditors.tsx`; exibição do impacto incremental no IRRF, redutor e líquido em `taxBreakdownContent.tsx`, `MilitaryEventsSection.tsx` e `militaryPayslip.ts`.
- **Impacto no líquido (conciliação § 8.2, Soldado 5a, 12/2026, sem dependentes):** DEJEM `0` (`4.864,95`), `1` (`5.046,87`), `2` (`5.228,78`), `4` (`5.592,60`), `8` (`6.468,76`) e `10` turnos (DEJEM bruta `3.073,60`, IRRF `390,74 → 1.414,86`, acréscimo de `+1.024,12` já integrado ao IRRF mensal sem segundo desconto, ganho líquido incremental `2.049,48`, líquido `6.914,43`). Snapshots salvos antes da Entrega 2 reabrem congelados sem recálculo automático.

## PMESP: Entrega 1 — folha mensal e eventos — 24/12/2026

- **Proteção federal (diferença de R$ 0,00):** `calculateCareerIncomeTax` (`src/services/agency/engine/payrollIncomeTax.ts`) não foi alterado. A comparação entre deduções legais e desconto simplificado mensal vigente (`global_config`, R$ 607,20 em 2026) ocorre exclusivamente em `militaryIncomeTax.ts`, com `tests/federalIncomeTaxBaseline.test.ts` (JMU, CJF, PJU-geral e MPU) preservando diferença de R$ 0,00.
- **Abate-teto desligado:** `abate_teto_activation` permanece `enabled: false` (`20261224190000_pm_sp_abate_teto.sql` inalterada).
- **Migração `supabase/migrations/20261224210000_pm_sp_entrega1_monthly_rules.sql`:**
  - `hazard_pay`: graus mínimo (`R$ 196,38`), médio (`R$ 392,81`) e máximo (`R$ 785,67`), mantendo ausência de concessão (`none`).
  - `service_time`: removido limite artificial `max_input_periods = 9` (CE/SP, art. 115, XVI); controle explícito e independente para sexta-parte sobre insalubridade (`serviceSixthOnHazard`), mantendo `sixth_includes_hazard: true` sinalizado como Pendência `P-01` até demonstrativo anonimizado.
  - `pro_labore`: premissa contributiva condicional (`pension_contribution_default: true` / `proLaboreInPension`), reproduzindo sensibilidade do Coronel § 7.2.1 (SPPREV −R$ 123,64, IRRF +R$ 34,01, líquido +R$ 89,63).
  - `career_catalog.rank_versions`: denominações resolvidas por competência preservando as 19 chaves de `salary_bases` (Cadete 1º CFO = `PM 33` em `2026-12+`; `PM 39` bloqueado como `NC`; sem promoção automática a Cabo; Lei nº 18.442/2026 e Lei nº 18.441/2026).
- **Contrato de eventos simultâneos e precisão decimal:** modelagem em `militaryEvents.ts` e `militarySnapshot.ts` preservando `payMode` legado e reabertura congelada de snapshots salvos sem recálculo automático; `decimalPrecision.ts` (`ROUND_HALF_UP` uma única vez no fechamento, sinal contábil aplicado após o arredondamento) adotado em `militaryPayroll.ts`, `militaryServiceTime.ts`, `militaryIncomeTax.ts`, `militaryExtraPay.ts` e `militaryCeiling.ts`.
- **Bases independentes (SPPREV, CBPM, IRRF):** separadas por rubrica; representações não incorporadas excluem CBPM (Lei nº 452/1974, art. 31, § 3º).
- **Interface e manutenção:** editores extraídos de `MilitaryEventsSection.tsx` para `MilitaryEventRow.tsx` e `MilitaryManualRubricRow.tsx` (todos os arquivos em `src/` dentro do limite de 450 linhas).
- **Impacto no líquido (12/2026, sem dependentes):** Aluno-Soldado 0a +R$ 8,67 (R$ 4.605,20 → R$ 4.613,87 pelo simplificado); Soldado 0a +R$ 0,72 (R$ 4.741,71 → R$ 4.742,43); Aluno-Oficial 1º ano +R$ 9,30 (R$ 4.594,36 → R$ 4.603,66); Aluno-Oficial 2º ano +R$ 2,67 (R$ 4.708,22 → R$ 4.710,89); demais 6 cenários mensais do § 5 conciliados com `serviceSixthOnHazard: false` (1º Sargento 20a: R$ 7.578,99 vs R$ 7.661,33 sob `P-01`).

## PMESP: Entrega 0 — evidências, precisão decimal e regressão — 24/12/2026

- **Escopo sem impacto em produção (R$ 0,00):** não altera `militaryPayroll`, `militaryExtraPay`, `militaryExtraDuty`, `militaryCeiling`, `calculateCareerIncomeTax` nem ativa `abate_teto_activation`.
- **Precisão decimal exata (`src/services/agency/engine/decimalPrecision.ts`):** aritmética racional com `BigInt` e política `ROUND_HALF_UP` aplicada uma única vez sobre o valor absoluto no fechamento, com sinal contábil aplicado após o arredondamento (`1,0049 → 1,00`, `1,0050 → 1,01`, `1,0051 → 1,01`, `10,075 → 10,08`, `791,155 → 791,16`).
- **Artefatos reproduzíveis em `src/docs/pm-sp/` (referência v3.3, commit base `e5748dd`):** `FONTES_NORMATIVAS.md`, `DICIONARIO_RUBRICAS.json` (28 fichas com campos obrigatórios do § 8.5, `[N]/[J]/[C]/[P]` e `NC` sem conversão em zero/isenção), `MATRIZ_INCIDENCIAS.md` (gerada por `scripts/generate-pm-sp-matrix.mjs` com validação `--check`), `CENARIOS_REFERENCIA.json` (6 cenários do § 5 e 6 de DEJEM do § 8.2) e `PENDENCIAS_HOMOLOGACAO.md` (9 pendências `P-01` a `P-09`).
- **Regressão e amostras anonimizadas:** congelados em `tests/pmSpEntrega0Baseline.test.ts` e `tests/fixtures/pm-sp-anonymized-snapshots.json` os resultados atuais da folha militar (`42d9f074`/`e5748dd`) e, em `tests/federalIncomeTaxBaseline.test.ts` e `tests/fixtures/federal-irrf-baseline-2026.json`, a linha de base federal (JMU, CJF, PJU-geral e MPU) para exigir diferença de R$ 0,00 na Entrega 1.

## PMESP: alinhamento completo ao padrão da calculadora da JMU — 24/12/2026

- **Dados básicos e navegação:** grade em 3 colunas (Quadro/Categoria, Posto ou graduação com valor da competência em `R$` e Função Pro labore com `%` e `R$`), resumo expansível com tributos básicos, exibição do Pro labore no resumo lateral/overview e navegação por `location.hash` (`MILITARY_HASH_STEP_MAP`).
- **Competência, Benefícios e etapa 5:** ajuda dinâmica com enquadramento normativo da vigência e links oficiais; valor por turno em `R$` e resumo calculado na diária de alimentação; etapa 5 mantida com o card de insalubridade e resumo calculado.
- **Previdência, IRRF e Resultado:** motor passa a preencher memória estruturada de previdência do 13º e de IRRF do 13º (2ª parte) e de 1/3 de férias (inclusive isenção); accordions consolidados nas etapas Previdência e Imposto de Renda; memória inline no `ResultsSummary` para Previdência militar, CBPM, Previdência do 13º, IRRF mensal, IRRF do 13º e IRRF das férias.
- **Créditos Eventuais, Descontos e abate-teto:** catálogo modal (`+ Adicionar crédito/desconto`), atalhos rápidos somente no estado vazio, toast `Desfazer`, bruto/líquido na linha e resumo no drawer, e suporte a múltiplos créditos e descontos avulsos militares (`military.manualRubrics`, mantendo compatibilidade com `otherDiscounts` salvo e recusa de `rubricasExtras` federais). Aviso de abate-teto concentrado no card `#abate-teto-card` em Descontos (com badge `!`) e no Resultado com atalho *Revisar em Descontos*.

## PMESP: calculadora no mesmo padrão da JMU — 24/12/2026

- Busca no cabeçalho, seletor de mês e ano, cartões com ajuda, marcadores nas etapas, créditos e descontos por atalho, resumo e barra de ações completos, resultado com detalhamento e calculadora de campo.
- Salvar holerite, reabrir e exportar em PDF e Excel passam a funcionar na folha militar. Não muda cálculos.

## PMESP: tela em etapas, como a da JMU — 24/12/2026

- Menu de etapas à esquerda (11 etapas, sem AQ), navegação Voltar/Avançar, resumo em tempo real e campo de observações. Não muda cálculos.

## PMESP: publicação em beta (etapa 7) — 24/12/2026

- Migrações da PMESP (`20261224130000` a `20261224200000`) aplicadas em produção; órgão em `beta`. Abate-teto desligado; sem conferência com holerite real.

## PMESP: abate-teto, com ativação desligada (etapa 6) — 24/12/2026

- **Atos normativos:** CE/SP, art. 115, XII; CF, art. 37, XI e § 11; STF, Tema 639. Enquadramento dos extras, do 13º e do terço: **A conferir**.
- Migração `20261224190000_pm_sp_abate_teto`. Ativação desligada; JMU e CJF sem mudança.
- Correção: o aviso de teto passa a comparar só a remuneração do mês, sem 13º, férias e extras.

## PMESP: DEJEM, Atividade Delegada e diária de alimentação (etapa 5) — 24/12/2026

- **Atos normativos:** LC nº 1.227/2013, arts. 1º a 3º (Lei nº 17.293/2020); Decreto nº 64.744/2020; Comunicado DICAR nº 88/2025 (UFESP 2026). UFESP 2027: **A conferir**.
- Migração `20261224180000_pm_sp_extra_duty`. Competências a partir de `07/2025`; DEJEM e diária exigem UFESP cadastrada (2026 e 2027).

## PMESP: 13º e 1/3 de férias (etapa 4) — 24/12/2026

- **Atos normativos:** LC nº 644/1989, art. 1º; Decreto nº 70.310/2025, arts. 1º e 5º; LC nº 1.013/2007, art. 9º; CF, art. 7º, XVII; Lei nº 15.270/2025.
- Migração `20261224170000_pm_sp_thirteenth_vacation`. Competências a partir de `07/2025`. 13º considera o ano inteiro igual ao mês informado.

## PMESP: quinquênio, sexta-parte e pro labore (etapa 3) — 24/12/2026

- **Atos normativos:** LC nº 731/1993, arts. 3º, II e III, e 6º (LC nº 1.197/2013); Constituição do Estado, arts. 115, XVI, e 129; TJ-SP, IRDR 0026477-31.2021.8.26.0000 (**A conferir**: não lido no tribunal nesta etapa).
- Migração `20261224160000_pm_sp_service_time_pro_labore`. Competências a partir de `07/2025`. Insalubridade fora do quinquênio por padrão e dentro da sexta-parte.

## PMESP: tela da folha mensal (etapa 2b) — 24/12/2026

- Tela própria para a folha militar: competência, posto ou graduação, dependentes, insalubridade, CBPM e outros descontos, com holerite e memória. Sem salvar nem exportar. Não muda cálculos. O órgão segue em preparação.

## PMESP: folha mensal no motor (etapa 2) — 24/12/2026

- **Atos normativos:** Lei nº 13.954/2019 (alíquota de 10,5%, **A conferir**), Lei nº 452/1974 e LC nº 1.013/2007 (CBPM, 2%), LC nº 432/1985 (insalubridade; valor da folha pública, **A conferir**) e Lei nº 15.270/2025 (redutor do IRRF).
- Migração `20261224150000_pm_sp_military_payroll_rules` e módulo `militaryPayroll`: padrão, RETP, insalubridade, previdência, CBPM e IRRF a partir de `07/2025`. A tela ainda não existe; o órgão segue em preparação.

## PMESP: catálogo, padrões e subteto (etapa 1) — 24/12/2026

- **Atos normativos:** LC nº 1.425/2025 (Anexo IX), Lei nº 18.441/2026 (Anexo III), LC nº 731/1993 (RETP) e Leis nº 18.152 e 18.385/2025 (subsídio do Governador).
- Migração `20261224140000_register_pm_sp_power_and_org`: poder `MILITAR_SP` e órgão `pmesp` como `coming_soon`. O simulador ainda não calcula a PMESP.
- Competências: tabelas de `07/2025` e `04/2026`; subteto de R$ 36.301,53. Sem lei para 2027, o valor segue aplicado e fica **A conferir**.

## Menu da calculadora — 24/12/2026

- O menu do cabeçalho do simulador passa a exibir **Comparar** e **Guias**, como o menu das demais páginas.

## Parcelas de 2027 e 2028 do MPU tratadas como certas — 24/12/2026

- **Decisão:** após a rejeição do Veto nº 17/2026 (17/12/2026), as parcelas de 8% de 07/2027 e 07/2028 (Lei nº 15.373/2026, art. 1º, II e III) são aplicadas como certas, sem o aviso de "aguardando promulgação". A publicação da promulgação não está cadastrada; a ficha do veto em `/admin/normas` registra isso. O PJU já estava assim.
- Migração `20261224120000_mpu_treat_2027_2028_as_certain`: cronograma do MPU e novas vigências de CC, CNE e FC integrais (`commission_rules`) para 07/2027 e 07/2028, derivadas da tabela de 2025 com o percentual acumulado. **A fazer:** conferir com os Anexos da lei.

## Auxiliar Judiciário no PJU e promulgação do Veto nº 45/2025 (Lei nº 15.293/2025) — 23/12/2026

- **Atos normativos:** Lei nº 11.416/2006 (Anexos II, III e VIII), Lei nº 14.523/2023 (art. 1º, III — base de `01/02/2025`), Lei nº 15.293/2025 (art. 1º, II e III, e Anexos I a III) e partes vetadas rejeitadas pelo Congresso Nacional (**Veto Parcial nº 45/2025**, promulgado em `21/12/2026`).
- **Migração `supabase/migrations/20261223120000_pju_auxiliar_judiciario_and_veto45_promulgated.sql` aplicada no Supabase (`public.power_config`, `power_name = 'PJU'`, preservando histórico até `22/12/2026`):**
  - `salary_bases`: incluído o cargo `auxiliar` com os 13 padrões (`A1: R$ 1.933,15` a `C13: R$ 3.354,11` na base `01/02/2025`).
  - `career_catalog`: adicionado `"auxiliar": "Auxiliar"` em `cargo_labels`.
  - `dailies_rules`: equiparado `auxiliar` a Técnico Judiciário (`45%` / `R$ 660,13` na base PJU, alinhado à Res. CJF nº 340/2015, art. 10, § 7º, e ao Ato STM nº 799/2024).
  - `adjustment_schedule`: parcelas `'3'` (`01/07/2027`, +8%) e `'4'` (`01/07/2028`, +8%) atualizadas de `vetoed` para `promulgated` (`vetoed: false`, sem `veto_reference`), com link oficial do Senado.
  - `analyst_c13_salary`: acrescentadas as vigências `2027-07-01` (`R$ 10.838,35`) e `2028-07-01` (`R$ 11.705,42`).
  - `commission_rules`: encerrada a vigência `2026-07-01` em `2027-06-30` e acrescentadas as tabelas integrais de CJ-1 a CJ-4 e FC-1 a FC-6 para `2027-07-01` e `2028-07-01`.
- **Competências afetadas:** `02/2025` em diante (disponibilidade e diárias de Auxiliar Judiciário), `07/2027` e `07/2028` (promulgação das duas parcelas de +8% para vencimentos básicos, CJs e FCs).
- **Seed, catálogo normativo e testes:** corrigidos os valores de `auxiliar` em `supabase/seeds/001_seed_pju_data.sql`, atualizado o registro da Lei nº 15.293/2025 em `public.normative_acts` (`/admin/normas`) e adicionada cobertura em `tests/pjuAuxiliarAndVeto45.test.ts`.

## Conferência das tabelas públicas e da folha — 23/12/2026

- IRRF desde janeiro de 2026 com limite inclusivo na faixa final conforme a Receita Federal. A apuração da folha já usava o limite correto.
- PSS com transições contínuas quando o cadastro informa mínimos inclusivos e faixa final aberta, conforme o art. 11 da EC nº 103/2019 e o Anexo III da Portaria MPS/MF nº 13/2026. A normalização também se aplica às versões históricas que utilizem a mesma representação.
- Vencimentos e gratificações de atividade apresentados em centavos antes de somar. Os perfis legados com alíquota de atividade configurada seguem a mesma precisão na folha, preservando a opção explícita do perfil e o arredondamento já configurado de FC/CJ. Conferência de julho/2026 pelas Leis nº 15.293/2025 e nº 15.373/2026, arts. 1º e Anexos I, e pelos arts. 13 das Leis nº 11.416/2006 e nº 13.316/2016.
- A consulta pública exclui reajustes futuros, projetados e vetados e apresenta a data dos vencimentos e as referências de vigência dos benefícios.

## Comparador de cargos (`/comparar`) — 23/12/2026

- Novo item **Comparar** no menu: até três opções lado a lado, do mesmo órgão ou de órgãos diferentes (órgãos ativos ou beta), com órgão, cargo, classe/padrão e função.
- Valores apurados pelo `AgencyCalculationEngine` com a configuração vigente de cada órgão; regime previdenciário e dependentes valem para todas as colunas. Nenhuma regra ou valor oficial foi alterado.
- Cada opção tem o botão **Abrir no simulador**, que leva cargo, classe/padrão, função, regime previdenciário e dependentes para `/simulador/:slug`.
- As listas de classe/padrão e de função mostram o valor de cada item na competência, como no simulador.
- Seletor **Vigência da tabela salarial** com os reajustes futuros cadastrados; parcelas ainda não promulgadas são sinalizadas na coluna.
- Teste: `npm run test:compare`.

## MPU: rejeição do Veto nº 17/2026 — 23/12/2026

- Migração `20261223220000_mpu_veto17_rejected_pending_promulgation`: as parcelas de 8% de 07/2027 e 07/2028 (Lei nº 15.373/2026, art. 1º, II e III) passam de vetadas para previstas, aguardando promulgação (veto rejeitado em 17/12/2026). Competências atuais não mudam; a partir de 07/2027 o simulador as aplica como projeção. Ficha do veto atualizada em `/admin/normas`.
- **A fazer:** marcar como promulgadas quando a promulgação for publicada, antes de 07/2027, e conferir os valores nominais de CC/FC dos perfis de vínculo externo.

## Hub de Guias e Tabelas Data-Driven (`/guias` e `/tabelas`) com SSG/SEO — 23/12/2026

- **Arquitetura data-driven versionada em Git (`src/content/`):**
  - Criados tipos (`src/content/types.ts`), registro (`src/content/registry.ts`), 4 tabelas vivas (`irrf`, `pss`, `pju`, `mpu`) e 5 guias explicativos (`imposto-de-renda-servidor-publico`, `contribuicao-previdenciaria-pss-funpresp`, `como-e-calculado-salario-pju`, `teto-constitucional-abate-teto`, `ferias-e-decimo-terceiro-servidor-publico`), sem nenhuma alíquota, faixa ou valor monetário hardcoded em texto.
- **Blocos vivos e extensão read-only do `ConfigService`:**
  - Adicionados `getGlobalConfig()` e `getPowerConfig(powerName)` com cache em `src/services/config/ConfigService.ts`.
  - Criados `LiveTaxTableBlock`, `LiveCareerTableBlock`, `LiveCalculatedExampleBlock` (executando o `AgencyCalculationEngine` ao vivo com CTA que abre `/simulador/:slug` via `restoreSnapshot`) e `ContentBlockRenderer`.
- **Páginas, rotas e navegação pública durante o beta:**
  - Adicionadas as páginas `GuidesIndex`, `GuideDetail`, `TablesIndex` e `TableDetail` em `/guias`, `/guias/:slug`, `/tabelas` e `/tabelas/:slug`, com links no `MainLayout` e em `ComingSoon`.
  - Criado `useDocumentSeo` para meta tags dinâmicas, canonical, OpenGraph e JSON-LD (`Article`, `Dataset`, `BreadcrumbList`, `FAQPage`).
- **Validação, SSG pós-build, sitemap e testes:**
  - Adicionados `public/robots.txt`, `scripts/validate-content.mjs` (`npm run validate:content`, integrado ao `prebuild`), `scripts/prerender-content.mjs` (integrado ao `build`, compatível com CSP `script-src 'self'`) e `scripts/test-content.mjs` (`npm run test:content`).

## Indenização de Transporte da JMU — Ato Normativo STM nº 1026/2026 — 17/12/2026

- **Novo valor integral na JMU (`18/12/2026`+, Ato Normativo STM nº 1026/2026, arts. 1º a 3º, publicação prevista no Boletim da Justiça Militar em `18/12/2026`):**
  - Atualizada a configuração `org_config('jmu').configuration.transport_indemnity` via migration idempotente `supabase/migrations/20261217190000_jmu_transport_indemnity_atn_1026_2026.sql`, encerrando a vigência do **ATN STM nº 935/2026** (`R$ 2.168,46`) em `17/12/2026` e adicionando a versão do **ATN STM nº 1026/2026** (`R$ 2.281,00`, divisor `20`, isenta de IR, PSS e Funpresp) a partir de `18/12/2026`.
  - **Competências afetadas:** `12/2026` aplica `R$ 2.281,00` pela convenção `latest_in_month` com alerta de alteração de vigência em `18/12/2026`; `01/2027`+ aplica `R$ 2.281,00` sem alerta de transição; competências anteriores preservam o histórico (`2022-10-21` a `2026-02-12` pelo ATN nº 596/2022 e `2026-02-13` a `2026-12-17` pelo ATN nº 935/2026).
  - Atualizados `supabase/tests/baseline_install.sql`, `src/docs/regras/INDENIZACAO_DE_TRANSPORTE.md`, `tests/transportIndemnity.test.ts` e o catálogo `/admin/normas` (`normative_acts`, com encerramento do ATN nº 935/2026 e inclusão do ATN nº 1026/2026).

## PLAS/JMU (Justiça Militar da União) na Calculadora da JMU — 17/12/2026

- **Desconto do PLAS/JMU (`05/2026`+, Resolução STM nº 334/2023; Atos Deliberativos CDPLAS/JMU nº 142, 151, 153 e 159/2026):**
  - Estendido de forma 100% data-driven o módulo `plano_saude` (`healthPlanCalculations.ts`, `healthPlanTierHelpers.ts`, `HealthPlanCard.tsx`, `HealthPlanDependentsSection.tsx`, `healthPlan.ts`) para suportar modalidades (**Plano Básico** e **Plano Superior** com adesão individual — AD nº 153/2026, art. 7º, parágrafo único), grupos de contribuição (**G1** Magistrado/Analista/Técnico, **G2** CJ/FC, **G3** Dependente Indireto/Especial e **G4** Militar Classes 1 a 4, inclusive regra do maior valor para militar com FC/CJ — AD nº 153/2026, art. 2º, § 1º) e **Reserva Financeira** de `R$ 27,77` por beneficiário (AD nº 151/2026, art. 2º).
  - Configurada a consignação mensal da coparticipação limitada a `10%` da remuneração líquida do titular (AD nº 142/2026, art. 1º e parágrafo único) e cadastradas as duas vigências históricas de **Dependente Especial** (`05/2026–09/2026` pelo AD nº 153/2026 e `10/2026+` pelo AD nº 159/2026).
  - Aplicada a migration `supabase/migrations/20261217180000_jmu_plas_health_plan.sql` no projeto `govzmfpwrbsmqgzjtfmt`, atualizado `supabase/catalogs/pju/jmu.json`, registrada a documentação em `src/docs/regras/PLANO_SAUDE.md` e cadastradas as fichas da **Resolução STM nº 334/2023** e **ADs nº 142, 151, 153 e 159/2026** em `/admin/normas`.

## Plan-Assiste: base líquida automática pela folha e personalização — 17/12/2026

- **Destravamento da coparticipação:** movida a apuração do Plan-Assiste (`calculateHealthPlan`) no `AgencyCalculationEngine` para depois do cálculo da remuneração base e de PSS/INSS/IRRF, permitindo apurar automaticamente a remuneração líquida do titular para o limite mensal de `8,5%` da coparticipação (mantendo o bloqueio apenas para vínculo externo pago exclusivamente no órgão de origem sem base externa informada ou modo extrato).
- **Personalizar cálculo:** adicionado em `HealthPlanCard` e `HealthPlanNetBaseCustomizer` o fluxo de personalização no padrão de `PensaoAlimenticiaCard`, com seleção de créditos e abatimentos (incluindo rubricas manuais e pensão alimentícia ativa) e campo opcional de sobrescrita manual da remuneração líquida.

## Revisão das cinco ondas do MPU — 17/12/2026

- **Plan-Assiste:** preservadas mensalidades e Fundo Garantidor, com consignação de coparticipação a 8,5% da remuneração líquida do titular. A estimativa aplica os limites individuais pela data do atendimento e a folha também aceita o desconto apurado no extrato em campo próprio. NC nº 34/2023, arts. 7º e 8º, NC nº 42/2025, arts. 1º e 2º, e NCs nº 47 e nº 49/2026. Tabela de contribuições simulada a partir de abril/2026, com limites bimestrais dos atendimentos desde maio/2025.
- **Auxílio-transporte e adicionais ocupacionais:** cálculo opcional por dias elegíveis no híbrido ou na escala, preservando lançamentos mensais. Portaria PGR/MPU nº 350/2010, arts. 2º e 4º-A, na redação da nº 151/2024, com efeitos do art. 4º-A desde 28/10/2024. Rótulos de irradiação ionizante seguem as alíquotas configuradas na competência, conforme a Lei nº 8.270/1991, art. 12, § 1º, e o Decreto nº 877/1993. O catálogo distingue a vedação do art. 68, § 1º, da Lei nº 8.112/1990 da cobertura atual da simulação.
- **GAS nos vínculos de comissão:** designação formal de elegíveis para segurança ou pesquisa e análise, com bases do primeiro padrão de Analista ou Técnico, conforme Lei nº 13.316/2016, art. 17, e Portaria PGR/MPU nº 61/2016, arts. 10 e 11. Tabelas de comissão disponíveis a partir de fevereiro/2025.
- **GECC, diárias e veículo próprio:** validação de limites por concurso ou seleção e confirmação da autorização excepcional anual a partir das competências cobertas desde abril/2026 (Portarias PGR/MPU nº 652/2012, art. 20, e nº 170/2024, Anexo IV). Descontos de benefícios aplicáveis, teto unitário incluindo o adicional de cada trecho e comparação documentada de custos quando há voo regular, nas viagens cobertas pela Portaria PGR/MPU nº 41/2014, arts. 6º e 15, com a parametrização da nº 28/2025.

## Onda 5 MPU — GECC (Portaria nº 652/2012 e nº 170/2024) e Diárias / Veículo Próprio (Portaria nº 41/2014 e nº 28/2025) — 17/12/2026

- **GECC no MPU (`04/2026`+, Portaria PGR/MPU nº 652/2012 consolidada, arts. 1º, 6º, 19-A–24 e Anexos III–IV; Portaria PGR/MPU nº 170/2024; Portaria SGP/MGI nº 3.887/2026):**
  - Cadastrado `power_config('MPU', 'gecc_rules')` com os **6 níveis de escolaridade** do Anexo III (`0,68%` a `1,54%` presencial; `0,34%` a `0,77%` a distância sobre o maior VB da APF, `R$ 32.504,91`) e as **17 atividades oficiais** do Anexo IV vigente (eventos de treinamento/capacitação, processo seletivo de estagiários e aplicação de TAF).
  - Generalizado o motor (`geccCalculations.ts`), tipos (`src/types/gecc.ts`), card (`GeccCard.tsx`) e exportação (`exportService.ts`) com suporte declarativo a `unitLabel`, `hoursPerUnit` (conversão de `30 min = 0,5h` para questões objetivas/discursivas e blocos de intérprete no controle do limite anual de `120h` + `120h` excepcionais) e `maxUnitsPerEntry` (`40` questões objetivas, `2` questões discursivas, `20h` coordenação/assistência de seleção, `5h` fiscal/plantonista), preservando integralmente JMU e CJF.
- **Diárias e Veículo Próprio no MPU (`04/2025`+, Portaria PGR/MPU nº 41/2014 consolidada, arts. 1º, 6º, 7º, 15 e Anexo I; Portaria PGR/MPU nº 28/2025; Portaria PGR/MPU nº 93/2026):**
  - Cadastrado `power_config('MPU', 'dailies_rules')` e `commission_rules.dailies_fc` (`R$ 624,76`) com valores nominais vigentes (`R$ 763,60` Analista/CC-1..4; `R$ 624,76` Técnico/FC-1..3; `95%` da diária do PGR para CC-5..7/CNE), limite nacional de servidores de **`R$ 1.085,00`** (art. 6º, § 7º), indenização adicional por trecho de **`15%`** da diária do PGR (`R$ 231,83` / `R$ 463,66`), assessoramento técnico direto (`60%`) e especial (`80%`) às autoridades do MPU (`pgr_subprocurador`, `procurador_regional`, `procurador_republica`), descontos obrigatórios de auxílio-alimentação e auxílio-transporte (divisor `22`) e glosa de hospedagem (`50%`).
  - Implementado suporte data-driven a **Veículo Próprio** (`dailies_rules.own_vehicle`: **`R$ 1,53/km`**, limitado a **`1.000 km` por viagem**, `R$ 1.530,00`, art. 6º, § 3º, Portarias nº 32/2018 e nº 111/2019) em `dailiesRules.ts`, `dailiesCalculations.ts`, `DailiesCard.tsx`, `DailiesCalculationNotes.tsx`, `presetGrossLinesDailies.ts`, `calculatorResultRows.ts`, `calculatorState.ts` e `orgSwitchSanitizer.ts`, exibido no bloco separado de diárias sem sofrer corte do limite unitário de diária, glosa ou descontos.
- **Banco de dados, catálogo, regras e `/admin/normas`:**
  - Aplicada a migration incremental `supabase/migrations/20261216230000_mpu_wave5_gecc_and_dailies.sql` no projeto `govzmfpwrbsmqgzjtfmt`, atualizado `supabase/catalogs/mpu/mpu.json`, `supabase/tests/baseline_install.sql`, `src/docs/regras/GECC.md`, `src/docs/regras/DIARIAS.md` e cadastradas as fichas das **Portarias PGR/MPU nº 652/2012, nº 170/2024, nº 41/2014 e nº 28/2025** em `/admin/normas`.

## Onda 4 MPU — Plan-Assiste (abril/2026) e Auxílio-Moradia Híbrido — 17/12/2026

- **Plan-Assiste (vigência `01/04/2026`, Boletim de Serviço do MPU de 08/04/2026 — Normas Complementares nº 47 e nº 49/2026):**
  - Implementado o módulo genérico e data-driven de plano de saúde (`healthPlanCalculations.ts`, `HealthPlanCard.tsx`, `power_config('MPU', 'health_plan_rules')`, `org_config('mpu')`), com as 10 faixas etárias oficiais (`00–18` a `59 ou +`) para titular, dependentes e beneficiários especiais, **Fundo Garantidor de Cobertura** (`R$ 9,00` mensais por titular, **NC nº 49/2026**), referência aos **limites individuais bimestrais de coparticipação** (`R$ 6.183,00` geral e `R$ 30.923,00` beneficiários especificados desde `05/2026`, **NC nº 47/2026**) e aplicação do **teto mensal de desconto em folha** de `7,5%` da remuneração do Analista C-13 (`R$ 1.672,59` em `04–06/2026` e `R$ 1.806,39` a partir de `07/2026`).
  - Integrado na etapa **Descontos** (`plano_saude`), na apuração do líquido do `AgencyCalculationEngine` (sem dedução de IRRF, PSS, INSS ou Funpresp), na restauração de holerite (`calculatorState.ts`) e nas exportações PDF/Excel (`healthAndHousingExport.ts`).
- **Auxílio-Moradia Híbrido e Integral (`02/2025`+, Lei nº 8.112/1990, arts. 60-A a 60-E; Portaria PGR/MPU nº 653/2013; Portaria PGR/MPU nº 7/2025, Anexo I):**
  - Implementado o módulo data-driven de auxílio-moradia (`housingAllowanceCalculations.ts`, `HousingAllowanceCard.tsx`, `power_config('MPU', 'housing_allowance_rules')`, `org_config('mpu')`), com suporte às modalidades **integral** (`max(25% do valor integral do CC, R$ 1.800,00)`) e **híbrida** (`dias presenciais × 25% do valor integral do cargo ÷ dias úteis no mês`, **Portaria PGR/MPU nº 7/2025, Anexo I**), sempre sobre o valor **integral (100%)** do cargo elegível (`CC-4` a `CC-7` e `CNE`) e limitado ao comprovante de aluguel ou nota fiscal de hospedagem.
  - Verba classificada como indenizatória (isenta de IR, PSS/INSS, Funpresp e excluída do teto remuneratório constitucional), com alertas de vedação de acumulação e requisitos documentais.
- **Banco de dados, módulos e `/admin/normas`:**
  - Aplicada a migration incremental `supabase/migrations/20261216220000_mpu_wave4_health_and_housing_allowance.sql` no projeto `govzmfpwrbsmqgzjtfmt`, atualizado `supabase/catalogs/mpu/mpu.json`, `supabase/tests/baseline_install.sql`, registrados os módulos `src/docs/modulos/plano_saude.json` e `src/docs/modulos/auxilio_moradia.json`, criadas as regras canônicas `src/docs/regras/PLANO_SAUDE.md` e `src/docs/regras/AUXILIO_MORADIA.md`, e cadastradas as fichas da **NC nº 47/2026**, **NC nº 49/2026**, **Portaria PGR/MPU nº 653/2013**, **Portaria PGR/MPU nº 7/2025** e vínculo da **Lei nº 8.112/1990** em `/admin/normas`.

## Onda 3 MPU — Perfis de Comissão (CC/CNE sem Vínculo), Cedidos e Opção de 65% — 16/12/2026

- **Perfis de vínculo funcional e tabelas integrais (`02/2025`+):**
  - Cadastrado `power_config('MPU', 'commission_rules')` com as duas vigências oficiais de retribuição integral de **CC-1 a CC-7, CNE e FC-1 a FC-3**: `01/02/2025` a `30/06/2026` (**Lei nº 13.316/2016** c/c **Lei nº 14.524/2023**) e a partir de `01/07/2026` (**Lei nº 15.373/2026**, Anexos II, III e IV), habilitado declarativamente em `org_config('mpu').commission_rules.enabled: true`.
  - Generalizados `resolveCommissionPay`, `requireCommissionOriginIncluded` e `resolveCommissionAlternativePay` (`commissionCalculations.ts`, `commissionContext.ts`) para reconhecer chaves declarativas de `cjIntegral` (`cc1..cc7`, `cne`, `cj1..cj4`) e `fc` (`fc1..fc3`, `fc1..fc6`), preservando as mensagens e regras do PJU.
  - Suporte completo ao perfil **Cargo em Comissão (CC/CNE) sem vínculo efetivo (`exclusive_cj`)**: remuneração integral sem VB/GAMPU/AQ/GAS, tributação no **RGPS / INSS** progressivo até o teto de `global_config.rgps_tables` (**Lei nº 8.212/1991**, art. 12, I, `"g"`, e art. 20) com soma de outros vínculos (`otherRgpsBase` / `otherRgpsThirteenthBase`), zero PSS/Funpresp e cota-parte do Auxílio-Transporte de **6% sobre a remuneração integral do CC/CNE proporcional a 22 dias** (**Portaria PGR/MPU nº 350/2010**, alterada pela **Portaria PGR/MPU nº 151/2024**).
  - Suporte completo ao perfil **Cargo efetivo ou emprego público fora do MPU (`external`)** em `CC-1..CC-7`, `CNE` ou `FC-1..FC-3`, com escolha entre remuneração integral (100%) ou opção pela remuneração de origem + 65% do CC/CNE (**Lei nº 13.316/2016**, art. 18, § 2º, e **Portaria PGR/MPU nº 32/2019**).
- **Verificação normativa da opção de 65% vs. menção a "teto de 75%":**
  - Confirmado diretamente na **Lei nº 13.316/2016** (art. 18, § 2º) e na **Lei nº 15.373/2026** que o percentual de opção do MPU é **65%** do valor integral do CC/CNE e **não existe trava legal de 75%**. Adicionado suporte opcional e data-driven a `cj_option_cap_rate` (`cjOptionCapRate` em `CommissionPayVersion`), mantido inativo (`undefined`) no MPU e no PJU.
- **UI, exportação, banco de dados e `/admin/normas`:**
  - Adaptados `DynamicPayrollBaseSection`, `CommissionProfileFields`, `DynamicPayrollRemunerationSection`, `ThirteenthCard`, `thirteenthLedger`, `calculatorResultRows`, `commissionPresentation` e `exportHeader` via `org_capabilities.career.normativeProfile` (`CC/CNE`, `CNE` como Cargo de Natureza Especial e rótulos de origem do MPU).
  - Criada e aplicada a migration incremental `supabase/migrations/20261216210000_mpu_wave3_commission_profiles.sql`, atualizado `supabase/catalogs/mpu/mpu.json`, `supabase/tests/baseline_install.sql` e registradas as aplicações da Onda 3 em `/admin/normas` (`Lei nº 13.316/2016`, `Lei nº 14.524/2023`, `Lei nº 15.373/2026`, `Portaria PGR/MPU nº 32/2019`, `Lei nº 8.212/1991` e `Portaria PGR/MPU nº 350/2010`).

## Onda 2 MPU — Adicionais Ocupacionais, Irradiação Ionizante e Adicional Noturno — 16/12/2026

- **Adicionais ocupacionais com cobertura desde `02/2025`:**
  - Adicionadas em `global_config.occupational_pay` as alíquotas de **Irradiação Ionizante** (`5%`, `10%` e `20%` — `ionizing_min`, `ionizing_med`, `ionizing_max`) conforme o **Decreto nº 877/1993** c/c art. 12, § 1º, da **Lei nº 8.270/1991**, habilitadas declarativamente para o MPU via `org_capabilities.occupationalPay.ionizingRadiationEnabled: true` e exibidas em `OccupationalPayCard`.
  - Habilitada **Periculosidade** (`10%`, `periculosidade_activation.enabled: true`) no MPU sobre o vencimento básico do cargo efetivo (art. 12, II e § 3º, da **Lei nº 8.270/1991**), com referência de teto em `power_config('MPU').occupational_ceiling` (mapeado em `mapEffectiveConfigToCourtConfig`) conforme art. 4º da **Resolução CNMP nº 10/2006**.
  - Implementada **inacumulabilidade estrita** por capacidade declarativa (`org_capabilities.occupationalPay.inaccumulableOccupationalModalities: true`) no MPU entre insalubridade, periculosidade, irradiação ionizante e trabalhos com raios X na mesma competência de origem e frente a rubricas manuais identificáveis (art. 68, §§ 1º e 2º, da **Lei nº 8.112/1990**), mantendo o comportamento existente da JMU e do CJF.
- **Adicional Noturno e Hora Extra Noturna (`02/2025`+):**
  - Habilitado `adicional_noturno` (`+25%`, hora reduzida de `52m30s`, `apply_to_overtime: true`, `block_for_commissioned: true`) para o MPU nos termos do art. 75, caput e parágrafo único, e art. 19, § 1º, da **Lei nº 8.112/1990**, integrado aos divisores regulamentares da **Portaria PGR/MPU nº 78/2019** (`200h`/40h regra geral, `150h`/30h saúde e `100h`/20h médicos) em `NightShiftCard`, `OvertimeCard` e ajudas normativas (`presetInstanceHelp.tsx`).
- **Consistência de AQ e Gratificação de Perícia:**
  - Aplicada a guarda `isAqTitleAllowedForCareer` em `pensionContext.ts` (evitando cômputo de AQ de graduação 5% na base de PSS/Funpresp/IRRF de Analista do MPU, **Portaria PGR/MPU nº 52/2024**, art. 6º) e em `buildOccupationalComposicaoBase` junto com `isSpecificGratificationAllowedForCareer` (**Portaria PGR/MPU nº 90/2019**).
- **Banco de dados e `/admin/normas`:**
  - Criada e aplicada a migration incremental `supabase/migrations/20261216200000_mpu_wave2_occupational_and_night_shift.sql`, atualizado `supabase/catalogs/mpu/mpu.json`, `supabase/tests/baseline_install.sql`, e registradas as fichas do **Decreto nº 877/1993** e da **Resolução CNMP nº 10/2006** além dos vínculos da **Lei nº 8.112/1990**, **Lei nº 8.270/1991** e **Portaria PGR/MPU nº 78/2019**.

## Onda 1 MPU — Precisão, CNE, Elegibilidade e Catálogo Normativo — 16/12/2026

- **Precisão de centavos e inclusão de CNE (competências `07/2026`+ e projeções `2027`/`2028`):**
  - Adicionado `round_base_before_gratification` em `remuneration_model` (habilitado apenas no `power_config` do MPU; padrão `false` para preservar o PJU) e `funcoes_by_period` em `salary_bases` (`mapEffectiveConfigToCourtConfig`, `remunerationModel.ts` e `baseCalculations.ts`).
  - Na tabela vigente desde `01/07/2026` (**Lei nº 15.373/2026**, Anexos I a IV), todos os 26 padrões (VB, GAMPU 140% e remuneração base) e todas as funções/cargos (`FC-1..FC-3`, `CC-1..CC-7` e o novo **`CNE`** em `R$ 12.839,84` na opção 65%, rotulado como `CARGO DE NATUREZA ESPECIAL - CNE`) fecham ao centavo com a tabela oficial.
- **Elegibilidade e guardas de cálculo:**
  - Bloqueada a **Gratificação de Perícia** (35%) para o cargo de Técnico do MPU na UI (`GratificationCard`), na normalização de troca de cargo (`usePayrollFormNormalization`) e no motor (`isSpecificGratificationAllowedForCareer` em `baseCalculations.ts`), conforme **Portaria PGR/MPU nº 90/2019** e art. 16 da Lei nº 13.316/2016.
  - Aplicada a guarda `isAqTitleAllowedForCareer` (AQ de graduação 5% restrito a Técnico, **Lei nº 14.591/2023** e **Portaria PGR/MPU nº 52/2024**, art. 6º) também em `overtimeCalculations.ts` e `nightShiftCalculations.ts`.
- **Ajudas normativas e `/admin/normas`:**
  - Atualizadas as ajudas de AQ (nota de VPNI da Lei nº 14.591/2023 / ADI 7710 e vedação de cômputo dos treinamentos de 40h da GAS conforme **Portaria PGR/MPU nº 52/2024**, arts. 14 e 17, e **nº 64/2026**), Benefícios (**Portarias PGR/MPU nº 30, 31, 32 e 33/2026**, **Portaria PGR/MPU nº 629/2011 consolidada**, **Portaria PGR/MPU nº 350/2010** alterada pela **nº 151/2024** e nota sobre revogação de atos antigos pela **Portaria PGR/MPU nº 93/2022**), Substituição (**Portaria PGR/MPU nº 32/2019**, arts. 12 e 13), Horas Extras (**Portaria PGR/MPU nº 78/2019** — revogadora da nº 707/2006 — com divisores `200`/`150`/`100`, limites e nota da **Portaria nº 121/2026**) e Gratificação de GAS/Perícia/Projeto (**Portarias PGR/MPU nº 61/2016**, **nº 64/2026**, **nº 90/2019**, **nº 346/2025** e **nº 47/2026**, incluindo o limite de 365 dias corridos para Projeto).
  - Cadastradas e revisadas as fichas correspondentes no catálogo `/admin/normas` via `supabase/migrations/20261216190000_mpu_wave1_precision_cne_normas.sql` e migration incremental `supabase/migrations/20261216193000_mpu_wave1_normative_revisions.sql` (incluindo **Portarias PGR/MPU nº 78/2019, nº 121/2026, nº 350/2010, nº 151/2024, nº 629/2011, nº 64/2026 e nº 131/2025**, além dos links oficiais da **Lei nº 15.373/2026** e do **Veto nº 17/2026**).

## Calculadora do MPU (Beta) — 14/12/2026

- Criada a calculadora unificada do **Ministério Público da União e CNMP (`mpu`, status `beta`)** sobre a arquitetura data-driven do motor de agência (`supabase/catalogs/mpu/mpu.json` e migration `20261214200000_register_mpu_beta_power_and_org_config.sql`), consolidando os ramos MPF, MPT, MPM, MPDFT e CNMP no catálogo público (`orgCatalogService.ts`).
- **Estrutura de carreira, remuneração e reajustes (competências `02/2025` a `12/2028`):**
  - **Lei nº 13.316/2016** (arts. 10, 13, 14–20 e Anexos I, IV e V): Analista e Técnico do MPU (`A1–A3`, `B4–B8`, `C9–C13`), **GAMPU** (`140%` via `remuneration_model`), `FC-1` a `FC-3` (integrais) e `CC-1` a `CC-7` (opção `65%`).
  - **Lei nº 14.524/2023** (art. 1º, III): tabela-base inicial vigente desde `01/02/2025`.
  - **Lei nº 15.373/2026** (arts. 1º, I, e 2º — PL nº 3.879/2024): parcela sancionada de `+8%` sobre vencimentos, FC e CC a partir de `01/07/2026` e formalização da Polícia Institucional do MPU.
  - **Veto nº 17/2026** (PL nº 3.879/2024, art. 1º, II e III): parcelas de `+8%` em `01/07/2027` e `+8%` em `01/07/2028` cadastradas como `vetoed`, aplicadas somente no modo de projeção.
- **AQ percentual permanente e gratificações específicas declarativas (`org_capabilities`):**
  - Adicionadas capacidades declarativas `aq`, `specificGratification` e `career` (`src/services/config/orgCapabilities.ts`, `isVrAqPeriod()` e `scripts/catalog/catalogSchema.mjs`), sem travas hardcoded por slug.
  - No MPU (**Lei nº 13.316/2016**, arts. 14–15, e **Portaria PGR/MPU nº 52/2024**, art. 2º), o AQ permanece percentual sobre o vencimento básico em todas as competências (títulos `5%` a `12,5%`; treinamento `2,5%` por 120h até `5%`/240h), sem conversão para VR nem menção à Lei nº 15.292/2025 no holerite ou detalhamento tributário.
  - Card de gratificação específica exibe **GAS** (art. 17), **Gratificação de Perícia** (art. 16) e **Gratificação de Projeto** (art. 16) a `35%` com PSS padrão `false`, mantendo GAE oculta no MPU e exibindo avisos não bloqueantes de cumulação com horas extras.
  - Benefícios do MPU configurados conforme as **Portarias PGR/MPU nº 17/2025** (`R$ 1.784,42`) e **nº 30, 31 e 32/2026** (`R$ 1.860,51` alimentação e `R$ 1.288,47` pré-escolar desde `06/02/2026`), além de Funpresp-Jud (Plano JusMP-Prev) e fichas no catálogo normativo (`/admin/normas`).


## GAS de pesquisa e análise no simulador MPU/CNMP — 15/12/2026

- Incluída no mesmo card a GAS de 25% do vencimento básico para pesquisa e análise formalmente designada (Lei nº 13.316/2016, art. 17, § 2º; Portaria PGR/MPU nº 61/2016, art. 11), nas competências suportadas desde 02/2025. A GAS de segurança institucional permanece em 35% e a GAE do PJU não muda.
- Alíquota versionada em `power_config.specific_gratification_rates`; migração não altera a configuração do órgão nem reclassifica o beta. Ajuda, holerite e cálculo usam a modalidade selecionada.

## Hub Unificado do Poder Judiciário da União (PJU) — 14/12/2026

- Unificado o ponto de entrada do Poder Judiciário da União na Home sob o card **Poder Judiciário da União (PJU)** (`/simulador/pju`), evoluindo `catalogCalculatorGroups.ts` com o modelo declarativo de **Hubs de Poder** (reutilizável para outros poderes). A busca da Home aceita todas as siglas do PJU (`JMU`, `STM`, `CJF`, `TRF-1..6`, `STF`, `STJ`, `TST`, `TRT`, `TSE`, `TRE`, `TJDFT`, `CNJ`) e exibe atalhos diretos para o tribunal correspondente ou para a Regra geral.
- Criada a tela de seleção obrigatória de tribunal em `/simulador/pju` (`HubOrgSelectorView`) e o seletor rápido na calculadora (`HubOrgSwitcherModal` no cabeçalho e resumo na etapa Competência), preservando dados comuns e higienizando apenas campos incompatíveis na troca entre tribunais (`sanitizeStateForOrgSwitch`).
- Cadastrado o perfil **`pju-geral`** (`supabase/catalogs/pju/pju-geral.json` e migration `20261214190000_register_pju_geral_org_config.sql`) com as regras comuns do PJU (Lei nº 11.416/2006 e Lei nº 15.293/2025) e da Lei nº 8.112/1990 (horas extras 40h/200 art. 73 e auxílio-natalidade art. 196), mantendo desabilitadas verbas dependentes de regulamento local (diárias locais, penosidade, adicional noturno, GECC, indenização de transporte, GAACTA e licenças locais).

## Auxílio-Natalidade na Justiça Federal (CJF e TRFs) — 14/12/2026

- Habilitado o módulo `birth_allowance_rules` e a capacidade `org_capabilities.birthAllowance` (`normativeProfile: "cjf"`) no catálogo e na configuração da Justiça Federal (`cjf`), com fundamento no art. 5º, caput e § 1º, da **Resolução CJF nº 2/2008** (redação dada pela **Resolução CJF nº 542/2019**), compartilhando a referência global do menor vencimento básico federal desde `2023-05`.

## Auxílio-Natalidade na JMU e referência global do menor vencimento — 14/12/2026

- Adicionado o registro global versionado `federal_min_basic_salary_reference` em `global_config` (com validação e preservação de histórico em `AdminService` e `AdminGlobal`), contemplando as competências a partir de `2023-05` com o valor oficial de R$ 718,58 (**Portaria SGPRT/MGI nº 2.100/2023**, art. 2º, de 01/05/2023 a 31/03/2026; e **Portaria SGP/MGI nº 3.887/2026**, arts. 2º e 4º, a partir de 01/04/2026).
- Habilitado o módulo data-driven `birth_allowance_rules` na JMU (**Ato Normativo STM nº 613/2023**, art. 17 e §§ 1º a 4º), com card em Créditos Eventuais no padrão do contador de Dependentes para IR (mínimo 1 nascituro e acréscimo de 50% por nascituro excedente em parto/adoção múltipla), isenção de IR/PSS/Funpresp, exclusão do teto remuneratório e memória nas exportações PDF/Excel.

## Alertas de GAE/GAS e desconto proporcional na substituição — 14/12/2026

- O card de Gratificação Específica exibe alerta na frente do card quando houver FC/CJ ativa em Dados Básicos e mantém no ícone de ajuda a regra de vedação de acumulação prevista na Lei nº 11.416/2006 (art. 16, § 2º para GAE; art. 17, § 2º, redação dada pela Lei nº 15.285/2025, para GAS com ressalva a unidades de segurança).
- O card de Substituição de Função e o modo de substituição de função em Horas Extras detectam GAE/GAS marcada, exibem alerta normativo e habilitam por card a opção de desconto proporcional da gratificação (`descontarGratEspecifica`, marcada por padrão e desmarcável nos casos de exceção legal).

## Desempenho da calculadora — revisão de 13/12/2026

- A edição da folha evita uma renderização extra por mudança de entrada e preserva o cálculo válido mais recente.
- A composição de créditos eventuais evita consultar GAACTA e licenças quando as três verbas estão inativas.

## Retroativos previdenciários — 13/12/2026

- A edição individual do regime ou da participação na Funpresp preserva a seleção anterior dos retroativos legados, como já ocorria na edição em lote.

## Recálculo da folha — 13/12/2026

- A calculadora recalcula quando os parâmetros enviados ao motor mudam. Campos exclusivos de impressão preservam o cálculo atual.
- O piloto de abate-teto informa quando as datas de uma substituição precisam ser corrigidas, inclusive com bruto manual.

## Retirada dos fallbacks normativos — 12/12/2026

- JMU e CJF passam a usar os blocos de configuração confirmados nos dois bancos. O mapeador lê a tabela histórica de IR e o estado de cada parcela de reajuste do cadastro, e o resolvedor de capacidades dispensa ramificações por slug.
- O redirecionamento de `/simulador/stm` preserva parâmetros, fragmentos e a reabertura de holerites antigos. O serviço mantém erros distintos para cadastro ausente e falha operacional.

## Desempenho da calculadora — 13/12/2026

- O motor reaproveita os cálculos da mesma folha no abate-teto e nas deduções. O formulário e o motor compartilham as tabelas de remuneração por órgão e período.

## GAACTA indenizatória no fechamento do 13º — 12/12/2026

- O 13º aceita a GAACTA indenizatória discriminada no contracheque como crédito separado da segunda parcela. A simulação valida CJ e regra vigente, preserva as bases de IR e previdência e evita repetir a GAACTA mensal no fechamento.

## Encaminhamento dos links antigos do STM — 12/12/2026

- Após o ensaio com HTTP 307 no preview, a configuração da Vercel passa a encaminhar `/simulador/stm` para `/simulador/jmu` com HTTP 308. A navegação interna preserva parâmetros, fragmento e estado, com substituição no histórico. O simulador abre a etapa indicada pelo fragmento.
- O ensaio no Chrome confirmou a reabertura de um holerite sintético com o slug legado pela lista e pelo detalhe. O alias de configuração e os fallbacks seguem ativos.

## Homologação da configuração de JMU e CJF — 11/12/2026

- O Item 11 registra a carga de configuração em homologação, a equivalência com os fallbacks atuais e as verificações pendentes para produção. A revisão explicita as capacidades de diárias e horas extras, a GAACTA usada na simulação desde 06/2026 e as parcelas do art. 1º da Lei nº 15.293/2025, incluindo os dois dispositivos do Veto nº 45/2025.

## Compatibilidade do cronograma de reajustes — 11/12/2026

- O cronograma usa as marcações de veto gravadas na configuração. A compatibilidade provisória com o Veto nº 45/2025 da Lei nº 15.293/2025 fica restrita às parcelas legadas do PJU de julho de 2027 e julho de 2028. O simulador mantém a opção de projeção dessas parcelas.
- Um reajuste sem marcação de veto em janeiro de 2027 de outro poder usa a tabela da competência, sem aviso de veto. A interface usa a referência e a fonte da parcela quando esses dados estão disponíveis.

## Integridade do versionamento de configurações — 11/12/2026

- Índices únicos parciais garantem uma versão ativa por chave global e por combinação de poder e chave. As RPCs bloqueiam a versão anterior, preservam a identidade da configuração e recusam origens encerradas ou vigências inválidas.
- O serviço administrativo valida vigências e a preservação das chaves históricas de IR, PSS e RGPS. As duas RPCs foram ensaiadas em transações concorrentes em homologação.

## Ensaio de instalação limpa do banco — 11/12/2026

- O comando `npm run test:clean-install` aplica em PGlite o bootstrap de teste e o baseline estrutural, verifica o catálogo e carrega as migrations posteriores ao corte. O item 08 do plano registra os resultados do baseline e da tentativa de reexecutar a cadeia histórica em banco vazio.

## Fechamento da folha em centavos — 11/12/2026

- O motor arredonda cada rubrica publicada ao centavo mais próximo e soma esses valores para obter bruto, descontos e líquido. O hook repassa os totais do motor. Diárias entram no consolidado pelo líquido da apuração própria.
- A composição das bases e os parâmetros das tabelas do RPPS e do IR foram preservados. A regressão da JMU de novembro de 2026 reproduz o PSS de R$ 2.145,61 e o IRRF de R$ 3.630,14 sem truncamento. A validação cobre persistência local e exportações em PDF e XLSX.

## Zero explícito no auxílio-alimentação e no auxílio pré-escolar — 10/12/2026

- Campos vazios usam o valor da competência. Digitar zero zera o benefício na simulação e o modo escolhido fica registrado no holerite.
- A reabertura de holerites antigos preserva os créditos salvos, inclusive a linha proporcional e o total pré-escolar em centavos.
- O motor usa a mesma referência de alimentação para a folha e para o desconto nas diárias.

## Borda alidTo inclusiva nas tabelas de IR — 10/12/2026

- A vigência das tabelas mensais de IR e das regras de IR-EA/RRA passa a tratar alidTo como último dia de vigência, igual ao global_config e ao monthlyRule.ts, por um helper único. Sem alteração de valores nem de tabelas; o efeito só aparece em datas iguais ao último dia de vigência.

## Item 10 do plano concluído — 10/12/2026

- O plano de evolução técnica registra a conclusão do Item 10 (busca de holerites com termo escapado, PR #12). Sem impacto em cálculo ou ato normativo.

## Busca de holerites sem injeção de filtro — 10/12/2026

- A busca textual em /minha-area/holerites passa a citar o termo no filtro .or() do PostgREST e a escapar os curingas %, _ e \, de modo que vírgulas, parênteses e aspas digitados pelo usuário não alteram o predicado nem causam erro HTTP 400. Sem impacto em cálculo ou ato normativo; o isolamento por usuário continua garantido pela RLS de user_payslips.

## GAE/GAS personalizada na folha mensal — 10/12/2026

- O motor usa a GAE/GAS apurada no bruto para compor IR mensal, PSS, Funpresp, horas extras e adicional noturno nas competências já cobertas por cada módulo. A base padrão dos arts. 16, § 1º, e 17, § 1º, da Lei nº 11.416/2006, as opções de incidência e a referência de elegibilidade da substituição foram preservadas. A composição das horas continua seguindo o art. 7º da Resolução STM nº 374/2025, os arts. 46 e 51 da Resolução CJF nº 4/2008 e, para o adicional noturno da JMU, o art. 10 do ATN STM nº 683/2023 na redação do ATN nº 737/2024.

## Adicional noturno no piloto do teto e conciliação do IR mensal — 10/12/2026

- Nas competências com piloto ativo (cobertura inicial de JMU e CJF a partir de 11/2026), adicional noturno ordinário positivo deixa a folha fora do recorte homologado. Os dados ficam disponíveis para edição e o simulador bloqueia o abate e o resultado definitivo. Referências consultadas: Resolução CNJ nº 14/2006, arts. 1º a 4º; Resolução CJF nº 4/2008, arts. 51 e 52; ATN STM nº 683/2023, art. 10, na redação do ATN nº 737/2024.
- O IR mensal continua apurado sobre o conjunto dos rendimentos sujeitos à incidência. O holerite distribui o acréscimo de GECC e adicionais ocupacionais em centavos sem descontar efeitos marginais sobrepostos de horas extras e substituição. A atribuição reutiliza a tabela e as deduções da folha, inclusive a redução desde 01/2026 do art. 3º-A da Lei nº 9.250/1995, incluído pela Lei nº 15.270/2025 e regulamentado pela IN RFB nº 2.299/2025.

## Consolidação de TRFs em `cjf` e separação `global` vs. `federal` no Catálogo de Normas — 10/12/2026

- **Limpeza e escopo no Catálogo de Normas (`/admin/normas`, `supabase/migrations/20261210004500_normative_catalog_cleanup_trfs_and_federal_scope.sql`):**
  - Remove `trf1`–`trf6` das opções do catálogo ([normativeCatalog.ts](src/services/admin/normativeCatalog.ts)) e da RPC `admin_save_normative_act`, consolidando os vínculos repetidos das **Resoluções CJF nº 971/2025** (Arts. 1º a 4º, `2026-01` a `2026-06-07`) e **nº 987/2026** (Arts. 1º a 4º e 7º, I e II, `2026-06` e `2027-01`) diretamente em `cjf` (`CJF / Justiça Federal`).
  - Separa os escopos transversais do catálogo entre **`global` (nacional — todos os entes)** (IRRF/RRA, CF/88, EC nº 135/2024, STF Tema 639, Lei nº 14.520/2023, Lei nº 8.212/1991 e parte RGPS das Portarias Interministeriais MPS/MF nº 6/2025 e nº 13/2026) e **`federal` (União — servidores civis)** (EC nº 103/2019 art. 11, Lei nº 10.887/2004, Lei nº 12.618/2012, Lei nº 8.112/1990, Lei nº 8.270/1991, Portaria SGP/MGI nº 3.887/2026 e parte RPPS das Portarias MPS/MF nº 6/2025 e nº 13/2026), ajustando `filterCatalog` e `scripts/test-normative-catalog.mjs`.

## Auditoria e atualização de normas globais, `global_config` histórico e catálogo normativo — 10/12/2026

- **Versionamento temporal em `global_config` (`supabase/migrations/20261210003000_global_config_historical_payroll_and_rgps_2025.sql`):**
  - `ir_deduction`: adiciona metadados mensais `payroll` (`simplifiedDeduction` e `reductionApplicable: false`) nas tabelas históricas `2024_fev` e `2025_jan` (R\$ 564,80) e `2025_maio` (R\$ 607,20), preservando integralmente faixas, deduções, regras de RRA e a tabela `2026_jan`.
  - `rgps_tables`: adiciona a tabela progressiva do RGPS de **2025** (`2025-01-01` a `2025-12-31`, teto R\$ 8.157,41, **Portaria Interministerial MPS/MF nº 6/2025**, Anexo II), preservando a tabela de **2026** (`2026-01-01` a `2026-12-31`, teto R\$ 8.475,55, **Portaria Interministerial MPS/MF nº 13/2026**).
  - `periculosidade_pay` e `penosidade_pay`: padroniza as URLs oficiais do Planalto (`l8270.htm` e `d9580.htm` sem parâmetros de rastreamento), sem alterar percentuais nem incidências.
- **Catálogo de Normas Globais (`/admin/normas`, `supabase/migrations/20261210003500_normative_catalog_global_laws_audit.sql`):**
  - Reclassifica para escopo `global` preservando UUIDs a **Lei nº 14.520/2023** (art. 1º, I a III — subsídio STF / teto constitucional, `2023-04` em diante) e a **Portaria SGP/MGI nº 3.887/2026** (arts. 2º e 4º — maior vencimento básico federal para GECC, `2026-04` em diante).
  - Adiciona vínculos `global` nos atos transversais já cadastrados (**Lei nº 7.713/1988**, art. 12-A; **Decreto nº 9.580/2018**, arts. 36 e 677–681; **Lei nº 10.887/2004**, art. 4º; **Lei nº 12.618/2012**, arts. 1º–3º e 16; **Lei nº 8.212/1991**, arts. 20 e 28; **Lei nº 8.270/1991**, art. 12; **Lei nº 8.112/1990**, arts. 38, 40–41, 58–60, 61–78 e 76-A; **STF Tema 639**).
  - Cadastra 10 atos globais estruturantes ausentes e suas relações normativas para competências de `2024-02` a `2026-12`: **CF/1988** (art. 37, XI e § 11), **EC nº 103/2019** (art. 11), **EC nº 135/2024** (altera art. 37, § 11, da CF/88), **Lei nº 9.250/1995** (art. 4º, III, i e § 2º; vinculada à **Lei nº 15.270/2025**), **Lei nº 11.482/2007** (art. 1º, X), **Lei nº 15.191/2025** (art. 1º), **IN RFB nº 1.500/2014** (arts. 36–40), **IN RFB nº 2.299/2025** (art. 1º / Anexo X), **Portaria Interministerial MPS/MF nº 6/2025** (Anexos II e III e art. 7º) e **Portaria Interministerial MPS/MF nº 13/2026** (Anexos II e III e art. 7º).
- **Documentação e testes:** atualiza [TETO_REMUNERATORIO.md](src/docs/regras/TETO_REMUNERATORIO.md), [PERICULOSIDADE.md](src/docs/regras/PERICULOSIDADE.md), [PENOSIDADE.md](src/docs/regras/PENOSIDADE.md), [tests/irEaConfig.test.ts](tests/irEaConfig.test.ts) e [tests/commissionEngine.test.ts](tests/commissionEngine.test.ts).

## Escopo global no Catálogo de Normas e classificação da Lei nº 15.270/2025 — 09/12/2026

- Adiciona a opção `global` (`Global (todos os órgãos)`) em `organs` e na RPC `admin_save_normative_act` (`supabase/migrations/20261209211500_normative_catalog_global_org.sql`), fazendo com que normas globais também apareçam nos filtros por órgão específico em `/admin/normas`.
- Classifica o vínculo da **Lei nº 15.270/2025** em `normative_acts` como `global`.

## Correção de IRRF progressivo/redutor 2026 (Lei nº 15.270/2025), tabela de IR expirada e arredondamento de substituição — 09/12/2026

- **Motor de IRRF para servidores efetivos (`src/services/agency/engine/payrollIncomeTax.ts`):**
  - Aplica a tabela progressiva vigente e a redução mensal instituída pela **Lei nº 15.270/2025** (art. 3º-A da Lei nº 9.250/1995, regulamentada pela **IN RFB nº 2.299/2025** / Anexo X da IN RFB nº 1.500/2014) para competências a partir de **01/2026** em Férias (`vacationCalculations.ts`), IRRF Mensal (`deductionsCalculations.ts`) e 13º Salário (`thirteenthCalculations.ts` e `thirteenthLedger.ts`), preservando a dedução legal de dependentes sem substituição automática pelo desconto simplificado.
- **Normalização de `tabelaIR` expirada em snapshots restaurados (`usePayrollFormNormalization.ts`, `DynamicPayrollForm.tsx`):**
  - Integra a verificação de vigência ao restaurar holerites salvos para atualização automática da `tabelaIR` expirada (ex.: `2025_maio` em competência `2026`) quando houver tabela vigente correspondente.
- **Arredondamento prévio na Substituição de Função (`substitutionCalculations.ts`):**
  - Arredonda a função de destino, `currentFunctionPay` e a base de abatimento para 2 casas decimais antes da diferença mensal, alinhando o cálculo pós-reajuste às tabelas oficiais publicadas em reais e centavos.

## Tabela mensal de IR ao reabrir holerites — 09/12/2026

- Ao restaurar um holerite, substitui a tabela de IR guardada sem vigência confirmada no mês quando há uma única tabela vigente na configuração. A apuração de insalubridade usa a mesma validação de vigência que o formulário.

## Insalubridade na folha com férias — 09/12/2026

- Remove a confirmação de férias do card de Insalubridade e do motor. A folha usa a composição definida no card de Férias, inclusive ajustes informados em **Outras parcelas**.

## Insalubridade lançada com férias ou 13º — 09/12/2026

- O card de Insalubridade permite confirmar separadamente quando o lançamento fica fora da referência de férias e de 13º. A folha prossegue após a confirmação das referências ativas. Um card de 13º sem parcelas selecionadas deixa de gerar pendência. A correção trata a composição da simulação e não altera as incidências previstas em norma.

## Redesign visual e melhorias de UX no Simulador — 09/12/2026

- Redesenha a estrutura e navegação do simulador (`src/pages/Calculator.tsx`, `src/index.css`, `CalculatorHeader.tsx`, `CalculatorSearch.tsx`, `CalculatorNavigation.tsx`, `CalculatorStepHeader.tsx`, `calculatorSections.ts`, `calculatorStepBadges.ts`, `ActionFooter.tsx`, `MobileResultsBar.tsx`, `CalculatorStatusView.tsx`) na identidade editorial `brand-ink` / `brand-blue` / `brand-sky`:
  - Cabeçalho escuro com filete em gradiente da marca e busca compacta expansível no mobile;
  - Shell desktop amplo em 3 colunas com `LivePayslipSidebar` fixo (`>= 1280px`) exibindo resumo em tempo real (Líquido, Créditos, Descontos, barra proporcional e prévia de rubricas) e oculto na etapa `Resultado`;
  - Navegação das 12 etapas (§4.0) organizada em 4 grupos conceituais com badges contextuais (competência, contadores de verbas ativas e alertas de pendência) e barra de progresso por etapa;
  - Rodapé móvel (`MobileResultsBar`) alinhado à §4.6 com valor líquido fixo, CTA `Exportar` colapsável e zero transbordo horizontal.
- Unifica os tokens de formulário, cabeçalhos, catálogo de verbas e calculadora de campo (`styles.ts`, `CalculatorCardHeading.tsx`, `RubricCardHeading.tsx`, `PresetControlsSection.tsx`, `RubricEditorDialog.tsx`, `PresetInstanceCard.tsx`, `ManualRubricasSection.tsx`, `GlobalSettings.tsx`, `CompetenceCeiling.tsx`, `ObservationsSection.tsx`, `DynamicPayroll*Section.tsx`, `FieldCalculator.tsx`), adicionando atalhos rápidos de inclusão no estado vazio (filtrados por `org_capabilities`) e modal editorial do catálogo de rubricas (§4.8).
- Redesenha a etapa `Resultado` e as memórias de auditoria (`CalculatorResultStep.tsx`, `ResultsOverview.tsx`, `ResultsSummary.tsx`, `AbateTetoDetails.tsx`, `PensionMemory.tsx`, `IrEaMemory.tsx`) com cartão editorial `brand-ink`, barra proporcional Líquido vs. Descontos, atalhos opcionais de Salvar/PDF/Excel, tabela de detalhamento (créditos antes dos débitos §4.5 e sem prefixo `(-)` §4.2) e cartões de memória padronizados, sem impacto nas regras ou no motor de cálculo (`src/services/agency/**`).

## Redesign das páginas institucionais, Acesso e Minha Área — 08/12/2026

- Redesenha `src/pages/About.tsx` (`/quem-somos`), `src/pages/Donate.tsx` (`/apoiar`) e `src/pages/Privacy.tsx` (`/privacidade`) com cabeçalhos editoriais em `brand-ink`, seções alternadas em claro/escuro, alinhamento ao foco em simulador de holerites e contracheques, atualização de `document.title` e preservação integral do fluxo Pix/QR em `/apoiar`.
- Redesenha `src/pages/UserAccess.tsx` (`/acesso`) em layout editorial split preservando login, cadastro beta fechado, CPF e recuperação de senha, e `src/pages/UserDashboard.tsx` (`/minha-area`) com resumo de holerites salvos, últimos registros e atalho para o catálogo de órgãos (`/beta-access#simulators`).
- Redesenha `src/pages/UserPayslipsPage.tsx` (`/minha-area/holerites`) e `src/pages/UserPayslipDetailPage.tsx` (`/minha-area/holerites/:id`) com cabeçalhos em `brand-ink`, KPIs financeiros, barra proporcional Líquido vs. Descontos, detalhamento de créditos/débitos/diárias e feedback inline de salvamento.
- Estende o cabeçalho escuro harmonizado em `src/components/MainLayout.tsx` para `/quem-somos`, `/apoiar`, `/privacidade` e `/minha-area*`.

## Redesign da página inicial (`/beta-access`) com foco em holerites e contracheques — 08/12/2026

- Atualiza `src/components/Home/HomeHero.tsx`, `src/components/Home/home-hero.css` e `src/components/Home/PayslipSpecimen.tsx` com Hero editorial em `brand-ink`, copy explícita de simulador especializado em holerites e contracheques e demonstrativo realista interativo com 4 cenários ilustrativos (`Mensal`, `Férias`, `13º`, `Função + HE`), códigos de rubrica e barra Líquido vs. Descontos.
- Cria `src/components/Home/PayslipCapabilitiesSection.tsx` (bento grid de conferência rubrica por rubrica, verbas sazonais/extraordinárias, regras por competência/órgão e exportação PDF/Excel + histórico) e refina `OrgCatalogSection.tsx`, `OrgCatalogCard.tsx`, `UpcomingOrgsPanel.tsx`, `HowItWorksSection.tsx`, `HomeFaqSection.tsx` e `HomeClosingCta.tsx`.
- Harmoniza o cabeçalho em `/beta-access` e atualiza o rodapé em `src/components/MainLayout.tsx`, organiza as 6 seções em `src/pages/Home.tsx` e atualiza `<title>` e meta tags em `index.html`, sem impacto em regras ou motor de cálculo.

## Reforço visual e atalhos na Hero da página inicial — 08/12/2026

- Centraliza o carregamento do catálogo em `src/pages/Home.tsx`, repassando `items` e `loading` para `HomeHero` e opcionalmente para `src/components/Home/OrgCatalogSection.tsx` (preservando o comportamento autônomo em testes sem props).
- Enriquece `src/components/Home/HomeHero.tsx` com assinatura geométrica em cápsulas sem blur, filete da marca no eyebrow, bloco dinâmico de acesso rápido para órgãos disponíveis e faixa estrutural inferior em três colunas.
- Atualiza `src/components/Home/PayslipSpecimen.tsx` com cabeçalho em `brand-ink`, alternância ilustrativa entre cenários (`Mensal` e `Com férias`) e barra proporcional visual de líquido versus descontos.

## Nova página inicial com a identidade do novo logo — 08/12/2026

- Substitui `src/assets/logo.png` (512×512) e `public/favicon.png` (192×192) pelo novo logo em fita "S" com fundo transparente e recorte centralizado.
- Adiciona a paleta `brand` (`ink`, `blue`, `blue-dark`, `sky`, `teal`, `green`) em `tailwind.config.js` e ajusta o dimensionamento do logo em `src/components/MainLayout.tsx`.
- Recria a página inicial (`/beta-access` em `src/pages/Home.tsx`) sem impacto em regras ou motor de cálculo:
  - `src/components/Home/HomeHero.tsx`: layout editorial com chamada direta, ações para o catálogo e explicação do cálculo, e linha de destaque com o gradiente da marca.
  - `src/components/Home/PayslipSpecimen.tsx`: demonstrativo ilustrativo em tabela semântica (créditos antes dos débitos, números tabulares e barra lateral no gradiente da marca).
  - `src/components/Home/OrgCatalogSection.tsx` e `src/components/Home/OrgCatalogCard.tsx`: cabeçalho em duas colunas com contagem de simuladores disponíveis, busca e abas neutras mantendo a lógica e atributos originais.
  - `src/components/Home/HowItWorksSection.tsx`: etapas do cálculo (`01`–`03`) e camadas normativas em cápsulas (`Regras gerais`, `Carreira` e `Órgão`), substituindo a antiga seção "Recursos Exclusivos".
- Resolve o conflito de merge com `c4c63f3` (marcadores publicados em `24f714a`), mantendo a nova Home e preservando `ComingSoon.tsx` e `HomeBrandArtwork` vindos de `c4c63f3`.

## Encerramento do Item 06 (limpeza completa do histórico do Git) — 07/12/2026

- Remove o arquivo obsoleto `src/utils/auth/admin.ts` (sem chamadores) e a referência literal em `scripts/test-p1-security.mjs` antes da reescrita do histórico.
- Reescreve todos os commits das 13 branches (`main` e 12 branches anteriores) via `git-filter-repo` com backup prévio em bundle verificado, removendo `.env.local`, credenciais PostgreSQL, tokens JWT, senha fixa legada e dados pessoais reais das migrations históricas.
- Publica o histórico limpo no remoto (`force push --all`), expira `reflog`/`gc` localmente e confirma `0` ocorrências em varredura completa (`--all`) + suíte P0/P1/P2/exports/typecheck/audit aprovada.

## Encerramento do Item 01 (rotação da senha do PostgreSQL e remoção do secret) — 07/12/2026

- Registra a conclusão do **Item 01** em `src/docs/PLANO_SEGURANCA.md`: senha de produção rotacionada em `govzmfpwrbsmqgzjtfmt`, `DATABASE_URL` removido de *Actions secrets* no GitHub, ausência confirmada de `.env.local` local e de projeto dev `fdzuykiwqzzmlzjtnbfi`, além de verificação limpa em `pg_stat_activity`.

## Validação da Matriz de Aceite (`24/24`), Auth (Item 08) e Security Advisor — 07/12/2026

- Adiciona `supabase/tests/acceptance_matrix_rollback.sql` e executa a Matriz de Aceite completa no projeto de produção (`govzmfpwrbsmqgzjtfmt`) em transação única com rollback automático (`MATRIX_ALL_PASSED: 24/24 checks verified`, `residual_matrix_users = 0`), validando os 6 perfis (`anon`, usuário ativo A, usuário ativo B, conta suspensa, admin `aal1` e admin `aal2`) e o hook `hook_before_user_created`.
- Revalida `Authentication -> Rate Limits`, `Attack Protection` e `Security Advisor` (`0` erros, `16` avisos vs `25` originais) e documenta formalmente em `src/docs/PLANO_SEGURANCA.md` as mitigações e o prazo da exceção de `Leaked Password Protection` (restrito ao plano Pro+).

## Ativação estrita de MFA administrativo (`aal2`) e validação ao vivo da CSP — 07/12/2026

- Registra que os dois administradores validaram o login com o segundo fator (TOTP) após a ativação de `aal2` estrito (Item 04 concluído em código, banco e acesso).
- Confirma `2/2` administradores habilitados com fator TOTP verificado em produção e aplica `supabase/migrations/20261207235900_p1_enforce_strict_admin_aal2.sql` em `govzmfpwrbsmqgzjtfmt`, tornando `aal2` obrigatório em `public.is_admin_user()` (Item 04).
- Valida o deploy `466ee5e` em `https://www.salariodoservidor.com.br` com `Content-Security-Policy` efetiva ativa, `Report-Only` ausente e zero bloqueios ou falhas visuais/funcionais (Item 11 concluído).
- Atualiza `src/docs/PLANO_SEGURANCA.md`.

## Promoção de CSP efetiva, varredura em CI e ajuste de perfil administrativo — 07/12/2026

- Promove a política completa de `Content-Security-Policy` em `vercel.json` (`default-src`, `script-src`, `style-src`, `font-src`, `img-src`, `connect-src`, `worker-src`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `upgrade-insecure-requests`) após validação ao vivo em `https://www.salariodoservidor.com.br` (`/`, `/simulador/jmu`, `/apoiar`, `/acesso`, `/login`, `/version.json`), substituindo `Content-Security-Policy-Report-Only`.
- Adiciona `scripts/scan-secrets.mjs` (`npm run security:scan`) e `.github/workflows/security_checks.yml` para varredura automática de segredos e padrões inseguros em PRs e pushes na `main` (Item 06).
- Atualiza `src/services/user/profileService.ts` para não repetir chamadas `ensure_my_profile` na mesma sessão após recusa em contas exclusivamente administrativas sem perfil beta (eliminando ruído HTTP 400 observado em produção).
- Atualiza `scripts/test-p2-security.mjs` e `src/docs/PLANO_SEGURANCA.md`.

## Endurecimento P2 de segurança (Dependências, HTTP headers, Vite e Automação) — 07/12/2026

- **Item 10 (Dependências e exportações):**
  - Remove o pacote vulnerável `xlsx` e introduz gerador OOXML síncrono próprio em `src/utils/xlsxWriter.ts` usando `fflate@^0.8.4`.
  - Atualiza `jspdf` para `^4.2.1`, `jspdf-autotable` para `^5.0.9` (migrado para chamada funcional `autoTable(doc, ...)` em `src/services/exportService.ts`) e `react-router-dom` para `^7.18.7`, zerando vulnerabilidades em produção (`npm audit --omit=dev`: `9 → 0`; total incl. dev: `20 → 2` restritas a `vite`/`esbuild` de build local).
  - Atualiza `scripts/test-export-files.mjs` para leitura via `fflate` e cobertura de escaping XML/acentos e ajusta resolução ESM (`module-sync`) nos 3 scripts SSR que importam `react-router-dom`.
- **Item 11 (Cabeçalhos HTTP e CSP):**
  - Configura em `vercel.json` os cabeçalhos `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Content-Security-Policy` (`frame-ancestors 'none'; object-src 'none'; base-uri 'self'`) e `Content-Security-Policy-Report-Only`, preservando o rewrite SPA.
- **Item 12 (Vite, scripts e GitHub Actions):**
  - Remove a exposição de `process.env.API_KEY` e `process.env.GEMINI_API_KEY` de `vite.config.ts` (bundle `dist/` auditado sem marcadores de segredo).
  - Suspende o cron automático em `.github/workflows/daily_seed.yml`, restringe `permissions: contents: read`, fixa actions por SHA completo em `daily_seed.yml` e `calculator_modules.yml`, usa `npm ci --ignore-scripts`, passa inputs exclusivamente por `env:` e protege segredos via `environment: seed`.
  - Endurece `scripts/daily_seed.mjs`, `scripts/lib/pg-client.mjs`, `scripts/migrate.ts`, `scripts/migrate_prod.ts`, `scripts/seed_prod.ts`, `scripts/inspect_db_value.js`, `scripts/verify_and_migrate.js` (TLS estrito + verificação de host `EXPECTED_DB_HOST` + validação estrita de entradas), desabilita o legado `scripts/run-migration.js` e adiciona a suíte `scripts/test-p2-security.mjs`.
- Registra a confirmação independente da chave Pix pelo titular em `src/docs/PLANO_SEGURANCA.md` (Item 02 concluído nas caixas de verificação, restando apenas o teste da matriz de aceite em homologação).
- Atualiza `src/docs/PLANO_SEGURANCA.md` com as entregas de P2, comparativo de auditoria e pendências operacionais em ambiente.

## Endurecimento P1 de segurança (Auth, RLS, RPCs, MFA e privacidade local) — 07/12/2026

- Aplica e verifica em produção (`supabase/migrations/20261207230000_p1_security_hardening_auth_rls_and_rpcs.sql`):
  - Migra `public.admin_allowlist` para vínculo único com `auth.users(id)` (`user_id` PK + FK `ON DELETE CASCADE`), adiciona auditoria (`public.admin_allowlist_audit` + `trg_admin_allowlist_audit`) e trava de remoção/desabilitação do último administrador habilitado (`protect_last_enabled_admin` e `admin_delete_user`).
  - Atualiza `public.is_admin_user()` para exigir conta ativa e `aal2` quando o administrador já possui fator MFA verificado, cria `public.is_admin_account_candidate()` e prepara `supabase/migrations/20261207235900_p1_enforce_strict_admin_aal2.sql` para ativação após o cadastro de MFA pelos dois administradores.
  - Cria `public.hook_before_user_created(jsonb)` (habilitado em `Authentication -> Hooks`), `public.is_active_beta_user()` e `public.ensure_my_profile()`, removendo `can_signup` e `upsert_profile_on_signup` da exposição pública; reconcilia `admin_version_global_config` e `admin_version_power_config`; revoga `EXECUTE` de `PUBLIC` e `anon` em todas as funções privilegiadas (zerando os 11 avisos `Public Can Execute SECURITY DEFINER Function` no Security Advisor).
  - Revoga privilégios excessivos (`PUBLIC`, `TRUNCATE`, `TRIGGER`, `REFERENCES`) nas tabelas de `public`, restringe `shared_tables` e `regime_tables` à escrita admin, limita `UPDATE` de `user_profiles` apenas à coluna `full_name` e aplica `is_active_beta_user()` nas políticas de `user_profiles` e `user_payslips`.
- Ativa `Confirm email` e `Minimum password length = 8` no Supabase Auth (mantendo novos cadastros públicos fechados até o aceite da matriz).
- Remove dados pessoais reais das migrations históricas (`supabase/migrations/20260305_user_area_auth_and_payslips.sql` e `supabase/migrations/20260306_admin_users_management_and_password_recovery.sql`) na versão corrente.
- Endurece o frontend:
  - Fluxo de MFA TOTP administrativo em `adminAccessService.ts`, `useUserAuth.ts`, `AdminMfaCard.tsx`, `AdminRoute.tsx`, `Login.tsx`, `AdminHub.tsx` e visualização de UUID em `AdminUsers.tsx`.
  - Redirecionamento interno seguro em `src/utils/safeRedirect.ts` e `src/pages/UserAccess.tsx`, além de adaptação de `userAuthService.ts` e `profileService.ts` para confirmação de e-mail e `ensure_my_profile`.
  - Elimina persistência automática de dados salariais nas chaves globais de `localStorage` (`useCalculator.ts`, `calculatorState.ts`, `useCalculatorRestore.ts`, `Calculator.tsx`), limpa chaves legadas na inicialização e coordena limpeza em memória/entre abas via `src/utils/privateSessionStorage.ts` e `src/contexts/AuthContext.tsx`.
- Adiciona suíte `scripts/test-p1-security.mjs` e atualiza asserções em `tests/pensionPending.test.ts` e `tests/pensionStage2Integration.test.ts`.

## Contenção P0 de segurança (Pix, Storage, cadastros e scripts) — 07/12/2026

- Aplica e verifica em produção (`supabase/migrations/20261207220000_p0_hardening_site_settings_and_storage.sql`) o bloqueio de escrita comum em `public.site_settings` e `storage.objects` (bucket `assets`), restringindo alterações a `public.is_admin_user()`, limitando leitura pública às chaves `pix_key` e `pix_qrcode_url`, removendo listagem geral do bucket, restringindo uploads a `qrcodes/*.{png,jpg,jpeg,webp}` até 2 MB e criando a trilha `public.site_settings_audit` com trigger.
- Desabilita novos cadastros públicos no Supabase Auth de produção (`Allow new users to sign up = false`, mantendo login e recuperação de senha ativos) e trata a suspensão em `src/pages/UserAccess.tsx`.
- Endurece `src/services/settingsService.ts`, `src/services/pixValidation.ts`, `src/lib/supabase.ts`, `src/components/DonationModal.tsx`, `src/pages/Donate.tsx` e `src/components/Admin/DonationSettingsCard.tsx` para validar chave Pix e URLs confiáveis de QR Code no Storage oficial, ocultar pagamento quando inválido e gerar uploads versionados sem `upsert`.
- Remove credenciais literais e TLS `rejectUnauthorized: false` de 10 scripts em `scripts/`, centralizando o acesso PostgreSQL em `scripts/lib/pg-client.mjs` com variáveis de ambiente obrigatórias e validação TLS; adiciona testes em `scripts/test-p0-security.mjs`.
- Mantém pendente, por decisão do usuário, a rotação da senha do PostgreSQL (Item 01) e as frentes seguintes de P0/P1/P2 em `src/docs/PLANO_SEGURANCA.md`.

## Ajustes pós-revisão das cinco ondas — 07/12/2026

- Conclui a homologação autenticada do Painel Administrativo e o cadastro/atualização do catálogo normativo em `/admin/normas` para o CJF: **Resolução CJF nº 4/2008** (arts. 54 a 58, vínculo de Indenização de transporte como `Implementado` com evidência da migração `20261207021000_cjf_transport_indemnity_guarded.sql`, preservando os vínculos de Insalubridade e Penosidade), **Portaria CJF nº 43/2025** (arts. 1º a 3º e parágrafo único do art. 3º, efeitos de `01/01/2025` a `31/12/2025`, `A conferir` pendente de comprovação da autorização da Corregedoria Nacional de Justiça) e **Portaria CJF nº 182/2026** (arts. 1º a 3º, efeitos a partir de `01/01/2026`, `Implementado`, revogando a Portaria nº 43/2025).
- Corrige o caractere `U+FFFD` na coluna `Validade` de `src/components/Admin/ConfigTable.tsx` (`/admin/org`), substituindo-o pelo travessão `—` em UTF-8 válido, e corrige a acentuação em rótulos visíveis do Painel Administrativo (`Órgãos`, `Usuários`, `Ações`, `Configurações` e mensagens de confirmação/validação).
- Registra a aplicação e verificação em produção da migração `supabase/migrations/20261207021000_cjf_transport_indemnity_guarded.sql` (`has_transport_indemnity = true`, 10 chaves, pré-imagem preservada) e a consulta a `public.normative_acts` em `src/docs/CORRECAO_CINCO_ONDAS.md` e `src/docs/cjf-transporte/README.md`.
- Corrige o estado inicial de carregamento de `OrgCatalogSection` para exibir placeholders em vez da mensagem de lista vazia antes da resposta de `public_org_catalog`, com cobertura em `tests/orgCatalogAndCapabilities.test.ts`.
- Registra `@electric-sql/pglite` em `devDependencies` e o script `npm run test:cjf-transport-migration` para execução direta do ensaio local da migração protegida de transporte do CJF.
- Atualiza `src/docs/cjf-transporte/README.md` e `src/docs/CORRECAO_CINCO_ONDAS.md` com o comando local e o detalhamento das pendências externas.

## Correção do catálogo e dos totais do simulador — 07/12/2026

- A Home usa os registros da view pública quando a consulta é bem-sucedida e recorre ao catálogo estático quando ela falha. A ficha versionada da JMU adota Justiça Militar da União.
- As rotas consultam o catálogo antes de carregar a configuração efetiva. Órgãos em preparação exibem **Em breve** e o alias `stm` continua abrindo a JMU.
- Os demonstrativos somam as rubricas lançadas em centavos. O IR mensal usa a retenção já apurada pelo motor, sem somar os efeitos marginais de horas extras e substituição como débitos independentes. O detalhamento inclui o IR-EA já apurado para adicional noturno. Os arquivos e os novos holerites guardam os totais do demonstrativo e identificam as diárias como pagamento separado.
- A proposta local para o CJF insere somente a indenização de transporte, após verificar a configuração de referência. Reproduz a Resolução CJF nº 4/2008, arts. 54 a 58, e as Portarias CJF nº 43/2025, arts. 1º a 3º, e nº 182/2026, arts. 1º a 3º, conforme os parâmetros já usados no simulador. As vigências de cálculo abrangem o serviço desde janeiro de 2025, com a atualização do valor a partir de janeiro de 2026. [Conferência e ensaio da proposta](src/docs/cjf-transporte/README.md)

## Refatoração de arquivos legados — 06/12/2026

- Extrai responsabilidades da calculadora de campo, das rubricas manuais, do card de férias, do motor de deduções, do estado de resultado, do holerite e da tela administrativa de usuários.
- Preserva as interfaces existentes, a ordem das operações e os arredondamentos. Registra os auxiliares da calculadora e mantém todos os arquivos TypeScript de `src/` com até 450 linhas.

## Levantamento para o simulador do STJ — 06/12/2026

- Registra as fontes oficiais, as regras locais a conferir e as dependências de cálculo e cadastro normativo para a futura ativação. A ficha do STJ permanece em preparação.

## Correção das suítes de GAACTA e pensão alimentícia — 06/12/2026

- Os testes verificam os destinos dos cards no catálogo e na busca. A cobertura da licença de Bagé inclui vigência, dias fracionados, composição própria e compatibilidade com campos antigos.

## Perfis remuneratórios no simulador e no painel administrativo — 06/12/2026

- Exibição declarativa de vencimento, subsídio e gratificação por desempenho no simulador, holerite, memórias e exportações, com pontuação editável por faixa e preservada no snapshot.
- Exibição do subteto efetivo e da referência federal na competência, com fonte para cada limite. Os rótulos e cálculos padrão da JMU e do CJF foram preservados.
- Cadastro e edição validados de perfis e subtetos no painel, com versionamento por poder e substituição local por órgão.
- Testes dos três perfis, restauração de snapshots, exportações e validação administrativa.

## Onda 5: Perfis Declarativos de Carreira (`remuneration_model`), Ganchos Estaduais e Expansão Legislativo/Executivo — 06/12/2026

- Parametrização declarativa de `remuneration_model` (`activity_gratification`, `subsidy`, `performance_points`) em `src/types/remunerationModel.ts`, `src/types/config.ts`, `src/services/config/types.ts`, `src/services/config/mapEffectiveConfig.ts` e `src/services/agency/engine/remunerationModel.ts`.
- Integração uniforme nos módulos do motor (`AgencyCalculationEngine`, base, previdência, 13º, férias, horas extras, adicional noturno, GAACTA, licença compensatória, adicionais ocupacionais e abate-teto), adaptando rótulos, composição e incidência previdenciária sem hardcode de slug e com paridade absoluta (zero regressão) para JMU e CJF.
- Ganchos declarativos para esfera estadual (`sphere: "estadual"`): suporte a subteto remuneratório (`constitutional_ceiling_subcap` e `resolveEffectiveConstitutionalCeiling` em `src/services/config/constitutionalCeiling.ts`), validação de fichas estaduais em `scripts/catalog/catalogSchema.mjs` e filtro na aba `Estadual`.
- Expansão do catálogo declarativo em `supabase/catalogs/legislativo/` (3 órgãos: Câmara, Senado, TCU) e `supabase/catalogs/executivo/` (30 órgãos prioritários da Administração Direta, Autarquias e Agências Reguladoras), totalizando 104 fichas validadas, com migration idempotente `supabase/migrations/20261206220000_seed_legislativo_executivo_catalog_coming_soon.sql`.
- Nova suíte `npm run test:remuneration-models` (`tests/remunerationModels.test.ts` + `scripts/test-remuneration-models.mjs`), atualização de `scripts/test-catalog-pipeline.mjs` e integração no CI (`.github/workflows/calculator_modules.yml`).

## Onda 4: Pipeline Híbrido `supabase/catalogs/` e Lote Inicial PJU/MPU — 06/12/2026

- Contrato padronizado de fichas curtas em `supabase/catalogs/<poder>/<slug>.json` e guia operacional do fluxo híbrido (Git ↔ Painel Admin) em `supabase/catalogs/README.md`, mantendo `org_config.configuration` restrito a overrides locais e `org_capabilities`.
- Pipeline idempotente em `scripts/catalog/` (`catalogSchema.mjs`, `catalogIo.mjs`, `validate-catalog.mjs`, `push-catalog.mjs`, `pull-catalog.mjs`) e comandos npm `catalog:validate`, `catalog:push` (com `--dry-run`, `--slug`, `--branch` e proteção contra sobrescrita de órgãos `active` sem `--force-active`) e `catalog:pull`.
- Lote inicial federal de 71 órgãos em `supabase/catalogs/pju/` (66 fichas: `jmu` e `cjf` `active` canônicas com `org_capabilities`, mais 64 `coming_soon` cobrindo STF, STJ, CNJ, TST, CSJT, TSE, TJDFT, TRF1–TRF6, TRT1–TRT24 e TRE-AC–TRE-TO) e `supabase/catalogs/mpu/` (5 fichas `coming_soon`: MPF, MPT, MPM, MPDFT e CNMP).
- Migration idempotente `supabase/migrations/20261206140000_seed_pju_mpu_catalog_coming_soon.sql` para semear os 69 órgãos `coming_soon` em `public.org_config` preservando integralmente órgãos `active`/`beta` existentes.
- Suíte `npm run test:catalog-pipeline` (`scripts/test-catalog-pipeline.mjs`) e integração de `catalog:validate` + `test:catalog-pipeline` no workflow `.github/workflows/calculator_modules.yml`.

## Onda 3: Destravamento Multi-Órgãos Data-Driven e Nova Home — 06/12/2026

- Migration `supabase/migrations/20261206120000_org_catalog_and_capabilities.sql` adicionando metadados de catálogo (`sphere`, `branch`, `status`, `short_name`, `description`, `display_order`) em `org_config`, backfill idempotente de `org_capabilities` para JMU e CJF sem sobrescrever regras existentes, e a view pública leve `public_org_catalog` (sem `configuration`, com leitura para `anon`/`authenticated`).
- Remoção de `ALLOWED_ORGS` em `src/hooks/calculator/useCalculatorConfig.ts`: o roteamento `/simulador/:slug` tornou-se 100% data-driven via `org_config`, com tratamento explícito de `coming_soon` (`OrgComingSoonError` e `CalculatorStatusView.tsx`) e órgãos inexistentes.
- Substituição de checagens hardcoded por slug (`isJmu`, `isCjf`, `['jmu', 'stm']`, `['cjf', 'trf']`, etc.) por capacidades declarativas centralizadas em `src/services/config/orgCapabilities.ts` (`resolveOrgCapabilities`) e tipadas em `src/types/orgCapabilities.ts`, mantendo paridade total nos cálculos e textos de JMU e CJF.
- Nova Home escalável em `src/pages/Home.tsx` e `src/components/Home/` (`HomeHero.tsx`, `OrgCatalogSection.tsx`, `OrgCatalogCard.tsx`) alimentada por `listPublicOrgCatalog()`, com busca instantânea por sigla/nome, abas por Poder/Ramo, janelamento progressivo para centenas de órgãos e ordenação priorizando `active`/`beta` no topo e `coming_soon` com selo discreto "Em breve".
- Migration `supabase/migrations/20261206123000_remove_legacy_pju_org_config.sql` removendo o registro legado genérico `org_slug = 'pju'` de `org_config` (preservando `power_config` para `PJU`, `jmu` e `cjf`).
- Fatiamento adicional de `Calculator.tsx`, `OvertimeCard.tsx`, `PresetInstanceCard.tsx`, `presetGrossLines.ts` e `dailiesRules.ts` mantendo todos os arquivos da Onda 3 abaixo de 450 linhas, além da nova suíte `npm run test:org-catalog`.

## Onda 2: Fatiamento dos monolitos críticos e otimização do Painel Admin — 06/12/2026

- Fatiamento de `src/types.ts` em submódulos coesos por domínio em `src/types/` (`config.ts`, `rubrics.ts`, `calculatorSubstates.ts`, `calculatorState.ts`, `calculatedPayrollState.ts`, `initialState.ts`), mantendo `src/types.ts` como barrel puro.
- Fatiamento de `src/components/Calculator/hooks/useDynamicPresetInstances.ts` em helpers e hooks por responsabilidade (`dynamicPresetHelpers.ts`, `usePresetEntrySync.ts`, `usePresetReorder.ts`).
- Fatiamento de `src/components/Calculator/DynamicPayrollForm.tsx` em subcomponentes e helpers coesos (`dynamicPayrollPersonalHelpers.ts`, `hooks/useRemovedCardUndo.ts`, `RemovedCardToast.tsx`, `DynamicPayrollRemunerationSection.tsx`, `DynamicPayrollBenefitsSection.tsx`, `DynamicPayrollRubricsStep.tsx`).
- Fatiamento de `src/pages/AdminControlPanel.tsx` (`pages/Admin/useAdminControlPanel.ts`, `components/Admin/DonationSettingsCard.tsx`, `components/Admin/AdminControlConfigTable.tsx`, `components/Admin/AdminConfigEditorModal.tsx`) e otimização de `AdminService` (`listOrgConfigSummaries` e `getOrgConfigById`) para consultar apenas metadados leves na listagem inicial de `org_config` e carregar `configuration` sob demanda ao abrir/editar um órgão.

## Onda 1: Higiene do repositório, remoção de código morto e guardrails — 06/12/2026

- Limpeza da raiz do repositório: removidos `site antigo/`, HTMLs temporários e capturas de tela soltas de teste.
- Organização de SQLs históricos (`migrations/002..018`, `MANUAL_MIGRATE.sql`, `fix_rls_policies.sql`, `schema.sql`) em `supabase/archive/` com `README.md` apontando `supabase/migrations/` como fonte ativa.
- Organização de documentos normativos (PDFs/XLSX) em `docs/referencias-normativas/` e criação de `.ignore` e `.cursorignore` excluindo `novo design/`, `supabase/archive/` e `docs/referencias-normativas/`.
- Remoção de código morto: excluído `src/services/courtService.ts` (junto ao fallback legado de `useCalculatorConfig.ts` e mock correspondente) e enxugado `src/utils/calculations.ts` para manter apenas `formatCurrency`, `getTablesForPeriod` e seus helpers estritos.
- Rotação do `CHANGELOG.md` com histórico anterior movido para `src/docs/changelog/2026-historico.md`.
- Adicionado em `scripts/audit-project.cjs` alerta não bloqueante para arquivos `.ts` e `.tsx` em `src/` acima de 450 linhas.

## Gratificações e licenças nas bases personalizadas — 04/12/2026

- Oferece GAACTA e as licenças por cumulação de acervo e por lotação em Bagé como opções independentes em **Personalizar cálculo** de 13º, férias, horas extras, adicional noturno, insalubridade, periculosidade e penosidade. As opções começam desmarcadas e usam os valores da competência simulada.
- A seleção altera a base do crédito escolhido e preserva o lançamento original. No 13º com pagamentos vinculados, cada opção selecionada aparece como componente da referência.

## Adicional de atividade penosa (Penosidade — CJF) — 03/12/2026

- Cria o card **Penosidade** (`HardshipPayCard.tsx`) habilitado para o **CJF** (`penosidade_activation` em `org_config` e `penosidade_pay` em `global_config` com 20% a partir de `2025-02-01`), com base no art. 71 da Lei nº 8.112/1990 e na Resolução CJF nº 954, de 20 de maio de 2025.
- Contempla servidores efetivos (vencimento básico em Dados Básicos), comissionados sem vínculo efetivo e requisitados de fora do PJU usando a referência do último padrão de Analista Judiciário (C13, originalmente classe "C", padrão 15), por analogia ao art. 37, § 2º, da Resolução CJF nº 4/2008.
- Inclui **Ajustar tributação** (IR mensal e PSS com **Sem incidência** selecionado por padrão, conforme o art. 4º da Resolução CJF nº 954/2025), **Configurar Funpresp**, **Personalizar cálculo** e **Ver detalhamento do cálculo**, sem bloquear acúmulo com insalubridade ou periculosidade.

## Adicional noturno e Hora Extra Noturna (JMU) — 03/12/2026

- Habilita na calculadora da **JMU** o card próprio de **Adicional Noturno** e a seção opcional de **Hora Extra Noturna** no card de Serviço Extraordinário (`OvertimeCard`), com divisor padrão de 175h (35h semanais) e textos de ajuda específicos (`PresetInstanceCard.tsx` e `NightShiftCard.tsx`), via `org_config.configuration.adicional_noturno` (`20261203191500_adicional_noturno_jmu.sql`).
- Base legal: Ato Normativo STM nº 683, de 11 de dezembro de 2023, art. 10 (redação dada pelo Ato Normativo nº 737, de 21 de março de 2024), c/c art. 75 da Lei nº 8.112/1990. Como não há vedação expressa na JMU para ocupantes de FC ou CJ, configura `block_for_commissioned: false`, permitindo o cálculo ordinário e em horas extras noturnas (inclusive em substituição de função) sem alerta impeditivo.

## Adicional noturno e Hora Extra Noturna (CJF) — 03/12/2026

- Implementa o módulo **Adicional Noturno** (card próprio repetível para serviço noturno ordinário entre 22h e 5h) e o suporte opcional a **Hora Extra Noturna** no card de Serviço Extraordinário para o CJF, habilitados via `org_config.configuration.adicional_noturno` (`20261203180500_adicional_noturno_cjf.sql`).
- Base legal: Resolução CJF nº 4, de 14 de março de 2008, arts. 51 (caput, §§ 1º, 2º e 3º — acréscimo de 25%, hora noturna reduzida de 52m30s com frações e incidência cumulativa sobre o serviço extraordinário) e 52 (vedação de pagamento a servidor que exerça cargo em comissão ou função comissionada).
- Integra o cálculo ao motor oficial (`nightShiftCalculations.ts`, `overtimeCalculations.ts`, `deductionsCalculations.ts` e `AgencyCalculationEngine.ts`), com incidência de IR (mensal / IR-EA / isento), não incidência de PSS, memória unitária nos cards, detalhamento no holerite e registro do módulo em `src/docs/modulos/adicional_noturno.json`.
- Exibe a opção de hora extra noturna também no modo de substituição de função no card de Serviço Extraordinário (`OvertimeCard`), mantendo o alerta informativo do art. 52 da Resolução CJF nº 4/2008 para FC/CJ sem travar ou zerar o cálculo das horas extras noturnas e diurnas, bem como no card de Adicional Noturno ordinário (`NightShiftCard`).

## Insalubridade — 03/12/2026

- Padroniza a seção **Funpresp** do card de Insalubridade com o mesmo layout simplificado da VPNI e da Periculosidade, permitindo marcar **Incluir na base da Funpresp** na folha mensal sem exigir protocolo ou data (Lei nº 12.618/2012, art. 16, § 1º).

## Adicional de periculosidade — 03/12/2026

- Simplifica a inclusão facultativa de Periculosidade na Funpresp para seguir o padrão visual do módulo de VPNI: ao marcar **Incluir na base da Funpresp**, o valor mensal do adicional integra diretamente a base compartilhada da Funpresp, sem exigir data de protocolo, referência documental ou valor elegível parcial (Lei nº 12.618/2012, art. 16, § 1º). A apuração compartilhada preserva a base de PSS.

- Novo card na folha mensal de efetivos da JMU a partir de 02/2025, mediante configuração do órgão. Vencimento efetivo e percentual vêm da configuração, conforme Lei nº 8.270/1991, art. 12, II e § 3º.
- Impede acúmulo com insalubridade na mesma competência (Lei nº 8.112/1990, art. 68, § 1º). Integra IR mensal e teto (Decreto nº 9.580/2018, art. 36, e Resolução CNJ nº 14/2006, art. 2º, I). Ausência de opção contributiva segue Lei nº 10.887/2004, art. 4º, § 1º, VII e § 2º, I, e Lei nº 12.618/2012, art. 16, § 1º.
- A inclusão do card usa a competência da folha sem pedir confirmação de mês integral. A confirmação de PSS fica em **Ajustar tributação**.

## Padrão para módulos da calculadora — 03/12/2026

- Modelo e registro para novos módulos, com checagem de integração do card e do motor, configuração, estado, resultado, página de regras e testes.
- O GitHub Actions e o build npm executam a checagem. Os módulos atuais conservam a estrutura registrada na adoção do padrão.

## Instâncias de Insalubridade — 02/12/2026

- O card Insalubridade pode ser repetido. Cada lançamento mantém modalidade, ajuste de IR, competências de origem e memória independentes; IR mensal e INSS são apurados sobre as bases agregadas e rateados por lançamento.
- RRA usa uma chave por instância e conta competências de origem distintas conforme a regra compartilhada. O piloto do abate-teto soma as instâncias atuais pelo código da parcela. Snapshots antigos com campo singular migram para a coleção de instâncias.
- A ajuda informa que cada instância representa o valor integral do mês; competências repetidas em instâncias distintas contam como créditos integrais adicionais. Resolução CJF nº 4/2008 e regras de incidência existentes permanecem aplicáveis.

## Insalubridade e trabalhos com raios X — 02/12/2026

- O detalhamento do cálculo reúne os valores de vencimento por vínculo e mostra a referência do Analista Judiciário C13 na competência selecionada.
- O editor de Créditos Eventuais exibe o vencimento dos Dados Básicos. Os avisos sobre aposentadoria, periculosidade e PSS ficam na Ajuda do card.
- Removida a digitação da base do card para servidor de carreira; o vencimento básico vem dos Dados Básicos em todos os órgãos. Para requisitado, o card exibe o vencimento de origem informado nos Dados Básicos do vínculo.
- Incluídos card, cálculo por agência, ajuste de IR, memória e exportações para as competências cobertas desde 02/2025. Lei nº 8.270/1991, art. 12, I e §§ 2º e 3º, e Lei nº 8.112/1990, art. 68, § 1º. PSS excluído conforme o recorte do art. 4º, § 1º, VII e XXII da Lei nº 10.887/2004.
- A Justiça Federal aplica a Resolução CJF nº 4/2008, arts. 32 a 41, e a série salarial do Analista C13, com mudança em 07/2026 pelo Anexo I da Lei nº 15.293/2025. O catálogo também registra a alteração de perícia da Resolução CJF nº 988/2026.
- O motor preserva o enquadramento previdenciário do vínculo e o fluxo do abate-teto mensal. Referências de férias/13º que dependam do adicional, opção contributiva na Funpresp e retroativo com RGPS ficam pendentes.
- Removido o aceite manual de conferência do teto nas competências de origem do retroativo. O teto continua sendo aplicado quando coberto pelo piloto e conferido na competência corrente; a simulação não calcula automaticamente o abate-teto dos meses retroativos.

## Tributação da GECC — 01/12/2026

- Os lançamentos da GECC da JMU e do CJF permitem escolher IR mensal ou Exercícios anteriores (RRA) nas competências cobertas pelo simulador, a partir de abril de 2026. As competências de origem entram na apuração conjunta de RRA, conforme o art. 12-A da Lei nº 7.713/1988 e os arts. 36 a 39 da IN RFB nº 1.500/2014. O holerite e as exportações distinguem a tributação. A competência da folha continua sendo a referência do valor bruto.

## GECC da Justiça Federal — 01/12/2026

- Configurada tabela própria do CJF para a rota da Justiça Federal, conforme a Resolução CJF nº 835/2023, arts. 16 a 18 e 25 e Anexo. O card aceita vários lançamentos com horas remuneráveis apuradas pelo órgão, explica as bases por atividade e oferece o ajuste de valor da hora em instrutoria simultânea. A memória e a ajuda identificam a competência da folha como referência da estimativa.
- A cobertura inicial começa em 04/2026 pela referência compartilhada dos arts. 3º e 4º da Portaria SGP/MGI nº 3.887/2026. A ficha registra a vigência formal da Resolução CJF desde 11/08/2023.

## Ajuda contextual da GECC — 01/12/2026

- Incluído ícone de ajuda no card da GECC com conceito, preenchimento, fórmula, controle de horas, incidências configuradas e links para os atos normativos oficiais.

## Competência da folha na GECC — 01/12/2026

- Removido do card GECC o campo mês de realização. A competência da folha passa a determinar a regra e a referência usadas no cálculo; atividades, formações, horas e planejamento continuam repetíveis por lançamento.

## Conferência normativa e histórico GECC — 01/12/2026

- Conferidas as publicações dos ATNs STM nº 31/2011 e nº 37/2013; o art. 2º do segundo prevê efeitos financeiros desde 14/02/2013. Fichas e vínculos atualizados no catálogo administrativo; a cobertura do cálculo permanece desde 04/2026. O histórico remoto de migrations registra a GECC já aplicada.
- Corrigida expectativa obsoleta de teste de snapshot de Bagé: a regra atual obtém a função dos dados principais e não usa complemento legado, sem alteração de cálculo.

## Gratificação por encargo de curso ou concurso — 01/12/2026

- Adicionados card com vários lançamentos, cálculo no motor oficial, memória e exportações para a JMU. ATN STM nº 31/2011, arts. 10, 11, 13 e 18, e anexos na redação do ATN nº 37/2013: atividade, formação, horas e adicional de planejamento são independentes por lançamento; IR incide sem integrar previdência ou teto.
- Preparada série global do maior vencimento básico de R$ 32.504,91 desde 04/2026, conforme arts. 2º e 4º da Portaria SGP/MGI nº 3.887/2026. Competências sem dados confirmados e exercício anterior permanecem pendentes. Cadastro normativo remoto e publicação dos atos locais requerem conferência; a migration preserva fichas já existentes.

## Nome completo da GAACTA no título — 01/12/2026

- UX: título do card exibe a sigla GAACTA acompanhada do nome por extenso.

## Alerta de vigência do regime histórico do CJF — 01/12/2026

- UX: o card de Licença compensatória histórica do CJF agora alerta competências anteriores a janeiro/2026 e a partir de junho/2026, conforme vigência cadastrada (01/2026 a 05/2026). Sem alteração no cálculo ou na elegibilidade.

## GAACTA e licenças após Benefícios — 01/12/2026

- UX: movidos os cards de GAACTA e licenças compensatórias de Dados básicos para uma etapa própria imediatamente após Benefícios; busca da calculadora e documentação atualizadas. Estado, cálculo e regras de elegibilidade permanecem inalterados.

## GAACTA e licenças compensatórias independentes — 01/12/2026

- Separados os cards de GAACTA (Resolução STM nº 397/2026), licença por cumulação de acervo (Resolução STM nº 376/2025) e licença de Bagé (Resolução STM nº 366/2025). Dias, composição da base e resultado de cada licença são independentes; a inclusão de uma verba não desativa outra.
- O motor soma cada crédito uma vez e o holerite/PDF/Excel apresentam rubricas distintas. Snapshots do seletor anterior de Bagé migram sem duplicação e preservam a GAACTA. Mantidas as vigências já cadastradas e as condições do piloto de abate-teto.
- A folha de outubro/2025 fornecida pelo responsável contém simultaneamente Bagé (R$ 7.706,53) e rubrica rotulada GAACTA (R$ 4.403,73). Testes reproduzem os valores para 7 e 4 dias da mesma base, sem concluir a origem normativa da segunda rubrica nem antecipar a vigência da GAACTA. Veja [regras e evidências](src/docs/regras/GAACTA_E_LICENCA_COMPENSATORIA.md#independência-das-rubricas-e-referências-de-folha--01122026).

## Licença compensatória por lotação em Bagé — 01/12/2026

- Incluída modalidade própria da Resolução STM nº 366/2025, arts. 6º, III e §§ 1º a 3º, 7º, 8º, 10 e 12, com efeitos financeiros desde janeiro/2025. A modalidade histórica da Resolução nº 376/2025 permanece separada da nova regra e da GAACTA instituída pela nº 397/2026.
- Aquisição proporcional de 1 dia a cada 4 dias elegíveis, limitada a 7 por mês; conversão de saldo acumulado separada da aquisição. Base personalizável e complemento documentado para permanentes/substituição; confirmação de lotação e residência; aviso de homologação e disponibilidade orçamentária.
- Conversão pelo divisor mensal da folha como critério da simulação, sem IR/PSS por orientação expressa do responsável em 01/12/2026 sobre a natureza indenizatória. Regras próprias versionadas no órgão, cadastro de Normas e vigências, holerite identificado e preservação dos snapshots históricos. Ver [regras e fontes](src/docs/regras/GAACTA_E_LICENCA_COMPENSATORIA.md).

## Abate-teto estimado por padrão na substituição da JMU — 30/11/2026

- A calculadora aplica automaticamente o critério de estimativa nas substituições elegíveis do piloto da JMU (desde 11/2026). O excesso reduz o crédito de substituição na apuração do IRRF e preserva a base de RPPS. O card **Abate-teto constitucional** permite desativar ou reativar a estimativa. Veja o [critério e suas fontes](src/docs/regras/TETO_REMUNERATORIO.md#estimativa-automática-na-substituição-da-jmu).

## Estimativa de abate-teto na substituição da JMU — 30/11/2026

- Nas competências cobertas pelo piloto desde 11/2026, a opção de estimativa abate o excesso da substituição tributável no IR mensal sem reduzir a base de RPPS, no recorte descrito em [Teto remuneratório](src/docs/regras/TETO_REMUNERATORIO.md). A ajuda explica a ordem das retenções do Tema 639 do STF e a analogia com o Parecer AGU nº 001/2020, itens 115 a 118. A estimativa aparece em tela com rótulo próprio.

## Excesso do teto com retenções pendentes — 30/11/2026

- No piloto mensal da JMU e do CJF, a partir de 11/2026, o card mostra o excesso quando a base está apurada e mantém editáveis os dias da substituição. A distribuição do desconto entre rubricas com incidências diferentes de IRRF e RPPS depende de orientação formal da folha. O art. 9º do ATN STM nº 863/2025 e o Tema 639 do STF fixam a ordem das retenções. O art. 2º, II, c, da Resolução CNJ nº 14/2006 inclui a substituição no teto.

## Abate-teto mensal no PJU — 26/11/2026

- Adicionada opção **Personalizar cálculo** no card **Abate-teto constitucional** (etapa **Descontos**), permitindo marcar ou desmarcar parcelas da base do teto na simulação (`abateTetoComposicao`), seguindo o padrão do card de Hora Extra.
- O piloto da JMU e do CJF calcula o abate-teto em novas folhas mensais de servidores efetivos ativos, para um vínculo, a partir de novembro de 2026, com ativação por órgão.
- O abate reduz as bases de RPPS e IRRF antes das retenções. Holerite, memória, PDF e Excel registram o desconto e sua apuração. Incidências mistas com excesso bloqueiam a conclusão.
- A migration versiona a matriz do PJU, prepara os órgãos com ativação desabilitada e inclui os fundamentos em Normas e vigências. Veja o [recorte e a homologação](src/docs/regras/TETO_REMUNERATORIO.md#homologação-sintética).
- Piloto ativado e homologado em produção na JMU e no CJF para competências a partir de novembro de 2026. Aplica os arts. 1º a 4º da Resolução CNJ nº 14/2006, a tese do Tema 639 do STF e, na JMU, os arts. 2º, parágrafo único, 9º e 18 do ATN STM nº 863/2025. Nas duas rotas, o caso sintético com base de R$ 49.776,71 gerou desconto único de R$ 3.410,52 e reduziu as bases de IRRF e RPPS para R$ 46.366,19. A memória foi conferida no holerite, PDF e Excel. As evidências constam em Normas e vigências.

## Teto federal de referência — 24/11/2026

- O passo Competência exibe o subsídio do STF vigente no mês selecionado e sua fonte. A série global registra os efeitos de abril/2023, fevereiro/2024 e fevereiro/2025 do art. 1º, I a III, da Lei nº 14.520/2023. A migration prepara a ficha do PJU em Normas e vigências.

## Organização das regras da calculadora — 24/11/2026

- Concluída a migração das regras funcionais para os módulos, com restauração das regras de apresentação e PSS em horas extras, remoção de duplicações e revisão dos links. O cadastro de novos órgãos segue a configuração e a documentação dos módulos afetados.

## Catálogo administrativo de normas — 24/11/2026

- Adicionada a consulta e edição de atos, aplicações por órgão, vigências e histórico de revisões. O piloto documenta o serviço extraordinário na JMU e a pendência de conferência sobre o limite de recesso.

## Remoção da calculadora TRT-2 — 24/11/2026

- Removida a calculadora TRT-2 da navegação e do cadastro de órgãos, preservando as configurações compartilhadas do PJU.

## Seleção de GAACTA — 24/11/2026

- A seleção da GAACTA para ocupantes de CJ dispensa a confirmação adicional de enquadramento do vínculo.

## Simulação de CJ e FC fora das carreiras do PJU — 24/11/2026

- O motor de folha aceita CJ sem vínculo efetivo e CJ/FC de pessoa com vínculo público externo. A simulação calcula as parcelas pagas pelo Judiciário e distingue CJ integral, opção remuneratória e FC conforme a Lei nº 11.416/2006.
- As tabelas de CJ/FC, RGPS e IRRF dos novos perfis usam fontes e vigências oficiais. Holerite, memória, PDF e Excel identificam a modalidade, as parcelas de origem e as bases apuradas.
- A migration prepara a ativação na JMU e na Justiça Federal. O TRT-2 depende de configuração própria dos módulos que hoje herdam parâmetros da JMU. As migrations preservam as regras e os cálculos das simulações de carreira.

## Indenização de transporte de vários meses — 23/11/2026

- No modo por dias avulsos, o calendário permite navegação entre meses e preserva as datas marcadas. A apuração aplica as regras de cada mês de serviço e soma os subtotais no crédito da folha, com detalhamento no card, PDF e Excel.

## Datas na indenização de transporte — 23/11/2026

- O card oferece quantidade, períodos e dias avulsos no calendário. O motor conta as datas distintas no mês de serviço do órgão e mantém o divisor e o limite mensal. As datas aparecem no detalhamento e nas exportações.

## Calendário de substituição — 23/11/2026

- Cada função aceita quantidade, períodos que atravessam meses ou dias avulsos selecionados no calendário. A seleção ativa é resumida por mês e datas repetidas não entram duas vezes.
- O motor separa os dias por mês e vigência da tabela, preserva lançamentos salvos e discrimina os subtotais no detalhamento.

## Substituição paga em mês posterior — 23/11/2026

- O card aceita datas de exercício de meses anteriores ao pagamento. Cada intervalo fica em um mês de exercício e o motor usa a tabela histórica cadastrada, identificada no detalhamento.
- Se faltarem dados históricos ou os dados funcionais da época forem diferentes dos lançados na folha, o valor bruto documentado pode ser informado em qualquer regime de IR.

## Substituição de função por datas — 23/11/2026

- Cada função substituída pode receber uma quantidade manual de dias ou datas de início e fim na competência. O motor conta os dias corridos, inclusive as duas datas, e aplica o divisor já configurado.
- O detalhamento mostra o período usado. Simulações anteriores conservam seus dias manuais, e o valor bruto documentado mantém prioridade.

## Detalhamento do abono de permanência — 23/11/2026

- O resumo do abono inicia recolhido e usa o padrão compacto “Ver detalhamento do cálculo”, em linha com o restante da calculadora.

## Tabela de diárias da Justiça Federal — 20/11/2026

- A configuração da Justiça Federal recebe os valores nacionais, o teto e o adicional de deslocamento da Portaria CJF nº 315/2026, vigente desde 10/06/2026. A calculadora informa a norma no ícone de ajuda e usa a tabela nominal vigente.

## Desconto do auxílio-transporte nas diárias — 20/11/2026

- JMU e Justiça Federal calculam o desconto nas diárias sobre o auxílio devido após a cota-parte, conforme o art. 10, § 3º, do Ato Normativo STM nº 799/2024 e o art. 9º da Resolução CJF nº 4/2008.
- A cota-parte é apurada em centavos antes de comparar com o gasto. O detalhamento da meia diária de retorno usa o desconto fornecido pelo motor.

## Cota do auxílio pré-escolar — 20/11/2026

- Apenas a quantidade de dependentes elegíveis pode ser editada. A cota por dependente e o total calculado aparecem no mesmo padrão visual do auxílio-alimentação.
- A cota continua vindo da configuração da competência nas novas simulações. Ao reabrir um holerite salvo, a calculadora conserva a cota registrada.

## Incidência de PSS sobre FC/CJ em Dados principais — 20/11/2026

- A opção de PSS fica abaixo da seleção de FC/CJ. A ajuda do card cita a Lei nº 11.416/2006 e indica onde configurar a inclusão separada na Funpresp-Jud.

## Descontos por rubrica em Dados principais — 20/11/2026

- Dados principais exibe IR e PSS separadamente para Salário Base, GAJ e FC/CJ, com os valores do detalhamento do Resultado. O rateio de PSS considera a incidência selecionada para FC/CJ.

## ATS por percentual do vencimento básico — 18/11/2026

- O card de ATS aceita valor fixo ou percentual adquirido, com digitação direta e botões de ajuste. O motor resolve o valor em centavos pelo vencimento básico do cargo efetivo na competência selecionada.
- A migração versiona o limite de 35% na configuração de folha do PJU. A opção percentual depende da configuração do órgão. Holerites anteriores continuam no modo de valor fixo.

## Cards de VPNI e ATS em Vantagens Pessoais — 17/11/2026

- VPNI e ATS aparecem em dois cards fixos na etapa Vantagens pessoais do menu, com as incidências e o detalhamento das rubricas manuais. Lançamentos existentes mantêm valores, incidências e vínculos. A etapa Benefícios volta a exibir apenas os auxílios fixos.

## Card de GAACTA e Licença Compensatória — 17/11/2026

- Unificadas as rubricas em Dados básicos, com seletor exclusivo, aviso de transição na JMU, personalização da composição e detalhamento do cálculo.
- A licença permite escolher parcelas da base e incluir créditos avulsos por seleção explícita. Holerites anteriores conservam a composição padrão e os lançamentos salvos.

## Navegação da calculadora por páginas — 17/11/2026

- Organizadas dez páginas na sequência solicitada: dados básicos, AQ, vantagens pessoais, benefícios, previdência e abono, imposto de renda, créditos eventuais, descontos, observações/notas e resultado.
- Mantidas as entradas existentes e seus cálculos; ajustados navegação, títulos, paginação, atalhos por hash e exibição das rubricas nas etapas correspondentes.

## Ícone de ajuda do Adicional de Qualificação — 16/11/2026

- Atualizado o símbolo do ícone de informações do AQ para interrogação, alinhando-o aos demais cards.

## Norma da Gratificação Específica no ícone de informações — 16/11/2026

- Removido o badge normativo do cabeçalho de GAE/GAS e incluída a norma e uma explicação resumida no painel do ícone “?”, seguindo o padrão de Diárias de Viagem.

## Remodelação do card Diárias de Viagem — 16/11/2026

- Layout alinhado ao 13º: campos essenciais, condições aplicadas e totais em linhas simples, sem caixas internas. Norma e orientações ficam no ícone de interrogação; memória e resumo financeiro reunidos em Ver detalhamento do cálculo.
- Adicional, trechos de transporte, equipe, assessoramento, acompanhamento integral, feriados, descontos e glosas reunidos em Personalizar cálculo, com rascunho isolado, prévia pelo módulo oficial, Cancelar/Aplicar ajustes e retorno do foco. Valores anteriores ficam ocultos durante recálculo ou prévia pendente.
- Corrigido o adaptador para não permitir que uma lista vazia/residual de trechos zere o adicional completo/metade da JMU. Na Justiça Federal, motor, card e linhas de resultado/exportação consideram os mesmos trechos; snapshots antigos sem lista preservam o seletor, enquanto lista explicitamente vazia mantém adicional zero. A hidratação preserva essa distinção, e a configuração técnica de fallback recebe o órgão conhecido.
- Fórmulas e parâmetros configurados preservados. Validação: testes de cálculo, interface, restauração, carregamento, regressões do 13º/férias e geradores de PDF/Excel; typecheck e build. Revisão especializada concluída sem bloqueadores após correções de compatibilidade.
- Conferência dos componentes reais no navegador com dados de teste: desktop e celular (360/390 px), temas claro/escuro, ajuda, detalhamento e aplicar/cancelar, sem transbordamento horizontal. Página completa não homologada: carregamento da configuração remota da JMU falhou neste ambiente.

## Totais de férias no card — 16/11/2026

- Exibe bruto e líquido no padrão do 13º, incluindo no líquido o desconto de férias antecipadas e o IR apresentados no detalhamento. Valores ficam ocultos enquanto a simulação está pendente.

## Personalização do card Férias — 16/11/2026

- Card alinhado à Gratificação Natalina: composição, valor manual e desconto por recebimento anterior reunidos em Personalizar cálculo, com rascunho isolado, Aplicar ajustes e Cancelar.
- Norma e explicação transferidas para o ícone de interrogação; Resumo calculado substituído por Ver detalhamento do cálculo, oculto durante edição ou recálculo pendente.
- Prévia isolada pelo motor existente, com proteção contra respostas antigas, sem modificar regras tributárias nem o formato dos snapshots. Removido o percentual fixo do rótulo de GAJ.
- Validação: testes de cálculo de férias, interação do editor e regressão do 13º, checagem de tipos e build. Conferência do componente real com dados fictícios no navegador em desktop/mobile e temas claro/escuro, sem transbordamento horizontal em 360 px. A calculadora completa não pôde ser homologada: o carregamento da configuração remota da JMU falhou neste ambiente.

## Agrupamento do 13º na página de resultado — 16/11/2026

- Créditos da gratificação natalina reunidos em uma linha com Ver detalhamento, preservando parcelas, descrições e valores. Abatimentos dos adiantamentos formam um grupo próprio nos descontos; IR, PSS, Funpresp e abono próprio do 13º continuam separados.
- Agrupamento apenas na apresentação, sem somar os detalhes novamente. Linhas individuais permanecem disponíveis para salvamento e PDF/Excel; marcação opcional de origem evita agrupar rubricas manuais homônimas. Snapshots anteriores continuam compatíveis, e créditos aparecem antes dos descontos.
- Validados conciliação dos totais, primeira parcela isolada, grupos com um lançamento, snapshots anteriores e detalhes recolhidos em desktop/mobile. Typecheck, build, testes do 13º, carregamento e geradores reais de PDF/Excel aprovados. Conferência dos componentes reais no navegador com dados fictícios, em desktop e 360/390 px, nos temas claro/escuro, sem transbordamento horizontal; página completa com configuração remota e salvamento autenticado não homologados nesta tarefa.

## Recebimento unificado e listas do 13º salário — 16/11/2026

- Card principal com Receber 1ª parcela e Receber 2ª parcela. Composição, adiantamentos informados e fechamento manual ficam separados na personalização; listas aceitam verbas individuais e agrupamentos do contracheque sem criar créditos mensais ou duplicar a referência.
- Configuração opcional versionada e memória do motor com componentes, vínculos e totais. Snapshots antigos mantêm o cálculo anterior até conversão explícita; seleções parciais são sinalizadas. Cancelar preserva entradas, e valores anteriores não são exibidos como prévia definitiva durante recálculo ou pendência.
- Incidências por componente, abatimento único, abono mensal separado do abono próprio do 13º e suporte a valores manuais zero/um. Agrupamentos e lançamentos individuais inconsistentes, vínculos ausentes, sobreposição e excesso de adiantamento ficam pendentes; o total coincidente com a referência não substitui a discriminação individual.
- PDF e Excel recebem memória própria do 13º, com IDs/vínculos e totais, separada dos créditos/débitos do holerite. Totais das parcelas e da memória incluem o abono próprio uma única vez.
- Validados 68 testes de cálculo/interface/estado/carregamento, checagem de tipos, build e os geradores reais de PDF/Excel. Revisão independente especializada concluiu sem bloqueadores após correção de dois cenários de incidência individual. Conferência visual dos componentes reais com dados fictícios em desktop e 360/390 px, temas claro/escuro; configuração publicada e salvamento autenticado não homologados nesta sessão.

## Modos explícitos da segunda parcela do 13º — 16/11/2026

- Substituídos os dois checks ambíguos por Não incluir na simulação, Calcular automaticamente e Informar valor manual, com escolha independente para cargo efetivo e FC/CJ. A personalização mostra saldo bruto e operação de abatimento no modo automático, além do campo monetário e orientação próprios do modo manual.
- Modos opcionais preservados no estado, adaptador, recálculo e snapshots; ausência dos campos mantém o comportamento legado. A inclusão do tipo Novembro e a ausência/exclusão de FC/CJ permanecem respeitadas. Abrir/cancelar a personalização não materializa novos modos.
- Valores manuais 0/0,50/1 deixam de ser interpretados como seletores automáticos e mantêm a retenção sobre o adiantamento correspondente. O resumo conserva eventual saldo líquido negativo, sem ocultar retenções nem transferi-las a componente excluído. Fórmulas tributárias e arredondamento não foram alterados.
- Validação: 46 testes aprovados (14 de cálculo do 13º, 9 de interface e 23 de estado/restauração), checagem de tipos e build.
- Revisão estática especializada de cálculo concluída sem bloqueadores. Conferência dos componentes reais no navegador com dados fictícios e motor existente, em desktop e 360/390 px, nos temas claro/escuro. Configuração publicada e salvamento autenticado não homologados nesta conferência.

## Reformulação do card de gratificação natalina — 16/11/2026

- Visão principal compacta com ajuda normativa junto ao título, seleções de cargo efetivo/FC/CJ, totais bruto e líquido por parcela e acesso a Ver detalhamento do cálculo.
- Composição e ajustes manuais transferidos para Personalizar cálculo, com rascunho isolado, Cancelar/Aplicar ajustes e retorno do foco. A gravação usa somente entradas alteradas do 13º, preservando snapshots e o saldo automático da segunda parcela.
- Totais reutilizam as linhas do resumo; resultados e memória previdenciária ficam ocultos durante a edição ou enquanto o cálculo estiver indisponível. Nenhuma fórmula do motor foi alterada.
- Validação: checagem de tipos, build e 35 testes aprovados (13 de cálculo/interface do 13º e 22 de estado, salvamento e restauração).
- Conferência visual dos componentes reais com motor existente e dados fictícios em desktop e celular (360/390 px), temas claro/escuro. A página completa local não carregou a configuração remota do órgão; essa integração visual permanece sem homologação nesta sessão.

## Composição do ATS nas horas extras — 16/11/2026

- Removido o campo legado de ATS da composição de horas extras; o ATS lançado como crédito dinâmico permanece disponível para seleção por instância. Seleções antigas do campo legado não entram diretamente na base de HE.

## Versionamento da revisão do cronograma PJU — 16/11/2026

- Versionada como preparada, sem execução no banco nesta tarefa, a migration `20261029_review_pju_adjustment_status.sql`, com status explícitos das parcelas do cronograma e referências da revisão de 29/10/2026.
- Preserva datas e percentuais existentes e mantém o JSON anterior em versão histórica; divergências no cronograma ou colisões de vigência interrompem a aplicação. A aplicação futura exige conferir o estado real de `power_config` e a atualidade das fontes citadas.
- Revisão estática especializada concluída; nenhuma homologação de execução SQL ou revalidação jurídica foi realizada nesta tarefa.

## Correção da alíquota na seleção da Funpresp — 16/11/2026

- A troca explícita de modalidade aplica participação e alíquota em um único patch, usando o padrão válido da configuração mensal ou histórica quando a taxa anterior é incompatível.
- Alíquotas válidas e snapshots carregados são preservados; configurações inválidas continuam bloqueadas pelo motor. Mensagens orientam a revisão do percentual no card Funpresp-Jud.

## Conferência visual e adaptação da tipografia — 15/11/2026

- Calculadora completa conferida com configuração real, catálogo inteiro, descrições longas, painéis expandidos, cinco larguras e temas claro/escuro; zoom real de 200% verificado.
- Corrigidas quebras nos filtros, catálogo, composições, totais, memórias e detalhes de descontos, além de sobreposição no cabeçalho compacto e transbordamento do e-mail no rodapé.
- Typecheck, build Vite e 14 testes existentes de carregamento/configuração aprovados. Repetição visual após o último ajuste pendente por perda de acesso à interface do Windows; escopo, evidências e limite registrados em `src/docs/REVISAO_TIPOGRAFIA_2026-11-15.md`.

## Uniformidade tipográfica — 14/11/2026

- Unificada a família da interface em Plus Jakarta Sans e incluído o carregamento de JetBrains Mono para os valores monetários.
- Rótulos de Salário Base, GAJ e Auxílio Alimentação compartilham fonte, tamanho de 14 px, peso 600, espaçamento e alinhamento dos valores; formulários reutilizáveis adotam o mesmo rótulo.
- Escala global de textos auxiliares padronizada em 14 px, eliminando tamanhos avulsos de 10–13 px nos cards de férias, 13º, diárias, pensão, gratificação, IR-EA e rubricas manuais. Títulos dos cards pré-definidos seguem os subtítulos de 18 px.
- Typecheck e compilação Vite verificados. Conferência visual dos componentes reais com dados fictícios em desktop e celular; estilos computados dos três rótulos idênticos e amostra móvel sem transbordamento. A página completa da calculadora não pôde ser conferida porque a configuração remota do órgão não carregou.

## Usabilidade da calculadora — 14/11/2026

- Reorganizada a página única com nome para impressão rotulado, identificação do órgão, navegação por competência/remuneração/resultado e atalhos para verbas, mantendo o catálogo completo por categoria e órgão.
- Cards preservam campos principais e escolhas condicionais, recolhem composições e opções complementares com resumos e mantêm o conteúdo montado. Rubricas manuais abrem novas pendências sem deslocar o foco; a memória previdenciária alimenta os resumos compartilhados.
- Instâncias repetidas possuem destinos e campos exclusivos, foco após inclusão e alternativa ao arraste por botões de mover para cima/baixo. VPNI, ATS e descontos livres mantêm os lançamentos manuais independentes.
- Síntese diferencia líquido do holerite, diárias e total consolidado do motor. A origem das linhas de diárias é preservada na apresentação sem alterar a estrutura persistida; rubricas manuais chamadas Deslocamento/Embarque continuam no holerite.
- Barras de ações adaptam o espaço de rolagem à altura real, inclusive no celular expandido. Exportação mantém o fluxo de apoio, com diálogo acessível, contenção/retorno de foco e mensagens de falha. Salvamento informa o resultado na própria interface.
- Verificados typecheck, build, estado/restauração, carregamento, PDF/Excel, ordenação, HE, substituição, férias, 13º, GAE/GAS, GAACTA, pensão, diárias, transporte, IR-EA, configurações e suítes previdenciárias. Regressões específicas cobrem instâncias, conteúdo montado, pendências e origem das diárias.
- Inspeção visual local com fixture anonimizada e motor real em 360/390/768/1280 px e nos dois temas, sem transbordamento horizontal; PDF e foco do diálogo conferidos. A configuração remota estava indisponível. Salvamento autenticado real e zoom de 200% não foram homologados nesta sessão. A inspeção da confirmação de limpeza foi interrompida pela ferramenta do navegador.

## Recomendacao de modelos — 10/11/2026

- Configurações tributárias: resumo único ao final do container com regime RPPS, opção de FC/CJ, dependentes IR, PSS e IR mensais e memória da Funpresp. Exibe status durante pendências sem reutilizar resultados anteriores.
- Docs: preservada a preferencia por Luna e adotada recomendacao de modelo e esforco caso a caso, com justificativa e atencao a economia de recursos.

# Changelog

## Funpresp-Jud — orientação para o usuário — 14/11/2026
- Falta de URP agora é apresentada como atualização necessária pela equipe do site, com dados preservados, mês legível e detalhes técnicos recolhidos; cabeçalho, seção e rodapés deixam de repetir o erro técnico como instrução ao usuário.
- Campos explicam a diferença entre base de contribuição e desconto mensal. Ação explícita permite usar a menor base apurada pelo motor, somente com referência válida e base elegível conhecida; data e modalidade são preservadas.
- Testes de formulário: 39 aprovados; página completa conferida no Chrome em desktop e tela de 390px, com transporte local isolado e motor real. A atualização do parâmetro em produção permanece pendente de acesso administrativo.

## Funpresp-Jud — referência URP e orientação de limites — 14/11/2026
- Centralizada no motor a resolução temporal da URP e a validação do mínimo vinculado, com mensagens em reais, competência e fonte; a tela também informa o máximo elegível sem substituir entradas.
- Memórias novas e exportações PDF/XLSX registram a referência utilizada no mensal, 13º e retroativos completos; snapshots antigos continuam legíveis.
- Preparada, sem aplicação em produção, a migration `20261114_pju_urp_november.sql`: URP de R$ 206,11 publicada em 12/11/2026, com versionamento, preservação do JSON anterior e bloqueio de conflitos. Snapshots de regras históricas não são reescritos.
- Homologação local e limites registrados em `src/docs/HOMOLOGACAO_URP_2026-11-14.md`, incluindo uma falha preexistente da suíte ampliada de rubricas manuais.

## Extensão e automação de commit e push para o GitHub — 14/11/2026
- Ativada e configurada a extensão GitDoc (`vsls-contrib.gitdoc`) no Antigravity IDE (perfil de usuário e workspace), realizando auto-commit e auto-push no GitHub a cada salvamento ou término de atualização local.
- Adicionadas recomendações de extensões (`vsls-contrib.gitdoc`, `eamodio.gitlens`, `github.vscode-pull-request-github`) em `.vscode/extensions.json`.
- Adicionado script `scripts/git-sync.mjs` para automação completa de sincronização, commit semântico e push para o GitHub.
- Configurados comandos npm `sync`, `sync:watch` (monitoramento contínuo) e `git:push`.
- Criado wrapper PowerShell `git-sync.ps1`, Git hook `post-commit`, tasks do VS Code e aliases locais (`git sync` e `git autopush`).

## Migração da seleção de GAACTA na pensão — 14/11/2026
- Rascunhos e holerites antigos deixam de restaurar a seleção automática de GAACTA. Uma inclusão feita expressamente pelo usuário após esta correção permanece salva.

## Pensão alimentícia — padrão da GAACTA — 14/11/2026
- A GAACTA inicia desmarcada na composição da base da pensão, seguindo o padrão das demais verbas indenizatórias citadas.

## Nota de incidências da GAACTA — 14/11/2026
- Removida do card a nota sobre natureza indenizatória e isenção de PSS/IRRF, a pedido do usuário.

## Cabeçalho da base da GAACTA — 14/11/2026
- Removido o título antigo e o subtotal separado. O container recolhível agora apresenta “Composição da base de cálculo da GAACTA - R$ …”, tanto na composição por parcelas quanto na base manual.

## Rótulos e composição recolhível — 14/11/2026
- HE: título ajustado para “Composição da base de cálculo da hora extra”. GAACTA: parcelas selecionadas recolhidas em container expansível.

## VPNI dinâmica na base de HE — 14/11/2026
- Removidas as opções legadas VPNI — Lei e VPNI — Decisão da composição de HE. A VPNI passa a ser selecionada pelos créditos dinâmicos adicionados em Benefícios & Vantagens, por ID do card, sem somar os campos antigos à base de HE.

## Composição da base remuneratória de HE — 14/11/2026
- Cada card de HE oferece seleção independente de vencimento, GAJ, FC/CJ, AQ, GAE/GAS, VPNI, ATS, abono, GAACTA e créditos dinâmicos por ID, com valores e subtotal calculados pelo motor e persistência no holerite.
- GAACTA e créditos dinâmicos iniciam desmarcados. O abono usa o PSS mensal atual, incluindo rubricas contributivas, sem ciclos com a base de HE. Mantidos os bloqueios para substituições sem diferença e as incidências originais.
- Testes cobrem isolamento por card, base vazia, parcelas removidas, abono, GAACTA automática e créditos dinâmicos.

## Bloqueio de HE em substituições sem diferença — 14/11/2026
- Corrigida a interpretação anterior: destinos inferiores ou iguais passam a gerar zero no modo de substituição, em vez de usar a função titular. Campos inelegíveis ficam desabilitados a partir do resultado do motor; lançamentos antigos e horas globais residuais não contornam a restrição.
- Acrescentados testes de regressão de motor e interface para FC/CJ, servidor sem função e GAE/GAS.

## Horas extras durante substituição de função — 14/11/2026
- O HE usa a remuneração da função substituída somente quando ela supera o limite aplicado no card de Substituição; funções abaixo desse limite preservam o cálculo pela função titular.

## Jornada e divisor avançados no card de HE — 14/11/2026
- Jornada semanal e divisor mensal agora ficam recolhidos em Opções avançadas de jornada; o divisor aplicado permanece visível no resumo. A seção inicia aberta em jornada personalizada.


## Organização tributária do card de Substituição — 14/11/2026
- Opções de IR-EA, exclusão de IR e PSS-EA agrupadas em seção recolhível no padrão de HE. Competências e valor documentado mantidos no mesmo grupo; dias por função continuam na área principal.


## Simplificação do card de HE — 14/11/2026
- Removido o contêiner de IR mensal; a incidência padrão permanece implícita e as opções de EA e exclusão de IR continuam na seção avançada.


## Organização tributária do card de HE — 14/11/2026
- Incidência de IR mensal em contêiner próprio e opções de IR-EA e exclusão de IR em seção recolhível, seguindo a identidade do card de crédito.
- Preservados os meses de EA, a exclusividade entre os modos de IR e o isolamento entre instâncias. Sem opção de PSS para horas extras.


## Seleção previdenciária de GAE/GAS — 14/11/2026
- Trocas explícitas do tipo usam padrões de PSS configurados por poder: GAE incluída e GAS excluída, mantendo edição manual e snapshots.
- Adicionada nota fundamentada em STJ (AgInt no REsp 1.849.491/SP) e TNU (Tema 257) após a introdução do card.
- Migration versionada `20261114_gratification_pss_defaults.sql` preparada para PJU. Sem sua aplicação no banco, o card informa a ausência do padrão e mantém a seleção manual existente.

## Correção da associação de botões às categorias — 14/11/2026
- Corrigida a associação no catálogo: horas extras e substituição em **Serviço Extraordinário e Substituições**; GAACTA e Licença Compensatória em **Gratificações**.

## Reorganização das categorias de trabalho e gratificações — 14/11/2026
- Separadas as categorias **Serviço Extraordinário e Substituições** (horas extras e substituição de função) e **Gratificações** (GAE/GAS, GAACTA e Licença Compensatória).

## Categoria própria para GAE/GAS — 14/11/2026
- Movida a rubrica GAE / GAS para **Gratificações específicas**, separando-a de Trabalho Extraordinário & Funções.

## Ajustes visuais e organização do catálogo — 14/11/2026
- O estado de espera do card de pensão segue o padrão visual da calculadora, a categoria Descontos foi movida para o fim e a seção foi renomeada para **Adicionais, Verbas, Benefícios e Descontos**.

## Categoria própria para pensão alimentícia — 14/11/2026
- Criada a categoria **Descontos** no catálogo de rubricas predefinidas, que agora reúne o botão Pensão Alimentícia.

## Correção do card de pensão alimentícia — 14/11/2026
- A apuração da pensão aguarda o cálculo atual da folha, evitando oscilações e valores intermediários zerados.

## Card e Módulo de Pensão Alimentícia com Composição Dinâmica da Base — 14/11/2026
- UI & Cálculo (PensaoAlimenticiaCard, DynamicPayrollForm, dynamicPayrollForm.helpers, PresetControlsSection, presetGrossLines, useDynamicPresetInstances):
  - **Renomeação da Seção Central**: Atualizada a seção para **"Adicionais, Verbas, Benefícios e Pensão Alimentícia"** com tooltips e aria-labels correspondentes.
  - **Botão e Preset no Catálogo**: Adicionada opção pré-definida `pensao` (*Pensão Alimentícia*) na categoria `'beneficios'`, mantendo rigorosa ordenação alfabética canônica em `PREDEFINED_OPTIONS` e ícone representativo (`Scale`).
  - **Card Interativo de Pensão Alimentícia (`PensaoAlimenticiaCard.tsx`)**:
    - **Modalidades Percentual (%) e Valor Fixo (R$)**: Alternância dinâmica por seletor, com campo monetário no modo fixo e alíquota com atalhos numéricos em 1 clique (`15%`, `20%`, `25%`, `30%`, `33,33%`, `50%`) no modo percentual.
    - **Composição da Base Bruta**: Checkboxes para seleção individual de todas as parcelas remuneratórias da folha (Vencimento, GAJ, FC/CJ, AQ Título, AQ Treino, GAE/GAS, GAACTA, VPNI, ATS, 13º Salário, 1/3 de Férias, Abono de Permanência, Horas Extras, Substituição de Função e créditos avulsos criados dinamicamente em *Lançamentos e Ajustes Avulsos*).
    - **Deduções da Base de Cálculo (Cálculo sobre o Líquido)**: Checkboxes para abater da base da pensão os descontos legais obrigatórios (IRRF e PSS), Previdência Complementar (Funpresp) e rubricas de desconto criadas pelo usuário (como Plano de Saúde, Coparticipação, Mensalidades, etc.), além de campo para outros ajustes acordados judicialmente.
    - **Resumo Matemático e Fechamento**: Apuração clara de Base Bruta, Total de Deduções, Base Líquida, Alíquota e Valor Final da Pensão, integrando automaticamente o desconto no holerite (linha `PENSÃO ALIMENTÍCIA (D)`).
  - **Testes Unitários Automatizados**: Criada suíte de testes dedicada `test:alimony` cobrindo 100% dos cenários de cálculo percentual, líquido com IR/PSS e plano de saúde, fixo, ordenação alfabética e fechamento.

## Enriquecimento de Descrições e Sugestões em Lançamentos Avulsos — 13/11/2026
- UI & Usabilidade (ManualRubricasSection):
  - **Descrições e Exemplos Expandidos no Cabeçalho e Estado Vazio**: Subtítulo e texto orientativo atualizados para destacar explicitamente verbas frequentes da folha do PJU: empréstimos consignados, planos de saúde (mensalidade e coparticipação), pensões judiciais, mensalidades sindicais, além de créditos como VPNI, ATS, acertos e diferenças retroativas.
  - **Datalist de Autocompletar Dinâmico**: Campo de descrição agora integrado com `<datalist>` que sugere verbas canônicas de acordo com o tipo (Crédito ou Desconto) ao digitar.
  - **Pills de Sugestão Rápida em 1 Clique**: Adicionados botões de atalho diretamente abaixo do campo de descrição de cada card (`Empréstimo Consignado`, `Plano de Saúde`, `Coparticipação`, `Pensão Alimentícia`, `VPNI`, `ATS`, `Acerto Retroativo`, `Diferença Salarial`) para preenchimento imediato.
  - **Placeholders Contextuais**: Placeholders dinâmicos orientando o usuário com exemplos reais para créditos e descontos.

## Realocação de Auxílios para a Categoria Indenizações & Viagens — 13/11/2026
- UI & Usabilidade (dynamicPayrollForm.helpers):
  - **Auxílio Pré-Escolar e Auxílio Transporte realocados**: Movidos da categoria *"Benefícios & Vantagens"* para a categoria **"Indenizações & Viagens"** no catálogo de verbas.
  - Subtítulos das categorias atualizados para refletir o novo arranjo:
    - *Indenizações & Viagens*: "Diárias, auxílios e ressarcimento de transporte".
    - *Benefícios & Vantagens*: "Abono de permanência e vantagens pessoais (VPNI/ATS)".

## Atalhos de VPNI e ATS em Benefícios & Vantagens e Seção de Ajustes Avulsos Enxuta — 13/11/2026
- UI & Usabilidade (PresetControlsSection, DynamicPayrollForm, dynamicPayrollForm.helpers e ManualRubricasSection):
  - **Atalhos Rápidos de VPNI e ATS em Benefícios & Vantagens**: Adicionados os cards/chips **VPNI** e **ATS** na categoria *"Benefícios & Vantagens"* do catálogo visual de verbas.
  - **Repetição Suportada (`+ Outra`)**: Configurados como verbas multi-instância em `MULTI_INSTANCE_PRESETS`, permitindo inserção sucessiva e indicando o número de instâncias ativas no chip com link de rolagem rápida.
  - **Comportamento como Rubrica Manual**: Ao clicar em "Adicionar" ou "+ Outra", adiciona uma rubrica manual de crédito com a descrição pré-preenchida e editável (`"VPNI"` ou `"ATS"`), incidências habituais de IR e PSS ativas e realiza rolagem suave com destaque visual para a seção de lançamentos avulsos.
  - **Card de Lançamentos e Ajustes Avulsos Enxuto**: Removida a barra de templates pré-fabricados (inclusive Acerto/Retroativo), mantendo no topo exclusivamente os botões **`Crédito livre`** e **`Desconto livre`**, com totalizadores segregados e a gaveta de progressive disclosure para opções tributárias avançadas (IR-EA / RRA, PSS retroativo e Funpresp).

## Modernização da Seção de Rubricas Manuais (Lançamentos e Ajustes Avulsos) — 13/11/2026
- UI & Usabilidade (ManualRubricasSection, DynamicPayrollForm e useCalculatorState):
  - **Renomeação e Recontextualização**: Seção renomeada para **"Lançamentos e Ajustes Avulsos"**, com descrição explicativa voltada ao servidor.
  - **Atalhos Rápidos em 1 Clique (Templates Frequentes)**: Adicionada barra com chips de inserção rápida para verbas recorrentes do PJU com configurações pré-preenchidas:
    - `+ VPNI (Quintos/Décimos)`: Crédito com incidência padrão de IR e PSS.
    - `+ ATS (Anuênios)`: Crédito com incidência de IR e PSS.
    - `+ Acerto / Retroativo (EA)`: Crédito com IR de Exercício Anterior (RRA) configurado.
    - `+ Pensão Alimentícia Avulsa`: Desconto avulso.
    - Botões para inserção livre de créditos e descontos genéricos.
  - **Separação Visual e Filtro de Lançamentos**: Totalizadores segregados com destaque visual em verde (créditos) e vermelho (descontos), e botões de filtro para visualizar "Todos", "Apenas Créditos" ou "Apenas Descontos".
  - **Progressive Disclosure (Gaveta de Opções Tributárias Avançadas)**: As incidências habituais de folha mensal (IR e PSS) ficam expostas de forma limpa no topo do card, enquanto opções de Exercício Anterior (IR-EA) com competências retroativas, PSS e Funpresp histórica ficam organizadas em gaveta colapsável, abrindo-se automaticamente apenas quando a rubrica possui configuração de EA ou competência separada ativa.
  - **Feedback de Integração de Base**: Indicação visual destacada nos créditos avulsos informando que a verba fica disponível para seleção dinâmica nas bases de cálculo de GAACTA, Férias, 13º Salário e GAE/GAS.

## Simplificação de Categoria para "Direitos Periódicos" — 13/11/2026
- UI & Usabilidade (dynamicPayrollForm.helpers e PROJECT_RULES):
  - Simplificado o título da categoria de "Direitos Periódicos & Afastamentos" para somente **"Direitos Periódicos"** no catálogo de verbas e adicionais, tornando o layout mais limpo e conciso após a realocação da licença compensatória.

## Reorganização da Licença Compensatória e Remoção de Vantagens Pessoais do Catálogo — 13/11/2026
- UI & Organização (PresetControlsSection, dynamicPayrollForm.helpers, PresetInstanceCard e LicenseCard):
  - **Licença Compensatória movida para "Trabalho Extraordinário & Funções"**: alinhada à natureza de cumulação de acervo/função singular decorrente de trabalho e regime especial de compensação (Resolução STM nº 376/2025).
  - **Badge e Alerta Normativo de Revogação**: adicionado badge informativo no cabeçalho do card de Licença Compensatória (`Res. STM Nº 376/2025 • Revogada pela Res. 397/2026` para JMU) e aviso explicativo no corpo do card documentando a revogação expressa da norma pela Resolução STM nº 397/2026.
  - **Remoção de "Vantagens Pessoais (VPNI / ATS)" do Catálogo**: retirado o botão redundante do catálogo de verbas, uma vez que as vantagens pessoais são lançadas diretamente pelo servidor no formulário ou como rubricas manuais de crédito.

## Ajuste de Nomenclatura do Botão de GAE / GAS — 13/11/2026
- UI & Usabilidade (PresetControlsSection / dynamicPayrollForm.helpers):
  - Simplificado o rótulo do botão/chip no catálogo de adicionais de "Gratificação Específica (GAE / GAS)" para somente **"GAE / GAS"**, proporcionando leitura direta e objetiva.

## Catálogo Visual de Adicionais, Verbas e Benefícios — 13/11/2026
- UI & Usabilidade (PresetControlsSection e DynamicPayrollForm):
  - Substituído o seletor dropdown fechado por um catálogo visual categorizado com Chips e botões interativos em 1 clique.
  - Agrupamento em 4 categorias conceituais:
    1. **Trabalho Extraordinário & Funções**: Horas Extras (50%/100%), Adicional Noturno, Adicional de Qualificação e Substituição de Função/Cargo em Comissão.
    2. **Direitos Periódicos & Afastamentos**: Férias (1/3 Constitucional), Gratificação Natalina (13º Salário) e Abono de Permanência.
    3. **Indenizações & Viagens**: Diárias de Viagem, Indenização de Transporte e Ajuda de Custo (Mudança).
    4. **Benefícios & Vantagens**: Auxílio-Alimentação, Auxílio Pré-Escolar, Auxílio-Transporte e Gratificações Específicas (GAE/GAS e GAACTA).
  - Campo de busca instantânea integrado com filtro em tempo real por nome da verba, descrição e palavras-chave/tags.
  - Feedback de estado em tempo real: verbas ativas exibem indicador visual "✓ Adicionado" e, ao clicar, realizam rolagem suave (*scroll into view*) com destaque animado no card correspondente.
  - Verbas multi-instância (Horas Extras e Substituição) exibem indicador de quantidade ativa e botão rápido "+ Outra" para adição sucessiva.
  - Renomeada a seção no formulário dinâmico para "Adicionais, Verbas e Benefícios" com subtítulo explicativo amigável, eliminando o jargão contábil e permitindo localização imediata pelo usuário.

## Composição Dinâmica da Base da Gratificação Específica (GAE / GAS) — 13/11/2026
- UI & Cálculo (GratificationCard e Motor de Agência):
  - Criado o componente dedicado `GratificationCard.tsx` para a Gratificação Específica (GAE / GAS), espelhando o comportamento do 13º Salário e da GAACTA.
  - Conforme os arts. 16, § 1º e 17, § 1º da Lei nº 11.416/2006, a GAE e a GAS incidem legalmente a 35% sobre o vencimento básico do servidor:
    - O Vencimento Básico permanece selecionado por padrão (`gratIncideVencimento: true` em `INITIAL_STATE`, `calculatorState.ts` e `stateToParams.ts`).
    - Todos os demais créditos (GAJ, FC/CJ, AQ Títulos, AQ Treinamento, VPNI, ATS, Abono de Permanência, rubricas manuais de crédito e outras parcelas avulsas) permanecem disponíveis para seleção opcional pelo usuário em caso de peculiaridades administrativas/judiciais, mas **desmarcados por padrão** (`false`).
  - Exibição de subtotal com a "Base apurada da gratificação" e o "Valor da Gratificação (35%)" recalculados em tempo real.
  - Criada suíte de testes unitários isolados em `tests/gratificationIsolation.test.ts` e script de execução `scripts/test-gratification-isolation.mjs` (`npm run test:gratification`).

## Composição Dinâmica da Base de Férias (1/3 Constitucional) — 13/11/2026
- UI & Cálculo (VacationCard e Motor de Agência):
  - Implementada seleção dinâmica de parcelas na base de cálculo de Férias (1/3 Constitucional) nos moldes da Gratificação Natalina (13º) e da GAACTA.
  - Parcelas regulares ativas por padrão: Vencimento Básico, GAJ (140%), FC/CJ, AQ Títulos, AQ Treinamento, VPNI (Lei e Decisão), ATS (Anuênios) e Gratificações Específicas (GAE/GAS).
  - Suporte interativo para inclusão e exclusão de parcelas via checkboxes com exibição dos valores em tempo real.
  - Abono de Permanência selecionado por padrão (`feriasIncideAbono: true` em `INITIAL_STATE`, `calculatorState.ts` e `stateToParams.ts`), incidindo na base de férias quando o abono estiver ativo e sendo marcado automaticamente ao incluir o abono de permanência.
  - Inclusão interativa de rubricas manuais de crédito criadas pelo usuário (`feriasRubricasInclusas`) e campo para ajustes/outras parcelas avulsas (`feriasOutrasParcelas`).
  - Exibição de subtotal com a "Base apurada da remuneração (Férias)" e o "1/3 Constitucional correspondente".
  - Criada suíte de testes unitários isolados em `tests/vacationIsolation.test.ts` e script de execução `scripts/test-vacation-isolation.mjs` (`npm run test:vacation`).

## Seleção Padrão do Abono de Permanência na Gratificação Natalina (13º Salário) — 13/11/2026
- UI & Cálculo (ThirteenthCard e Motor de Agência):
  - Definida a incidência do Abono de Permanência na base de cálculo da Gratificação Natalina (13º Salário) como selecionada por padrão (`decimoIncideAbono: true` em `INITIAL_STATE`, `calculatorState.ts` e `stateToParams.ts`).
  - No card da Gratificação Natalina (13º Salário), o checkbox do Abono de Permanência permanece selecionado por padrão (`checked={incideAbono}` com default `true`), incidindo na remuneração de referência e no cálculo das parcelas assim que o servidor receber abono.
  - Ao ativar ou incluir o Abono de Permanência (seja pelo seletor de rubricas pré-definidas em `useDynamicPresetInstances` ou marcando o checkbox `recebeAbono` nos formulários de entradas), o abono é automaticamente marcado para incidência na composição do 13º salário (`decimoIncideAbono: true`).
  - Adicionado teste unitário em `tests/thirteenthIsolation.test.ts` validando a seleção por padrão, o reflexo no cálculo da remuneração de referência, e a exclusão manual quando desmarcado.

## Seleção Padrão do Abono de Permanência na GAACTA — 13/11/2026
- UI & Cálculo (GaactaCard e Motor de Agência):
  - Definida a incidência do Abono de Permanência na base de cálculo da GAACTA como selecionada por padrão (`gaactaIncideAbono: true` em `INITIAL_STATE`, `calculatorState.ts` e `stateToParams.ts`).
  - No card da GAACTA, o checkbox do Abono de Permanência permanece selecionado por padrão, incidindo imediatamente assim que o servidor receber o abono.
  - Ao adicionar o Abono de Permanência (seja pelo seletor de rubricas pré-definidas ou marcando o campo de abono), o abono é automaticamente marcado para incidência no card da GAACTA.
  - Adicionado teste automatizado em `tests/gaacta.test.ts` validando o comportamento de seleção padrão e incidência automática.

## Restauração e Disponibilidade da GAACTA em Rubricas Pré-definidas (JMU e CJF) — 13/11/2026
- UI & Seletor de Rubricas:
  - Atualizada a nomenclatura no dropdown de Rubricas Pré-definidas para "Gratificação por Atividades de Alta Complexidade (GAACTA)", alinhando o rótulo ao título canônico do card e garantindo fácil localização alfabética no grupo de gratificações.
  - Ordenação alfabética rigorosamente preservada em `PREDEFINED_OPTIONS`.
- Configuração e Precedência Data-Driven:
  - Adicionada parametrização de `gaacta_rules` para a Justiça Federal (CJF e TRFs) e JMU no fallback transitório de `ConfigService`, permitindo disponibilidade imediata da rubrica para todas as calculadoras do PJU a partir de 06/2026.
  - Criada migration idempotente `supabase/migrations/20261113_cjf_gaacta_validity.sql` para cadastrar a regra na tabela `org_config` dos órgãos da Justiça Federal.
  - Ajustado o crachá normativo em `PresetInstanceCard` para exibir "PJU • 15%" ou a norma específica do tribunal quando não houver regra customizada.
- Testes:
  - Adicionados testes unitários em `tests/gaacta.test.ts` e `tests/configService.test.ts` cobrindo nomenclatura, ordenação, detecção em `hasPresetValue`, resolução em `resolveGaactaRule` e integração no `ConfigService`.

## Remoção e vigência da GAACTA — 10/11/2026
- Corrigida a remoção do card para limpar o valor calculado e as entradas próprias da GAACTA; o motor não reativa mais a gratificação a partir de um valor residual salvo.
- Percentual e vigência passam a vir de configuração versionada do órgão. A regra da Resolução STM nº 397/2026 só é oferecida e calculada a partir da competência 06/2026; competências anteriores sem regra cadastrada não geram GAACTA.
- Adicionada migration idempotente para registrar a vigência na configuração da JMU/STM, preservando configurações divergentes para revisão.

## Composição Dinâmica da Base do 13º Salário (Estilo GAACTA) — 10/11/2026
- Implementada seleção dinâmica de parcelas na base do 13º salário (`thirteenthCalculations.ts` e `ThirteenthCard.tsx`), nos mesmos moldes do card da GAACTA:
  - Parcelas regulares ativas por padrão: Vencimento Básico, GAJ (140%), FC/CJ, AQ Títulos, AQ Treinamento, VPNI (Lei 11.416/06 e Decisão), ATS (Anuênios) e Gratificações Específicas (GAE/GAS).
  - Suporte dinâmico para inclusão interativa de Abono de Permanência, rubricas manuais de crédito criadas pelo usuário e campo de ajustes avulsos na base.
  - Exibição em tempo real dos valores de cada rubrica com subtotal apurado da remuneração de referência do 13º.
  - Integração plena com a apuração de saldos da 1ª e 2ª parcela e isolamento estrito de PSS e IRRF.
- Adicionados testes de regressão em `tests/thirteenthIsolation.test.ts`.


## Saldo automático da 2ª Parcela do 13º Salário (Ajuste de Adiantamento) — 10/11/2026
- Implementada apuração automática do saldo complementar da 2ª parcela do 13º salário (`thirteenthCalculations.ts` e `ThirteenthCard.tsx`): ao preencher manualmente o valor efetivo do adiantamento recebido anteriormente (ex.: rubricas `00177` e `11238` da JMU/PJU), a calculadora apura automaticamente o saldo da 2ª parcela (`remuneração integral - adiantamento informado`), garantindo que o total bruto do 13º e as incidências tributárias (IRRF e PSS) reflitam 100% da base anual sem exigir contas manuais por parte do servidor.
- Adicionada orientação visual e detalhamento de cálculo no card do 13º salário, com indicação das rubricas de desconto correspondentes no contracheque e opção para personalização manual avulsa do saldo da 2ª parcela quando necessário.
- Incluídos testes unitários em `tests/thirteenthIsolation.test.ts` validando a integridade da apuração de saldos, retenções tributárias integrais e isolamento estrito de componentes.


## Funpresp em rubricas manuais — integração ao main atualizado — 10/11/2026
- Interface: resumo mensal da Funpresp junto à configuração previdenciária, resumo do 13º dentro do Resumo Calculado desse card e apuração de cada retroativo na competência correspondente; removido o painel global da seção Rubricas Manuais.
- Revisão pré-merge: a opção de Funpresp mensal não é exigida indevidamente na competência antiga de um vínculo exclusivo de PSS; a classificação obrigatória histórica continua independente. Teste de regressão reproduz o bloqueio e verifica ambos os comportamentos.
- Substituído o rateio individual fictício por resumo Funpresp compartilhado e pendências explícitas; resultados, salvamento e exportação ficam bloqueados até a apuração histórica necessária ser concluída.
- Integradas as rubricas manuais aos vínculos por competência original, com validação de regime, participação, tabelas, incidências independentes, fontes e bases históricas.
- Adicionado catálogo previdenciário data-driven com classificação e vigência; natureza desconhecida ou documentação incompleta mantém a apuração pendente.
- Preservados os cálculos recentes de IR-EA/RRA: as competências correntes seguem a apuração mensal atual e os créditos de exercícios anteriores usam o cálculo progressivo por competências distintas e a alocação por entrada do motor de IR-EA.
- Preservados os recursos recentes de IR-EA/RRA, indenização de transporte e configuração do `main`. Os testes de apuração previdenciária foram ajustados para fornecer competências, tabelas e catálogos sintéticos que esses fluxos agora exigem.
- Homologação local e leitura pública após a migração foram registradas em `src/docs/HOMOLOGACAO_FUNPRESP_2026-11-05.md`. A migration `20261105_pju_pension_catalog.sql` já foi aplicada, com autorização, ao projeto `salario_do_servidor`; esta integração não reaplica nem altera o banco.
- Validação integrada: testes Funpresp (etapas 1–3, incluindo PostgreSQL descartável), IR-EA, formulário, configuração e transporte aprovados; TypeScript e build aprovados.

## Indenização de Transporte — CJF e Justiça Federal

- Implementada a Indenização de Transporte para o Conselho da Justiça Federal (CJF) e os Tribunais Regionais Federais (TRFs 1 a 6), estendendo a infraestrutura de cálculo data-driven com preservação integral do comportamento já implantado para a JMU.
- Regulamentação baseada na Resolução CJF nº 4/2008 (arts. 54 a 58) e nas Portarias CJF nº 43/2025 (R$ 2.289,21) e nº 182/2026 (R$ 2.391,30).
- Suporte à distinção entre a competência da folha de pagamento e o mês de execução do serviço externo (art. 56), com contagem de dias restrita ao calendário do mês de serviço, incluindo virada de ano e anos bissextos.
- Modelagem segregada da data de publicação no DOU e dos efeitos financeiros retroativos a 1º de janeiro de cada exercício, com alertas informativos nas simulações anteriores à publicação e indisponibilidade explícita para períodos sem cadastro normativo (evitando presunção histórica de valores).
- Preservação da isenção de IR, PSS e Funpresp-Jud, ausência de reflexo no auxílio-alimentação e nas diárias, crédito único no Holerite e detalhamento completo em salvamento, restauração e exportações PDF e Excel.
- Preparada migration idempotente em `supabase/migrations/20261110_cjf_transport_indemnity.sql` com guarda de segurança e fallback técnico transitório em `ConfigService.ts`.

## Recomendação de modelos — 10/11/2026
- Preservada a preferência por Luna e adotada recomendação caso a caso de modelo e esforço, com justificativa e atenção à economia de recursos.

## Indenização de Transporte — meses de transição

- Para a JMU, competências com novo valor em vigência intramês passam a simular o valor atualizado para o mês inteiro, com alerta sobre a data efetiva e a convenção adotada. A ressalva acompanha as exportações PDF e Excel.


## Histórico da Indenização de Transporte — JMU

- Incluída a configuração histórica do ATN STM nº 596/2022, publicada em 21/10/2022, e versionados divisor e incidências para preservar simulações anteriores. Na etapa inicial, fevereiro de 2026 permanecia indisponível até a definição da convenção de simulação registrada acima.

## Indenização de Transporte — JMU

- Adicionada simulação por dias elegíveis, com configuração e vigência próprias, memória de cálculo e crédito no holerite, sem incidências ou desconto de alimentação.
- O ATN STM nº 935/2026 foi publicado em 13/02/2026; a competência de transição permanece indisponível sem datas das diligências. A configuração foi aplicada ao banco em 10/11/2026 após ensaio transacional, validação de isolamento e idempotência; o frontend requer implantação para disponibilizar o card no site.


## Alinhamento do Atalho com a Memória do IR-EA e Auto-Expansão — 07/11/2026
- Atualiza o texto do botão de atalho em `IrEaCompetencias.tsx` de "Ver Apuração do IR-EA" para "Ver Memória do IR-EA", alinhando-o com a nomenclatura oficial da seção no rodapé.
- Configura o scroll para expandir automaticamente o acordeão colapsado (`details.open = true`) da Memória do IR-EA ao ser clicado, permitindo ao servidor visualizar instantaneamente a tabela de cálculo de RRA e o destaque visual.

## Auto-Ordenação Cronológica e Dinamismo Temporal nas Competências de EA — 07/11/2026
- Implementa auto-ordenação cronológica automática das competências originais de EA (`IrEaCompetencias.tsx` e `irEaCalculations.ts`), permitindo ao servidor inserir meses em qualquer ordem sem exigência de ordenação prévia nem travamento da calculadora.
- Cria função inteligente de cascata temporal (`getPreviousMonth`): ao adicionar um novo mês trabalhado em um card com competências já existentes, sugere automaticamente o mês imediatamente anterior à menor competência (ex.: tendo `11/2025`, sugere `10/2025`; tendo `01/2025`, sugere `12/2024`).
- Adiciona o extrator universal de ano (`extractYearFromRef`), corrigindo o parsing quando a competência do holerite é fornecida em formato MM/AAAA (como `11/2026`, `01/2027` ou `05/2028`), garantindo que o teto dinâmico `max` e o auto-preenchimento reflitam com precisão o ano da folha (dezembro do ano anterior correspondente).
- Confere resiliência ao motor de cálculo contra campos transitórios vazios durante a digitação de meses, eliminando erros indevidos de tela.

## Inicialização Automática da Competência de EA ao Habilitar Opção — 07/11/2026
- Inicializa automaticamente a competência com dezembro do ano anterior (`anoMaximoEa-12`) no exato momento em que o servidor clica em "Incluir na base do IR (Exercício Anterior - EA)" nos cards de Horas Extras, Substituição e Rubricas Manuais.
- Elimina a mensagem de "Cálculo indisponível" decorrente de competências vazias imediatamente após habilitar EA, garantindo que o cálculo de RRA e o resumo líquido do card apareçam instantaneamente e sem atrito.
- Preserva a flexibilidade de o servidor alterar o mês ou adicionar novas competências sem exigir preenchimento do zero.

## Blindagem de Usabilidade e Orientação Temporal nas Competências de IR-EA — 07/11/2026
- Adiciona trava inteligente no seletor de competências originais (`IrEaCompetencias.tsx`), restringindo a data máxima (`max`) a dezembro do ano anterior ao pagamento (`anoMaximoEa-12`), orientando o servidor que o RRA é restrito a parcelas de anos anteriores.
- Define sugestão automática inteligente ao clicar em "+ Adicionar mês trabalhado", pré-preenchendo dezembro do ano anterior (`anoMaximoEa-12`) em vez de abrir em branco ou induzir à seleção do mês corrente.
- Inclui alerta visual reativo imediato no card caso uma competência do ano corrente seja informada, esclarecendo com base no art. 12-A da Lei nº 7.713/88 que parcelas do mesmo exercício financeiro integram a remuneração mensal normal e são tributadas pela folha corrente.
- Aprimora a legenda e o rótulo de desconto no resumo calculado (`presetGrossLines.ts`), identificando explicitamente quando uma parcela marcada com EA é tributada na base mensal por pertencer ao mesmo ano do holerite (`Desconto IR mensal (mesmo ano da folha — sem RRA)`).
- Conecta a passagem da `competenciaReferencia` através de `OvertimeCard`, `SubstitutionCard` e `ManualRubricasSection`, garantindo coerência temporal em todos os módulos.

## Atualização do Texto Didático de RRA nas Competências de EA — 07/11/2026
- Atualiza a redação explicativa do callout de RRA (`IrEaCompetencias.tsx`) com texto detalhado sobre a retenção de valores acumulados e a diluição das alíquotas de imposto.
- Apresenta as faixas de isenção de 2026 proporcionais aos meses informados (1 mês: até R$ 2.428,80; 2 meses: até R$ 4.857,60; 3 meses: até R$ 7.286,40).
- Orienta o servidor a indicar os meses correspondentes aos comprovantes de pagamento e preserva a dica contextual por tipo de parcela.

## Migração do Card de IR-EA para o Rodapé e Ajustes Avançados Colapsáveis — 07/11/2026
- Elimina o card invasivo de "Apuração do IR-EA" do meio do formulário (`DynamicPayrollForm.tsx`), despoluindo a tela principal e deixando a apuração de atrasados (RRA) 100% fluida e automática a partir dos meses informados nas parcelas.
- Reposiciona a seção de auditoria e ajustes avançados de IR-EA (`IrEaContextSection.tsx`) para o rodapé (`ResultsSummary.tsx`), integrada à "Memória do IR-EA" (`IrEaMemory.tsx`), sob a seção "Auditoria e Memória de Cálculo".
- Transforma os campos de override (NM do demonstrativo, deduções documentadas e opção de dependentes) em um acordeão colapsado por padrão (`<details>`), que só é expandido se houver ajuste ativo ou se o usuário clicar para configurar.
- Adiciona o botão de restauração rápida `↺ Voltar para contagem automática`, permitindo ao usuário desfazer overrides manuais de NM instantaneamente com um clique.
- Mantém o fallback de recuperação em caso de erro na tela de simulação e preserva o smooth scroll do atalho "Ver Apuração do IR-EA ↓" apontando para a auditoria no rodapé.

## Contextualização do Callout Didático do IR-EA por Tipo de Parcela — 07/11/2026
- Adiciona a propriedade contextual `tipo?: 'horas_extras' | 'substituicao' | 'rubrica'` ao componente `IrEaCompetencias.tsx`.
- Restringe a menção a "teto mensal de horas" exclusivamente ao card de Horas Extras (`OvertimeCard.tsx`).
- Adapta a mensagem nos cards de Substituição de Função (`SubstitutionCard.tsx`) e Rubricas Manuais de Crédito (`ManualRubricasSection.tsx`) para textos próprios da natureza da parcela (período de substituição ou competência de origem da rubrica).

## Inclusão de Painel Didático sobre RRA no Módulo de Competências de IR-EA — 07/11/2026
- Adiciona callout explicativo e didático (`Info`) dentro do componente `IrEaCompetencias.tsx` exibido ao marcar uma parcela como Exercício Anterior (EA).
- Esclarece para o servidor público a regra de multiplicação das faixas de isenção pelo número de meses (RRA - Lei nº 7.713/88, art. 12-A), com exemplos numéricos claros (1 mês até R$ 2.259,20; 2 meses até R$ 4.518,40; 3 meses até R$ 6.777,60).
- Orienta sobre a flexibilidade de cadastrar múltiplos meses no mesmo card ou segregar em cards individuais por mês (para fins de controle do teto mensal de horas).

## Correção da Seleção de "Outra Jornada Personalizada" no Card de Horas Extras — 07/11/2026
- Corrige o comportamento onde a opção "Outra jornada personalizada" no seletor de Carga Horária Semanal retrocedia instantaneamente para o padrão anterior (35h na JMU ou 40h na JF) devido à inferência reversa baseada na jornada semanal em branco ou padrão.
- Adiciona a propriedade explícita `jornadaPersonalizada?: boolean` ao modelo `OvertimeEntry` e à hidratação em `calculatorState.ts`.
- Garante a abertura e estabilidade imediata do painel de configuração personalizada com o campo "Jornada semanal (h):" e a memória da fórmula legal `(Jornada ÷ 6) × 30`.
- Melhora a usabilidade permitindo apagar e redigitar valores nos campos de jornada semanal e divisor sem travar no valor mínimo de 1.
- Adiciona teste automatizado em `tests/overtimeFederal.test.ts` validando a retenção do modo personalizado, cálculo do divisor para 25h (divisor 125) e reversão para jornada padrão.

## Simplificação de Linguagem e UX Writing nas Competências do IR-EA — 07/11/2026
- Adequa os textos da seção de competências originais do IR-EA para linguagem acessível e compreensível ao servidor público leigo.
- Substitui termos excessivamente burocráticos ("Competências originais do IR-EA", "Adicionar competência original", "competência X") por termos intuitivos e práticos ("Meses em que o serviço foi prestado (Ano Anterior)", "Adicionar mês trabalhado", "Mês trabalhado X").
- Substitui mensagens técnicas por orientações claras, explicando de forma didática o benefício do cálculo por RRA (Lei nº 7.713/88) na apuração mensal para evitar retenção excessiva de imposto.

## Padronização Visual da Seção de Competências Originais do IR-EA — 07/11/2026
- Substitui o link textual sublinhado por um botão de ação estilizado com ícone `Plus` (`Adicionar competência original`), com cantos arredondados, borda suave e tipografia em harmonia com o restante do site.
- Substitui o texto corrido sublinhado `Remover mês X` por um botão de ação compacto com ícone de lixeira (`Trash2`) e hover em tom de erro.
- Transforma a mensagem de competências pendentes em um badge estruturado com ícone `AlertCircle`, eliminando qualquer elemento textual cru fora do design system.

## Integração da Memória de Cálculo Unitária ao Resumo Calculado da Hora Extra — 07/11/2026
- Move as linhas da memória de cálculo unitária (Valor da Hora Normal com indicação do divisor ativo, Valor unitário da Hora +50% e +100%) para dentro do acordeão oficial de "Resumo calculado" (`PresetGrossSummary` via `presetGrossLines.ts`).
- Remove o bloco avulso do interior do `OvertimeCard.tsx`, garantindo total consistência visual e arquitetural com os demais cards do produto.
- Adiciona teste de integração em `tests/overtimeFederal.test.ts` assegurando a presença das linhas unitárias e a fidelidade dos valores no resumo calculado.

## Parametrização Dinâmica de Jornada e Divisor Mensal de Horas Extras — 07/11/2026
- Adequação completa do módulo de Serviço Extraordinário ao art. 7º da Resolução STM nº 374/2025 (c/c Resolução STM nº 399/2026) e art. 46 da Resolução CJF nº 4/2008 (redação das Resoluções CJF nº 186/2012 e 973/2025).
- Adiciona seletor inteligente de carga horária semanal nos cards de horas extras com atalhos legais para 35h (divisor 175 - padrão JMU), 40h (divisor 200 - padrão JF), 30h (divisor 150 - jornadas especiais/redução legal), 20h (divisor 100 - médicos e odontólogos) e jornada personalizada via fórmula matemática oficial: (Jornada Semanal ÷ 6) × 30.
- Disponibiliza campo editável do divisor mensal por instância (`OvertimeEntry.divisor`), permitindo override numérico direto pelo usuário com isolamento estrito entre cards distintos na mesma folha.
- Inclui checkbox para serviço prestado durante o recesso forense / plantão, elevando dinamicamente o teto mensal informativo da JMU de 30h para 50h (art. 6º, § 1º da Res. STM 374/2025).
- Adiciona painel de Memória de Cálculo Unitária no card, exibindo em tempo real os valores apurados da Hora Normal, Hora Extra a 50% e Hora Extra a 100% para conferência direta com o contracheque.
- Torna o badge normativo do card (`PresetInstanceCard`) reativo ao divisor da respectiva instância (ex.: "Res. STM Nº 374/2025 • Divisor 150").
- Adiciona 4 novos testes unitários em `tests/overtimeFederal.test.ts` cobrindo divisor 150, divisor 100, fórmula proporcional e isolamento entre múltiplas instâncias na mesma folha.

## Neutralização dos Descontos Fantasmas e Unificação em Rubricas Manuais — 07/11/2026
- Neutraliza definitivamente os campos legados `emprestimos`, `planoSaude` e `pensao` na hidratação de rascunhos (`hydrateCalculatorState`), impedindo que valores residuais salvos no `localStorage` por testes antigos ou simulações anteriores poluam o Detalhamento do contracheque como "descontos fantasmas".
- Mantém a arquitetura limpa e unificada do sistema, onde todos os descontos facultativos ou avulsos (como planos de saúde, coparticipações, consignações e pensões) são gerenciados exclusivamente pelo card oficial de **Rubricas Manuais**.
- Remove qualquer seção ou card redundante no formulário dinâmico.

## Preservação do Estado de Abertura do Resumo Calculado nos Cards — 07/11/2026
- Corrige o recolhimento indesejado da seção "Resumo calculado" (`PresetGrossSummary`) dentro dos cards enquanto o usuário digita valores nos campos.
- Implementa controle de estado reativo (`open={isOpen}`) e retenção das últimas linhas apuradas (`lastLinesRef`) durante os recálculos assíncronos do motor, impedindo que o componente desmonte (`return null`) e seja recriado fechado quando as entradas calculadas ficam transitoriamente vazias.
- Adiciona teste automatizado de regressão em `tests/presetGrossSummary.test.ts` validando a retenção de abertura e integridade dos valores durante a digitação.

## Padronização e Reposicionamento das Memórias de Cálculo no Detalhamento — 07/11/2026
- Padronização visual completa da Memória Previdenciária (`PensionMemory`) e da Memória do IR-EA (`IrEaMemory`) com classes de tipografia do design system (`text-body-xs font-semibold`, `font-mono font-medium tabular-nums`, container neutro `bg-neutral-50/60 dark:bg-neutral-800/40` com bordas suaves e descrição explicativa de suporte).
- Reposicionamento das memórias de cálculo do topo do Detalhamento para o rodapé (abaixo das tabelas do Holerite e de Diárias), sob a seção agrupada "Auditoria e Memória de Cálculo", garantindo leitura prioritária e direta do contracheque sem poluição visual no topo da tabela.

## Dedução Automática de Dependentes no IR-EA e Simplificação da Usabilidade — 07/11/2026
- Inclusão de atalho contextual e explicativo ("Ver Apuração do IR-EA ↓") dentro de cada card onde uma parcela de Exercício Anterior (EA) for marcada, com rolagem suave (smooth scroll) e realce visual temporário no card de apuração consolidada.
- Reposicionamento do card "Apuração do IR-EA" para após as "Rubricas Manuais", imediatamente antes do Detalhamento da folha e observações, garantindo uma hierarquia visual limpa e impedindo que o card se perca entre múltiplos cards de parcelas.
- Inclusão de badge normativo padronizado no cabeçalho do card de "Apuração do IR-EA" ("Lei 7.713/88, art. 12-A • RRA"), alinhado ao padrão visual dos demais cards da calculadora.
- Integração direta dos dependentes informados no cabeçalho na apuração do IR-EA (RRA): quando o servidor informa dependentes, a dedução legal (R$ 189,59 por dependente) é calculada e aplicada automaticamente na base dos atrasados, sem exigir que o usuário abra seções avançadas ou calcule valores manualmente.
- Controle reativo por checkbox transparente na seção de apuração do IR-EA ("Deduzir dependentes na base do IR-EA"), ativo por padrão quando há dependentes informados, com opção de desmarcar com um clique caso a fonte pagadora não tenha abatido dependentes na competência de origem.
- Proteção do motor de cálculo contra bloqueios indevidos causados por itens de ajuste documental adicionados e deixados em branco no formulário.
- Registro detalhado na memória de cálculo e nas exportações (PDF/Excel) identificando a quantidade de dependentes e o valor exato abatido na base do RRA.

## Expansão do IR-EA/RRA para múltiplas competências e distinção do impacto marginal — 07/11/2026
- Desbloqueia a apuração progressiva de IR-EA / RRA para qualquer número de meses ($NM \ge 1$), permitindo simulações com competências distintas (ex.: outubro e novembro) em horas extras, substituições e rubricas manuais.
- Aplica a redução tributária de 2026 (Lei nº 15.270/2025 e Anexo X da IN RFB nº 1.500/2014) sobre o montante tributável acumulado recebido no mês, conforme a fundamentação oficial estrita, sem multiplicação ou divisão indevida dos limites de R$ 5.000,00 e R$ 7.350,00 pelo número de meses.
- Migração administrativa versionada `20261107_expand_ir_ea_rra_reduction.sql` encerrando a vigência da regra temporária anterior (`2026-11-06`) e instituindo a revisão ativa `ir-ea-20261107-v1` com `valid_to = NULL`, preservando integralmente o histórico de migrações aplicadas.
- Diferencia o rateio proporcional do acréscimo efetivo na folha no card de rubricas manuais de crédito com IR mensal: o resumo calculado passa a exibir o desconto proporcional rateado no líquido e uma linha informativa de acréscimo efetivo na folha quando houver diferença marginal, sem dupla dedução.
- Cobertura completa de testes automatizados com 100% de aprovação (reprodução CJF jan/2027 com nov/nov e nov/out, $NM$ documental, acréscimo marginal, integridade das migrações e TypeScript).

## Sincronização do pagamento do IR-EA com o cabeçalho — 06/11/2026
- O adaptador deriva o mês de pagamento do mês/ano da folha em cada cálculo, preservando competências originais, NM e documentos. Elimina a data separada desatualizada ao projetar holerites futuros ou reabrir rascunhos.
- O campo do pagamento passa a ser informativo e acompanha o cabeçalho automaticamente. O motor mantém a validação de consistência para chamadas diretas. Sem alterações em alíquotas ou configuração do banco.
- Regressão do caso janeiro/2027 com EA de novembro/2026 e contexto antigo outubro/2026; cobertura de atualização do mês, restauração e preservação do snapshot.

## Correção auditada do IR-EA, competências e memória de cálculo — 06/11/2026
- Corrige a seleção dos limites das faixas, exige tabela vigente e contexto documental, e remove o fallback silencioso para a alíquota máxima no IR-EA.
- Vincula HE, substituição e rubricas manuais às competências de origem e ao mês de pagamento. Conta meses distintos dos créditos, permite NM documental e encaminha rendimentos do próprio ano ao IR mensal.
- Restaura o abatimento de GAE/GAS na substituição e remove a reutilização implícita de resultados antigos como entradas manuais.
- Rateia o imposto conjunto em centavos por entrada, pelo método dos maiores restos; descontos dedutíveis reduzem a base sem diminuir o denominador dos créditos.
- Acrescenta memória única para cards, holerite e exportações. Holerites salvos preservam o snapshot; recálculo de EA sem competências exige conferência.
- Versiona a configuração global de IR de 2024/2025/2026, preservando o JSON anterior e as regras específicas dos órgãos. Deduções de dependentes e previdência complementar não são transportadas automaticamente para RRA.
- Aplica o redutor de 2026 ao RRA com NM=1; combinações sem validação normativa suficiente ficam pendentes. Fontes e alcance estão na migração administrativa versionada.
- Retifica o alcance da entrada anterior: a coincidência com o holerite de fevereiro/2025 depende de um ajuste documental explícito de base; não comprova dedução universal por dependentes. Os novos testes distinguem imposto observado de apuração normativa.
- Inclui verificação administrativa com TLS validado, ensaio transacional com rollback, preservação do histórico e teste de idempotência antes da aplicação.

## Apuração Progressiva Oficial do IR de Exercícios Anteriores (RRA) e Reconciliação dos Cards — 06/11/2026
- Adota a apuração estritamente progressiva de Imposto de Renda sobre Exercícios Anteriores (IR-EA / RRA - art. 12-A da Lei nº 7.713/1988) no motor de deduções (`deductionsCalculations.ts`), substituindo a aplicação simplificada da alíquota fixa máxima (27,5%) por `calculateIrrfProgressive` alimentada data-driven por `historico_ir_brackets`.
- Suporte a multiplicador de meses ($NM$) no cálculo do RRA em `taxUtils.ts`, escalonando faixas e deduções conforme o período acumulado.
- Reconciliação proporcional do `irEA` consolidado entre múltiplos cards ativos em EA (Horas Extras, Substituição e Rubricas Manuais), garantindo que a soma dos descontos exibidos nos cards (`PresetGrossSummary`) coincida exatamente ao centavo com a folha de pagamento.
- Suporte a `fallbackManual` nos módulos de Hora Extra e Substituição para preservar valores importados ou manuais em instâncias preexistentes e testes.
- Validação e reconciliação com 100% de precisão dos dois holerites reais da JMU:
  - Fev/2025: HE-EA de R$ 9.291,22 com 2 dependentes gerando IR-EA de R$ 1.554,81 exato.
  - Jan/2026: HE-EA de R$ 942,87 com 2 dependentes gerando IR-EA de R$ 0,00 (isenção na 1ª faixa).
  - Casos intermediários (faixas de 7,5% e 15%) e múltiplos cards em EA testados com suite de regressão dedicada (`tests/irEaProgressive.test.ts` e `scripts/test-ir-ea-progressive.mjs`).

## Restauração do card de diárias e verificação de exportações — 06/11/2026
- Corrige a detecção de viagens preenchidas por datas e de trechos de transporte ao restaurar o rascunho ou abrir um holerite salvo: o card volta a exibir os dados que compõem o resultado.
- Ao remover diárias, limpa também os trechos de transporte para impedir adicional residual no cálculo.
- Regressões de persistência/restauração/remoção e validação dos arquivos produzidos pelos geradores reais PDF e Excel, incluindo créditos, descontos e totais. Não altera tabelas ou percentuais oficiais.

## Regularização do cadastro do CJF — 06/11/2026
- Migração administrativa específica para criar `org_config.cjf` ausente, com overrides mínimos equivalentes ao fallback da versão publicada `5114567`.
- Preserva integralmente a configuração efetiva e os resultados atuais, incluindo divisor de HE 200, VR de 5% e regras específicas de diárias; não altera JMU, TRFs ou registros históricos globais/PJU.
- Verificador administrativo com TLS validado, backup local, guardas contra concorrência, ensaio com rollback e comparação integral de configuração e de 66 cenários do motor. Procedimento e evidências em `src/docs/CJF_CONFIG_REPAIR_2026-11-06.md`.

## Resumo Calculado em Rubricas Manuais e Remoção Definitiva de Resíduos de VPNI/ATS — 05/11/2026
- Feat & Fix (ManualRubricasSection e GaactaCard):
  - Integração do componente oficial `PresetGrossSummary` ("Resumo calculado") a cada card individual criado em "Rubricas Manuais", detalhando Bruto, descontos tributários (IRRF, PSS, Funpresp) com base nas incidências marcadas e Líquido individual da rubrica.
  - Implementação do cálculo de detalhamento tributário individual de rubricas (`rubricasTax`) diretamente no motor de agência (`deductionsCalculations.ts` e `AgencyCalculationEngine.ts`), alimentado de forma data-driven e reativa.
  - Remoção completa de checkboxes e referências legadas a VPNI e ATS do card `GaactaCard.tsx`, garantindo que a base da gratificação utilize exclusivamente as parcelas legais padronizadas e as rubricas manuais de crédito ativamente criadas e selecionadas.
  - Normalização e limpeza automática de valores legados residuais (`state.vpni_lei`, `state.vpni_decisao`, `state.ats`) em `usePayrollFormNormalization.ts`.

## Remoção do Card Vantagens Pessoais e Integração Dinâmica na GAACTA — 05/11/2026
- Feat & Architecture (Preset e Cálculo Dinâmico):
  - Remoção do card pré-definido estático "Vantagens Pessoais" (`PREDEFINED_OPTIONS`), migrando o lançamento de parcelas variáveis ou decorrentes de leis históricas (ex.: VPNI e ATS) para o módulo flexível de "Rubricas Manuais" (créditos dinâmicos).
  - Suporte completo no motor de cálculo (`calculateGaacta` e `AgencyCalculationEngine`) para identificar e somar na base de 15% da GAACTA as rubricas manuais dinâmicas de crédito (`rubricasExtras` com `tipo: 'C'`), ignorando rubricas de débito.
  - Implementação de seleção dinâmica granular por checkbox no card da GAACTA (`GaactaCard.tsx`), permitindo ao usuário marcar ou desmarcar individualmente cada crédito manual adicionado.
  - Adição da propriedade reativa `gaactaRubricasInclusas` em `CalculatorState`, `INITIAL_STATE`, `IAgencyCalculationParams` e no hook `useCalculatorResults.ts` para disparar recálculo instantâneo ao alternar checkboxes.
  - Preservação da retrocompatibilidade com holerites e snapshots antigos que contenham campos legados `state.ats`, `state.vpni_lei` e `state.vpni_decisao` com valores positivos.
  - Cobertura de testes unitários automatizados em `tests/gaacta.test.ts` validando adição dinâmica de créditos manuais, exclusão por desmarcação de checkbox e rejeição de débitos na base da gratificação.

## Correção da Exibição do Cargo em Comissão (CJ) na Base da GAACTA — 05/11/2026
- Fix & UI (GaactaCard e State Management):
  - Inclusão do campo `funcaoValor` no `CalculatorState`, `CalculatedPayrollState` e na lista `CALCULATED_STATE_KEYS`.
  - Mapeamento e propagação de `funcaoValor` a partir de `result.breakdown.funcaoValor` no hook `useCalculatorResults.ts`.
  - Atualização do componente `GaactaCard.tsx` para resolver `valorFuncao` priorizando o valor calculado pelo motor com fallback reativo imediato para as tabelas do período (`getTablesForPeriod(state.periodo, courtConfig)`), corrigindo a exibição de R$ 0,00 no checkbox de Cargo em Comissão (CJ).

## Harmonização Visual de Todas as Rubricas Pré-definidas com o Design System — 05/11/2026
- Style & UX (PresetInstanceCard e Cards de Rubricas Pré-definidas):
  - Extensão da arquitetura e harmonização visual para todos os cards de rubricas pré-definidas da calculadora (`PresetInstanceCard.tsx`, `LicenseCard.tsx`, `SubstitutionCard.tsx`, `VacationCard.tsx`, `ThirteenthCard.tsx`, `OvertimeCard.tsx`, `DailiesCard.tsx`):
    - Cabeçalho padronizado e unificado no container pai `PresetInstanceCard.tsx`: título em caixa alta tracking-widest, badge normativo regulamentar (quando aplicável: Diárias PJU, Horas Extras, Férias, 13º, GAACTA, Abono, Substituição), badge de múltiplas instâncias e botão de exclusão alinhados em uma única linha elegante.
    - Remoção definitiva de todos os wrappers redundantes `<div className={styles.card}>` e de todos os títulos duplicados internos nos cards filhos, eliminando o efeito de caixa dentro de caixa e espaçamentos duplos.
    - Padronização completa com a escala Slate oficial `neutral-*`, tokens semânticos (`warning`, `error`, `primary`) e controles do Design System (`styles.label`, `styles.checkboxLabel`, `styles.checkbox`, `styles.input`).
    - Auditoria de Design System aprovada: redução de violações para 69 e elevação do Health Score geral para 98.0/100.
    - Validação plena: 100% de aprovação em todos os testes unitários e de integração (`test:gaacta`, `test:payslip`, `test:pension`, `test:thirteenth`, `test:dailies`, `test:config`).

## Harmonização Visual do Card da GAACTA com o Design System — 05/11/2026
- Style & UX (GaactaCard e OvertimeCard):
  - Refatoração completa da estilização do `GaactaCard.tsx` para aderência estrita aos tokens oficiais do Design System do projeto:
    - Remoção do container duplicado `<div className={styles.card}>` interno, eliminando bordas duplas e espaçamento redundante dentro do `PresetInstanceCard`.
    - Substituição de cores fora do padrão (`gray-*`, `amber-*`, `rose-*`, `emerald-*`, `blue-*`) pela paleta canônica `neutral-*` e tokens semânticos (`warning`, `error`, `primary`).
    - Padronização de tipografia e controles com `styles.label`, `styles.checkboxLabel`, `styles.checkbox` e `styles.input`.
    - Alinhamento de valores monetários com a fonte monoespacial canônica (`font-mono`).
    - Integração do card ao collapsible oficial do sistema `PresetGrossSummary` através da adição do preset `case 'gaacta'` em `presetGrossLines.ts`.
    - Harmonização dos alertas de incompatibilidade legal cruzada entre GAACTA e Serviço Extraordinário (`OvertimeCard.tsx`).
    - Eliminação do badge verde duplicado (`presetLabel`) no topo do card da GAACTA, consolidando a identificação visual diretamente no cabeçalho unificado com o badge normativo `Res. STM Nº 397/2026 • 15%` e o botão de exclusão.
    - Auditoria de Design System aprovada: eliminação de 32 violações, elevando o Health Score geral para 97.8/100 (0 violações em `GaactaCard.tsx`).

## Módulo GAACTA e Deploy de Produção (Resolução STM nº 397/2026) — 04/11/2026
- Feat (GAACTA - Resolução STM nº 397, de 19 de junho de 2026):
  - Implementação do novo módulo de Gratificação por Atuação de Alta Complexidade, Técnica e Administrativa (GAACTA), que revogou a Resolução STM nº 376/2025 (licença compensatória na JMU), com vigência financeira desde 1º de junho de 2026.
  - Alíquota regulamentar de 15% (quinze por cento) incidente sobre a remuneração legal do servidor.
  - Elegibilidade exclusiva a servidores ocupantes de cargo em comissão (CJ-1 a CJ-4), com validação automática e alertas informativos nos dados funcionais.
  - Natureza estritamente indenizatória (art. 4º): 100% isenta de incidência de Previdência (PSS/RPPS) e Imposto de Renda (IRRF), sem compor base de outros adicionais.
  - Seleção flexível da base de cálculo via checkboxes dinâmicos (Vencimento Básico, GAJ, Parcela de Opção de CJ, Adicionais de Qualificação por Títulos e Treinamento, ATS, VPNI Lei 9.527/97 ou Judicial, e opcionalmente Abono de Permanência ou parcelas complementares ajustáveis), adaptando-se com precisão à realidade individual de cada servidor da JMU e da JF.
  - Fix (Isolamento estrito do Abono de Permanência na GAACTA): quando o módulo de Abono de Permanência é excluído ou desativado (`recebeAbono = false`), o valor é imediatamente zerado (R$ 0,00) no módulo de GAACTA e o checkbox é desmarcado/desabilitado com indicação explicativa, impedindo a injeção indevida da contribuição de PSS na base de cálculo para quem não recebe o abono.
  - Fix (Abono de Permanência na GAACTA): correção do fluxo de cálculo dinâmico da incidência do Abono de Permanência na GAACTA. A orquestração no `AgencyCalculationEngine` foi ajustada para que o valor da contribuição previdenciária calculada (`deductions.pss`) seja repassado ao módulo da GAACTA mesmo quando o servidor não tiver adicionado o card global de abono no simulador. A interface do `GaactaCard.tsx` agora exibe dinamicamente o valor real do abono/PSS ao lado do checkbox, recalculando instantaneamente a base (+ R$ 988,09) e a gratificação (+ 15%).
  - Incompatibilidade legal com horas extras (art. 6º): alertas cruzados informativos no card da GAACTA e no card de Serviço Extraordinário, com checkbox de "Período de recesso judiciário" para a exceção expressa.
  - Reprodução exata do contracheque de referência oficial do STM (Folha Out/2026 - Ana Cristina Pimentel Carneiro, CJ-03), gerando a base de R$ 43.516,33 e o valor de R$ 6.527,45 na rubrica `INDENIZAÇÃO- GRAT AT ALTA COMPLEX TEC ADM (GAACTA) - EC`.
- Architecture & Engine:
  - Novo módulo de cálculo `gaactaCalculations.ts` integrado ao `AgencyCalculationEngine` e tipado em `src/types.ts`.
  - Componente de interface interativo `GaactaCard.tsx` com estilo moderno, responsivo e suporte a temas claro/escuro.
  - Suíte de 5 testes unitários e de integração em `tests/gaacta.test.ts` e runner `scripts/test-gaacta.mjs` (`npm run test:gaacta`).
  - Atualização da governança e das [regras de GAACTA](src/docs/regras/GAACTA_E_LICENCA_COMPENSATORIA.md), antes na Seção 12.

## Regras de Equipe de Trabalho e Acompanhamento Integral de Diárias (JMU e JF) — 04/11/2026
- Feat (Equipe de Trabalho - Ato STM 799/2024 art. 8º / Res. CJF 340/2015 art. 10, § 1º / Res. CNJ 73/2009 art. 6º, § 2º):
  - Implementação da opção de deslocamento em equipe de trabalho para servidores (`!isMagistrate`).
  - Equiparação da diária do servidor ao maior valor atribuído entre os servidores membros da equipe (ex.: Técnico viajando com Analista recebe diária de Analista [R$ 806,82 no STM]; viajando com ocupante de CJ recebe diária de CJ [R$ 880,17 no STM]).
  - Garantia de que o servidor nunca receba valor inferior ao do seu próprio cargo (`Math.max(regularRate, teamRate)`).
  - Interface no `DailiesCard.tsx` com select dinâmico cujas opções e valores são calculados em tempo real a partir de `derivedFromMinister` no banco de dados, sem qualquer valor hardcoded.
- Feat (Acompanhamento em Tempo Integral - Ato STM 799/2024 art. 9º, § 1º / Res. CJF 340/2015 art. 10, § 3º / Res. CNJ 73/2009 art. 6º, § 5º):
  - Nova sub-opção em assessoramento direto a magistrado: "Exigido acompanhamento em tempo integral e hospedagem no mesmo local (diária a 90%)".
  - O percentual da autoridade assistida é elevado dinamicamente de 80% para 90% (Ministro do STM: de R$ 1.173,56 para R$ 1.320,26; Juiz Militar da JMU: de R$ 1.114,88 para R$ 1.254,24; na Justiça Federal: Desembargador de R$ 1.114,88 para R$ 1.254,24, Juiz Federal de R$ 1.059,14 para R$ 1.191,53, Ministro do CJF de R$ 1.173,56 para R$ 1.320,26).
  - Alerta informativo com cálculo discriminado (valor da autoridade e percentual aplicado ao servidor).
- Database & Data-Driven:
  - Criada a migração `migrations/018_add_dailies_team_and_fulltime_rules.sql` enriquecendo `power_config` (PJU) e `org_config` (`jmu`, `stm`, `cjf`, `trf1`) com `full_time_accompaniment_percentage: 0.90` e notas normativas.
  - Mapeamento em `mapEffectiveConfig.ts` e tipos em `src/services/config/types.ts` e `src/types.ts`.
- Rastreabilidade e Estado:
  - Campos tipados adicionados ao `CalculatorState` (`diariasEquipeTrabalho`, `diariasEquipeTrabalhoMaiorCargo`, `diariasAcompanhamentoIntegral`) com hidratação retrocompatível em `calculatorState.ts` e propagação nos adaptadores e no motor oficial de agência (`dailiesCalculations.ts`).
  - Presets de linhas (`presetGrossLines.ts`) e memo de recálculo (`useCalculatorResults.ts`) atualizados.
- Tests & Rules:
  - 15 testes automatizados aprovados em `tests/dailiesPju.test.ts` cobrindo todas as combinações de equipe de trabalho, acompanhamento a 90% e deduções de diárias.
  - [Regras de Diárias](src/docs/regras/DIARIAS.md), anteriormente na Seção 11 do `PROJECT_RULES.md`, atualizadas com as normas do Ato Normativo STM Nº 799/2024 e Resoluções CNJ 73/2009 e 564/2024.

## Seleção por trechos do Adicional de Transporte da Justiça Federal (Res. CJF 340/2015, Anexo) — 04/11/2026
- Feat (Checkboxes do Anexo do CJF): implementação da seleção de Adicional de Transporte por checkboxes correspondentes aos 4 trechos de deslocamento (afastamento e retorno) previstos no Anexo oficial e no art. 17, § 2º da Resolução CJF Nº 340/2015:
  - 1. Afastamento: residência/trabalho até embarque (25%);
  - 2. Afastamento: desembarque até trabalho/hospedagem (25%);
  - 3. Retorno: trabalho/hospedagem até embarque (25%);
  - 4. Retorno: desembarque até residência/trabalho (25%).
- Ações rápidas de seleção ("Todos - 100%", "Apenas Ida - 50%", "Apenas Volta - 50%", "Nenhum - 0%") no card de diárias (`DailiesCard.tsx`).
- Totalmente dinâmico (sem hardcoded): cálculo unitário e acumulado de cada trecho (25% cada) derivado em tempo real da diária de Ministro do STF (`fullValue / 4` e `count / 4`), adaptando-se instantaneamente a qualquer reajuste de diária.
- Manutenção da compatibilidade na JMU/STM (que permanece com o select padrão de ida e volta conf. Ato STM 799/2024) e retrocompatibilidade estrita em `CalculatorState`, `useCalculatorResults.ts`, `presetGrossLines.ts` e `dailiesCalculations.ts`.
- Testes automatizados expandidos em `tests/dailiesPju.test.ts` validando granularidade fracionada (0%, 25%, 50%, 75%, 100%) e reajuste dinâmico.

## Descrição legal e nomenclatura do Adicional de Transporte / Embarque — 03/11/2026
- Adicionada descrição explicativa detalhada sobre o percentual e a base de cálculo diretamente no card de diárias:
  - JMU (Ato Normativo STM nº 799/2024, art. 8º): 40% da diária de Ministro do STM para o percurso de ida e volta e 20% para ida ou volta.
  - Justiça Federal (Resolução CJF nº 340/2015, art. 17): 80% sobre o valor básico da diária de Analista Judiciário (equivalente a 44% da diária de Ministro do STF) para percurso completo e metade (22%) para apenas ida ou volta.
- Exibição dinâmica dos valores calculados em reais diretamente nas opções do select (Nenhum, Metade e Completo), garantindo que atualizações futuras na diária de ministro reflitam imediatamente em todos os cálculos e na interface sem dependência de valores fixados em texto.
- Ajustada a nomenclatura oficial na Justiça Federal para "Adicional de transporte", em estrita conformidade com o Capítulo V e art. 17 da Resolução CJF nº 340/2015.
- Criada a migration 017 e atualizado o fallback em ConfigService.ts e nas suítes de teste (test:dailies e test:config).

## Não publicado - 30/10/2026
- Fix (Serviço Extraordinário da Justiça Federal): adequação do cálculo de horas extras à Resolução CJF Nº 4/2008 (redação da Res. CJF Nº 186/2012). O divisor mensal foi corrigido de 175 para 200 (jornada de 40h semanais / 6 * 30 = 200, art. 46, § 1º) nos fallbacks de cálculo (`useCalculatorResults.ts` e `presetGrossLines.ts`) e no `ConfigService` para o CJF e TRF1 a TRF6, eliminando distorção de +14,28% no valor da hora extra.
- Feat (Serviço Extraordinário da JMU): parametrização normativa do cálculo de horas extras na Justiça Militar da União com base na Resolução STM Nº 374/2025 (consolidada com a Resolução STM Nº 399/2026). Rótulo dinâmico "Res. STM Nº 374/2025 • Divisor 175" e monitoramento informativo do teto mensal de 30 horas (art. 6º, caput; 50h no recesso forense) no `OvertimeCard.tsx`.
- Feat (Alerta Regulamentar de Teto): adicionado aviso visual/informativo contextual no card de horas extras quando o quantitativo lançado exceder o limite regulamentar mensal de cada ramo (44h na Justiça Federal conf. Res. CJF 4/2008 art. 45, § 3º com redação da Res. 973/2025, e 30h na JMU conf. Res. STM 374/2025 art. 6º, caput), sem bloquear a digitação para acomodar acertos retroativos e passivos.
- Database: criada a migração `migrations/016_set_pju_and_cjf_payroll_rules.sql` para registro canônico de `payroll_rules` em `power_config` (PJU / Justiça Federal com divisor 200) e em `org_config` (JMU e STM com divisor 175).
- Style (Design System): unificada a identidade visual dos badges normativos dos cards de Diárias (`DailiesCard.tsx`) e Serviço Extraordinário (`OvertimeCard.tsx`), substituindo o fundo amarelado de diárias pelo padrão neutro em tons de cinza (`bg-gray-100 dark:bg-gray-800`), harmonizando a interface entre os módulos da JMU e da Justiça Federal.
- Tests: adicionada nova suíte de testes automatizados em `tests/overtimeFederal.test.ts` e runner `scripts/test-overtime-federal.mjs`, cobrindo divisor 200, divisor 175, base remuneratória com FC/CJ e herança via ConfigService.

## Não publicado - 29/10/2026
- Fix (Achado 8 da Auditoria): campo de quantidade de dias de licença compensatória passa a validar limite mínimo não negativo no card (`min="0"` e `Math.max(0, ...)`), no adaptador de parâmetros, na hidratação de estado e no módulo do motor (`leaveCalculations.ts`), impedindo resultados negativos de indenização.
- Fix (Achado 7 da Auditoria): páginas de administração (`AdminGlobal` e `AdminPower`) passam a acionar versionamento transacional (`versionGlobalConfig` e `versionPowerConfig`) com validação de vigência em vez de sobrescrever registros ativos em `upsert`, preservando o histórico integral de regras conforme Regra 2.3.3.
- Fix (Achado 6 da Auditoria): resumo financeiro de diárias (`presetGrossLines.ts`) sincronizado com feriados manuais informados pelo usuário (`state.diariasFeriados`), evitando desconto indevido de benefício de meia diária em retornos ocorridos em feriados ou pontos facultativos.
- Fix (Achado 5 da Auditoria): discriminação de substituições de função por incidência (IR Mensal, IR EA e Excluído de IR) em `useCalculatorResults.ts` passa a calcular cada instância isoladamente pelo valor de sua respectiva função destino e dias, eliminando distorção visual decorrente de rateio por valor médio diário global.
- Fix (Achado 4 da Auditoria): detalhamento do desconto de PSS do 13º salário (`buildThirteenthPssDetails` em `payslipRows.ts`) passa a concentrar 100% da dedução na 2ª parcela sobre o vencimento/cargo efetivo, eliminando qualquer rateio indevido com FC/CJ ou com a 1ª parcela de adiantamento, conforme as [regras do 13º salário](src/docs/regras/DECIMO_TERCEIRO.md).
- Fix (Achado 3 da Auditoria): ConfigService passa a distinguir ausência de cadastro de erro operacional de consulta (usando maybeSingle e classes de erro estruturadas ConfigLoadError e ConfigNotFoundError). Falhas operacionais de banco ou rede não são mais mascaradas como órgãos inexistentes. Para órgãos federais (cjf e trf1..trf6) pendentes de execução de migration no banco remoto, mantém-se fallback transitório com aviso explícito no console, priorizando imediatamente dados reais do banco quando cadastrados. useCalculatorConfig atualizado para propagar a mensagem de erro operacional em vez de falha genérica.
- Fix (Achado 2 da Auditoria): resolução de assessoramento a magistrado na JMU/STM corrigida para usar identificação estrutural de ramo (branchId e orgSlug) e suporte a localRuleLabel e chaves de percentuais reais ('juiz'), garantindo diária de R$ 1.393,60 da autoridade e R$ 1.114,88 do servidor (80%) conforme as [regras de Diárias](src/docs/regras/DIARIAS.md), anteriormente na Seção 11.4 do `PROJECT_RULES.md`.
- Fix (Achado 1 da Auditoria): isolamento estrito dos componentes de 13º salário (vencimento e FC/CJ). O abatimento da 1ª parcela e a recomposição da base tributável passam a ser vinculados exclusivamente à existência da 2ª parcela do respectivo componente, impedindo abatimento indevido de FC quando apenas o vencimento for selecionado e tributação indevida de PSS de vencimento quando apenas FC for selecionada.
- Fix: card de diarias passa a exibir a norma local quando configurada; migration 015 completa a referencia normativa da JMU/STM, preservando a norma setorial consumida pelo calculo e os demais valores e configuracoes.
- Docs: tornado obrigatorio o relatorio final de agente principal e subagentes por tarefa, com modelos e esforcos, distincao entre configuracao e execucao confirmada e registro explicito de ausencia de delegacao.
- Config: definidos modelos e esforcos por especialista no Codex do projeto, com politica de delegacao proporcional ao risco e revisao especializada de calculos preservada.
- Docs: atualizados o catalogo operacional e a governanca de modelos; configuracao pessoal permanece independente.

## Correção do Adicional de Deslocamento e nomenclatura na Justiça Federal (CJF e TRFs) — 28/10/2026
- Nomenclatura oficial dinâmica no Detalhamento, PDF e Excel: o termo "Adicional de Embarque" estava fixo em useCalculatorResults.ts e foi tornado 100% dinâmico conforme a configuração de cada órgão (courtConfig.dailies.embarkationLabel). Para a Justiça Federal (CJF e TRFs 1 a 6), passa a exibir corretamente **"ADICIONAL DE DESLOCAMENTO (DIÁRIAS)"** e **"DIÁRIAS (SEM ADICIONAL DE DESLOCAMENTO)"**, enquanto para a JMU/STM mantém "Adicional de embarque e desembarque".
- Sincronização nos cards (accordion de diárias): o preset de demonstrativo de proventos brutos (presetGrossLines.ts) também passa a utilizar o embarkationLabel dinâmico do órgão.
- Calibração legal dos valores do Adicional de Deslocamento (art. 17 da Resolução CJF Nº 340/2015):
  - A norma prevê acréscimo de 80% sobre o valor básico da diária de Analista Judiciário (55% de Ministro do STF).
  - Portanto, o Adicional de Deslocamento Completo (ida e volta) equivale a 44% da diária de Ministro do STF (80% * 55% = 44%), totalizando **R$ 645,46** (corrigindo o valor anterior de R$ 586,78, que correspondia aos 40% da JMU).
  - A forma Metade (ida ou volta) decorre expressamente do § 2º do art. 17 c/c o Anexo da Resolução CJF Nº 340/2015 (25% por trecho de uso de veículo oficial ou não), correspondendo a 50% do adicional integral (22% de Ministro do STF), totalizando **R$ 322,73** (corrigindo o valor anterior de R$ 293,39).
- Nova migration 014_fix_cjf_trf_dailies_rules.sql e atualização do fallback em ConfigService.ts para CJF e TRF1 a TRF6.
- Validação: 12 testes em test:dailies, 24 testes em test:pension, 21 testes em test:payslip, 4 testes em test:sorting e checagem de tipos TypeScript 100% aprovados.

## Reatividade do resumo calculado e detalhamento em diárias de assessoramento — 28/10/2026
- Reatividade imediata: corrigido o hook `useCalculatorResults` adicionando `state.diariasAssessoramentoMagistrado`, `state.diariasAutoridadeAssistida` e `state.diariasFeriados` ao array de dependências de cálculo (`inputToken`).
- Sincronização de interface: ao marcar ou desmarcar a opção "Viagem em assessoramento direto / segurança a magistrado" ou alterar a autoridade assistida, os valores de "RESUMO CALCULADO" e "DETALHAMENTO" são recalculados e atualizados instantaneamente em tela.
- Resolução segura de autoridade: alinhamento dos fallbacks de autoridade assistida em `presetGrossLines.ts` e `stateToParams.ts` para garantir consistência entre o card de diárias, o resumo e o motor de cálculo da agência.
- Validação: 11 testes em `test:dailies`, 21 testes em `test:payslip` e checagem de tipos TypeScript 100% aprovados.

## Segregação de autoridades assistidas por ramo judiciário (JMU vs CJF) — 28/10/2026
- Segregação de catálogo: eliminada a sobreposição de autoridades no seletor de assessoramento direto de diárias.
- Justiça Militar da União (JMU / STM): o seletor exibe estritamente as autoridades da carreira militar federal (Ministro do STM e Juiz Federal da JMU / Substituto), com fundamentação no Ato Normativo STM Nº 799/2024 art. 9º c/c Res. CNJ 73/2009. Desembargador de TRF e referências ao CJF foram removidos desse simulador.
- Justiça Federal (CJF e TRFs): o seletor exibe estritamente as autoridades da Justiça Federal (Desembargador Federal / Membro do TRF, Juiz Federal / Juiz Federal Substituto e Membro do CJF), com fundamentação na Resolução CJF Nº 340/2015 art. 10, § 3º c/c Res. CNJ 73/2009. Menção a Ministro do STM foi removida desse simulador.
- Motor de cálculo e tipos: atualização de `CourtConfig`, `mapEffectiveConfig`, tipos do motor e resolução de diárias com fallback seguro dependendo do órgão ativo.
- Validação: 11 testes em `test:dailies`, 21 testes em `test:payslip` e checagem de tipos TypeScript 100% aprovados.

## Escalonamento de diárias em assessoramento direto (80% da autoridade assistida) — 27/10/2026
- Adequação legal ao art. 6º, § 4º da Resolução CNJ Nº 73/2009 (incluído pela Res. CNJ 564/2024), art. 10 da Resolução CJF Nº 340/2015 e art. 9º do Ato Normativo STM Nº 799/2024.
- Escalonamento da base de cálculo: o servidor recebe até 80% do valor da autoridade para a qual presta assistência direta ou segurança pessoal:
  - Ministro / Membro do CJF (100% STF = R$ 1.466,95) → diária do servidor a 80%: R$ 1.173,56.
  - Desembargador Federal / Membro de TRF (95% STF = R$ 1.393,60) → diária do servidor a 80%: R$ 1.114,88.
  - Juiz Federal ou Substituto no CJF (95% do TRF = 90,25% STF = R$ 1.323,92) → diária do servidor a 80%: R$ 1.059,14 (na JMU: 80% de 95% = R$ 1.114,88).
- Calibração das diárias ordinárias do CJF (art. 10 da Res. CJF 340/2015): Cargos em Comissão (CJ-1 a CJ-4) e Analistas fixados em 55% da diária do Ministro do STF (R$ 806,82); Técnicos, FCs e Auxiliares em 45% (R$ 660,13).
- Interface contextual: ao selecionar "Viagem em assessoramento direto / segurança a magistrado", dropdown exibe a escolha da autoridade assistida com valores e bases explicitados em tempo real no card de diárias.
- Persistência e motor: campo `diariasAutoridadeAssistida` integrado ao `CalculatorState`, adaptador `stateToParams`, motor de cálculo e rotinas de salvamento/carregamento.
- Validação: 11 testes automatizados em `test:dailies`, 21 testes de estado/holerite em `test:payslip` e checagem de tipos TypeScript 100% aprovados.

## Opção de assessoramento direto a magistrado (diárias a 80%) no PJU — 27/10/2026
- Adequação legal ao art. 6º, § 1º, da Resolução CNJ Nº 73/2009 (c/c Resolução CNJ Nº 564/2024): implementada a opção explícita "Viagem em assessoramento direto a magistrado" para servidores do Poder Judiciário da União.
- Calibração de percentuais: servidores em viagem regular com CJ-4 passam a ter o teto geral do CNJ de 60% da diária de Ministro do STF (R$ 880,17). Ao marcar a opção de assessoramento direto, a diária sobe automaticamente para 80% (R$ 1.173,56).
- Não-aplicabilidade a magistrados: juízes e desembargadores mantêm seus percentuais normativos de autoridade (95% e 90%), ocultando a opção irrelevante para a magistratura.
- Transparência no card: exibição de aviso informativo contextual destacando a majoração legal a 80% por assessoramento direto.
- Validação: suíte de testes de diárias expandida para 10 testes automatizados com 100% de aprovação, typecheck e testes de holerite mantidos.

## Feriados manuais e interativos no lançamento por datas de diárias — 27/10/2026
- Desacoplamento de calendários fixos: eliminada a dependência de tabelas estáticas de feriados no banco de dados e removida a mensagem fixa do STM da interface de outros órgãos (como a Justiça Federal - CJF e TRFs).
- Seleção interativa por chips: ao informar as datas de início e término no modo "Lançar por datas", o sistema enumera os dias úteis da viagem e permite marcar/desmarcar feriados e pontos facultativos com 1 clique.
- Exclusão automática de fins de semana: sábados e domingos continuam sendo deduzidos automaticamente por calendário universal.
- Regra de retorno inteligente: o dia de retorno da viagem, se marcado como feriado, isenta automaticamente o desconto proporcional de auxílios (alimentação/transporte) no retorno.
- Persistência e hidratação: adicionado campo `diariasFeriados` ao `CalculatorState`, com suporte a snapshots e parâmetros do motor de cálculo.
- Validação: suíte de testes de diárias expandida para 9 testes automatizados com 100% de aprovação, juntamente com typecheck e testes de holerite.

## Ativação da Justiça Federal (CJF e TRFs 1 a 6) e Módulo de Diárias PJU — 27/10/2026
- Estruturação direta na página inicial (`Home.tsx`): o grupo "Justiça da União" agora abre diretamente os simuladores de primeiro nível sem subdivisões redundantes: "Justiça Militar da União (STM e Auditorias)" (`/simulador/jmu`) e "Justiça Federal (CJF e TRFs)" (`/simulador/cjf`).
- Liberação das rotas `/simulador/cjf` e `/simulador/jmu` com identificação e nomes oficiais completos no hook `useCalculatorConfig`.
- Arquitetura data-driven e hierárquica aprimorada: diária de referência máxima do Ministro do STF vinculada no modelo PJU, com herança nos ramos do Judiciário e overrides locais de tribunais.
- CJF (Resolução CJF Nº 340/2015) integrado: suporte a percentuais específicos para Cargos em Comissão (CJ-4 a CJ-1), Magistratura Federal (Desembargador, Juiz Titular e Juiz Substituto) e Cargos Efetivos (Analista, Técnico e Auxiliar).
- Suporte a múltiplos conselhos e órgãos: padronização sem valores hardcoded, mantendo 100% das regras da JMU (Ato Normativo STM Nº 799/2024).
- Interface transparente: adição de badge normativo automático exibindo a regulamentação setorial em vigor (ex.: CJF c/c CNJ ou STM c/c CNJ), rótulo contextualizado para Adicional de Deslocamento / Embarque e valor unitário da diária resolvido.
- Normalização de chaves de cargos e funções com remoção de acentos/diacríticos e fallback em cascata.
- Nova migration: `013_cjf_dailies_rules_and_pju_unification.sql` (inclui cadastro de agencies e org_config para CJF e TRFs 1 a 6).
- Validação: nova suíte de testes unitários `test:dailies` (7 testes), 21 testes de estado/holerite, 4 de ordenação e TypeScript aprovados sem regressões.

## Inclusão do TRT-2 (SP) — 20/10/2026
- Cadastro e ativação do TRT da 2ª Região (`trt2`) no banco Supabase (tabelas `agencies` e `org_config`), herdando 100% das regras e tabelas do Poder Judiciário da União (`PJU`).
- Liberação da rota `/simulador/trt2` no hook `useCalculatorConfig`.
- Ativação do card do TRT-2 na página inicial (`Home.tsx`) sob a categoria Justiça do Trabalho.
- Validação: 21 testes de estado/holerite e typecheck aprovados.

## Competência única ("Mês e ano da folha") e tratamento do Veto nº 45/2025 — 20/10/2026
- Interface unificada: "Mês e ano da folha" passa a ser o seletor mestre único de competência, eliminando a seleção manual de "Ref. Salarial" e garantindo sincronização automática de tabelas salariais, PSS, IR e benefícios da época.
- Vigência legal: incorporado o status da Lei nº 15.293/2025 sancionada (parcela de julho/2026, +8%). Competências para 2027 em diante mantêm oficialmente o teto legal sancionado, refletindo com rigor o Veto Presidencial nº 45/2025.
- Modo de projeção: para competências a partir de 2027, adicionado toggle explícito e aviso informativo sobre o Veto 45/2025 para permitir simular o cenário de eventual derrubada do veto sem comprometer a exatidão do cálculo oficial.
- Badge informativo: exibição contextual da norma legal aplicável (Lei nº 15.293/2025, Lei nº 11.416/2006 ou Cenário Projetado).
- Validação: 21 testes de estado/holerite, 28 previdenciários, 4 de ordenação, typecheck e build aprovados.

## Simplificação dos retroativos — 20/10/2026
- Retirada a ferramenta de previdência de retroativos do fluxo de novas simulações; lançamentos com valor conhecido continuam nas rubricas manuais.
- Removida a inclusão de novas competências. Apenas simulações que já possuem ajustes exibem um editor de compatibilidade recolhido, chamado “Ajustes previdenciários salvos”, evitando descontos ocultos e permitindo sua revisão ou remoção.
- Dados, resultados históricos, memória e motor de cálculo preservados; sem migração ou conversão automática em rubricas.
- Validação: 35 testes de formulário, 19 de snapshots e TypeScript aprovados.

## Previdência sem diálogos — 20/10/2026
- Removidos o diálogo de escolha guiada, sua abertura no carregamento e os botões de resolução. Modalidades incompatíveis continuam desabilitadas e rejeitadas pelos eventos.
- Trocas de regime mantêm participação compatível; caso contrário, aplicam o regime e “Não participa” juntos. Mudanças salariais e rascunhos incompatíveis também limpam somente a participação da simulação, sem inscrição automática em outra modalidade.
- Dados obrigatórios da vinculada são preenchidos diretamente no formulário. Retroativos são normalizados em lote, por sua própria competência, sem modificar resultados históricos salvos ou opções adicionais.
- Contexto e validações defensivas do motor preservados; nenhuma alteração de fórmulas, tabelas ou banco.
- Validação: 86 testes (28 previdenciários, 35 de formulário, 19 de snapshots e 4 de carregamento), TypeScript e build aprovados. Revisão do especialista de cálculo sem bloqueadores.

## Escolha previdenciária guiada — 20/10/2026
- Modalidades incompatíveis ficam indisponíveis no seletor mensal e nos retroativos completos, com motivos fornecidos pelo mesmo contexto do motor.
- Troca de RPPS incompatível aguarda escolha explícita antes de aplicar regime e participação juntos; vinculada exige dados válidos e alíquota da grade, sem adesão ou cancelamento automático.
- Mudanças de base e restaurações incompatíveis pausam cálculo, salvamento e exportação até resolução. Contextos assíncronos antigos são descartados; dados históricos salvos permanecem preservados.
- Atualização mensal materializa enquadramento/participação herdados dos retroativos legados antes da troca. Configurações de incidência salvas não autorizadas podem ser revisadas explicitamente.
- Base mensal extraída para serviço compartilhado, sem alteração dos resultados dos cenários válidos; revisão do especialista de cálculo sem bloqueadores. Sem migração de banco.
- Validação: 83 testes aprovados (28 previdenciários, 32 de formulário/escolha guiada, 19 de snapshots e 4 de carregamento), TypeScript e build Vite. Conferência desktop/mobile com dados sintéticos, Escape/cancelamento, foco e confirmação conjunta; configuração integrada do órgão não alterada.


## Legendas de previdência — 20/10/2026
- Regime RPPS e participação na Funpresp exibem explicação breve da opção selecionada, compartilhada entre folha mensal e cada competência retroativa.
- Legendas com associação acessível por identificadores únicos, texto normal e substituição de orientações repetidas; alertas e cálculos preservados.
- Validação: 19 testes de formulário, TypeScript e build aprovados; conferência visual desktop/mobile dos cinco textos no componente isolado com dados sintéticos.

## Não publicado — 20/10/2026
- Previdência: seletor mensal e por competência reduzido a RPPS sem teto do RGPS e RPPS limitado ao teto do RGPS; os quatro códigos salvos continuam compatíveis, sem alteração de fórmulas ou tabelas.
- Interface: Funpresp-Jud independente, alíquota apenas para participantes e dados obrigatórios da vinculada visíveis; incidências, facultativas e aportes reunidos em opções adicionais com contador e abertura em pendências locais ou do motor.
- Histórico: preservar alias ao reabrir/salvar sem mudança de grupo e manter enquadramento próprio dos retroativos. Sem migração de banco.
- Validação: 60 testes aprovados, TypeScript e build Vite; equivalência dos aliases no motor, snapshots, seletor, retroativos e expansão. Revisão final de cálculo sem bloqueadores. QA desktop/mobile e teclado no componente isolado com estilos reais e dados sintéticos; conferência integrada pendente porque org_config/JMU não carregou no ambiente local.


## Visibilidade de falhas - 19/10/2026
- A causa retornada pelo cálculo passa a aparecer também no rodapé desktop e em um alerta antes do formulário, preservando as entradas e mantendo exportação/salvamento bloqueados até um cálculo válido.
- Domínio principal conferido com RPC + patrocinada em simulação nova; falha específica do estado informado ainda depende do diagnóstico completo.


## Correção de interface - 19/10/2026
- Funpresp: modalidade patrocinada indisponível no seletor enquanto RPPS sem teto; simulações incompatíveis restauradas oferecem ações explícitas para corrigir o enquadramento ou a participação.
- Interface: controles não herdam negrito, caixa alta e espaçamento dos rótulos; títulos previdenciários seguem o padrão da calculadora e mensagem de cálculo indisponível usa tamanho de texto normal.
- Orientação: aporte adicional distinguido do desconto normal calculado. Badge consulta versão sem cache antigo.

## Não publicado - 19/10/2026
- Previdência: enquadramento RPPS separado da adesão complementar; bases e opções de parcelas independentes, participação vinculada e facultativas com distinção entre folha e aporte externo.
- Cálculo: correção do desconto complementar do 13º no demonstrativo/líquido, validação de parâmetros e apuração identificada de retroativos, com memória previdenciária.
- Configuração: parâmetros de vinculada e URP com fonte por competência; migration candidata `20261019_pju_pension_config_v2.sql` preserva versões anteriores e retira teto/passo sem fundamento da facultativa. Banco de produção não alterado.
- Evidências: relatório `src/docs/PREVIDENCIA_PJU.md` registra fontes legais, distinção do mínimo anual vinculado e conciliação anonimizada de agosto/setembro (R$ 1.563,15 / R$ 1.557,88). Julho permanece parcialmente conciliado.
- Validação local: 55 testes aprovados, incluindo PDF/XLSX em memória, TypeScript e build Vite. Sem publicação ou homologação em produção. Retroativos legados sem teto preservados com aviso; opções de base de snapshots patrocinados antigos exigem revisão.

## 18/10/2026
- Feat: Meus Holerites permite ordenar por Título, Referência, Órgão e Líquido, com indicadores acessíveis e preservação dos filtros e da ordenação na paginação e nas recargas.
- Data: migration `20261018_user_payslips_reference_order.sql` adiciona mês numérico gerado para ordenação cronológica; aplicar antes de publicar o frontend.
- Validation: 27 testes, TypeScript, build e preflight aprovados; migration aplicada em produção com os 15 snapshots e políticas RLS preservados.

## Não publicado - 09/10/2026
- Fix: motor aguarda agência e configuração; respostas antigas de configuração/cálculo são descartadas, inclusive na troca de órgão.
- Fix: cálculo expõe estados de carregamento e erro; salvar/exportar ficam bloqueados até os resultados corresponderem às entradas atuais, preservando valores manuais e holerites históricos.
- Deploy: configuração pública Supabase validada no build e por leitura/cálculo antes da publicação; arquivo de ambiente deixa de ser versionado (cópia local preservada).
- Deploy: releases com fingerprint de código, candidato por túnel SSH, validação no navegador, backup e reversão automática se a validação final não for concluída.
- Test: regressões de carregamento, concorrência, erros/recuperação e fixture anonimizada de novembro; integração revisada pelo especialista de cálculo, sem alteração de fórmulas ou banco.
- Validation: 23 testes, TypeScript, build e preflight aprovados; reversão exercitada. Downloads conferidos pelo candidato; limitação de download pelo IP HTTP reproduzida também na versão anterior e documentada em `scripts/DEPLOY.md`.
- Fix: persistência de holerites e rascunhos preserva entradas de férias e parcelas do 13º, inclusive valores manuais e seleções automáticas.
- Fix: edição recupera campos ausentes em snapshots antigos a partir do detalhamento salvo, sem sobrescrever valores explícitos.
- Fix: cards restaurados usam as entradas originais antes do cálculo assíncrono; instâncias vazias de hora extra/substituição são preservadas.
- Fix: carregamento de edição suporta a repetição de efeitos no StrictMode e exibe erros sem abrir um formulário vazio para atualização.
- Fix: restauração preserva competência e tabelas PSS/IR válidas salvas até alteração da competência pelo usuário.

## Governanca de selecao de modelo — 10/11/2026
- Docs: o agente deve recomendar modelo e esforco antes da tarefa; quando houver diferenca ou o runtime nao expuser/permitir a troca, deve aguardar a escolha do usuario antes de executar.

## Rubricas pré-definidas — 10/11/2026
- UI: opções do seletor de rubricas pré-definidas organizadas alfabeticamente e incluído ícone informativo sobre sua finalidade.

## Funções escolhidas nas horas extras de substituição — 16/11/2026

- Substituída a tabela de todas as FCs/CJs por seletor e botão Adicionar função. Somente funções adicionadas exibem horas a 50%/100%, subtotal bruto e opção de remoção, com prevenção de duplicações e layout adaptado ao celular.
- Seleções e horas são preservadas ao alternar o modo e restaurar snapshots, inclusive funções zeradas, inelegíveis ou ausentes do catálogo. Elegibilidade continua devolvida pelo motor; entradas sem direito não geram valor e permanecem disponíveis para revisão/remoção.
- Motor passa a devolver detalhamento por função, conciliado por maiores restos em cada modalidade, sem alterar os totais agregados, incidências ou créditos do holerite. Subtotais anteriores ficam ocultos durante recálculo.
- Validação: 22 testes de HE/interface, 24 de estado/restauração e 5 de carregamento aprovados, além de typecheck e build. Revisão independente de regras/cálculo sem bloqueadores; corrigido retorno do foco após remoção. Conferência dos componentes reais com motor e dados fictícios em desktop e 360/390 px, temas claro/escuro, sem transbordamento horizontal; salvamento autenticado e configuração publicada não homologados nesta conferência.

## Seleção de funções e apresentação do card de Substituição — 16/11/2026

- Tabela completa de FCs/CJs substituída por seletor com Adicionar função, dias, subtotal bruto e Remover. Elegibilidade vem do motor; funções zeradas, inelegíveis e ausentes do catálogo são preservadas em snapshots e identificadas para revisão.
- Bloco Tributação com IR mensal, Exercícios anteriores (RRA) e Excluir do IR mutuamente exclusivos, preservando competências, valor documentado e seleção independente de PSS EA. Resumo recolhível em Ver detalhamento do cálculo e ajuda normativa no ícone ? junto ao título, seguindo os padrões de HE e 13º.
- Memória por função com destino, abatimento, diferença, divisor e subtotal conciliado por maiores restos, sem alterar fórmula, total, incidências ou créditos do holerite. Valor documentado, inclusive zero, mantém precedência; cálculo por dias fica apenas como referência, sem rateio fictício do valor manual.
- Validação: 13 testes de substituição, 22 de HE, 16 de IR-EA/configuração, 24 de estado/restauração, 5 de carregamento e 43 de 13º aprovados; script de interface IR-EA, typecheck e build aprovados. Revisão independente de cálculo/regras sem bloqueadores.
- Conferência do card completo com hook e motor reais e dados fictícios em desktop e 360/390 px, temas claro/escuro: inclusão, subtotal, valor documentado zero, retorno ao cálculo por dias, tributação, detalhamento, ajuda normativa, foco e ausência de transbordamento. Configuração publicada e salvamento autenticado não homologados nesta conferência.

## Subtotal bruto visível no card de Horas Extras — 16/11/2026

- Exibido o subtotal bruto do motor na visão principal de HE por horas globais; no modo de substituição, cada função selecionada já apresenta seu subtotal bruto. Valores antigos ficam ocultos durante recálculo.
- Sem alteração de fórmula, incidência ou apresentação de líquido nesta mudança.

## Personalização da licença de Bagé — 01/12/2026

- Alinhada a personalização da base ao padrão da GAACTA, incluindo base fixa e outras parcelas. Removidos o campo de complemento documentado e o seletor de função para Bagé; a função é resolvida pelos dados principais e snapshots antigos não acrescentam complemento ao cálculo.

## Campos da licença compensatória de Bagé — 01/12/2026

- O cartão recebe somente os dias a indenizar; removidos os campos de dias elegíveis e confirmação de lotação/residência. A simulação não valida elegibilidade administrativa nem bloqueia o cálculo por falta dessas confirmações.

---

Para entradas anteriores a outubro de 2026, consulte o [Histórico anterior (2026)](src/docs/changelog/2026-historico.md).
