# Recálculo independente da folha do TJSP

Subfase 11b da revisão independente ([plano](../../PLANO_TJSP_2026-12-26.md), seção 9.12). Data: 27/12/2026.

Entrada: [REGRAS.md](./REGRAS.md) e os totais de [TABELAS_OFICIAIS.json](../TABELAS_OFICIAIS.json). O motor não foi lido, importado nem executado. A comparação é a subfase 11c.

## 1. Como rodar

```bash
python3 src/docs/tjsp/revisao/recalculo.py             # confere e grava resultados.json
python3 src/docs/tjsp/revisao/recalculo.py --conferir  # só os totais e exemplos oficiais
```

Só a biblioteca padrão, com `Decimal`. Se alguma conferência não fechar no centavo, o script para antes de gravar.

| Arquivo | Conteúdo |
| --- | --- |
| `recalculo.py` | Lê as tabelas do próprio `REGRAS.md`. Cada função cita a regra (R-nn) |
| `cenarios.json` | 179 cenários em termos do servidor |
| `resultados.json` | Um cenário por linha: rubricas, descontos, bases, totais, teto e outras leituras |

## 2. Como ler os resultados

- `combinacao_de_partida` (no topo): a leitura usada em cada lacuna. **Ela serve só de referência. Não é a resposta certa.**
- `partida`: o cálculo nessa combinação. Cada rubrica traz `regra`, `codigo` (do tutorial da SGP, quando há), `natureza`, `leituras` e, quando difere do valor, `sem_arredondar`.
- `outras_leituras`: uma entrada por leitura que muda o cenário, variando **uma lacuna por vez**. `muda` traz só o que difere da partida; `0.00` significa que a rubrica some. As combinações de leituras não foram calculadas.
- `lacunas_que_afetam` e `sem_lacuna_de_base`: 52 cenários só variam, no máximo, por arredondamento (L-16). Neles, uma diferença na 11c é erro de conta ou de premissa, não dúvida da norma.
- `teto`: informação. Não sai do líquido. Há excesso no mês em B24, T09, E01, E02 e E05, e também no 13º em T09.

Para a 11c: comparar rubrica a rubrica com tolerância de 1 centavo (L-16). Se o motor não bater com a partida, procurar o valor em `outras_leituras` antes de chamar de erro. Se uma diferença depender de duas leituras ao mesmo tempo, será preciso rodar o script com as duas (`PARTIDA` em `recalculo.py`).

A antecipação do 13º já paga (`antecipacao_paga`) é **dado do cenário**: metade das parcelas permanentes na partida, vezes os avos. Ela não muda com as leituras.

## 3. Conferências feitas

No script, a cada execução:

| Conferência | Itens |
| --- | ---: |
| Escalas transcritas em `REGRAS.md` iguais às do JSON | 198 |
| Totais oficiais dos efetivos recompostos (39 tabelas × 18 graus) | 702 |
| Totais oficiais dos cargos em comissão (25 classes × 2 níveis) | 50 |
| RETEJ dos graus A e R | 2 |
| Contagem de tabelas com adicional (24 e 22) | 2 |
| Tutorial da SGP: AQ de 300,00 e 75,00 | 2 |
| Tutorial da SGP: exemplo completo, 8.820,00 + 2.205,00 = 11.025,00 | 9 |
| Tutorial da SGP: comissão com e sem décimos, e sem diferença | 10 |
| Contribuições acumuladas por faixa (SPPREV e INSS) e fator em UFESP | 8 |
| Redução do IRRF nas bordas | 2 |
| Diligências de outubro, teto, GDAC e gratificações | 7 |
| Parcelas de tabela de cada cenário somam o total oficial (mês inteiro) | 170 |
| Líquido de cada cenário fecha com créditos e descontos | 177 |

Todas fecharam no centavo.

Conferidos também à mão, fora do script: S01 (SPPREV, IAMSPE e IRRF), C02 (comissão com décimos e reflexos), D02 (substituição e L-07), T04 (13º com média de substituição e L-14), T07 (13º com comissão, AQ e abono), F07 (terço com abono), N02 (pensão sobre o líquido), X02 (auxílio-saúde), M02 (diligências) e P07 (aposentado).

## 4. Dúvidas novas

Pontos que mudam o resultado e não estão como lacuna em `REGRAS.md`. Os com código `D-nn` foram calculados nas duas leituras.

| Código | Dúvida | Leitura da partida (a) | Outra (b) |
| --- | --- | --- | --- |
| D-01 | O desconto simplificado vale no IRRF separado do 13º e do terço? R-24 e R-25 não dizem | Vale | Só deduções legais |
| D-04 | Efetivo nomeado em comissão recebe o adicional da tabela da comissão? R-17A não fala; L-08 trata só do substituto | Recebe a diferença entre os dois, não incorporada, como na GJ | Fica só com o do efetivo |
| D-05 | Representação não incorporada em ATS e sexta-parte: R-10 diz só que não está na lista do tutorial | Fora | Dentro |
| D-07 | GDAC, Pesquisador e Estenotipista no 13º: a LC 644 não os cita entre as permanentes nem entre as variáveis | Entram | Não entram |
| D-09 | GJ da comissão **menor** que a do efetivo (D04 e E03: Advogado em Diretor de gabinete) | Fica a do efetivo; a diferença é zero | Passa a receber a da comissão |

Também ficaram abertas, dentro de L-01: se o “cargo exercido” do IRDR 40 é o da comissão (leitura `b`) ou o efetivo (`b2`), e se a “base de contribuição” do art. 37-B inclui o ATS e a sexta-parte, o que tornaria a conta circular (`c` sem eles; `c2` com eles calculados sem o AQ).

## 5. Premissas do recálculo

O script precisou decidir o que segue, e `REGRAS.md` não diz. **Não foram variadas.** A 11c deve tratá-las como premissas do script, não como norma.

1. Cada rubrica é arredondada para o centavo (meio para cima), salvo onde há prova de truncamento; as seguintes usam o valor já arredondado.
2. Na antecipação do 13º, o mês anterior tem a mesma composição do mês do pagamento.
3. SPPREV não incide sobre licença-prêmio nem férias em dinheiro (LC 1.012, art. 8º, §1º, item 8, por analogia).
4. A base da SP-PREVCOM não inclui terço nem verbas em dinheiro.
5. Auxílios e verbas em dinheiro ficam fora da base do INSS.
6. Pensão “sobre o bruto” é sobre as verbas, sem abono e auxílios. “Sobre o líquido” é verbas + abono − previdência − SP-PREVCOM − IAMSPE − IRRF. Sobre o terço e o 13º, calcula-se em cada parcela. Valor fixo sai só do mês. Não há pensão sobre licença-prêmio e férias em dinheiro.
7. No 13º, a variável recebida em dezembro entra pelo valor de dezembro, e os avos valem para todas as parcelas (LC 644, art. 2º). A média de substituição é sobre o pacote inteiro (diferença, GJ, adicional e reflexos).
8. Em substituição parcial, a proporção vale para a diferença, a GJ e o adicional da comissão; ATS e sexta-parte saem dos valores proporcionais.
9. Quando a SPPREV incide sobre o terço, ele é somado à base do mês antes das faixas.
10. O abono é a contribuição sobre a base do mês, sem o terço.

## 6. Erros e omissões em `REGRAS.md`

Na 11b, nenhum erro que mude um valor foi achado. A 11c achou três: a base da SP-PREVCOM (R-21 e L-10), o INSS sobre o terço (R-20 e L-09) e a escolaridade de três cargos fora do Anexo VII (R-08 e L-04). `REGRAS.md` não foi alterado.

| Regra | Observação | Conferência na norma |
| --- | --- | --- |
| R-03 | A lista de extintos omite **Técnico em Eletrônica Judiciário**, que está no art. 38 da LC 1.111. Sem efeito: o cargo não está no A03a | [LC 1.111 compilada](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2010/compilacao-lei.complementar-1111-25.05.2010.html), art. 38 |
| R-21, L-10 | Dizem que a lei não define se a base inclui verbas não incorporadas. **Ela define:** vencimento e vantagens permanentes, incorporadas ou incorporáveis; as não incorporáveis entram só “mediante opção expressa do servidor”. Sobre o 13º a lei segue calada | [Lei 14.653/2011](https://www.al.sp.gov.br/repositorio/legislacao/lei/2011/lei-14653-22.12.2011.html), art. 29, §2º, item 2, e §3º |
| R-20, L-09 | A L-09 trata SPPREV e INSS sobre o terço como a mesma dúvida. **No INSS não há dúvida:** a lista de exclusões vale “exclusivamente” e só traz o terço de férias indenizadas. O das férias gozadas entra | [Lei 8.212/1991](https://www2.camara.leg.br/legin/fed/lei/1991/lei-8212-24-julho-1991-363647-normaatualizada-pl.html), art. 28, I e §9º, “d” |
| R-08, L-04 | A L-04 diz que falta a escolaridade de Advogado, Estatístico e Assistente Judiciário, porque não estão no Anexo VII. **As leis que criaram os cargos respondem:** todas exigem curso superior. Seguem sem resposta o Auxiliar de Administração Pública e os três Auxiliares Judiciários (Chefe, Encarregado e Encarregado Técnico) | [Lei 14.783/2012](https://www.al.sp.gov.br/repositorio/legislacao/lei/2012/lei-14783-21.05.2012.html), art. 1º, parágrafo único; [LC 1.235/2014](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2014/lei.complementar-1235-20.03.2014.html), art. 1º, parágrafo único; [LC 1.172/2012](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2012/lei.complementar-1172-10.04.2012.html), art. 3º, §1º, item 1 |
| R-17A, L-08 | Não tratam do adicional da tabela do nomeado nem da GJ menor na comissão | Ver D-04 e D-09 |
| R-24, R-25 | Não dizem se o desconto simplificado vale no cálculo separado | Ver D-01. A Lei 9.250 não foi relida: o Planalto não respondeu |

Relidos sem divergência: LC 1.012, arts. 8º a 11; LC 644, arts. 1º a 4º; DL 257, art. 20; LC 1.111, arts. 5º a 7º e 37 a 38.

### Correções feitas na 11c

**SP-PREVCOM.** A partida de `L-10.base` era a leitura (a), sobre toda a remuneração do mês. Passou a ser a (b), só parcelas permanentes, pela Lei 14.653, art. 29, §2º. A leitura (a) fica como opção expressa do servidor. Só o P03 muda na partida:

| P03 | Antes | Depois |
| --- | ---: | ---: |
| Base da SP-PREVCOM | 21.748,86 | 9.629,81 |
| SP-PREVCOM | 995,50 | 86,57 |
| IRRF | 4.499,55 | 4.749,51 |
| Líquido | 14.731,95 | 15.390,92 |

Em P02 e T12 a partida é igual. Muda só a leitura L-02 (b), em que o adicional da tabela sai da base: a SP-PREVCOM vai de 1.332,40 para 1.235,77.

**INSS sobre o terço.** Para quem só tem comissão, o terço agora soma à base do mês, até o teto do INSS. Nenhum dos 179 cenários muda: o único com terço e INSS, o F06, já está no teto só com o mês. O efeito aparece no caso avulso Z01, de `comparar.mjs` (Auxiliar Judiciário Encarregado, nível 1):

| Z01 | Antes | Depois |
| --- | ---: | ---: |
| INSS sobre o terço | 0,00 | 224,54 |
| Líquido com o terço | 5.812,02 | 5.587,48 |

**Escolaridade.** Advogado, Estatístico e Assistente Judiciário passaram à lista de cargos que exigem curso superior. A graduação deixa de gerar AQ. Só Q07 e Q10 mudam:

| Cenário | AQ antes | AQ depois | Líquido antes | Líquido depois |
| --- | ---: | ---: | ---: | ---: |
| Q07, Estatístico | 837,86 | 0,00 | 9.184,64 | 8.641,78 |
| Q10, Assistente Judiciário | 774,54 | 0,00 | 9.716,89 | 9.143,55 |

A LC 1.172, art. 3º, §1º, item 4, também exige que o Assistente Judiciário já seja do quadro permanente. O Q10, só em comissão, não ocorre na prática e serve apenas de teste.

## 7. O que ficou fora

- **Sem cenário:** trabalho noturno (R-15), serviço extraordinário (R-16), diárias (R-34A, sem valor vigente) e compensação em dinheiro (R-29).
- **L-05 e L-15:** representação e pensão entram como dado do cenário.
- **L-17 e L-21:** todas as competências são de julho a dezembro de 2026 (diligências, outubro).
- **L-18:** idade limite da creche, auxílio-saúde antes de julho e diárias.
- **L-20:** não há corte; só a informação do excesso.

## 8. Independência

Não foram abertos: o código do motor, os testes, as migrations e os seeds do TJSP, `CENARIOS_REFERENCIA.json`, `MATRIZ_INCIDENCIAS.md`, `DICIONARIO_RUBRICAS.json`, `PENDENCIAS_HOMOLOGACAO.md`, `FONTES_NORMATIVAS.md`, o estudo, as seções 5, 6, 10 e 12 do plano e as observações do quadro 9.14.

`PROJECT_RULES.md`, seção 4, manda ler a página do módulo afetado. `regras/REMUNERACAO_CIVIL_ESTADUAL.md` **não** foi lida, porque descreve o motor.

O que apareceu de passagem, sem valores esperados nem decisões do motor:

- uma linha da seção 2.1 do plano (o link da LC 644), numa busca pelos títulos;
- de `TABELAS_OFICIAIS.json`, os nomes das chaves e os identificadores dos cargos; das notas do autor, só o tamanho;
- em `package.json`, os nomes dos arquivos de teste.

## 9. Cenários

Prefixos: S sem lacuna de base; A cargos efetivos; B cargos em comissão; C comissão; D substituição; Q AQ; G gratificações; P previdência, IAMSPE e inativos; V abono; N pensão; X auxílios; F terço; L licença-prêmio e férias em dinheiro; T 13º; E teto; M diligências.

A coluna “Lacunas” traz as que mudam o resultado.

| Id | Cenário | Mês | Lacunas |
| --- | --- | --- | --- |
| S01 | Folha simples: Escrevente Técnico Judiciário, grau A, 0 quinquênios | 07/26 | — |
| S02 | Folha simples: Escrevente Técnico Judiciário, grau G, 2 quinquênios | 08/26 | — |
| S03 | Folha simples: Escrevente Técnico Judiciário, grau M, 4 quinquênios | 09/26 | L-16.faixa |
| S04 | Folha simples: Escrevente Técnico Judiciário, grau R, 7 quinquênios | 10/26 | L-16.faixa |
| S05 | Folha simples: Oficial de Justiça, grau A, 1 quinquênios | 11/26 | — |
| S06 | Folha simples: Oficial de Justiça, grau M, 5 quinquênios | 07/26 | L-16.faixa |
| S07 | Folha simples: Administrador Judiciário, grau G, 3 quinquênios | 08/26 | — |
| S08 | Folha simples: Administrador Judiciário, grau R, 6 quinquênios | 09/26 | — |
| S09 | Folha simples: Assistente Social Judiciário, grau M, 4 quinquênios | 10/26 | — |
| A01 | Cargo efetivo: Administrador Judiciário (geral), grau G | 08/26 | — |
| A02 | Cargo efetivo: Administrador Judiciário (gabinete), grau M | 09/26 | L-02, L-08.gabinete, L-16.faixa |
| A03 | Cargo efetivo: Advogado Judiciário (geral), grau R | 10/26 | L-02 |
| A04 | Cargo efetivo: Analista de Sistemas Judiciário (geral), grau A | 11/26 | — |
| A05 | Cargo efetivo: Analista de Sistemas Judiciário (gabinete), grau G | 07/26 | L-02, L-08.gabinete, L-16.faixa |
| A06 | Cargo efetivo: Analista em Comunicação e Processamento de Dados Judiciário (geral), grau M | 08/26 | L-16.faixa |
| A07 | Cargo efetivo: Analista em Comunicação e Processamento de Dados Judiciário (gabinete), grau R | 09/26 | L-02, L-08.gabinete |
| A08 | Cargo efetivo: Arquiteto Judiciário (geral), grau A | 10/26 | — |
| A09 | Cargo efetivo: Assistente Social Judiciário (geral), grau G | 11/26 | — |
| A10 | Cargo efetivo: Assistente Social Judiciário (gabinete), grau M | 07/26 | L-02, L-08.gabinete, L-16.faixa |
| A11 | Cargo efetivo: Auxiliar de Administração Pública Judiciário (geral), grau R | 08/26 | — |
| A12 | Cargo efetivo: Bibliotecário Judiciário (geral), grau A | 09/26 | — |
| A13 | Cargo efetivo: Cirurgião Dentista Judiciário (geral), grau G | 10/26 | L-02 |
| A14 | Cargo efetivo: Contador Judiciário (geral), grau M | 11/26 | L-02 |
| A15 | Cargo efetivo: Contador Judiciário (gabinete), grau R | 07/26 | L-02, L-08.gabinete |
| A16 | Cargo efetivo: Enfermeiro Judiciário (geral), grau A | 08/26 | — |
| A17 | Cargo efetivo: Engenheiro Judiciário (geral), grau G | 09/26 | — |
| A18 | Cargo efetivo: Estatístico Judiciário (geral), grau M | 10/26 | L-02, L-16.faixa |
| A19 | Cargo efetivo: Executivo Público Judiciário (geral), grau R | 11/26 | L-02 |
| A20 | Cargo efetivo: Médico Judiciário (geral), grau A | 07/26 | L-02 |
| A21 | Cargo efetivo: Oficial de Justiça (geral), grau G | 08/26 | — |
| A22 | Cargo efetivo: Psicólogo Judiciário (geral), grau M | 09/26 | L-16.faixa |
| A23 | Cargo efetivo: Psicólogo Judiciário (gabinete), grau R | 10/26 | L-02, L-08.gabinete |
| A24 | Cargo efetivo: Agente de Fiscalização Judiciário (geral), grau A | 11/26 | — |
| A25 | Cargo efetivo: Agente de Fiscalização Judiciário (gabinete), grau G | 07/26 | L-02, L-08.gabinete |
| A26 | Cargo efetivo: Auxiliar de Saúde Judiciário (geral), grau M | 08/26 | L-02 |
| A27 | Cargo efetivo: Escrevente Técnico Judiciário (geral), grau R | 09/26 | — |
| A28 | Cargo efetivo: Escrevente Técnico Judiciário (gabinete), grau A | 10/26 | L-02, L-08.gabinete, L-16.faixa |
| A29 | Cargo efetivo: Técnico em Comunicação e Processamento de Dados Judiciário (geral), grau G | 11/26 | L-02, L-16.faixa |
| A30 | Cargo efetivo: Técnico em Comunicação e Processamento de Dados Judiciário (gabinete), grau M | 07/26 | L-02, L-08.gabinete |
| A31 | Cargo efetivo: Técnico em Informática Judiciário (geral), grau R | 08/26 | L-02 |
| A32 | Cargo efetivo: Técnico em Informática Judiciário (gabinete), grau A | 09/26 | L-08.gabinete |
| A33 | Cargo efetivo: Agente Administrativo Judiciário (geral), grau G | 10/26 | — |
| A34 | Cargo efetivo: Agente Administrativo Judiciário (gabinete), grau M | 11/26 | L-02, L-08.gabinete |
| A35 | Cargo efetivo: Agente de Segurança Judiciário (geral), grau R | 07/26 | L-02 |
| A36 | Cargo efetivo: Agente de Serviços Judiciário (geral), grau A | 08/26 | — |
| A37 | Cargo efetivo: Agente de Serviços Judiciário (gabinete), grau G | 09/26 | L-02, L-08.gabinete |
| A38 | Cargo efetivo: Agente Operacional Judiciário (geral), grau M | 10/26 | — |
| A39 | Cargo efetivo: Agente Operacional Judiciário (gabinete), grau R | 11/26 | L-02, L-08.gabinete |
| B01 | Só comissão: Auxiliar Judiciário Encarregado (geral), nível 1 | 08/26 | L-16.faixa |
| B02 | Agente Administrativo Judiciário nomeado Auxiliar Judiciário Chefe (geral), nível 1 | 09/26 | L-08.gj |
| B03 | Só comissão: Auxiliar Judiciário Chefe (gabinete), nível 2 | 10/26 | L-02, L-16.faixa |
| B04 | Agente Administrativo Judiciário nomeado Auxiliar Judiciário Encarregado Técnico (geral), nível 1 | 11/26 | L-08.gj |
| B05 | Só comissão: Assistente Judiciário (geral), nível 1 | 07/26 | L-02, L-16.faixa |
| B06 | Escrevente Técnico Judiciário nomeado Auxiliar de Gabinete Judiciário (geral), nível 2 | 08/26 | D-04, L-02, L-08.gj |
| B07 | Só comissão: Oficial de Gabinete Judiciário (geral), nível 1 | 09/26 | L-16.faixa |
| B08 | Escrevente Técnico Judiciário nomeado Analista Técnico Judiciário (geral), nível 1 | 10/26 | D-04, L-02, L-08.gj |
| B09 | Só comissão: Analista Técnico Judiciário (gabinete), nível 2 | 11/26 | L-02, L-16.faixa |
| B10 | Escrevente Técnico Judiciário nomeado Chefe de Seção Judiciário (geral), nível 1 | 07/26 | D-04, L-02, L-08.gj |
| B11 | Só comissão: Chefe de Seção Judiciário (gabinete), nível 1 | 08/26 | L-02, L-16.faixa |
| B12 | Escrevente Técnico Judiciário nomeado Chefe de Seção Técnica Judiciário (geral), nível 2 | 09/26 | D-04, L-02, L-08.gj |
| B13 | Só comissão: Chefe de Seção Técnica Judiciário (gabinete), nível 1 | 10/26 | L-02, L-16.faixa |
| B14 | Escrevente Técnico Judiciário nomeado Supervisor de Serviço (geral), nível 1 | 11/26 | D-04, L-08.gj |
| B15 | Só comissão: Supervisor de Serviço (gabinete), nível 2 | 07/26 | L-02, L-16.faixa |
| B16 | Escrevente Técnico Judiciário nomeado Assistente Técnico de Gabinete Judiciário (geral), nível 1 | 08/26 | D-04, L-02, L-08.gj |
| B17 | Só comissão: Assistente Jurídico (geral), nível 1 | 09/26 | L-02, L-16.faixa |
| B18 | Escrevente Técnico Judiciário nomeado Coordenador (geral), nível 2 | 10/26 | D-04, L-02, L-08.gj |
| B19 | Só comissão: Coordenador (gabinete), nível 1 | 11/26 | L-02, L-16.faixa |
| B20 | Escrevente Técnico Judiciário nomeado Assistente Técnico Judiciário (geral), nível 1 | 07/26 | D-04, L-02, L-08.gj, L-16.faixa |
| B21 | Só comissão: Diretor (geral), nível 2 | 08/26 | L-16.faixa |
| B22 | Escrevente Técnico Judiciário nomeado Diretor (gabinete), nível 1 | 09/26 | D-04, L-02, L-08.gj |
| B23 | Só comissão: Assessor Técnico de Gabinete Judiciário (geral), nível 1 | 10/26 | L-02, L-16.faixa |
| B24 | Escrevente Técnico Judiciário nomeado Secretário (geral), nível 2 | 11/26 | D-04, L-02, L-08.gj, L-16.faixa, L-16.teto |
| B25 | Só comissão: Chefe de Gabinete Judiciário (geral), nível 1 | 07/26 | L-02, L-16.faixa |
| C01 | Exemplo do TUT: Escrevente G em Chefe de Seção N1 | 07/26 | D-04, L-02, L-08.gj, L-16.faixa |
| C02 | Exemplo do TUT: Escrevente G, 6/10 de Chefe de Seção, em Chefe de Seção N1 | 07/26 | D-04, L-02, L-08.gj, L-16.faixa |
| C03 | Exemplo do TUT: Escrevente H, 6/10 de Chefe de Seção, em Chefe de Seção N1 | 08/26 | D-04, L-02, L-08.gj, L-16.faixa |
| C04 | Sem diferença a pagar: Escrevente A em Assistente Judiciário N1 | 08/26 | D-04, L-02, L-08.gj |
| C05 | Oficial de Justiça nomeado Chefe de Seção Técnica N1 (RETEJ) | 09/26 | D-04, L-02, L-08.gj, L-08.retej |
| C06 | Administrador (gabinete) nomeado Supervisor de Serviço (gabinete) N2 | 10/26 | D-04, L-02, L-08.gabinete, L-08.gj, L-16.faixa |
| C07 | Escrevente com 4/10 de Diretor, sem função atual | 11/26 | L-16.faixa |
| D01 | Escrevente substitui Chefe de Seção, mês inteiro | 08/26 | D-04, L-02, L-08.gj, L-16.faixa |
| D02 | Escrevente substitui Chefe de Seção por 15 dias (agosto, 31 dias) | 08/26 | D-04, L-02, L-07, L-08.gj, L-16.faixa |
| D03 | Escrevente substitui Supervisor N2 por 1 dia (outubro) | 10/26 | D-04, L-02, L-07, L-08.gj, L-08.nivel |
| D04 | Advogado substitui Diretor por 10 dias (outubro) | 10/26 | D-04, D-09, L-02, L-07 |
| D05 | Analista de Sistemas substitui Coordenador N2, mês inteiro | 09/26 | D-04, L-02, L-08.gj, L-08.nivel |
| D06 | Escrevente de gabinete substitui Assistente Jurídico por 20 dias (julho) | 07/26 | D-04, L-02, L-07, L-08.gabinete, L-08.gj |
| D07 | Agente Operacional substitui Chefe de Seção por 30 dias em setembro | 09/26 | D-04, L-02, L-08.gj |
| Q01 | AQ graduação: Escrevente G | 09/26 | L-01, L-01.grau, L-03 |
| Q02 | AQ especialização: Escrevente de gabinete | 09/26 | L-01, L-01.grau, L-02, L-03, L-08.gabinete |
| Q03 | AQ mestrado: Oficial de Justiça | 09/26 | L-01, L-01.grau, L-03 |
| Q04 | AQ doutorado: Advogado R | 09/26 | L-01, L-01.grau, L-02, L-03 |
| Q05 | AQ graduação vedado: cargo de nível superior | 09/26 | L-16.faixa |
| Q06 | AQ graduação: Oficial de Justiça anterior à exigência de nível superior | 09/26 | L-01, L-01.grau, L-03, L-04.oj |
| Q07 | AQ graduação: cargo sem linha no Anexo VII (Estatístico) | 09/26 | L-02 |
| Q08 | AQ graduação: Escrevente em comissão de nível superior | 09/26 | D-04, L-02, L-04.comissao, L-08.gj, L-16.faixa |
| Q09 | AQ graduação: só comissão de nível médio | 09/26 | L-01, L-02, L-03, L-16.faixa |
| Q10 | AQ graduação: só comissão sem linha no Anexo VII | 09/26 | L-02, L-16.faixa |
| Q11 | AQ graduação: Agente de Segurança | 09/26 | L-01, L-02, L-03 |
| Q12 | AQ especialização: Escrevente geral, caso simples | 09/26 | L-01, L-03 |
| Q13 | AQ especialização sobre diferença de comissão | 09/26 | D-04, L-01, L-01.grau, L-02, L-03, L-08.gj, L-16.faixa |
| Q14 | AQ especialização em substituição parcial | 10/26 | D-04, L-01, L-01.grau, L-02, L-03, L-07, L-08.gj |
| G01 | GDAC: Agente Administrativo | 07/26 | L-16.gdac |
| G02 | GDAC e insalubridade média: Agente de Serviços | 08/26 | L-06, L-16.gdac |
| G03 | Pesquisador: Escrevente | 09/26 | — |
| G04 | Estenotipista: Escrevente | 10/26 | L-16.faixa |
| G05 | Representação de gabinete de 680,65: Escrevente | 11/26 | D-05, L-02, L-08.gabinete |
| G06 | Representação incorporada: Escrevente | 07/26 | — |
| G07 | Insalubridade máxima: Escrevente | 08/26 | L-06 |
| G08 | Insalubridade mínima: Agente Operacional com base ampliada | 09/26 | L-06, L-16.faixa |
| P01 | Ingresso após 23/06/2014, limitado ao teto do RGPS: Advogado | 07/26 | L-02 |
| P02 | SP-PREVCOM 7,5%: Advogado | 07/26 | L-02 |
| P03 | SP-PREVCOM com comissão: Escrevente de gabinete em Diretor | 08/26 | D-04, L-02, L-08.gabinete, L-08.gj, L-10.base |
| P04 | Opção pela base ampliada: Escrevente em Chefe de Seção | 09/26 | D-04, L-02, L-08.gj, L-16.faixa |
| P05 | Base ampliada: Escrevente de gabinete | 10/26 | L-02, L-08.gabinete |
| P06 | IAMSPE com beneficiários e agregados, titular com 59 anos | 11/26 | L-16.faixa |
| P07 | Aposentado acima do teto do RGPS | 08/26 | — |
| P08 | Aposentado abaixo do teto do RGPS | 08/26 | — |
| P09 | Sem IAMSPE: Escrevente | 07/26 | — |
| V01 | Abono: Escrevente | 07/26 | L-11, L-16.faixa |
| V02 | Abono: Advogado | 08/26 | L-02, L-11, L-16.faixa |
| V03 | Abono vedado: Agente Administrativo | 09/26 | — |
| V04 | Abono em cargo em extinção: Enfermeiro | 10/26 | L-02, L-11, L-13, L-16.faixa |
| V05 | Abono: Escrevente em Chefe de Seção | 11/26 | D-04, L-02, L-08.gj, L-11 |
| V06 | Abono em cargo em extinção: Executivo Público | 07/26 | L-02, L-11, L-13 |
| N01 | Pensão de 20% do bruto com decisão judicial | 07/26 | — |
| N02 | Pensão de 30% do líquido com decisão judicial | 08/26 | — |
| N03 | Pensão em valor fixo | 09/26 | — |
| N04 | Pensão sem decisão judicial (não deduz no IRRF) | 10/26 | — |
| N05 | Pensão de 30% do líquido, salário alto | 11/26 | L-02, L-16.faixa |
| N06 | Pensão de 25% do bruto também sobre o terço | 10/26 | L-09.terco_prev, L-12.terco |
| X01 | Auxílios: Escrevente, 40 anos | 07/26 | L-11, L-12.auxilios |
| X02 | Auxílio-saúde com doença grave, 59 anos | 08/26 | L-11, L-12.auxilios, L-16.faixa, L-18.saude |
| X03 | Creche para dois filhos | 09/26 | L-11, L-12.auxilios |
| X04 | Creche e filho com deficiência (o mesmo filho) | 10/26 | L-11, L-12.auxilios, L-18.creche |
| X05 | Auxílios com salário na faixa de redução do IRRF | 11/26 | L-11, L-12.auxilios |
| X06 | Auxílios: Oficial de Justiça, sem dia presencial | 07/26 | L-11, L-12.auxilios |
| X07 | Auxílios: só comissão | 08/26 | L-02, L-11, L-12.auxilios, L-16.faixa |
| F01 | Terço de 30 dias: Escrevente | 07/26 | L-09.terco_prev, L-12.terco, L-16.faixa |
| F02 | Terço com direito a 20 dias | 08/26 | L-09.terco_prev, L-12.terco, L-16.faixa |
| F03 | Terço proporcional a período de 15 dias (outubro) | 10/26 | L-07, L-09.terco_prev, L-12.terco, L-16.faixa |
| F04 | Terço de efetivo em comissão | 09/26 | D-01, D-04, L-02, L-08.gj, L-09.terco, L-09.terco_prev, L-12.terco, L-16.faixa |
| F05 | Terço de Advogado com salário alto | 11/26 | D-01, L-02, L-09.terco_prev, L-12.terco, L-16.faixa |
| F06 | Terço de quem só tem comissão (INSS) | 07/26 | L-12.terco, L-16.faixa |
| F07 | Terço com abono e dependentes | 08/26 | L-09.abono_bases, L-09.terco_prev, L-11, L-12.terco, L-16.faixa |
| F08 | Terço de salário baixo: Agente de Serviços | 09/26 | L-09.terco_prev |
| L01 | Licença-prêmio de 5 dias em julho | 07/26 | L-07, L-11, L-12.dinheiro, L-16.faixa |
| L02 | Licença-prêmio de 6 dias em setembro | 09/26 | L-11, L-12.dinheiro, L-16.faixa |
| L03 | Férias em dinheiro, 5 dias em outubro | 10/26 | L-02, L-07, L-11, L-12.dinheiro, L-16.faixa |
| L04 | Férias em dinheiro, 4 dias em agosto, com abono | 08/26 | L-07, L-09.abono_bases, L-11, L-12.dinheiro, L-16.faixa |
| L05 | Licença-prêmio de 6 dias, efetivo em comissão | 10/26 | D-04, L-02, L-07, L-08.gj, L-09.dinheiro, L-11, L-12.dinheiro, L-16.faixa |
| T01 | 13º: quitação simples, Escrevente | 12/26 | L-16.faixa |
| T02 | 13º: antecipação no mês do aniversário | 09/26 | L-16.faixa |
| T03 | 13º: admitido em 10/03/2026 (10 avos) | 12/26 | — |
| T04 | 13º com 45 dias de substituição no ano | 12/26 | D-04, L-02, L-07, L-08.gj, L-14, L-16.faixa |
| T05 | 13º com insalubridade média por 5 meses | 12/26 | L-06, L-14 |
| T06 | 13º de quem só tem comissão (INSS), com dependentes | 12/26 | L-02, L-16.faixa |
| T07 | 13º com comissão, AQ e abono | 12/26 | D-04, L-01, L-01.grau, L-02, L-03, L-08.gj, L-09.abono13, L-09.abono_bases, L-09.aq13, L-11, L-16.faixa |
| T08 | 13º com pensão de 20% do bruto | 12/26 | — |
| T09 | 13º acima do teto: Secretário N2 | 12/26 | L-02, L-16.faixa, L-16.teto |
| T10 | 13º: antecipação de quem entrou em 2026 | 09/26 | L-14.antecipacao_avos |
| T11 | 13º com GDAC | 12/26 | D-01, D-07, L-16.gdac |
| T12 | 13º com SP-PREVCOM | 12/26 | L-02, L-10.decimo |
| T13 | 13º de salário baixo: Agente de Serviços | 12/26 | — |
| T14 | 13º com insalubridade recebida em dezembro | 12/26 | L-06 |
| T15 | 13º com adicional da tabela e abono: Advogado | 12/26 | L-02, L-09.abono13, L-09.abono_bases, L-11, L-16.faixa |
| T16 | 13º com pensão de 30% do líquido, sem antecipação anterior | 12/26 | — |
| T17 | 13º de cargo da saúde: Médico | 12/26 | L-02 |
| T18 | 13º: antecipação com comissão e insalubridade no mês anterior | 09/26 | D-04, L-02, L-06, L-08.gj, L-14.antecipacao_base, L-16.faixa |
| E01 | Teto: Secretário N2 com 6 quinquênios | 07/26 | L-02, L-16.faixa, L-16.teto |
| E02 | Teto: Advogado R, 8 quinquênios e doutorado | 08/26 | L-01, L-01.grau, L-02, L-03, L-16.faixa, L-16.teto |
| E03 | Perto do teto, sem excesso: Advogado em Diretor (gabinete) N2 | 09/26 | D-04, D-09, L-02, L-16.faixa |
| E04 | Abaixo do teto: Escrevente em Chefe de Gabinete N2 | 10/26 | D-04, L-02, L-08.gj |
| E05 | Teto com abono: Secretário efetivo Advogado | 11/26 | D-04, L-02, L-08.gj, L-11, L-16.faixa, L-16.teto |
| M01 | Diligências pagas e gratuitas | 10/26 | L-16.cota |
| M02 | Diligências com agrupamento, plantões e acumulação | 10/26 | L-16.cota |
| M03 | Sobra de lote nos mandados gratuitos remotos | 10/26 | L-16.cota, L-19 |
| M04 | Menos de 10 gratuitos remotos | 10/26 | L-19 |
| M05 | Só mandados pagos, sem antecipação | 10/26 | L-16.cota |
| M06 | Volume alto de diligências | 10/26 | L-16.cota, L-20.diligencias |
