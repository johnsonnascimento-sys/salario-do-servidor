# Plano: foco no Poder Judiciário da União e no Ministério Público da União

Data: 28/12/2026. Estado: **aprovado em 28/12/2026, com as recomendações da [seção 9](#9-decisões)**. Publicadas em 28/12/2026: fases 0 e 1 (PR 208) e a entrega 2a, com a migration `20261230190000_archive_orgs_outside_pju_mpu.sql` aplicada em produção (versão 20261228141216). Da 2b, o site no ar está conferido; falta pedir ao Google a nova leitura do sitemap. Commit base: `c892007`. Regras comuns em [PROJECT_RULES.md](../../PROJECT_RULES.md).

**(novo)** marca arquivo, tela ou valor que ainda não existe.

## 1. Resumo

O site passa a atender só servidores do PJU e do MPU. Três mudanças:

1. **Sai da vitrine** tudo o que é estadual, do Executivo ou do Legislativo: dois simuladores em beta (TJSP e PMESP) e 33 órgãos "em breve".
2. **A home muda de catálogo para seletor.** Em vez de "quais órgãos temos", responde "onde você trabalha?" e leva cada pessoa ao simulador certo.
3. **O esforço vai para o que falta no PJU e no MPU:** tirar o MPU do beta e criar as regras próprias da Justiça do Trabalho e da Eleitoral.

O código estadual fica guardado e só é removido depois de um período de observação. Até lá, a volta é uma mudança de cadastro e de textos.

**Fora do escopo:** magistrados e membros do Ministério Público, mudança de nome ou domínio e qualquer alteração de cálculo nas fases 1 a 3.

## 2. Situação atual

| Ramo | Fichas | Simulador hoje | Depois |
| --- | ---: | --- | --- |
| PJU | 67 | JMU, CJF/TRFs e Regra geral, ativos | Mantém e amplia |
| MPU | 6 | Um simulador comum, em beta | Mantém e sai do beta |
| Estadual | 2 | TJSP e PMESP, em beta | Arquivado |
| Legislativo | 3 | Nenhum | Arquivado |
| Executivo | 30 | Nenhum | Arquivado |

Pontos que influenciam o plano:

- **A home esconde a cobertura do PJU.** Quem é do TRT ou do TRE já pode simular pela Regra geral, mas só descobre isso ao buscar ou ao abrir o cartão "PJU".
- **O contador "50 cargos cadastrados" perde o sentido.** Quase todos são cargos do TJSP e postos da PMESP. Com PJU e MPU, restam cerca de 5.
- **O guia do MPU está quebrado.** O arquivo existe e o endereço está no `sitemap.xml`, mas falta o registro em `src/content/registry.ts`. A página abre "Guia não encontrado".
- **Não há medição de acesso.** O Web Analytics está desligado no projeto da Vercel.
- **A folha estadual é cerca de um quarto do código.** São perto de 19,7 mil das 76 mil linhas TypeScript, pelo nome dos arquivos. Outros 22 arquivos comuns importam algo dela.

## 3. Nova home

### 3.1 Estrutura

| Ordem | Bloco | Hoje | Depois |
| ---: | --- | --- | --- |
| 1 | Abertura | Texto para todo o serviço público, atalhos e três cartões de recursos | PJU e MPU no título e busca "Onde você trabalha?" |
| 2 | Escolha do órgão | Catálogo, três contadores, cartões e "Próximos órgãos" | Lista por ramo, sempre com um caminho para simular |
| 3 | O que entra na conta | Cartões dentro da abertura | Bloco próprio, com verbas do PJU e do MPU |
| 4 | Guias e tabelas | Não existe | Links para os guias e as tabelas das duas carreiras |
| 5 | Dúvidas | Seis perguntas gerais | Perguntas revistas (3.4) |
| 6 | Chamada final | Simular, Minha Área e Apoiar | Mantém, com texto ajustado |

### 3.2 Textos

- **Título da página:** "Simulador de salário do PJU e do MPU | Salário do Servidor"
- **Título principal:** "Seu salário no PJU e no MPU, item por item."
- **Apoio:** "Para servidores do Poder Judiciário da União e do Ministério Público da União. Do bruto ao líquido, com as regras do mês escolhido."
- **Busca:** "Onde você trabalha? Ex.: TRT 2, TRE-SP, MPF"
- **Título da lista:** "Escolha onde você trabalha"
- **Apoio da lista:** "Todos os órgãos do PJU e do MPU já podem simular. O que muda é quanto das normas locais já entra na conta." Substituído em 29/12/2026 pelo texto de `OrgBranchList.tsx`, que explica a escolha do órgão.

### 3.3 Lista de órgãos

| Linha | Abrange | Situação exibida | Destino |
| --- | --- | --- | --- |
| Justiça Militar da União | STM e Auditorias | Regras próprias | `/simulador/jmu` |
| Justiça Federal | CJF, TRF1 a TRF6 e seções judiciárias | Regras próprias | `/simulador/cjf` |
| Justiça do Trabalho | TST, CSJT e TRT1 a TRT24 | Regra geral do PJU | `/simulador/pju-geral` |
| Justiça Eleitoral | TSE e 27 TREs | Regra geral do PJU | `/simulador/pju-geral` |
| STF, STJ, CNJ e TJDFT | Os quatro órgãos | Regra geral do PJU | `/simulador/pju-geral` |
| Ministério Público | MPF, MPT, MPM, MPDFT e CNMP | Regras próprias, em beta | `/simulador/mpu` |

Regras de comportamento:

1. A situação vem do cadastro. Quando a Justiça do Trabalho tiver simulador próprio, a linha muda sem alterar a home.
2. "Regra geral" sempre diz o que falta: verbas que dependem de norma local não entram.
3. A busca da abertura mostra sugestões e leva direto ao simulador. "TRT 2", "trt2" e "TRT-2" dão o mesmo resultado, e o endereço leva o cargo quando ele for buscado, como hoje.
4. Busca só por cargo, como "Analista", pede a escolha entre PJU e MPU.
5. Busca por órgão fora do escopo responde: "O site atende só o PJU e o MPU." Sai o botão "Sugerir inclusão deste órgão".
6. "Priorizar" continua para tribunais do PJU, junto da linha que usa a Regra geral.
7. No celular, a linha vira um bloco em coluna. A busca funciona por teclado e leitor de tela.
8. Se o banco falhar, a lista de reserva mostra as mesmas seis linhas.

A tela `/simulador/pju` continua, porque há links para ela. O botão "Ver outros poderes" vira "Voltar ao início".

### 3.4 Dúvidas frequentes

| Pergunta | Ação |
| --- | --- |
| Quais adicionais, descontos e eventos posso simular? | Rever: tirar "subsídio" e citar GAJ, GAMPU, AQ, FC, CJ e CC |
| Por que o meu órgão ainda aparece como "Em breve"? | Trocar por "Meu tribunal usa a Regra geral. O que fica de fora?" |
| Quem pode usar o simulador? | Incluir: servidores do PJU e do MPU; magistrados e membros, não |
| As outras quatro | Manter |

### 3.5 Arquivos

| Arquivo | Mudança |
| --- | --- |
| `src/pages/Home.tsx` | Nova ordem dos blocos e título |
| `src/components/Home/HomeHero.tsx` | Textos e busca; saem os atalhos e os cartões |
| `src/components/Home/OrgFinder.tsx` (novo) | Busca com sugestões |
| `src/components/Home/OrgBranchList.tsx` (novo) | Lista por ramo; substitui `OrgCatalogSection`, `OrgCatalogCard` e `UpcomingOrgsPanel` |
| `src/components/Home/HomeCoverage.tsx` e `HomeContentLinks.tsx` (novos) | Blocos 3 e 4 |
| `src/components/Home/PayslipSpecimen.tsx` | Mantém o exemplo e inclui um do MPU |
| `src/components/Home/HomeFaqSection.tsx` e `HomeClosingCta.tsx` | Textos |
| `src/services/config/careerCountService.ts` | Remover, com seus testes |
| `src/services/config/catalogCalculatorGroups.ts` | Grupo "STF, STJ, CNJ e TJDFT" e destino de cada ramo |

`buildOrgPriorityMailto` e `CONTACT_EMAIL` são usados fora da home. Precisam mudar de arquivo antes de `OrgCatalogCard` sair.

## 4. Resto do site

| Área | Mudança |
| --- | --- |
| Rodapé, `index.html`, `metadata.json`, README | Descrição passa a citar PJU e MPU. `metadata.json` ainda diz "Simulador JMU Moderno" |
| Quem somos | Trocar "esferas federal e estadual" e "serviço público brasileiro"; explicar o foco |
| Menu | Incluir "Tabelas", hoje sem link no topo |
| Comparar | Só PJU e MPU nas opções. Endereço salvo com TJSP ou PMESP ignora a opção, como já ocorre com órgão indisponível |
| Guias | Tirar os de TJSP e PMESP; registrar o do MPU; rever a menção a estados no guia do teto |
| Tabelas | Tirar a do TJSP |
| Simulador | TJSP e PMESP mostram aviso de encerramento |
| Minha Área | Holerite salvo de órgão arquivado continua abrindo para leitura e exportação |
| Painel administrativo | Órgãos arquivados aparecem com esse rótulo. O catálogo de normas mantém as fichas estaduais |
| Privacidade | Informar a medição de acesso, se for ligada |

## 5. Como arquivar

### 5.1 Novo estado `archived`

`coming_soon` não serve: a tela diria "em breve". O plano cria o estado **`archived`** (novo):

- a restrição `org_config_status_check` passa a aceitá-lo;
- a view `public_org_catalog` deixa de listar esses órgãos;
- `ConfigService` recusa o cálculo com erro próprio, `OrgArchivedError` (novo);
- `useCalculatorConfig` distingue "arquivado" de "não encontrado";
- `scripts/catalog/catalogSchema.mjs`, as 35 fichas e o `catalog:push` acompanham;
- a lista de reserva em `orgCatalogService.ts` perde Executivo e Legislativo;
- o catálogo de normas do painel hoje lê a view pública. Passa a ler também os arquivados, para as fichas do TJSP e da PMESP não perderem o órgão.

As 35 fichas do Git e o banco estão em `archived`.

Nenhuma linha de configuração, tabela salarial ou ficha normativa é apagada do banco.

### 5.2 Ordem de publicação

1. Publicar o código que entende `archived`. Nada muda para o público.
2. Conferir no ar.
3. Aplicar a migration, com sua autorização. Os órgãos saem da vitrine.

A ordem importa: o código atual trata estado desconhecido como `active` e reabriria os simuladores, se a view os listasse.

**Volta:** o comando está no início da migration e é testado em `test:clean-install`. Os textos e os guias voltam pelo Git.

### 5.3 Endereços antigos

| Endereço | Durante a observação | Depois da remoção |
| --- | --- | --- |
| `/simulador/tjsp`, `/simulador/pmesp`, `/simulador/pm-sp` | Aviso de encerramento | Mantém o aviso |
| `/guias/remuneracao-servidor-tjsp`, `/guias/remuneracao-policia-militar-sp-pmesp` | Redirecionamento temporário para `/guias` | Permanente |
| `/tabelas/tjsp` | Redirecionamento temporário para `/tabelas` | Permanente |

O redirecionamento fica em `vercel.json` e em `src/App.tsx`. Os três endereços saem do `sitemap.xml`. Para isso, o conteúdo fica em `src/content/arquivo`, porque a pré-renderização publica todo JSON dessas pastas.

**Texto do aviso:** "Este simulador foi encerrado. O site passou a atender só servidores do PJU e do MPU." Com o botão "Ir para o início".

## 6. Fases

Cada entrega é um PR. O esforço é a classificação de complexidade do `PROJECT_RULES.md`, seção 10.

| Fase | Entrega | Conteúdo | Esforço | Depende de |
| --- | --- | --- | --- | --- |
| 0 | 0a | Marcar no Git a versão com TJSP e PMESP; registrar a decisão no `PROJECT_RULES.md` | Baixa | Aprovação |
| 0 | 0b | Registrar o guia do MPU e criar teste que compara registro, arquivos e sitemap | Baixa | — |
| 0 | 0c | Web Analytics e texto de privacidade | Baixa | D-05 |
| 1 | 1a | Código do estado `archived` (5.1) | Média | 0a |
| 1 | 1b | Nova home (seção 3) | Alta | D-02 |
| 1 | 1c | Textos, guias, tabelas e redirecionamentos (seções 4 e 5.3) | Média | 1a |
| 2 | 2a | Migration que arquiva os 35 órgãos | Média | 1a, 1b e 1c no ar |
| 2 | 2b | Conferência no ar e pedido de nova leitura do sitemap ao Google | Baixa | 2a |
| 3 | 3a | MPU fora do beta (7.1) | Alta | Contracheques |
| 4 | 4a | Justiça do Trabalho (7.2) | Altíssima | D-04 e acesso às fontes |
| 4 | 4b | Justiça Eleitoral (7.2) | Altíssima | 4a |
| 4 | 4c | TJDFT, STJ, STF e CNJ, um por vez | Alta | Demanda |
| 5 | 5a | Remover o código estadual (seção 8) | Altíssima | D-03 |

As entregas 0b e 0c podem sair já. A 3a não depende da 2. As entregas 1b, 1c e 2a devem sair no mesmo dia, para a home e o catálogo não se contradizerem.

**Calendário:** as tabelas de previdência e de Imposto de Renda de 2027, quando publicadas, têm prioridade sobre qualquer fase. Afetam todos os simuladores que ficam.

## 7. Evolução do PJU e do MPU

### 7.1 MPU fora do beta

Andamento em [PENDENCIAS_HOMOLOGACAO.md](mpu/PENDENCIAS_HOMOLOGACAO.md). O item 1 está concluído, com a migration `20261230200000_mpu_credit_incidence_rules.sql` aplicada em produção em 28/12/2026 (versão 20261228143823). O item 3 foi conferido em 28/12/2026. Falta o item 2, que depende dos contracheques.

1. Cadastrar as incidências de IR e previdência por verba no 13º e nas férias (`credit_incidence_rules`). O PJU já tem; o MPU usa o padrão do motor.
2. Conferir com contracheques reais, sem dados pessoais: Analista e Técnico, com e sem função, em mês comum, férias e 13º.
3. Confirmar que Plan-Assiste, auxílio-moradia, GECC e diárias batem com as normas em vigor.
4. Registrar o resultado em `/admin/normas` e mudar para `active`.

**Aceite:** diferença zero nas rubricas calculadas, ou diferença explicada e avisada na tela.

### 7.2 Novos ramos do PJU

A carreira, o motor e a Regra geral já servem. Falta a norma de cada ramo. Roteiro por ramo:

1. **Levantar** as normas do CSJT ou do TSE: horas extras, adicional noturno, diárias, auxílios, GAACTA, licença compensatória, indenização de transporte e insalubridade.
2. **Separar** o que vale para todo o ramo do que cada tribunal regional define.
3. **Cadastrar** só as diferenças em `org_config`, nos grupos `tst` e `tse`, que já reúnem os regionais.
4. **Conferir** com contracheques de pelo menos dois regionais.
5. **Abrir em beta.** A linha da home muda sozinha.

Verba que dependa de norma de um único regional fica com valor informado pela pessoa e aviso.

**Ordem sugerida:** Trabalho, Eleitoral e depois os demais. A demanda medida pode mudar a ordem.

**Situação da entrega 4a em 28/12/2026:** no ar em beta, com a migration `20261230220000_labor_courts_beta.sql` aplicada em produção (versão 20261228162237). Falta conferir com contracheques. Ver [justica-do-trabalho/LEVANTAMENTO.md](justica-do-trabalho/LEVANTAMENTO.md).

**Situação da entrega 4b em 28/12/2026:** no ar em beta, com a migration `20261230250000_electoral_courts_beta.sql` aplicada em produção (versão 20261228192643). Falta conferir com contracheques. Ver [justica-eleitoral/LEVANTAMENTO.md](justica-eleitoral/LEVANTAMENTO.md).

**Situação da entrega 4c em 28/12/2026:** começou pelo TJDFT. Simulador em beta no ar, com a migration aplicada em 28/12/2026. Ver [tjdft/LEVANTAMENTO.md](tjdft/LEVANTAMENTO.md). STJ: simulador em beta no ar, com a migration aplicada em 29/12/2026. Ver [stj/LEVANTAMENTO.md](stj/LEVANTAMENTO.md). STF: simulador em beta no ar, com a migration aplicada em 29/12/2026. Ver [stf/LEVANTAMENTO.md](stf/LEVANTAMENTO.md). Depois vem o CNJ.

**Fontes a liberar no ambiente:** `www.csjt.jus.br`, `juslaboris.tst.jus.br`, `www.tst.jus.br`, `www.tse.jus.br`, `www.tjdft.jus.br`, `biblioteca.mpf.mp.br` e `planassiste.mpu.mp.br`. Confirmar os endereços no início de cada estudo.

### 7.3 Pendências atuais do PJU

O catálogo de normas tem itens "A conferir" ou "Requer atualização" na JMU, no CJF e no PJU: GAACTA nos TRFs, penosidade, indenização de transporte e opção de inclusão na Funpresp. Resolver antes da fase 4, porque os novos ramos reaproveitam essas regras.

**Conferido em 28/12/2026:** os itens acima foram validados no site e nas normas. As fichas foram atualizadas por `20261230270000_pju_normative_followups.sql`. A base de horas extras do cedido à JMU está em `20261230280000_jmu_ceded_overtime_base.sql`. Falta confirmar o caso do CJ integral (Resolução STM nº 374/2025, art. 7º, § 5º).

## 8. Remoção do código estadual

Só depois da observação (D-03) e de nova conferência de que ninguém tem holerite salvo desses órgãos. Se houver, a leitura do holerite fica.

1. **Mapear** o que é compartilhado. Arquivos comuns que importam a folha estadual: motor, adaptador, exportação, comparador, resultado, restauração e validação do painel.
2. **Separar** antes de apagar. PR próprio, sem mudar resultado.
3. **Remover** módulos, telas, tipos, testes, scripts `test:tjsp` e `pm-sp:*`, conteúdo e páginas de regra. Atualizar o índice do `PROJECT_RULES.md` e `src/docs/modulos`.
4. **Manter** todas as migrations: a instalação limpa depende da sequência completa. Os testes que as reaplicam precisam continuar passando sem o código removido.

**Aceite:** mesmos resultados de JMU, CJF, Regra geral e MPU, comparados antes e depois em lote de cenários.

## 9. Decisões

| Código | Decisão | Recomendação |
| --- | --- | --- |
| D-01 | O que fazer com TJSP e PMESP | Encerrar para o público, com aviso no endereço antigo |
| D-02 | Aprovar a home da seção 3 | Aprovar estrutura e textos |
| D-03 | Quando remover o código estadual | 60 dias depois da entrega 2a: a partir de 26/02/2027 |
| D-04 | Primeiro ramo novo | Justiça do Trabalho |
| D-05 | Ligar o Web Analytics | Sim, já, para medir antes e depois da mudança |

## 10. Riscos

| Risco | Como tratar |
| --- | --- |
| "Todos já podem simular" soar como regra completa | Situação visível em cada linha e no simulador |
| Perder visitas vindas dos guias de TJSP e PMESP | Medir desde já; redirecionamento temporário permite voltar |
| Órgão arquivado reabrir por estado desconhecido | Ordem de publicação da seção 5.2 e teste próprio |
| Mudança de textos alterar cálculo sem querer | Fases 1 e 2 sem tocar em `src/services/agency` |
| Remoção quebrar exportação ou holerite salvo | Separar antes de apagar e comparar em lote |
| Falta de contracheque real do MPU, da Justiça do Trabalho ou da Eleitoral | O simulador continua em beta, com aviso |

## 11. Conferência

**Em todo PR:** `npm run typecheck`, `npm run validate:calculator-modules`, `npm run catalog:validate`, `npm run test:catalog-pipeline`, `npm run validate:content` e `npm run test:all`. Com migration, também `npm run test:clean-install`.

**Testes a adaptar:** `tests/orgCatalogAndCapabilities.test.ts`, `tests/pjuHubAndOrgSwitch.test.ts`, `tests/careerComparison.test.ts`, `scripts/test-catalog-pipeline.mjs`, `scripts/test-tjsp-config.mjs` e `scripts/test-pm-sp-config.mjs`.

**Aceite da mudança pública (fim da fase 2):**

- [ ] Home, rodapé, "Quem somos", guias, tabelas e comparador só tratam de PJU e MPU.
- [ ] As 73 fichas do PJU e do MPU são encontradas na busca e levam a um simulador que abre.
- [ ] Busca por "Escrevente", "Soldado", "INSS" ou "Senado" não oferece simulador.
- [ ] Os endereços da seção 5.3 respondem como previsto, e nenhum item do sitemap dá "não encontrado".
- [ ] JMU, CJF, Regra geral e MPU mantêm os resultados.
- [ ] Home conferida em celular e computador, nos temas claro e escuro, por teclado e leitor de tela.
- [ ] `PROJECT_RULES.md` e `CHANGELOG.md` atualizados.
