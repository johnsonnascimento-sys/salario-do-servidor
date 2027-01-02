# PROJECT_RULES

Atualizado em: 01/01/2027 21:31

Este documento é o ponto de entrada para as regras do projeto. As páginas do índice são a fonte canônica das regras detalhadas de cada módulo.

## 1. Fonte de verdade e escopo

1. Nenhuma aliquota legal, faixa, deducao, teto ou percentual oficial pode ficar hardcoded na UI.
2. Regras de negocio devem vir de configuracao data-driven no banco.
3. O motor oficial de calculo e o **Motor de Calculo por Agencia** (`src/services/agency`).
4. A implementacao de referencia atual em producao e a JMU (`AgencyCalculationEngine` + modulos em `src/services/agency/engine/modules`), sem limitar a arquitetura a esse orgao.
5. A UI apenas coleta entradas, dispara calculo e exibe resultado.
6. Mudancas com impacto em calculo oficial exigem rastreabilidade (`CHANGELOG.md` + commit claro).

## 2. Arquitetura data-driven obrigatoria

### 2.0 Catalogo publico leve e capacidades declarativas (`public_org_catalog` e `org_capabilities`)

1. A descoberta de orgaos na Home e no roteamento consome a view leve `public_org_catalog` (colunas `org_slug`, `org_name`, `short_name`, `power_name`, `sphere`, `branch`, `status`, `description`, `display_order`), sem trafegar o JSONB `configuration`.
2. O campo `status` em `org_config` aceita `'active' | 'beta' | 'coming_soon' | 'archived'`; orgaos `'coming_soon'` exibem selo discreto "Em breve" no catalogo e bloqueiam o carregamento do simulador com `OrgComingSoonError`. Orgao `'archived'` nao aparece no catalogo publico nem no comparador, e o calculo e recusado com `OrgArchivedError`; `/simulador/<slug>` mostra o aviso de encerramento, e o painel continua listando o orgao com o rotulo. Guias e tabelas de orgao arquivado ficam em `src/content/arquivo`, fora do site e do sitemap, com redirecionamento temporario em `vercel.json` e `src/App.tsx`.
3. Nenhuma trava hardcoded de slugs (`ALLOWED_ORGS`, `isJmu`, `isCjf`, `['jmu', 'stm']`, etc.) pode ser adicionada em rotas, UI, adaptadores ou modulos do motor: variacoes normativas ou de interface devem ser resolvidas exclusivamente via `org_capabilities` e `resolveOrgCapabilities()` em `src/services/config/orgCapabilities.ts`.
4. O cadastro versionado em Git segue o modelo híbrido `supabase/catalogs/<branch>/<org_slug>.json` (documentado em `supabase/catalogs/README.md`), com validacao via `npm run catalog:validate`, envio protegido e idempotente via `npm run catalog:push` (sem sobrescrever `configuration`/`status` de órgãos `active` sem `--force-active`) e exportacao bidirecional a partir do Painel Admin via `npm run catalog:pull`.
5. Perfis de composicao remuneratória da carreira devem ser declarados via `power_config.remuneration_model` (ou override em `org_config.configuration.remuneration_model`) com um dos 3 perfis suportados (`activity_gratification` padrão retrocompatível, `subsidy` em parcela única e `performance_points` por pontos configuráveis), resolvidos uniformemente por `src/services/agency/engine/remunerationModel.ts`.
6. Orgaos da esfera estadual (`sphere: 'estadual'`, `branch: 'estadual'`) utilizam o mesmo catálogo público (aba `Estadual`), o validador `catalog:validate` e o gancho declarativo `constitutional_ceiling_subcap` (resolvido via `resolveEffectiveConstitutionalCeiling` sem exceder o teto federal constitucional e sem alterar o teto federal de JMU/CJF/PJU).

7. O site atende servidores do Poder Judiciario da Uniao e do Ministerio Publico da Uniao (decisao de 28/12/2026, em [PLANO_FOCO_PJU_MPU_2026-12-28.md](./src/docs/PLANO_FOCO_PJU_MPU_2026-12-28.md)). A Home lista so os ramos do PJU e do MPU, montados por `src/services/config/workplaceDirectory.ts` com a situacao vinda do catalogo. O codigo e os cadastros dos demais orgaos ficam guardados ate a fase 4 do plano; nao incluir orgao novo fora do PJU e do MPU.

### 2.1 Hierarquia de configuracao

Prioridade de merge (menor para maior):

1. `global_config` (regras universais)
2. `power_config` (regras por poder/carreira)
3. `org_config.configuration` (overrides do orgao)

Regra de precedencia: `org > power > global`.

### 2.2 Fluxo oficial em runtime

1. `ConfigService.getEffectiveConfig(orgSlug)` busca:
   - `org_config` (inclui `power_name`)
   - `global_config` ativo (`valid_to IS NULL`)
   - `power_config` ativo por `power_name`
2. O merge e feito por `deepMergeMultiple(global, power, org.configuration)`.
3. O resultado vira `EffectiveConfig` com metadados (`org_slug`, `org_name`, `power_name`).
4. A UI consome o formato adaptado por `mapEffectiveConfigToCourtConfig`.

### 2.3 Vigencia temporal

1. Regras com historico devem usar `valid_from` e `valid_to`.
2. Regra ativa e aquela com `valid_to = NULL`.
3. Mudanca historica deve entrar como novo registro/versionamento, sem destruir historico.

### 2.4 Fallback legado

1. O antigo serviço legado `courtService.ts` e a leitura de `courts.config` em runtime foram removidos.
2. A configuração em runtime utiliza exclusivamente as tabelas hierárquicas (`*_config`).

## 3. Governanca por camada de configuracao

1. `global_config`: impostos e deducoes universais (IR, PSS, deducao por dependente, teto RGPS).
2. `power_config`: bases salariais, beneficios, regras de diaria, regras de folha e catalogos por poder.
3. `org_config`: somente excecoes e overrides locais do orgao.
4. Nao duplicar em `org_config` o que ja e comum ao poder, exceto quando houver diferenca real.

## 4. Regras funcionais da calculadora

### Índice de regras por módulo

Novos módulos e novas peças estruturais de módulos existentes devem seguir o [padrão para módulos da calculadora](src/docs/modulos/README.md), com registro em `src/docs/modulos` e validação pelo comando `npm run validate:calculator-modules`.

O documento principal é obrigatório em toda tarefa. Para alterações de cálculo, configuração, comportamento funcional ou documentação de regra, leia cada página dos módulos afetados. Ajustes de layout ou de texto da interface sem efeito funcional exigem apenas este documento entre os documentos de regras. Se o escopo mudar, leia as páginas adicionais antes de editar. Páginas de módulo têm força normativa para seu escopo e cada regra detalhada possui um único local canônico.

| Módulo | Leitura obrigatória quando a tarefa afetar |
| --- | --- |
| [Remuneração de militar estadual](src/docs/regras/REMUNERACAO_MILITAR.md) | Folha militar estadual: padrão, RETP, insalubridade, previdência, CBPM e IRRF. |
| [Remuneração de servidor civil estadual](src/docs/regras/REMUNERACAO_CIVIL_ESTADUAL.md) | Folha civil estadual: padrão, Gratificação Judiciária, parcelas da tabela, RETEJ, gabinete, efetivo em cargo em comissão, substituição, 13º, terço de férias, licença-prêmio e férias em dinheiro, abono de permanência, pensão alimentícia, AQ, quinquênios, sexta-parte, gratificações, insalubridade, SPPREV, INSS, SP-PREVCOM, IAMSPE, IRRF, estimativa do abate-teto, incidências e pendências. |
| [Adicional de qualificação](src/docs/regras/ADICIONAL_QUALIFICACAO.md) | Cálculo do AQ de treinamento em percentual e seu arredondamento. |
| [Vantagens pessoais](src/docs/regras/VANTAGENS_PESSOAIS.md) | Cards VPNI/ATS e cálculo do ATS. |
| [Rubricas manuais](src/docs/regras/RUBRICAS_MANUAIS.md) | Campos, incidências, resumos e créditos/descontos manuais. |
| [Previdência](src/docs/regras/PREVIDENCIA.md) | PSS, Funpresp, catálogo previdenciário e competências originais. |
| [13º salário](src/docs/regras/DECIMO_TERCEIRO.md) | Parcelas, referência, adiantamentos e fechamento do 13º. |
| [Férias](src/docs/regras/FERIAS.md) | Terço constitucional e antecipações. |
| [GAE/GAS](src/docs/regras/GAE_GAS.md) | Gratificação específica e incidências. |
| [Diárias](src/docs/regras/DIARIAS.md) | Diárias, viagens, embarque e desconto de auxílio-transporte em viagem. |
| [Substituição de função](src/docs/regras/SUBSTITUICAO_DE_FUNCAO.md) | Lançamentos e cálculo de substituição. |
| [IR-EA/RRA](src/docs/regras/IR_RRA.md) | Imposto sobre rendimentos de exercícios anteriores. |
| [Horas extras](src/docs/regras/HORAS_EXTRAS.md) | Serviço extraordinário e sua base remuneratória. |
| [Adicional noturno](src/docs/regras/ADICIONAL_NOTURNO.md) | Adicional noturno ordinário, hora reduzida (52m30s), HE noturna e vedação a FC/CJ. |
| [GAACTA e licença compensatória](src/docs/regras/GAACTA_E_LICENCA_COMPENSATORIA.md) | Elegibilidade, cálculo e seleção dessas verbas. |
| [Indenização de transporte](src/docs/regras/INDENIZACAO_DE_TRANSPORTE.md) | Indenização por diligência externa. |
| [Perfis remuneratórios](src/docs/regras/PERFIS_REMUNERATORIOS.md) | Rótulos de vencimento e gratificação, pontuação, snapshots, holerite e cadastro administrativo. |
| [Teto remuneratório](src/docs/regras/TETO_REMUNERATORIO.md) | Referência federal, vigências, subtetos e apuração de abate-teto. |
| [Insalubridade](src/docs/regras/INSALUBRIDADE.md) | Adicional e gratificação, bases por vínculo e incidências. |
| [Periculosidade](src/docs/regras/PERICULOSIDADE.md) | Adicional na folha mensal, base, incompatibilidades e incidências. |
| [Penosidade](src/docs/regras/PENOSIDADE.md) | Adicional de atividade penosa no CJF, base por vínculo e não incidência de PSS. |
| [Gratificação por encargo de curso ou concurso](src/docs/regras/GECC.md) | Cálculo, configuração e incidências da GECC. |
| [Auxílio-Natalidade](src/docs/regras/AUXILIO_NATALIDADE.md) | Cálculo, menor vencimento básico federal, nascituros múltiplos e incidências do auxílio-natalidade. |
| [Auxílio-transporte](src/docs/regras/AUXILIO_TRANSPORTE.md) | Gasto mensal, cota-parte e apuração por dias presenciais no MPU. |
| [Plano de Saúde (Plan-Assiste e PLAS/JMU)](src/docs/regras/PLANO_SAUDE.md) | Mensalidades por faixa etária, FGC / Reserva Financeira, coparticipação e teto mensal em folha. |
| [Auxílio-Moradia](src/docs/regras/AUXILIO_MORADIA.md) | Modalidades integral e híbrida (Anexo I), elegibilidade CC/CNE, comprovação e isenções. |
| [Empréstimos consignados](src/docs/regras/EMPRESTIMOS_CONSIGNADOS.md) | Margem consignável (45% editável, com reservas dos cartões, e 70% global — Lei nº 14.509/2022), personalização de créditos/descontos obrigatórios/facultativos e lista dinâmica de empréstimos. |

### 4.0 Navegação por páginas

1. A calculadora apresenta 12 etapas, nesta ordem: Competência (mês, ano e enquadramento normativo), Dados básicos, Adicional de Qualificação (AQ), Vantagens pessoais, Benefícios, Gratificações e licenças específicas, Previdência e abono, Imposto de Renda, Créditos Eventuais, Descontos, Observações/Notas e Resultado.
2. As páginas organizam a coleta dos dados; não duplicam nem alteram os valores e regras do motor oficial.
3. A folha militar estadual segue a mesma estrutura, com roteiro próprio descrito em [Remuneração de militar estadual](src/docs/regras/REMUNERACAO_MILITAR.md).
4. A folha civil estadual tem motor próprio, descrito em [Remuneração de servidor civil estadual](src/docs/regras/REMUNERACAO_CIVIL_ESTADUAL.md). A tela usa as mesmas 12 etapas, com casca comum à folha militar (`StatePayrollShell.tsx`).
5. Links diretos por `#` (`#horas-extras`, `#ferias`, `#decimo-terceiro`, `#funcao`, `#qualificacao`, `#substituicao`, `#diarias` e `#funpresp`) reutilizam `CALCULATOR_HASH_STEP_MAP`, `calculatorSearchIndex.ts` e `useCalculatorPageNavigation`: levam apenas o assunto (sem valores, cargo ou dados pessoais), não incluem verba nem alteram enquadramento, focam o campo ou botão correspondente, preservam e prevalecem sobre a etapa de rascunho existente (mantendo holerites salvos intactos), avisam quando o órgão não oferece o item e não repetem a ação ao recarregar ou voltar. Hashes `#` legados continuam funcionando.

### 4.1 Simulação rápida

1. `/simulacao-rapida` atende servidores efetivos de órgãos ativos ou em beta do PJU e do MPU, conforme o catálogo. As opções e o cálculo usam os serviços compartilhados com o comparador e a competência escolhida.
2. Sem tabela aplicável à competência ou com o cálculo pendente, a tela exibe um aviso e omite valores. A barra de líquido tem espaço próprio no celular, abaixo da área rolável.
3. O seletor de modo, o balão explicativo, “Ver demonstrativo completo” (etapa Resultado) e os atalhos “Abrir direto na avançada” transferem as entradas e a resposta sobre previdência para a calculadora por estado de navegação. A medição de acesso usa apenas o caminho da página.
4. GAE e GAS entram por escolha explícita, conforme as opções do órgão e os padrões previdenciários do simulador completo. A tela permite ajustar a contribuição sobre a gratificação e transfere essa escolha ao abrir a calculadora. [Regras de GAE/GAS](src/docs/regras/GAE_GAS.md).
5. A simulação rápida e a completa compartilham o cabeçalho azul, compacto e não fixo. O seletor “Rápida / Avançada” fica junto ao órgão. A busca por etapas pertence ao corpo da simulação avançada.
6. A troca entre os modos leva os campos em comum e reaproveita o rascunho da calculadora (`sds_calculator_tab_draft_v1`) para retomar lançamentos exclusivos do avançado mesmo após recarregar ou usar voltar/avançar no navegador; sem recarregar, a cópia em memória do `MainLayout` acompanha o último estado do avançado para preservar observações da sessão. A rápida guarda apenas seus próprios campos em `sessionStorage` (`sds_quick_simulation_tab_draft_v1`), com limpeza ao abrir por link fora da troca de modo. Trocar de órgão na rápida não leva lançamentos de outro órgão; voltar ao órgão original antes de abrir o avançado do outro órgão retoma o vínculo e o aviso de parcelas extras. Dados pessoais e lançamentos exclusivos ficam fora do endereço e do estado de navegação.
7. Ao vir de um vínculo não efetivo (`exclusive_cj` ou `external`, no PJU ou no MPU), a simulação rápida avisa em linguagem simples que calcula como servidor efetivo. Se a pessoa escolher um cargo na rápida, o avançado passa a vínculo efetivo com todos os campos representados pela rápida e preserva lançamentos exclusivos; se não escolher, o vínculo e os dados do avançado permanecem como estavam.
8. Ao chegar ao avançado pela rápida, o rascunho do avançado é gravado assim que a restauração termina e a configuração do órgão carrega, para que recarregar mantenha as verbas e a etapa. Abrir em branco, pelo comparador ou por exemplo de guia continua sem criar rascunho sozinho.
9. O menu tem um só link para os simuladores (“Simuladores”). “Simular” e “Escolher” na página inicial abrem `/simulacao-rapida?orgao=<slug>` (com `cargo` quando a busca reconhece o cargo). A página inicial e as duas formas da calculadora (rápida e avançada) explicam a diferença entre os dois modos com o mesmo texto (`simulationModesText.ts`).
10. O resultado da simulação rápida aparece uma vez só, sem quadro próprio: ela usa o mesmo quadro lateral, rodapé e barra do celular do simulador avançado (`LivePayslipSidebar`, `ActionFooter`, `MobileResultsBar`), com Salvar, PDF, Excel, Contracheques e Limpar. “Limpar” apaga os dois rascunhos. O visitante que entra para salvar volta no simulador avançado do órgão com o preenchimento.

### 4.2 Descontos e entradas

1. Descontos devem ter estilo visual proprio (sem prefixo textual `(-)`).
2. Campos numericos nao aceitam valor negativo.
3. Valor em reais usa `MoneyField`, quantidade de horas usa `HoursField` e percentual ou quantidade com casas decimais usa `DecimalField` (`src/components/Calculator/NumericTextField.tsx`). `type="number"` fica só para números inteiros, porque lê a vírgula e o ponto conforme o idioma do navegador.
4. Texto não reconhecido fica no campo, com mensagem, e fora do cálculo. Botão que fecha painel, troca de etapa, salva ou exporta passa por `focusInvalidEntry` ou `unlessInvalidEntry` (`invalidEntry.ts`).

### 4.3 Pensão alimentícia (servidores)

1. A pensão só reduz o IRRF quando a pessoa confirma haver decisão judicial, acordo homologado ou escritura pública (Lei nº 9.250/1995, art. 4º, II). Sem resposta, ou com “Não”, é só desconto. Holerites salvos sem a resposta mantêm o imposto gravado.
2. No percentual, a parcela calculada sobre o 13º e a das férias é deduzida no IRRF de cada um (percentual sobre o valor da parcela); o restante, na folha mensal. No valor fixo, tudo é da folha mensal.
3. A folha militar segue [Remuneração de militar estadual](src/docs/regras/REMUNERACAO_MILITAR.md), e a civil, [Remuneração de servidor civil estadual](src/docs/regras/REMUNERACAO_CIVIL_ESTADUAL.md#pensão-alimentícia).

### 4.5 Detalhamento final

1. Ordem de exibicao em cada bloco: creditos antes, debitos depois.
2. Totais de cada bloco devem refletir apenas o proprio bloco.
3. Toda calculadora informa no resultado, no PDF e no Excel a vigencia das tabelas de previdencia e de Imposto de Renda usadas (`tablesUsed`, lido da configuracao), e diz quando nao ha tabela do mes. Tabela nova precisa de `valid_from` e, quando houver fim, `valid_to`.
4. A tela e os arquivos nao usam o rotulo “Liquido nao definitivo”. Regra pendente aparece na lista **Avisos**.

### 4.6 Mobile

1. No rodapé mobile (`MobileResultsBar`), o valor líquido permanece fixo e visível, com CTA `Ações` e seta colapsável (accordion) para expandir as ações (Limpar, Holerites, PDF, Excel, Salvar e Comparar), mantendo a tela compacta e sem transbordo horizontal.
2. A versão (`VersionBadge`) pode aparecer no layout interno do rodapé, mas não no texto do CTA.
3. Nenhum botão flutua sobre outro. A lista de etapas abre pelo alto da etapa e por “Etapas”, abaixo de “Voltar” e “Avançar”. Aviso preso à tela fica acima da barra e reserva espaço no fim da página.
4. A barra usa o texto curto do regime, com “Confirmar” ao lado.
5. Meus Contracheques usa cartões abaixo de 1.024 pixels, com as mesmas ações da tabela.
6. No simulador avançado do PJU e do MPU (fora das folhas estaduais), o efeito da última mudança no líquido exibido é calculado em centavos e mantido apenas em memória (`useLastChangeEffect` / `LastChangeNotice`), sem gravação em `sessionStorage`, banco, contracheque salvo, PDF, Excel, endereço ou medição de acesso. Digitação no mesmo campo conta como uma única mudança; alterações em campos fora do cálculo não apagam o efeito anterior; quando há diárias antes ou depois da mudança, o detalhe identifica `"Líquido do contracheque: de R$ ... para R$ ..."` (sem mudar o rótulo `"Total estimado"` da lateral e da barra), alterações só nas diárias têm mensagem própria e mudanças que alteram líquido e diárias na mesma ação exibem também a diferença das diárias em linha própria e no anúncio para leitor de tela; estados pendentes, inválidos ou em recálculo ocultam a diferença sem corromper o `"antes"`; e abertura, restauração, limpeza, troca de órgão ou mudança de conta apagam o efeito.

### 4.6.1 Rascunho da calculadora

1. Os rascunhos ficam só em `sessionStorage`, em duas chaves: `sds_calculator_tab_draft_v1` para a calculadora avançada (`src/utils/calculatorDraft.ts`) e `sds_quick_simulation_tab_draft_v1` para a simulação rápida (`src/utils/quickSimulationDraft.ts`), sem duplicar os lançamentos exclusivos do avançado. A chave técnica `sds_calculator_shortcut_handled_v1` guarda apenas os atalhos por `#` já tratados nesta aba (sem valores nem dados pessoais) e trabalha junto com a marca de histórico para não repetir a abertura do catálogo ao recarregar ou voltar. Nenhum deles guarda resultado nem os campos de `DRAFT_PRIVATE_FIELDS`. Campo novo de texto livre que possa identificar a pessoa, processo ou documento entra nessa lista.
2. Holerite salvo e simulação nova vêm antes do rascunho. Holerite aberto para edição não vira rascunho. Ao chegar ao avançado pela simulação rápida, o rascunho é gravado após a restauração e o carregamento da configuração do órgão; abrir em branco, pelo comparador ou por exemplo de guia continua sem criar rascunho sozinho.
3. Saída, expiração e troca de conta apagam ambos os rascunhos e `sds_calculator_shortcut_handled_v1` em todas as abas. “Limpar” e “Apagar rascunho” na calculadora apagam ambos os rascunhos, `sds_calculator_shortcut_handled_v1` e a visita em memória da sessão, sem reabrir o catálogo sozinho. O de uma conta nunca abre em outra nem para visitante. O de visitante no avançado só passa para a conta quando o login partiu do simulador.
4. Se o navegador bloquear `sessionStorage`, as duas telas seguem funcionando (com aviso). Se mudar o que é guardado, atualize também a página de Privacidade.

### 4.7 Regra de compatibilidade

1. Nao manter gatilhos fixos hardcoded (incluindo `Johnson*`) para alterar calculos automaticamente.

### 4.8 Catálogo visual de verbas, adicionais e benefícios (cards pré-definidos)

1. O seletor de verbas e adicionais apresenta as opções nas categorias Trabalho, Férias e 13º, Indenizações e viagens e Descontos, com campo de busca instantânea e botões de ação rápida em substituição a dropdowns fechados que ocultam as opções do usuário.
2. Cada chip informa claramente o estado da verba: se não adicionada, inclusão em 1 clique; se já adicionada, rolagem suave (*scroll into view*) com destaque visual temporário até o card na tela.
3. Cards que permitem repetição (como Hora Extra e Substituição de Função) informam a quantidade ativa no chip e oferecem botão rápido para inclusão de nova instância, mantendo configurações e cálculos estritamente isolados.
4. No detalhamento final, rubricas repetidas devem ser apresentadas sem consolidar incidências distintas de forma ambígua.

### 4.9 Exportação na calculadora

1. Escolher PDF ou Excel inicia o download com um clique. Entrada inválida continua impedindo a exportação, conforme a seção 4.2.
2. Após o primeiro arquivo gerado e enviado para download, a tela oferece apoio via Pix uma vez por sessão da aba. A oferta fica em uma chave de sessão separada do rascunho, sem dados do holerite.
3. Se a geração falhar, a tela informa o formato e oferece nova tentativa com os dados da simulação.

## 5. Admin e seguranca operacional

1. Rotas admin: `/admin` (redireciona para `/admin/hub`), `/admin/hub`, `/admin/global`, `/admin/power`, `/admin/org`, `/admin/manual`, `/admin/normas` e `/admin/users`.
2. Escrita em configuracao deve passar por fluxo admin e confirmacao de impacto.
3. Politica esperada de acesso:
   - leitura de `*_config` para simulacao
   - escrita restrita a admin/service role

## 6. Regras de manutencao e extensao

1. Novo orgao: criar em `org_config` com `power_name` correto e overrides minimos, mantendo a ficha curta correspondente em `supabase/catalogs/<branch>/<org_slug>.json` validada por `npm run catalog:validate` (ou sincronizada com `catalog:push` / `catalog:pull`).
2. Novo poder/carreira: adicionar chaves necessarias em `power_config`.
3. Nova regra global: adicionar em `global_config`.
4. Antes de codar regra nova, verificar se ela ja pode ser resolvida por configuracao.
5. Manter cada regra detalhada no módulo responsável e apontar para ele por link quando necessário.
6. No cadastro de um órgão, reutilizar as regras compartilhadas e configurar somente as diferenças locais. Para mudanças específicas, consultar a configuração e as normas do órgão ou ramo nas competências afetadas. Documentar peculiaridades de implementação no módulo correspondente, com seção própria se necessário.
7. **Guardrail de manutenibilidade e higiene:** arquivos `.ts` e `.tsx` em `src/` acima de 450 linhas disparam alerta em `npm run audit`; SQLs históricos ficam arquivados em `supabase/archive/` (fonte ativa em `supabase/migrations/`) e referências normativas em `docs/referencias-normativas/`.

### 6.1 Consulta obrigatória ao catálogo de normas

1. Antes de alterar valores, fórmulas, critérios de elegibilidade ou períodos de aplicação de regras de cálculo regidas por norma específica de órgão ou ramo, consultar **Normas e vigências** no Painel Administrativo (`/admin/normas`). Identificar o ato, o dispositivo e o período de efeitos para os órgãos e competências afetados e conferir esses dados na fonte oficial. Ajustes visuais e correções técnicas sem impacto nessas regras ficam fora desta exigência.
2. Cadastrar ou atualizar a ficha se estiver ausente ou desatualizada. Distinguir a vigência formal do ato dos efeitos no cálculo, vincular atos alteradores ou revogadores quando aplicável e registrar como **A conferir** os dados ainda não confirmados. Marcar como **Requer atualização** os vínculos já conferidos que precisem de mudança no simulador.
3. Marcar o vínculo como **Implementado** após validar o comportamento do simulador e registrar no catálogo a evidência correspondente, como a configuração versionada ou o trecho do motor. Citar no `CHANGELOG.md` o ato, os dispositivos aplicáveis e as competências afetadas pela mudança de cálculo.

## 7. Wiki descontinuada

1. O modulo de Wiki foi removido do produto e nao possui rotas ativas.
2. Nao adicionar links para `/wiki` em layout, calculadora ou painel admin.
3. Se a Wiki for retomada no futuro, as regras editoriais devem ser definidas novamente em nova secao deste documento.

### 7.1 Hub de Guias e Tabelas Data-Driven (`/guias` e `/tabelas`)

1. O conteudo publico voltado a busca organica e consulta rapida vive em dois pilares complementares: `/guias` (`/guias/:slug`) e `/tabelas` (`/tabelas/:slug`), mantidos em Git (`src/content/guias/*.json` e `src/content/tabelas/*.json`).
2. E proibido inserir aliquotas, faixas, valores monetarios (`R$`) ou tetos hardcoded em textos editoriais (`paragraph`, `list`, `callout`, `faq`): numeros oficiais devem ser renderizados exclusivamente via blocos vivos (`live_tax_table`, `live_career_table`, `live_calculated_example`) conectados a `ConfigService` e ao `AgencyCalculationEngine`.
3. O script `npm run validate:content` (integrado ao `prebuild`) valida schema, slugs unicos, limites de SEO, referencias internas e ausencia de valores hardcoded.
4. O build de producao executa `scripts/prerender-content.mjs` para gerar HTML estatico pre-renderizado (compativel com CSP `script-src 'self'`, usando apenas `application/ld+json` como data block) e `dist/sitemap.xml`, mantendo `public/robots.txt` liberando `/guias` e `/tabelas` mesmo durante o periodo beta.

### 7.2 Comparador de cargos (`/comparar`)

1. Os valores vêm exclusivamente do `AgencyCalculationEngine` e do `ConfigService` (`src/services/compare/careerComparison.ts`); a página não replica regras nem valores.
2. Só órgãos `active` ou `beta` podem ser comparados. Na comparação de cargos, as mesmas premissas (competência atual, regime previdenciário e dependentes) valem em todas as colunas. O regime previdenciário vale para a folha federal e para a civil estadual, que também tem o limite do teto do INSS, e não se aplica à militar. Na militar, quinquênios, insalubridade, pro labore e alimentação são escolhidos em cada opção. Na federal, o auxílio-alimentação entra sempre e o adicional de qualificação é escolhido. Na civil estadual, escolhem-se por opção o cargo em comissão, a lotação, o título, os quinquênios, a idade e os dias; o IAMSPE do titular entra sempre, e o abate-teto é só uma estimativa, sem reduzir o líquido ([detalhes](src/docs/regras/REMUNERACAO_CIVIL_ESTADUAL.md#busca-e-comparador)).
3. O que a estimativa não inclui deve continuar informado na própria página, por tipo de folha. Parcela que depende de dado ainda não preenchido aparece como “Não informado”, nunca como R$ 0,00. No auxílio-alimentação militar, preencher os dias declara renda anterior dentro do limite: a página informa o limite, avisa quando a opção o supera e não envia ao simulador uma renda que a pessoa não digitou.
4. As linhas da tabela devem somar o bruto e os descontos do motor. Parcela nova do motor que entre na comparação ganha linha própria; `npm run test:compare` falha quando sobra valor em “Outros”. Créditos e descontos ficam em blocos separados, o desconto leva sinal negativo e a diferença é escrita por extenso (“a mais”, “a menos”).
5. Nos comparadores (**Comparar cargos** e **Progressão/Promoção** em `?modo=carreira`), na Simulação Rápida e no seletor **Trocar órgão** dos simuladores, todos os tribunais/órgãos `active` ou `beta` do PJU e do MPU aparecem individualmente e `resolveComparableSlug` preserva o slug individual. Os perfis de regra geral (`general_slug` em `catalogCalculatorGroups.ts`, como `pju-geral`) não são exibidos nessas listas nem no seletor **Trocar órgão**; este exibe tanto órgãos do PJU quanto o MPU.
6. Órgãos, cargos, funções e parcelas aparecem por extenso (`src/services/compare/comparisonLabels.ts`); a sigla usada no contracheque vai entre parênteses. Sigla nova na configuração exige o nome correspondente, conferido por `npm run test:compare`.
7. As escolhas ficam no endereço da página (`src/services/compare/comparisonUrl.ts`), sem dados pessoais. A idade fica só na tela.
8. O modo **Progressão/Promoção** (`?modo=carreira`, `src/services/compare/careerChange.ts`) unifica progressão, promoção e reajustes promulgados em uma linha do tempo ano a ano até o topo da carreira. O usuário escolhe o mês anual de progressão/promoção e os mesmos campos da Simulação Rápida (órgão, cargo, padrão atual, função, gratificação de atividade GAE/GAS com opção de PSS, adicional de qualificação, regime previdenciário e dependentes). O seletor **Modo do comparador** exibe explicação resumida de ambos os modos. Meses futuros além da vigência das tabelas de tributos reaproveitam as últimas tabelas cadastradas com aviso na tela. Entram só reajustes promulgados no cadastro; uma parcela pendente ou vetada também deixa indisponíveis as posteriores. As ferramentas **Simulação Rápida** e **Simulação Avançada** exibem atalho **Comparar** (via `buildCompareUrlFromCalculatorState`, sem dados pessoais) levando ao `/comparar`.
9. Abaixo da tabela principal do comparador de cargos, o bloco **Valores e regras de referência (fora do líquido)** (`src/services/compare/comparisonReference.ts` e `src/components/Compare/CompareReferenceTable.tsx`) exibe itens locais sem alterar bruto, descontos nem líquido: estimativa anual líquida (12 meses + 13º + 1/3 de férias), hora extra 50% e 100% pelo divisor do órgão, limite mensal de horas extras, diária nacional, diária no exterior (US$), adicional de embarque/deslocamento, veículo próprio em viagem (por km), indenização de transporte, GECC (hora de instrutoria de referência), assistência à saúde (`org_capabilities.healthAssistance`) e GAACTA. Todos os dados vêm do motor oficial e da configuração; itens ausentes aparecem como “Varia por tribunal” (regra geral) ou “Não informado”, nunca como R$ 0,00.

## 8. Governanca do PROJECT_RULES.md

1. Toda alteracao neste arquivo deve atualizar obrigatoriamente o campo `Atualizado em:`.
2. O campo `Atualizado em:` deve conter sempre data e hora no formato `dd/MM/yyyy HH:mm`.

## 9. Area de usuario e holerites

1. A autenticacao de usuario final deve ficar separada da autenticacao administrativa.
2. Rotas `/admin*` exigem autorizacao explicita de admin (allowlist), nao apenas usuario autenticado.
3. Persistencia de holerites salvos deve usar snapshot completo (`calculator_state` + `result_rows`) para preservar historico.
4. CRUD de holerites deve ser isolado por usuario com RLS em `auth.uid()`.
5. Cadastro de usuarios pode operar em beta fechado via allowlist (`cpf + email`) sem abrir acesso geral.

## 10. Governanca de subagentes Codex

1. A definicao versionada dos especialistas do Codex deve ficar em `src/docs/CODEX_SPECIALISTS.md`.
2. O catálogo de especialistas orienta a seleção e a coordenação dos agentes.
3. Toda tarefa que altere calculo oficial, schema, seeds, RLS ou configuracao administrativa deve respeitar este documento antes de qualquer delegacao para subagente.
4. Tarefas com impacto em calculo oficial devem, no minimo, passar pelo especialista de regras/calculo correspondente antes de conclusao ou merge.
5. Os modelos e esforcos registrados no catalogo sao preferencias operacionais, sujeitos a disponibilidade, configuracao e capacidade do runtime.
6. Quando o runtime do Codex nao expuser selecao explicita de modelo, deve-se usar o papel mais proximo disponivel (`default`, `explorer` ou `worker`) e manter a especializacao pelas instrucoes do catalogo.
7. Novos especialistas ou mudancas de escopo/modelo preferencial exigem atualizacao conjunta de `src/docs/CODEX_SPECIALISTS.md` e `CHANGELOG.md`.
8. A coordenacao operacional entre especialistas deve ser atribuida ao `Codex Orchestrator`, quando esse papel estiver em uso.
9. O `Codex Orchestrator` deve classificar a complexidade da tarefa e definir o nivel de raciocinio recomendado entre `Baixa`, `Media`, `Alta` e `Altissima` antes da execucao, sempre que essa informacao for util para a operacao.
10. Se o runtime nao permitir alterar programaticamente o nivel de raciocinio, a classificacao continua obrigatoria como recomendacao operacional documentada.
11. GPT-6 Luna e o modelo preferencial para o agente principal em tarefas cotidianas de baixo risco, consultas ao repositorio, ajustes localizados e documentacao simples, usando esforco baixo ou medio conforme a tarefa.
12. Antes de iniciar cada solicitacao, avaliar caso a caso o modelo e o esforco adequados, considerando complexidade, risco, incerteza, escopo e economia de recursos. Explicar brevemente a razao da escolha de ambos, sem associar automaticamente um modelo ou esforco a uma categoria de tarefa.
13. Antes de executar uma solicitacao, classificar sua complexidade e recomendar brevemente o modelo e o esforco de raciocinio adequados, conforme os itens anteriores.
14. Se a recomendacao diferir do modelo selecionado no runtime, interromper antes de iniciar a tarefa e perguntar ao usuario se deseja trocar para o modelo recomendado. A pergunta deve identificar modelo e esforco recomendados.
15. Se o runtime nao expuser o modelo selecionado ou nao permitir sua troca pelo agente, explicar essa limitacao e aguardar a escolha do usuario antes de iniciar a tarefa. Nao presumir que a recomendacao foi aceita nem prosseguir automaticamente no modelo atual.
16. Se o modelo selecionado ja corresponder a recomendacao, ou se o usuario optar explicitamente por permanecer no modelo atual, prosseguir e registrar a recomendacao e eventual limitacao do runtime de forma concisa. A recomendacao nao altera o modelo automaticamente.

### 10.1 Relatorio obrigatorio ao final de cada tarefa

1. Toda resposta final de tarefa no projeto deve terminar com um relatorio conciso de agentes utilizados, inclusive em tarefas somente de leitura, sem alteracoes ou sem delegacao.
2. Informar o agente principal e cada subagente efetivamente acionado na tarefa, com papel/nome, modelo e nivel de esforco de raciocinio. Incluir tentativas que falharam ou foram interrompidas, identificando esse resultado; nao listar especialistas apenas por estarem cadastrados.
3. Usar metadados confiaveis do runtime quando disponiveis. Quando houver apenas configuracao declarada, identificar modelo e esforco como configurados, sem afirmar que foram efetivamente executados. Se a informacao nao estiver disponivel, registrar `nao informado pelo runtime`; nao inferir o modelo pela identidade textual do agente.
4. Quando nenhum subagente for acionado, registrar explicitamente `Subagentes: nenhum`. Considerar somente a tarefa relatada, sem reutilizar a lista de tarefas anteriores do chat.
5. O relatorio pode ser uma tabela ou linhas curtas ao final da resposta, depois do resultado e da validacao da tarefa. Sua apresentacao nao exige criar subagentes nem mudar modelos ou esforcos.

## 15. Automação de versionamento e sincronização com Git

1. Ao concluir qualquer tarefa que envolva criação, edição ou exclusão de arquivos de código, schema, seeds, regras ou documentação, o agente (Antigravity) deve executar de forma automatizada e sem necessidade de solicitação adicional do usuário:
   - Sincronização prévia com o remoto (`git pull --rebase origin main`).
   - Adição das alterações preparadas (`git add -A`).
   - Criação de commit semântico com mensagem clara e objetiva no padrão Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, etc.).
   - Envio do branch de trabalho ao repositório remoto e abertura de pull request para `main`. Fazer o merge apenas após a checagem **Padrão dos módulos da calculadora** passar para o commit atual do PR, conforme a exceção operacional do [plano de evolução técnica](src/docs/PLANO_EVOLUCAO_TECNICA_2026-12-10.md#registro-de-progresso--item-02).
   - A Vercel publica só a `main` (`git.deploymentEnabled` em `vercel.json`), para poupar o limite diário de publicações da conta. Branches e PRs não geram prévia: a checagem **Padrão dos módulos da calculadora** monta o site, e as telas alteradas devem ser conferidas localmente antes do PR.
2. O agente não deve encerrar seu turno com alterações pendentes não commitadas ou não enviadas, exceto em caso explícito de bloqueio técnico ou erro de autenticação remota que requeira ação do usuário.
3. Manter a árvore de trabalho limpa e o branch local alinhado ao branch remoto após cada entrega.
4. Ferramentas locais de automação disponíveis para desenvolvedores e agentes. Os modos que fazem push direto para `origin/main` devem ficar desativados para este fluxo:
   - Script npm: `npm run sync` (sincroniza, commita e envia) e `npm run sync:watch` (monitoramento contínuo em background).
   - Script PowerShell: `.\git-sync.ps1` (ou `.\git-sync.ps1 "mensagem"` / `.\git-sync.ps1 -Watch`).
   - Git aliases: `git sync` e `git autopush`.
   - Git Hook (`.git/hooks/post-commit`): envio automático para `origin/main` após qualquer commit local.
   - Extensão IDE (GitDoc - `vsls-contrib.gitdoc`): configurada e ativada no workspace e no perfil do usuário (`gitdoc.enabled: true`, `gitdoc.autoPush: "onCommit"`, `gitdoc.pushMode: "push"`), executando commit e push automáticos no GitHub ao salvar ou concluir edições locais.
