# TJSP: revisão independente, relatório final (fase 11)

**Conferido em:** 27/12/2026, sobre a `main` com a 11d (PR #181).  
**Plano:** [PLANO_TJSP_2026-12-26.md](../PLANO_TJSP_2026-12-26.md), seções 9.12, 10 e 12.  
**Detalhes:** [REGRAS.md](revisao/REGRAS.md) (11a), [RECALCULO.md](revisao/RECALCULO.md) (11b), [DIVERGENCIAS.md](revisao/DIVERGENCIAS.md) (11c e 11d), [PENDENCIAS_HOMOLOGACAO.md](PENDENCIAS_HOMOLOGACAO.md) e [FONTES_NORMATIVAS.md](FONTES_NORMATIVAS.md).

## 1. Resultado

- **A conta segue as normas lidas.** Dos 177 cenários comparados, nenhum tem diferença sem explicação. Toda diferença que resta tem pendência com código.
- **Nenhum holerite real foi conferido.** Até agora, nenhum foi enviado. Este é o principal critério que falta para o beta.
- **As fichas foram conferidas na fonte oficial:** 54 atos e 102 vínculos, sendo 53 Implementados, 40 A conferir e 9 que Requerem atualização. Só dois atos não foram localizados: o Comunicado SGP 94/2024 e o Provimento CG 3/2026. A migration delas foi aplicada em produção em 27/12/2026, com autorização.
- **O TJSP estava em `coming_soon` nesta revisão**, com o abate-teto desligado. A 11e não mudou nenhum cálculo.
- **Depois da revisão:** em 27/12/2026, o usuário autorizou o `beta` sem holerite real, com aviso mais forte (D-09, alternativa). O critério do holerite continua não atendido.

## 2. Como a revisão foi feita

| Subfase | O que fez | PR |
| --- | --- | --- |
| 11a | Regras tiradas direto das normas, sem olhar o motor. 752 totais oficiais recompostos dos PDFs. 21 lacunas, com as leituras possíveis | #175 |
| 11b | Recálculo em Python, sem usar o motor: 179 cenários | #177 |
| 11c | Comparação do motor com o recálculo: 21 causas de diferença, V-01 a V-21 | #179 |
| 11d | Correção de 9 causas, avisos nas demais e nova comparação | #181 |
| 11e | Fichas de normas, conferência final e este relatório | #183 |

### Quantos cenários bateram

`comparar.mjs` e `divergencias.py` foram rodados de novo na 11e. O resultado é igual ao da 11d.

| Conferência | Resultado |
| --- | ---: |
| Cenários do recálculo | 179 |
| Comparados com o motor | 177. P07 e P08 são de aposentado, fora do motor |
| Iguais já na leitura de partida do recálculo | 118 |
| Iguais quando o recálculo usa as mesmas leituras de lacuna do motor | 128 |
| Iguais com todas as causas conhecidas | 177 |
| Sem explicação | 0 |
| Casos avulsos iguais com todas as causas | 10 de 10 |
| Totais oficiais recompostos | 702 do Anexo 03a e 50 do Anexo 03b |

Tolerância: 1 centavo por rubrica, base e total.

### Limites

- **Conta contra conta, não contra a folha.** Os dois lados partem das mesmas normas. Uma leitura errada comum aos dois não aparece.
- **Lacuna continua lacuna.** Onde a norma não responde, bater significa só que os dois lados fazem a mesma conta para a mesma leitura.
- **Duas fontes só foram lidas em cópia de associação:** o Comunicado SGP 94/2024 e o tutorial da SGP. O tutorial oficial pede login. Ele sustenta parte das correções V-02, V-12, V-13 e V-17.
- **O Provimento CG 3/2026 não foi localizado.** A regra foi lida nas Normas de Serviço compiladas e no Comunicado CG 385/2026.
- **A Constituição Federal foi lida no site da Câmara,** porque o Planalto não respondeu. Pelo mesmo motivo, o subsídio do STF e a tabela do IRRF, já usados pelos outros órgãos, não foram relidos.
- **Período:** 07 a 12/2026. Janeiro de 2027 só abre com as tabelas oficiais (T-15).
- **Quantidade de décimos:** a conta de décimos por ano não foi testada. O motor recebe o valor em reais.

## 3. Causas das diferenças

**Efeito** é quanto a causa mudava o líquido do motor na 11c, no caso maior. Sinal negativo: o motor pagava menos que o recálculo. As correções são todas do PR #181. Os testes estão em `tests/tjspRevisao.test.ts`, no teste com o código da causa.

### Corrigidas

| Causa | Efeito | Prova | Decisão e correção |
| --- | ---: | --- | --- |
| V-02 Substituição fora dos quinquênios e da sexta-parte | −3.009,52 (D05) | Tutorial da SGP: o código 011.002 entra nos adicionais | Entra na **designação**. Na eventual, continua fora, com aviso (T-11). A tela pergunta o tipo |
| V-06 Representação incorporada sem campo | −868,63 (G06) | Rubrica 005.001, permanente | Campo próprio, com reflexos |
| V-08 Escolaridade errada em dois cargos | −643,79 (Z03) | LC 1.111, Anexo VII, Subanexo 2 | Auxiliar e Oficial de Gabinete passam a exigir ensino médio |
| V-09 Oficial de Justiça antigo sem AQ de graduação | −635,52 (Q06) | LC 1.111, art. 37-A, § 1º; LC 1.273, disposição transitória | A tela pergunta sobre o ingresso. Aceita a graduação, com aviso (T-23) |
| V-12 Décimos pagos duas vezes na comissão | +297,92 (C02) | Exemplo do tutorial da SGP | Os décimos abatem do salário base da diferença |
| V-13 GDAC, Pesquisador e Estenotipista na SPPREV | −292,26 (G04) | Comunicado SGP 87/2025, item 7; LC 1.012, art. 8º | Só entram por opção da pessoa |
| V-16 Representação com valor fixo | +205,66 (G05) | Comunicado SGP 94/2024 traz outro valor | A pessoa pode informar o valor do contracheque |
| V-17 Padrão do efetivo maior que o da comissão | −189,17 (B06) | Tutorial da SGP, opção de vencimentos | O salário base é comparado em separado, com piso zero |
| V-20 Insalubridade fora da base ampliada | +27,49 (G08) | LC 1.012, art. 8º, § 2º | Entra na SPPREV por opção |

### Mantidas, por falta de prova

| Causa | Efeito | Por que ficou | Pendência | Aviso ou teste |
| --- | ---: | --- | --- | --- |
| V-01 Sem abono sobre a SPPREV do 13º | −4.089,86 (T15) | A lei não diz se o abono cobre o 13º | T-25 | Aviso e opção de incluir, testados |
| V-03 Antecipação do 13º com a diferença de comissão | +1.971,44 (T18) | Os atos divergem. Dezembro compensa | T-13 | Aviso, testado |
| V-04 GJ da comissão menor que a do efetivo | −1.018,48 (E03) | Nenhum ato diz qual GJ fica | T-11 | Aviso, testado |
| V-05 RETEJ do Oficial descontada da comissão | −1.010,10 (C05) | A lei incorpora a RETEJ, mas ela paga trabalho externo | T-11 | Aviso, testado |
| V-07 Acréscimo de 50% do auxílio-saúde | −725,00 (X02) | A Portaria 10.855/2026 não o cita | T-29 | Aviso na ajuda do cartão |
| V-10 Antecipação de 50% sem proporção | +565,21 (T10) | O decreto não fala em avos. Dezembro compensa | T-28 | Aviso, testado |
| V-11 Excedente de gabinete não incorporado | +374,13 (A25) | A LC 1.012 apoia o motor, mas falta o ato da parcela | T-08 | Aviso |
| V-14 RETEJ e adicional da tabela na base do AQ | +243,68 (E02) | A lei favorece a RETEJ; o tutorial só mostra padrão e GJ | T-02 e T-08 | Aviso e opção de retirar a RETEJ |
| V-15 AQ pelo grau inicial | −216,01 (E02) | Decisão do plano (D-05). A 11d só deu o mesmo critério à substituição | T-01 | Opção pelo grau atual; critério testado |
| V-18 IAMSPE não abate da base da pensão | −161,67 (N05) | Quem define é a decisão ou o acordo | T-22 | Opção para cada desconto |
| V-19 IAMSPE fora de saúde, creche e verbas em dinheiro | +93,36 (L03) | A letra da lei é contra o motor. Decisão sua no plano (D-06) | T-09 e T-18 | Aviso |
| V-21 Mandados a distância, plantão, acumulação e agrupamento | −258,49 (M02), fora do líquido | A regra existe, mas a conta não foi feita | **T-32**, nova | Aviso, testado |

A V-21 era a única diferença sem código. A T-32 foi criada na 11e para isso.

### Erros do recálculo

O motor já estava certo nos três. Foram corrigidos na 11c (PR #179).

| Erro | Prova | Efeito |
| --- | --- | --- |
| SP-PREVCOM sobre toda a remuneração | Lei 14.653/2011, art. 29, § 2º, item 2 | P03: de 14.731,95 para 15.390,92 |
| Terço de férias sem INSS para quem só tem comissão | Lei 8.212/1991, art. 28, § 9º, “d” | Avulso Z01: de 5.812,02 para 5.587,48 |
| Graduação paga a Estatístico, Advogado e Assistente Judiciário | LC 1.235/2014, Lei 14.783/2012 e LC 1.172/2012 | Q07: de 9.184,64 para 8.641,78. Q10: de 9.716,89 para 9.143,55 |

## 4. Fichas de normas

Migration `20261229110000_tjsp_normative_review.sql`, testada em banco limpo, aplicada duas vezes e com edição feita no painel, que fica preservada. Aplicada em produção em 27/12/2026, com autorização do usuário, em cinco partes seguidas por causa do tamanho. No banco limpo, as partes dão o mesmo resultado do arquivo inteiro.

- **O que mudou:** os 39 vínculos antigos foram corrigidos. Os que tinham só parte pendente foram separados. 21 atos ganharam vínculo do TJSP.
- **Lei 12.237/2006:** cadastrada, com a revogação pela LC 1.273/2015.
- **Atos de outros órgãos:** só ganharam ou tiveram corrigido o vínculo do TJSP.
- **Não cadastrados:**
  - Portarias 10.627 e 10.702/2025: só formam equipes;
  - IRDR Tema 40 e PUIL 052: teses judiciais;
  - relatórios de gestão, tutorial da SGP e página da SGGD: não são atos normativos;
  - Leis 7.524/1991 e 6.248/1988: só citadas em outros atos;
  - Leis federais 9.250/1995, 15.270/2025 e 15.191/2025, EC 135/2024 e Portaria Interministerial 13/2026: já têm vínculo global.

### Correções achadas na leitura

| Ponto | Correção |
| --- | --- |
| LC 1.437/2025, art. 177 do Estatuto | Efeitos desde 01/01/2026, e não 23/12/2025. O art. 177-A vale desde a publicação |
| Decreto 70.310/2025 | Valem os arts. 1º, 2º e 4º. O 5º é dos policiais militares |
| Portaria 10.855/2026 | As faixas de idade estão no art. 2º, e não no 3º |
| LC 1.217/2013, art. 11 | O nome é Gratificação pelo Desempenho de Atividades Cartorárias |
| Links do DEJESP | A página indicada estava uma à frente da certa em oito atos, nas fichas ou em `FONTES_NORMATIVAS.md` |
| Tabela do IAMSPE | O art. 20, § 2º, do Decreto-Lei 257/1970 é publicado como imagem. Foi lida e confere com a configuração |

**Dois pontos da configuração ficaram para outro PR,** porque não mudam a conta: cinco links do DEJESP em `source` têm a página deslocada, e a licença-prêmio em dinheiro cita o Estatuto, cujos arts. 215 e 216, que a previam, foram revogados pela LC 644/1989.

### Implementados (53)

Dispositivo lido na fonte, teste que passa e evidência no vínculo.

| Ato | Regras |
| --- | --- |
| LC 1.111/2010 | Padrão e Gratificação Judiciária; Quinquênios e sexta-parte; RETEJ; AQ: título aceito; Pesquisador e Estenotipista |
| LC 1.217/2013 | Padrões de vencimento; Gratificação pelo Desempenho de Atividades Cartorárias (GDAC); Nível 2 dos cargos em comissão |
| LC 1.273/2015 | RETEJ e referência do Oficial de Justiça |
| LC 1.441/2026 | Adicional de Qualificação |
| LC 1.437/2025 | Terço no primeiro período de férias; Férias em até três períodos |
| LC 1.012/2007 | SPPREV do servidor ativo |
| LC 1.354/2020 | Alíquotas progressivas da SPPREV |
| Lei 14.653/2011 | SP-PREVCOM |
| DL 257/1970 | IAMSPE |
| LC 644/1989 | 13º salário |
| Decreto 70.310/2025 | 13º salário |
| Lei 10.261/1968 | Férias |
| LC 1.172/2012 | Escolaridade do Assistente Judiciário |
| LC 1.235/2014 | Escolaridade do Estatístico Judiciário |
| Lei 14.783/2012 | Escolaridade do Advogado |
| Constituição Estadual | Quinquênios e sexta-parte; Terço de férias |
| Portaria SPPREV-PRES 25/2026 | SPPREV do servidor ativo |
| Lei federal 8.212/1991 | INSS de quem está só em comissão |
| Lei federal 9.532/1997 | Dedução da SP-PREVCOM no IRRF |
| Comunicado DICAR 88/2024 | UFESP nas diligências |
| Comunicado DICAR 88/2025 | UFESP nas diligências |
| Comunicado DICAR 89/2026 | UFESP nas diligências |
| Resolução 1.014/2026 | Gratificação Judiciária; GDAC, Pesquisador e Estenotipista |
| Resolução 1.015/2026 | Auxílio-transporte |
| Portaria 10.823/2026 | Auxílio-transporte |
| Portaria 10.841/2026 | Auxílio-alimentação |
| Portaria 10.854/2026 | Creche-escola e filho com deficiência |
| Portaria 10.855/2026 | Auxílio-saúde |
| Portaria 10.809/2026 | Férias em até três períodos e terço; Antecipação do 13º |
| Portaria 10.703/2025 | Abono de permanência |
| Comunicado SGP 45/2026 | Adicional de Qualificação |
| Comunicado SGP 39/2026 | Férias, terço e antecipação do 13º |
| Comunicado SGP 87/2025 | Base da SPPREV |
| Comunicado CG 243/2026 | Diligências do Oficial de Justiça |
| Comunicado CG 407/2026 | Diligências do Oficial de Justiça |
| Comunicado CG 774/2026 | Diligências do Oficial de Justiça |
| Comunicado CG 960/2026 | Diligências do Oficial de Justiça |
| Comunicado CG 385/2026 | Início das novas regras de diligências |
| NSCGJ, Tomo I | Mandados pagos; Mandados gratuitos |
| Regulamento Interno | Auxílio-transporte; Auxílio-alimentação |
| Anexos 03a e 03b (Resolução CNJ 102) | Totais por cargo, grau e nível |

### Requerem atualização (9)

| Ato | Regra | Dispositivo | O que falta |
| --- | --- | --- | --- |
| LC 1.012/2007 | SPPREV de aposentados e pensionistas | Art. 9º | O simulador só calcula a folha de ativos. Falta a folha de aposentados e pensionistas. |
| LC 506/1987 | Trabalho noturno | Arts. 1º a 7º | O simulador não calcula. Faltam campo de horas, divisor por jornada e a vedação para quem recebe representação. |
| Lei 10.261/1968 | Diárias | Arts. 144 a 147 | O simulador não calcula. Falta o ato do TJSP com os valores (T-06). |
| Lei 10.261/1968 | Serviço extraordinário | Arts. 135 e 136 | O simulador não calcula. Faltam campo de horas, divisor e limites. |
| Portaria SPPREV-PRES 25/2026 | SPPREV de aposentados e pensionistas | Anexo II | O simulador só calcula a folha de ativos. Falta a folha de aposentados e pensionistas. |
| Lei federal 9.532/1997 | SP-PREVCOM acima do patrocínio | Art. 11, caput e § 7º | O simulador não calcula contribuição acima de 7,5% nem a declaração anual. |
| Comunicado SGP 45/2026 | Diferenças do AQ de 6 a 31/05/2026 | Texto do comunicado | O simulador não calcula atrasados. Falta a conta de diferenças de meses anteriores. |
| NSCGJ, Tomo I | Mandados a distância, plantão, acumulação e agrupamento | Art. 1.036, §§ 1º a 3º e 5º; art. 1.037, II; arts. 1.052 e 1.053 | O simulador não calcula. A pessoa informa as cotas já contadas ou o valor pago, com aviso (T-32). Faltam campos para cada caso. |
| Regulamento Interno | Diárias | Arts. 128 a 135 | O simulador não calcula. Falta o ato com os valores (T-06). |

### A conferir (40)

| Ato | Regra | Dispositivo | O que falta |
| --- | --- | --- | --- |
| LC 1.111/2010 | Quinquênio que se completa no meio do mês | Art. 7º, I | A conta paga a partir do mês seguinte, com aviso (A-6). Falta holerite do mês do aniversário. |
| LC 1.111/2010 | AQ em cargo sem escolaridade confirmada | Art. 37-A, § 1º | A conta aceita a graduação, com aviso (T-24). Falta a lei do cargo ou o edital. |
| LC 1.111/2010 | Base e reflexos do AQ | Art. 37-A, § 4º, e art. 37-B, caput | Mudam o valor: grau usado (T-01), RETEJ na base (T-02), SPPREV (T-03), quinquênios e sexta-parte (T-10) e gratificações na base (T-14). |
| LC 1.111/2010 | Substituição e opção | Arts. 5º e 6º | A lei não diz como dividir a diferença nem os reflexos (T-11, A-7 e A-8). Falta holerite. |
| LC 1.111/2010 | Cargos em extinção | Art. 38 | A conta paga o abono de permanência nesses cargos, com aviso. A lei o nega, mas a regra está suspensa (T-27). |
| LC 1.217/2013 | Criação do AQ | Art. 2º | Os percentuais mudaram com a LC nº 1.441/2026. A base segue pendente (T-01, T-02 e T-10). |
| LC 1.273/2015 | Curso superior do Oficial de Justiça | Art. 1º e Disposição Transitória, artigo único | A tela pergunta e cita os concursos. Para quem se enquadra, a graduação gera AQ, com aviso (T-23). |
| Lei 12.237/2006 | Curso superior do Oficial de Justiça | Art. 1º | Falta saber o que os editais do período pediam. Se pediam curso superior, a graduação não gera AQ. Hoje a conta não muda pela data (T-23). |
| LC 1.012/2007 | Base da SPPREV | Art. 8º, § 1º | Segue pendente para o AQ (T-03), as gratificações (T-14), a insalubridade (T-12), a parcela fixa (T-08) e os auxílios (T-09). |
| LC 1.012/2007 | Abono de permanência | Art. 11 | A lei não diz se cobre a contribuição sobre o 13º (T-25). |
| LC 1.354/2020 | Abono de permanência | Art. 28, §§ 1º, 2º e 6º | A conta paga nos cargos em extinção, com aviso (T-27). O item 1 do § 6º está suspenso na ADI nº 2302728-33.2025.8.26.0000. Sobre o 13º, veja a T-25. |
| Lei 14.653/2011 | SP-PREVCOM sobre o 13º | Art. 29, § 2º | A conta inclui o 13º, com opção de retirar (T-21). Falta o regulamento do plano ou um demonstrativo. |
| DL 257/1970 | Base do IAMSPE | Art. 20, § 3º | A lista de exclusões não cita auxílio-saúde, creche nem verbas em dinheiro. A conta os deixa fora, com aviso (T-09 e T-18). |
| LC 644/1989 | Composição do 13º | Art. 1º, §§ 1º, 2º e 4º | Padrão por parcela, com opção de trocar (T-08, T-13, T-14, T-17 e A-9). Falta demonstrativo do 13º. |
| Decreto 70.310/2025 | Base da antecipação do 13º | Art. 1º, I | O decreto não trata de quem entrou no ano (T-28), da diferença de comissão (T-13) nem da pensão alimentícia (A-12). |
| LC 432/1985 | Insalubridade | Arts. 3º, 3º-A e 7º | O texto só traz valores até 2012, e a lei fala da administração centralizada e das autarquias. Faltam o ato com os valores no TJSP e as incidências (T-12). |
| LC 1.361/2021 | Insalubridade | Art. 24, IV, e art. 29, I, "d" | O art. 24, IV, vale desde 01/01/2022. O valor pago no TJSP segue pendente (T-12). |
| Lei 10.261/1968 | Licença-prêmio em dinheiro | Arts. 209 a 214 | A conta usa dias informados × remuneração ÷ 30. Faltam o ato do programa, a base e os descontos (T-18 e A-11). |
| Lei 18.373/2025 | Cargos em extinção | Art. 1º, I e II | Aviso no abono de permanência, que a conta paga (T-27). |
| Constituição Estadual | Teto do Judiciário | Art. 115, XII e § 7º | A tela só estima o excesso, sem descontar. Faltam a homologação e a natureza de algumas verbas (T-07 e A-13). |
| Constituição Estadual | Décimos incorporados | Art. 133 | Revogado pela EC nº 49/2020, que ressalvou quem já tinha cumprido os requisitos. A pessoa informa o valor. A redução da diferença de comissão segue a T-11. |
| Instrução Conjunta 01/2017 | Regime complementar | Item 3 | A pessoa responde se está limitada ao teto. A data e a continuidade do vínculo mudam a resposta (T-16). |
| Lei federal 7.713/1988 | IRRF sobre auxílios em dinheiro | Art. 3º, § 4º, e art. 6º, I e II | A conta não cobra imposto sobre os auxílios, com aviso (T-20). |
| Lei federal 7.713/1988 | IRRF das diligências | Art. 3º, § 4º | A conta trata as diligências como ressarcimento, sem imposto (T-19). Falta o informe de rendimentos do Oficial. |
| Constituição Federal | Teto remuneratório | Art. 37, XI e § 11 | Limite cadastrado. A tela só estima o excesso, sem descontar (T-07). |
| Lei federal 8.212/1991 | INSS sobre o terço de férias | Art. 28, I | A conta soma o terço à base do mês, com um só teto (A-10). Falta demonstrativo de férias de quem está só em comissão. |
| Resolução 14/2006 (CNJ) | Verbas do teto | Arts. 2º, 3º e 4º | A tela só estima o excesso, sem descontar. Faltam a homologação e o enquadramento do auxílio a filho com deficiência e das diligências (T-07, T-17 e A-13). |
| Resolução 1.014/2026 | Reflexos da GDAC, Pesquisador e Estenotipista | Arts. 2º e 3º | A conta segue a resposta da pessoa ou o padrão com aviso (T-14). Falta holerite de cada gratificação. |
| Portaria 10.854/2026 | Os dois auxílios para o mesmo filho | Art. 1º | A conta soma os dois, conforme a quantidade informada (T-30). |
| Portaria 10.855/2026 | Acréscimo por deficiência ou doença grave | Art. 2º | Fora da conta, com aviso (T-29). As duas portarias antigas não foram lidas na fonte. Falta ato do TJSP ou holerite depois de 07/2026. |
| Portaria 10.809/2026 | Base do terço de férias | Art. 9º | Padrão por parcela, com opção de trocar (T-13 e T-17). O imposto sai em separado do mês (T-26 e T-31). Falta demonstrativo de férias. |
| Portaria 10.809/2026 | Férias em dinheiro | Art. 8º | A conta usa dias informados × remuneração ÷ 30. A base e os descontos seguem pendentes (T-18 e A-11). |
| Portaria 10.579/2025 | Representação de gabinete | Art. 3º | Falta o ato com o percentual. Em branco, a conta usa 100% do 1-A, com aviso. Os reflexos também seguem pendentes (T-14). |
| Portaria 10.592/2025 | Representação por automatizações no eproc | Art. 2º | Falta o ato com o percentual. Em branco, a conta usa 100% do 1-A, com aviso. Os reflexos também seguem pendentes (T-14). |
| Comunicado SGP 87/2025 | SPPREV sobre o AQ | Item 7 | A conta desconta sobre o AQ permanente, com campo para decisão judicial (T-03). Falta resposta do TJSP ou holerite. |
| Comunicado SGP 94/2024 | AQ nos quinquênios e na sexta-parte | Item 4 | Só a cópia de associação foi lida. Faltam o original e um holerite (T-10). |
| Provimento CG 3/2026 | Parte do Oficial de Justiça nos mandados pagos | Altera o art. 1.040, §§ 2º e 3º, das Normas de Serviço | A conta usa os 95%. Falta ler o provimento na publicação oficial. |
| Regulamento Interno | Substituição | Arts. 48 a 57 | Não diz divisor, nível, dias do mês nem reflexos (T-11 e A-8). Falta holerite de quem substituiu. |
| Regulamento Interno | Gratificação de representação | Arts. 137 a 139 | Percentual e reflexos pendentes (T-14). |
| Anexos 03a e 03b (Resolução CNJ 102) | Parcela fixa e diferença de gabinete | Anexos 03a e 03b | A parcela sai pela diferença. A natureza e os reflexos seguem pendentes (T-08). Falta o ato que a criou. |

## 5. Pendências que mudam o líquido

| Pendência | O que está em dúvida | O que resolve |
| --- | --- | --- |
| T-01 | Grau usado no AQ | Holerite de Escrevente acima do grau A com AQ |
| T-02 | RETEJ na base do AQ | Holerite de Oficial de Justiça com AQ |
| T-03 | SPPREV sobre o AQ | Qualquer holerite com AQ, ou resposta do TJSP |
| T-04 | Centavos | Dois ou três holerites |
| T-08 | Natureza da parcela fixa e da diferença de gabinete | Holerite de gabinete e o ato que criou a parcela |
| T-09 | IAMSPE sobre saúde e creche | **Qualquer holerite com auxílio-saúde** |
| T-10 | Quinquênio e sexta-parte sobre o AQ | Holerite com AQ e quinquênio, e o Comunicado SGP 94/2024 original |
| T-11, A-7 e A-8 | Comissão, opção, GJ menor, RETEJ e substituição | Holerites de comissionado, de Oficial em comissão, de designado e de substituto eventual |
| T-12 | Insalubridade: valor e bases | Holerite com insalubridade ou ato do TJSP |
| T-13, T-28, T-31 e A-9 | 13º: composição, antecipação, médias e imposto | Demonstrativos da antecipação e do acerto do 13º |
| T-14 e A-3 | GDAC, Pesquisador, Estenotipista e representação | Holerite de cada caso, e o ato com o percentual da representação |
| T-16 | Limite ao teto do INSS | A resposta da pessoa. A data e a continuidade do vínculo decidem |
| T-17 e T-25 | Abono de permanência no 13º e no terço | Demonstrativo de 13º de quem recebe abono |
| T-18 e A-11 | Licença-prêmio e férias em dinheiro | Ato do programa e holerite do pagamento |
| T-20 | IRRF sobre auxílios em dinheiro | Informe de rendimentos |
| T-21 | SP-PREVCOM sobre o 13º | Regulamento do plano ou demonstrativo do 13º |
| T-22 e A-12 | Base da pensão alimentícia | Decisão ou acordo, e holerite de quem paga pensão |
| T-23 | Graduação do Oficial de Justiça antigo | Holerite de Oficial antigo com graduação. Para ingresso de 2006 a 2018, também o edital |
| T-24 | Graduação em quatro cargos sem lei localizada | Lei do cargo ou edital |
| T-26 e A-10 | Imposto e INSS do terço de férias | Demonstrativo de férias |
| T-27 | Abono em cargo em extinção | Situação da ADI 2302728-33.2025.8.26.0000 ou holerite |
| T-29 e T-30 | Acréscimo do auxílio-saúde e dois auxílios para o mesmo filho | Ato do TJSP ou holerite |
| A-6 | Quinquênio completado no meio do mês | Holerite do mês do aniversário |

**Sem efeito no líquido de hoje:** T-06 (diárias), T-07 e A-13 (teto, só estimativa), T-15 (2027), T-19 e T-32 (diligências, fora da folha). T-05 já foi resolvida.

**O holerite que mais resolve:** um de Escrevente ou Oficial de Justiça com auxílio-saúde, AQ e quinquênio, acima do grau A. Ele responde de uma vez T-01, T-03, T-04, T-09 e T-10 e, se for de Oficial, T-02.

## 6. O que o simulador não calcula

- Aposentados, pensionistas e magistrados.
- Meses anteriores a 07/2026, diferenças retroativas e IR-EA/RRA.
- Horas extras, banco de horas e trabalho noturno.
- Diárias e margem consignável.
- Consignações, faltas, créditos e descontos avulsos. A tela avisa.
- Mandados a distância, plantão, acumulação e agrupamento nas diligências. A tela avisa.
- Acréscimo de 50% do auxílio-saúde. A tela avisa.
- Contribuição à SP-PREVCOM acima de 7,5% ou por opção feita só nela.
- Programas de pecúnia, FAM e produtividade do Poupatempo.
- O corte do abate-teto: só a estimativa.

## 7. Conferência final

| Conferência | Resultado |
| --- | --- |
| `npm run test:all` | 116 de 116 arquivos passam |
| `npm run build` | Passa, com URL e chave fictícias do Supabase só no comando |
| `check-tjsp-tables.mjs` | 702 e 50 totais, sem diferença |
| Casos da seção 10 do plano | Exatos, com uma diferença já conhecida: Assistente Judiciário N1 passou de 12.167,12 para 12.181,90 (sem auxílios, de 8.817,52 para 8.832,30) pela correção V-17 da 11d |
| Tela, computador (1366 px) e celular (iPhone 13) | Escrevente 5A em 8.499,44, com graduação em 8.738,71 e Oficial 7A em 10.714,95, com os avisos. Sem corte lateral nem erro. PDF e Excel baixados no computador, com o mesmo líquido |

A tela foi conferida em ambiente local, com o órgão aberto só ali. O status no repositório não mudou.

### Produção, só com `SELECT`

| Item | Resultado |
| --- | --- |
| Migrations do TJSP | Todas registradas. A da 11e entrou em cinco partes, `tjsp_normative_review_1` a `_5` |
| Órgão | `coming_soon` |
| Configuração | As 10 chaves têm os mesmos valores do repositório. `salary_bases` grava 1197.2 em vez de 1197.20 |
| Abate-teto | Desligado |
| Fichas | 54 atos e 102 vínculos (53, 40 e 9), iguais aos do repositório. Antes da migration não havia edição pelo painel nos atos que são só do TJSP. Os vínculos dos outros órgãos não mudaram |

**Instalação nova:** um banco criado só com as migrations não tem a tabela do IRRF, a dedução por dependente nem o teto constitucional. Em produção, eles existem. Sem eles, o TJSP não abre nenhum mês e diz o que falta. Não é problema do TJSP nem afeta o beta.

### Holerites

**Nenhum holerite foi enviado nem conferido.** Quando houver um, a comparação será rubrica a rubrica, em centavos, e o que contrariar a conta será mostrado antes de qualquer mudança. No projeto, ele entra sem nome, CPF, matrícula ou dados bancários.

## 8. O que falta para o beta

Critérios da seção 12.4 do plano.

| Critério | Situação | O que falta | Quem faz |
| --- | --- | --- | --- |
| Fases 1 a 11 na `main` | Atendido depois | PR #183, em 27/12/2026 | — |
| `test:all` e `build` passando | Atendido | Nada | |
| Totais oficiais recompostos | Atendido | Nada | |
| Casos da seção 10 exatos | Atendido | Nada. O valor do Assistente Judiciário N1 mudou na 11d, com motivo registrado | |
| Pendências visíveis | Atendido, com ressalva | T-26, T-30 e T-31 não têm aviso próprio. O líquido já aparece como não definitivo, por causa da T-04 | Claude, em outro PR, se você quiser |
| Um holerite real conferido (D-09) | **Não atendido** | Um holerite de qualquer cargo, sem dados pessoais | Você envia; Claude compara. Dispensado para o beta, exigido para `active` |
| Tela no computador e no celular | Atendido | Conferida também no site, já em beta | — |
| Sua autorização | Atendido depois | Dada em 27/12/2026, sem o holerite real (D-09, alternativa). PR #184, migration aplicada em produção | — |

O plano prevê uma alternativa na D-09: abrir em beta sem holerite, com aviso mais forte. **Recomendo esperar o holerite.** As pendências mais comuns, como AQ e auxílio-saúde, mudam o líquido de quase todo servidor que as recebe.

As fichas já estão em produção, iguais às do repositório.
