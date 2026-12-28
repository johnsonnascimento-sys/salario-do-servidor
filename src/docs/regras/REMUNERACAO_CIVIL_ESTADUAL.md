# Remuneração de servidor civil estadual

Regras comuns em [PROJECT_RULES.md](../../../PROJECT_RULES.md). Fontes, decisões e fases no [plano do TJSP](../PLANO_TJSP_2026-12-26.md). Incidências na [matriz](../tjsp/MATRIZ_INCIDENCIAS.md) e pontos em aberto nas [pendências](../tjsp/PENDENCIAS_HOMOLOGACAO.md).

## Ativação

A folha é usada quando a configuração efetiva tem `state_civil_payroll_rules` (camada `power_config`). Nenhuma regra depende do `org_slug`. As regras federais (GAJ, FC/CJ, PSS, Funpresp) e as militares (RETP, CBPM) não entram.

O TJSP, primeiro órgão desta folha, está em `beta`, **sem conferência com holerite real** (decisão D-09 do plano, alternativa escolhida em 27/12/2026).

- **Aviso obrigatório:** `STATE_CIVIL_BETA_NOTICE` (`stateCivilPayslip.ts`) aparece no topo da competência e do resultado, no PDF, no Excel e no comparador. A descrição do catálogo e o guia dizem o mesmo.
- **Quando sai:** só depois de um holerite real conferido em centavos.

## O que o motor calcula hoje

| Situação | Estado |
| --- | --- |
| Servidor efetivo, lotação geral ou gabinete | Parcelas da tabela, adicionais, gratificações, SPPREV, SP-PREVCOM, IAMSPE e IRRF |
| Só cargo em comissão, níveis 1 e 2 | Parcelas da tabela, adicionais, gratificações, INSS, IAMSPE e IRRF |
| Efetivo em cargo em comissão | As mesmas do efetivo, mais a diferença do cargo em comissão |

Rubricas manuais e outros descontos são **recusados com erro**, nunca ignorados.

## Entradas

`stateCivil` nos parâmetros do motor: situação, cargo (`id` de `state_civil_positions`), lotação e grau (A a R) ou nível (1 ou 2). A competência vai de `first_competence` em diante. A tabela de padrões e a do IRRF saem da competência, e não de um período enviado por quem chama.

| Campo | Regra |
| --- | --- |
| `commission` | Só para o efetivo em comissão, e obrigatório nesse caso: classe, lotação, nível e, se for o caso, `keepsOwnPay` (opção pelo cargo efetivo) |
| `pension.limitedToRgpsCeiling` | Obrigatório para cargo efetivo. Sem resposta, o cálculo é recusado |
| `pension.includeOptionalParcels` | Opção de contribuir também sobre as parcelas `option_off` |
| `pension.complementaryPercent` | De 0 ao máximo cadastrado, só para quem está limitado ao teto |
| `health` | Obrigatório: “não desconta”, ou a idade do titular e as de beneficiários e agregados |
| `dependents` | Número inteiro, a partir de zero |
| `qualification` | Título do AQ. Grau de referência, RETEJ na base e saída da SPPREV por decisão judicial são opcionais: sem eles, vale o padrão da configuração |
| `qualification.parcels` | Resposta “o AQ incide?” para cada gratificação com incidência `undecided`. Sem resposta, o cálculo é recusado |
| `benefits` | Dias trabalhados, dias presenciais, idade para o auxílio-saúde e filhos com creche-escola ou com deficiência. Todos opcionais: o que não for informado não entra |
| `serviceTime` | Quantidade de quinquênios, ou data de ingresso com os dias que não contam. `includesQualification` troca o padrão da T-10 |
| `gratifications` | `id` das gratificações recebidas. A que não vale para o cargo ou a lotação é recusada |
| `hazardPay` | Grau do laudo. Cargo com parcela em reais na tabela exige `besidesTableParcel` |
| `incorporatedAmount` | Décimos incorporados, em reais por mês. Só para cargo efetivo |
| `incorporatedJudicialAmount` | Parte dos décimos que é Gratificação Judiciária. Não passa do total |
| `incorporatedRepresentation` | Representação já incorporada, em reais por mês. Só para cargo efetivo |
| `representationAmount` | Valor da representação no contracheque, no lugar do percentual cadastrado |
| `joinedBeforeRequirement` | Só para cargo com `prior_requirement`: ingresso antes da exigência de curso superior |
| `substitutions` | Um item por cargo substituído: designação ou eventual, classe, lotação, nível e dias, por quantidade no mês da folha ou por datas |

Quem está só em comissão não informa `pension`. Valor negativo, vazio ou fracionado é recusado.

## Tela

`StatePayrollCalculator.tsx` escolhe a folha militar ou a civil pela configuração. As duas usam a mesma casca, `StatePayrollShell.tsx`: cabeçalho, etapas, resumo lateral, barra do celular e rodapé.

| Etapa | O que há hoje |
| --- | --- |
| Competência | Meses com todas as tabelas e meses futuros, com SPPREV e INSS estimados (seção **Vigência**). Se faltar outra tabela, a tela diz qual é o mês e o que falta cadastrar (T-15) |
| Dados básicos | Situação, busca de cargo, lotação, grau ou nível e as parcelas da tabela. Para o efetivo em comissão, um segundo cartão com classe, lotação, nível e opção |
| Adicional de Qualificação | Título, com percentual. As opções das regras não confirmadas ficam em “O valor não bate com o seu contracheque?” |
| Vantagens pessoais | Quinquênios por quantidade ou data de ingresso, sexta-parte automática, opção sobre o AQ, décimos por valor e representação incorporada |
| Benefícios | Auxílios: dias trabalhados, dias presenciais, auxílio-saúde com a idade e número de filhos |
| Créditos eventuais | Diligências do Oficial de Justiça, em quadro separado do salário |
| Gratificações e licenças | Gratificações que o cargo e a lotação admitem, insalubridade e RETEJ só para leitura. |
| Previdência e abono | SPPREV com ou sem teto, opção sobre as parcelas `option_off`, SP-PREVCOM e IAMSPE por idade. INSS para quem está só em comissão. Abono de permanência para titular de cargo efetivo |
| Imposto de Renda | Dependentes e memória com o redutor |
| Observações, Resultado | Iguais às da folha federal, com avisos, bases, códigos de folha e normas |
| Créditos eventuais | Substituição: um bloco por cargo, com lotação, nível e dias por quantidade, períodos ou dias avulsos. 13º: antecipação ou acerto, com as respostas do ano e “Personalizar”. Terço de férias: inteiro ou proporcional, com dias, período e “Personalizar”. Licença-prêmio e férias em dinheiro, cada uma com dias, motivo e “Personalizar” |
| Descontos | Pensão alimentícia: percentual ou valor fixo, título e “Personalizar”. Abate-teto: estimativa, só para leitura |
| Créditos (avulsos), Descontos (consignações, faltas e avulsos) | Cartão “Ainda não entra na conta”, com as verbas que ficam fora do líquido |

- **Respostas iniciais:** o Escrevente Técnico Judiciário já vem escolhido, no primeiro grau, como nas folhas do PJU e do MPU, por decisão do usuário (28/12/2026). Vale também quando o cargo efetivo fica vazio numa troca de situação; quem está só em comissão escolhe a classe. Já vêm marcados a SPPREV sobre toda a base (sem o teto do INSS) e “Não desconta” no IAMSPE, por decisão do usuário (28/12/2026), para o líquido aparecer ao abrir; a etapa Previdência diz isso e deixa trocar. São padrões só da tela: o motor continua recusando a entrada sem essas respostas. Com pergunta em aberto, a tela não mostra quadro de perguntas, por decisão do usuário (28/12/2026): a barra diz quantas respostas faltam, o resumo lateral diz quais e o menu marca as etapas. Não é erro, e não há líquido até a última resposta.
- **Parcelas da tabela:** aparecem ao escolher o cargo, antes das respostas de previdência, pela mesma função do motor.
- **Trocas:** mudar de cargo mantém lotação e grau que existem na tabela nova. Mudar de situação aproveita o cargo que continua existindo: o efetivo nomeado mantém o cargo efetivo, e a classe em comissão passa de uma situação para a outra. Mudar para só comissão tira o cargo efetivo e as respostas da SPPREV; a idade e o IAMSPE ficam. Também saem o título que o cargo novo já exige, a gratificação que não vale para o cargo ou a lotação e, em só comissão, os décimos. O aviso diz o que saiu e permite desfazer.
- **Avisos:** a pendência aparece no cartão da verba e no resultado, na lista **Avisos**. A tela e as exportações não usam o rótulo “Líquido não definitivo” (decisão do usuário, 28/12/2026).
- **Tabelas usadas:** o resultado, o PDF e o Excel informam a vigência da SPPREV ou do INSS e da tabela do Imposto de Renda (`tablesUsed`, comum a todas as calculadoras).
- **Números:** percentuais, faixas de idade e limites mostrados na tela vêm da configuração.
- **Imagens da entrega 5a:** [1280 px](../tjsp/telas/fase5a-1280.webp), [390 px](../tjsp/telas/fase5a-390.webp) e [360 px](../tjsp/telas/fase5a-360.webp).

## Holerite salvo, PDF e Excel

- **O que é salvo:** respostas (`stateCivil`), memória com parcelas, bases, descontos e pendências (`stateCivilMemory`), memória do IRRF, linhas e totais.
- **Reabrir:** mostra as linhas, os totais e os avisos do dia em que foi salvo, mesmo que a configuração tenha mudado ou que o mês não esteja mais disponível. A tela avisa que os valores são os salvos.
- **Editar:** a primeira mudança recalcula tudo pelas regras atuais. A tela avisa e mostra o líquido que estava salvo. O registro só muda se a pessoa salvar de novo.
- **PDF e Excel:** cabeçalho com situação, cargo, referência, grau ou nível, lotação e previdência; linhas e totais iguais aos da tela; memória com avisos, códigos de folha e normas. O cabeçalho diz quando o líquido não é definitivo. A folha é reconhecida pelo próprio holerite, sem depender da configuração.
- **Troca de órgão:** ao entrar nesta folha, os dados da anterior são removidos; ficam nome, competência, dependentes e observações. Ao sair, saem cargo, previdência e IAMSPE. A tela avisa nos dois casos.

## Composição

| Rubrica | Conta | Natureza |
| --- | --- | --- |
| Padrão | `salary_bases`, por referência e grau ou nível | Permanente |
| Gratificação Judiciária | Percentual da lotação geral sobre o padrão 1-A | Permanente |
| Outras parcelas da tabela | Percentual sobre o 1-A, ou valor em reais na área da saúde | Permanente (T-08) |
| RETEJ | Percentual do padrão, só para o cargo que o tem | Permanente |
| Diferença de gabinete | GJ e parcela fixa do gabinete menos as da lotação geral | Não incorporada (T-08) |

- Nome, códigos, natureza e incidências de cada parcela vêm de `rubrics`. Parcela sem cadastro gera erro.
- Cada rubrica fecha em centavos uma vez, pelo modo de `cents_rounding`: a GJ e a parcela fixa são truncadas; as demais, arredondadas.
- `official_total_a` não entra na conta. É conferência de teste.
- Na área da saúde, a parcela fixa tem o mesmo valor da insalubridade média. O motor só soma as duas com a confirmação da pessoa.

## Efetivo em cargo em comissão

- **Conta:** as rubricas do cargo efetivo saem pela lotação geral e pelo grau da pessoa. A rubrica 004.900 paga a diferença, em duas partes, somadas em `stateCivilDifference.ts` (LC 1.111/2010, art. 6º; tutorial da SGP, “opção de vencimentos”):
  1. **Salário base:** padrão da classe menos o padrão do cargo efetivo e os décimos, com piso zero. Quem já ganha mais no cargo efetivo mantém o seu.
  2. **Outras parcelas:** GJ, parcela fixa e RETEJ da classe menos as do cargo efetivo.
- **Bruto da tabela:** é o total oficial da classe, mais o que o salário base com décimos passar do padrão da classe.
- **Décimos:** são abatidos porque já pagam parte da diferença. A parte que é Gratificação Judiciária (`incorporatedJudicialAmount`) não abate do salário base. Sem essa resposta, sai aviso (`decimos_na_diferenca`).
- **SPPREV:** só o cargo efetivo entra na base. A diferença entra com a opção pela base ampliada (Comunicado SGP 87/2025).
- **Opção pelo cargo efetivo** (LC 1.111/2010, art. 6º): paga só a tabela do cargo efetivo, na lotação informada. Nenhum ato lido diz se a folha paga outra parcela junto, por isso o aviso torna o líquido não definitivo.
- **Classe com total menor ou igual ao do cargo efetivo:** não há diferença, e a remuneração não cai. A tela avisa.
- **GJ menor e RETEJ:** a diferença compara o total das tabelas. Se a GJ do cargo exercido é menor, ou se a RETEJ do cargo efetivo é absorvida, sai aviso (`comissao_gj_menor`, `comissao_retej`). Na substituição, o aviso é o mesmo.
- **AQ:** incide sobre as duas partes e exige título acima da escolaridade dos dois cargos (art. 37-A, § 1º). O critério “inicial” da T-01 usa o grau A e o nível 1.
- **Gratificações:** valem as do cargo e da lotação em exercício. GDAC e representação saem com a nomeação.
- **Pendência:** a divisão segue a T-11, com aviso no cartão e no resultado.

## Adicionais e gratificações

Ordem da conta, sem volta a um passo anterior: tabela, gratificações, substituição, AQ, quinquênios e sexta-parte.

| Rubrica | Conta | Fonte |
| --- | --- | --- |
| GDAC, Pesquisador e Estenotipista | Percentual do 1-A, truncado. Entram nos quinquênios e na sexta-parte | LC 1.111/2010, art. 36; LC 1.217/2013, art. 11 |
| Representação | Valor do contracheque. Em branco, percentual do 1-A, com aviso. Fora dos quinquênios (T-14) | Relatório de Gestão 2025, sem ato que fixe o percentual |
| Representação incorporada | Valor informado. Entra nos quinquênios, na sexta-parte e na SPPREV. Sobre o AQ, a pessoa responde | Contracheque, código 005.001 |
| Insalubridade | Valor por grau. Fora do AQ, dos quinquênios e da sexta-parte (T-12) | Tabela do Estado |
| Décimos | Valor informado, parcela incorporada | Contracheque |
| AQ | Percentual do título sobre a base de cada natureza, em até três rubricas | LC 1.111/2010, arts. 37-A e 37-B |
| Quinquênios | Percentual por período, com o AQ na base (T-10) | LC 1.111/2010, art. 7º, I |
| Sexta-parte | Base com AQ e quinquênios, dividida pelo divisor cadastrado | LC 1.111/2010, art. 7º, II |

- **Título:** um só, acima da escolaridade do cargo. Cargo sem escolaridade confirmada aceita qualquer título, e a tela avisa.
- **SPPREV das gratificações:** GDAC, Pesquisador, Estenotipista, representação e insalubridade são não incorporadas. Só entram com a opção da pessoa (LC 1.012/2007, art. 8º, § 2º; Comunicado SGP 87/2025, item 7).
- **Oficial de Justiça e graduação:** o cargo exige curso superior desde 18/09/2018 (LC 1.273/2015, art. 4º). A tela pergunta se a pessoa entrou antes (`prior_requirement`). Se entrou, a graduação gera AQ, com aviso (T-23). A resposta não vale para a comissão que exige curso superior.
- **Base do AQ:** parcelas da tabela no grau inicial (T-01), com a RETEJ (T-02). A diferença de comissão e a de substituição seguem o mesmo critério. O aviso só aparece quando o critério muda o valor.
- **AQ sobre gratificação:** nenhuma norma lida responde. A pessoa responde pelo contracheque, e a T-14 continua no resultado.
- **Naturezas:** quinquênios e sexta-parte saem em duas rubricas, permanentes com incorporadas e não incorporadas. A segunda só entra na SPPREV com a opção.
- **Aniversário:** conta o quinquênio completo até o dia 1º. O que se completa depois entra no mês seguinte, com aviso que torna o líquido não definitivo. Nenhum ato lido diz como a folha paga os dias restantes.
- **Troca de padrão pela pessoa:** o aviso da regra trocada deixa de aparecer, porque ela não foi usada.

## Substituição

Base: LC 1.111/2010, arts. 5º e 6º; Regulamento Interno, arts. 48 a 57.

- **Conta:** a mesma diferença da nomeação em comissão, com o salário base em separado e os décimos abatidos, dividida pelo divisor cadastrado e multiplicada pelos dias. Adicionais e gratificações ficam fora da diferença.
- **Designação ou eventual** (`substitutions[].designated`): a tela pergunta. A **designação em substituição ou em cargo vago** (`designacao`, código 011.002) entra nos quinquênios e na sexta-parte, também na média do 13º, como manda o tutorial da SGP. A **substituição eventual** (`substituicao`) fica fora, porque o tutorial não trata dela. Sem resposta, vale a conta da eventual, com aviso.
- **Divisor:** o Regulamento manda pagar a diferença, mas não diz o divisor nem como contar mês de 31 dias. O divisor é o de `substitution.month_day_divisor`. O mês inteiro paga a diferença inteira, e nenhum mês paga mais que ela. O aviso sempre aparece (A-8).
- **Meses:** cada mês usa a sua tabela e o cargo atual da pessoa. Mês sem tabela é recusado. Dias de ano anterior também, porque têm cálculo próprio de Imposto de Renda.
- **Dias:** data repetida ou mais dias que os do mês são recusados. Cargos e períodos do mesmo tipo somam em uma só rubrica, que fecha em centavos uma vez.
- **Bases:** IAMSPE e IRRF entram. SPPREV só com a opção pela base ampliada. Sobre o AQ, a pessoa responde.
- **Sem diferença:** se a tabela do cargo não passa da que a pessoa recebe, não há rubrica, e a tela avisa.
- **Gratificação que o cargo substituído não admite:** fica na conta, com aviso de que a folha pode suspendê-la nesses dias.
- **Cargos:** a tela oferece as 25 classes e cita na ajuda as que o art. 5º lista. A lista não está na configuração.

## Abono de permanência

Base: LC 1.354/2020, art. 28; Portaria TJSP 10.703/2025.

- **Conta:** `permanence_allowance.contribution_percent` da SPPREV do mês, já apurada sobre as outras parcelas. A SP-PREVCOM não conta.
- **Ordem:** é a última parcela do mês. Não entra na SPPREV, no AQ, nos quinquênios nem na sexta-parte.
- **Bases:** entra no IAMSPE e no IRRF do mês. No 13º e no terço, fica fora, com opção de incluir (T-17).
- **Valor diferente:** a pessoa pode informar outro percentual, até 100%, ou o valor do contracheque. Acima da SPPREV do mês, que é o limite da lei, sai um aviso.
- **Cargos com restrição** (`restricted_position_ids`): a portaria veda o abono a quem se aposenta pelas regras da EC 49/2020. O cálculo é recusado até a pessoa confirmar que o direito vem de regra anterior. Trocar de cargo apaga a confirmação.
- **Direito:** o simulador não confere os requisitos de aposentadoria. Quem está só em comissão não tem abono.
- **Vigência:** a Portaria 10.703/2025 vale para 2026. O percentual e os cargos de 2027 dependem de novo ato.
- **SPPREV do 13º:** a portaria fala da contribuição mensal, e a lei não diz se o abono cobre a do 13º. A conta não paga e avisa. Em “Personalizar 13º salário”, a pessoa pode marcar o abono sobre a SPPREV do 13º (`abono_sobre_13`). Ele entra no IAMSPE e no IRRF do 13º, e não na SPPREV.
- **Cargos em extinção** (`extinction_source`): a LC 1.354/2020, art. 28, § 6º, item 1, nega o abono, mas o item está suspenso por medida cautelar (ADI 2302728-33.2025.8.26.0000), e a portaria não cita estes cargos: Auxiliar de Administração Pública, Executivo Público, Auxiliar de Saúde, Enfermeiro e Médico. A conta paga, com aviso.

## Eventos: 13º

O 13º é pago junto da folha, mas fora dela: tem linhas, bases, descontos e Imposto de Renda próprios. Incluir o evento não muda bruto, bases, descontos nem imposto do mês. O líquido e os totais do holerite somam o mês e os eventos.

Base: LC 644/1989, arts. 1º a 3º; Decreto 70.310/2025; Portaria TJSP 10.809/2026, art. 10; LC 1.012/2007, art. 10; Decreto-Lei 257/1970, art. 20.

- **Antecipação:** `thirteenth.advance_percent` das parcelas permanentes do mês anterior, sem desconto. Sem tabela do mês anterior, vale a do mês da folha, com aviso.
- **Parcela não incorporada na antecipação:** a diferença de comissão entra, com aviso e opção de retirar. O Decreto 70.310/2025 não deixa claro se ela sai na antecipação ou só no acerto.
- **Quem entrou no ano:** a antecipação não é proporcional. Com a data de ingresso no ano, sai aviso. O acerto compensa.
- **Acerto:** sai em dezembro ou no mês da saída. A conta não supõe ano inteiro: a pessoa responde. Quem não trabalhou o ano todo informa ingresso, saída ou afastamentos sem vencimentos.
- **Avos:** cada mês com `min_days_per_month` dias ou mais de serviço vale 1/12.
- **Mês de referência:** o último trabalhado no ano. É o da saída ou o anterior ao afastamento.
- **Parcelas permanentes:** entram as que têm incidência `yes` no 13º. As `option_off`, como o abono, aparecem desmarcadas em “Personalizar”.
- **Parcelas variáveis (`average`):** insalubridade, representação e substituição entram pela média do ano, dividida por 12. Na designação, a média leva junto os quinquênios e a sexta-parte. No ano completo, vale o maior entre a média e o valor do mês de referência (art. 1º, § 3º). No incompleto, só a média (art. 2º).
- **Substituição:** a pessoa informa o total recebido no ano. A lei manda atualizar para os valores de dezembro; a conta não atualiza e avisa. Do mês de referência entram só os dias dele.
- **Arredondamento:** a soma em doze avos fecha em centavos uma vez, no fim.
- **Descontos:** SPPREV ou INSS, SP-PREVCOM, IAMSPE e IRRF incidem sobre o 13º inteiro, no acerto, com as tabelas do mês da folha.
- **Antecipação já recebida:** resposta obrigatória, com 0 permitido. É abatida uma vez, como desconto, sem reduzir base nem imposto. O que passa do 13º vira aviso, não valor negativo.
- **SP-PREVCOM (T-21):** a Lei 14.653/2011, art. 29, não diz se incide sobre o 13º. O padrão é incidir, com aviso e opção de retirar.
- **Bruto do demonstrativo:** prevalece sobre a composição. As bases seguem a proporção das parcelas marcadas.
- **Falta de regra:** parcela sem incidência definida ou rubrica do evento sem cadastro gera erro, nunca zero.

## Eventos: terço de férias

Mesmas regras de separação do 13º: linhas, bases, descontos e Imposto de Renda próprios, sem mudar a folha do mês.

Base: Lei 10.261/1968, arts. 177 e 177-A (LC 1.437/2025); Portaria TJSP 10.809/2026, arts. 4º, 5º e 9º; Comunicado SGP 39/2026.

- **Conta:** parcelas marcadas × dias ÷ `month_day_divisor` ÷ `third_divisor`, fechada em centavos uma vez.
- **Dias de direito:** resposta obrigatória. São `entitlement_days` ou, com mais de 10 ausências no ano anterior, `reduced_entitlement_days`.
- **Inteiro:** é a regra. O terço de todos os dias de direito sai no primeiro período.
- **Proporcional:** depende de opção feita antes das férias. Paga o terço dos dias deste período.
- **Fracionamento:** até `max_periods` períodos, com ao menos `min_period_days` dias cada um. Menos que isso, só o saldo que completa as férias. Soma acima dos dias de direito é recusada.
- **Mês de referência:** o do início das férias. Mês sem todas as tabelas, como 01/2027, usa a do mês da folha, com aviso.
- **Composição:** entram as parcelas com incidência `yes` em `vacation`. Substituição e abono aparecem desmarcados: a substituição só segue nas férias depois de um ano.
- **SPPREV:** não incide por padrão (T-13), com opção de descontar. Com a opção, a contribuição é a diferença entre a do mês com o terço e a do mês.
- **INSS de quem está só em comissão:** incide, pela mesma diferença e com um só teto. Nenhum ato lido diz como a folha mostra o valor; sai aviso.
- **SP-PREVCOM:** não incide. A Lei 14.653/2011, art. 29, § 2º, limita a base a vencimento e vantagens permanentes.
- **IAMSPE e IRRF:** incidem. O IRRF é calculado à parte.
- **Recálculo:** se a remuneração ou os dias de direito mudarem depois, o Tribunal acerta a diferença (art. 9º, § 3º). A conta não faz esse acerto.

## Eventos: licença-prêmio e férias em dinheiro

Cada verba é um evento, com as mesmas regras de separação do 13º. As duas usam a rubrica `pecunia`.

Base: Portaria TJSP 10.809/2026, art. 8º, para as férias. Base e limites da conta seguem pendentes (T-18).

- **Conta:** parcelas marcadas do mês × dias ÷ `leave_cash.month_day_divisor`, fechada em centavos uma vez. O valor do demonstrativo prevalece.
- **Composição:** entram as parcelas do mês que não são indenizatórias. As de `leave_cash.optional_rubrics` (substituição e abono) aparecem desmarcadas.
- **Terço:** só nas férias, e só se ainda não foi pago (art. 8º, § 3º). A pessoa responde.
- **Imposto de Renda:** a pessoa diz se os dias não foram gozados por necessidade do serviço. Com “Sim”, não há imposto. Com “Não”, a verba soma com os rendimentos do mês e o evento paga só a diferença do imposto, com aviso. Duas verbas tributadas somam entre si.
- **SPPREV, INSS, SP-PREVCOM e IAMSPE:** não incidem. Quem contribui ao IAMSPE recebe aviso.
- **Limites:** o simulador não confere programa, saldo nem o máximo de dias.
- **Sem resposta:** dias, motivo ou terço em aberto impedem o cálculo.

## Pensão alimentícia

Segue a seção 4.3 de `PROJECT_RULES.md` e usa a conta comum à folha militar (`stateAlimony.ts` e `stateAlimonyMonth.ts`).

- **Título:** a pensão só reduz o IRRF com decisão judicial, acordo homologado ou escritura pública. Sem resposta, é só desconto, com aviso.
- **Percentual:** incide sobre os créditos marcados menos os abatimentos marcados. Pensão e imposto dependem um do outro, e a apuração se repete até o centavo estabilizar.
- **Padrão da base (T-22):** `alimony.versions[].included_default`. Começam abatidos SPPREV ou INSS e IRRF; IAMSPE e SP-PREVCOM começam fora. Quem define a base é a decisão. O aviso some quando a pessoa aplica “Personalizar”.
- **13º e terço:** cada um tem a sua linha de pensão, deduzida no IRRF dele. A pessoa pode retirar.
- **Verbas em dinheiro:** ficam fora da base, com opção de incluir. Sobre verba isenta, a pensão não reduz imposto.
- **Antecipação do 13º:** sai sem pensão, com aviso. O acerto calcula a pensão sobre o 13º inteiro. O que já foi descontado na antecipação é informado e abatido uma vez.
- **Valor fixo:** sai só na folha do mês. Havendo evento na folha, sai aviso.
- **Em branco:** percentual ou valor vazio, zero ou negativo é recusado.
- A pensão não muda SPPREV, INSS, SP-PREVCOM nem IAMSPE.

## Auxílios

Base: Regulamento Interno, arts. 118 a 127; Portarias TJSP 10.823, 10.841, 10.854 e 10.855/2026.

| Rubrica | Conta |
| --- | --- |
| Auxílio-alimentação | `benefits.food.daily_amount` × dias trabalhados, presenciais ou remotos |
| Auxílio-transporte | `benefits.transport.daily_amount` × dias presenciais, sem cota-parte |
| Auxílio-saúde | Valor da faixa de `benefits.health.age_bands` pela idade do titular |
| Creche-escola e filho com deficiência | `benefits.childcare.amount` ou `disability_amount`, por filho |

- **Créditos isentos:** entram no bruto e no líquido, em nenhuma base. Não mudam SPPREV, INSS, SP-PREVCOM, IAMSPE nem IRRF, e ficam fora do 13º, do terço e das verbas em dinheiro.
- **Dias:** inteiros. Os presenciais não passam dos trabalhados, e nenhum passa dos dias do mês. Campo em branco não entra.
- **Pensão:** no percentual, aparecem desmarcados na base, com opção de incluir.
- **Pendências:** T-20 (sem IRRF) e T-09 (saúde e creche fora do IAMSPE), com aviso.
- **Não calculado:** acréscimo de saúde por deficiência ou doença grave, limites de idade da creche, não acumulação e desconto por falta.

## Diligências do Oficial de Justiça

Base: NSCGJ, Tomo I, arts. 1.037, 1.040, 1.045 e 1.046; Provimento CG 3/2026 e Comunicado CG 385/2026; Comunicados CG 243, 407, 774 e 960/2026.

| Parcela | Conta |
| --- | --- |
| Valor recebido | O que a pessoa informar. Prevalece sobre as quantidades |
| Cotas da justiça gratuita | Quantidade × `warrant_reimbursement.notices[mês].quota_value` |
| Antecipação | `notices[mês].advance_amount`, quando recebida |
| Mandado pago com deslocamento | Quantidade × `displacement_units` UFESPs × `officer_share` |
| Mandado pago sem deslocamento | Quantidade × `no_displacement_units` UFESPs × `officer_share` |

- **Fora da folha:** quadro e total próprios. Não entram no bruto, no líquido, nas bases, na SPPREV, no IAMSPE nem no IRRF, nem nas linhas do holerite.
- **UFESP:** a da data do depósito da guia (art. 1.040, § 1º), inclusive na virada do ano. A regra de 95% vale para mandados cumpridos desde 05/2026.
- **Mês de cumprimento:** escolhe o comunicado. Sem comunicado do mês na configuração, só o valor informado é aceito. Hoje há 02, 04, 08 e 10/2026.
- **Cargo:** só Oficial de Justiça fora de cargo em comissão. Trocar de cargo retira as diligências e avisa.
- **Centavos:** cada linha fecha uma vez, ao mais próximo.
- **Pendências:** T-19 e a de arredondamento, sem efeito no líquido.
- **Não calculado:** cotas de mandados gratuitos cumpridos a distância, cota adicional de plantão e de acumulação, agrupamento de mandados pagos no mesmo endereço, rateio da antecipação e teto de cotas. A conta por quantidades sempre mostra o aviso `diligencias_nao_calculadas`; com o valor informado, ele não aparece.

## Descontos

Cada base é somada em separado, pela incidência de cada parcela. `yes` entra, `no` não entra e `option_off` entra só com a opção, que vale apenas para a SPPREV. Qualquer outra incidência em uma base do mês gera erro.

| Desconto | Base | Conta | Fonte |
| --- | --- | --- | --- |
| SPPREV | Parcelas da SPPREV, até o teto do RGPS para quem está limitado | Por faixa, arredondada só no total | LC 1.012/2007, art. 8º; LC 1.354/2020 |
| INSS | Parcelas tributáveis, até o teto do RGPS | Por faixa de `rgps_tables`, um só vínculo | Portaria Interministerial MPS/MF 13/2026 |
| SP-PREVCOM | O que passa do teto do RGPS na base da SPPREV | Percentual informado | Lei 14.653/2011, arts. 29 e 30 |
| IAMSPE | Parcelas do IAMSPE | Titular, beneficiários e agregados, cada um pela própria idade e em linha separada | Decreto-Lei 257/1970, art. 20 |
| IRRF | Parcelas do IRRF menos a dedução mais vantajosa | Módulo comum `stateIncomeTax.ts`: legal ou simplificada, tabela e redutor | Lei 15.270/2025 |
| Pensão alimentícia | Créditos marcados menos abatimentos marcados, ou nenhuma no valor fixo | Percentual ou valor informado, no módulo comum `stateAlimony.ts` | Lei 9.250/1995, art. 4º, II |

- **Deduções legais do IRRF:** SPPREV ou INSS, SP-PREVCOM, dependentes e pensão alimentícia com título. O IAMSPE não deduz.
- **SP-PREVCOM no IRRF:** até a alíquota do patrocinador (7,5%), a dedução não se sujeita ao limite de 12% (Lei 9.532/1997, art. 11, § 6º). Alíquota maior é recusada.
- **Parcelas não incorporáveis na SP-PREVCOM:** a Lei 14.653/2011, art. 29, § 2º, item 2, só as inclui por opção expressa da pessoa. A opção “contribuir também sobre” (`includeOptionalParcels`) serve às duas: leva as parcelas à SPPREV, até o teto, e à SP-PREVCOM, no que passar. **Não calculado:** quem fez a opção só na SP-PREVCOM. O resultado é o mesmo quando as parcelas permanentes já alcançam o teto. Abaixo dele, faltam o regulamento do plano e um contracheque que mostrem a base da SPPREV.
- **Remuneração até o teto:** a SP-PREVCOM fica em zero. A adesão sem patrocinador (Lei 14.653/2011, art. 29, § 1º) não é calculada.
- **INSS:** a conta é própria, em aritmética exata. A função federal usa ponto flutuante e erra um centavo em R$ 1.621,00.

### Ajuda para “previdência limitada ao teto do INSS” (T-16)

> Veja no contracheque se a base da SPPREV para no teto do INSS. O regime complementar vale no TJSP desde 23/06/2014. Quem ingressou depois costuma ter o limite. Quem ingressou antes só tem o limite se aderiu ao regime complementar. Quem veio de outro cargo público, sem intervalo, pode ter mantido a regra antiga.

## Abate-teto

Base: CE/SP, art. 115, XII e § 7º; [Resolução CNJ nº 14/2006](https://atos.cnj.jus.br/atos/detalhar/178), arts. 2º a 4º. Limite: 90,25% do subsídio do STF, R$ 41.845,49 em 12/2026, em `constitutional_ceiling_subcap`.

- **Desligado:** `abate_teto_activation` está com `enabled: false`. A folha mostra a estimativa e não muda bases, descontos, linhas nem líquido.
- **Onde aparece:** no cartão da etapa Descontos, na memória, no PDF e no Excel. No resultado, o cartão só aparece quando há excesso, ou pode haver.
- **Matriz:** `abate_teto_rules`, por `id` da rubrica. É ela que vale na conta. O campo `bases.ceiling` da rubrica é só referência.

| Enquadramento | Verbas | Efeito |
| --- | --- | --- |
| `monthly` | Padrão, GJ, outras parcelas da tabela, RETEJ, gratificações, décimos, comissão, substituição, AQ, quinquênios, sexta-parte e insalubridade | Entram na soma do mês |
| `separate` | 13º e terço de férias (Resolução, art. 3º, II e III) | Cada um é comparado sozinho com o limite |
| `excluded` | Auxílios alimentação, transporte, saúde e creche-escola; licença-prêmio e férias em dinheiro (art. 4º, I e III), a conferir | Fora da soma |
| `pending` | Abono de permanência (T-17), auxílio a filho com deficiência e diligências | Fora da soma, **com aviso** |

- **Verba fora da matriz:** é tratada como pendente.
- **Aviso da verba pendente:** sai sempre que ela é paga. Se ela pode criar ou aumentar o excesso, o aviso traz o valor e o líquido fica não definitivo.
- **Excesso com o corte desligado:** sai o aviso T-07, com o nome do evento quando o excesso é do 13º ou do terço.
- **Quando for ligado:** o excesso vira o desconto “Abate-teto constitucional”, antes de SPPREV, IAMSPE e IRRF, e reduz essas bases. O abono acompanha a SPPREV menor. O 13º e o terço têm corte próprio. Se a verba cortada não entra em todas as bases, a conta usa a maior retenção, com aviso: falta o critério do TJSP. Ligar exige homologação.
- **Recusa:** com o corte ligado, evento classificado como `monthly` gera erro, porque não há conta definida para ele.

## Busca e comparador

1. A busca da Home encontra o órgão pelos cargos da tabela e pelos nomes curtos “Escrevente” e “Assistente Social” (`catalogCareerAliases.ts`). O mesmo nome escolhe o cargo da folha do órgão aberto: “Oficial de Justiça” é cargo federal no PJU e cargo do TJSP aqui.
2. O órgão só aparece no comparador em `beta` ou `active`. Em `coming_soon`, o endereço com ele é ignorado.
3. A conta é a do motor (`stateCivilComparison.ts`), no mês atual ou no último com todas as tabelas, com aviso. Não há vigência futura.
4. Cada opção escolhe cargo, grau ou nível, cargo em comissão, lotação, título do AQ, quinquênios, idade, dias trabalhados e dias presenciais. A opção pelo vencimento do cargo efetivo, gratificações, insalubridade, substituição, eventos, auxílios por filho, diligências, previdência complementar e descontos pessoais ficam fora.
5. Auxílio que depende de dado em branco aparece como “Não informado”. Sem a idade, o IAMSPE usa a alíquota de quem não chegou à idade maior, e o simulador, aberto a partir da opção, pede a idade.
6. A idade não vai para o endereço da página.

## Guia e tabela

Desde 28/12/2026, os dois ficam em `src/content/arquivo`, fora do site. As regras abaixo valem se voltarem.

1. O guia `remuneracao-servidor-tjsp` e a tabela `tjsp` não trazem valores nem alíquotas no texto (regra 7.1).
2. A tabela por cargo usa `stateCivilPositionRows.ts`, que chama a conta das parcelas do motor, no grau ou nível inicial.
3. Os exemplos calculados aparecem com o órgão em `beta` ou `active`. Em `coming_soon`, mostram só o aviso de simulador em desenvolvimento. A tabela aparece sempre, porque lê a configuração do poder.
4. Os textos dizem que o abate-teto é só uma estimativa e não reduz o líquido. Ligar o corte exige revisar esses textos.

## Vigência

Cada bloco exige uma única versão, com fonte, que cubra o mês inteiro. Mês sem versão, com versão parcial ou com duas versões gera erro. Falta de regra nunca vira zero.

O mês só abre com SPPREV, INSS, IRRF e teto constitucional. `missingStateCivilTables` diz o que falta.

**Meses futuros** (decisão do usuário, 28/12/2026): quando todas as versões da SPPREV ou do INSS terminam antes do mês, a conta usa a última, para a pessoa simular salários futuros. Vale só para essas duas tabelas (`resolveMonthOrLatest`). Um buraco antes de uma versão nova, um período repetido ou parcial continuam sem regra.

- O resultado mostra a vigência da tabela usada e diz que ainda não há tabela de previdência para o mês.
- Cadastrada a tabela do ano, o mês passa a usá-la. Holerite salvo não muda.
- Evento de uma folha até 12/2026 com referência em mês estimado continua usando o mês da folha, com aviso.
- O comparador e os exemplos dos guias usam só tabelas publicadas.
- Hoje a SPPREV e o INSS acabam em 12/2026. A lista vai até o fim do ano seguinte.

## Pendências

- O padrão adotado e o aviso ficam na configuração (`pending` na parcela e `pending_id` na regra). Resolver uma pendência é mudar a configuração.
- A memória traz um aviso por código, com as parcelas envolvidas e se a confirmação pode mudar o líquido (`affectsNet`).
- Os descontos trazem dois avisos: **T-04** (centavos da SPPREV, da SP-PREVCOM e do IAMSPE, ainda sem holerite que confirme) e **T-16** (regime complementar, que só orienta a resposta).
- `definitive` só é verdadeiro sem pendência que mude o líquido. Enquanto a T-04 estiver aberta, o líquido do caso comum não é definitivo.
- Pendência de uma base só aparece quando essa base é usada. A dúvida sobre a RETEJ no AQ, por exemplo, não aparece em quem não tem AQ.

## Módulos

| Arquivo em `engine/modules/` | Papel |
| --- | --- |
| `stateCivilPayroll.ts` | Valida as entradas e monta o resultado |
| `stateCivilEarnings.ts` | Créditos do mês, na ordem da conta |
| `stateCivilFixedRemuneration.ts` | Parcelas da tabela de um cargo |
| `stateCivilCommission.ts` | Efetivo em comissão: dois cargos, diferença e opção |
| `stateCivilDifference.ts` | Diferença entre dois cargos: salário base em separado, décimos e avisos |
| `stateCivilBenefits.ts` | Auxílios do mês |
| `stateCivilWarrantReimbursement.ts` | Diligências do Oficial de Justiça |
| `stateCivilGratifications.ts` | Gratificações, insalubridade e décimos |
| `stateCivilSubstitution.ts` | Diferença por dia de substituição |
| `stateCivilQualification.ts` | AQ por natureza |
| `stateCivilServiceTime.ts` | Quinquênios e sexta-parte |
| `stateCivilParcels.ts` | Montagem da parcela, centavos e soma por base |
| `stateCivilPendencies.ts` | Avisos |
| `stateCivilDiscounts.ts` | Tabelas do mês, bases, IRRF e soma dos descontos |
| `stateCivilPension.ts` | SPPREV, INSS e SP-PREVCOM |
| `stateCivilHealthContribution.ts` | IAMSPE |
| `stateIncomeTax.ts`, `stateAlimony.ts`, `stateAlimonyMonth.ts`, `stateRounding.ts`, `stateRuleVersions.ts`, `stateServiceTime.ts` | Comuns à folha militar |

| Arquivo da tela e do estado | Papel |
| --- | --- |
| `stateCivilStateToParams.ts` | Respostas em aberto, meses disponíveis, trocas e parâmetros do motor |
| `stateCivilAddons.ts` | Gratificações oferecidas, perguntas dos adicionais e o que sai nas trocas |
| `stateCivilSections.ts` | Textos das 12 etapas, busca, marcadores e verbas fora da conta |
| `StateCivil*.tsx` | Etapas, cartões e memória |
| `stateCivilPayslip.ts` | Linhas do holerite, memória em texto e cabeçalho |
| `stateCivilSnapshot.ts` | Holerite reaberto e avisos de valor salvo ou recalculado |
| `stateCivilEvents.ts` | Peças comuns dos eventos: incidência, bases, descontos próprios, líquido e avisos |
| `stateCivilThirteenth.ts` | 13º: antecipação, avos, médias, acerto e abatimento |
| `stateCivilVacation.ts` | Terço de férias: dias, períodos, composição e conta |
| `stateCivilPermanence.ts` | Abono de permanência: restrição por cargo e valor |
| `stateCivilLeaveCash.ts` | Licença-prêmio e férias em dinheiro: dias, terço e imposto somado ao do mês |
| `stateCivilCeilingParcels.ts` | Abate-teto: parcelas, 13º e terço à parte, corte e avisos. O corte sai de `stateCeiling.ts`, comum à folha militar |
| `stateCivilAlimony.ts` | Pensão alimentícia: validação, eventos alcançados e avisos |
| `stateCivilEventAnswers.ts` | Perguntas em aberto dos eventos, ditas pelo motor |
| `stateCivilEventText.ts` | Conta dos eventos em texto, para tela, PDF e Excel |
| `statePayrollAuditRows.ts` | Memória da folha estadual, civil ou militar, para PDF e Excel |

## Testes

`npm run test:tjsp`. O teste `tests/stateCivilCalculator.test.tsx` percorre as etapas da tela, e o `tests/stateCivilHolerite.test.ts` confere salvar, reabrir, PDF, Excel e troca de órgão. O teste `tests/tjspFolhaBasica.test.ts` recompõe pelo motor os 702 totais do Anexo 03a e os 50 do Anexo 03b, parcela por parcela. O teste `tests/tjspDescontos.test.ts` confere os nove líquidos “sem auxílios” do plano (seção 10.1), as bordas de SPPREV, INSS e IRRF, o IAMSPE por idade e a independência das bases. O teste `tests/tjspAdicionais.test.ts` confere o tutorial da SGP por natureza, os líquidos com AQ, o Oficial 7R, os aniversários de 5 e 20 anos, as gratificações e a troca de padrão só pela configuração. O teste `tests/tjspComissao.test.ts` confere os dois líquidos de comissionado do plano, as 25 classes nos dois níveis, a base ampliada e a opção pelo cargo efetivo. O teste `tests/tjspEventos.test.ts` confere os eventos no motor, e o `tests/stateCivilEvents.test.tsx`, na tela. O teste `tests/tjspAuxilios.test.ts` confere os nove líquidos completos da seção 10.1, a independência das bases, 13 dias, as dez faixas de idade e as entradas recusadas. O teste `tests/tjspAbateTeto.test.ts` confere o limite em centavos, a verba pendente, o 13º e o terço à parte, o líquido igual com e sem a regra e a conta ligada. Os testes `tests/tjspSubstituicao.test.ts` e `tests/stateCivilSubstitution.test.tsx` conferem a substituição no motor e na tela. Os testes `tests/tjspRevisao.test.ts` e `tests/tjspRevisaoTela.test.tsx` conferem as correções da revisão independente, com a causa no nome de cada um.
