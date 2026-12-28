# Justiça Eleitoral: normas e pendências

Data: 28/12/2026. Entrega 4b do [plano](../PLANO_FOCO_PJU_MPU_2026-12-28.md), etapas 1 (levantamento) e 2 (programação). Ficha: `supabase/catalogs/pju/tse.json`, com migration `20261230250000_electoral_courts_beta.sql`, aplicada em produção em 28/12/2026 (versão 20261228192643). Atende TSE e 27 TREs.

**Como a fonte foi lida.** Os sites do TSE e dos TREs recusam acesso automático. As normas foram lidas no Diário da Justiça Eletrônico oficial. O texto compilado das Resoluções nº 20.703/2000, 22.901/2008, 23.323/2010, 23.773/2026 e 23.785/2026 foi lido em PDF do site do TSE, enviado pelo usuário em 28/12/2026. O que só apareceu em resultado de busca está marcado com "(só busca)" e precisa ser conferido antes de entrar no cálculo.

## Diferenças em relação à Regra geral do PJU

| Verba | Regra geral hoje | Justiça Eleitoral | Alcance |
| --- | --- | --- | --- |
| Horas extras | Divisor 200, 50% e 100%, aviso de 44 h por mês | Mesmo divisor e percentuais. Limite de **60 h por mês**, 2 h em dia útil e 10 h em sábado, domingo e feriado. Só nos períodos autorizados | Ramo todo |
| Diárias | Desligadas | Tabela própria, **valor único para todo servidor** | Ramo todo |
| GAACTA | Não tem | 15% nos TREs; 15% a 22,5% no TSE | TSE e TREs diferentes |
| GECC | Sem tabela própria | Tabela própria por atividade e formação | Ramo todo |
| Indenização de transporte | Não tem | Valor por mandado, fixado por cada tribunal | Cada tribunal |
| Substituição | Por 30 | Regra própria do TSE; cada TRE tem a sua | Cada tribunal |

As demais verbas seguem a Regra geral ou não têm norma do ramo encontrada.

## Normas

| Verba | Norma e artigos | Vigência | Fonte |
| --- | --- | --- | --- |
| Horas extras | Resolução TSE nº 22.901/2008, arts. 2º, 4º a 7º, 9º a 11, com as Resoluções nº 23.477/2016, 23.497/2016, 23.516/2017, 23.582/2018 e 23.629/2020 | Em vigor. O divisor 200 vem da Resolução nº 23.629/2020, publicada em 01/09/2020 | [DJE-TSE 133/2008](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2008&numDiario=133); [DJE-TSE 175/2020](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2020&numDiario=175) |
| Horas extras no TSE em 2026 | Portaria TSE nº 380/2026 | Publicada em 02/07/2026 | [DJE-TSE 109/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=109) |
| Diárias | Resolução TSE nº 23.323/2010, com as Resoluções nº 23.534/2017 e 23.707/2022 | Em vigor. Os arts. 5º a 16 continuam com o texto original; as alterações tratam de passagens. [Compilada](https://www.tse.jus.br/legislacao/compilada/res/2010/resolucao-no-23-323-de-19-de-agosto-de-2010) | [DJE-TSE 173/2010](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2010&numDiario=173); [DJE-TSE 175/2022](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2022&numDiario=175) |
| Valores das diárias | Portaria TSE nº 392/2026, que revogou a nº 54/2024 | Desde 14/07/2026; republicada com o anexo em 16/07/2026 | [DJE-TSE 117/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=117) |
| GAACTA | Resolução TSE nº 23.773/2026, alterada pela nº 23.785/2026 | 01/08/2026; percentuais do TSE desde 24/08/2026 | [DJE-TSE 143/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=143); [DJE-TSE 230/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=230) |
| GECC | Resolução TSE nº 23.545/2017, art. 1º e Anexo II | Desde 19/12/2017. Nenhuma alteração encontrada | [DJE-TSE 245/2017](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2017&numDiario=245) |
| Mandados | Resolução TSE nº 23.527/2017, arts. 6º e 8º | Desde 02/10/2017; revogou a nº 20.843/2001 | [DJE-TSE 190/2017](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2017&numDiario=190) |
| Substituição | Resolução TSE nº 20.703/2000, arts. 4º e 5º, alterada pela nº 23.782/2026 | Em vigor, no âmbito do TSE. A alteração trata só da designação | [Compilada](https://www.tse.jus.br/legislacao/compilada/res/2000); [DJE-TSE 218/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=218) |
| Adicional de qualificação | Portaria Conjunta nº 1, de 08/01/2026 | Igual ao PJU | Regra comum |
| Alimentação e pré-escolar | Portaria Conjunta nº 1, de 03/02/2026 (R$ 1.860,51 e R$ 1.288,47) | Igual ao PJU | Regra comum |
| GAS | Lei nº 11.416/2006, art. 17; Resolução TSE nº 22.595/2007 (só busca) | 35% do vencimento básico, igual ao PJU | Regra comum |

## Horas extras

1. **Cálculo (art. 9º).** Remuneração mensal dividida por 200, com 50% em dia útil e sábado e 100% em domingo e feriado. Quem optou por 30 h semanais com redução de salário usa 150; Medicina, 100; Odontologia, 150.
2. **Limites (art. 4º).** 60 h por mês. O que passar, até 30 h, vai para compensação. O pagamento de domingo e feriado é vedado, salvo plantão eleitoral, dias de votação, plebiscito e referendo.
3. **Quem pode (art. 5º).** Também quem tem FC ou CJ. Na substituição, a base é a remuneração da substituição.
4. **Quando pode (art. 2º).** Do início das convenções partidárias até a diplomação (redação da nº 23.582/2018); 30 dias antes de eleição suplementar municipal, plebiscito ou referendo municipal, ou 60 dias antes dos estaduais e nacionais, até a proclamação; até 30 dias antes do fechamento do cadastro eleitoral; recesso de 20/12 a 06/01, até 5 h por dia, com convocação; e situações excepcionais justificadas. Fora disso, só compensação.
5. **Cada TRE detalha.** Exemplo: a Resolução TRE-RO nº 44/2026 ([DJE TRE-RO 191/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=RO&anoDiario=2026&numDiario=191)) mantém as 60 h e o divisor do TSE, mas permite 14 h na véspera e no dia da eleição.

## Diárias

**CJ ou FC não muda a diária.** O art. 11 da Resolução nº 23.323/2010 e a Portaria nº 392/2026 pagam o mesmo valor a quem tem CJ, a quem tem FC e aos demais servidores, analista ou técnico. É diferente da Justiça Federal. O TRE-BA pagou R$ 927,31 a um CJ-2, e o TRE-RN o mesmo a FC-1, FC-6 e servidores sem função ([DJE TRE-BA 147/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=BA&anoDiario=2026&numDiario=147); [DJE TRE-RN 165/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=RN&anoDiario=2026&numDiario=165)).

| Beneficiário | Capitais, DF, mais de 200 mil habitantes e localidade especial | Até 200 mil habitantes | Exterior |
| --- | --- | --- | --- |
| Ministro do TSE e membro de TRE | R$ 1.545,53 | R$ 1.236,42 | US$ 959,40 |
| Juiz eleitoral, juiz auxiliar, Secretário-Geral e Diretor-Geral | R$ 1.468,25 | R$ 1.174,60 | US$ 911,43 |
| **Servidor, com ou sem CJ ou FC** | **R$ 927,31** | **R$ 741,84** | **US$ 575,64** |

1. **Metade da diária (art. 14).** Sem pernoite, no dia da volta, dentro da própria jurisdição ou com hospedagem custeada ou fornecida por órgão ou entidade. Alimentação e transporte fornecidos não reduzem. No cadastro: hospedagem 0,5, alimentação 0 e transporte 0.
2. **Adicional de deslocamento (art. 16).** 80% da diária de nível superior: R$ 741,85. Só em viagem nacional. Para cidade de até 200 mil habitantes, o TRE-AP aplica os 80% sobre a diária menor (Portaria nº 11/2026, [DJE TRE-AP 16/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=AP&anoDiario=2026&numDiario=16)). Pela tabela atual, seriam R$ 593,47. Mais 40% por destino adicional. Metade quando um dos trechos usa transporte próprio ou oficial.
3. **Acompanhar autoridade (art. 12).** 80% da diária da autoridade.
4. **Desconto dos auxílios (art. 15).** Alimentação e transporte, menos em fins de semana e feriados. A resolução não diz o divisor. TRE-BA e TRE-RN descontam R$ 84,57 por dia útil, ou R$ 1.860,51 ÷ 22.
5. **Limite da LDO.** Lei nº 15.321/2025, art. 18, XII e § 5º: inclui o deslocamento. A Portaria nº 392/2026 manda aplicar, sem dizer o valor. O TRE-AP, na Portaria nº 11/2026, usa R$ 1.153,37 e cita o Ofício-Circular GAB-DG TSE nº 07/2026, não lido. O TRE-BA paga R$ 226,06 de adicional, que é R$ 1.153,37 menos R$ 927,31. Ou seja, o limite vale **no dia da viagem, antes do desconto dos auxílios** ([DJE TRE-BA 144/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=BA&anoDiario=2026&numDiario=144)). Na Justiça do Trabalho a conta é depois do desconto.
6. **Exterior (arts. 6º a 8º).** Diária inteira também na partida e na chegada, sem adicional, com o câmbio do dia da ordem bancária. Pernoite obrigatório no Brasil paga a diária nacional inteira. A metade por hospedagem (art. 14) e o desconto dos auxílios (art. 15) não fazem exceção para o exterior.

## GAACTA

| Cargo | TREs, desde 01/08/2026 | TSE, desde 24/08/2026 |
| --- | --- | --- |
| CJ-1 | 15% | 15% |
| CJ-2 | 15% | 17% |
| CJ-3 | 15% | 20% |
| CJ-4 e CJ-3 Assessor-Chefe do Gabinete da Presidência ou de Ministro | 15% | 22,5% |

- No TSE, de 01/08 a 23/08/2026, eram 15% para todos. Agosto fica dividido.
- Natureza indenizatória: fora da previdência, do imposto e da base de adicionais (art. 4º). Entra no 13º (art. 5º, redação publicada em 18/12/2026; o texto de agosto não tratava do 13º).
- Continua nas férias e nos afastamentos de efetivo exercício, menos na licença para capacitação (art. 5º).
- FC não recebe. Nada foi encontrado que proíba horas extras para quem recebe.
- O card pergunta onde a pessoa ocupa o cargo e usa o percentual do CJ.

## GECC

Percentual por hora sobre o maior vencimento básico da administração pública federal no mês da atividade. Limite de 120 h por ano, mais 120 h com autorização. Pode virar banco de horas, 2 h por hora trabalhada.

| Atividade | Superior | Especialização | Mestrado | Doutorado |
| --- | --- | --- | --- | --- |
| Facilitador presencial | 1,60% | 1,70% | 1,80% | 1,90% |
| Tutoria a distância | 0,90% | 1,00% | 1,10% | 1,20% |
| Material didático presencial | 1,15% | 1,15% | 1,25% | 1,35% |
| Conteúdo de curso a distância | 1,30% | 1,40% | 1,50% | 1,60% |
| Banca ou comissão | 0,60% | 0,65% | 0,70% | 0,75% |
| Logística de concurso | 0,80% | 0,90% | 1,00% | 1,10% |
| Aplicação e fiscalização de provas | 0,90% | 0,90% | 0,90% | 0,90% |

O facilitador não recebe horas a mais pelo material didático.

## O que cada tribunal define (valor informado pela pessoa, com aviso)

1. **Mandados.** Reembolso por mandado, com valor e limite mensal do tribunal. Não acumula com diária. Oficial ad hoc recebe até 80%. Exemplo: Portaria TRE-MA nº 3/2026 ([DJE TRE-MA 49/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=MA&anoDiario=2026&numDiario=49)).
2. **Substituição.** No TSE, vale a remuneração mais vantajosa nos primeiros 30 dias e, depois, a da substituição. Não contam os dias não úteis antes ou depois do impedimento do titular, nem o afastamento do substituto. A resolução não diz o divisor. Vale só para o TSE; TRE-AM tem regra própria (só busca).
3. **Assistência à saúde e auxílio-moradia.** No TSE, moradia de 25% do CJ até R$ 1.800,00 (só busca).
4. **Hora extra noturna.** O TRE-RO conta 52min30s por hora, com 25% (Resolução nº 44/2026, art. 12). O TRE-MT veda hora extra das 22h às 5h, salvo no pleito.

## Sem norma do ramo encontrada

| Verba | Proposta |
| --- | --- |
| Adicional noturno | Lei nº 8.112/1990, art. 75, com aviso |
| Insalubridade e periculosidade | Lei nº 8.112/1990, art. 68, e Lei nº 8.270/1991, art. 12, como na Regra geral |
| Auxílio-natalidade e auxílio-transporte | Regra geral |
| Previdência da GAS | Começa desmarcada, como na Regra geral |
| Licença compensatória de servidor e penosidade | Desligadas |

## Decisões do usuário, em 28/12/2026

1. **GAACTA:** o card pergunta "TSE ou TRE".
2. **Limite da LDO:** R$ 1.153,37, antes do desconto dos auxílios, com aviso.
3. **Adicional noturno:** aberto com a lei federal, com aviso.
4. **Adicional em cidade de até 200 mil habitantes:** R$ 593,47, com aviso.
5. **Substituição:** dividida por 30, com aviso.

## Conferência com pagamentos publicados pelo TSE em 2026

Fontes: DJE-TSE [147](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=147), [171](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=171), [194](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=194), [215](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=215) e [230/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=230). O simulador chega aos mesmos totais, com diferença de até 2 centavos.

1. **Limite.** O adicional pago é o que falta para R$ 1.153,37: R$ 226,06, ou R$ 411,53 em cidade de até 200 mil habitantes.
2. **Viagem de um dia.** Meia diária e adicional inteiro: R$ 463,66 + R$ 226,06 − R$ 84,57 = R$ 605,15.
3. **Exterior.** Diária inteira na ida e na volta, com desconto dos auxílios.
4. **Vários destinos.** O adicional se repete por trecho, como 3 × R$ 226,06. Fica fora do cálculo, com aviso.

## Falta confirmar

1. **Ofício-Circular GAB-DG TSE nº 07/2026:** deve trazer o limite da LDO e a forma de aplicar. É documento interno.
2. **Adicional em cidade de até 200 mil habitantes:** 80% de R$ 741,84 (TRE-AP) ou de R$ 927,31. O art. 16 fala só em "diária de nível superior".
3. **Meia diária e limite da LDO:** TRE-BA e TRE-GO usam metade do limite para juízes; um ato do TRE-RS usa o limite inteiro ([DJE TRE-RS 12/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=RS&anoDiario=2026&numDiario=12)). Não muda o valor comum do servidor.
4. **Limite da LDO de 2027.**
5. **Viagem de um dia de quem não é servidor:** o TSE pagou meia diária com adicional de R$ 576,69 a colaboradores, em setembro e outubro de 2026. Não muda a conta do servidor.

A GECC fica fora da previdência (Lei nº 10.887/2004, art. 4º, § 1º, XVII).

## Para sair do beta

Contracheques sem dados pessoais do TSE e de pelo menos dois TREs, de preferência com horas extras do período eleitoral, GAACTA de agosto de 2026 em diante e no 13º, diárias com adicional, substituição e GAS.

## GAACTA no TST: conferida

O voto da Resolução TSE nº 23.785/2026 cita o Ato TST nº 661/2026 só como exemplo de alinhamento entre os tribunais. A escala de 15% a 22,5% é atribuída ao STF. O [Ato nº 661](https://juslaboris.tst.jus.br/handle/20.500.12178/272995) não mudou o percentual: a Justiça do Trabalho segue com 15%.
