# Divergências entre o motor e o recálculo do TJSP

Subfase 11c da revisão independente ([plano](../../PLANO_TJSP_2026-12-26.md), seção 9.12). Data: 27/12/2026. O motor não foi alterado.

> As seções 1 a 9 guardam os valores da 11c. A situação depois da 11d está na [seção 10](#10-depois-da-11d).

## 1. Resultado

- **177 dos 179 cenários foram comparados.** Os outros dois (P07 e P08) são de aposentados, que o motor não calcula.
- **Os 177 batem ou têm cada diferença explicada.** Não sobrou diferença sem causa.
- **101 batem já na partida** do recálculo; **112**, com as leituras de lacuna que o motor segue. As diferenças dos outros têm 21 causas (seção 3).
- **Cinco causas são erro do motor**, com prova em lei ou em orientação da SGP: V-08, V-12, V-13, V-17 e V-20. Uma sexta, a V-02, é erro em parte dos casos.
- **Três erros eram do recálculo**, corrigidos pela norma, em commits separados: base da SP-PREVCOM, INSS sobre o terço e escolaridade de três cargos (seção 6).
- **Produção:** a configuração do TJSP é a do repositório, sem diferença de valor (seção 7).

Entre os 50 cenários comparados sem lacuna de base, 42 batem. As diferenças dos outros oito não vêm da tradução: V-13 (G01, G03, G04), V-06 (G06), V-18 (N02, T16) e V-21 (M01, M02).

## 2. Como rodar

```bash
node src/docs/tjsp/revisao/comparar.mjs                  # roda o motor e grava motor.json
python3 src/docs/tjsp/revisao/divergencias.py            # resumo, causas e leituras
python3 src/docs/tjsp/revisao/divergencias.py --partida  # cada diferença contra a partida
python3 src/docs/tjsp/revisao/divergencias.py C05 D01    # um ou mais cenários, com as causas
```

| Arquivo | O que faz |
| --- | --- |
| `comparar.mjs` | Traduz `cenarios.json`, chama o motor com a configuração das migrations e grava `motor.json`. A tradução de cada campo e de cada rubrica está escrita nele e copiada em `motor.json`, na chave `traducao` |
| `motor.json` | Por cenário: entrada enviada, rubricas, bases, totais, teto, pendências e o que ficou fora do motor |
| `divergencias.py` | Compara com tolerância de 1 centavo. Importa `recalculo.py` e passa as leituras do motor, sem mudar a partida |

**Como cada causa foi provada.** `divergencias.py` imita cada causa dentro do recálculo. Com todas ligadas, o recálculo reproduz o motor nos 177 cenários, em rubricas, bases, totais e teto. A imitação só serve de prova: não corrige o recálculo.

**Casos avulsos.** Os nove casos Z01 a Z09, em `comparar.mjs`, testam situações que os 179 cenários não cobrem. Não entram nas contagens. Os nove também batem com as causas ligadas.

**Códigos.** Aqui, `D-nn` são as dúvidas da 11b ([RECALCULO.md](./RECALCULO.md), seção 4), e não as decisões D-01 a D-11 do plano. `T-nn` e `A-nn` são de [PENDENCIAS_HOMOLOGACAO.md](../PENDENCIAS_HOMOLOGACAO.md).

## 3. Causas, da de maior efeito no líquido para a menor

**Efeito** é quanto a causa muda o líquido do motor, com as outras causas iguais. Sinal negativo: o motor paga menos que o recálculo.

**Classes:** 1 erro do motor; 2 erro do script; 3 premissa do script; 4 pendência com código; 5 leitura adotada sem pendência; 6 fora do motor; 7 só arredondamento.

| Causa | Resumo | Maior efeito | Cenários | Classe |
| --- | --- | ---: | ---: | --- |
| V-01 | Sem abono sobre a contribuição do 13º | −4.089,86 | 2 | 5 |
| V-02 | Substituição fora dos quinquênios e da sexta-parte | −3.009,52 | 8 | 1 e 4 |
| V-03 | Antecipação do 13º inclui a diferença de comissão | +1.971,44 | 1 | 4 |
| V-04 | GJ da comissão menor que a do efetivo | −1.018,48 | 2 | 4 |
| V-05 | RETEJ do Oficial descontada da comissão | −1.010,10 | 1 | 4 |
| V-06 | Representação incorporada sem campo | −868,63 | 1 | 6 |
| V-07 | Acréscimo de 50% do auxílio-saúde sem campo | −725,00 | 1 | 6 |
| V-08 | Escolaridade errada no cadastro de dois cargos | −643,79 | avulsos | **1** |
| V-09 | Oficial antigo sem AQ de graduação | −635,52 | 1 | 5 |
| V-10 | Antecipação de 50% sem proporção | +565,21 | 1 | 5 |
| V-11 | Excedente de gabinete não incorporado | +374,13 | 25 | 4 |
| V-12 | Décimos pagos duas vezes na comissão | +297,92 | 2 | **1** |
| V-13 | GDAC, Pesquisador e Estenotipista na SPPREV padrão | −292,26 | 5 | **1** |
| V-14 | RETEJ e adicional da tabela na base do AQ | +243,68 | 5 | 4 |
| V-15 | AQ pelo grau inicial | −216,01 | 8 | 4 |
| V-16 | Representação com valor fixo | +205,66 | 1 | 6 |
| V-17 | Padrão do efetivo maior que o da comissão | −189,17 | 2 | **1** |
| V-18 | IAMSPE não abate da base da pensão | −161,67 | 3 | 3 e 4 |
| V-19 | IAMSPE fora de saúde, creche e verbas em dinheiro | +93,36 | 12 | 4 |
| V-20 | Insalubridade fora da base ampliada | +27,49 | 1 | **1** |
| V-21 | Mandados remotos, plantão, acumulação e agrupamento | 0,00 (−258,49 nas diligências) | 3 | 6 |

Nenhuma diferença é só de arredondamento (classe 7). Nove cenários têm 1 centavo em alguma linha, dentro da tolerância (L-16, T-04): B01, G01, G02, P06, F02, F07, F08, T03 e T11.

### V-01 Sem abono sobre a contribuição do 13º

- **Cenários:** T07 (−1.143,93) e T15 (−4.089,86).
- **Exemplo (T15):** abono sobre a SPPREV do 13º: motor 0,00; recálculo 5.641,19. O IRRF do 13º é 7.698,45 no motor e 9.249,78 no recálculo.
- **Classe 5, não decidido.** O motor assume isso em `REMUNERACAO_CIVIL_ESTADUAL.md`, mas sem pendência própria nem aviso na tela. A T-17, que aparece nesses dois cenários, trata de outra dúvida: se o abono do mês entra na **base** do 13º.
- **Prova:** a [Portaria TJSP 10.703/2025](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4352&idVolume=4352&pagina=2), art. 1º, fixa 100% da contribuição “recolhida mensalmente”. A LC 1.354, art. 28, fala em “valor da sua contribuição previdenciária”, e a LC 1.012, art. 10, põe o 13º na contribuição. Falta um demonstrativo de 13º de quem recebe abono.
- **11d:** abrir pendência própria, com aviso no 13º e opção de incluir. Pergunta 1.

### V-02 Substituição fora dos quinquênios e da sexta-parte

- **Cenários:** D01 (−726,70), D02 (−363,35), D03 (−22,76), D05 (−3.009,52), D06 (−549,89), D07 (−1.846,08), Q14 (−72,66) e T04 (−90,85). Avulsos: Z04 (−794,21) e Z05 (−364,21).
- **Exemplo (D05):** quinquênios sobre a substituição: motor 0,00; recálculo 2.478,67. Sexta-parte: 0,00 e 1.790,15.
- **Classe 1 para a designação em substituição.** O [tutorial da SGP](https://aojesp.org.br/wp-content/uploads/2025/08/componentes-dos-vencimentos-desmembramento-da-folha.pdf) (TUT), nos quadros de ATS e sexta-parte, inclui os “códigos de diferença de cargo em comissão (iniciados por 011)”. O 011.002 é “DESIGNACAO EM SUBSTITUICAO”.
- **Classe 4 (T-11) para a substituição eventual, não decidido.** O mesmo tutorial avisa: “não confundir com a substituição eventual”, e não trata dela. A R-17C de `REGRAS.md` não registrou a ressalva. Falta holerite de substituição eventual (LC 1.111, art. 5º).
- **Incoerência do motor:** a mesma diferença entra nos adicionais quando a pessoa é nomeada, e não entra quando é designada.
- **11d:** separar os dois casos na tela. Na designação, incluir nos adicionais; na eventual, manter o aviso. Pergunta 2.

### V-03 Antecipação do 13º inclui a diferença de comissão

- **Cenário:** T18 (+1.971,44). Avulso: Z06 (+235,31), com GDAC.
- **Exemplo (T18):** antecipação de 6.870,24 no motor e de 4.898,80 no recálculo. O acerto de dezembro compensa: muda o mês, não o total do ano.
- **Classe 4 (T-13), não decidido.** O [Decreto 70.310/2025](https://www.al.sp.gov.br/repositorio/legislacao/decreto/2025/decreto-70310-29.12.2025.html), art. 1º, I, manda antecipar 50% da remuneração integral “nos termos do § 1º do artigo 1º” da LC 644, que só soma valores “em caráter permanente”. O TUT chama a diferença de comissão de “Não incorporada”. Isso pesa contra o motor. Mas a LC 644, art. 1º, §2º, item 11, só trata como variável o cargo vago e a substituição, e não a nomeação. A [Portaria TJSP 10.809/2026](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4445&idVolume=4445&pagina=3), art. 10, I, não resolve.
- **11d:** avisar na antecipação e guardar a opção. Pergunta 3.

### V-04 GJ da comissão menor que a do efetivo

- **Cenários:** D04 (−315,52) e E03 (−1.018,48), Advogado em Diretor de gabinete.
- **Exemplo (E03):** diferença de comissão: motor 0,00; recálculo 917,24. São 853,07 de padrão e 64,17 do adicional da tabela.
- **Classe 4 (T-11, dúvida D-09), não decidido.** O motor compara o total dos dois cargos. O TUT compara só o salário base, e por ele haveria 853,07 em 011.827. Nenhum ato diz se a pessoa passa a receber a GJ menor da comissão. Se passar, o total fica abaixo do cargo efetivo, e a opção da LC 1.111, art. 6º, leva ao resultado do motor. Falta holerite.
- **11d:** manter, com o aviso que já existe. Pergunta 4.

### V-05 RETEJ do Oficial descontada da comissão

- **Cenário:** C05 (−1.010,10). Avulso: Z05 (−721,51), em substituição.
- **Exemplo (C05):** diferença de comissão de 1.291,51 no motor e de 2.314,91 no recálculo. A diferença é a RETEJ de 1.023,40.
- **Classe 4 (T-11), não decidido.** Contra o motor: a [LC 1.111](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2010/compilacao-lei.complementar-1111-25.05.2010.html), art. 37, §3º, diz que a RETEJ “incorporar-se-á aos vencimentos para todos os efeitos legais”, e o TUT só abate do cargo em comissão o salário base, os décimos e os complementos de enquadramento. A favor: a RETEJ remunera trabalho externo, que cessa na comissão. A T-11 não cita a RETEJ.
- **11d:** aviso próprio e opção de manter a RETEJ. Pergunta 4.

### V-06 Representação incorporada sem campo

- **Cenário:** G06 (−868,63).
- **Exemplo:** 972,37 de representação incorporada (005.001) e os reflexos não aparecem no motor.
- **Classe 6.** O motor só tem a representação não incorporada. Lançada como décimos, a verba dá o mesmo líquido do recálculo, 8.605,37.
- **11d:** criar o campo “outras parcelas incorporadas” ou explicar na ajuda dos décimos. Pergunta 9.

### V-07 Acréscimo de 50% do auxílio-saúde

- **Cenário:** X02 (−725,00).
- **Exemplo:** auxílio de 1.450,00 no motor e de 2.175,00 no recálculo.
- **Classe 6 (L-18).** `REMUNERACAO_CIVIL_ESTADUAL.md` e a tela já avisam que o acréscimo não entra na conta. Não decidido se ele segue depois da Portaria 10.855/2026.
- **11d:** nada a mudar, salvo se você quiser o campo. Pergunta 9.

### V-08 Escolaridade errada no cadastro de dois cargos

- **Cenários:** nenhum dos 179. Avulsos: Z02 (−345,70) e Z03 (−643,79).
- **Exemplo (Z03, Escrevente nomeado Oficial de Gabinete, com graduação):** AQ de 0,00 no motor. No recálculo, 508,69 sobre as permanentes e 227,30 sobre as não incorporadas.
- **Classe 1.** LC 1.111, Anexo VII, Subanexo 2: Auxiliar de Gabinete Judiciário e Oficial de Gabinete Judiciário têm “Pré-requisito: Ensino Médio Completo”. O cadastro (`required_education`, migration `20261227102000`) diz `superior`. Os outros cargos do Anexo VII estão certos, à parte o Oficial de Justiça (V-09). Fora do anexo, o cadastro também está certo para Advogado, Estatístico e Assistente Judiciário (seção 6).
- **11d:** corrigir o cadastro por migration nova. Exige autorização para produção.

### V-09 Oficial de Justiça antigo sem AQ de graduação

- **Cenário:** Q06 (−635,52).
- **Exemplo:** AQ de 0,00 no motor e de 770,70 no recálculo.
- **Classe 5, não decidido, com indício forte contra o motor.** A LC 1.111, art. 37-A, §1º, olha o requisito “para ingresso no cargo”. A [LC 1.273](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2015/lei.complementar-1273-17.09.2015.html), disposição transitória, diz que a exigência de nível superior “não se aplica aos atuais ocupantes do cargo”. O motor não pergunta a data de ingresso e recusa a todos. Falta holerite ou orientação da SGP.
- **11d:** perguntar se o ingresso foi antes da exigência e, nesse caso, aceitar a graduação com aviso. Pergunta 5.

### V-10 Antecipação do 13º de 50% sem proporção

- **Cenário:** T10 (+565,21).
- **Exemplo:** 3.391,27 no motor e 2.826,06 no recálculo, com 10 avos.
- **Classe 5, não decidido.** A letra do Decreto 70.310, art. 1º, I, e da Portaria 10.809, art. 10, I, apoia o motor: 50% da remuneração do mês anterior, sem falar em avos. A LC 644, art. 2º, dá 1/12 por mês a quem entrou no ano. O acerto de dezembro compensa.
- **11d:** aviso para quem entrou no ano. Pergunta 3.

### V-11 Excedente de gabinete não incorporado

- **Cenários com efeito:** A02 (+339,58), A05 (+352,63), A07 (+326,53), A10 (+153,11), A15 (+201,34), A23 (+147,24), A25 (+374,13), A28 (+285,18), A30 (+224,33), A32 (+40,98), A34 (+362,61), A37 (+334,57), A39 (+348,85), C06 (+326,51), D06 (+232,06), G05 (+285,21), P03 (+141,68) e Q02 (+313,71).
- **Só divisão entre rubricas, sem efeito no líquido:** B03, B09, B11, B13, B15, B19 e P05.
- **Exemplo (A25):** GJ de 3.672,64 mais 3.050,31 de diferença de gabinete no motor; GJ de 6.300,95 mais adicional de 422,00 no recálculo. O total é o mesmo. A base da SPPREV é 6.214,28 no motor e 9.722,13 no recálculo.
- **Classe 4 (T-08), não decidido.** A LC 1.012, art. 8º, §1º, item 6, exclui as parcelas “pagas em decorrência de local de trabalho”, o que apoia o motor. Falta o ato da parcela ou um holerite de gabinete.
- **11d:** nada a mudar. Pergunta 6.

### V-12 Décimos pagos duas vezes na comissão

- **Cenários:** C02 (+297,92) e C03 (+278,52). Avulso: Z04 (+212,80), em substituição.
- **Exemplo (C02):** diferença de comissão de 2.816,34 no motor e de 2.514,50 no recálculo. Os 301,84 a mais já foram pagos como décimos.
- **Classe 1, sem pendência registrada.** O TUT traz este caso exato: 2.184,08 de salário base, 301,84 de décimos (6/10) e 201,23 de diferença, que somam 2.687,15. Diz ainda que as parcelas incorporadas “integram o cálculo da diferença de salário base”. O motor calcula `total da classe − total do cargo efetivo` sem abater `incorporatedAmount`, em `stateCivilCommission.ts` e em `stateCivilSubstitution.ts`.
- **11d:** abater os décimos da diferença, sem deixá-la negativa. O exemplo do TUT vira teste.
- **Cuidado:** o campo recebe um valor só. Décimos de GJ (004.896 e outros) não abatem do salário base. A tela precisa separar os dois ou avisar.

### V-13 GDAC, Pesquisador e Estenotipista na SPPREV padrão

- **Cenários:** G01 (−130,86), G02 (−141,33), G03 (−132,99), G04 (−292,26) e T11 (−261,72). Avulso: Z06 (−119,42).
- **Exemplo (G04):** SPPREV de 1.755,13 no motor e de 1.352,02 no recálculo.
- **Classe 1 (premissa do plano, seção 5; T-14).** O anexo do TUT classifica 004.925, 004.920 e 004.918 como “Não incorporada”. O [Comunicado SGP 87/2025](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4255&idVolume=4255&pagina=79), item 7, cobra “exclusivamente sobre as parcelas próprias do cargo efetivo e sobre as parcelas incorporadas e permanentes”.
- **11d:** passar as três a `option_off` na SPPREV, por migration, e corrigir a matriz. A gratificação já incorporada tem outro código (004.924, 004.919 e 004.917) e continua na base.

### V-14 RETEJ e adicional da tabela na base do AQ

- **Cenários:** Q03 (+102,83), Q04 (+174,53), Q09 (+16,00), Q11 (+9,71) e E02 (+243,68). Avulso: Z08 (+71,43).
- **Exemplo (E02):** AQ de 4.794,50 no motor e de 4.536,83 sem essas parcelas na base.
- **Classe 4 (T-02 na RETEJ; T-08 no adicional), não decidido.** O TUT só mostra salário base e GJ. A LC 1.111, art. 37, §3º, favorece a RETEJ. O IRDR 40 restringe a base ao padrão e aos décimos.
- **11d:** nada a mudar. A opção de retirar a RETEJ já existe.

### V-15 AQ pelo grau inicial

- **Cenários:** Q01 (−10,95), Q02 (−37,53), Q03 (−98,66), Q04 (−154,73), Q13 (+3,52), Q14 (−29,49), T07 (+7,99) e E02 (−216,01). Avulsos: Z07 (−56,41) e Z08 (−42,80).
- **Exemplo (Q04):** a base usa o padrão do grau A, com 154,73 a menos no líquido.
- **Classe 4 (T-01), não decidido.** O padrão é decisão do plano (D-05), com opção pelo grau atual.
- **Incoerência do motor:** com nomeação (T07, Q13, Z07), a diferença de comissão é refeita desde o grau A e o nível 1, e por isso **sobe**. Em substituição (Q14), a diferença fica no grau e no nível atuais.
- **11d:** usar um critério só nos dois casos. Pergunta 7.

### V-16 Representação com valor fixo

- **Cenário:** G05 (+205,66).
- **Exemplo:** 972,37 no motor (100% do 1-A) e 680,65 no cenário.
- **Classe 6 (A-3, L-05).** O motor não aceita o valor do contracheque. O Comunicado SGP 94/2024 traz R$ 680,65 para as UPJs, abaixo do valor fixo.
- **11d:** permitir informar o valor. Pergunta 9.

### V-17 Padrão do efetivo maior que o da comissão

- **Cenários:** B06 (−189,17) e C04 (−15,52).
- **Exemplo (B06):** diferença de comissão de 692,11 no motor e de 876,10 no recálculo. O motor desconta da GJ da comissão os 183,99 que o padrão efetivo tem a mais.
- **Classe 1 (toca a T-11).** O TUT, em “opção de vencimentos”, usa o caso do C04: Escrevente em Assistente Judiciário “continua a receber o salário base do cargo efetivo”, porque “é mantida a situação mais vantajosa”. A comparação é só entre salários base. O tutorial não cita a GJ desse caso, então o valor dela ainda pede holerite.
- **11d:** comparar o salário base em separado, com piso zero, e somar a diferença de GJ e do adicional. Tratar junto com V-04, V-05 e V-12, que estão na mesma conta.

### V-18 IAMSPE não abate da base da pensão

- **Cenários:** N02 (−38,16), N05 (−161,67) e T16 (−76,32).
- **Exemplo (N05):** pensão de 30% do líquido: 7.185,01 no motor e 6.962,02 no recálculo.
- **Classes 3 e 4 (premissa 6 do recálculo; T-22), não decidido.** Quem define a base é a decisão ou o acordo. Com todos os descontos marcados na tela, o motor dá o mesmo valor do recálculo nos três.
- **11d:** nada a mudar. Pergunta 8.

### V-19 IAMSPE fora de saúde, creche e verbas em dinheiro

- **Cenários:** X01 (+17,70), X02 (+43,50), X03 (+76,68), X04 (+74,79), X05 (+16,52), X06 (+18,02), X07 (+16,92), L01 (+33,78), L02 (+40,54), L03 (+93,36), L04 (+46,78) e L05 (+54,96).
- **Exemplo (L03):** IAMSPE de 560,19 no motor e de 653,55 no recálculo.
- **Classe 4 (T-09 e T-18), não decidido, com a letra da lei contra o motor.** O [Decreto-Lei 257/1970](https://www.al.sp.gov.br/repositorio/legislacao/decreto.lei/1970/compilacao-decreto.lei-257-29.05.1970.html), art. 20, §3º, conta “todas as parcelas percebidas a qualquer título” e traz uma lista de exceções sem essas verbas. Tirá-las foi decisão sua (D-06 do plano). Falta holerite com auxílio-saúde.
- **Leitura mista:** o motor cobra IAMSPE sobre o abono de permanência, como manda a letra, mas não sobre as outras verbas.
- **11d:** nada a mudar sem holerite. Pergunta 8.

### V-20 Insalubridade fora da base ampliada

- **Cenário:** G08 (+27,49).
- **Exemplo:** base da SPPREV de 4.673,45 no motor e de 4.869,83 no recálculo, para quem optou pela base ampliada.
- **Classe 1.** A [LC 1.012](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1012-05.07.2007.html), art. 8º, §2º, permite incluir as parcelas de local de trabalho. O Comunicado 87/2025 estende a opção às “parcelas não incorporáveis”, e o TUT classifica 012.081 a 012.083 como “Não incorporada”. A T-12 só trata da base padrão.
- **11d:** passar a insalubridade a `option_off` na SPPREV, por migration.

### V-21 Mandados remotos, plantão, acumulação e agrupamento

- **Cenários:** M01 (−195,66), M02 (−258,49) e M03 (−195,66), só no quadro de diligências. O líquido da folha não muda.
- **Exemplo (M02):** o motor não tem a cota de plantão nem a de acumulação (293,49 cada). Paga 3.284,91 nos mandados pagos, contra 2.956,42, porque não agrupa os do mesmo endereço.
- **Classe 6.** `REMUNERACAO_CIVIL_ESTADUAL.md` já diz que remotos e plantão não são calculados. Acumulação e agrupamento não estão nessa lista, e a tela não avisa nenhum dos quatro.
- **11d:** completar a lista e pôr o aviso na tela. Pergunta 9.

## 4. Leitura que o motor segue em cada lacuna

**Negrito:** diferente da partida do recálculo. As opções estão em `recalculo.py`, em `LEITURAS`.

| Lacuna | Partida | Motor | Pendência | Observação |
| --- | --- | --- | --- | --- |
| L-01 base do AQ | a | **a2** | T-02, T-08, T-11 | Padrão, décimos, diferença, GJ, RETEJ e adicional (V-14) |
| L-01.grau | a | **b** | T-01 | Grau A, com incoerência na substituição (V-15) |
| L-02 adicional da tabela | a | a | T-08 | Permanente na lotação geral. Em gabinete, ver L-08.gabinete |
| L-03 AQ nos adicionais e na SPPREV | a | a | T-03, T-10 | |
| L-04.oj | a | **b** | Nenhuma | V-09 |
| L-04.semlinha | a | a | Nenhuma | Só para os quatro cargos ainda sem lei localizada (seção 6). O motor aceita a graduação e a tela avisa. Prova: Z09 |
| L-04.comissao | a | a | T-11 | Decidido no plano: o título tem de superar os dois cargos |
| L-05 representação | dado | valor fixo | T-14, A-3 | V-16 |
| L-06 insalubridade | a | a | T-12 | |
| L-07 divisor por dia | a | a | T-18, A-8 | 30 dias |
| L-08.gj | a | a | T-11 | Paga a diferença entre as duas GJ |
| L-08.gabinete | a | **b** | T-08 | Vale também para o adicional da tabela (V-11) |
| L-08.nivel | a | a | A-8 | A pessoa escolhe o nível |
| L-08.retej | a | **nem a nem b** | Só a T-11, genérica | Mantém a RETEJ e a desconta da diferença (V-05) |
| L-09.aq13 | a | a | T-13 | |
| L-09.terco | a | a | T-13 | |
| L-09.terco_prev (SPPREV) | a | a | T-13 | O INSS incide, como manda a lei (seção 6) |
| L-09.abono_bases | a | a | T-17 | |
| L-09.abono13 | a | **b** | Nenhuma própria | V-01 |
| L-09.dinheiro | a | a | T-18 | |
| L-10.base | b | b | Nenhuma | Resolvida pela Lei 14.653, art. 29, §2º (seção 6) |
| L-10.decimo | a | a | T-21 | |
| L-11 IAMSPE | a | **mista** | T-09, T-18 | Abono dentro (a); auxílios e verbas em dinheiro fora (b) (V-19) |
| L-12.auxilios | a | a | T-20 | |
| L-12.dinheiro | a | a | T-18, A-11 | |
| L-12.terco | a | a | Nenhuma | IRRF do terço em separado |
| L-13 | a | a | Nenhuma | Enfermeiro e Executivo Público recebem o abono sem aviso sobre a extinção do cargo |
| L-14 média | a | a | A-5, A-9 | |
| L-14.antecipacao_base | a | **nem a nem b** | T-13 | Inclui a diferença de comissão e a GDAC; deixa fora insalubridade e representação (V-03) |
| L-14.antecipacao_avos | a | **b** | Nenhuma | V-10 |
| L-15 pensão | dado | dado | T-22 | V-18 |
| L-16.faixa | a | a | T-04 | |
| L-16.gdac | a | indiferente | T-04 | Muda 1 centavo |
| L-16.cota | a | a | Nenhuma | |
| L-16.teto | a | indiferente | T-07 | Muda 1 centavo |
| L-17 mês com duas regras | sem cenário | — | T-15 | |
| L-18.saude | a | **b** | Nenhuma | Sem campo (V-07) |
| L-18.creche | a | a | Nenhuma | |
| L-19 | a | fora do motor | Nenhuma | V-21 |
| L-20 ordem do teto | sem corte | sem corte | T-07 | |
| L-20.diligencias | a | a | T-07, A-13 | |
| L-21 tabelas de 2027 | sem cenário | — | T-15 | |
| D-01 desconto simplificado | a | a | Nenhuma | |
| D-04 adicional na comissão | a | a | T-08, T-11 | |
| D-05 representação nos adicionais | a | a | T-14 | |
| D-07 GDAC e outras no 13º | a | a | T-14 | |
| D-09 GJ menor | a | **nem a nem b** | T-11 | Compara o total dos dois cargos (V-04) |

**Sem pendência registrada:** L-04.oj, L-04.semlinha, L-09.abono13, L-12.terco, L-13, L-14.antecipacao_avos, L-16.cota, L-18.saude, L-18.creche, L-19 e D-01. A 11d deve dar código às que mudam o líquido.

## 5. Fora do motor

| Dado do cenário | Cenários | O que foi feito |
| --- | --- | --- |
| Aposentado | P07, P08 | Não comparados. É a segunda etapa do plano (D-08) |
| Representação incorporada | G06 | Rodado sem ela (V-06). `variantes` traz a conta com o valor lançado como décimos |
| Valor da representação | G05 | Rodado com o valor fixo do cadastro (V-16) |
| Doença grave ou deficiência no auxílio-saúde | X02 | Rodado sem o acréscimo (V-07) |
| Ingresso do Oficial antes da exigência de curso superior | Q06 | Rodado sem o AQ (V-09) |
| Mandados remotos, plantão, acumulação e agrupamento | M01 a M04 | Rodados sem esses dados (V-21). No M04 o resultado é igual |
| Quantidade de décimos | C02, C03, C07 | O motor só aceita o valor em reais. Foi usado o do recálculo; a conta dos décimos em si não foi testada |
| Dias de substituição no 13º | T04 | O motor pede o total recebido no ano. Foi usado o que ele mesmo calcula para os 45 dias |

**Recusas do motor.** Q05, Q07, Q08 e Q10 (graduação onde o cargo já exige curso superior) e V03 (abono vedado) coincidem com o recálculo, que paga zero. Q06 é divergência (V-09). Nos seis, o motor rodou sem o pedido recusado.

## 6. Erros do recálculo

Corrigidos só com base na norma, um commit para cada. Valores antes e depois em [RECALCULO.md](./RECALCULO.md), seção 6.

| Erro | Prova | Efeito |
| --- | --- | --- |
| SP-PREVCOM sobre toda a remuneração | [Lei 14.653/2011](https://www.al.sp.gov.br/repositorio/legislacao/lei/2011/lei-14653-22.12.2011.html), art. 29, §2º, item 2: vencimento e vantagens permanentes; as não incorporáveis, só “mediante opção expressa do servidor” | P03: líquido de 14.731,95 para 15.390,92 |
| Terço sem INSS para quem só tem comissão | [Lei 8.212/1991](https://www2.camara.leg.br/legin/fed/lei/1991/lei-8212-24-julho-1991-363647-normaatualizada-pl.html), art. 28, §9º, “d”: só sai o terço de férias indenizadas | Nenhum dos 179. No avulso Z01, de 5.812,02 para 5.587,48 |
| Graduação paga a Estatístico, Advogado e Assistente Judiciário | As leis que criaram os cargos exigem curso superior: [LC 1.235/2014](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2014/lei.complementar-1235-20.03.2014.html) e [Lei 14.783/2012](https://www.al.sp.gov.br/repositorio/legislacao/lei/2012/lei-14783-21.05.2012.html), art. 1º, parágrafo único; [LC 1.172/2012](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2012/lei.complementar-1172-10.04.2012.html), art. 3º, §1º, item 1 | Q07: de 9.184,64 para 8.641,78. Q10: de 9.716,89 para 9.143,55 |

Nos três casos o motor já estava certo. O motor não oferece a opção expressa da SP-PREVCOM sobre as parcelas não incorporáveis; a 11d deve avaliar o campo.

Seguem sem lei localizada: Auxiliar de Administração Pública e Auxiliar Judiciário Chefe, Encarregado e Encarregado Técnico.

`REGRAS.md` ainda traz o texto antigo em R-08, R-21, L-04, L-09 e L-10, e não registra a ressalva da substituição eventual em R-17C. A 11d deve corrigi-lo.

## 7. Produção

Conferida em 27/12/2026, só com `SELECT`. A referência é um banco limpo montado com as migrations do repositório.

| Item | Resultado |
| --- | --- |
| Migrations do TJSP | As 8 estão registradas, com as versões do quadro do plano |
| `power_config` de `JUDICIARIO_SP` | 10 chaves. 9 idênticas; `salary_bases` tem os mesmos valores, mas grava 1197.2 em vez de 1197.20 |
| `org_config` do TJSP | Idêntico, em `coming_soon` |
| Fichas de normas | 32 atos e 38 vínculos do TJSP, idênticos |
| Abate-teto | `abate_teto_activation` idêntico ao do repositório: desligado |
| Tabelas nacionais de 2026 (IRRF, dependente, INSS e teto) | Mesmos valores usados nos testes. Com os de produção, `motor.json` sai idêntico |

O erro da V-08 também está em produção, porque vem da migration. A 11d a corrigiu em 27/12/2026, com a migration `20261229100000_tjsp_revisao_corrections.sql`, autorizada pelo usuário.

## 8. Perguntas

Nenhuma trava a 11d: sem resposta, vale a recomendação. Os valores são do líquido nos cenários citados.

| Nº | Pergunta | Opções e efeito | Recomendação |
| --- | --- | --- | --- |
| 1 | O abono de permanência cobre também a SPPREV do 13º? | **Não** (hoje): 0. **Sim:** +1.143,93 no T07 e +4.089,86 no T15, uma vez por ano | Manter “não”, com aviso e opção |
| 2 | A substituição entra nos quinquênios e na sexta-parte? | **Não** (hoje): 0. **Sim, só na designação:** +726,70 no D01 e +3.009,52 no D05, por mês. **Sempre:** inclui a eventual, como +22,76 no D03 (1 dia) | Só na designação, perguntando na tela |
| 3 | O que entra na antecipação do 13º? | **Como hoje:** 0. **Sem a diferença de comissão:** −1.971,44 no T18. **Com avos para quem entrou no ano:** −565,21 no T10. Dezembro compensa | Manter, com aviso |
| 4 | Como tratar a RETEJ e a GJ maior de quem vai para a comissão? | **Como hoje:** 0. **Manter a RETEJ inteira:** +1.010,10 no C05. **Manter a GJ maior e somar a diferença de padrão:** +1.018,48 no E03 | Manter, com aviso próprio, até um holerite |
| 5 | Aceitar graduação do Oficial de Justiça que entrou antes da exigência de curso superior? | **Não** (hoje): 0. **Sim:** +635,52 no Q06 | Aceitar, com pergunta sobre o ingresso e aviso |
| 6 | O excedente de gabinete paga SPPREV na base padrão? | **Não** (hoje): 0. **Sim:** −374,13 no A25 e −339,58 no A02 | Manter “não” |
| 7 | Na substituição, o AQ usa o grau inicial também na diferença? | **Como hoje** (grau atual só na diferença): 0. **Mesmo critério da nomeação:** +35,29 no Q14. **Grau atual em tudo:** +29,49 no Q14 | Mesmo critério da nomeação |
| 8 | Trocar os padrões do IAMSPE e da pensão? | **Não** (hoje): 0. **IAMSPE pela letra da lei:** −17,70 no X01 e −93,36 no L03. **Pensão com o IAMSPE abatido:** +38,16 no N02 e +161,67 no N05 | Manter os dois |
| 9 | Quais campos novos entram na 11d? | **Representação incorporada:** +868,63 no G06. **Valor da representação:** −205,66 no G05. **Acréscimo de saúde:** +725,00 no X02. **Cotas e agrupamento de diligências:** +195,66 no M01 e +258,49 no M02, fora do líquido | Só os dois de representação. Saúde já tem aviso; diligências precisam de um |

**Holerites que mais resolvem,** sem nome, CPF, matrícula ou dados bancários: comissionado com décimos; quem substitui por poucos dias; demonstrativo do 13º de quem recebe abono; servidor de gabinete; qualquer um com auxílio-saúde.

## 9. Ordem sugerida para a 11d

1. V-12 e V-17: refazer a conta da diferença de comissão e de substituição.
2. V-13, V-20 e V-08: migration de cadastro.
3. V-02: separar designação e substituição eventual.
4. V-15: critério único do grau inicial.
5. Códigos de pendência e avisos para V-01, V-05, V-09, V-10 e L-13.
6. Corrigir `REGRAS.md` e a matriz.

## 10. Depois da 11d

O motor foi corrigido e comparado de novo. `cenarios.json`, `resultados.json` e as leituras de partida de `recalculo.py` não mudaram.

| Conferência | 11c | 11d |
| --- | ---: | ---: |
| Cenários comparados | 177 | 177 |
| Iguais à partida do recálculo | 101 | 118 |
| Iguais com as leituras de lacuna do motor | 112 | 128 |
| Iguais com todas as causas | 177 | 177 |
| Iguais entre os 50 sem lacuna de base | 42 | 46 |
| Avulsos iguais com todas as causas | 9 de 9 | 10 de 10 |

As quatro diferenças que restam entre os 50 são da V-18 (N02 e T16) e da V-21 (M01 e M02).

### Situação de cada causa

| Causa | Situação | O que mudou |
| --- | --- | --- |
| V-01 | Mantida, com aviso (T-25) | Opção de incluir o abono sobre a SPPREV do 13º. Marcada, o T15 dá 34.355,59, igual ao recálculo |
| V-02 | **Corrigida** na designação | A tela pergunta o tipo. Na eventual e sem resposta, a diferença fica fora dos adicionais, com aviso. Avulso Z10: 7.536,54, com efeito de −264,74 |
| V-03 | Mantida, com aviso (T-13) | A antecipação avisa que inclui parcela não incorporada. Dá para retirar |
| V-04 | Mantida, com aviso (T-11) | D04 e E03 com o mesmo líquido |
| V-05 | Mantida, com aviso (T-11) | C05 com o mesmo líquido |
| V-06 | **Corrigida** | Campo para a representação incorporada, com reflexos |
| V-07 | Mantida (T-29) | A ajuda do cartão já avisa |
| V-08 | **Corrigida** | Auxiliar e Oficial de Gabinete exigem ensino médio |
| V-09 | **Corrigida**, com aviso (T-23) | A tela pergunta se o ingresso foi antes da exigência, em vigor desde 18/09/2018 |
| V-10 | Mantida, com aviso (T-28) | O aviso sai para quem entrou no ano |
| V-11 | Mantida (T-08) | Nada |
| V-12 | **Corrigida** | Os décimos abatem do salário base da diferença. A parte de GJ, informada à parte, não abate |
| V-13 | **Corrigida** | GDAC, Pesquisador e Estenotipista só entram na SPPREV por opção |
| V-14 | Mantida (T-02 e T-08) | A mesma conta. Aparece também no Q06 e no Z02, que passaram a ter AQ de graduação |
| V-15 | Mantida (T-01), com critério único | A substituição segue o critério da nomeação, o que muda o Q14. Aparece também no Q06 e no Z03, que passaram a ter AQ de graduação |
| V-16 | **Corrigida** | Campo para o valor do contracheque. Em branco, vale 100% do 1-A, com aviso |
| V-17 | **Corrigida** | A diferença compara o salário base em separado, com piso zero |
| V-18 | Mantida (T-22) | Nada |
| V-19 | Mantida (T-09 e T-18) | Nada |
| V-20 | **Corrigida** | A insalubridade entra na SPPREV por opção |
| V-21 | Mantida, com aviso | Fora do líquido. O quadro das diligências diz o que não entra na conta |

`divergencias.py` deixou de imitar as causas corrigidas. A V-02 continua nele só para a substituição eventual.

### Líquido antes e depois

Todos os outros cenários ficaram com o mesmo líquido, centavo a centavo.

| Cenário | 11c | 11d | Mudança | Causa |
| --- | ---: | ---: | ---: | --- |
| B06 | 8.032,33 | 8.221,50 | +189,17 | V-17 |
| C02 | 9.903,32 | 9.605,40 | −297,92 | V-12 |
| C03 | 9.881,80 | 9.603,28 | −278,52 | V-12 |
| C04 | 9.209,35 | 9.224,87 | +15,52 | V-17 |
| D01 | 8.888,84 | 9.615,54 | +726,70 | V-02 |
| D02 | 7.980,47 | 8.343,82 | +363,35 | V-02 |
| D03 | 5.854,45 | 5.877,21 | +22,76 | V-02 |
| D05 | 15.820,29 | 18.829,81 | +3.009,52 | V-02 |
| D06 | 11.093,81 | 11.643,70 | +549,89 | V-02 |
| D07 | 8.618,49 | 10.464,57 | +1.846,08 | V-02 |
| G01 | 4.815,50 | 4.946,36 | +130,86 | V-13 |
| G02 | 5.114,02 | 5.255,36 | +141,34 | V-13 |
| G03 | 6.677,83 | 6.810,82 | +132,99 | V-13 |
| G04 | 9.266,48 | 9.558,74 | +292,26 | V-13 |
| G05 | 9.293,48 | 9.087,82 | −205,66 | V-16 |
| G06 | 7.736,74 | 8.605,37 | +868,63 | V-06 |
| G08 | 4.217,85 | 4.190,36 | −27,49 | V-20 |
| Q06 | 9.889,33 | 10.524,85 | +635,52 | V-09 |
| Q14 | 7.039,27 | 7.126,05 | +86,78 | V-02 e V-15 |
| T04 | 9.304,90 | 9.395,75 | +90,85 | V-02 |
| T11 | 7.254,94 | 7.516,66 | +261,72 | V-13 |
| Z02 | 5.661,97 | 6.007,67 | +345,70 | V-08 |
| Z03 | 9.652,96 | 10.296,75 | +643,79 | V-08 |
| Z04 | 9.109,11 | 9.605,40 | +496,29 | V-02 e V-12 |
| Z05 | 11.145,82 | 11.510,03 | +364,21 | V-02 |
| Z06 | 9.520,58 | 9.640,00 | +119,42 | V-13 |

### Códigos das leituras sem pendência

As que mudam o líquido ganharam código em [PENDENCIAS_HOMOLOGACAO.md](../PENDENCIAS_HOMOLOGACAO.md): L-04.oj (T-23), L-04.semlinha (T-24), L-09.abono13 (T-25), L-12.terco (T-26), L-13 (T-27), L-14.antecipacao_avos (T-28), L-18.saude (T-29), L-18.creche (T-30) e D-01 (T-31). L-16.cota e L-19 só mudam as diligências, fora do líquido. Na 11e, a V-21 ganhou o código T-32.

### Dados novos na tradução

- `designated`: verdadeiro nos cenários de substituição, que são designação (011.002). No avulso Z10, falso.
- `joinedBeforeRequirement`, `incorporatedRepresentation` e `representationAmount`: ingresso do Oficial antes da exigência, representação incorporada e valor da representação.
- `thirteenth.startDate` na antecipação de quem entrou no ano (T10): só gera o aviso.
- Em `variantes`: o abono sobre a SPPREV do 13º (T07 e T15) e a opção pelas parcelas não incorporáveis na SP-PREVCOM (P03).

### SP-PREVCOM sobre parcelas não incorporáveis

A seção 6 pedia avaliar um campo. **Não foi criado campo novo:** a opção “contribuir também sobre”, que já existia, leva as parcelas à SPPREV, até o teto, e à SP-PREVCOM, no que passar. No P03, com ela, o motor dá 14.731,95, o valor do recálculo para a opção expressa. A tela passou a dizer isso.

Fica **não calculado** o caso de quem fez a opção só na SP-PREVCOM e tem parcelas permanentes abaixo do teto. Faltam o regulamento do plano e um contracheque que mostrem a base da SPPREV.
