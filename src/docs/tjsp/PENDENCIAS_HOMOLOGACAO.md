# Pendências de homologação e liberação: TJSP (fase 1, entrega 1b)

**Commit base:** `dd3b422`.  
**Conferido em:** 27/12/2026.  
**Plano diretor:** [PLANO_TJSP_2026-12-26.md](../PLANO_TJSP_2026-12-26.md), seção 12.  
**Matriz:** [MATRIZ_INCIDENCIAS.md](MATRIZ_INCIDENCIAS.md). **Fontes:** [FONTES_NORMATIVAS.md](FONTES_NORMATIVAS.md). **Pedido oficial:** [PEDIDO_INFORMACAO_TJSP.md](PEDIDO_INFORMACAO_TJSP.md).

> **Regra de ouro:** o padrão vale até chegar a evidência. Pendência nunca vira zero nem isenção. Todo aviso aparece no card e no resultado; o que altera o valor marca a memória como não definitiva, sem rótulo na tela. O abate-teto fica desligado.

## 1. Pendências

Os códigos `T-01` a `T-19` são os do plano. `T-20` é nova nesta entrega, `T-21` veio na 7a e `T-22`, na 7c. `T-23` a `T-31` vieram da revisão independente (11d), e a `T-32`, da 11e; a correspondência com as lacunas está em [DIVERGENCIAS.md](revisao/DIVERGENCIAS.md), seção 10.

| Código | Ponto | Padrão adotado | Aviso na tela | Evidência que libera | O que muda depois |
| --- | --- | --- | --- | --- | --- |
| `T-01` | AQ de quem está acima do grau A | Grau A, com opção pelo grau atual. Vale também para a diferença de comissão e de substituição. No 5R com graduação: 508,69 ou 556,87 | “AQ estimado pelo grau inicial. Confira a rubrica 009.825.” | Holerite de Escrevente acima do A com AQ, ou resposta do TJSP | `grade_reference` |
| `T-02` | RETEJ na base do AQ | Incluir, com opção de retirar. No 7A: 1.027,60 ou 944,48 | “AQ estimado com a RETEJ na base.” | Holerite de Oficial com AQ | `includes_retej` |
| `T-03` | SPPREV sobre o AQ | Incidir no AQ permanente, com campo para decisão judicial. Ver a seção 2 | “O comunicado da base previdenciária não cita o AQ pelo nome.” | Resposta do TJSP ou holerite | Incidência do AQ |
| `T-04` | Arredondamento | GJ e parcela fixa truncadas; RETEJ e demais rubricas arredondadas | “Pode haver diferença de centavos.” | Dois ou três holerites | `cents_rounding`, por rubrica |
| `T-05` | Padrões dos graus B a Q | **Resolvida na entrega 1a:** 702 totais do Anexo 03a recompostos | Nenhum | Cumprida: `scripts/check-tjsp-tables.mjs` | Só a transcrição |
| `T-06` | Diárias e margem consignável | Diária por valor informado. Margem fora da primeira versão | “Informe o valor pago. O TJSP não divulgou tabela confirmada.” | Ato do TJSP | Card com cálculo |
| `T-07` | Abate-teto | Desligado. Só prévia | “O valor passa do limite. O corte não foi aplicado.” | Homologação, verbas ainda pendentes (A-13) e leitura da transição da EC 135/2024 | `abate_teto_activation` e `abate_teto_rules` |
| `T-08` | Parcela fixa e diferença de gabinete | Fixa da tabela geral como permanente. Excedente de gabinete como não incorporado, com opção na SPPREV | “Parcela sem fundamento confirmado. Fecha com a tabela oficial.” | Ato que institui a parcela e holerite de gabinete | Rótulo, natureza e base |
| `T-09` | IAMSPE e SPPREV sobre saúde e creche | Não incidem | “O auxílio-saúde não foi incluído na base do IAMSPE. Confira o holerite.” | Qualquer holerite com auxílio-saúde | Base do IAMSPE |
| `T-10` | Quinquênio e sexta-parte sobre o AQ | Incluir, com opção de retirar | “A folha inclui o AQ por orientação administrativa. A lei diz que nenhuma vantagem incide sobre ele.” | Comunicado 94/2024 na origem e holerite | Base dos adicionais |
| `T-11` | Comissionado, substituição e opção | Total da classe, separado em parte do cargo efetivo e diferença. AQ sobre as duas partes. Salário base comparado em separado, com piso zero e sem os décimos. GJ menor e RETEJ entram na comparação do total. Na designação em substituição, a diferença entra nos quinquênios e na sexta-parte; na eventual, não | “A divisão entre as parcelas é estimada.” Avisos próprios para substituição eventual, GJ menor, RETEJ e décimos | Holerite de comissionado com AQ, de Oficial de Justiça em comissão, de substituição designada e de eventual | Natureza e base |
| `T-12` | Insalubridade | Fora do quinquênio; fora da SPPREV, salvo opção da pessoa; dentro do IAMSPE e do IRRF. Valor da tabela estadual | “A contribuição sobre a insalubridade é discutida. Confira o holerite.” | Ato com os valores no TJSP, holerite ou laudo | Incidência e valor |
| `T-13` | Base do 13º e do terço | AQ e parcelas da tabela incluídos; terço sem SPPREV. A antecipação do 13º inclui a diferença de comissão | “Confira a composição em Personalizar.” Aviso próprio na antecipação com parcela não incorporada | Demonstrativo de 13º e de férias | Padrão de cada item |
| `T-14` | GDAC, Pesquisador, Estenotipista e representação | As três primeiras entram nos quinquênios e na sexta-parte, por lei. A representação não entra, salvo a já incorporada, que tem rubrica própria. Na SPPREV, só por opção da pessoa, menos a representação incorporada, que entra sempre. **AQ sem padrão** (seção 2) | “Reflexos estimados.” | Holerite de cada caso | Incidências |
| `T-15` | Tabelas de 2027 | Mês não oferecido enquanto faltar tabela | “Aguardando a tabela oficial de 2027.” | Portarias de janeiro/2027 | Novas versões |
| `T-16` | Regime complementar | A pessoa informa se está limitada ao teto | “O ingresso até 23/06/2014 e a continuidade de vínculo mudam a resposta.” | A Instrução SP-PREVCOM/TJ 01/2017 já foi lida (E03). O texto de ajuda está em [Remuneração de servidor civil estadual](../regras/REMUNERACAO_CIVIL_ESTADUAL.md) e está na tela desde a entrega 5a | Texto de ajuda |
| `T-17` | Abono no 13º, no terço e no teto | Fora do 13º e do terço, com opção de incluir. Pendente no teto | “Há decisões que mandam incluir.” | Ato do TJSP ou decisão do servidor | Padrão da composição |
| `T-18` | Licença-prêmio e férias em dinheiro | Dias informados × remuneração ÷ 30, ou valor informado. Sem IRRF quando não gozada por necessidade do serviço. Sem IAMSPE, com aviso | “O pagamento depende de programa e saldo.” | Comunicado do programa, súmulas 125 e 136 do STJ e holerite | Base e limites |
| `T-19` | IRRF das diligências | Ressarcimento, sem IRRF, fora da folha | “O ressarcimento não entra no salário.” | Informe de rendimentos do Oficial | Tratamento fiscal |
| `T-20` | IRRF sobre auxílios pagos em dinheiro | Sem IRRF, como o plano e o estudo | “Auxílios tratados como indenização, sem imposto.” | Ato que trate o pagamento em dinheiro, ou informe de rendimentos | Incidência dos auxílios |
| `T-21` | SP-PREVCOM sobre o 13º | Incide, com opção de retirar. A Lei 14.653/2011, art. 29, não cita o 13º na remuneração nem nas exclusões | “A lei não diz se a SP-PREVCOM incide sobre o 13º. Confira o demonstrativo.” | Regulamento do plano ou demonstrativo do 13º | `thirteenth.complementary_pension` |
| `T-22` | Base da pensão alimentícia por percentual | Créditos do mês menos SPPREV ou INSS e IRRF. IAMSPE e SP-PREVCOM não abatem. Tudo com opção de trocar | “Confira na decisão ou no acordo o que entra na base da pensão.” | Decisão ou acordo da pessoa. O padrão pode mudar com holerite de quem paga pensão | `alimony.versions[].included_default` |
| `T-23` | Graduação do Oficial de Justiça que entrou antes da exigência de curso superior | Gera AQ, se a pessoa disser que entrou antes. A exigência da LC 1.273/2015 vale desde 18/09/2018 (art. 4º). Entre 23/01/2006 e essa data, a Lei 12.237/2006 já pedia nível superior (nota abaixo) | “A lei não diz se ela gera AQ nesse caso. Confira o contracheque.” | Holerite de Oficial antigo com graduação, ou orientação da SGP. Para ingresso de 2006 a 2018, também o edital do concurso | `position_fields.oficial_de_justica.prior_requirement` |
| `T-24` | Graduação em cargo sem lei de escolaridade localizada: Auxiliar de Administração Pública e Auxiliar Judiciário Chefe, Encarregado e Encarregado Técnico | Gera AQ | “A escolaridade exigida neste cargo não está confirmada.” | Lei do cargo ou edital | `required_education` |
| `T-25` | Abono de permanência sobre a SPPREV do 13º | Não paga, com opção de incluir. No Advogado do T15: 4.089,86 a menos no 13º | “A lei não diz se ele cobre essa contribuição.” | Demonstrativo de 13º de quem recebe abono | Opção `abono_sobre_13` marcada por padrão |
| `T-26` | Imposto do terço de férias | Em separado do mês | Nenhum próprio | Demonstrativo de férias | Base do IRRF do terço |
| `T-27` | Abono de permanência em cargo em extinção: Auxiliar de Administração Pública, Executivo Público, Auxiliar de Saúde, Enfermeiro e Médico | Paga | “Este cargo está em extinção. A lei nega o abono nesse caso.” | Situação da ADI 2302728-33.2025.8.26.0000, ato do TJSP ou holerite | `extinction_source` e `restricted_position_ids` |
| `T-28` | Antecipação do 13º de quem entrou no ano | 50%, sem proporção. O acerto compensa | “A conta paga 50%, sem proporção pelos meses.” | Demonstrativo da antecipação | Conta da antecipação |
| `T-29` | Acréscimo de 50% do auxílio-saúde por deficiência ou doença grave | Fora da conta. A Portaria 10.855/2026 não o cita | “O acréscimo não entra na conta.”, na ajuda do cartão | Ato do TJSP ou holerite depois de 07/2026 | Campo e valor em `benefits.health` |
| `T-30` | Creche-escola e auxílio por deficiência para o mesmo filho | Soma os dois, conforme a quantidade informada | Nenhum próprio | Ato do TJSP | Conta dos auxílios |
| `T-31` | Desconto simplificado no IRRF separado do 13º e do terço | Vale a opção mais vantajosa, como no mês | Nenhum próprio | Demonstrativo do 13º ou de férias | Módulo do IRRF dos eventos |
| `T-32` | Diligências: mandados gratuitos a distância (uma cota por lote de 10), plantão, acumulação e agrupamento por endereço | Fora da conta. A pessoa informa as cotas já contadas ou o valor pago. Não muda o líquido da folha | “Não entram na conta” no quadro das diligências (`diligencias_nao_calculadas`) | Nenhuma: a regra está nas Normas de Serviço, arts. 1.036, 1.037, 1.052 e 1.053. Falta fazer a conta. A fração do lote de 10 pede mapa ou orientação | Campos novos nas diligências |

**T-23, ingresso entre 23/01/2006 e 17/09/2018.** A [Lei nº 12.237/2006](https://www.al.sp.gov.br/repositorio/legislacao/lei/2006/lei-12237-23.01.2006.html), art. 1º, já exigia diploma de nível superior do Oficial de Justiça, ao mudar o art. 2º, I, da Lei nº 9.884/1967. A LC nº 1.273/2015, art. 4º, a revogou com efeito em 18/09/2018. Lida na Alesp em 27/12/2026.

- **O que falta saber:** o que os editais desse período exigiam. Se pediam curso superior, a graduação era requisito do cargo e não gera AQ.
- **Hoje:** a conta não muda pela data. A tela pede que a pessoa confira o edital e vale a resposta dela.
- **Na 11e:** a ficha da lei entrou em `/admin/normas` pela migration `20261229110000`, *A conferir*, com a revogação pela LC nº 1.273/2015.

A `T-26`, a `T-30` e a `T-31` ainda não têm aviso próprio. Enquanto a `T-04` estiver aberta, a memória já sai como não definitiva.

## 2. Pontos abertos pelas leituras das entregas 1a e 1b

| Ref. | Achado | Pendência | Precisa de decisão |
| --- | --- | --- | --- |
| A-1 | O art. 37-A, § 4º, da LC 1.111 diz que o AQ não se incorpora, e a LC 1.012, art. 8º, § 1º, item 8, exclui da base as vantagens não incorporáveis instituídas em lei. O padrão aprovado (incidir) fica; a leitura contrária tem apoio legal. Sem SPPREV sobre o AQ, o líquido sobe (no estudo, R$ 51,63 no Escrevente 5A com graduação) | `T-03` | Pode esperar a resposta do TJSP. Na 6a o padrão ficou, com aviso no cartão e opção para decisão judicial |
| A-2 | O plano não diz se o AQ incide sobre GDAC, Pesquisador, Estenotipista, representação e diferença de substituição | `T-14`, `T-11` | Na 6a, sem padrão: a tela pergunta à pessoa, e o motor recusa sem resposta. Falta holerite ou ato |
| A-3 | Na 11d, a pessoa pode informar o valor do contracheque; em branco, vale 100% do 1-A, com aviso. As Portarias 10.579 e 10.592/2025 não fixam o percentual da representação. O Relatório de Gestão dá 100% do 1-A; a cópia do Comunicado 94/2024 traz R$ 680,65 (70% do 1-A) para as equipes das UPJs | `T-14` | Pedido ao TJSP |
| A-4 | Nas tabelas da área da saúde a parcela fixa é R$ 392,81, valor igual ao da insalubridade média. Não somar insalubridade de novo sem confirmação | `T-08`, `T-12` | Na 6a, o motor só soma as duas com a confirmação da pessoa |
| A-5 | A LC 644, art. 1º, § 2º, confirma a média de 1/12 no 13º para representação, substituição e insalubridade | Nenhuma | Não |
| A-6 | Nenhum ato lido diz como a folha paga o quinquênio que se completa no meio do mês | Nenhuma | Na 6a, ele entra no mês seguinte, com aviso. Falta holerite do mês do aniversário |
| A-7 | Nenhum ato lido diz o que a folha paga ao nomeado que opta pelo cargo efetivo (LC 1.111, art. 6º) além da tabela desse cargo | `T-11` | Na 6b, a conta paga só o cargo efetivo, com aviso. Falta holerite de quem optou |
| A-8 | O Regulamento Interno (arts. 48 a 57) não diz o divisor da substituição, como contar mês de 31 dias, em que nível pagar nem se a GDAC e a representação param nesses dias. Também não diz se a eventual entra nos quinquênios e na sexta-parte. A lista de cargos do art. 5º da LC 1.111 não está na configuração | `T-11` | Na 6c, a conta usa o divisor cadastrado (30), o nível escolhido e mantém as gratificações, com aviso. Na 11d, a tela pergunta se é designação ou eventual. Falta holerite de substituição |
| A-9 | A LC 644, art. 1º, § 2º, manda atualizar a média para os valores de dezembro, mas nenhum ato lido diz como a folha atualiza a substituição paga por dia | `T-11` | Na 7a, a média usa o total recebido no ano, com aviso. Falta demonstrativo do 13º de quem substituiu |
| A-10 | Nenhum ato lido diz como a folha mostra o INSS sobre o terço de quem está só em comissão | Nenhuma | Na 7b, a conta soma o terço à base do mês, com um só teto, e cobra a diferença no terço, com aviso. Falta demonstrativo de férias |
| A-11 | Nenhum ato lido diz como a folha tributa a licença-prêmio e as férias em dinheiro quando o gozo não foi negado por necessidade do serviço | `T-18` | Na 7c, a verba soma com o mês e paga só a diferença do imposto, com aviso. Falta demonstrativo |
| A-12 | O Decreto 70.310/2025 manda fazer os descontos legais no acerto do 13º, mas não cita a pensão alimentícia na antecipação | Nenhuma | Na 7c, a antecipação sai sem pensão, e a pessoa informa o que já foi descontado, com aviso. Falta demonstrativo |
| A-13 | A Resolução CNJ 14/2006 (L21) classifica quase todas as verbas do teto. Não cita o auxílio a filho com deficiência nem as diligências, e exige que a verba indenizatória esteja prevista em lei. O art. 1º hoje fala dos servidores da União, e o parágrafo dos Tribunais de Justiça perdeu a eficácia; a ementa e o art. 5º alcançam os Estados | `T-07`, `T-17` | Na 9, as verbas citadas no art. 4º ficam fora da soma, a conferir. O abono segue pendente, pela T-17, embora o art. 4º, IV, o exclua. As não citadas ficam pendentes, com aviso. Falta ato ou resposta do TJSP |

## 3. Itens “A conferir” monitorados

| Item | Evidência esperada |
| --- | --- |
| Comunicado SGP 94/2024 (T24) | Original no portal do TJSP |
| Tutorial da SGP e códigos de folha (T25) | Original no portal do TJSP |
| Valores de insalubridade (E05) | Ato oficial com os três graus |
| Subsídio do STF (E06) e tabela do IRRF de `global_config` | Releitura pendente: o Planalto não respondeu na fase 4 |
| Transição da EC 135/2024 para parcelas indenizatórias | Texto da emenda |

## 4. Liberação

| Status | Critérios |
| --- | --- |
| `coming_soon` | Ficha válida, migrations testadas em banco limpo e aplicadas com autorização. O simulador não abre |
| `beta` | Fases 1 a 11 na `main`; `test:all` e `build` passando; todos os totais oficiais recompostos; casos de [CENARIOS_REFERENCIA.json](CENARIOS_REFERENCIA.json) exatos; pendências visíveis; um holerite real conferido (D-09); tela conferida no computador e no celular; autorização do responsável |
| `active` | Holerites de Escrevente acima do grau A com AQ e de Oficial de Justiça com AQ conferidos em centavos; mais um de comissionado; `T-01`, `T-02`, `T-03`, `T-04` e `T-08` a `T-11` resolvidas; valores das portarias lidos na origem; nenhuma pendência que mude o líquido do caso comum; um ciclo de folha sem divergência aberta; autorização do responsável |

**Situação em 27/12/2026:** `beta` publicado, com autorização do responsável, sem o holerite real (D-09, alternativa), com aviso mais forte. A conferência em centavos continua pendente e é exigida para `active`.

O abate-teto tem ativação própria. Os holerites entram no projeto **sem nome, CPF, matrícula ou dados bancários**.
