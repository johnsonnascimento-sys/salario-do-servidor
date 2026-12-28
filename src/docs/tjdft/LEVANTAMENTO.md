# TJDFT: normas e pendências

Data: 28/12/2026. Entrega 4c do [plano](../PLANO_FOCO_PJU_MPU_2026-12-28.md), etapas 1 (levantamento) e 2 (programação). Ficha em beta: `supabase/catalogs/pju/tjdft.json`. A migration `20261230290000_tjdft_beta.sql` foi aplicada em produção em 28/12/2026.

**Como a fonte foi lida.** As normas até setembro de 2025 foram lidas no site do TJDFT. As posteriores saem no Diário Administrativo (`diarioadministrativo.tjdft.jus.br`), que recusou a conexão em todas as tentativas. A Resolução nº 7/2026 e as Portarias Conjuntas nº 84/2025 e 75/2026 foram lidas em PDF enviado pelo usuário em 28/12/2026. O que só apareceu em resultado de busca está marcado com "(só busca)" e precisa ser conferido antes de entrar no cálculo.

## Diferenças em relação à Regra geral do PJU

| Verba | Regra geral hoje | TJDFT |
| --- | --- | --- |
| Horas extras | Divisor 200, 50% e 100%, aviso de 44 h por mês | Igual. Mais: 2 h por dia útil, 180 h por ano (220 h na TI), 100% também no recesso |
| Recesso | Sem regra própria | Divisor **175** para quem não tem FC ou CJ e **200** para quem tem, com 100%. Até 7 h por dia |
| Diárias | Desligadas | Percentual da diária de desembargador, com adicional de locomoção |
| GAACTA | Não tem | Até **10%** da remuneração, desde 01/04/2026. Alcança também servidor sem CJ |
| GECC | Sem tabela própria | Valor por hora × atividade × formação |
| Indenização de transporte | Não tem | Valor fixo mensal para oficial de justiça |
| Substituição | Por 30 | Regra dos 30 primeiros dias; a norma não diz o divisor |

As demais verbas seguem a Regra geral ou não têm norma própria encontrada.

## Normas

| Verba | Norma | Vigência | Situação da leitura |
| --- | --- | --- | --- |
| Tabelas de cargo, FC e CJ | [Cargos efetivos](https://www.tjdft.jus.br/transparencia/pessoal/estruturas-remuneratorias/cargo-efetivo-servidores-07-2026.pdf) e [FC e CJ](https://www.tjdft.jus.br/transparencia/pessoal/estruturas-remuneratorias/fc-cj-07-2026.pdf) | Desde 01/07/2026 | Lidas. Vencimentos, FC, CJ e VR iguais aos do simulador |
| Horas extras | [Portaria GPR nº 3.010/2022](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2022/portaria-gpr-3010-de-16-12-2022), alterada pela nº 3.038/2022 | Publicada em 20/12/2022 | Lida |
| Recesso forense | Portaria Conjunta nº 75/2026 (SEI 5477713) | Recesso de 20/12/2026 a 06/01/2027. Publicada em 20/10/2026 | Lida. A [nº 140/2024](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-conjuntas-gpr-e-cg/2024/portaria-conjunta-140-de-29-10-2024), de 2024/2025, tem a mesma conta. A de 2025/2026 não foi lida |
| Adicional noturno | [Portaria Conjunta nº 47/2009](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-conjuntas-gpr-e-cg/2009/00047.html) | Desde 26/08/2009 | Lida |
| Diárias | [Portaria GPR nº 2.452/2019](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2019/portaria-gpr-2452-de-20-12-2019), com as nº 200/2022, 1.531/2023, 1.466/2024 e 487/2025 | Em vigor | Lida e conferida com pagamentos |
| GAACTA | Resolução do Pleno nº 7/2026, alterada pela nº 9/2026 | Efeitos desde 01/04/2026 | Lida. Falta o ato do Presidente que fixa o percentual |
| Indenização de transporte | [Portaria Conjunta nº 41/2025](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-conjuntas-gpr-e-cg/2025/portaria-conjunta-41-de-14-05-2025); Portaria Conjunta nº 84/2025 | 01/05/2025; reajuste pelo IPCA todo janeiro, desde 01/01/2026 | Lidas. O ato com o valor de 2026 não foi lido |
| GECC | [Portaria GPR nº 2.313/2018](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2018/portaria-gpr-2313-de-20-11-2018), alterada pela nº 843/2019 | Em vigor no site | Lida |
| Insalubridade e periculosidade | [Portaria GPR nº 1.783/2014](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2014/portaria-gpr-1783-de-30-10-2014), com as nº 1.714/2018, 937/2020 e 408/2025 | Em vigor | Lida |
| Substituição | [Portaria GPR nº 718/2000](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2000/00718.html) e [nº 656/2007](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2007/00656.html) | Nenhuma revogação encontrada | Lidas |
| Saúde | [Resolução nº 13/2021](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/resolucoes-do-pleno/2021/resolucao-13-de-28-09-2021), alterada pela nº 10/2023; [Portaria GPR nº 1.943/2021](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2021/portaria-gpr-1943-de-18-11-2021), alterada até a nº 1.685/2024 | Em vigor | Lidas |
| Auxílio-transporte | [Resolução nº 7/2013](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/resolucoes-do-pleno/2013/resolucao-7-de-10-06-2013), alterada pela nº 3/2019 | Em vigor | Lida |
| Alimentação e pré-escolar | [Resolução nº 17/2017](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/resolucoes-do-conselho-especial/2017/resolucao-15-de-20-12-2017) (pré-escolar) e portaria conjunta anual dos tribunais | 2026 | Os descontos nas diárias de 2026 confirmam R$ 1.860,51 de alimentação |

## Horas extras

1. **Cálculo (art. 8º).** Remuneração dividida por 200. 50% de segunda a sábado, ponto facultativo e expediente suspenso; 100% em domingo, feriado e recesso.
2. **Outros divisores.** 100 para Medicina; 150 para Odontologia, Fisioterapia e Assistência Social.
3. **Limites.** 2 h de segunda a sexta, 44 h por mês e 180 h por ano (220 h na TI). No fim de semana, a jornada mais 2 h. O recesso é exceção.
4. **Vedações.** Das 22h às 7h, salvo exceção autorizada, e em dia com diária (art. 3º, § 8º).
5. **Sem orçamento,** as horas vão para o banco de horas.

## Recesso forense (Portaria Conjunta nº 75/2026)

1. **Base (art. 14).** Remuneração mensal sem adicional de férias, noturno, insalubridade, periculosidade, 13º, substituição e indenização de transporte.
2. **Hora (art. 14, § 1º).** Base ÷ 200 com FC ou CJ, ou ÷ 175 sem função, com 100%.
3. **Limite (art. 16).** 7 h por dia. Essas horas ficam fora dos limites mensal e anual de horas extras.
4. **Cedido (art. 14, § 4º).** Usa a remuneração do órgão de origem.
5. **Substituto (art. 11, § 5º).** Em plantão, não recebe a substituição.
6. **Sem orçamento,** há compensação em dobro.
7. **Descontos (art. 17).** Não sofre consignações.

## Adicional noturno

25%, das 22h às 5h, com hora de 52min30s (art. 4º). É o mesmo da Lei nº 8.112/1990, art. 75. A portaria não diz a base nem o divisor. Uma decisão administrativa do TJDFT usa a remuneração total.

## Diárias

Diária de desembargador = 1/30 do subsídio. Valores com o subsídio de R$ 41.845,49, usado nos pagamentos do fim de 2026:

| Beneficiário | Percentual | Diária | Exterior |
| --- | --- | --- | --- |
| Desembargador | 100% | R$ 1.394,85 | US$ 727,00 |
| Juiz | 95% | R$ 1.325,11 | US$ 691,00 |
| **Analista ou CJ** | 55% | **R$ 767,17** | US$ 400,00 |
| **Técnico, Auxiliar ou FC** | 45% | **R$ 627,68** | US$ 327,00 |

1. **Metade da diária (art. 11).** Sem pernoite, no dia da volta ou com hospedagem fornecida ou custeada por órgão público.
2. **Adicional de locomoção (art. 14).** 44% da diária de desembargador: R$ 613,73. Nos pagamentos, entra uma vez por viagem de ida e volta. Não é devido com meio próprio.
3. **Desconto dos auxílios (art. 18).** Alimentação, transporte e indenização de transporte, menos em fim de semana e feriado. A alimentação sai por R$ 1.860,51 ÷ 22 = R$ 84,57 por dia, e metade no dia da volta.
4. **Limite da LDO (art. 10, p.ú.).** Nos pagamentos, o total da viagem, já com os descontos, para em **R$ 1.153,71 × número de diárias**. É 34 centavos acima dos R$ 1.153,37 de outros ramos. Na meia diária isolada, o limite é a metade (art. 11, p.ú.).
5. **Acompanhar autoridade (art. 20).** 90% da diária de quem é assistido. A redação de 60% foi riscada.
6. **Substituto (art. 16).** Recebe a diária do titular.
7. **Carro próprio.** Ressarcimento de R$ 1,03 por km (art. 26).

8. **Exterior (arts. 22 e 23 e Anexo).** Valor em dólar da tabela, com diária inteira da partida ao retorno. O § 1º do art. 23, com acréscimo de 70% sobre a diária nacional, segue no texto, mas contradiz a tabela em dólar da Portaria nº 1.531/2023. Os pagamentos seguem a tabela.

### Conferência com pagamentos publicados

O TJDFT publica [cada diária paga](https://www.tjdft.jus.br/transparencia/licitacoes-contratos-e-instrumentos-de-cooperacao/diarias-e-passagens/diarias-e-passagens-1). Foram refeitas as 91 de servidores de 2025 e 2026:

| Resultado | Pagamentos |
| --- | --- |
| Fecham pela regra acima, com até 1 centavo de diferença | 39 |
| Fecham só com um sábado também descontado (março de 2025), contra o art. 18 | 2 |
| Param exatamente no limite da LDO | 48 |
| Exterior: fecham com 6 diárias inteiras e dólar de R$ 5,58 | 2 |

- **Subsídio usado:** R$ 37.589,95 nas viagens até 28/07/2026 e R$ 41.845,49 a partir de 27/10/2026. O ato da troca não foi encontrado.
- **Exterior:** viagem de 03 a 08/08/2025, sem adicional, sem desconto de auxílios e sem limite da LDO. Os servidores receberam 90% da diária de juiz: 6 × US$ 621,90 = R$ 20.831,30. O dólar de R$ 5,58 é próximo da cotação do Banco Central no fim de julho de 2025 (só busca).
- **Limite usado:** R$ 1.116,82 até 10/06/2026 e R$ 1.153,71 a partir de 02/08/2026.

## GAACTA

Resolução do Pleno nº 7/2026. A nº 9/2026 mudou só o início dos efeitos, de 01/07 para 01/04/2026.

1. **Percentual (art. 3º, § 1º).** Até 10% da remuneração. O Presidente fixa o percentual por ato próprio, não encontrado.
2. **Quem recebe (art. 2º).** Servidor de gabinete de desembargador ou de juiz substituto de 2º grau, com ou sem função; quem tem CJ; agente de contratação, gestor e fiscal de contratos; e titular de unidade com FC e seu substituto legal.
3. **Quem não recebe.** Servidor do TJDFT cedido a outro órgão e quem só faz substituição eventual (art. 3º, §§ 2º e 3º).
4. **Cedido ao TJDFT (art. 3º, § 4º).** O percentual incide só sobre o CJ ou a FC.
5. **Natureza (art. 4º).** Indenizatória. Fora da previdência e da base de adicionais e gratificações.
6. **Afastamentos (art. 5º).** Continua nos afastamentos e nas licenças legais, sem exceção.
7. **A resolução não trata** do 13º nem do acúmulo com horas extras.

## GECC

Valor da hora = R$ 384,07 × atividade × formação. Limite de 120 h por ano, mais 120 h com autorização.

| Atividade | Fator |
| --- | --- |
| Instrutor presencial sozinho | 1,00 |
| Instrutor com mais um | 0,75 |
| Instrutor com mais de dois | 0,50 |
| Tutor | 0,75 |
| Conteudista (dobro da carga) e revisão | 1,00 |
| Avaliador | 0,50 |

| Formação | Fator |
| --- | --- |
| Doutorado | 1,00 |
| Mestrado | 0,95 |
| Especialização | 0,90 |
| Graduação | 0,85 |
| Ensino médio | 0,80 |

O valor de R$ 384,07 é o que está no site. Não foi encontrada atualização.

## Outras verbas

1. **Indenização de transporte.** R$ 2.289,21 por mês desde 01/05/2025 e **R$ 2.391,30** em 2026, valor informado pelo usuário e citado pelo [escritório que representa a Fenassojaf](https://servidor.adv.br/indenizacao-transporte-oficiais-justica-reajuste-2027/), em 23/09/2026. A Portaria Conjunta nº 84/2025 manda corrigir pelo IPCA em janeiro de cada ano, desde 01/01/2026. O valor cai 1/30 por dia de licença, férias ou falta, seja qual for o tamanho do mês (Resolução nº 5/1992, art. 3º, com a [Resolução nº 7/2001](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/resolucoes-do-conselho-especial/2001/00007.html)). O Conselho Especial Administrativo ainda aplicava essa resolução em 11/11/2025 (Acórdão nº 2064239).
2. **Insalubridade e periculosidade.** 5%, 10% ou 20%, e 10% para periculosidade, sobre o vencimento básico. Cedido: vencimento de origem, até o C13 de analista. Sem vínculo: C13 de analista. Em geral, igual à Justiça Federal.
3. **Substituição.** Nos primeiros 30 dias, a remuneração mais vantajosa; depois, e na vacância desde o início, a da substituição. O afastamento do substituto não é pago (Portaria nº 718/2000, arts. 2º e 3º).
4. **Saúde.** Reembolso do que foi pago, até 10% do subsídio de juiz substituto. O teto sobe 50% para maiores de 50 anos ou em caso de deficiência ou doença grave. O valor depende do plano. Fica para uma etapa futura, junto com os planos de autogestão de cada tribunal.
5. **Auxílio-transporte.** 22 dias (11 para plantonista), com desconto de 6% do vencimento. Servidor cedido que optou pela FC ou pelo CJ e servidor sem vínculo: 6% da função.
6. **Licença compensatória.** A Resolução nº 11/2023 é só para magistrados. A de servidor foi criada pela Resolução nº 7, de 06/11/2025, com até dois dias por mês desde 01/10/2025 (só busca). A Resolução nº 7/2026 a revogou. Não se sabe se houve pagamento.

## Sem norma própria encontrada

| Verba | Proposta |
| --- | --- |
| GAE, GAS e adicional de qualificação | Regra geral. A tabela do TJDFT traz os mesmos valores |
| Auxílio-natalidade | Regra geral |
| Auxílio-moradia, penosidade e licença compensatória de servidor | Desligadas |

## Decisões do usuário, em 28/12/2026

1. **GAACTA:** Resolução do Pleno nº 7/2026.
2. **Limite da LDO nas diárias:** R$ 1.153,71.
3. **Recesso:** Portaria Conjunta nº 75/2026.
4. **Indenização de transporte:** R$ 2.391,30 em 2026, com correção anual pelo IPCA.
5. **Diária no exterior:** tabela em dólar do Anexo da Portaria GPR nº 2.452/2019.
6. **Saúde:** fica para depois.
7. **Percentual da GAACTA:** 10% já preenchido, que a pessoa pode reduzir, com aviso.
8. **GAACTA sem CJ:** aberta a todos no TJDFT. A pessoa marca se recebe.
9. **Divisor da substituição:** 30, com aviso.
10. **Licença compensatória de servidor, de 10/2025 a 03/2026:** desligada.

## Falta confirmar

1. Ato do Presidente com o percentual da GAACTA.
2. Ato com o valor de 2026 da indenização de transporte, e o de 2027.
3. Ato que mudou o subsídio base das diárias e o limite da LDO em 2026.
4. GAACTA no 13º.
5. Atualização da GECC depois de 2019.
6. Mudanças posteriores a setembro de 2025 nas normas lidas no site.
7. Folha em que a indenização de transporte de cada mês é paga.

## Para sair do beta

Contracheques sem dados pessoais: Analista e Técnico, com e sem função, em mês comum, com recesso, GAACTA e substituição.
