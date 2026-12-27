# Regras de cálculo do TJSP, tiradas das normas

Subfase 11a da revisão independente ([plano](../../PLANO_TJSP_2026-12-26.md), seção 9.12). Data: 27/12/2026. Serve de entrada para a subfase 11b, que escreve o recálculo só a partir deste arquivo e das tabelas oficiais.

Este arquivo **não descreve o motor**. Se o motor fizer diferente do que está aqui, a subfase 11c decide de quem é o erro.

## 1. Como ler

### 1.1 Força de cada regra

| Marca | Significado |
| --- | --- |
| **N** | Texto de lei, resolução, portaria ou regulamento |
| **T** | Conferida nos totais ou exemplos oficiais: a conta fecha no centavo |
| **A** | Orientação administrativa do TJSP (tutorial ou comunicado da SGP), sem norma que diga o mesmo |
| **J** | Tese firmada em IRDR ou PUIL |
| **L-nn** | A norma não responde. Ver a lacuna na seção 13. **Não escolha uma leitura em silêncio** |

Quando houver mais de uma leitura, elas têm letra: `L-01(a)`, `L-01(b)`. O recálculo deve produzir **todas** as leituras da lacuna que afetar o cenário, ou deixar a parcela fora e registrar.

### 1.2 Notação

- `P` = padrão da referência 1, grau A, 40 horas = **R$ 972,37**.
- `trunc2(x)` corta na segunda casa. `arred2(x)` arredonda na segunda casa, com meio centavo para cima.
- `n` = quinquênios completos. `d` = dias.
- Percentual escrito como `31,74%` entra na conta como `0,3174`.

### 1.3 Independência

Esta subfase foi feita por sessão que não participou da implementação.

Não foram abertos: o código do motor, os testes, `CENARIOS_REFERENCIA.json`, `MATRIZ_INCIDENCIAS.md`, `DICIONARIO_RUBRICAS.json`, `PENDENCIAS_HOMOLOGACAO.md`, o estudo do TJSP e `regras/REMUNERACAO_CIVIL_ESTADUAL.md`. De `FONTES_NORMATIVAS.md` foram usados só os endereços.

Houve exposição parcial, que a 11c deve levar em conta:

- **Seção 2 do plano:** lida inteira; resume as fontes e dá alguns valores.
- **Seção 10 do plano (cenários):** lida com os valores mascarados.
- **Seção 12.1 do plano (pendências):** lida inteira. Traz os comportamentos adotados pelo motor e quatro valores de AQ (T-01 e T-02).
- **Seção 9.14 do plano (andamento):** lida; resume decisões da implementação, como a diferença de substituição por dia.
- **Seções 6 e 10 do plano:** trazem o fator de 108,6563 UFESP, usado em R-18 só como conferência.
- **`TABELAS_OFICIAIS.json`:** usado só depois da extração própria dos PDFs, para comparar. Traz notas do autor, como a que associa R$ 392,81 à insalubridade.

Nenhuma regra abaixo foi tirada desses trechos. Onde o único apoio é o plano, está dito.

### 1.4 Limites da leitura

- As normas foram lidas nas compilações da Assembleia Legislativa, do Planalto e da Câmara, e nos cadernos do DEJESP, em 27/12/2026.
- Sites que não responderam: páginas da Secretaria da Fazenda (UFESP). A página da SGGD sobre insalubridade abriu sem conteúdo.
- Tabelas de 2027 não foram conferidas. As regras valem para **competências de 2026**, salvo indicação.

## 2. Fontes

| Código | Ato | Endereço |
| --- | --- | --- |
| CE | Constituição do Estado de São Paulo, arts. 115, 129 e 133 | <https://www.al.sp.gov.br/repositorio/legislacao/constituicao/1989/compilacao-constituicao-0-05.10.1989.html> |
| CF | Constituição Federal, arts. 7º, 37, 39 e 40 | <https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm> |
| EST | Lei 10.261/1968 (Estatuto) | <https://www.al.sp.gov.br/repositorio/legislacao/lei/1968/compilacao-lei-10261-28.10.1968.html> |
| LC 1.111 | LC 1.111/2010 (plano de cargos), compilada | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2010/compilacao-lei.complementar-1111-25.05.2010.html> |
| LC 1.217 | LC 1.217/2013 (escalas, AQ, GDAC, nível II) | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2013/lei.complementar-1217-12.11.2013.html> |
| LC 1.273 | LC 1.273/2015 (Oficial de Justiça, RETEJ) | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2015/lei.complementar-1273-17.09.2015.html> |
| LC 1.441 | LC 1.441/2026 (novos percentuais do AQ) | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2026/lei.complementar-1441-05.05.2026.html> |
| RES 1.014 | Resolução TJSP 1.014/2026 (GJ e gratificações) | [DEJESP 4424](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4424&idVolume=4424&pagina=1), 27/04/2026 |
| A03a | Anexo 03a da Resolução CNJ 102, abril/2026 (efetivos) | <https://www.tjsp.jus.br/Download/Portal/CanaisComunicacao/Transparencia/ResCNJ102_Default/Anexo03a/rescnj215anexo03a202604.pdf> |
| A03b | Anexo 03b da Resolução CNJ 102, abril/2026 (comissão) | <https://www.tjsp.jus.br/Download/Portal/CanaisComunicacao/Transparencia/ResCNJ102_Default/Anexo03b/rescnj215anexo03b202604.pdf> |
| TUT | Tutorial da SGP sobre o desmembramento da folha (07/2025), cópia da AOJESP | <https://aojesp.org.br/wp-content/uploads/2025/08/componentes-dos-vencimentos-desmembramento-da-folha.pdf> |
| COM 94 | Comunicado SGP 94/2024, cópia da APATEJ | <https://www.apatej.org.br/wp-content/uploads/2024/12/COMUNICADO-No-94-2024-SGP-1.pdf> |
| COM 87 | Comunicado SGP 87/2025 (base da SPPREV) | [DEJESP 4255](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4255&idVolume=4255&pagina=79), 01/08/2025, p. 79 |
| REG | Regulamento Interno dos Servidores do TJSP | <https://www.tjsp.jus.br/Download/Portal/Biblioteca/Biblioteca/Legislacao/RegulamentoInternoServidoresTJSP.pdf> |
| IRDR 40 | IRDR, Tema 40 do TJSP (base do AQ) | <https://www.tjsp.jus.br/NugepNac/Irdr/DetalheTema?codigoNoticia=63350&pagina=1> |
| PUIL | Entendimentos firmados pela Turma de Uniformização | <https://www.tjsp.jus.br/Download/Portal/NugepNac/Precedentes/EntendimentosFirmadosPuil.pdf> |
| LC 432 | LC 432/1985 (insalubridade) | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1985/compilacao-lei.complementar-432-18.12.1985.html> |
| LC 506 | LC 506/1987 (trabalho noturno) | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1987/compilacao-lei.complementar-506-27.01.1987.html> |
| LC 1.361 | LC 1.361/2021 | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2021/compilacao-lei.complementar-1361-21.10.2021.html> |
| LEI 18.373 | Lei 18.373/2025 (extinção de cargos da saúde) | <https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/lei-18373-23.12.2025.html> |
| LC 1.012 | LC 1.012/2007 (contribuição à SPPREV) | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1012-05.07.2007.html> |
| LC 1.354 | LC 1.354/2020 (previdência estadual) | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2020/lei.complementar-1354-06.03.2020.html> |
| LC 644 | LC 644/1989 (13º) | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html> |
| LC 1.437 | LC 1.437/2025 (férias) | <https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2025/lei.complementar-1437-23.12.2025.html> |
| DEC 70.310 | Decreto 70.310/2025 (antecipação do 13º) | <https://www.al.sp.gov.br/repositorio/legislacao/decreto/2025/decreto-70310-29.12.2025.html> |
| LEI 9.250 e outras federais | Citadas com endereço nas regras R-20 a R-25 | |

Os atos citados uma só vez trazem o endereço na própria regra.

## 3. Vencimento

### R-01 Padrão do cargo efetivo (N, T)

- **Regra:** o vencimento é o valor da escala para a referência, o grau e a jornada.
- **Ato:** LC 1.111, arts. 3º e 4º; valores no Anexo I da LC 1.217 (art. 4º).
- **Vigência:** desde 01/12/2013. Não houve escala nova depois. Os reajustes anuais vieram pelo percentual da GJ (R-04).
- **Jornadas:** 40 horas. Exceções: referências 11 e 12, 30 horas; referência 13, 20 horas (art. 4º, §1º); Assistente Social, 30 horas (§3º); Psicólogo, 30 horas (§4º).
- **Oficial de Justiça:** referência 7 desde 18/09/2018 (LC 1.273, art. 1º).

| Escala | Ref. | A | B | C | D | E | F | G | H | I | J | K | L | M | N | O | P | Q | R |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 40h | 1 | 972,37 | 986,95 | 1.001,76 | 1.016,78 | 1.032,04 | 1.047,52 | 1.078,94 | 1.095,13 | 1.111,55 | 1.128,23 | 1.145,15 | 1.162,33 | 1.197,20 | 1.215,16 | 1.233,38 | 1.251,88 | 1.270,66 | 1.289,72 |
| 40h | 2 | 1.210,17 | 1.228,32 | 1.246,74 | 1.265,44 | 1.284,43 | 1.303,69 | 1.342,80 | 1.362,94 | 1.383,39 | 1.404,14 | 1.425,20 | 1.446,58 | 1.489,98 | 1.512,33 | 1.535,01 | 1.558,04 | 1.581,41 | 1.605,13 |
| 40h | 3 | 1.253,91 | 1.272,72 | 1.291,81 | 1.311,18 | 1.330,85 | 1.350,81 | 1.391,34 | 1.412,21 | 1.433,39 | 1.454,89 | 1.476,72 | 1.498,87 | 1.543,83 | 1.566,99 | 1.590,49 | 1.614,35 | 1.638,57 | 1.663,15 |
| 40h | 4 | 1.560,09 | 1.583,49 | 1.607,25 | 1.631,36 | 1.655,83 | 1.680,66 | 1.731,08 | 1.757,05 | 1.783,41 | 1.810,16 | 1.837,31 | 1.864,87 | 1.920,81 | 1.949,63 | 1.978,87 | 2.008,55 | 2.038,68 | 2.069,26 |
| 40h | 5 | 1.968,34 | 1.997,87 | 2.027,83 | 2.058,25 | 2.089,13 | 2.120,46 | 2.184,08 | 2.216,84 | 2.250,09 | 2.283,84 | 2.318,10 | 2.352,87 | 2.423,46 | 2.459,81 | 2.496,71 | 2.534,16 | 2.572,17 | 2.610,75 |
| 40h | 6 | 2.070,40 | 2.101,46 | 2.132,98 | 2.164,98 | 2.197,45 | 2.230,41 | 2.297,33 | 2.331,79 | 2.366,76 | 2.402,26 | 2.438,30 | 2.474,87 | 2.549,12 | 2.587,35 | 2.626,16 | 2.665,56 | 2.705,54 | 2.746,12 |
| 40h | 7 | 2.618,80 | 2.658,08 | 2.697,95 | 2.738,42 | 2.779,50 | 2.821,19 | 2.905,83 | 2.949,41 | 2.993,65 | 3.038,56 | 3.084,14 | 3.130,40 | 3.224,31 | 3.272,68 | 3.321,77 | 3.371,59 | 3.422,17 | 3.473,50 |
| 40h | 8 | 3.499,27 | 3.551,76 | 3.605,04 | 3.659,12 | 3.714,00 | 3.769,71 | 3.882,80 | 3.941,05 | 4.000,16 | 4.060,16 | 4.121,07 | 4.182,88 | 4.308,37 | 4.372,99 | 4.438,59 | 4.505,17 | 4.572,75 | 4.641,34 |
| 30h | 8 | 2.624,45 | 2.663,82 | 2.703,77 | 2.744,33 | 2.785,50 | 2.827,28 | 2.912,10 | 2.955,78 | 3.000,11 | 3.045,12 | 3.090,79 | 3.137,15 | 3.231,27 | 3.279,74 | 3.328,93 | 3.378,87 | 3.429,55 | 3.480,99 |
| Saúde | 11 | 1.350,78 | 1.371,04 | 1.391,61 | 1.412,48 | 1.433,67 | 1.455,17 | 1.498,87 | 1.521,35 | 1.544,17 | 1.567,33 | 1.590,84 | 1.614,71 | 1.663,15 | 1.688,09 | 1.713,42 | 1.739,12 | 1.765,20 | 1.791,68 |
| Saúde | 12 | 2.697,35 | 2.737,81 | 2.778,88 | 2.820,56 | 2.862,87 | 2.905,81 | 2.992,99 | 3.037,89 | 3.083,45 | 3.129,71 | 3.176,65 | 3.224,30 | 3.321,03 | 3.370,85 | 3.421,41 | 3.472,73 | 3.524,82 | 3.577,69 |
| Saúde | 13 | 2.778,87 | 2.820,57 | 2.862,86 | 2.905,82 | 2.949,40 | 2.993,65 | 3.083,46 | 3.129,71 | 3.176,66 | 3.224,31 | 3.272,67 | 3.321,76 | 3.421,42 | 3.472,74 | 3.524,83 | 3.577,70 | 3.631,37 | 3.685,84 |

A referência 6 existe na escala, mas nenhum cargo do A03a a usa. A lei também traz a escala de 30 horas para as referências 1 a 7; nenhum cargo do A03a a usa, por isso só a referência 8 foi transcrita.

### R-02 Referência do cargo em comissão (N, T)

- **Regra:** valor da escala de comissão, por referência e nível.
- **Ato:** Anexo II da LC 1.217.
- **Nível 2:** depende de 10 anos de exercício em cargo em comissão e de avaliação positiva nas 5 últimas (LC 1.217, art. 7º). Os efeitos começam quando os requisitos são preenchidos (J: PUIL 024).
- **Vigência:** desde 01/12/2013.

| Referência | Nível 1 | Nível 2 |
| --- | ---: | ---: |
| I | 1.482,21 | 1.704,54 |
| II | 1.712,16 | 1.968,98 |
| III | 1.726,61 | 1.985,60 |
| IV | 1.947,37 | 2.239,47 |
| V | 2.430,92 | 2.795,56 |
| VI | 2.687,15 | 3.090,23 |
| VII | 3.229,84 | 3.714,32 |
| VIII | 4.047,16 | 4.654,23 |
| IX | 4.214,04 | 4.846,14 |
| X | 4.283,68 | 4.926,23 |
| XI | 4.486,04 | 5.158,94 |
| XII | 4.777,75 | 5.494,41 |
| XIII | 5.174,58 | 5.950,77 |
| XIV | 6.372,96 | 7.328,90 |

### R-03 Cargos em extinção (N)

- Auxiliar de Administração Pública, Executivo Público, Auxiliar Judiciário Chefe, Encarregado e Encarregado Técnico: extintos na vacância (LC 1.111, art. 38).
- Agente de Serviços e Agente Operacional: extintos na vacância (LC 1.217, art. 9º).
- Auxiliar de Saúde, Enfermeiro e Médico: extintos na vacância desde a publicação da Lei 18.373, de 23/12/2025 (art. 1º, II).
- A extinção não muda o vencimento de quem ocupa o cargo. Tem efeito possível no abono de permanência (R-26).

## 4. Gratificação Judiciária e parcelas da tabela

### R-04 Gratificação Judiciária, GJ (N, T)

- **Conta:** `GJ = trunc2(P × percentual do cargo)`.
- **Base:** sempre `P` (R$ 972,37), qualquer que seja o grau ou a jornada.
- **Ato:** LC 1.111, art. 35 (que mantém o art. 52 da LC 715/1993); percentuais na RES 1.014, art. 1º e anexo.
- **Vigência:** efeitos desde **01/03/2026**.
- **Truncamento:** nos seis totais oficiais em que truncar e arredondar dariam centavos diferentes, sem outra parcela no meio, o truncado bate nos seis e o arredondado em nenhum.
- **Quem recebe:** todos os servidores e inativos (REG, art. 140). Vedada a quem está afastado para outro órgão, salvo se incorporada, na Justiça Eleitoral de São Paulo ou em entidade de classe (art. 141).
- **Lotação:** a resolução tem percentual próprio para “gabinete” em alguns cargos. Onde não há linha de gabinete, vale o percentual geral.

### R-05 Adicional da tabela oficial (T, L-02)

- **O que é:** em vários cargos, o total do A03a e do A03b é maior que padrão + GJ. A diferença é constante em todos os graus e níveis e corresponde a `trunc2(P × percentual)`.
- **Ato:** **nenhum dos atos lidos** dá esse percentual nem o nome da parcela.
- **Área da saúde:** Médico, Dentista, Enfermeiro e Auxiliar de Saúde têm diferença fixa de R$ 392,81, que não é percentual de `P` com uma casa (ver R-14).
- **Uso:** para recompor o total oficial, some a coluna “Adicional”. Para qualquer outra conta (AQ, tempo de serviço, SPPREV, 13º), a natureza da parcela é a lacuna L-02.

### R-06 RETEJ, só Oficial de Justiça (N, T)

- **Conta:** `RETEJ = arred2(31,74% × padrão do grau atual)`.
- **Ato:** LC 1.111, art. 37, na redação da LC 1.273.
- **Vigência:** desde 18/09/2018.
- **Arredondamento:** confere nos 18 graus com `arred2`; com truncamento, só em 7.
- **Efeitos:** entra na base do adicional por tempo de serviço e da sexta-parte (§2º). Incorpora-se para todos os efeitos (§3º).

### R-07 Total da tabela oficial (T)

`total oficial = padrão + GJ + adicional da tabela + RETEJ`

Conferência feita nesta subfase, a partir do texto dos PDFs:

- A03a: 39 tabelas × 18 graus = **702 totais**, todos recompostos.
- A03b: 25 classes × 2 níveis = **50 totais**, todos recompostos.
- Os 752 totais extraídos são iguais aos de [TABELAS_OFICIAIS.json](../TABELAS_OFICIAIS.json), que pode ser usado na 11b para os graus intermediários.

Vigência dos anexos: 01/03/2026. A coluna do AQ no A03a está zerada e ainda mostra os percentuais antigos; não use.

#### Cargos efetivos

O total do Oficial de Justiça inclui o RETEJ: R$ 831,21 no grau A e R$ 1.102,49 no grau R.

| Cargo | Lotação | Ref. | Jornada | GJ % | GJ (R$) | Adicional % | Adicional (R$) | Total A | Total R |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Administrador Judiciário | geral | 7 | 40h | 666,4 | 6.479,87 | — | — | 9.098,67 | 9.953,37 |
| Administrador Judiciário | gabinete | 7 | 40h | 817,3 | 7.947,18 | 47,6 | 462,84 | 11.028,82 | 11.883,52 |
| Advogado Judiciário | geral | 8 | 40h | 1.973,0 | 19.184,86 | 132,5 | 1.288,39 | 23.972,52 | 25.114,59 |
| Analista de Sistemas Judiciário | geral | 7 | 40h | 666,4 | 6.479,87 | — | — | 9.098,67 | 9.953,37 |
| Analista de Sistemas Judiciário | gabinete | 7 | 40h | 817,3 | 7.947,18 | 47,6 | 462,84 | 11.028,82 | 11.883,52 |
| Analista em Comunicação e Processamento de Dados Judiciário | geral | 7 | 40h | 666,4 | 6.479,87 | — | — | 9.098,67 | 9.953,37 |
| Analista em Comunicação e Processamento de Dados Judiciário | gabinete | 7 | 40h | 817,3 | 7.947,18 | 47,6 | 462,84 | 11.028,82 | 11.883,52 |
| Arquiteto Judiciário | geral | 7 | 40h | 666,4 | 6.479,87 | — | — | 9.098,67 | 9.953,37 |
| Assistente Social Judiciário | geral | 8 | 30h | 817,2 | 7.946,20 | — | — | 10.570,65 | 11.427,19 |
| Assistente Social Judiciário | gabinete | 8 | 30h | 859,1 | 8.353,63 | 47,6 | 462,84 | 11.440,92 | 12.297,46 |
| Auxiliar de Administração Pública Judiciário | geral | 7 | 40h | 650,1 | 6.321,37 | — | — | 8.940,17 | 9.794,87 |
| Bibliotecário Judiciário | geral | 7 | 40h | 666,4 | 6.479,87 | — | — | 9.098,67 | 9.953,37 |
| Cirurgião Dentista Judiciário | geral | 13 | 20h | 933,1 | 9.073,18 | fixo | 392,81 | 12.244,86 | 13.151,83 |
| Contador Judiciário | geral | 7 | 40h | 702,5 | 6.830,89 | 50,6 | 492,01 | 9.941,70 | 10.796,40 |
| Contador Judiciário | gabinete | 7 | 40h | 820,7 | 7.980,24 | 54,8 | 532,85 | 11.131,89 | 11.986,59 |
| Enfermeiro Judiciário | geral | 12 | 30h | 850,8 | 8.272,92 | fixo | 392,81 | 11.363,08 | 12.243,42 |
| Engenheiro Judiciário | geral | 7 | 40h | 666,4 | 6.479,87 | — | — | 9.098,67 | 9.953,37 |
| Estatístico Judiciário | geral | 7 | 40h | 817,3 | 7.947,18 | 47,6 | 462,84 | 11.028,82 | 11.883,52 |
| Executivo Público Judiciário | geral | 8 | 40h | 1.054,9 | 10.257,53 | 87,3 | 848,87 | 14.605,67 | 15.747,74 |
| Médico Judiciário | geral | 13 | 20h | 933,1 | 9.073,18 | fixo | 392,81 | 12.244,86 | 13.151,83 |
| Oficial de Justiça | geral | 7 | 40h | 702,0 | 6.826,03 | — | — | 10.276,04 | 11.402,02 |
| Psicólogo Judiciário | geral | 8 | 30h | 817,2 | 7.946,20 | — | — | 10.570,65 | 11.427,19 |
| Psicólogo Judiciário | gabinete | 8 | 30h | 859,1 | 8.353,63 | 47,6 | 462,84 | 11.440,92 | 12.297,46 |
| Agente de Fiscalização Judiciário | geral | 4 | 40h | 377,7 | 3.672,64 | — | — | 5.232,73 | 5.741,90 |
| Agente de Fiscalização Judiciário | gabinete | 4 | 40h | 648,0 | 6.300,95 | 43,4 | 422,00 | 8.283,04 | 8.792,21 |
| Auxiliar de Saúde Judiciário | geral | 11 | 30h | 424,5 | 4.127,71 | fixo | 392,81 | 5.871,30 | 6.312,20 |
| Escrevente Técnico Judiciário | geral | 5 | 40h | 495,1 | 4.814,20 | — | — | 6.782,54 | 7.424,95 |
| Escrevente Técnico Judiciário | gabinete | 5 | 40h | 632,3 | 6.148,29 | 43,4 | 422,00 | 8.538,63 | 9.181,04 |
| Técnico em Comunicação e Processamento de Dados Judiciário | geral | 5 | 40h | 584,3 | 5.681,55 | 43,4 | 422,00 | 8.071,89 | 8.714,30 |
| Técnico em Comunicação e Processamento de Dados Judiciário | gabinete | 5 | 40h | 734,5 | 7.142,05 | 74,0 | 719,55 | 9.829,94 | 10.472,35 |
| Técnico em Informática Judiciário | geral | 5 | 40h | 584,3 | 5.681,55 | 43,4 | 422,00 | 8.071,89 | 8.714,30 |
| Técnico em Informática Judiciário | gabinete | 5 | 40h | 734,5 | 7.142,05 | 74,0 | 719,55 | 9.829,94 | 10.472,35 |
| Agente Administrativo Judiciário | geral | 3 | 40h | 301,2 | 2.928,77 | — | — | 4.182,68 | 4.591,92 |
| Agente Administrativo Judiciário | gabinete | 3 | 40h | 472,1 | 4.590,55 | 55,4 | 538,69 | 6.383,15 | 6.792,39 |
| Agente de Segurança Judiciário | geral | 4 | 40h | 415,7 | 4.042,14 | 28,3 | 275,18 | 5.877,41 | 6.386,58 |
| Agente de Serviços Judiciário | geral | 1 | 40h | 229,1 | 2.227,69 | — | — | 3.200,06 | 3.517,41 |
| Agente de Serviços Judiciário | gabinete | 1 | 40h | 388,7 | 3.779,60 | 55,4 | 538,69 | 5.290,66 | 5.608,01 |
| Agente Operacional Judiciário | geral | 2 | 40h | 283,7 | 2.758,61 | — | — | 3.968,78 | 4.363,74 |
| Agente Operacional Judiciário | gabinete | 2 | 40h | 459,0 | 4.463,17 | 55,4 | 538,69 | 6.212,03 | 6.606,99 |

#### Cargos em comissão

| Cargo | Lotação | Ref. | GJ % | GJ (R$) | Adicional % | Adicional (R$) | Total N1 | Total N2 |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Auxiliar Judiciário Encarregado | geral | I | 342,4 | 3.329,39 | — | — | 4.811,60 | 5.033,93 |
| Auxiliar Judiciário Chefe | geral | II | 387,9 | 3.771,82 | — | — | 5.483,98 | 5.740,80 |
| Auxiliar Judiciário Chefe | gabinete | II | 573,7 | 5.578,48 | 58,4 | 567,86 | 7.858,50 | 8.115,32 |
| Auxiliar Judiciário Encarregado Técnico | geral | III | 397,8 | 3.868,08 | — | — | 5.594,69 | 5.853,68 |
| Assistente Judiciário | geral | IV | 861,8 | 8.379,88 | 181,5 | 1.764,85 | 12.092,10 | 12.384,20 |
| Auxiliar de Gabinete Judiciário | geral | IV | 543,0 | 5.279,96 | 42,2 | 410,34 | 7.637,67 | 7.929,77 |
| Oficial de Gabinete Judiciário | geral | V | 691,7 | 6.725,88 | 67,5 | 656,34 | 9.813,14 | 10.177,78 |
| Analista Técnico Judiciário | geral | V | 625,5 | 6.082,17 | 42,2 | 410,34 | 8.923,43 | 9.288,07 |
| Analista Técnico Judiciário | gabinete | V | 801,3 | 7.791,60 | 64,0 | 622,31 | 10.844,83 | 11.209,47 |
| Chefe de Seção Judiciário | geral | VI | 704,7 | 6.852,29 | 28,3 | 275,18 | 9.814,62 | 10.217,70 |
| Chefe de Seção Judiciário | gabinete | VI | 904,0 | 8.790,22 | 90,9 | 883,88 | 12.361,25 | 12.764,33 |
| Chefe de Seção Técnica Judiciário | geral | VII | 843,5 | 8.201,94 | 96,0 | 933,47 | 12.365,25 | 12.849,73 |
| Chefe de Seção Técnica Judiciário | gabinete | VII | 1.034,8 | 10.062,08 | 108,1 | 1.051,13 | 14.343,05 | 14.827,53 |
| Supervisor de Serviço | geral | VIII | 1.133,0 | 11.016,95 | 104,2 | 1.013,20 | 16.077,31 | 16.684,38 |
| Supervisor de Serviço | gabinete | VIII | 1.198,2 | 11.650,93 | 125,2 | 1.217,40 | 16.915,49 | 17.522,56 |
| Assistente Técnico de Gabinete Judiciário | geral | IX | 1.189,5 | 11.566,34 | 104,2 | 1.013,20 | 16.793,58 | 17.425,68 |
| Assistente Jurídico | geral | IX | 1.189,5 | 11.566,34 | 104,2 | 1.013,20 | 16.793,58 | 17.425,68 |
| Coordenador | geral | X | 1.248,7 | 12.141,98 | 118,0 | 1.147,39 | 17.573,05 | 18.215,60 |
| Coordenador | gabinete | X | 1.309,4 | 12.732,21 | 138,5 | 1.346,73 | 18.362,62 | 19.005,17 |
| Assistente Técnico Judiciário | geral | XI | 1.305,6 | 12.695,26 | 118,0 | 1.147,39 | 18.328,69 | 19.001,59 |
| Diretor | geral | XII | 1.409,5 | 13.705,55 | 132,5 | 1.288,39 | 19.771,69 | 20.488,35 |
| Diretor | gabinete | XII | 1.788,4 | 17.389,86 | 139,1 | 1.352,56 | 23.520,17 | 24.236,83 |
| Assessor Técnico de Gabinete Judiciário | geral | XIII | 1.846,1 | 17.950,92 | 132,5 | 1.288,39 | 24.413,89 | 25.190,08 |
| Secretário | geral | XIV | 2.410,3 | 23.437,03 | 209,5 | 2.037,11 | 31.847,10 | 32.803,04 |
| Chefe de Gabinete Judiciário | geral | XIV | 1.957,0 | 19.029,28 | 140,9 | 1.370,06 | 26.772,30 | 27.728,24 |

## 5. Vantagens

### R-08 Adicional de Qualificação, AQ (N, com base em L-01)

- **Conta:** `AQ = percentual do título × base`.
- **Ato:** LC 1.111, arts. 37-A e 37-B, incluídos pela LC 1.217.

| Título | 01/12/2013 a 05/05/2026 | Desde 06/05/2026 (LC 1.441) |
| --- | ---: | ---: |
| Doutorado | 12,5% | 20% |
| Mestrado | 10% | 15% |
| Especialização (mínimo de 360 horas) | 7,5% | 10% |
| Graduação | 5% | 7,5% |

- **Data dos novos percentuais:** a LC 1.441 vale desde a publicação. O [Relatório de Gestão 2026](https://www.tjsp.jus.br/download/Portal/RelatorioDeGestao/2026/relat%C3%B3rio%20de%20gest%C3%A3o%202026.pdf?d=639319025804713736) informa diferenças devidas “a partir de 6 de maio” (A). Em maio de 2026 há duas alíquotas no mês; a divisão por dias não está escrita (L-17).
- **Um só título:** os percentuais não se somam (art. 37-B, §1º).
- **Início:** protocolo do diploma (art. 37-B, §2º).
- **Vedação:** não é devido quando o curso é requisito do cargo ou está no mesmo nível de escolaridade exigido para ingresso, no cargo efetivo **ou em comissão** (art. 37-A, §1º).
- **Cedido:** não recebe, salvo cessão sem prejuízo de vencimentos, mandato classista, mandato eletivo ou campanha (art. 37-B, §3º).
- **Aposentado:** só se o título for anterior à inativação (art. 37-A, §5º).
- **Não gera reflexo, pela lei:** “não se incorporará para nenhum efeito e sobre ele não incidirá vantagem de qualquer natureza” (art. 37-A, §4º). Ver R-10 e L-03.

**Escolaridade de ingresso** (LC 1.111, Anexo VII, com alterações):

| Nível | Cargos | Graduação gera AQ? |
| --- | --- | --- |
| Fundamental | Agente Administrativo, Operacional, de Serviços e de Segurança | Sim |
| Médio | Escrevente, Agente de Fiscalização, Auxiliar de Saúde, Técnico em Informática e em Comunicação e Processamento de Dados | Sim |
| Superior | Administrador, Analistas, Arquiteto, Assistente Social, Bibliotecário, Dentista, Contador, Enfermeiro, Engenheiro, Executivo Público, Médico, Psicólogo; Oficial de Justiça para quem ingressou pela regra da LC 1.273 | Não |
| Comissão, médio | Auxiliar de Gabinete, Oficial de Gabinete, Chefe de Seção | Sim |
| Comissão, superior | Demais cargos do anexo | Não |

- Oficial de Justiça que já ocupava o cargo quando a exigência subiu para nível superior: L-04. A LC 1.273/2015, art. 4º, põe a exigência em vigor três anos depois da publicação, em 18/09/2018.
- Advogado, Estatístico e Assistente Judiciário não têm linha no Anexo VII, mas as leis que criaram os cargos exigem curso superior. A graduação não gera AQ: [LC 1.235/2014](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2014/lei.complementar-1235-20.03.2014.html) e [Lei 14.783/2012](https://www.al.sp.gov.br/repositorio/legislacao/lei/2012/lei-14783-21.05.2012.html), art. 1º, parágrafo único; [LC 1.172/2012](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2012/lei.complementar-1172-10.04.2012.html), art. 3º, §1º, item 1.
- Auxiliar de Administração Pública e Auxiliar Judiciário Chefe, Encarregado e Encarregado Técnico: sem lei localizada (L-04).

**Base.** A lei manda usar “os vencimentos brutos equivalentes à base de contribuição previdenciária do cargo em que o servidor estiver em exercício” (art. 37-B). As fontes divergem sobre o que isso inclui; ver L-01, com as leituras (a), (b) e (c).

**Exemplo oficial (TUT, com 5%):** salário base 2.000,00 + GJ do cargo efetivo 4.000,00 → AQ de 300,00 (código 009.825). GJ não incorporada de 1.500,00 → AQ de 75,00 (código 009.826).

### R-09 Adicional por tempo de serviço, ATS (N, A, T)

- **Conta:** `ATS = 5% × n × base`. Simples, sem quinquênio sobre quinquênio.
- **Ato:** LC 1.111, art. 7º, I; EST, art. 127; CE, art. 129. A vedação do efeito cascata está na CE, art. 115, XVI.
- **Tempo:** cada 5 anos de efetivo exercício. Falta abonada e licença para tratamento de saúde contam (J: PUIL 034).

### R-10 Sexta-parte, 6P (N, A, T)

- **Conta:** `6P = (base + ATS sobre essa base) ÷ 6`.
- **Tempo:** 20 anos de efetivo exercício (CE, art. 129, que prevalece sobre os 25 anos do EST, art. 130).
- **Ato:** CE, art. 129; LC 1.111, art. 7º, II. A inclusão do ATS na conta vem do TUT e do exemplo abaixo.

**Verbas na base do ATS e da 6P:**

| Verba | Entra? | Apoio |
| --- | --- | --- |
| Salário base (padrão) | Sim | N |
| Décimos de cargo incorporados (003.xxx) | Sim | A (TUT) |
| Diferença de cargo em comissão ou substituição (011.xxx) | Sim | A (TUT) |
| GJ, incorporada ou não | Sim | A (TUT) |
| Representação incorporada | Sim | A (TUT) |
| Representação não incorporada (005.840 e semelhantes) | Não consta da lista do TUT | A |
| RETEJ | Sim | N (LC 1.111, art. 37, §2º) |
| GDAC | Sim | N (LC 1.217, art. 11, §2º) |
| Pesquisador e Estenotipista | Sim | N (LC 1.111, art. 36, §3º) |
| Complemento de Enquadramento | Sim | A (TUT) |
| AQ | Sim, desde a folha de janeiro/2025, para quem não tem ação com “efeito cascata” | A (COM 94, item 4). Contra o texto da LC 1.111, art. 37-A, §4º: L-03 |
| Insalubridade | Não | J por analogia (PUIL 026 e 027, de outras carreiras); não consta da lista do TUT |
| Abono de permanência | Não | J (PUIL 010) |
| Adicional da tabela (R-05) | Não se sabe | L-02 |
| Auxílios, terço, 13º, indenizações | Não | Não são vencimento |

O critério geral é “vencimento e verbas permanentes, excluídas as eventuais” (J: PUIL 052).

**Desdobramento em códigos:** desde a folha de julho/2025, ATS e 6P são calculados em separado sobre as verbas permanentes ou incorporadas (009.823 e 010.812) e sobre as não incorporadas (009.824 e 010.813). Isso importa para a SPPREV (R-18).

**Exemplo oficial completo (TUT),** com 4 quinquênios, sexta-parte e AQ de 5%:

| Verba | Permanente | Não incorporada |
| --- | ---: | ---: |
| Salário base | 2.000,00 | |
| GJ | 4.000,00 | 1.500,00 |
| AQ, 5% | 300,00 | 75,00 |
| ATS, 20% | 1.260,00 | 315,00 |
| 6P | 1.260,00 | 315,00 |
| **Total: 11.025,00** | 8.820,00 | 2.205,00 |

A ordem é: verbas → AQ → ATS → 6P.

### R-11 Pesquisador e Estenotipista (N)

- **Conta:** `P × percentual`. Pesquisador: 123,4% (R$ 1.199,90). Estenotipista: 259,1% (R$ 2.519,41).
- **Ato:** LC 1.111, art. 36; percentuais na RES 1.014, art. 2º.
- **Vigência:** efeitos desde 01/03/2026. Antes: 118,3% e 248,5%.
- **Condição:** designação formal.

### R-12 GDAC (N)

- **Conta:** `P × 121,0%` = R$ 1.176,5677. Truncado, 1.176,56; arredondado, 1.176,57 (L-16).
- **Quem:** Agente Administrativo, Agente Operacional e Agente de Serviços em unidade judicial de 1º ou 2º grau.
- **Ato:** LC 1.217, art. 11; percentual na RES 1.014, art. 3º.
- **Vigência:** efeitos desde 01/03/2026. Antes: 116,0%.

### R-13 Gratificação de representação (N e A, L-05)

- **Quem:** quem exerce função típica de gabinete ou função de confiança (REG, art. 137).
- **Vedações:** não se acumula com serviço extraordinário nem com trabalho noturno (REG, art. 139).
- **Valores localizados:**
  - Escrevente de equipe de gabinete de UPJ: R$ 680,65 por mês desde a folha de janeiro/2025 (A: COM 94, item 3). Coincide com `trunc2(70% × P)`; a norma não diz que é essa a conta.
  - Escrevente de apoio a gabinete ou de automação no eproc: percentual “a ser definido pela Presidência” (N: Portaria 10.579/2025; [DEJESP 4253](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4253&idVolume=4253&pagina=1)). O [anexo da SGP ao Relatório de Gestão 2025](https://www.tjsp.jus.br/download/Portal/RelatorioDeGestao/2025/anexo_sgp-folha_de_pagamento_e_aux%C3%ADlios.pdf?d=638987348001616723) informa 100% de `P`, R$ 972,37 (A).
- Não incorporada, salvo a já incorporada até 12/11/2019.

### R-14 Insalubridade (N, valor em L-06)

- **Regra:** valor fixo por grau mínimo, médio ou máximo, sem relação com o vencimento.
- **Ato:** LC 432, art. 3º, na redação da LC 1.179/2012. O último valor escrito na lei, de 01/01/2012: máximo 497,60; médio 248,80; mínimo 124,40.
- **Reajuste:** era anual, pelo IPC-FIPE. A LC 1.361/2021 revogou o reajuste desde 01/11/2021.
- **Início:** depende de laudo homologado e retroage ao início do exercício no local insalubre (LC 432, art. 3º-A, redação em vigor desde 01/01/2022).
- **Não incorporada** para quem está em atividade (A: TUT).
- **Valor atual:** o plano cita R$ 785,67 (máximo), 392,81 (médio) e 196,38 (mínimo). Não consegui ler o ato. O valor médio, 392,81, é exatamente a diferença dos quatro cargos da saúde no A03a (T).
- **Atenção:** o total oficial de Médico, Dentista, Enfermeiro e Auxiliar de Saúde **já contém** os R$ 392,81. Não some a insalubridade média de novo.

### R-15 Trabalho noturno (N)

- **Conta por hora:** `retribuição global mensal ÷ divisor × percentual`.
- **Percentual:** 10% das 19h às 24h; 20% da 0h às 5h (LC 506, art. 3º).
- **Divisor:** 240 na jornada de 40 horas; 180 na de 30; 120 na de 20 (LC 506, art. 3º, §1º).
- **Vedado** a quem recebe representação (LC 506, art. 9º; REG, art. 139).

### R-16 Serviço extraordinário (N, divisor em L-07)

- **Conta:** remuneração da hora normal × 1,5 × horas (EST, art. 136, redação da LC 1.361/2021).
- **Vedado** a quem recebe representação (REG, art. 139). O auxílio-alimentação pago por serviço extraordinário em dia útil não se soma ao do mês (REG, art. 125, II).

## 6. Cargo em comissão, substituição e designação

### R-17 Quem é só de comissão (N, T)

- Recebe a referência do cargo em comissão (R-02), a GJ do cargo e o adicional da tabela. O total é o do A03b.
- Contribui para o INSS, sobre o total bruto, até o teto (R-20).

### R-17A Efetivo que ocupa cargo em comissão (N, A, T)

- **Direito de opção:** pode optar pelo vencimento do cargo efetivo (LC 1.111, art. 6º).
- **Conta (TUT):**
  1. Salário base = padrão do cargo **efetivo**, no grau do servidor (001.001).
  2. `diferença total = referência da comissão − padrão do efetivo`.
  3. Se tiver `k` décimos incorporados desse cargo: `décimos = arred2(k/10 × diferença total)` (003.xxx).
  4. `diferença não incorporada = diferença total − décimos` (011.827 na nomeação; 011.001 em cargo vago; 011.002 em substituição; 011.801 em pró-labore).
- **Sem diferença a pagar:** se padrão do efetivo + décimos ≥ referência da comissão, não há código 011 (“opção de vencimentos”). O servidor fica com o valor maior.
- **Progressão de grau:** aumenta o padrão e reduz, na mesma medida, os décimos e a diferença.
- **GJ:** a do cargo efetivo é permanente (004.800); a parte ligada à comissão é não incorporada (004.900). Como se divide o valor entre os dois códigos: L-08.
- **Reflexos:** ATS, 6P e AQ incidem também sobre a diferença, nos códigos de “não incorporadas” (A: TUT).

**Exemplos oficiais (TUT):** Escrevente em Chefe de Seção nível 1 (2.687,15):

| Situação | Padrão | Décimos (6/10) | Diferença | Total |
| --- | ---: | ---: | ---: | ---: |
| Grau G, sem décimos | 2.184,08 | | 503,07 | 2.687,15 |
| Grau G, com 6/10 | 2.184,08 | 301,84 | 201,23 | 2.687,15 |
| Grau H, com 6/10 | 2.216,84 | 282,19 | 188,12 | 2.687,15 |

Caso sem diferença, pelas escalas: Escrevente grau A (1.968,34) em Assistente Judiciário nível 1 (1.947,37).

### R-17B Décimos incorporados (N, J)

- O art. 133 da CE dava 1/10 por ano da diferença entre a remuneração do cargo e a da função mais alta, até 10/10. Foi revogado pela EC estadual 49/2020.
- Só há incorporação para requisitos cumpridos até a EC federal 103/2019 (LC 1.354, art. 33, que manda pagar como vantagem pessoal nominalmente identificada; J: PUIL 032).
- Os décimos são **dado informado** no recálculo, com cargo de origem e quantidade.

### R-17C Substituição (N, divisor em L-07)

- **Regra:** o substituto recebe o padrão e as vantagens **inerentes ao cargo** do substituído, mais as suas vantagens pessoais. Perde as do próprio cargo, se não optar por elas (EST, art. 24, §§1º a 3º).
- **Cargos que admitem:** Secretário, Diretor, Coordenador, Supervisor, Chefe de Seção Técnica, Chefe de Seção e Assistente Jurídico (LC 1.111, art. 5º).
- **Conta no mês inteiro:** diferença de vencimento de R-17A, mais a diferença entre as GJ dos dois cargos.
- **Substituição de um dia** é admitida (REG, art. 54). O divisor não está escrito: L-07.
- **Dois casos (TUT):** os adicionais incluem os “códigos de diferença de cargo em comissão (iniciados por 011)”, entre eles o 011.002, “DESIGNACAO EM SUBSTITUICAO”. O tutorial avisa para “não confundir com a substituição eventual” e não trata dela. Os reflexos em ATS e 6P valem para a **designação**. Na **eventual** (LC 1.111, art. 5º), nenhuma norma lida responde: falta holerite.
- **Afastamento do substituto:** perde a diferença no que passar de 30 dias, salvo efetivo exercício e licença para tratamento de saúde (REG, art. 50).
- **Férias do substituto:** só recebe a diferença se já a recebia há mais de 1 ano (REG, art. 51).
- **Nível** (1 ou 2) da referência do substituído a usar: L-08.

## 7. Descontos

### R-18 SPPREV, servidor efetivo ativo (N, A)

- **Conta:** progressiva por faixa. Cada alíquota incide só sobre o pedaço da base que cai na faixa.
- **Ato:** LC 1.012, art. 8º e §§7º e 8º (redação da LC 1.354, art. 30). Valores: Portaria SPPREV-PRES 25, de 14/01/2026, Anexo I.
- **Vigência:** efeitos desde 01/01/2026.

| Faixa da base | Alíquota | Contribuição acumulada no fim da faixa |
| --- | ---: | ---: |
| Até 1.621,00 | 11% | 178,31 |
| De 1.621,01 a 4.174,58 | 12% | 484,7396 |
| De 4.174,59 a 8.475,55 | 14% | 1.086,8754 |
| Acima de 8.475,55 | 16% | |

Coerência com o §8º: a segunda faixa é R$ 3.000,00 corrigidos pela UFESP. O plano dá o fator de 108,6563 UFESP; com 38,42, resulta 4.174,575, igual aos 4.174,58 da portaria. O fator não foi conferido em ato.

**Base** (LC 1.012, art. 8º, §1º): vencimento do cargo efetivo e vantagens permanentes, **sem** diárias, auxílio-transporte, salário-família, salário-esposa, auxílio-alimentação, parcelas por local de trabalho, parcela por cargo em comissão ou função de confiança, demais vantagens não incorporáveis por lei e abono de permanência.

**Duas bases possíveis** (LC 1.012, art. 8º, §2º; COM 87):

- **Restrita** (regra desde a folha de setembro/2025 para quem não optou): só parcelas permanentes ou incorporadas.
- **Ampliada** (opção única e irreversível, com efeito na folha do mês seguinte): permanentes e não incorporáveis.

Classificação das parcelas no TUT (A):

| Permanente ou incorporada | Não incorporada |
| --- | --- |
| 001.001 salário base do efetivo | 011.001, 011.002, 011.801 e 011.827 diferença de comissão ou substituição |
| 003.xxx décimos de cargo | |
| 004.800 GJ do cargo efetivo; GJ incorporada | 004.900 GJ não incorporada |
| 004.856 RETEJ | |
| 005.001 e outras representações incorporadas | 005.840 e outras representações não incorporadas |
| 004.924 GDAC incorporada | 004.925 GDAC |
| 004.917 e 004.919 Estenotipista e Pesquisador, décimos | 004.918 e 004.920 Estenotipista e Pesquisador |
| 009.825 AQ sobre permanentes | 009.826 AQ sobre não incorporadas |
| 009.823 ATS e 010.812 6P sobre permanentes | 009.824 ATS e 010.813 6P sobre não incorporadas |
| | 012.081 a 012.083 insalubridade |

- O AQ aparece como permanente no TUT, mas a lei diz que ele não se incorpora: L-03.
- Adicional da tabela (R-05): L-02.
- **Limite do teto do RGPS:** quem ingressou desde **23/06/2014** contribui sobre a base limitada a R$ 8.475,55 (Instrução Conjunta SP-PREVCOM/TJ 01/2017, item 3; COM 87, item 7). A contribuição máxima desse grupo é R$ 1.086,8754.
- **13º:** integra a contribuição (LC 1.012, art. 10), em conta separada da do mês (L-09).
- **Terço de férias:** L-09.

Endereços: [edição do DOE com a portaria](https://do-api-publication-pdf.doe.sp.gov.br/v1/editions/9cfedd78-9fb5-4df4-aad3-7fbc627bc6e2), p. 43; [instrução conjunta](https://prevcom.com.br/Arquivo/tj.pdf/34033).

### R-19 SPPREV, aposentado e pensionista (N)

- 16% sobre o que passar de R$ 8.475,55. Isento até esse valor.
- Ato: LC 1.012, art. 9º (redação da LC 1.354, art. 31); Portaria SPPREV-PRES 25/2026, Anexo II.

### R-20 INSS, só para quem ocupa exclusivamente cargo em comissão (N)

- **Conta:** progressiva por faixa, limitada ao teto.
- **Ato:** Portaria Interministerial MPS/MF 13, de 09/01/2026, pela [tabela oficial do INSS](https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal/tabela-de-contribuicao-mensal).
- **Vigência:** competência janeiro/2026.

| Faixa | Alíquota | Contribuição acumulada |
| --- | ---: | ---: |
| Até 1.621,00 | 7,5% | 121,575 |
| De 1.621,01 a 2.902,84 | 9% | 236,9406 |
| De 2.902,85 a 4.354,27 | 12% | 411,1122 |
| De 4.354,28 a 8.475,55 | 14% | 988,0914 |

- **Base:** total bruto dos vencimentos, até o teto (A: TUT). Fora da base ([Lei 8.212/1991](https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm), art. 28, §9º): férias indenizadas e seu terço, licença-prêmio indenizada, vale-transporte, diárias, assistência médica e reembolso-creche nos limites da lei.
- **13º:** integra (art. 28, §7º) e é calculado em separado do mês, sem somar.
- **Arredondamento:** L-16.

### R-21 SP-PREVCOM (N)

- **Conta:** `percentual do participante × (remuneração − 8.475,55)`, se positiva.
- **Ato:** Lei 14.653/2011, art. 29. O patrocinador iguala a contribuição, até 7,5% dessa parcela (art. 30, redação da Lei 16.391/2017).
- **Quem:** adesão por opção. O percentual do participante é **dado informado**; o mínimo e o máximo estão no regulamento do plano, não lido (L-10).
- **Base:** a parcela da remuneração que passa do limite. Remuneração é o vencimento com as vantagens permanentes, incorporadas ou incorporáveis. As parcelas não incorporáveis só entram “mediante opção expressa do servidor” (art. 29, §2º, item 2), sem contrapartida do patrocinador (§3º). Fora: diárias, auxílio-transporte, salário-família, salário-esposa, auxílio-alimentação e abono de permanência. A lei não cita o 13º (L-10).
- **Desconto:** só a parte do participante sai do líquido.

Lei: <https://www.al.sp.gov.br/repositorio/legislacao/lei/2011/lei-14653-22.12.2011.html>.

### R-22 IAMSPE (N)

- **Ato:** [DL 257/1970](https://www.al.sp.gov.br/repositorio/legislacao/decreto.lei/1970/compilacao-decreto.lei-257-29.05.1970.html), art. 20, na redação da Lei 17.293/2020.

| Pessoa | Menos de 59 anos | 59 anos ou mais |
| --- | ---: | ---: |
| Contribuinte (titular) | 2% | 3% |
| Cada beneficiário | 0,5% | 1% |
| Cada agregado | 2% | 3% |

- A idade é a de **cada pessoa**, não a do titular.
- **Conta:** `base × soma dos percentuais`.
- **Base (§3º):** todas as parcelas a qualquer título, inclusive terço de férias, 13º e bonificações. Só ficam fora: salário-família, salário-esposa, diárias, quilometragem, diária ou ajuda para alimentação, auxílio-transporte, adicional de transporte, ajuda de custo e auxílio-funeral.
- **Consequência do texto:** gabinete, comissão, substituição, insalubridade, representação, AQ e adicional da tabela entram na base. Transporte e alimentação ficam fora também pelo REG, arts. 122 e 127.
- **Dúvida:** auxílio-saúde, auxílio-creche, abono de permanência, licença-prêmio e férias em dinheiro não estão na lista de exclusões: L-11.
- **Beneficiários** (art. 7º): cônjuge ou companheiro; filhos até 21 anos, até 25 se estudantes, ou incapazes. **Agregados:** pai, mãe, padrasto e madrasta (§4º).

### R-23 Imposto de renda do mês (N)

- **Atos:** [Lei 15.191/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15191.htm) (tabela), [Lei 15.270/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm) (redução) e [Lei 9.250/1995](https://www.planalto.gov.br/ccivil_03/leis/l9250.htm), arts. 3º-A e 4º (deduções). Tabela conferida na [página da Receita para 2026](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026).
- **Vigência:** desde janeiro/2026.

| Base de cálculo | Alíquota | Parcela a deduzir |
| --- | ---: | ---: |
| Até 2.428,80 | 0 | 0 |
| De 2.428,81 a 2.826,65 | 7,5% | 182,16 |
| De 2.826,66 a 3.751,05 | 15% | 394,16 |
| De 3.751,06 a 4.664,68 | 22,5% | 675,49 |
| Acima de 4.664,68 | 27,5% | 908,73 |

**Passos:**

1. `T` = rendimentos tributáveis do mês, antes das deduções.
2. Deduções legais (Lei 9.250, art. 4º): contribuição à SPPREV ou ao INSS; 189,59 por dependente; pensão alimentícia por decisão judicial, acordo homologado ou escritura pública; contribuição própria à previdência complementar.
3. **Ou**, no lugar de todas elas, o desconto simplificado de 607,20 (25% de 2.428,80), se for melhor para o contribuinte (art. 4º, §2º).
4. `B = T − maior entre as deduções legais e 607,20`.
5. `imposto pela tabela = B × alíquota − parcela a deduzir`.
6. Redução (art. 3º-A), conforme `T`, e não `B`:
   - `T ≤ 5.000,00`: até 312,89, limitada ao imposto. O imposto fica zero.
   - `5.000,01 ≤ T ≤ 7.350,00`: `978,62 − 0,133145 × T`, limitada ao imposto.
   - `T > 7.350,00`: zero.
7. `IRRF = imposto pela tabela − redução`.

- **Previdência complementar:** o limite de 12% da Lei 9.532/1997, art. 11, é da declaração anual. Não achei limite mensal na lei.
- **O que é tributável:** salários, vencimentos, vantagens, gratificações, férias e licença-prêmio (Decreto 9.580/2018, art. 36, I a IV). Abono de permanência é acréscimo ao vencimento e não consta entre as isenções da Lei 7.713/1988, art. 6º.
- **Isentos por texto:** diárias por serviço eventual fora da sede (Lei 7.713, art. 6º, II); alimentação e transporte fornecidos pelo empregador (inciso I).
- **Dúvidas:** auxílios pagos em dinheiro e indenização de licença-prêmio e férias: L-12.

### R-24 IRRF sobre o 13º (N)

- Na antecipação, **não há** retenção. O imposto incide sobre o valor integral, no mês da quitação.
- É exclusivo na fonte e calculado em separado do salário do mês, com a mesma tabela e deduções próprias do 13º.
- A redução da Lei 15.270 também se aplica (Lei 9.250, art. 3º-A, §3º).
- Atos: Lei 8.134/1990, art. 16; Decreto 9.580/2018, art. 700.

### R-25 IRRF sobre férias (N, aplicação em L-12)

- Para **empregados**, as férias com o terço são tributadas em separado dos demais rendimentos do mês, com as mesmas deduções (Decreto 9.580/2018, art. 682).
- O artigo fala em férias de empregados. Se o TJSP aplica o cálculo separado ao servidor estatutário, ou soma o terço ao mês, a norma lida não diz.

## 8. Eventos

### R-26 Abono de permanência (N)

- **Conta em 2026:** 100% da contribuição previdenciária recolhida no mês.
- **Ato:** LC 1.354, art. 28 (redação da LC 1.361); LC 1.012, art. 11; Portaria TJSP 10.703/2025, art. 1º ([DEJESP 4352](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4352&idVolume=4352&pagina=1), 07/01/2026).
- **Vigência:** exercício de 2026. O percentual e os cargos são fixados a cada ano (art. 28, §§1º e 3º).
- **Vedado** a: Agente de Serviços, Agente Operacional e Agente Administrativo (portaria, art. 2º).
- **Outros cargos em extinção** (R-03): a lei diz que o abono é indevido (art. 28, §6º, item 1), mas a portaria só lista três cargos: L-13.
- **Reflexos:** não entra na base da SPPREV (LC 1.012, art. 8º, §1º, item 9) nem da sexta-parte (J: PUIL 010). Entra na base do 13º, do terço e da licença-prêmio indenizada, segundo o PUIL 033 (J); se a folha administrativa aplica isso, L-09.

### R-27 13º salário (N)

- **Atos:** LC 644/1989 (vale para o TJSP, art. 6º, II); Decreto 70.310/2025, desde 01/01/2026; Portaria TJSP 10.809/2026, arts. 10 e 11 ([DEJESP 4445](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4445&idVolume=4445&pagina=1)), em vigor na publicação.
- **Valor anual:** remuneração integral de dezembro (art. 1º), isto é, as verbas permanentes: vencimento, ATS, sexta-parte, gratificações e vantagens incorporadas (§1º).
- **Verbas variáveis** (§2º): soma-se a média das parcelas recebidas no ano, com os valores de dezembro. São, entre outras: pro labore, representação não incorporada, serviço extraordinário, trabalho noturno, diferença por cargo vago ou substituição, insalubridade.
- **O maior entre os dois** (§3º): para cada verba variável, compara-se a média com o que foi recebido em dezembro.
- **Fora da base** (§4º): indenizações, atrasados de outros anos, terço de férias, diárias, ajuda de custo, auxílio-transporte, salário-família e o que não for remuneração.
- **Avos** (art. 2º): 1/12 por mês; fração de 15 dias ou mais vale um mês. Na exoneração, usa-se o valor do mês do evento. Afastamento sem vencimento não conta (art. 3º).
- **Antecipação:** 50% da remuneração integral do **mês anterior** ao pagamento. É paga no mês do aniversário ou, a pedido, no início das férias (com 30 dias de antecedência, irretratável).
- **Dezembro:** `13º devido − antecipação − descontos legais`. Os descontos incidem sobre o 13º inteiro, só em dezembro.
- **Descontos:** SPPREV ou INSS, IAMSPE e IRRF (R-18, R-20, R-22, R-24).
- **Teto:** separado do salário do mês (R-36).
- **Média, em texto legal:** “1/12 da média quantitativa das parcelas percebidas […] com valores atualizados no mês de dezembro”. Como ler isso: L-14.

### R-28 Férias e terço (N)

- **Direito:** 30 dias por ano (EST, art. 176); 20 dias para quem teve mais de 10 faltas justificadas, injustificadas ou certas licenças no exercício anterior (§3º).
- **Períodos:** até 3, com mínimo de 10 dias cada, salvo saldo (LC 1.437/2025; Portaria 10.809/2026, art. 5º).
- **Terço:** `remuneração ÷ 3`, para 30 dias (CF, art. 7º, XVII). Para 20 dias, corresponde “ao total de dias” do exercício (A: Comunicado SGP 39/2026): `remuneração ÷ 3 × 20/30`. O divisor 30 não está escrito (L-07).
- **Quando paga:** inteiro, no primeiro período (EST, art. 177-A; portaria, art. 9º).
- **Opção:** proporcional aos dias de cada período, por pedido prévio (portaria, art. 9º, §1º). Cada parcela: `remuneração ÷ 3 × dias do período ÷ 30`. A opção abriu no sistema em 01/09/2026 (Comunicado 39/2026).
- **Mudança de remuneração** depois do pagamento: recálculo para mais ou para menos (§3º).
- **Durante as férias,** o servidor recebe todas as vantagens, como se trabalhasse (EST, art. 176, §4º), menos os auxílios por dia trabalhado (R-31 e R-32).
- **Base do terço** (que verbas entram): L-09.

### R-29 Licença-prêmio e férias em dinheiro (N só em parte, L-07 e L-09)

- **Direito:** 90 dias por 5 anos sem penalidade (EST, art. 209), em gozo inteiro ou em parcelas de pelo menos 15 dias (art. 213).
- **Férias em dinheiro:** só as indeferidas por necessidade do serviço, ou na aposentadoria ou morte. Não incluem o terço já pago (Portaria 10.809/2026, art. 8º).
- **Quantidade por mês em 2026** (A: Relatório de Gestão 2026):
  - janeiro a agosto: 5 dias de licença-prêmio, **ou** 4 de férias, **ou** 5 de compensação, nessa ordem;
  - setembro a dezembro: 6 dias de licença-prêmio **ou** 5 de férias, **mais** 8 dias de compensação.
- **Conta:** a norma lida não dá a base nem o divisor. Forma provável: `dias × remuneração ÷ 30`. Ver L-07 e L-09.
- **Teto:** excluídas (Resolução CNJ 14/2006, art. 4º).

### R-30 Pensão alimentícia (N só na parte do imposto)

- O valor, o percentual e a base vêm da **decisão ou acordo**. Não há regra do TJSP. São dados informados: L-15.
- A pensão é dedução do IRRF (Lei 9.250, art. 4º, II).
- Se o percentual for “sobre o líquido”, a pensão depende do IRRF, que depende da pensão. A conta circular deve ser resolvida até fechar no centavo, e o cenário deve dizer que usou essa base.

## 9. Auxílios

Nenhum entra em ATS, sexta-parte, AQ, SPPREV, 13º ou terço.

### R-31 Auxílio-alimentação (N)

- **Conta:** valor diário × dias efetivamente trabalhados. O regulamento não separa dia presencial de remoto.
- **Valor:** R$ 80,00 desde 01/04/2025; **R$ 95,00 desde 01/06/2026** (Portaria 10.841/2026, [DEJESP 4465](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4465&idVolume=4465&pagina=1)).
- **Regras:** REG, arts. 123 a 127. Não se acumula com diária (art. 135).

### R-32 Auxílio-transporte (N)

- **Conta:** valor diário × dias de trabalho **presencial** com registro de ponto.
- **Valor:** R$ 14,00 desde 01/01/2025; **R$ 18,80 desde 01/04/2026** (Portaria 10.823/2026, DEJESP 4424).
- **Regras:** REG, art. 118, redação da Resolução 1.015/2026 ([DEJESP 4427](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4427&idVolume=4427&pagina=1)). Sem participação do servidor.

### R-33 Auxílio-saúde (N)

- **Conta:** valor fixo mensal pela idade no mês de competência. **Desde 01/07/2026** (Portaria 10.855/2026, [DEJESP 4488](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4488&idVolume=4488&pagina=1)):

| Idade | Valor | Idade | Valor |
| --- | ---: | --- | ---: |
| Até 18 | 783,00 | 39 a 43 | 885,00 |
| 19 a 23 | 815,00 | 44 a 48 | 901,00 |
| 24 a 28 | 826,00 | 49 a 53 | 1.338,00 |
| 29 a 33 | 846,00 | 54 a 58 | 1.368,00 |
| 34 a 38 | 854,00 | 59 ou mais | 1.450,00 |

- Vale para ativo, inativo e pensionista de servidor.
- Valor por beneficiário (titular). A portaria não prevê valor por dependente.
- Acréscimo de 50% por doença grave ou deficiência, e valores de antes de 07/2026: L-18.

### R-34 Auxílio-creche e auxílio a filho com deficiência (N)

- **Conta:** valor mensal por filho.
- **Valor:** 805,00 e 1.207,50 desde 01/04/2025; **855,00 e 1.282,50 desde 01/07/2026** (Portaria 10.854/2026, [DEJESP 4487](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4487&idVolume=4487&pagina=1)).
- Idade limite e acumulação das duas para o mesmo filho: L-18.

### R-34A Diárias (N só no critério, L-18)

- Período de 24 horas. Diária inteira por fração acima de 18 horas; um terço entre 6 e 18 horas (REG, art. 129).
- Limite: metade da retribuição mensal (art. 130). Não se acumula com auxílio-alimentação (art. 135).
- Valor vigente: não localizado.

## 10. Diligências do Oficial de Justiça

### R-35 Ressarcimento (N, T)

Ato: Normas de Serviço da Corregedoria, tomo I, arts. 994 a 1.053 (<https://www.tjsp.jus.br/Corregedoria/Comunicados/NSCGJTomoICompilada>). É reembolso de despesa, pago por fora da folha. Não é base de desconto nem de vantagem.

**Mandado pago** (arts. 1.036, 1.037 e 1.040): uma cota por mandado, sem importar o número de idas.

| Tipo | Depósito da parte | Cota do Oficial (95%) |
| --- | ---: | ---: |
| Com deslocamento | 3 UFESP = 115,26 | 109,497 |
| Remoto ou na sede | 1 UFESP = 38,42 | 36,499 |

- UFESP de 2026: R$ 38,42 (Comunicado DICAR 88/2025); de 2027: R$ 40,07 (Comunicado DICAR 89/2026). Os atos estão citados na migration `20261225030000_pm_sp_ufesp_official_acts.sql`; o valor de 2026 confere com a faixa da SPPREV (R-18).
- A UFESP nova não vale para depósito já feito (art. 1.040, §1º).
- Arredondamento da cota de 95%: L-16.

**Mandado gratuito** (arts. 1.037, 1.044 e 1.045):

- Com deslocamento: uma cota por mandado.
- Sem deslocamento: uma cota por **lote de 10** mandados. Fração de lote: L-19.
- 20% da verba do mês é dividida igualmente entre os Oficiais que cumpriram mandado gratuito no mês anterior (**antecipação**).
- 80% da verba é dividida pelo número de cotas do Estado (**valor da cota**), limitado à cota paga com deslocamento.
- Total do Oficial: `antecipação + cotas × valor da cota`.

Mandados cumpridos em **outubro/2026** ([Comunicado CG 960/2026](https://portal.tjsp.jus.br/Corregedoria/Comunicados/Comunicado?codigoComunicado=84100&pagina=3)): cota de **R$ 97,83**; antecipação de **R$ 2.604,81**. Conferência: `43.982.338,11 × 20% ÷ 3.377 = 2.604,817…` e `× 80% ÷ 359.654 = 97,8325…`. A antecipação está truncada.

**Cota adicional** (arts. 1.052 e 1.053), paga pelo valor da cota gratuita:

- Plantão ordinário, especial ou extraordinário, por dia: 1 cota até 5 mandados; 2 cotas de 6 em diante. Não há para plantão de dia útil nem de júri.
- Acumulação em outra comarca: 1 cota para cada 5 mandados no mês, com a fração arredondada para cima.
- Só para mandados com deslocamento.

**Agrupamento** (art. 1.036, §§1º e 5º): mandados para o mesmo endereço ou endereços vizinhos contam como um. Não se agrupa pago com gratuito.

## 11. Teto

### R-36 Limite e verbas (N)

- **Limite:** 90,25% do subsídio de Ministro do STF: `46.366,19 × 0,9025 = 41.845,486475`. Centavo final: L-16.
- **Atos:** CF, art. 37, XI; CE, art. 115, XII; Lei 14.520/2023, art. 1º, III (R$ 46.366,19 desde 01/02/2025).
- **Sujeitas:** vencimentos, GJ, representação, gratificações, adicionais, ATS, 6P, vantagens pessoais (Resolução CNJ 14/2006, art. 2º).
- **Limite próprio, sem somar com o mês** (art. 3º): adiantamento de férias, 13º, terço e serviço extraordinário.
- **Fora do teto** (art. 4º): auxílio-alimentação, transporte e pré-escolar; assistência médico-social; diárias; férias e licença-prêmio em dinheiro; outras indenizações previstas em lei; abono de permanência no valor da contribuição.
- **Lista fechada:** nenhuma verba fora do art. 4º pode ser excluída do teto (art. 4º, §1º).
- **Conta:** `excesso = máximo(0, soma das sujeitas − limite)`.
- **No calculador,** o abate-teto está desligado por decisão do dono do produto. A 11b deve calcular o excesso **como informação**, sem tirar do líquido.
- Se a contribuição e o IRRF são calculados antes ou depois do corte: L-20.

Resolução: <https://atos.cnj.jus.br/atos/detalhar/178>.

## 12. Ordem e arredondamento

1. Padrão, referência da comissão, décimos e diferença (R-01, R-02, R-17A).
2. GJ, adicional da tabela, RETEJ, gratificações e insalubridade.
3. AQ sobre a base escolhida (R-08).
4. ATS (R-09) e depois 6P (R-10), separados em permanentes e não incorporadas.
5. SPPREV ou INSS; abono de permanência; SP-PREVCOM.
6. IAMSPE.
7. Pensão, se houver, e IRRF.
8. Auxílios.
9. `líquido = verbas + abono + auxílios − previdência − SP-PREVCOM − IAMSPE − IRRF − pensão`.

O 13º é uma segunda conta, com base, contribuições e imposto próprios.

**Arredondamento provado por documento oficial:**

| Verba | Regra | Prova |
| --- | --- | --- |
| GJ e adicional da tabela | Trunca | A03a e A03b |
| RETEJ | Arredonda | A03a, 18 graus |
| Décimos de cargo | Arredonda; a diferença é o resto | TUT, grau H (282,186 → 282,19) |
| Antecipação de diligências | Trunca | Comunicado CG 960/2026 |

Para todas as outras: L-16.

## 13. O que a norma não responde

Cada lacuna traz as leituras possíveis. Nenhuma foi escolhida. “Efeito” diz onde a dúvida muda o resultado.

### L-01 Base do AQ

- **Textos em conflito:** LC 1.111, art. 37-B (“vencimentos brutos equivalentes à base de contribuição previdenciária do cargo em que o servidor estiver em exercício”); IRDR 40 (“vencimento (padrão ou salário-base), incluindo-se os décimos constitucionais incorporados, do cargo exercido”); TUT (salário base **e GJ**, permanentes e não incorporadas).
- **(a) Prática da folha (TUT):** padrão + décimos + diferença de comissão + GJ.
- **(b) IRDR 40:** só padrão do cargo exercido + décimos incorporados.
- **(c) Letra da lei:** a base de contribuição da SPPREV, isto é, todas as permanentes, com RETEJ e as demais.
- **Também sem resposta:**
  - se o padrão é o do **grau atual** ou o inicial da carreira. Os exemplos do TUT usam “salário base” sem tratar de grau;
  - se RETEJ, GDAC, Pesquisador, Estenotipista, representação e adicional da tabela entram na leitura (a). O TUT só mostra salário base e GJ;
  - se o IRDR restringe o que a folha paga ou só garante os décimos a quem litigou.
- **Efeito:** AQ, ATS, 6P e todos os descontos. É a lacuna de maior valor.

### L-02 Natureza do adicional da tabela (R-05)

- A norma lida não dá nome, fundamento nem percentual. A RES 1.014 não o menciona.
- Não se sabe se ele entra em AQ, ATS, 6P, 13º e SPPREV, nem se é representação, parcela por local de trabalho ou parcela própria do cargo.
- **(a)** Tratar como permanente, com reflexos. **(b)** Tratar como não incorporada, sem reflexos.
- **Indícios, não prova:** aparece em quase todo cargo de gabinete e de comissão, onde o REG, art. 137, admite representação; mas também em cargos sem lotação de gabinete (Advogado, Contador, Técnicos, Agente de Segurança, Executivo Público, Estatístico).
- **Efeito:** 24 das 39 tabelas de efetivos (com as quatro da saúde) e 22 das 25 classes de comissão.

### L-03 AQ em ATS, sexta-parte e SPPREV

- A lei proíbe incorporação e incidência de vantagem (art. 37-A, §4º). O COM 94 inclui o AQ no ATS e na 6P. O TUT chama de “permanente” o AQ sobre verbas permanentes, e com isso ele entra na SPPREV restrita.
- **(a)** Prática: entra em ATS, 6P e SPPREV. **(b)** Lei literal: não entra em nenhum. A base “equivalente à contribuição” (art. 37-B) não ajuda, porque trata da base do AQ, não do AQ na base.
- Também não está escrito o que recebe quem tem ação com “efeito cascata”.

### L-04 Escolaridade do AQ

- **Oficial de Justiça** que já estava no cargo: a exigência de nível superior não se aplica a ele (LC 1.273, disposição transitória). Se a graduação gera AQ, a norma não diz; o texto do art. 37-A leva a crer que sim, porque seu ingresso exigia nível médio.
- **Sem linha no Anexo VII e sem lei localizada:** Auxiliar de Administração Pública, Auxiliar Judiciário Chefe, Encarregado e Encarregado Técnico. Advogado, Estatístico e Assistente Judiciário saíram desta lacuna: a lei exige curso superior (R-08).
- **Efetivo de nível médio em comissão de nível superior:** o §1º fala em “cargo efetivo ou em comissão”. Pela letra, perde o AQ de graduação enquanto estiver na comissão. O COM 94 e o TUT não tratam do caso.

### L-05 Representação

- Falta ato com a tabela de percentuais por função, a data de cada reajuste e a base. Os valores de R$ 680,65 e de 100% de `P` são os únicos localizados.
- Não se sabe se R$ 680,65 segue em 2026 nem se quem recebe GJ de “gabinete” recebe também essa gratificação.
- Trate como **valor informado**.

### L-06 Valor atual da insalubridade

- O último valor em lei é de 2012. Os reajustes até 2021 saíram em atos que não consegui abrir.
- O grau médio (392,81) tem prova indireta no A03a. Máximo (785,67) e mínimo (196,38) vêm só do plano.

### L-07 Divisores por dia e por hora

- Sem divisor escrito: substituição de menos de um mês, licença-prêmio e férias em dinheiro, terço proporcional, falta e mês incompleto, hora extra.
- **(a)** 30 dias fixos. **(b)** Dias do mês civil. Para hora extra, os divisores 240, 180 e 120 são da LC 506 e só valem, no texto, para o trabalho noturno.
- As férias “de 30 dias” sustentam o divisor 30 no terço, mas isso é inferência.

### L-08 Efetivo em comissão e substituto: GJ, nível e adicional

- **GJ:** a soma deve ser a do cargo em comissão, mas o TUT não mostra se 004.900 é a **diferença** entre as duas GJ ou o valor cheio. **(a)** 004.800 = GJ do efetivo; 004.900 = GJ da comissão − GJ do efetivo. **(b)** Outra divisão. O total bruto não muda em (a); muda a base restrita da SPPREV.
- **GJ de gabinete** do cargo efetivo: se é permanente ou parcela por local de trabalho.
- **Opção pelo vencimento do efetivo:** se quem opta recebe a GJ do efetivo ou a da comissão. A coluna “opção pelo cargo efetivo” do A03b está zerada.
- **GJ incorporada em décimos:** o REG, art. 142, remete à LC 406/1985, não lida.
- **Substituto:** nível da referência (o do substituído ou o que o substituto teria) e se o adicional da tabela é “inerente ao cargo”.
- **RETEJ** do Oficial de Justiça que ocupa comissão: se continua sendo pago.

### L-09 Bases do 13º, do terço e das verbas em dinheiro

- **AQ, RETEJ e GJ no 13º:** a LC 644, §1º, lista “gratificações incorporadas” e “outras vantagens incorporadas”. RETEJ e GJ cabem aí; o AQ, que por lei não se incorpora, é duvidoso.
- **Diferença de comissão no 13º:** o §2º, item 11, trata como variável a diferença por cargo vago ou substituição. Não menciona a nomeação em comissão.
- **Abono de permanência no 13º, no terço e na licença-prêmio:** o PUIL 033 manda incluir. Não achei ato que estenda isso a toda a folha.
- **Terço:** se inclui verbas não incorporadas. O EST, art. 176, §4º, assegura todas as vantagens nas férias, o que aponta para a remuneração inteira.
- **SPPREV sobre o terço:** nenhuma das normas lidas exclui o terço por nome. LC 1.012, art. 8º, §1º, exclui as “demais vantagens não incorporáveis”, onde ele pode caber. **(a)** Não incide. **(b)** Incide.
- **INSS sobre o terço, resolvido:** incide para quem só tem comissão. A [Lei 8.212/1991](https://www2.camara.leg.br/legin/fed/lei/1991/lei-8212-24-julho-1991-363647-normaatualizada-pl.html), art. 28, §9º, “d”, só exclui o terço de férias indenizadas.
- **SPPREV sobre o 13º:** está certo que incide; não está dito se o abono acompanha a contribuição do 13º.

### L-10 SP-PREVCOM

- Percentuais mínimo e máximo do participante e contribuição sobre o 13º: dependem do regulamento do plano, não lido.
- **Base, resolvida:** só vencimento e vantagens permanentes. As não incorporáveis entram por opção expressa (Lei 14.653, art. 29, §2º, item 2; R-21).

### L-11 IAMSPE sobre verbas não listadas

- A lei manda contar “todas as parcelas a qualquer título” e só exclui as da lista. Pela letra, entrariam auxílio-saúde, auxílio-creche, abono de permanência, licença-prêmio e férias em dinheiro.
- **(a)** Letra da lei: incide. **(b)** Não incide sobre verbas indenizatórias.
- Diligências ficam fora da folha.
- Também não achei como se conta a mudança de faixa no mês em que a pessoa faz 59 anos.

### L-12 Imposto de renda sobre verbas específicas

- **Auxílios em dinheiro:** a isenção escrita é para alimentação e transporte “fornecidos gratuitamente”. As regras do Decreto 9.580/2018, art. 35, para auxílio em dinheiro falam em servidor **federal**. Saúde e creche não aparecem.
- **Licença-prêmio e férias em dinheiro:** o art. 36, III, tributa “licença especial ou licença-prêmio”, sem separar a indenizada. Há jurisprudência sobre o tema, não lida nesta subfase.
- **Terço:** se é tributado em separado (R-25) ou somado ao mês.
- **(a)** Isento ou separado. **(b)** Tributado ou somado.

### L-13 Abono de permanência em cargos em extinção

- A LC 1.354, art. 28, §6º, item 1, diz que o abono é indevido em cargo em extinção na vacância. A compilação registra, riscada, uma nota de suspensão desse item por medida cautelar (ADI 2302728-33.2025.8.26.0000). Não verifiquei a situação atual da ação.
- A portaria de 2026 mantém 100% e só veda três cargos. Um deles, Agente Administrativo, não está na lista de extintos que li.
- Dúvida para: Auxiliar de Administração Pública, Executivo Público, Auxiliar de Saúde, Enfermeiro e Médico.
- Se há direito adquirido de quem já recebia o abono antes de outubro/2021.

### L-14 Média das variáveis no 13º

- “1/12 da média quantitativa” é texto obscuro.
- **(a)** Soma das quantidades do ano (meses, dias, horas ou cotas) ÷ 12 × valor unitário de dezembro. **(b)** Média já dividida por 12 e de novo por 12, na letra. A leitura (b) torna quase nula a parcela e esvazia o §3º.
- Na antecipação: se a base do mês anterior inclui as variáveis e se quem entrou no ano recebe 50% proporcional.

### L-15 Pensão

- Base (bruto, líquido, com ou sem 13º, terço e auxílios), piso e teto vêm do título judicial. Nada na norma do TJSP.
- Margem para consignações: o EST, art. 116, remete a regulamento, não lido.

### L-16 Arredondamento

- Sem regra escrita para: AQ, ATS, 6P, SPPREV, INSS, IAMSPE, IRRF, SP-PREVCOM, terço, 13º, GDAC, cota de 95% das diligências e teto.
- Também não está dito se a SPPREV arredonda por faixa ou só no fim.
- **Sugestão para o recálculo:** guardar o valor exato, comparar com tolerância de 1 centavo por rubrica e anotar quando a diferença vier só disso.

### L-17 Mês com duas regras

- Maio de 2026: AQ antigo até dia 5 e novo desde o dia 6. Se o divisor é 31 ou 30 (L-07).
- Vale o mesmo para admissão, progressão de grau e mudança de cargo no meio do mês.

### L-18 Auxílios e diárias

- **Auxílio-saúde:** a Portaria 10.855/2026 revogou o cálculo por percentual e não cita o acréscimo de 50% por doença grave ou deficiência (Portarias 10.258/2023 e 10.430/2024). **(a)** Acréscimo mantido sobre o valor novo. **(b)** Acréscimo extinto.
- **Auxílio-saúde antes de 07/2026:** o COM 94 dá R$ 624,00 de referência em 01/2025; o anexo da SGP dá R$ 718,00 como “valor atual” no fim de 2025, com a mesma portaria. Falta a data da mudança.
- **Creche:** idade limite, comprovação de gasto e acumulação com o auxílio a filho com deficiência.
- **Diárias:** valor vigente e quem pode receber.

### L-19 Diligências

- Cota gratuita remota para menos de 10 mandados ou para a sobra do lote.
- Cotas e antecipações de outros meses: há um comunicado por mês. Só o de outubro/2026 foi lido.
- Data que define a UFESP: depósito (texto) ou cumprimento.

### L-20 Ordem do teto

- Se SPPREV, IAMSPE e IRRF incidem sobre a remuneração antes ou depois do corte.
- Em qual limite entra o abono de permanência acima do valor da contribuição.
- Se as cotas de diligência contam como “indenização de transporte”. A insalubridade não está na lista de exclusões, que é fechada.
- Não calcule líquido com corte.

### L-21 Tabelas de 2027

- UFESP conhecida (R$ 40,07). Faltam SPPREV, INSS, IRRF, GJ e subsídio do STF. Cenários devem ficar em 2026.

## 14. Orientação para a subfase 11b

**Competência sugerida:** julho a dezembro de 2026, quando todas as tabelas acima valem ao mesmo tempo. Para diligências, outubro de 2026.

| Assunto | O que dá para afirmar | O que sai em leituras |
| --- | --- | --- |
| Total da tabela, todos os cargos, graus A, G, M e R | Tudo (R-07) | |
| ATS e 6P sem AQ, em cargo sem adicional da tabela | Tudo, menos o último centavo | |
| ATS e 6P em cargo com adicional da tabela | | L-02 |
| AQ | Percentuais e vedações | L-01, L-03, L-04 |
| Comissão | Vencimento, décimos, diferença e total bruto | Divisão da GJ (L-08) |
| Substituição no mês inteiro | Diferença de vencimento e de GJ | Nível (L-08); dias (L-07) |
| SPPREV, INSS, IAMSPE e IRRF do mês | Conta por faixa, dada a base | Verbas duvidosas (L-02, L-03, L-11, L-12) |
| 13º e terço | Avos, antecipação, imposto do 13º | L-09, L-14, terço no IRRF (L-12) |
| Abono de permanência | 100% da contribuição e três cargos vedados | L-13 |
| Licença-prêmio e férias em dinheiro | Quantidade mensal de dias | L-07, L-09, L-11, L-12 |
| Pensão | Efeito no IRRF, dada a base | L-15 |
| Auxílios | Valores | L-18 |
| Diligências | Cotas pagas e outubro/2026 | L-19 |
| Teto | Limite e excesso do mês, como informação | L-20 |

**Cenário sem nenhuma lacuna de base,** útil para separar erro de conta de dúvida de norma: cargo sem adicional da tabela (Escrevente, Administrador, Oficial de Justiça, Assistente Social), sem AQ, com ATS e 6P, SPPREV na base restrita, IAMSPE e IRRF.
