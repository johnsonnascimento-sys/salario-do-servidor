# Gratificação por encargo de curso ou concurso

As regras comuns estão em [PROJECT_RULES.md](../../../PROJECT_RULES.md).

## JMU

O ATN STM nº 31/2011, arts. 10, 11, 13 e 18, dispõe sobre a apuração em horas, o limite anual, a retribuição adicional de até 30% para as atividades de instrutoria indicadas e as incidências. A hora-aula corresponde a 60 minutos. Os anexos I e II estão reproduzidos com a redação do ATN nº 37/2013 na [fonte do STM](https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/7020-ATN-000031_29-12-2011_STM_1.pdf). A apuração depende de comprovação e autorização pelos responsáveis; a simulação não as substitui.

O Sislegis registra o ATN nº 31 como alterado, publicado em 13/01/2012. O [ATN nº 37/2013](https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/5712-ATN-000037_22-08-2013_STM.pdf) está vigente, foi publicado em 06/09/2013 e tem efeitos financeiros desde 14/02/2013 (art. 2º). Essas datas não ampliam automaticamente a cobertura de competências do simulador.

A configuração específica da JMU contém as atividades, formações, percentuais e vigências; a série global do maior vencimento básico é independente. A Portaria SGP/MGI nº 3.887/2026 divulgou R$ 32.504,91 com efeitos a partir de 01/04/2026 ([fonte oficial](https://in.gov.br/web/dou/-/portaria-sgp/mgi-n-3.887-de-6-de-maio-de-2026-704094312)). A cobertura inicial configurada começa nessa competência. Competências sem dados históricos confirmados permanecem pendentes.

Cada lançamento informa atividade, formação, horas e percentual de planejamento quando aplicável. A competência da folha selecionada determina a regra e o maior vencimento básico aplicáveis; o simulador não coleta o mês de realização, cujo controle cabe ao servidor. O valor usa o percentual por hora sobre o maior vencimento básico da competência e as horas remuneráveis, com arredondamento do lançamento em centavos. O adicional de planejamento não é automático. As horas em outros órgãos também contam para o limite anual; o aviso não certifica o saldo disponível nem substitui autorização excepcional.

A verba integra a base de imposto de renda e fica fora da base de previdência, de outras vantagens e do teto. A memória conserva parâmetros e fontes. A falta de configuração ou a presença de lançamentos inválidos impede resultado definitivo, salvamento e exportação.

## CJF e Justiça Federal de 1º e 2º graus

A [Resolução CJF nº 835/2023](https://www.cjf.jus.br/publico/biblioteca/Res%20835-2023.pdf) vigora desde 11/08/2023. Os arts. 16 a 18 e o Anexo definem o valor da hora por atividade e formação, as bases de horas, o tratamento de ações híbridas e a instrutoria simultânea. O art. 25 prevê IR, exclusão da base previdenciária e do teto remuneratório, limite de 120 horas por ano e acréscimo excepcional de até 120 horas com aprovação prévia.

O mesmo card aceita vários lançamentos, cada um com atividade, formação e **horas remuneráveis apuradas pelo órgão**. A orientação por atividade mostra os critérios de carga horária e de laudas do Anexo. O simulador não converte laudas nem presume o máximo de horas autorizado. Em curso híbrido, lance as partes síncrona e assíncrona separadamente. Em instrutoria simultânea na mesma turma, a opção específica aplica 75% do valor da hora sem reduzir as horas informadas. Se o órgão autorizar pagamento integral ou apurar as horas proporcionais, informe as horas correspondentes e use o valor integral da hora. O CJF usa a tabela própria do Anexo e não aplica o adicional de planejamento da JMU.

A estimativa usa a competência da folha para selecionar o maior vencimento básico federal. O art. 16, § 3º, usa o mês da realização para o pagamento. Quando o valor mudar entre esses meses, a estimativa pode divergir do pagamento. A cobertura inicial começa em abril de 2026, com a referência dos arts. 3º e 4º da [Portaria SGP/MGI nº 3.887/2026](https://in.gov.br/web/dou/-/portaria-sgp/mgi-n-3.887-de-6-de-maio-de-2026-704094312). Isso não altera a vigência formal da resolução.

## Tributação na JMU e no CJF

Cada atividade começa em **IR mensal**. Em **Ajustar tributação**, selecione **Exercícios anteriores (RRA)** e informe as competências de origem documentadas, conforme o [art. 12-A da Lei nº 7.713/1988](https://www.planalto.gov.br/ccivil_03/leis/l7713compilada.htm). As competências alimentam a apuração conjunta de [IR-EA/RRA](IR_RRA.md), sem alterar o valor bruto calculado pela competência da folha. Valores do ano do recebimento integram a base mensal. Separe em lançamentos diferentes os valores relativos ao próprio ano e os de anos anteriores.

O holerite distingue os créditos e descontos da GECC mensal e em RRA. A memória da GECC registra a tributação e o IR atribuído a cada lançamento. O desconto de RRA é apurado uma única vez sobre a base conjunta e depois rateado. Para o limite de horas, um lançamento de RRA com competências de um único exercício é somado ao ano informado. Quando abranger mais de um exercício, o simulador pede a conferência da distribuição com o órgão.

No holerite mensal, o IR da GECC e dos adicionais ocupacionais corresponde ao acréscimo conjunto que essas duas famílias geram sobre o IR das demais rubricas. Quando ambas estão presentes, o simulador calcula o efeito de incluir cada uma antes e depois da outra e usa a média dos dois efeitos. As parcelas são distribuídas em centavos entre os lançamentos tributáveis de cada família. Horas extras, substituição e adicional noturno permanecem no grupo das demais rubricas. A atribuição no holerite preserva o total apurado pela tabela mensal e pelo redutor da competência.

## MPU

A [Portaria PGR/MPU nº 652/2012 consolidada](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/63a8d424-0034-461e-ae4b-08923b62dd2c/content) (com redação do Anexo IV dada pela [Portaria PGR/MPU nº 170/2024](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/f96f1f02-9d73-4edf-b742-7290e6c562b9/content)) disciplina a GECC no Ministério Público da União. Os percentuais incidem sobre o maior vencimento básico da Administração Pública Federal divulgado para a competência da folha (`R$ 32.504,91` desde 01/04/2026 pela [Portaria SGP/MGI nº 3.887/2026](https://in.gov.br/web/dou/-/portaria-sgp/mgi-n-3.887-de-6-de-maio-de-2026-704094312)):

1. **Tabela de escolaridade (Anexo III):** 6 níveis — Ensino médio/técnico (`0,68%` presencial / `0,34%` a distância), Graduação (`0,78%` / `0,39%`), Especialização (`1,00%` / `0,50%`), Mestrado (`1,18%` / `0,59%`), Doutorado (`1,34%` / `0,67%`) e Pós-doutorado (`1,54%` / `0,77%`).
2. **Atividades e limites (Anexo IV).** Há 17 atividades em treinamento, seleção de estagiários e aplicação de Teste de Aptidão Física. A instrutoria presencial admite adicional de até `30%` para preparação e correção (art. 21, § 1º). A seleção admite até `40` questões objetivas a `0,40%` e `2` discursivas a `1,10%` por concurso, `20h` para coordenador ou assistente e `5h` para fiscal ou plantonista. Use a mesma referência do concurso ou da seleção em todos os lançamentos para o simulador conferir a soma de cada atividade.
3. **Unidades e limite anual.** A hora de trabalho tem `60` minutos. Questão, prova, recurso ou bloco de intérprete equivale a `30` minutos no controle do limite ordinário de `120` horas por exercício. Para simular até mais `120` horas, confirme a autorização excepcional prévia e justificada (art. 20, § 2º). Separe os lançamentos que abrangem mais de um exercício. O limite é conferido sobre as horas informadas e o total anual deve considerar também atividades realizadas em outros órgãos.
4. **Tributação e incidências:** Integra a base do Imposto de Renda (mensal ou RRA quando selecionadas competências de exercícios anteriores) e não se incorpora ao vencimento nem compõe base de PSS/INSS, Funpresp ou teto remuneratório (art. 24).

## Justiça do Trabalho

[Ato Conjunto CSJT.ENAMAT.GP nº 69/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/273604), publicado em 18/11/2026, com os percentuais da Portaria CNJ nº 351/2025. O cadastro começa em 01/12/2026, primeiro mês completo. São percentuais máximos por hora sobre o maior vencimento básico federal. Quem não tem nível superior recebe 80% do percentual de nível superior. Limite: 120 horas por ano e mais 120 com autorização.

## Justiça Eleitoral

[Resolução TSE nº 23.545/2017](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2017&numDiario=245), Anexo II, desde 19/12/2017. Sete atividades, com percentual por formação. Limite de 120 horas por ano, mais 120 com autorização. Tem IR e não tem previdência (Lei nº 10.887/2004, art. 4º, § 1º, XVII). O facilitador não recebe horas a mais pelo material didático.

## TJDFT

[Portaria GPR nº 2.313/2018](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2018/portaria-gpr-2313-de-20-11-2018), com a nº 843/2019. O Anexo traz o valor da hora em reais, por atividade e formação, a partir de R$ 384,07. A ficha guarda esses valores em `activities[].hourValues`, no lugar de `rates`. Nesse caso, o maior vencimento básico federal não entra na conta.

Resenhas e questões são lançadas por unidade: `hoursPerUnit` (1/4, 1/3 ou 1/2 hora) multiplica o valor da hora e conta no limite anual. O limite é de 120 horas por ano, mais 120 com autorização (art. 13, § 2º).

## STJ

[Resolução STJ/GP nº 22/2022](https://bdjur.stj.jus.br/handle/2011/169164), Anexos I e II, na republicação de 19/05/2023. Dezessete atividades, de 0,60% a 1,75% do maior vencimento básico federal por hora. Limite de 120 horas por ano, mais 120 com autorização (art. 3º).

Laudas e trilhas são informadas já em horas: o card mostra a conversão (`hoursBasisNote`). Com `rates`, o motor não multiplica por `hoursPerUnit`.

## STF

[IN nº 254/2021](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/2996), art. 7º e Anexo II. Nove atividades, de 0,50% a 1,90% do maior vencimento básico federal por hora. Limite de 120 horas por ano, com a exceção do art. 76-A da Lei nº 8.112/1990.

A norma traz "1,80%/1,90%" na coluna "Mestrado/ Doutorado". A leitura é o primeiro para mestrado e o segundo para doutorado. O card mostra a conversão de vídeos e trilhas em horas.
