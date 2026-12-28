# Pendências de Homologação e Controle de Liberação — PMESP (Entrega 0)

**Commit base:** `e5748dd` (equivalente em motor/configuração a `42d9f074`).  
**Documento de referência:** v3.3 (`Remuneracao_e_Indenizacoes_PMESP_v3.3.docx`, SHA-256 `2AA49FA9F197D20E0C4E59D842EAC1C4AB27B8269959487DFA530610299E29E1`, [Google Docs aba `t.0`](https://docs.google.com/document/d/1H4heihumzO90BVg9hxTvhVMy0_WElEM0zZ8w1s-TuJo/edit?tab=t.0)).  
**Plano diretor:** [PLANO_PM_SP_CORRECOES_MELHORIAS_2026-12-24.md](../PLANO_PM_SP_CORRECOES_MELHORIAS_2026-12-24.md).  
**Plano das pendências (em execução):** [PLANO_PM_SP_PENDENCIAS_2026-12-25.md](../PLANO_PM_SP_PENDENCIAS_2026-12-25.md). Pedidos oficiais: [PEDIDO_INFORMACAO_PMESP.md](PEDIDO_INFORMACAO_PMESP.md).

> **Regra de ouro:** Uma pendência local suspende **apenas** a automação que depende dela. **Nunca** converter `NC` (não confirmado) em zero, falso ou isenção. Manter `abate_teto_activation` desligada até a homologação da Entrega 5.

---

## 1. Controle das 9 pendências obrigatórias do plano

| ID | Pendência | Rubrica / Escopo | Competência afetada | Entrega | Status | Trabalho que pode avançar | Evidência necessária para liberar | Critério objetivo de desbloqueio |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `P-01` | Sexta-parte e insalubridade | `SEXTA_PARTE`, `INSALUBRIDADE` | A partir de `2025-07` | Entrega 1 | **Resolvida em 25/12/2026** (migração `20261225070000`, aplicada em produção) | — | Demonstrativo de 10/2026, com 4 quinquênios: sexta-parte de R$ 1.100,70 (código `010.001`) e de R$ 130,94 sobre a insalubridade (`010.009`). A LC nº 731/1993, art. 3º, III, não cita a insalubridade; a pessoa pode retirar | Cumprido: `tests/pmSpHolerite.test.ts` e vínculo em `/admin/normas` |
| `P-02` | Representação no MPSP | `GRAT_REPRESENTACAO_MPSP` (Res. nº 2.351/2026-PGJ) | A partir de `2026-08` | Entrega 3B | **Resolvida em 25/12/2026** (migração `20261225040000`, aplicada em produção) | Cálculo automático desde 08/2026; antes disso, ou para posto fora do anexo, valor informado | **Lida:** a republicação do DOE de 05/10/2026 traz Tenente-Coronel 67,06, Major 63,85, Capitão 59,97, Subtenente e Sargento 30,12, Cabo e Soldado 27,75, com efeitos desde 01/08/2026. Pedido original: anexo oficial e republicação do DOE de `05/10/2026` confirmando funções, coeficientes (59,97 vs 59,57 UBVs para Capitão) e período de efeitos | Cumprido: vínculo em `/admin/normas` e `tests/pmSpFase2.test.ts` |
| `P-03` | CDA-6 de novembro de 2026 | `GAM_PMSP` (Gratificação por Assistência Militar — Prefeitura SP) | A partir de `2026-11` | Entrega 3B | Bloqueado para `2026-11+`. Fase 2: IRRF retido pela Prefeitura entra como valor informado; sem ele, a folha avisa. Demais incidências `NC` | Competências já confirmadas (`2026-05` em diante até `2026-10`, somente como referência informada) | **Já lido:** [Manual de Rubricas da Prefeitura, 09/2026](https://clic.prefeitura.sp.gov.br/storage/uploads/2026/09/02/Manual%20de%20Rubricas%20-%2009-2026.pdf), rubrica 135: IRRF sim, corte remuneratório municipal sim, RGPS e previdência municipal não. A Prefeitura confirmou a antecipação de 1,48% para 11/2026, mas soma os índices (4,601% + 1,48% = 6,081%), o que põe em dúvida a projeção de R$ 12.618,28. **Falta:** tabela nominal oficial após antecipação da Lei nº 18.463/2026, código de folha municipal e incidências (IRRF, SPPREV, CBPM, teto) | Ficha atualizada em `DICIONARIO_RUBRICAS.json` sem `NC` nas incidências + teste de cálculo sobre o CDA-6 publicado e registro em `/admin/normas` |
| `P-04` | Bancas e comissões examinadoras | `BANCAS_EXAMINADORAS`, `COMISSOES_EXAMINADORAS` | Todas as competências ativas | Entrega 3C | **Parcial** (migração `20261225040000`, aplicada em produção): sem ATS, sexta-parte e incorporação (Decreto nº 38.542/1994, art. 4º) e com IRRF (Lei nº 7.713/1988, art. 3º, § 4º), com aviso. SPPREV, CBPM, 13º, férias e teto seguem `NC` | Fichas e lançamentos distintos das aulas ministradas | Critérios de agrupamento (por designação vs global) e incidências comprovadas por modalidade (13º, férias, SPPREV, CBPM e teto) e prática do IRRF na folha | Testes isolados comprovando que a regra de aulas não se propaga a bancas/comissões + ficha atualizada com dispositivo/código confirmado |
| `P-05` | CBPM no 13º salário | `ADIANT_13_2026`, `DECIMO_TERCEIRO_SALARIO`, `CBPM_ATIVA` | Todas as competências ativas | Entrega 4 | **Regra legal com aviso** (migração `20261225040000`, aplicada em produção): 2% sobre o 13º inteiro no acerto, menos o já descontado; até 2025, em cada parcela. Pode ser retirada em Personalizar cálculo | Referência, avos, adiantamento e reconciliação de previdência/IRRF já implementados na Entrega 4 | Demonstrativo com 13º, ou resposta oficial, que confirme base e momento | Demonstrativo anonimizado de 13º. Já cumpridos: teste de contribuinte e não contribuinte e vínculo em `/admin/normas` |
| `P-06` | Previdência e CBPM no 1/3 de férias | `TERCO_FERIAS`, `SPPREV_ATIVA`, `CBPM_ATIVA` | Todas as competências ativas | Entrega 4 | **Parcial** (migração `20261225070000`, aplicada em produção). Previdência: resolvida, sem desconto (LC nº 1.013/2007, arts. 7º, § 1º, item 8, e 9º; demonstrativo de 10/2026). CBPM: começa sem desconto, com aviso e opção de incluir | — | O Decreto nº 29.439/1988, art. 8º, prevê a CBPM, mas o demonstrativo de 10/2026 paga o terço (R$ 2.873,85) sem ela. Falta o demonstrativo do mês seguinte, que pode trazer o desconto, ou resposta oficial | Demonstrativo do mês das férias ou resposta oficial sobre a CBPM |
| `P-07` | UFESP de 2027 | `DEJEM`, `DIARIA_ALIMENTACAO`, `AUXILIO_ALIMENTACAO`, `DIARIA_VIAGEM_NACIONAL` | `2027-01` a `2027-12` | Entrega 2 | **Resolvida em 25/12/2026** (migração `20261225030000`, aplicada em produção) | — | Comunicado DICAR nº 89/2026, lido no DOE de 18/12/2026: R$ 40,07 de 01/01 a 31/12/2027 | Cumprido: `pending_check` retirado, teste de transição `2026-12` → `2027-01` e vínculo em `/admin/normas` |
| `P-08` | Teto estadual de 2027 | `ABATE_TETO_PMESP` | A partir de `2027-01` | Entrega 5 | Bloqueado (não usar PL nº 964/2026). Desde a Entrega 5, 2027 tem versão própria com `pending_check`: mostra o valor de 2026 e não aplica o abate | Cálculos de períodos homologados (`2025-07` a `2026-12`, em ensaio) | Lei sancionada e publicada fixando o subsídio do Governador de 2027 e efeitos financeiros conferidos (Autógrafo 34.526 não é parâmetro vigente) | Nova versão com `valid_from` e URL da lei publicada em `constitutional_ceiling_subcap` + teste de troca de ano + `/admin/normas` |
| `P-09` | Abate-teto com incidências diferentes | `ABATE_TETO_PMESP` | A partir de `2025-07` (ensaio) | Entrega 5 | Bloqueado (ativação desligada). Enquanto falta o critério, o motor usa a maior retenção e avisa quanto a base pode cair | Composição, teto, excesso e bases simuladas implementados na Entrega 5 | Critério documentado do órgão pagador para distribuir a redução entre rubricas com incidências distintas (ex.: representação sem CBPM) e exemplo conciliado | Teste do caso misto (Coronel + R$ 5.000,00 de representação = R$ 36.375,82, excesso R$ 74,29) com bases auditadas + homologação antes de habilitar `abate_teto_activation` |

### Vínculos em **Normas e vigências** (revisão de 26/12/2026)

Dos 23 vínculos em revisão, 9 passaram a **Implementado** pela migração `20261226100000` (aplicada em produção): tempo de serviço, previdência de 10,5%, subteto de 2025 e de 2026, tabelas de 07/2025 e de 04/2026, carreira, RETP e pro labore. Ficam **A conferir**:

| Norma | Vínculo | Falta |
| --- | --- | --- |
| CE/SP, art. 115, XII | Teto | Critério do `P-09` |
| Decreto nº 42.564/1997 | 1ª parte do 13º até 2025 | Se as variáveis entram |
| LC nº 644/1989, arts. 1º a 3º | Variáveis em ano incompleto | Critério do pagador |
| LC nº 644/1989, art. 4º | Licença por doença em família | Se alcança o militar |
| Decreto nº 64.744/2020 | Diária de alimentação | Mês da UFESP em outro demonstrativo |
| Decreto nº 66.622/2022 | Margem de 15% | Base |
| Decreto nº 69.059/2024 | Reserva designada | Holerite: IRRF e teto |
| LC nº 1.013/2007, arts. 7º e 9º | Base da previdência na ativa | Exclusões da base |
| LC nº 1.013/2007, arts. 8º e 9º | Previdência de inativos | Holerite com os 11% |
| LC nº 1.013/2007, art. 8º, parágrafo único | Acumulação | Em qual holerite o limite é usado |
| LC nº 1.227/2013 | DEJEM | Holerite: IRRF, que o art. 3º afasta e o PUIL 022 admite. Teto |
| LC nº 1.245/2014, art. 2º | Bonificação por Resultados | CBPM e teto |
| LC nº 1.354/2020, art. 28 | Abono de permanência | Teto |
| LC nº 432/1985 | Insalubridade | Fundamento para o militar e ato dos valores |

### Saída do beta

A recomendação do plano exige `P-01`, `P-05`, `P-06` e `P-07` resolvidas. `P-01` e `P-07` estão. Faltam um demonstrativo com 13º (`P-05`) e o de 11/2026 ou resposta oficial (`P-06`, CBPM no terço). Em 26/12/2026, o responsável pelo projeto decidiu manter o beta.

---

## 2. Itens complementares "A conferir" monitorados

| Item | Escopo | Evidência / ação esperada |
| --- | --- | --- |
| Padrão `PM 39` (Subcomandante PM) | `PADRAO_2026_04`, `PRO_LABORE` | Valor nominal `NC` na Lei nº 18.442/2026; manter bloqueado sem presumir `PM 16` ou `PM 40`. |
| Alíquota SPPREV (10,5% vs 11%) e base contributiva | `SPPREV_ATIVA`, `PRO_LABORE`, `HORA_AULA_PM` | **Alíquota conferida:** 10,5% nos demonstrativos de 01 e 10/2026. Falta a base. Conferir LC nº 1.013/2007 vs art. 24-C do DL nº 667/1969 (Lei nº 13.954/2019), Decreto nº 52.860/2008 e modulação do Tema 1177/STF com holerite real. |
| Fundamento e ato da insalubridade para a PM | `INSALUBRIDADE` | Confirmar extensão da LC nº 432/1985 ao militar e ato que fixa R$ 785,67 / R$ 392,81 / R$ 196,38. A LC nº 776/1994, art. 2º, só trata da atividade policial civil. A Indicação nº 131/2026, da Alesp, cita os três valores, mas não é o ato. |
| UFESP de `2025-07` a `2025-12` | `DEJEM`, `DIARIA_ALIMENTACAO` | **Resolvida em 25/12/2026:** Comunicado DICAR nº 88/2024, lido no DOE de 18/12/2024, fixa R$ 37,02 para 2025. |
| Praças especiais e Aluno-Soldado em DEJEM / Diárias | `DEJEM`, `DIARIA_VIAGEM_NACIONAL` | Confirmar enquadramento administrativo após a Lei nº 18.442/2026. |
| Catálogo mestre de códigos de folha (VD) | Todas as rubricas | **Parcial em 26/12/2026.** Lido o [relatório oficial de códigos](https://nova.folhadepagamento.sp.gov.br/folha/nova_folha/legislacao/rel_cod_vd.xls) da Secretaria da Fazenda, versão de 15/06/2018. Confirmadas 18 das 44 rubricas do dicionário. Dos códigos vistos em demonstrativo, `070.184` (previdência), `097.101` e `097.298` não constam: falta uma versão mais nova. Continuam só indicativos: DEJEM (`012.090` ou `014.086`), jeton (`004.030`), abono de permanência (`015.042`, "LC 1249/14 - PM") e 13º (`023.001`). |
| Pistas do relatório de códigos de 2018 | `CBPM_ATIVA`, `TERCO_FERIAS`, `DECIMO_TERCEIRO_SALARIO`, `ABONO_PERMANENCIA` | O relatório tem código de CBPM no 13º (`070.020` e `070.021`), sem dizer se é assistência médica, e não tem CBPM no terço. Tem abono de permanência da PM no mês e no 13º (`015.042` a `015.044`). São pistas, não prova da folha atual: não encerram `P-05` nem `P-06`. |
| Mês da UFESP na diária de alimentação | `DIARIA_ALIMENTACAO` | O Decreto nº 64.744/2020, art. 2º, não diz o mês. Um demonstrativo usa o mês do serviço; confirmar em outro, de preferência na virada de ano. |
| Pensão alimentícia sobre 13º e férias | `PENSAO_ALIMENTICIA`, `DECIMO_TERCEIRO_SALARIO`, `TERCO_FERIAS` | **Férias: conferida** no demonstrativo de 10/2026. A pensão alcança o terço e a dedução entra no IRRF do mês. Falta demonstrativo com 13º. Por valor fixo, não é calculada nessas parcelas, e a folha avisa. |
| Truncamento de centavos | `ATS_QUINQUENIO`, `SEXTA_PARTE`, `CBPM_ATIVA`, `PENSAO_ALIMENTICIA` | **Resolvida em 25/12/2026.** Os demonstrativos de 01 e 10/2026 truncam essas quatro rubricas; a simulação faz o mesmo. |
| Um centavo no IRRF | `irrf` | Em 10/2026 a conta exata é R$ 314,825 e a folha pagou R$ 314,82; a simulação dá R$ 314,83. Em 01/2026 a folha não truncou o IRRF. Falta entender o critério. |
| Política de fechamento de arredondamento do pagador | `DEJEM`, `HORA_AULA_PM`, `GAM_PMSP` | Confirmar em demonstrativo se a folha fecha por turno/aula (ex.: R$ 3.688,30 / R$ 791,20) ou no total do período (ex.: R$ 3.688,32 / R$ 791,16). |
| Previdência na 1ª parte do 13º desde 2026 | `ADIANT_13_2026` | Demonstrativo de 1ª parte paga em 2026. O Decreto nº 70.310/2025 prevê os descontos em dezembro; o Decreto nº 42.564/1997, revogado, mandava descontar em cada parcela. |
| Variáveis do 13º em ano incompleto | `DECIMO_TERCEIRO_SALARIO` | Critério do pagador: divisor, comparação com o último mês e mês parcial. A simulação usa a média ÷ 12, sem comparação. |
| Variáveis na 1ª parte paga até 2025 | `ADIANT_13_2026` (série anterior) | O Decreto nº 42.564/1997 falava em remuneração do mês anterior, sem separar as variáveis. |
| Licença do art. 4º da LC nº 644/1989 | `DECIMO_TERCEIRO_SALARIO` | Confirmar se alcança o militar. Não calculada. |
| Fracionamento das férias | `TERCO_FERIAS` | Regra do militar para dividir o período. A simulação aceita de 1 a 30 dias. |
| Enquadramento no teto | `DEJEM`, `ATIVIDADE_DELEGADA`, `GAM_PMSP`, `BANCAS_EXAMINADORAS`, `COMISSOES_EXAMINADORAS`, `BONIFICACAO_RESULTADOS`, `RUBRICAS_AVULSAS_MILITARES`, 13º e terço | Norma ou demonstrativo de quem recebe acima do teto. Até lá, ficam fora da soma, com aviso; 13º e terço são apurados à parte. |
| IRRF: base da folha mensal federal | `irrf` (órgãos federais) | Na faixa máxima sem redutor, a base da folha mensal não é arredondada antes da conta, ao contrário do 13º e das férias. Arredondá-la mudaria R$ 0,01, para mais ou para menos, em 3.896 de 76.752 folhas simuladas (5,1%). Falta holerite federal que mostre a prática. O meio centavo e os meses fracionários foram corrigidos em 26/12/2026. |
| Base da pensão alimentícia por percentual | `PENSAO_ALIMENTICIA` | **Padrão mudado em 25/12/2026.** Os demonstrativos de 01 e 10/2026 calculam 30% depois de SPPREV e CBPM, sem descontar o IRRF e sem a diária de alimentação. A base depende da decisão judicial e segue ajustável. |
| Substituição | `SUBSTITUICAO_PM` | Divisor do dia (a simulação usa 30), previdência e se o pro labore próprio continua. |
| Licença-prêmio em dinheiro | `LICENCA_PREMIO_PECUNIA` | Parcelas que formam a remuneração do mês e ausência de IRRF e CBPM. |
| IRRF da ajuda de custo | `AJUDA_CUSTO_PM` | Tratamento da folha para remoção e para estância. |
| Incidências do jeton | `JETON` | Previdência, CBPM, 13º, férias e teto. A simulação só aplica o IRRF, com aviso. |
| Abono de permanência | `ABONO_PERMANENCIA` | Holerite de quem recebe: valor, reflexos no 13º e no terço, CBPM e teto. A tese do TJSP, lida no site do tribunal, trata de servidores estaduais e não cita militares. |
| Viagem internacional | `VIAGEM_INTERNACIONAL` | Ato com os valores e a forma de pagamento. A simulação usa o valor informado. |
| Margem consignável | Indicador, sem rubrica | Parcelas que entram na base e leitura dos 15% do cartão de benefício (Resolução SFP nº 36/2022). Basta um extrato do sistema de consignação, sem dados pessoais. |
| Previdência de inativos e pensionistas | `SPPREV_INATIVOS_PENSIONISTAS` | Holerite de reserva, reforma ou pensão acima do teto do INSS. A LC nº 1.013/2007, art. 8º, fala em 11% do excedente; a folha da ativa usa 10,5%. |
| Proventos e 13º da inatividade | `PROVENTOS_INATIVIDADE` | O mesmo holerite: parcelas mantidas, sexta-parte sobre a insalubridade, CBPM e 13º no ano da passagem para a inatividade. |
| Reserva designada | `RESERVA_DESIGNADA` | Holerite de designado: IRRF da diária e do 1/3, enquadramento no teto e forma de pagar o mês de férias. |
| Limite único de quem acumula benefícios | `SPPREV_INATIVOS_PENSIONISTAS` | Em qual holerite a SPPREV aplica a parte sem contribuição e se o benefício do INSS entra na soma. |
| Teto do INSS de 2027 | `PROVENTOS_INATIVIDADE`, `PENSAO_MILITAR`, `SPPREV_INATIVOS_PENSIONISTAS`, `REDUTOR_ACUMULACAO_PENSAO` | Portaria do teto de 2027, em `global_config.rgps_tables`. Até lá, a folha de inativos e pensionistas de 2027 usa o teto de 2026, e o resultado diz isso. O salário mínimo de 2027 já está cadastrado (migração `20261226110000`, aplicada em produção). |
| Itens fora do cálculo | Auxílio-reclusão, rateio da pensão e mais de dois benefícios | O auxílio-reclusão fica sem cálculo automático, porque o critério de renda não está confirmado. |

---

## 3. Checklist obrigatório da regra de liberação por PR

Todo PR de implementação da PMESP deve responder expressamente:

- [ ] **Rubrica / escopo:** IDs exatos afetados (`DICIONARIO_RUBRICAS.json` / módulo).
- [ ] **Período / competência:** `valid_from` e `valid_to` cobertos e eventuais lacunas preservadas como `NC` / `A conferir`.
- [ ] **Evidência normativa ou empírica:** ato, dispositivo, URL oficial, registro em `/admin/normas` e/ou demonstrativo anonimizado.
- [ ] **Impacto no líquido:** variação medida em reais (ou **R$ 0,00** quando sem impacto em produção).
- [ ] **Responsável pela conferência:** revisão técnica/especializada registrada.
- [ ] **Teste de desbloqueio:** comandos executados (`typecheck`, `validate:calculator-modules`, `catalog:validate`, `test:pm-sp`, `test:military`, `test:abate-teto`, `test:normative-catalog`, `audit`, `build`) e checagem **Padrão dos módulos da calculadora** verde no commit do PR.
