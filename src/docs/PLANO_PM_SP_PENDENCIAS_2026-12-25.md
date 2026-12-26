# Plano: resolver as pendências da calculadora da PMESP

25/12/2026. **Situação:** aprovado em 25/12/2026. Fases 0 e 1 concluídas no que não depende do usuário. Fase 2 publicada, com a migração aplicada em produção. Fase 3, grupo 1 (substituição, ajuda de custo e licença-prêmio em dinheiro), publicada, com a migração aplicada em produção. Fase 3, grupo 2 (jeton, abono de permanência, viagem internacional, margem consignável e aviso de promoção a Cabo), publicada, com a migração aplicada em produção. Fase 4, grupo 1 (reserva, reforma e pensão), publicada, com a migração aplicada em produção. Fase 4, grupo 2 (reserva designada, acumulação e benefícios à parte), publicada, com a migração aplicada em produção. Fase 5: vínculos, dicionário e matriz revisados, com a migração aplicada em produção; códigos de folha conferidos no relatório oficial de 2018, em 18 rubricas; faltam uma versão mais nova desse relatório e o `P-09`. O beta fica mantido, por decisão de 26/12/2026.

| Item | Situação em 25/12/2026 |
| --- | --- |
| UFESP de 2025, 2026 e 2027 (`P-07`) | Conferida no Diário Oficial. Migração aplicada em produção |
| Coeficientes do MPSP (`P-02`) | Cálculo automático desde 08/2026 |
| CBPM no 13º (`P-05`) | Calculada pela norma, com aviso e opção de retirar |
| Terço de férias (`P-06`) | Previdência fora, confirmada. CBPM fora por padrão, com aviso, conforme demonstrativo de 10/2026 |
| Bancas e comissões (`P-04`) | No IRRF, sem reflexos. SPPREV, CBPM, 13º, férias e teto a confirmar |
| Truncamento | Adotado: dois demonstrativos com o mesmo padrão |
| PM 39, ano incompleto e fracionamento | Dependem da resposta oficial |
| IRRF federal (centavos residuais) | PR separado, com aprovação do impacto |
| Incidências municipais da GAM (`P-03`) | IRRF da Prefeitura por valor informado. Falta a tabela de 11/2026 |
| Teto de 2027 (`P-08`) | Sem lei publicada até o Diário Oficial de 23/12/2026 |
| Pedidos de acesso à informação | Texto pronto, a enviar pelo usuário |
| Holerite de 20 anos ou mais (`P-01`) | Recebido (10/2026): a sexta-parte inclui a insalubridade. Pendência encerrada |
| Códigos de folha e Tema 163/STF | Sites recusam o acesso automatizado |

**Origem dos dados:** a seção "O que a leitura das normas já resolve" foi conferida nos textos da Alesp. As regras e os valores das Fases 3 e 4, e o tratamento do 13º até 2025, vêm do documento de referência v3.3 ou do cadastro atual. Eles precisam ser conferidos no ato oficial antes de virar cálculo.

## Contexto

A calculadora da PMESP está em beta, com o abate-teto desligado e as migrações aplicadas. Restam 9 pendências oficiais (`P-01` a `P-09`), cerca de 20 itens a conferir em `src/docs/pm-sp/PENDENCIAS_HOMOLOGACAO.md`, 24 vínculos em revisão em **Normas e vigências** e um grupo de verbas não calculadas. O objetivo é dar a cada uma um destino e deixar o simulador pronto para sair do beta.

**Nem tudo se resolve com código.** Cada pendência termina de um destes modos:

- **Resolvida:** norma ou holerite confirma a regra.
- **Regra legal com aviso:** calcula conforme a norma e avisa que falta a prática da folha.
- **Limite permanente:** não há fonte pública. A pessoa informa o valor, e a tela diz isso.

## Decisões já tomadas

| Tema | Decisão |
| --- | --- |
| Escopo | Tudo no mesmo ciclo, inclusive inativos, pensão e verbas novas |
| CBPM no 13º | Descontar conforme a lei, com aviso e opção de desmarcar |
| Insalubridade na sexta-parte | Continua incluída até haver holerite |
| Holerite disponível | Só o de 20 anos ou mais. O restante depende de norma ou de resposta oficial |

## O que a leitura das normas já resolve

Conferido na Alesp ao preparar este plano (o valor da SPPREV vem do demonstrativo de 01/2026 usado nos testes):

| Pendência | Achado | Efeito |
| --- | --- | --- |
| P-05 | LC 644/1989, art. 10: há desconto da CBPM no 13º. Decreto 70.310/2025, art. 1º, II: descontos legais na parcela de dezembro. Lei 452/1974, art. 31: 2% | Descontar no acerto |
| P-06, previdência | LC 1.013/2007, art. 7º, § 1º, item 8, exclui vantagem não incorporável, e o art. 9º só inclui o 13º | Fundamento para manter sem desconto. Falta ler o Tema 163/STF |
| P-06, CBPM | Decreto 29.439/1988, art. 8º, prevê contribuição à Cruz Azul sobre o terço | Mesma solução do P-05, com aviso |
| P-04 | Decreto 38.542/1994, art. 4º: a retribuição não se incorpora e nenhuma vantagem incide sobre ela | Fecha ATS, sexta-parte e incorporação como "não" |
| Alíquota da SPPREV | O holerite de 01/2026 traz R$ 684,63 sobre R$ 6.520,33: 10,5%, com insalubridade na base | Prática confirmada. A divergência com os 11% da LC 1.013 fica registrada |
| Pro labore na SPPREV | Decreto 52.860/2008, art. 4º, §§ 1º e 2º: fora da base, salvo opção | Fundamento para a pergunta que já existe na tela |
| Licença do art. 4º da LC 644 | Trata da licença do art. 199 da Lei 10.261/1968, estatuto civil | Conferir se alcança o militar. Sem isso, limite permanente |
| Insalubridade | A LC 432/1985, art. 3º, fixa R$ 497,60 em 2012, com reajuste anual pelo IPC-FIPE até 2021 | Refazer a conta até R$ 785,67 / 392,81 / 196,38 |

## Fase 0 · Evidências (começa já)

1. **Rede.** Liberar no ambiente `doe.sp.gov.br`, `biblioteca.mpsp.mp.br`, `clic.prefeitura.sp.gov.br`, `vclipping.planejamento.sp.gov.br` e `www.sggd.sp.gov.br`, hoje bloqueados. Um cartão de aprovação aparecerá para você. `legislacao.fazenda.sp.gov.br` já é permitido, mas não respondeu: tentar de novo.
2. **Conferir no ato oficial:**
   - Comunicados DICAR 89/2026 (`P-07`), 88/2025 e 88/2024.
   - Resolução 2.351/2026-PGJ e a republicação de 05/10/2026 (`P-02`).
   - Tabela do CDA-6 de 11/2026 e manual de rubricas da Prefeitura (`P-03`).
   - Catálogo de códigos de folha da SGGD e valor do PM 39.
   - Tema 163/STF, Decreto 50.083/2005 e série do IPC-FIPE.
3. **Holerite de 20 anos ou mais (você).** Enviar sem nome, CPF, RE, conta e unidade. Precisa mostrar padrão, RETP, insalubridade, quinquênio, sexta-parte, SPPREV, CBPM e IRRF. Só os valores entram no repositório.
4. **Pedido de acesso à informação (texto meu, envio seu).** Substitui os holerites que faltam. Perguntas à PMESP e à Fazenda:
   - CBPM e previdência no 13º (1ª parte e dezembro) e no terço.
   - Divisor e mês parcial do 13º em ano incompleto.
   - Rateio do abate-teto entre parcelas com descontos diferentes.
   - Verbas que entram no teto.
   - Arredondamento ou truncamento e fechamento de DEJEM e aulas.
   - Mês da UFESP na alimentação.
   - Fracionamento de férias, incidências de bancas e comissões, valor do PM 39.
   - Enquadramento de Aluno-Soldado e praças especiais.

**Saída:** cada item com fonte lida, pergunta enviada ou marca de limite permanente.

## Fase 1 · Virada de 2027 e registros

- **UFESP (`P-07` e 2025):** com o ato lido, nova migração retira `pending_check` das versões de 2025 e 2027 em `reference_unit`. Meta: antes de 01/01/2027. Sem o ato, o valor segue com aviso.
- **Teto (`P-08`):** acompanhar a sanção do PL 964/2026. Publicada a lei, criar a versão em `constitutional_ceiling_subcap`. O autógrafo não serve de fonte.
- **Registros desatualizados:** `FONTES_NORMATIVAS.md` (a migração da Entrega 5 já está em produção) e `PENDENCIAS_HOMOLOGACAO.md` (a pensão por percentual já alcança 13º e férias).

## Fase 2 · Pendências da folha da ativa

Antes, extrair partes de `militaryPayroll.ts` (450 linhas, no limite) e de `src/types/militaryPayroll.ts` (439), sem mudar resultado.

| ID | Mudança | Onde |
| --- | --- | --- |
| P-05 | CBPM de 2% no acerto, sobre o 13º inteiro. Até 2025, em cada parcela (Decreto 42.564/1997, art. 3º). Sem dedução no IRRF. Segue a opção de contribuinte e pode ser desmarcada só no 13º | `militaryThirteenth.ts`, regra `thirteenth` |
| P-06 | Previdência fora, com o fundamento. CBPM de 2% com aviso, depois de confirmar que os Títulos II e III da Lei 452 alcançam a assistência médica | `militaryVacation.ts`, regra `vacation` |
| P-04 | ATS, sexta-parte e incorporação passam a "não". Bancas e comissões entram no IRRF, com aviso (Lei 7.713/1988, art. 3º, § 4º). SPPREV, CBPM, 13º e teto seguem a confirmar | `militaryTeachingAndExams.ts` |
| P-03 | CDA-6 de 11/2026 após ler a tabela. IRRF retido pela Prefeitura como valor informado, como já ocorre na Atividade Delegada | `militaryRepresentation.ts` |
| P-02 | Ativar a tabela do MPSP desde 08/2026 após ler o anexo. Sem ele, mantém valor informado | `militaryRepresentation.ts` |
| P-01 | O holerite decide `sixth_includes_hazard`. Um caso só não prova a prática geral: se contrariar o padrão atual, trago o resultado antes de mudar | regra `service_time` |
| P-09 | Sem resposta oficial, mantém a maior retenção e o aviso | `militaryCeiling.ts` |

**Demais itens**

- **Truncamento de quinquênio e CBPM:** se o segundo holerite repetir o padrão, adotar por configuração. O líquido não pode divergir do pago.
- **Representação na ALESP, TJSP, TJM e Casa Militar:** opção por órgão, com valor informado.
- **PM 39, 13º em ano incompleto, fracionamento e escalas internas:** aplicar a resposta oficial ou registrar limite permanente.
- **IRRF federal (centavos residuais):** impacto medido e correção aprovada em 26/12/2026: meio centavo na faixa máxima e meses fracionários. Arredondar a base da folha mensal antes da conta fica à espera de holerite federal.

## Fase 3 · Verbas novas da ativa

Cada uma com módulo, cartão, regra em `power_config`, incidências, memória e testes.

| Verba | Regra e caso de teste |
| --- | --- |
| Substituição | Decreto 39.169/1994: só se o substituído for Capitão ou superior. 1º Tenente por Capitão, 10 dias: R$ 385,88. Alimenta o campo que já existe no 13º |
| Ajuda de custo | Decreto 39.168/1994: 100%, 75%, 50% ou 25% do padrão. Soldado acima de 150 km: R$ 2.486,11. Oficial: uma por ano |
| Licença-prêmio e férias em dinheiro | LC 857/1999 e Decreto 52.031/2007: 30 dias por ano, sem IR, previdência ou teto |
| Abono de permanência | Só para quem declarar decisão ou concessão. Igual à SPPREV e tributável. Reflexos conforme PUIL 033 |
| JETON | UBV × coeficiente × reuniões. Grupo D: R$ 25,34 por sessão |
| Viagem internacional | Valor informado: não há tabela pública |
| Margem consignável | Indicador de 35%, 5% e 15%. Nunca vira desconto automático |
| Promoção a Cabo | Aviso com o calendário da Lei 18.442/2026, sem promover ninguém |

## Fase 4 · Reserva, reforma e pensão

1. **Situação funcional** em Dados básicos: ativa, reserva, reforma ou pensionista. A reserva designada é um crédito eventual de quem está na reserva. Holerite salvo sem o campo é ativa. A escolha oculta as verbas incompatíveis, e o motor também as recusa.
2. **Proventos:** parcelas mantidas conforme declaração da pessoa. Insalubridade em n/60 (LC 432/1985, art. 6º). O simulador não decide direito à reserva.
3. **Descontos:** SPPREV de 11% sobre o que passa do teto do RGPS (LC 1.013/2007, art. 8º). CBPM de 2% para inativos e 1% para pensionistas.
4. **Imposto:** isenção a partir de 65 anos e por moléstia grave, só sobre proventos e pensão, com valores em `global_config`.
5. **Reserva designada:** proventos mais diária em UBV. O abono de um padrão, previsto antes neste plano, foi trocado pela diária (Lei 17.293/2020; Decreto 69.059/2024).
6. **Pensão:** parte da quota concedida. Redutor de acumulação da EC 103/2019, art. 24, só quando a pessoa confirmar o caso.
7. **13º** de inativos e pensionistas (LC 644/1989, art. 7º).
8. **Benefícios:** auxílio-funeral, indenização por morte ou invalidez e salário-família como cálculo avulso, fora do líquido. Auxílio-reclusão fica sem cálculo automático, porque o critério de renda não está confirmado.

**Casos de aceite (12/2026, líquido, 1º Sargento com 30 anos):** reserva sem insalubridade R$ 8.338,45; com insalubridade integral R$ 8.805,92. Pensionista com quota de R$ 10.000,00: R$ 8.058,02.

A reserva sem insalubridade fecha em R$ 8.338,46, um centavo a mais: a CBPM de R$ 212,7876 passou a ser truncada pelo demonstrativo de 10/2026.

## Fase 5 · Homologação e saída do beta

1. Revisar os 24 vínculos em revisão. Marcar **Implementado** só com fonte lida e teste; os demais ficam **A conferir**, com motivo.
2. Validar os códigos de folha contra o catálogo oficial.
3. Atualizar `DICIONARIO_RUBRICAS.json` e gerar a matriz com `scripts/generate-pm-sp-matrix.mjs`.
4. **Abate-teto:** ligar só com o critério do `P-09` e as verbas do teto confirmados.
5. **Sair do beta:** decisão sua. Recomendo exigir `P-01`, `P-05`, `P-06` e `P-07` resolvidas. O abate pode seguir desligado, com aviso.

## Destino esperado de cada pendência

| Pendência | Depende de | Se a evidência não vier |
| --- | --- | --- |
| P-01 | Seu holerite | Fica como está, com opção na tela |
| P-02, P-03, P-07 | Rede liberada | Valor informado (P-02), bloqueio desde 11/2026 (P-03) e aviso (P-07) |
| P-04, P-05, P-06 | Resposta oficial | Regra legal com aviso |
| P-08 | Publicação da lei | Valor de 2026, sem abate |
| P-09 | Resposta oficial | Abate continua desligado |

## Execução

- **Ordem:** Fases 0 e 1 primeiro. Depois a Fase 2 e, em paralelo onde não houver arquivo comum, as Fases 3 e 4. A Fase 5 fecha.
- **Entregas:** um PR por fase; nas Fases 3 e 4, um por grupo de verbas. Commits no branch `claude/brave-johnson-sf2642`. A seção 15 do `PROJECT_RULES.md` pede PR para `main`; a abertura fica incluída na aprovação deste plano.
- **Produção:** cada migração é aplicada só com sua autorização, antes de publicar o código que depende dela.
- **Regras do projeto:** consultar `/admin/normas` antes de mudar cálculo, sem alíquota no código, sem condição por órgão, `CHANGELOG.md` com norma e competências, arquivos de até 450 linhas.
- **Reaproveitar:** `decimalPrecision.ts`, `requireRule`, `calculateMilitarySeparateIncomeTax`, `collectMilitaryPendingWarnings`, `resolveFiscalUnit`, `composeExtraBase` e o padrão de `src/docs/modulos/README.md`.

## Verificação

1. **Sem efeito colateral:** `pmSpEntrega0Baseline`, `federalIncomeTaxBaseline` e `pmSpHolerite` continuam iguais. Folha federal com diferença de R$ 0,00 (exceto no PR próprio do IRRF).
2. **CBPM no 13º:** Soldado sem quinquênio, insalubridade máxima e ano completo em 12/2026: base R$ 5.757,89, desconto R$ 115,16. Testar também quem não contribui, a opção desmarcada, 1ª parte e acerto juntos, 2025 e IRRF inalterado.
3. **Novo holerite:** teste só com valores, comparado linha a linha e no líquido.
4. **Casos das Fases 3 e 4:** os valores das tabelas acima, mais limites e entradas inválidas.
5. **Holerites salvos:** reabrem com os valores gravados.
6. **Tela:** conferir no navegador, em computador e em 390 px, com PDF e Excel.
7. **Comandos por PR:** `typecheck`, `validate:calculator-modules`, `catalog:validate`, `test:pm-sp`, `test:military`, `test:abate-teto`, `test:normative-catalog`, `audit` e `build`. A checagem **Padrão dos módulos da calculadora** precisa passar antes do merge.
8. **Revisão independente** das mudanças de cálculo antes do merge, com recálculo fora do motor.
