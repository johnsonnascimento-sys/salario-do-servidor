# Remuneração de militar estadual

Regras comuns em [PROJECT_RULES.md](../../../PROJECT_RULES.md). Levantamento e fontes no [plano da PMESP](../PLANO_PM_SP_2026-12-24.md).

## Ativação

A folha militar é usada quando a configuração efetiva tem `military_payroll_rules` (camada `power_config`). Nenhuma regra depende do `org_slug`. As regras federais (PSS, Funpresp, benefícios, FC/CJ, AQ) não entram nesse cálculo.

## Módulos paulistas comuns

A parte neutra da conta fica em arquivos `state*`, que a [folha civil estadual](REMUNERACAO_CIVIL_ESTADUAL.md) também usa: tempo reconhecido (`stateServiceTime.ts`), UFESP e UBV (`stateFiscalUnits.ts`), fechamento em centavos (`stateRounding.ts`), regra por vigência e tabelas da competência (`stateRuleVersions.ts`), IRRF legal ou simplificado (`stateIncomeTax.ts`), avos do 13º (`stateThirteenthTwelfths.ts`), composição do 13º e do terço (`stateExtraComposition.ts`), conta da pensão alimentícia (`stateAlimony.ts` e `stateAlimonyMonth.ts`) e corte do teto (`stateCeiling.ts`). Os arquivos `military*` mantêm os nomes antigos e repassam a chamada. Regra só da PM não entra em `state*`.

O teste `tests/pmSpReferencia.test.ts` compara a folha inteira com a referência gravada antes da extração. Quando um resultado da PMESP mudar de propósito, regrave com `node scripts/test-pm-sp-referencia.mjs --gravar` e explique a mudança no PR.

## Tela

Com `military_payroll_rules`, a rota do simulador mostra a tela militar no lugar do formulário federal. Ela usa a mesma estrutura e os mesmos componentes da folha federal: busca no cabeçalho, navegação por `location.hash`, menu de etapas com marcadores (folha de etapas no celular), uma etapa por vez em cartões com ajuda dinâmica (enquadramento normativo da competência), resumo em tempo real, barra de ações, toast `Desfazer` ao remover lançamentos, calculadora de campo e resultado com detalhamento inline por tributo. São 11 etapas: Competência, Dados básicos (Quadro, Posto/graduação com valor da competência e função Pro labore), Vantagens pessoais (quinquênios), Benefícios (diária de alimentação com mês do serviço e valor por turno), Gratificações e adicionais (insalubridade), Previdência e assistência médica (com accordion consolidado), Imposto de Renda (com accordion de memória mensal, 13º e férias), Créditos Eventuais (catálogo modal com 13º, 1/3 de férias, DEJEM, Atividade Delegada e créditos avulsos), Descontos (catálogo modal com pensão alimentícia, descontos avulsos e card dedicado de abate-teto), Observações/Notas e Resultado. O Adicional de Qualificação não se aplica.

A competência oferece só os meses com tabela de padrões, IR e regras obrigatórias cadastradas, até o ano seguinte, e define sozinha as tabelas usadas. Os quadros e postos aparecem do maior para o menor padrão, exibindo o valor da competência selecionada. Em Créditos Eventuais e Descontos, o botão `+ Adicionar` abre o catálogo modal com busca; os atalhos rápidos aparecem no estado vazio. Cada lançamento é editado em painel lateral (com resumo calculado) e pode ser removido com opção `Desfazer`, que conserva o que foi editado depois. 13º e 1/3 de férias podem entrar na mesma folha.

As escolhas militares ficam em `CalculatorState.military`, com padrões vindos da configuração (`withMilitaryDefaults`). O holerite pode ser salvo, reaberto e exportado em PDF e Excel como na folha federal; o arquivo traz posto ou graduação, regime militar e a memória com as fontes. As observações saem na exportação. Os dados não são guardados no navegador.

## Composição mensal

| Rubrica | Regra | Previdência | IRRF |
| --- | --- | --- | --- |
| Padrão | `salary_bases` (19 chaves preservadas), ajustado por `adjustment_schedule`; denominações resolvidas por competência em `career_catalog.rank_versions` (códigos dos anexos: Soldado = `PM 22`, Aluno-Soldado = `PM 23`, Cadetes do 1º ao 4º CFO = `PM 33` a `PM 36`; `PM 39` bloqueado como `NC`; sem promoção automática a Cabo) | Sim | Sim |
| RETP | `remuneration_model` (`activity_gratification_rate` 1) | Sim | Sim |
| Pro labore | Percentual do padrão por função (`pro_labore`, art. 6º da LC nº 731/1993), só para os cargos listados | Condicional (`proLaboreInPension`) | Sim |
| Insalubridade | Valor fixo de `hazard_pay` (ausência ou graus mínimo R$ 196,38, médio R$ 392,81 e máximo R$ 785,67) | Sim | Sim |
| Quinquênio | 5% por período sobre padrão, RETP e pro labore (`service_time`), sem limite artificial (`max_input_periods` removido) | Sim | Sim |
| Sexta-parte | Um sexto, a partir de 4 quinquênios, também sobre a insalubridade, com opção de retirar (`serviceSixthOnHazard`) | Sim | Sim |
| Previdência militar | Alíquota única de `pension`, sem teto, sobre base independente (`bases.spprev`) | — | Deduz |
| CBPM | Alíquota de `medical_assistance` sobre base independente (`bases.cbpm`); exclui representações não incorporadas (Lei nº 452/1974, art. 31, § 3º) | — | Não deduz |

O IRRF mensal compara, **exclusivamente na camada militar** (sem alterar `calculateCareerIncomeTax` compartilhado com os órgãos federais), as deduções legais (previdência militar + dependentes + pensão alimentícia com título; CBPM não deduz) com o desconto simplificado vigente em `global_config` (R$ 607,20 em 2026), registra ambos e o método vencedor na memória (empate mantém método legal) e aplica a tabela mensal global e o redutor. As parcelas da folha militar usam aritmética decimal exata (`decimalPrecision.ts`, `ROUND_HALF_UP` uma única vez no fechamento, sinal contábil aplicado após o arredondamento).

## Pensão alimentícia

Fonte: Lei nº 9.250/1995, art. 4º, II, e § 2º. Regra `alimony` da configuração, módulo `militaryAlimony.ts`, escolha em `military.alimony`.

- O cartão segue o da folha federal: **Percentual** (padrão do lançamento novo, 30%) ou **Valor fixo**. Holerite salvo sem modalidade é valor fixo, com o valor gravado.
- No percentual, `Personalizar cálculo` define o que entra e o que se abate, conforme a decisão ou o acordo. A base é a soma dos créditos marcados e de outras parcelas, menos os abatimentos marcados e outros abatimentos.
- Começam marcados: parcelas remuneratórias, DEJEM, Atividade Delegada, gratificações, 13º, férias, SPPREV, CBPM, abate-teto e IR retido pelo município. Começam fora: auxílio e diárias (verbas indenizatórias), rubricas avulsas, IRRF e descontos avulsos. SPPREV, CBPM e IRRF seguem os demonstrativos de 01 e 10/2026 (`included_default`).
- Como o IRRF depende da pensão e a pensão pode depender do IRRF, a apuração se repete até o centavo estabilizar (`militaryAlimonyMonth.ts`).
- Com decisão judicial, acordo homologado ou escritura pública, o valor entra nas deduções legais do IRRF mensal, com e sem DEJEM. Se o desconto simplificado for maior, ele continua aplicado.
- Sem título, é só desconto. Sem resposta, não reduz o imposto e a folha avisa.
- Não muda SPPREV, CBPM nem teto.
- No percentual, 13º e terço de férias têm pensão própria, com os mesmos abatimentos escolhidos para o mês. A do 13º reduz o IRRF dele. A das férias reduz o IRRF do mês (`vacation_reduces_monthly_tax`), como no demonstrativo de 10/2026. No acerto do 13º, apura-se sobre o 13º inteiro e desconta-se a pensão que se supõe paga na 1ª parte, com aviso.
- No valor fixo, a pensão é só da folha mensal; com 13º ou férias, a folha avisa.
- Pensão lançada como desconto avulso em holerite antigo continua sem reduzir o imposto. Com os dois lançamentos, a folha avisa que o valor pode estar em dobro.

## Tempo de serviço

Fontes: LC nº 731/1993, art. 3º, II e III, e art. 6º (redação da LC nº 1.197/2013); Constituição do Estado, arts. 115, XVI, e 129. O quinquênio não entra na própria base e não possui limite máximo legal (`max_input_periods` removido). A insalubridade fica fora do quinquênio por padrão (TJ-SP, IRDR Tema 47 / 0026477-31.2021.8.26.0000), com opção para quem a recebe no holerite (`militaryServiceOnHazard`), e possui controle explícito e independente na sexta-parte (`militarySixthOnHazard`). A sexta-parte inclui a insalubridade (`sixth_includes_hazard: true`): o art. 3º, III, não a cita, mas o demonstrativo de 10/2026 paga (`P-01`, encerrada). A função `resolveRecognizedServiceTime` calcula datas de aquisição de 5 e 20 anos (com interrupções, sem duplicar os 583 dias da pandemia nem gerar atrasados).

**Centavos (`militaryRounding.ts`).** `cents_truncation.rubrics` lista o que o pagador trunca: quinquênio, sexta-parte, CBPM e pensão por percentual, conforme os demonstrativos de 01 e 10/2026. A sexta-parte é truncada em duas contas, sem e com a insalubridade, que a folha paga em rubricas separadas. O resultado e as exportações mostram as duas linhas; o quinquênio fica em uma, e o detalhamento informa a parte que vem da insalubridade. As demais parcelas são arredondadas uma vez.

## Contrato de eventos simultâneos

Folha mensal, adiantamento/acerto do 13º e terço de férias são representados como eventos identificáveis (`military.events` / `militaryMemory.events`) com ID, exercício, período de referência, data de pagamento, fonte pagadora, parcelas, bases, retenções e vínculos. As escolhas ficam em `military.thirteenth` e `military.vacation`; `payMode` só é lido em holerites antigos e convertido na primeira edição (`militaryExtraInputs.ts`). Cada evento é calculado uma vez, e editar ou remover um não altera os outros. Evento guardado sem escolha correspondente fica sem valor (`not_calculated`). Holerites salvos reabrem congelados, sem recálculo.

## 13º e férias (Entrega 4)

Fontes: LC nº 644/1989, arts. 1º a 3º, 9º e 10; Decreto nº 70.310/2025, arts. 1º, 2º, 4º e 5º (desde 01/01/2026); Decreto nº 42.564/1997, arts. 1º e 3º (até 31/12/2025); LC nº 745/1993, art. 10; Decreto nº 29.439/1988, arts. 1º a 3º, 7º, I, e 8º; Lei nº 15.270/2025.

Folha, 13º e férias são três apurações na mesma competência, cada uma com base, previdência e IRRF próprios. O IRRF compara deduções legais e desconto simplificado em cada uma, sem somar os dois.

**Bases (`militaryMonthComposition.ts`)**

| Parcela | 1ª parte | Acerto | 1/3 de férias |
| --- | --- | --- | --- |
| Padrão, RETP, quinquênio, sexta-parte e representação incorporada | Sim | Permanente | Sim |
| Insalubridade, pro labore e compensação orgânica | Não | Variável | Sim |
| Representação não incorporada | Não | Variável | Só se a pessoa informar que é mantida nas férias; sem resposta, fica fora com aviso |
| Aulas em cursos da PM | Não | Variável | Não, com aviso |
| Diferença de substituição (valor informado) | Não | Variável | Não |
| Bancas, comissões (`P-04`) e GAM (`P-03`) | Não | Não, com aviso | Não, com aviso |
| DEJEM, Atividade Delegada, BR, diárias e rubricas avulsas | Não | Não | Não |

**1ª parte (`militaryThirteenth.ts`).** Metade das parcelas permanentes do mês anterior ao pagamento, calculada com a tabela daquele mês ou informada pelo holerite. Não é proporcional aos avos e não tem IRRF. É única no exercício: com a 1ª parte já recebida, a folha não gera outra. Previdência: até 2025, descontada em cada parcela (`advance_pension_withheld`); desde 2026, só no acerto, com aviso, porque falta conferir em holerite.

**Acerto.**

- **Avos (`militaryThirteenthTwelfths.ts`):** um por mês com 15 dias ou mais de serviço, sem os afastamentos com prejuízo de vencimentos. A base é a do mês da folha ou, se a pessoa saiu ou se afastou antes, a do último mês trabalhado. A folha mensal continua integral; quando o mês não foi todo trabalhado, a folha avisa.
- **Variáveis (`militaryThirteenthVariables.ts`), ano completo:** para cada título, o maior entre 1/12 da quantidade do ano e o valor do mês de referência. Sem histórico, supõe os outros meses iguais e avisa que o valor é estimado.
- **Variáveis, ano incompleto** (houve ingresso, saída ou dia sem vencimentos no ano, mesmo com 12 avos): só a média, com divisor 12 e sem novos avos, porque os arts. 2º e 3º remetem aos §§ 1º e 2º, e não ao § 3º. Critério do pagador a conferir; a folha avisa.
- **Compensação:** desconta a 1ª parte recebida até o limite do devido. O excesso, da 1ª parte ou da previdência, aparece como valor a compensar à parte, sem cobrança automática. Sem valor informado, a 1ª parte e a previdência retida nela são supostas, com aviso.
- **Descontos:** previdência e IRRF sobre o 13º inteiro, menos a previdência já retida.
- **CBPM no 13º (`medical_withheld`, `P-05`):** alíquota de `medical_assistance` sobre o 13º inteiro, no acerto, menos a já descontada (LC nº 644/1989, art. 10; Decreto nº 70.310/2025, art. 1º, II). Até 31/12/2025, também na 1ª parte (`advance_medical_withheld`; Decreto nº 42.564/1997, art. 3º). Representação fica fora da base. Só para quem contribui, sem deduzir do IRRF, e pode ser retirada em `Personalizar cálculo`. A folha avisa que falta conferir em holerite.

**1/3 de férias (`militaryVacation.ts`).** Um terço da remuneração do mês de início do gozo × dias ÷ 30. Aceita de 1 a 30 dias, sem conferir o direito nem o fracionamento. Imposto zero quando o terço não passa do limite de isenção (`zero_tax_up_to_exempt_income`). CBPM fora por padrão (`medical_default_included: false`): o Decreto nº 29.439/1988, art. 8º, prevê 2%, mas o demonstrativo de 10/2026 veio sem ela. A folha avisa, e a pessoa pode incluir; a base não leva representação. Sem previdência: a LC nº 1.013/2007 exclui vantagem não incorporável (art. 7º, § 1º, item 8) e só inclui o 13º (art. 9º).

**Cartões de 13º e férias (mesmo padrão da folha federal).** A frente mostra as opções e os totais por parcela; `Personalizar cálculo` trabalha em rascunho, com `Cancelar` e `Aplicar ajustes`.

- **13º:** `Receber 1ª parte` e `Receber 2ª parte (acerto)`. Só a 2ª abate a 1ª já recebida. As duas juntas pagam o 13º inteiro nesta folha, sem 1ª parte anterior (`advanceReceived: 0`).
- **Composição (`militaryExtraComposition.ts`):** as parcelas que a regra já inclui começam marcadas e podem ser desmarcadas; rubricas avulsas de crédito (e aulas, no terço) começam desmarcadas; há campo para outras parcelas. No acerto, as variáveis continuam apuradas pela média da LC nº 644/1989 e podem ser desmarcadas uma a uma. Outras parcelas no 13º entram na previdência; rubrica avulsa segue a incidência marcada nela. A composição personalizada leva aviso.
- **Valor do holerite:** substitui o bruto. IRRF e previdência são apurados sobre ele (no acerto, a previdência mantém a proporção da composição). A folha avisa.
- **Fora, por falta de base na PM:** terço recebido em mês anterior com desconto na folha seguinte (o Decreto nº 29.439/1988, arts. 1º a 3º, paga o acréscimo sobre a retribuição do início do gozo, sem essa compensação) e abono de permanência na composição (a folha militar não o calcula).

**Mês anterior com outra gratificação.** Antes da cessação da compensação orgânica, a base usa essa parcela no lugar da insalubridade (LC nº 745/1993, art. 9º), com aviso para conferir o holerite. Representação lançada como rubrica avulsa fica fora do 13º e do terço, com aviso.

**Calculado pela norma, com aviso até haver holerite:** CBPM no 13º (`P-05`). **Conforme um demonstrativo, com aviso:** terço sem CBPM (`P-06`). A licença do art. 4º da LC nº 644/1989 não é calculada para militares.

## Extras do mês (Entrega 2)

Fontes: LC nº 1.227/2013, arts. 1º a 4º (art. 3º com a redação da Lei nº 17.293/2020); PUIL 022/TJSP; Decreto nº 64.744/2020, art. 3º, parágrafo único; LC nº 1.425/2025, arts. 7º e 9º, II; Leis Mun. SP nº 14.977/2009 e nº 18.038/2023; Comunicados DICAR nº 88/2024 (UFESP de 2025), nº 88/2025 (2026) e nº 89/2026 (2027), lidos no Diário Oficial.

| Extra | Cálculo | Limite e incidências |
| --- | --- | --- |
| DEJEM | UFESP × 8 (praças e praças especiais) ou × 9,6 (oficiais), por turno voluntário de 8 h fora da escala; `ROUND_HALF_UP` uma única vez no fechamento do período (10 turnos oficial 2026 = R$ 3.688,32) | 10 turnos/mês de serviço (crédito até o 2º mês seguinte; vedada em afastamentos salvo licença-prêmio; não se aplica a Aluno-Soldado). Sem SPPREV e sem CBPM; tributada no IRRF mensal ordinário (PUIL 022/TJSP) com exceção individual judicial opcional. |
| Atividade Delegada | Valor informado por município e fonte pagadora; na Capital paulista (`3550308`), horas comuns/noturnas (22h–6h)/estratégicas/simultâneas com 0%/20%/30%/50% sobre a hora-base (sem multiplicar incentivos) | Soma de horas entre convênios: 8 h/dia e 80 h/mês (12 h/96 h somente com regra local comprovada). Ausência de retenção não presume isenção (possível ajuste anual). |
| Auxílio-alimentação | R$ 12,00 × dias efetivamente elegíveis; exige retribuição global do mês anterior (sem estimar pela folha atual nem bloquear pelo posto) | Elegível até 240 UFESPs do 1º dia útil do mês de referência (R$ 9.220,80 em 2026). Renda desconhecida deixa elegibilidade pendente. |
| Diária de alimentação | UFESP do **mês do serviço** (`mealServiceCompetence`). Múltiplas faixas combinadas no mesmo mês: `8–12 h` (1 UFESP), `12–18 h` (2 UFESPs), `18–24 h` (3 UFESPs) | Limites isolados de 30/15/10 e **teto combinado de 30 UFESPs/mês** (R$ 1.152,60 em 2026; R$ 1.202,10 em 2027). Vedada com alimentação fornecida ou diária de diligência no mesmo serviço. |

**Unidades fiscais por data:** UFESP e UBV são versionadas separadamente (`militaryFiscalUnits.ts`). UBV = R$ 126,71 desde `07/2025`; UFESP de `07–12/2025` = R$ 37,02; de 2026 = R$ 38,42; de 2027 = R$ 40,07. Valor cadastrado sem o ato lido leva `pending_check` e gera aviso na folha. Ausência de versão e sobreposição de vigências são recusadas.

**Mês do serviço na alimentação:** simulação nova supõe o mês anterior ao da folha (`anterior`) e o acompanha quando a competência muda; a pessoa pode escolher outro. Holerite salvo sem o campo mantém o mês da folha. O Decreto nº 64.744/2020, art. 2º, usa a UFESP sem dizer de qual mês: o critério vem de um demonstrativo de 01/2026, com serviço em 12/2025. Mês posterior ao da folha é recusado. O valor só muda na virada do ano; quando muda, a folha avisa e mostra o valor pelo mês da folha.

**Conflitos por turno:** `militaryShiftConflicts.ts` cruza identificador, data e turno: turno de DEJEM não gera auxílio-alimentação nem diária de alimentação naquele turno; serviços distintos no mesmo mês são permitidos; totais agregados sem discriminação sinalizam `requires_discrimination`. As diárias de alimentação são conferidas pelo mês do serviço; se a DEJEM tem outro mês de serviço informado, não há sobreposição entre as duas.

**IRRF incremental da DEJEM:** o acréscimo de IRRF (ex.: +R$ 1.024,12 no Soldado 5a com 10 turnos em 12/2026, elevando o IRRF de R$ 390,74 para R$ 1.414,86 e gerando ganho líquido incremental de R$ 2.049,48) já integra o único desconto `IRRF` mensal — sem segundo desconto. A memória e o cartão exibem o efeito sobre o redutor da Lei nº 15.270/2025 e a controvérsia (PUIL 022 / ADI 7436 / rejulgamento TJSP de 09/09/2026).

## Gratificações e créditos (Entrega 3 — pacotes 3A a 3E)

- **3A · Compensação Orgânica / Aviação Policial (`militaryAviation.ts`):** LC nº 745/1993, arts. 3º a 11; Decreto nº 38.541/1994, arts. 1º a 3º. Valida ato de concessão, função e horas anuais mínimas (piloto 50 h, tripulante 30 h, manutenção em voo de teste 20 h a 40%; aprendizagem 30 h a 20% de `Padrão + RETP`). Distingue aquisição inicial, manutenção e cessação no ciclo anual, impede cumulação com insalubridade na UI, no motor e na reabertura (sem apagar dados silenciosamente), afasta ATS/sexta-parte, integra SPPREV, CBPM (se contribuinte), IRRF, teto mensal e 13º variável, sem gerar novas frações de 1/10.
- **3B · Gratificações de Representação (`militaryRepresentation.ts`):** separa função atual, diferença e décimos já incorporados (GRI até `2019-11-13`, EC Estadual nº 49/2020 e Tema 25/TJSP), sem gerar novas incorporações. Nunca incide RETP e **sempre exclui da CBPM** (Lei nº 452/1974, art. 31, § 3º). Executivo (Decreto nº 53.966/2009): 17 grupos sobre a UBV versionada (`R$ 126,71` desde `07/2025`). MPSP: coeficientes em UBV por posto desde `08/2026` (Res. nº 2.351/2026-PGJ, republicada no DOE de `05/10/2026`; Capitão, 59,97 = R$ 7.598,80); antes disso, ou para posto fora do anexo, só valor informado. Outros órgãos do Estado (Alesp, TJSP, TJM, Casa Militar): só valor informado. GAM Prefeitura SP (`P-03`): bloqueada para `2026-11+` (`CDA-6` projetado `R$ 12.618,28`), sem presumir Aspirante/alunos. O IRRF retido pela Prefeitura (manual de rubricas de 09/2026, rubrica 135) entra como valor informado; as demais incidências seguem `NC`.
- **3C · Aulas, Bancas e Comissões (`militaryTeachingAndExams.ts`):** três tipos repetíveis distintos sobre `PM 13` (Capitão) na competência. Aulas (LC nº 731/1993, art. 9º; LC nº 1.249/2014): 4,5%/3,5%/2,5%/2%/1%, soma semanal `≤ 10 h/a` (sem teto mensal artificial de 40 h/a), sem RETP/ATS/sexta, alerta pós-2019 em SPPREV e sem `1/30` automático. Bancas e comissões (Decreto nº 38.542/1994, art. 3º — `P-04`): exigem designação pelo Comandante-Geral, limite de `10 h/a` por designação, bloqueio de duplicação das mesmas horas entre banca e comissão e **sem herdar incidências de aulas**. Entram no IRRF do mês (`exam_taxable`; Lei nº 7.713/1988, art. 3º, § 4º), sem ATS, sexta-parte nem incorporação (Decreto nº 38.542/1994, art. 4º). SPPREV, CBPM, 13º, férias e teto seguem `NC`, com aviso.
- **3D · Bonificação por Resultados — BR (`militaryResultsBonus.ts`):** LC nº 1.245/2014; Decreto nº 70.482/2026 (`exercício 2025`); PUIL 015/TJSP. Cotas de `20/120 UBVs` ou `30/180 UBVs` (sem somar tetos), participação mínima de `2/3` (exceção: licença-saúde policial), exclusões de vantagem de mesma natureza (LC nº 1.245/2014, art. 10, I; sem resposta, a folha avisa), formação inicial e assessoria com gratificação específica (GRI isolada não prova lotação). Tributável no IRRF, sem SPPREV/reflexos; CBPM e teto mantidos como `NC`. **Projeção:** em mês sem ato e posterior a um ato encerrado, com `results_bonus.projection_allowed`, usa as cotas e a participação mínima dele, aceita o exercício informado (do exercício do ato até o ano do pagamento; no próprio ano, só bimestre já encerrado) e marca a linha como `[projeção]`, com aviso. Antes do primeiro ato, ou com vigência parcial ou sobreposta no mês, o cálculo é recusado. Ao cadastrar um ato novo, a projeção deixa de valer nos meses que ele cobre. O teto anual de UBVs é contado por exercício avaliado.
- **3E · Diárias de Viagem Nacional (`militaryTravelDailies.ts`):** Decreto nº 48.292/2003. `9 UFESPs` (Coronel a Aspirante) e `7 UFESPs` (Subtenente a Aluno-Oficial 1º CFO), sinalizando `[P]` para novas denominações/Aluno-Soldado. Faixas de destino (`100%/80%/70%/50%` exigindo população ≥ 200 mil e distância ≥ 70 km, ou `0%`), `+25%` apoio ao Governador/Vice, frações de pernoite/sem pernoite/regresso (art. 5º, § 2º; sem pernoite e regresso em `no_overnight_fractions` e `return_day_fractions`), zeramento legal, agregação mensal (`> 50%` exige autorização prévia, `> 100%` bloqueado), teto de `30` diárias antecipadas e integração ao controle de conflitos por turno (`militaryShiftConflicts.ts`).

## Verbas da ativa (Fase 3)

Regras em `military_payroll_rules`: `substitution`, `relocation_allowance`, `leave_cash`, `session_fee`, `permanence_allowance` e `international_travel`. Orquestração em `militaryActiveCredits.ts`. Sem a regra cadastrada, o cartão não aparece e o motor recusa o valor. Quem não tem direito vê R$ 0,00 com o motivo.

| Verba | Cálculo | IRRF | SPPREV | CBPM | Teto |
| --- | --- | --- | --- | --- | --- |
| Substituição (Decreto nº 39.169/1994) | Remuneração do posto substituído menos a própria e o já incorporado, ÷ 30 × dias. Só Capitão ou superior | Sim | Não, com opção | Sim | Sim |
| Ajuda de custo (Decreto nº 39.168/1994) | Padrão × 100%, 75% ou 50% pela distância; 25% para praça em estância | Só a de estância | Não | Não | Não |
| Licença-prêmio em dinheiro (Decreto nº 52.031/2007) | Remuneração do mês, ou valor informado; uma por ano | Não | Não | Não | Não |
| Jeton (Decreto-Lei nº 162/1969; LC nº 1.080/2008, art. 43) | UBV × coeficiente do grupo, por sessão, até 9 por mês | Sim | A conferir | A conferir | A conferir |
| Abono de permanência (LC nº 1.354/2020, art. 28) | SPPREV do mês × percentual, ou valor informado. Zero sem decisão ou ato | Sim (Tema 424/STJ) | Não | A conferir | A conferir |
| Viagem internacional | Valor informado; não há tabela pública | Não | Não | Não | Não |

- **Substituição:** as duas remunerações usam o tempo de serviço do substituto. O pro labore só entra se a função do substituído for escolhida. A verba alimenta o 13º; sem histórico, conta só o mês. No terço de férias fica fora, com aviso.
- **Limites da ajuda de custo:** 50 km e 150 km ficam na faixa de 75%. Oficial recebe uma por ano, e a de estância não conta nesse limite.
- **Licença-prêmio:** não inclui substituição, extras do mês nem rubricas avulsas.
- **Pensão alimentícia por percentual:** substituição, jeton e abono entram na base; ajuda de custo, viagem internacional e licença-prêmio, só por escolha.
- **Reflexos do abono de permanência:** entra na base do 13º, do terço e da licença-prêmio em dinheiro (TJSP, PUIL nº 0000132-75.2023.8.26.9015), sem previdência e CBPM, com aviso e opção de retirar em `Personalizar cálculo`. Fica fora do quinquênio e da sexta-parte. O simulador não decide o direito.

### Margem consignável e aviso de promoção

- **Margem (`consignable_margin`, `militaryConsignableMargin.ts`):** cartão em Descontos com 35%, 5% e 15% da base. Base: parcelas permanentes menos teto, SPPREV, CBPM, IRRF, imposto municipal e pensão alimentícia (Decreto nº 60.435/2014, arts. 2º e 3º). Nunca entra no líquido. Insalubridade, pro labore, representação não incorporada e compensação orgânica só contam por escolha, porque o decreto não é claro.
- **Percentuais:** Decretos nº 61.750/2015 (35%), 61.948/2016 (5%) e 66.622/2022 (cartão de benefício, "15% da margem consignável"; o cálculo usa 15% da base, com aviso).
- **Promoção a Cabo (`promotion_notice`, `militaryPromotionNotice.ts`):** Lei nº 18.442/2026, art. 8º, VI, "b", e art. 4º das Disposições Transitórias. Para Soldado, mostra a data pelo ano de ingresso e a diferença de padrão e RETP na tabela do mês. Não muda a graduação.

## Reserva, reforma e pensão

Situação em **Dados básicos** (`military.functionalStatus`, regra `inactive`, `militaryInactive.ts`). Holerite salvo sem o campo é da ativa. O simulador não decide o direito.

- **Proventos:** pela tabela do posto, com quinquênios, sexta-parte, insalubridade e décimos incorporados, ou pelo valor bruto do holerite. A pensão é sempre a quota informada.
- **Insalubridade:** 1/60 por mês com o adicional (LC nº 432/1985, art. 6º). Sem os meses, entra inteira, com aviso. No 13º, é parcela permanente.
- **Previdência:** 11% só sobre o que passa do teto do RGPS (`global_config.rgps_tables`), no mês e no 13º (LC nº 1.013/2007, arts. 8º e 9º). Em mês posterior à última versão do teto, vale a última publicada, e o resultado diz isso. Sem teto para um mês anterior ou em lacuna, o cálculo é recusado. Falta holerite para conferir, e a folha avisa.
- **CBPM:** 2% dos proventos e 1% da pensão (Lei nº 452/1974, arts. 31, § 1º, e 32, IV).
- **IRRF:** parcela mensal a partir de 65 anos (`global_config.retirement_tax_exemption`) ou isenção total por doença grave, no mês e no 13º, só sobre proventos e pensão (Lei nº 7.713/1988, art. 6º, XIV, XV e XXI). Na reserva, a doença grave sai com aviso, porque o inciso XIV fala em reforma.
- **13º:** supõe a mesma situação o ano inteiro (LC nº 644/1989, art. 7º).
- **Verbas da ativa:** a tela as esconde, o adaptador não as envia e o motor recusa. O que foi preenchido continua salvo e volta ao escolher Ativa.
- **Fora do cálculo:** rateio e valor inicial da pensão, mais de dois benefícios acumulados e auxílio-reclusão.

### Acumulação de benefícios

Cartão em Dados básicos (`accumulation`, regra `benefit_accumulation`, `militaryAccumulation.ts`). Atende dois benefícios.

- **Limite único:** o teto do RGPS vale uma vez para a soma (LC nº 1.013/2007, art. 8º, parágrafo único; Decreto nº 52.860/2008). A norma não diz em qual holerite. O padrão usa primeiro neste; a pessoa pode mudar, e a folha avisa. O cartão mostra a base que ainda contribui no outro.
- **Redutor:** só na pensão e só quando a pessoa marca (EC nº 103/2019, art. 24). O maior benefício fica inteiro. Do menor, fica a parte até 1 salário mínimo, mais 60%, 40%, 20% e 10% por faixa. Se a quota for a maior, ou igual, ela não muda. Vale também no 13º.
- **Salário mínimo:** `global_config.minimum_wage`. Sem valor para o ano, o redutor é recusado com mensagem.

### Reserva designada

Crédito eventual, só para quem está na reserva (`reserveDesignation`, regra `reserve_designation`, `militaryReserveDesignation.ts`).

- **Diária:** UBV × 4,0 para oficiais ou 2,5 para praças, por dia de 8 horas (Decreto nº 69.059/2024, art. 7º e Anexo II). A Lei nº 17.293/2020 trocou o antigo abono de um padrão por essa diária.
- **Férias:** 1/3 sobre 20 diárias, com imposto à parte, depois de 12 meses.
- **Incidências:** IRRF do mês, com aviso, fora das isenções de proventos. Sem previdência (LC nº 1.013/2007, art. 8º, trata só dos proventos), CBPM (Lei nº 452/1974, art. 31, § 3º) e 13º (Decreto, art. 7º, § 4º). Teto a conferir.

### Benefícios à parte

Cartão em Benefícios, oculto para pensionista (`standaloneBenefits`, regra `standalone_benefits`, `militaryStandaloneBenefits.ts`). **Nunca entram no líquido.** Aparecem na memória e nas exportações como "fora do líquido".

- **Auxílio-funeral:** 1 mês, ou 2 se a morte veio de lesão em serviço (LC nº 1.013/2007, art. 6º).
- **Indenização:** R$ 200.000,00 por morte ou invalidez total em serviço; na parcial, o grau informado; menos o seguro recebido (Lei nº 14.984/2013; Decreto nº 59.532/2013, art. 5º).
- **Salário-família:** cota e limite do INSS, por filho com menos de 14 anos ou inválido (LC nº 1.013/2007, art. 4º). Ano sem valor cadastrado mostra aviso, sem supor zero.

## Avisos da folha

Quando uma incidência ou um dado não está confirmado, o valor entra no cálculo e a folha leva um aviso (`pendingWarnings`), na lista **Avisos** do resultado, na memória e nas exportações: bancas e comissões, gratificação municipal, CBPM e teto da BR, premissa de SPPREV não informada, IRRF da Atividade Delegada, horas não informadas, UFESP a conferir ou informada pelo usuário, SPPREV das aulas, auxílio-alimentação sem renda anterior, período parcial de representação, turnos sem discriminação, pensão alimentícia sem resposta sobre o título, de valor fixo com 13º ou férias na folha, ou com a 1ª parte do 13º suposta, e as ressalvas de 13º e férias descritas acima.

Outras travas: representação fora do período informado é recusada; GRI apurada pela tabela paga a fração dos décimos (o valor informado já é a parcela incorporada) e a soma dos décimos de todos os lançamentos não passa de dez (Constituição do Estado, art. 133); cessação da compensação orgânica exige o início do ciclo seguinte; limites da BR valem para a soma das cotas do bimestre e do ano, e cotas padrão e adicionais podem conviver (teto anual de 180 UBVs quando há adicional, sem somar os dois); banca e comissão exigem identificador da designação, e maiúsculas, minúsculas e espaços não criam designação nova. A Atividade Delegada aceita o IR retido pelo município como desconto informado, sem apurar IRRF na folha estadual.

## Números na tela e no cálculo

Percentuais, frações, unidades e limites vêm de `military_payroll_rules` na competência, inclusive nos rótulos, nos textos de ajuda e no catálogo (`militaryRuleTexts.ts` e `militaryCardHelp.ts`). Sem a regra do mês, o texto sai sem o número. Cada ajuda cita as normas e aponta a seção do guia da PMESP e os guias gerais relacionados (`militaryHelpLinks.ts`); assunto novo entra nesse mapa. Faltando na configuração um limite da Atividade Delegada, da DEJEM, da diária de alimentação, das férias ou do 13º, ou as frações da diária, o motor recusa o cálculo. Continuam no código: os indicadores usados quando a regra não os traz (sexta-parte sobre a insalubridade, insalubridade no quinquênio, pro labore na previdência e CBPM no terço) e os 5 anos de cada quinquênio. O teste `tests/pmSpValoresConfig.test.ts` confere os dois lados.

## Abate-teto

Fontes: CE/SP, art. 115, XII (subsídio do Governador no Executivo); CF, art. 37, XI e § 11; STF, Tema 639. A matriz fica em `power_config` (`MILITAR_SP`, `abate_teto_rules`) e a ativação em `org_config` da PM (`abate_teto_activation`), **desligada** até a homologação.

| Enquadramento (`kind`) | Parcelas |
| --- | --- |
| Soma mensal (`monthly`) | Padrão, RETP, pro labore, insalubridade, quinquênio, sexta-parte, compensação orgânica, representação e aulas |
| Não confirmado (`pending`) | DEJEM, Atividade Delegada, GAM, bancas, comissões, BR, rubricas avulsas e qualquer crédito sem cadastro na matriz |
| Fora da soma (`excluded`) | Diária e auxílio-alimentação, diárias de viagem |
| À parte (`separate`) | 13º (proporcional aos avos) e base do 1/3 de férias (**A conferir**) |

- Todo crédito da folha passa pela matriz (`militaryCeilingParcels.ts`). O não confirmado fica fora da soma, e a folha avisa se incluí-lo aumentaria o excesso.
- **Desligado:** `ceilingPreview` guarda composição, excesso e bases simuladas. Nada é descontado; havendo excesso, a folha avisa. O cartão aparece em Descontos só quando há excesso, certo ou possível.
- **Ligado:** o excesso sai do bruto antes das retenções e reduz a base do IRRF, porque todas as parcelas da soma atual são tributáveis. As bases do 13º e do terço são limitadas ao teto da competência, com aviso.
- **Incidência mista (`P-09`):** quando parte da soma não entra em uma das bases (previdência, CBPM ou IRRF), essa base só cai pelo excesso que essa parte não absorve. É a maior retenção possível. O aviso informa quanto a base ainda poderia cair; com o abate desligado, informa a faixa da queda. Se todas contribuem, o abate reduz as bases por igual.
- **2027 (`P-08`):** a versão tem `pending_check`. Mostra o valor de 2026 como referência e não aplica o abate, mesmo ligado, até a lei ser publicada.
- Ligado sem regra ou teto para o mês, o cálculo é recusado.

## Tabelas usadas

O resultado, o PDF e o Excel informam a vigência da regra de previdência militar (`pension`, ou `inactive` e o teto do INSS para reserva, reforma e pensão) e da tabela do Imposto de Renda.

## Vigência e limites

Cada regra é resolvida pela competência; sem vigência que cubra o mês, o cálculo é recusado, com exceção da projeção da BR (3D) e do teto do INSS da inatividade em mês futuro. As vigências começam em 07/2025 e o IRRF depende da tabela global cadastrada para o mês.

Rubricas avulsas militares (`military.manualRubrics`) permitem lançar múltiplos créditos (com incidências configuráveis em IRRF, Previdência militar e CBPM, sem alterar quinquênio, sexta-parte, pro labore, 13º, férias nem a soma do abate-teto) e múltiplos descontos (sem dedução tributária). O campo legado `otherDiscounts` continua suportado para compatibilidade com holerites já salvos. Rubricas manuais federais (`rubricasExtras`) e campos federais de 13º/férias seguem recusados pelo motor militar.

## A conferir

O demonstrativo de 01/2026 (`tests/pmSpHolerite.test.ts`, só valores) confere com a folha no IRRF, na alimentação e no líquido. Ele mostra a prática do pagador, não o fundamento legal.

A alíquota de 10,5% vem do art. 24-C do Decreto-Lei nº 667/1969 (Lei nº 13.954/2019) e confere com os demonstrativos de 01 e 10/2026. Falta conferir as exclusões da base (LC nº 1.013/2007, art. 7º). Falta também o fundamento da insalubridade: a LC nº 432/1985 cita servidores civis, a LC nº 776/1994, art. 2º, só a atividade policial civil, e o ato que fixa R$ 785,67 não foi lido.

Um vínculo só vira **Implementado** em **Normas e vigências** com a fonte lida e um teste que o confirme. No dicionário de rubricas, a situação é **Implementado** quando todas as normas vinculadas estão implementadas e nenhuma incidência está em `NC`.
