# STF: normas e pendências

Data: 29/12/2026. Entrega 4c do [plano](../PLANO_FOCO_PJU_MPU_2026-12-28.md), etapas 1 (levantamento) e 2 (programação). O simulador está programado em beta, com as decisões do fim deste arquivo. A migration `20261230310000_stf_beta.sql` ainda não foi aplicada em produção: até lá, o STF usa a Regra geral.

**Como a fonte foi lida.** Os textos vêm do [portal de atos normativos do STF](https://atosnormativos.stf.jus.br/), que mostra se cada ato está vigente, alterado ou revogado. A busca por atos novos foi até 14/12/2026, data da última publicação no portal. As páginas de transparência do STF recusam a leitura automática (erro 403): a lista de diárias pagas e a série histórica de valores foram baixadas pelo usuário em 29/12/2026.

## Diferenças em relação à Regra geral do PJU

| Verba | Regra geral hoje | STF |
| --- | --- | --- |
| GAACTA | Não tem | **15%** no CJ-1, **17%** no CJ-2, **20%** no CJ-3 e **22,5%** no CJ-4 e no CJ-3 que chefia gabinete. Vale em todas as unidades e **conta no teto** |
| Diárias | Desligadas | **R$ 1.081,87** para todo servidor, adicional de R$ 95,00 por cidade de destino e limite de **R$ 1.164,45** por diária |
| Horas extras | Divisor 200, 50% e 100% | Igual. Limites de 2 h em dia útil e 9 h em fim de semana ou feriado, sem limite mensal na norma |
| Recesso | Sem regra própria | **100%**, em norma expressa, desde 19/12/2025 |
| GECC | Sem tabela própria | 0,50% a 1,90% do maior vencimento básico federal por hora |
| Insalubridade e periculosidade | Lei nº 8.112/1990 | Mesmos percentuais. A base do cedido é o vencimento de origem, **sem limite** |
| Substituição | Por 30 | Regra dos 30 primeiros dias. A norma não diz o divisor |
| Indenização de transporte | Não tem | Existe na norma, mas o valor não foi encontrado |

Adicional noturno, 13º, férias, adicional de qualificação, alimentação, pré-escolar e auxílio-transporte seguem a Regra geral.

## Normas

| Verba | Norma | Vigência | Alteração posterior |
| --- | --- | --- | --- |
| GAACTA | [Resolução nº 919/2026](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/W0XBOqABUnTwO_PpmEDp) | Desde 24/08/2026 | Nenhuma encontrada |
| Diárias | [IN nº 291/2024, consolidada](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/consolidado/3324) | Desde 02/2024 | INs nº 294/2024, [314](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/irX-_5QBMi2vwso7QAPI) e 315/2025, 343 e 347/2026. Os valores são da nº 314, desde 12/02/2025 |
| Horas extras | [IN nº 292/2024, consolidada](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/consolidado/3328) | Desde 02/2024 | IN nº 328/2025, que pôs o recesso em 100% desde 19/12/2025, e IN nº 330/2026, só sobre a autorização |
| Recesso de 2026/2027 | [Portaria GDG nº 235/2026](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/e_2JDqIBmUHkFrFXnrQz) | 20/12/2026 a 06/01/2027 | Nenhuma encontrada |
| Adicional noturno | Lei nº 8.112/1990, art. 75. No plantão da Polícia Judicial, [IN nº 336/2026](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/NGLlN58B1UTUOSRpvML3) | A IN, desde 06/07/2026 | Nenhuma encontrada |
| Substituição | [Regulamento da Secretaria de 2024, consolidado](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/consolidado/3319), arts. 83 e 84 | Texto atualizado até o Ato Regulamentar nº 32/2026 | A Resolução nº 205/2000, antiga, foi revogada pela nº 264/2003 |
| GECC | [IN nº 254/2021](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/2996) | Desde 04/2021 | Nenhuma encontrada |
| Indenização de transporte | [IN nº 96/2009](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/1814) | Desde 31/07/2009 | Nenhuma encontrada |
| Insalubridade e periculosidade | [IN nº 306/2024](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/ULUJoJIBMi2vwso7IQPE) | Desde 11/10/2024 | Nenhuma encontrada |
| 13º | [Resolução nº 269/2003](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/771) | Em vigor | Nenhuma encontrada. A GAACTA entrou na base pela Resolução nº 919/2026 |
| Férias | [Resolução nº 768/2022](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/3078) | Desde 04/04/2022 | Nenhuma encontrada |
| Vencimentos, CJ e FC | [Resolução nº 912/2026](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/vs4XbJ8BBuxMcGS5uMbZ) | Desde 01/07/2026 | A [nº 925/2026](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/1OXKdaIBI1h57MpfcAEw) só muda a distribuição dos cargos |

**Atenção:** o portal ainda mostra como vigente a Resolução nº 439/2010, de diárias. Ela foi revogada pelo art. 23 da [Resolução nº 545/2015](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/2422). Os valores e o adicional de 80% que ela traz não valem mais.

## GAACTA (Resolução nº 919/2026)

É a origem da escala usada pelo TSE e pelo STJ.

| Cargo | Percentual desde 24/08/2026 |
| --- | --- |
| CJ-1 | 15% |
| CJ-2 | 17% |
| CJ-3 | 20% |
| CJ-3 em chefia de gabinete | 22,5% |
| CJ-4 | 22,5% |

1. **Quem recebe (art. 1º).** CJ-1 a CJ-4, inclusive cedidos, em qualquer unidade. Magistrado designado ou requisitado não recebe.
2. **CJ-3 com 22,5% (art. 2º, parágrafo único).** O cargo precisa ter, formalmente, a direção da unidade, a coordenação de equipe e a supervisão do trabalho do gabinete.
3. **Base (art. 3º).** Servidor de carreira do Judiciário: a remuneração. Quem não tem vínculo efetivo, ou vem de fora do Judiciário: **só o valor do CJ**.
4. **Teto (art. 3º, § 1º).** A GAACTA **soma na remuneração** para o teto do funcionalismo. No STJ, só a base para no teto.
5. **Natureza (art. 4º).** Indenizatória. Fora da previdência, dos tributos e da base de adicionais, como o terço de férias e a hora extra.
6. **13º (art. 5º).** Entra na base. A norma não diz a proporção de meses.
7. **Afastamentos (art. 5º).** Continua nos de efetivo exercício, menos na licença para capacitação.
8. **Trabalho presencial (art. 6º).** Exigido, salvo manifestação expressa da chefia.
9. **Antes de 24/08/2026.** Não foi encontrada GAACTA nem licença compensatória de servidor no STF.
10. **Não trata** do acúmulo com horas extras nem do pagamento do mês parcial de agosto.

**Exemplo do teto.** Analista C13, CJ-4 com opção de 65% e AQ de doutorado: base de R$ 40.171,37. Os 22,5% dariam R$ 9.038,56, mas só cabem R$ 6.194,82 até o teto de R$ 46.366,19.

## Diárias (IN nº 291/2024)

Diária do servidor: 70% da diária de Ministro, com ou sem função.

| Beneficiário | Percentual | No país | Exterior |
| --- | --- | --- | --- |
| Ministro | 100% | R$ 1.545,53 | US$ 959,40 |
| Diretor-geral, secretário-geral da Presidência e chefe de gabinete da Presidência | 95% | R$ 1.468,25 | US$ 911,43 |
| **Demais servidores** | 70% | **R$ 1.081,87** | **US$ 671,58** |

Os percentuais foram calculados: a norma traz só os valores. A [página de diárias do STF](https://portal.stf.jus.br/textos/verTexto.asp?servico=transparenciaAuxiliosIndenizacoes) confirma a tabela e diz que ela segue vigente.

1. **Metade da diária (art. 16, § 1º).** Sem pernoite, no dia da volta de viagem nacional ou com hospedagem paga pelo STF ou por outro órgão.
2. **Adicional de embarque e desembarque (art. 16, § 6º).** **R$ 95,00 por cidade de destino**, só em viagem nacional.
3. **Acompanhar ministro (art. 17).** 80% da diária dele (R$ 1.236,42), na assistência direta, ou 90% (R$ 1.390,97), em tempo integral e no mesmo hotel. No exterior, US$ 767,52 ou US$ 863,46. O STF corta os centavos: arredondando, os 90% dariam R$ 1.390,98.
4. **Evento nacional de mais de 30 dias (art. 18).** 60% da diária: R$ 649,12.
5. **Desconto dos auxílios.** Alimentação: R$ 1.860,51 ÷ 22 = R$ 84,57 por dia útil, inteira também na meia diária, menos em fim de semana e feriado (art. 24; [IN nº 64/2008](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/consolidado/1576), arts. 4º e 5º, V). Transporte: dias úteis com diária, sobre 22 ([IN nº 196/2015](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/2467)).
6. **Limite da LDO (art. 15, parágrafo único).** A norma manda respeitar o limite, sem dizer o valor. Nos pagamentos, ele é de **R$ 1.164,45 por diária** desde fevereiro de 2026 e foi de R$ 1.116,82 em 2025 e janeiro de 2026. É diferente do valor do STJ e das Justiças do Trabalho e Eleitoral (R$ 1.153,37). Diárias mais adicional, menos os auxílios, param em limite × número de diárias. A diária comum só chega nele em viagem de até um dia sem desconto de alimentação.
7. **Exterior (arts. 27 e 28).** Diária inteira em dólar, do dia da partida **até o dia da volta, inclusive**. Pernoite no Brasil fora do DF dá uma diária nacional inteira.
8. **Equipe.** A norma atual não manda igualar a diária da equipe.

### Conferência com pagamentos publicados

A lista do STF traz o cargo, a quantidade de diárias e o valor total. Não mostra a diária unitária, os descontos, o destino nem as datas. Por isso, a conta testou as combinações possíveis das regras acima. Entraram os pagamentos nacionais a servidores, de abril de 2025 a agosto de 2026. Oito ficaram fora, por terem quantidade quebrada ou maior que 12,5.

| Resultado | 04/2025 a 01/2026 | 02 a 08/2026 | Total |
| --- | --- | --- | --- |
| Fecham com a diária comum | 412 | 278 | 690 |
| Param exatamente no limite | 581 | 310 | 891 |
| Fecham com 80% da diária de ministro | 19 | 19 | 38 |
| Só fecham com dias de valores diferentes na mesma viagem | 163 | 50 | 213 |
| Não fecham | 47 | 42 | 89 |
| **Total** | **1.222** | **699** | **1.921** |

- **Alcance da conta:** 1.619 pagamentos (84%) fecham com uma diária só na viagem. Os 213 seguintes são prova mais fraca, porque a conta aceita muitas combinações.
- **Adicional:** entra no limite. Nenhuma viagem de meia diária passou de R$ 582,23, metade de R$ 1.164,45, embora diária e adicional somassem R$ 635,94.
- **Mais de uma cidade:** só quatro pagamentos pedem dois adicionais. A lista não traz o destino.
- **Quem acompanha ministro:** em parte das viagens, cada dia para no limite antes da soma. A diferença só aparece com 80%: por exemplo, R$ 1.698,09 em vez de R$ 1.746,68, em 1,5 diária de 2026.
- **Exterior:** 107 dos 109 pagamentos a servidores em 2025 e 2026 fecham com US$ 671,58, US$ 767,52 ou US$ 863,46 por dia. Não aparece desconto de alimentação em dólar.
- **Pagamentos acima do limite:** 20, sem explicação na lista.

## Horas extras (IN nº 292/2024)

1. **Cálculo (art. 11, § 1º).** Remuneração mensal dividida por **200**. 50% de segunda a sábado; 100% em domingo, feriado e recesso.
2. **Recesso.** Até 18/12/2025, o recesso pagava 50% de segunda a sábado. Os 100% vieram com a [IN nº 328/2025](https://digital.stf.jus.br/publico/publicacao/802446).
3. **Jornadas especiais (art. 11, § 2º).** Analista de Medicina: divisor 100. Odontologia, Fisioterapia e Assistência Social: 150.
4. **Limites (art. 3º).** 2 h de segunda a sexta e 9 h em fim de semana e feriado. A norma não fixa limite por mês nem por ano.
5. **O que conta (arts. 2º e 3º, § 2º).** O que passar da jornada mais uma hora de intervalo. Em ponto facultativo, só o que passar da jornada do dia.
6. **Diária (art. 10).** Não se paga hora extra junto com diária.
7. **Banco de horas (art. 12).** A hora pode virar folga, com os mesmos percentuais.
8. **Não trata** de FC, CJ, cedido nem GAACTA.

## GECC (IN nº 254/2021)

Percentual por hora sobre o maior vencimento básico federal. Os outros ramos usam hoje R$ 32.504,91. Limite de 120 h por ano, com a exceção do art. 76-A da Lei nº 8.112/1990.

| Atividade | Superior | Especialização | Mestrado | Doutorado |
| --- | --- | --- | --- | --- |
| Docência ao vivo e mentoria | 1,60% | 1,70% | 1,80% | 1,90% |
| Tutoria a distância | 0,90% | 1,00% | 1,10% | 1,20% |
| Elaboração de material didático | 1,30% | 1,40% | 1,50% | 1,60% |
| Teste de condicionamento físico | 1,20% | 1,20% | 1,20% | 1,20% |
| Curadoria de trilha | 1,10% | 1,10% | 1,10% | 1,10% |
| Transposição de material | 0,85% | 0,85% | 0,85% | 0,85% |
| Videoaula e revisão de material | 0,50% | 0,50% | 0,50% | 0,50% |

- **Mestrado e doutorado:** a norma escreve "1,80%/1,90%" na mesma coluna. A leitura é o primeiro para mestrado e o segundo para doutorado.
- **Horas por produção.** Curadoria: 20 h por trilha. Videoaula: 4 minutos valem 1 h, com edição complexa, ou 20 minutos valem 1 h, sem ela.
- **Horário.** Feita durante a jornada, precisa ser compensada em um ano.

## Outras verbas

1. **Adicional noturno.** Não há norma geral do STF. A IN nº 336/2026 repete a Lei nº 8.112/1990: das 22h às 5h, no plantão da Polícia Judicial. Não diz a base nem o divisor.
2. **Substituição (art. 84).** Proporcional aos dias. Nos primeiros 30, a remuneração mais vantajosa; depois, e na vacância desde o início, a da substituição. Igual ao STJ. Só para quem foi designado adjunto ou substituto.
3. **Indenização de transporte.** Só para o Analista da área de Execução de Mandados. Inteira com 20 dias de serviço externo, ou 1/20 por dia, paga no mês seguinte e nunca junto com diária. O valor é fixado pelo Diretor-Geral, em ato não encontrado.
4. **Insalubridade e periculosidade.** 5%, 10% ou 20%, e 10% para periculosidade e raios X, sobre o vencimento básico. Cedido: vencimento de origem, sem o limite do C13 que existe no STJ, na Justiça Federal e no TJDFT. CJ sem vínculo: C13 de analista. No trabalho híbrido, é proporcional às horas presenciais (art. 3º, §§ 4º e 5º): o card avisa, sem fazer a conta.
5. **GAS com periculosidade.** Nenhuma vedação própria do STF foi encontrada. A IN nº 306/2024 e a [Portaria Conjunta nº 1/2007](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/1214) não tratam do assunto. O alerta do STF diz "pode ser vedada", cita a decisão do CJF e não bloqueia.
6. **13º.** 1/12 da remuneração de dezembro por mês, proporcional a cada FC ou CJ, inclusive em substituição. Metade é antecipada em janeiro, ou em junho para quem tomou posse de 2/1 a 10/6. Cálculo igual ao da Regra geral.
7. **Férias.** Terço pago inteiro no primeiro período, em até três parcelas de férias. A antecipação é opcional e devolvida em uma ou duas parcelas.
8. **Vencimentos, CJ e FC.** A tabela da Resolução nº 912/2026 é a que o simulador já usa.

## Sem norma própria a cadastrar agora

| Verba | Proposta |
| --- | --- |
| Licença compensatória de servidor | Nada encontrado: desligada |
| Penosidade | Nada encontrado: desligada |
| Adicional de qualificação | Regra geral. A [IN nº 332/2026](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/RmL0nJ0B1UTUOSRpzaAq) usa os mesmos coeficientes. A nº 341/2026 só conta em dobro as horas de cursos de Direitos Humanos |
| Alimentação | Regra geral: R$ 1.860,51 ([Portaria GDG nº 27/2026](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/5s5TSJwBBuxMcGS5OsQZ)) |
| Pré-escolar | Regra geral: R$ 1.288,47 ([Resolução nº 900/2026](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/585YSJwBBuxMcGS5tsQk)) |
| Auxílio-natalidade | Nenhuma norma própria encontrada: Regra geral |
| Auxílio-transporte | Regra geral: 22 dias, com desconto de 6% (IN nº 196/2015) |
| Auxílio-moradia | Só ressarcimento para CJ, até 25% da remuneração do cargo (Resolução nº 787/2022): desligado |
| Auxílio-saúde e autogestão | Ficam para depois, por decisão do usuário |

## O que mudou nos cards

| Card | Já atendia | Mudou |
| --- | --- | --- |
| GAACTA | Percentual por CJ, pergunta só para o CJ-3 e base só do CJ para quem vem de fora da carreira | **Cálculo:** a GAACTA para no que falta para o teto, e o card mostra o corte |
| Diárias | Valor único, 80% e 90%, 60% em evento longo, descontos, limite no total da viagem, com valor por vigência, e exterior em dólar | **Campo novo:** cidades de destino, para o adicional de R$ 95,00. **Cálculo:** limite por dia para quem acompanha ministro, limite conforme o mês da folha e corte dos centavos |
| Horas extras | Divisores 200, 150 e 100, percentuais e ausência de limite mensal | Só cadastro e avisos |
| Insalubridade e periculosidade | Percentuais e base do servidor de carreira e do CJ sem vínculo | **Cálculo:** só no STF, a insalubridade do cedido não tem o limite do C13 |
| GECC, substituição, adicional noturno, 13º e férias | Tudo | Só cadastro e avisos |

## Decisões

Aprovadas pelo responsável pelo projeto em 29/12/2026.

| Nº | Assunto | Decisão |
| --- | --- | --- |
| 1 | GAACTA em agosto de 2026, com só 8 dias de vigência e sem regra de mês parcial | Começar em setembro. Em agosto, avisar que a verba começou no dia 24 e que o valor está no contracheque |
| 2 | GAACTA no teto | Limitar a verba ao que falta para o teto, com o corte explicado no card |
| 3 | GAACTA no 13º | Não somar sozinha: a pessoa marca na composição, como no TSE e no STJ |
| 4 | Limite da LDO, visto só nos pagamentos | Usar R$ 1.164,45 desde 02/2026 e R$ 1.116,82 antes, com o adicional dentro. Para quem acompanha ministro, aplicar também em cada dia |
| 5 | Adicional de R$ 95,00 por cidade | Criar o campo de cidades de destino, só no STF, com 1 já preenchido |
| 6 | Três cargos de CJ-4 com diária de 95% | Usar R$ 1.081,87 para todos e avisar os três cargos |
| 7 | Divisor do adicional noturno | 200, o mesmo da hora extra, com aviso |
| 8 | Divisor da substituição | 30, com aviso, como no STJ e no TJDFT |
| 9 | Base da insalubridade do cedido | Seguir a norma do STF, sem o limite do C13 |
| 10 | Indenização de transporte, licença compensatória e penosidade | Desligadas |
| 11 | Horas extras e adicional noturno no limite da GAACTA | Fora da conta, com aviso no card |

## Falta confirmar

1. Ato que fixa o limite da LDO no STF, o dia exato em que ele mudou em 2026 e como o STF desconta a alimentação nas viagens ao exterior.
2. Valor atual da indenização de transporte e se o STF ainda a paga.
3. Como o STF pagou a GAACTA de agosto de 2026.
4. Proporção de meses da GAACTA no 13º.
5. Acúmulo da GAACTA com horas extras.
6. Base e divisor do adicional noturno e divisor da substituição.
7. GAS com periculosidade no STF.
8. Se horas extras e adicional noturno contam no limite da GAACTA.
9. Alcance da hora extra para FC, CJ e cedido.

## Para sair do beta

Contracheques sem dados pessoais: Analista e Técnico, com e sem função, em mês comum, com hora extra, GAACTA e substituição.
