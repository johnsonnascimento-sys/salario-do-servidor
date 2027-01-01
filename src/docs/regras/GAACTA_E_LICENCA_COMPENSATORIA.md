# GAACTA e licença compensatória

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e os módulos relacionados quando a mudança os afetar.

## Gratificação por Atuação de Alta Complexidade (GAACTA - Resolução STM nº 397/2026 e JF)

1. **Origem e revogação:** A Resolução STM nº 376, de 6 de agosto de 2025, previu a licença compensatória na JMU com efeitos desde 1º de julho de 2025 (art. 6º). A Resolução STM nº 397, de 19 de junho de 2026, revogou a Resolução STM nº 376/2025 e instituiu a Gratificação por Atuação de Alta Complexidade, Técnica e Administrativa (GAACTA), com efeitos financeiros desde 1º de junho de 2026.
2. **Beneficiários e recorte da simulação:** O art. 2º da Resolução STM nº 397/2026 delimita cargos e estruturas. Por orientação do responsável pelo projeto em 12/12/2026, a simulação usa o nível do cargo (CJ-1 a CJ-4), sem aferir a unidade de exercício. Servidores sem cargo comissionado ou com FC ficam fora desse recorte. [Resolução STM nº 397/2026](https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/37047-RES-000397_19-06-2026_STM_0.pdf)
3. **Alíquota e base de cálculo:** O valor da GAACTA corresponde a **15% (quinze por cento)** aplicado sobre o valor da respectiva **remuneração** do servidor comissionado. A composição da base de cálculo é configurável interativamente por checkboxes dinâmicos (Vencimento Básico, GAJ, Parcela de Cargo em Comissão / Opção de CJ, Adicionais de Qualificação por Títulos e Treinamento, e parcelas variáveis de vantagens pessoais como VPNI e ATS lançadas por meio das Rubricas Manuais de crédito, além de Abono de Permanência ou parcelas complementares ajustáveis), adaptando-se às decisões administrativas e à realidade de cada servidor da JMU e da JF. As rubricas manuais de crédito criadas pelo usuário são refletidas dinamicamente como checkboxes independentes no módulo da GAACTA. O Abono de Permanência permanece selecionado por padrão (`gaactaIncideAbono`), incidindo automaticamente sempre que o servidor receber abono (`recebeAbono`), e sendo ativado na GAACTA quando o usuário adicionar o abono.
4. **Natureza indenizatória e isenção:** A gratificação possui natureza estritamente indenizatória (art. 4º), não integrando a remuneração nem compondo base de cálculo para contribuição previdenciária (PSS/RPPS) nem incidência de imposto de renda (IRRF), nem servindo de base para outros adicionais. Consulte a [composição da base de horas extras](HORAS_EXTRAS.md#composição-da-base) para a opção de simulação.
5. **Incompatibilidade com serviço extraordinário:** O acúmulo da GAACTA é incompatível com a prestação de serviço extraordinário, exceto no período do recesso judiciário (art. 6º). Havendo concomitância, o servidor deverá optar entre a GAACTA e as Horas Extras. A calculadora emite alertas cruzados em ambos os módulos (GAACTA e Horas Extras), mantendo a ressalva ativável para o período de recesso forense. Essa vedação é da Resolução STM nº 397/2026 e vale para a JMU. As Resoluções CJF nº 986 e 987/2026 não a trazem: no CJF, os cards mostram um aviso neutro. A referência fica em `org_capabilities.overtime.gaactaIncompatibilityReference`; sem ela, não há aviso de vedação, opção de recesso nem bloqueio do cálculo. Onde a referência existe, o motor bloqueia o cálculo de perfis de CJ sem carreira do PJU que somem as duas verbas fora do recesso.
6. **Módulo base para a Justiça Federal:** A arquitetura do módulo GAACTA serve de base unificada e parametrizada para a expansão e aplicação na Justiça Federal (JF) e demais órgãos do Poder Judiciário da União.
   - **Conselho:** [Resolução CJF nº 986/2026](https://www.cjf.jus.br/publico/biblioteca/Res_986-2026.pdf), CJ-1 a CJ-4, 15% da remuneração, desde 01/06/2026.
   - **1º e 2º graus:** [Resolução CJF nº 987/2026](https://www.cjf.jus.br/publico/biblioteca/Res_987-2026.pdf), 15%, desde 01/06/2026 para CJ-2 a CJ-4 e desde 01/01/2027 para CJ-1, com antecipação possível (art. 7º, II). Por orientação do responsável em 11/12/2026, a simulação aceita CJ-1 desde 06/2026; a ajuda do card informa a data da norma.
7. **Exibição:** GAACTA (Gratificação por Atuação de Alta Complexidade, Técnica e Administrativa), licença por cumulação de acervo e licença por lotação/residência em Bagé possuem cards independentes na etapa **Gratificações e licenças específicas**, imediatamente após Benefícios. O título da GAACTA apresenta a sigla e o nome por extenso. Ativação, personalização da base e detalhamento são próprios para cada rubrica; a inclusão de uma verba não desativa nem altera as demais. A coexistência na simulação preserva as regras de vigência e elegibilidade de cada regime. O ícone de interrogação reúne a explicação das rubricas, as normas e as informações sobre vigência e revogação aplicáveis ao órgão. O aviso de vigência aparece após a escolha de GAACTA sem regra vigente cadastrada, ou da licença histórica fora da janela configurada: na JMU, antes de julho de 2025 ou desde junho de 2026; no CJF, antes de janeiro de 2026 ou desde junho de 2026. A abertura de um holerite salvo preserva as rubricas sem exigir escolha entre elas. A parametrização versionada (`gaacta_rules`) contempla a JMU e a Justiça Federal (CJF e TRFs) desde 06/2026.
8. **Composição da Licença Compensatória na simulação:** O padrão reproduz a base anterior. A personalização permite excluir parcelas dessa base e incluir créditos avulsos mediante seleção explícita por rubrica. Os valores, parâmetros e cálculo permanecem no motor oficial.
9. **Limite do regime histórico do CJF:** as Resoluções CJF nº 965 e 971/2025 limitam a licença a quatro dias inteiros por mês, para CJ-2 a CJ-4. De 01/2026 a 05/2026, o motor aplica o limite de dias a todos os vínculos. Para servidor de carreira em outro nível, o card só avisa, por decisão do responsável em 28/12/2026. Os dados vêm de `commission_rules.compensatory_leave` (`max_days` e `eligible_functions`); a JMU não tem esse cadastro e segue sem limite.
10. **Afastamentos e 13º no CJF:** o art. 5º, na redação das Resoluções CJF nº 1.001 e 1.006/2026, mantém a GAACTA nos afastamentos de efetivo exercício, menos na licença para capacitação, e a inclui na base do 13º ([regra 11 do 13º](DECIMO_TERCEIRO.md)).


## Licença por lotação e residência em Bagé — Resolução STM nº 366/2025

O card fica recolhido até a pessoa abrir a opção ou encontrá-la na busca da calculadora. Se o holerite já tem dias lançados, a opção fica aberta.

1. Modalidade própria para servidores lotados e residentes efetivamente na sede da 2ª Auditoria da 3ª CJM (art. 6º, III e §§ 1º a 3º). O SISLEGIS registra o ato como vigente em 01/12/2026. Publicação e vigência formal: 24/01/2025, BJM nº 3, p. 153-157; efeitos financeiros: 01/01/2025 (art. 12). Fonte: [texto oficial](https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/34723-RES-000366_15-01-2025_STM_0.pdf), SEI 4137898, CRC 5E68272A.
2. A configuração local versionada `org_config.configuration.compensatory_leave_rules` define proporção e limite. Aquisição proporcional: dias elegíveis ÷ 4, limitada a 7 dias por mês. Não se descartam frações nesta referência de simulação. Férias, recesso, feriados, licenças e outros afastamentos legais contam, desde que a remuneração seja mantida (art. 7º e parágrafo único). A tela não apura dias elegíveis nem controla saldo; o usuário informa diretamente os dias a indenizar, que podem abranger saldo de outros meses.
3. Os dias a indenizar são informados separadamente e podem abranger saldo de outros meses; o limite mensal de aquisição não limita automaticamente esse pagamento. A base usa a remuneração do momento da conversão (art. 8º): vencimento e vantagens permanentes, mais CJ/FC, inclusive substituição, excluindo adicional de férias e gratificação natalina (§§ 1º e 2º). A personalização segue o padrão da GAACTA: permite informar uma base fixa ou selecionar parcelas e créditos avulsos, além de acrescentar outras parcelas. A função é obtida automaticamente dos dados principais; não há complemento documentado separado nem seletor de função. O abono estimado inicia desmarcado no card de Bagé.
4. Conversão na simulação: base selecionada ÷ divisor mensal da folha × dias a indenizar. O divisor é critério da simulação, não determinação numérica expressa da Resolução nº 366. A configuração própria registra ausência de IR e PSS conforme orientação expressa do responsável pelo projeto em 01/12/2026 sobre os arts. 8º, § 6º, e 10. A conferência do texto não identificou cláusula tributária expressa; esse critério não é herdado da GAACTA.
5. A indenização depende de lotação e residência efetivas, regra vigente de conversão, homologação e disponibilidade financeira e orçamentária (arts. 8º e 10). A tela não pede confirmação de lotação/residência e o motor não bloqueia a simulação por esse campo; o simulador não verifica a elegibilidade administrativa. Não herda os requisitos de cargo ou corte de vigência da licença da Resolução nº 376/2025. A licença de Bagé pode ser lançada junto com a licença histórica ou com a GAACTA, sem exclusão automática na interface. A separação não estende a vigência do regime histórico nem altera a elegibilidade de qualquer verba.
6. Holerites antigos sem modalidade continuam usando o regime histórico. A nova modalidade preserva frações dos dias e a composição no snapshot; campos antigos de elegibilidade permanecem inertes. O holerite identifica a indenização de Bagé. Cadastro e configuração realizados pelo painel administrativo; testes de aquisição, vigência, condições e conversão em `tests/compensatoryLeave.test.ts`.


## Independência das rubricas e referências de folha — 01/12/2026

1. GAACTA conserva os campos `gaacta*`; a licença por cumulação de acervo conserva `licencaDias`, `baseLicenca`, `incluirAbonoLicenca` e `licencaComposicaoBase`; Bagé usa o objeto `licencaBage` com seus próprios dias e composição. A função da base de Bagé é resolvida automaticamente dos dados principais, sem seletor de função ou complemento manual. Os valores derivados são `gaactaValor`, `licencaValor` e `licencaBageValor`, exibidos em linhas distintas no holerite e nas exportações. Nenhuma dessas indenizações entra automaticamente na base das outras.
2. O motor soma os dois resultados de licença uma vez. A GAACTA permanece no seu módulo. A separação de estado mantém o recorte existente de horas extras e de abate-teto; este último continua fora do piloto quando qualquer das três verbas estiver ativa.
3. Snapshots do seletor anterior com `licencaModalidade = lotacao_bage` migram as entradas para `licencaBage` e o resultado salvo para `licencaBageValor`, zerando os campos históricos correspondentes para evitar duplicação. Entradas Bagé já existentes prevalecem. O estado da GAACTA e os `result_rows` salvos são preservados. A migração é idempotente e os valores derivados continuam removidos na serialização de entradas.
4. Referência documental fornecida pelo responsável: a folha de outubro/2025 contém simultaneamente a rubrica da Resolução nº 366/2025 (R$ 7.706,53) e outra rotulada GAACTA (R$ 4.403,73). A base de R$ 33.027,99 reproduz os valores para 7 e 4 dias, respectivamente, com divisor 30. Essa compatibilidade numérica não identifica a segunda rubrica como licença da Resolução nº 376/2025; o responsável propôs essa hipótese, sem confirmação normativa. A folha de outubro/2026 reproduz Bagé em R$ 8.363,46 para 7 dias sobre R$ 35.843,41. Não se altera a vigência cadastrada da GAACTA por causa do rótulo de uma rubrica de 2025.
5. Validação: testes reproduzem os valores de referência de outubro/2025 e a soma independente dos créditos, preservando IR/PSS; a coexistência das três verbas em teste sintético demonstra isolamento técnico e não reconhece direito ao regime histórico fora da sua vigência. No navegador local, foram conferidas ativação simultânea, retirada e reinclusão isoladas, personalização exclusiva de Bagé e apresentação de três rubricas no resultado.

## Uso em bases personalizadas de créditos eventuais

Em **Personalizar cálculo**, 13º salário, férias, horas extras, adicional noturno, insalubridade, periculosidade e penosidade oferecem GAACTA, licença por cumulação de acervo e licença por lotação e residência em Bagé como parcelas separadas de simulação **apenas quando cada verba estiver disponível na configuração do órgão selecionado** (ou já tiver valor apurado em uma simulação salva). Cada opção começa desmarcada e usa o valor apurado pelo motor para a competência da folha. Uma verba sem valor apurado contribui com zero. A seleção é própria do card ou lançamento e fica gravada com os ajustes da base.

A seleção afeta a base do crédito simulado, que segue as incidências do próprio card. Exceção: no 13º da JMU e do CJF / Justiça Federal, a parte da GAACTA fica sem IR e previdência ([regras 11 e 12 do 13º](DECIMO_TERCEIRO.md)). Ela preserva o pagamento e as incidências da verba de origem e não representa reconhecimento de incidência legal. Diárias, substituição de função, GECC e indenização de transporte usam parâmetros próprios.

## Justiça do Trabalho

1. **TST, CSJT e Enamat:** [Resolução Administrativa TST nº 2.921/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/265606), 15% desde 01/06/2026, nos gabinetes e unidades do art. 2º. O [Ato nº 661/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/272995) não mudou o percentual: incluiu a verba no 13º, tratou dos afastamentos e revogou a exclusão de cedidos.
2. **TRTs:** [Resolução CSJT nº 458/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/272035), 15% desde 01/09/2026. CJ-4: só três por tribunal (art. 3º, parágrafo único). CJ sem vínculo efetivo ou de fora do Judiciário: 15% só sobre o CJ (art. 4º). Trabalho presencial exigido ([Ato CSJT nº 154/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/273657)). Essas três regras não valem para o TST.
3. **Junho a agosto de 2026:** o card avisa que a verba existia só no TST, no CSJT e na Enamat (`gaacta_rules.versions[].notice`).
4. **13º e férias:** entra no 13º e fica fora do terço (arts. 5º da Resolução nº 458 e 4º e 5º da nº 2.921). No 13º, a parte da GAACTA fica sem IR e previdência.
5. **Horas extras:** acúmulo permitido no TST e no CSJT ([Resolução Administrativa nº 2.940/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/267270)). A norma dos TRTs não trata do assunto. O card avisa.
6. **Textos:** vêm de `org_capabilities.specialCompensation` (`gaactaNotes`, `gaactaVacationNote`, `gaactaThirteenthNotes`) e de `overtime.gaactaCumulationNote`. Sem eles, valem os textos por perfil de `src/utils/gaactaTexts.ts`. Cada nota diz se vale para o TST ou para os TRTs.
7. **Servidor sem CJ:** os Atos CSJT [nº 151](https://juslaboris.tst.jus.br/handle/20.500.12178/273622) e [nº 153/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/273635) autorizam a verba, de 01/12/2026 a 31/05/2027, para dois a quatro servidores de folha por TRT. Fica fora do cálculo e entra como crédito avulso.

## Justiça Eleitoral

Base: [Resolução TSE nº 23.773/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=143), alterada pela [nº 23.785/2026](https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=230).

1. **Onde a pessoa trabalha.** O card pergunta "TRE", "TSE" ou, para CJ-3, "TSE, Assessor-Chefe de Gabinete" (`gaacta_rules.choices`, campo `gaactaLotacao`). Sem resposta, a verba fica em R$ 0,00.
2. **TREs:** 15% para CJ-1 a CJ-4, desde 01/08/2026.
3. **TSE:** 15% no CJ-1, 17% no CJ-2, 20% no CJ-3 e 22,5% no CJ-4 e no CJ-3 de Assessor-Chefe, desde 24/08/2026 (`versions[].percentages`).
4. **Agosto de 2026 no TSE:** o motor usa 15% no mês inteiro e avisa que os percentuais mudaram no dia 24.
5. **13º e férias:** entra no 13º, sem IR e previdência, e fica fora do terço (arts. 4º e 5º).
6. **Não vale** para carreira jurídica cedida à Justiça Eleitoral (art. 2º, parágrafo único) nem na licença para capacitação (art. 5º).

Órgão sem `choices` continua com percentual único e sem pergunta.

## TJDFT

Base: Resolução do Pleno nº 7/2026, com a nº 9/2026, com efeitos desde 01/04/2026.

1. **Quem recebe** (art. 2º). Também alcança servidor sem CJ. Com `gaacta_rules.openToAll`, o card abre para todos, a pessoa marca se recebe e a ajuda lista quem tem direito.
2. **Percentual** (art. 3º, § 1º). Até 10%, fixado por ato do Presidente, ainda não encontrado. Com `percentageEditable`, o card traz 10% e aceita menos (`gaactaPercentualInformado`, em pontos). O motor nunca passa do máximo.
3. **Cedido ao TJDFT** (art. 3º, § 4º). Com `cededFunctionOnly`, a base é só o CJ ou a FC, sem composição nem base manual.
4. **13º e férias.** Fica fora do terço (art. 4º). A resolução não trata do 13º: o motor não soma, e a pessoa pode marcar. Nesse caso, a parte fica sem IR e previdência.
5. **Licença compensatória de servidor**, de 10/2025 a 03/2026: desligada, por decisão do responsável pelo projeto em 28/12/2026.

Órgão sem essas três opções segue com GAACTA só para CJ e percentual fixo.

## STJ

Base: [Resolução STJ/GP nº 30/2026](https://bdjur.stj.jus.br/handle/2011/213601), com as nº 61, 69 e [81/2026](https://bdjur.stj.jus.br/handle/2011/218375).

1. **Percentual** (art. 3º). 15% para CJ-1 a CJ-4 desde 01/06/2026. Desde 24/08/2026: 15% no CJ-1, 17% no CJ-2, 20% no CJ-3 e 22,5% no CJ-4 e no CJ-3 que chefia gabinete ou é Assessor-Chefe Especial da Presidência.
2. **Agosto de 2026:** 15% no mês inteiro, com aviso.
3. **Pergunta só para o CJ-3**, e só desde setembro de 2026. Com uma única opção em vigor para a função, o motor a aplica e o card não pergunta (`resolveGaactaChoice`).
4. **Quem recebe** (art. 2º). Depende da unidade. O card lista as unidades e não bloqueia.
5. **Teto** (art. 3º, § 2º). Com `gaacta_rules.baseCeiling`, a base para no teto do funcionalismo de `constitutional_ceiling_reference`. Sem teto cadastrado, a verba fica pendente.
6. **13º e férias** (arts. 4º e 5º). Entra no 13º, sem IR e previdência, e fica fora do terço. A pessoa marca na composição.
7. **Licença compensatória de servidor**, de 07/2025 a 05/2026: desligada, por decisão do responsável pelo projeto em 28/12/2026.

## STF

Base: [Resolução nº 919/2026](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/W0XBOqABUnTwO_PpmEDp), em vigor desde 24/08/2026.

1. **Percentual** (art. 2º). 15% no CJ-1, 17% no CJ-2, 20% no CJ-3 e 22,5% no CJ-4 e no CJ-3 em chefia de gabinete. Pergunta só para o CJ-3.
2. **Agosto de 2026:** a norma não trata do mês parcial. O cálculo começa em setembro, e o card manda usar o valor do contracheque em agosto.
3. **Quem recebe** (art. 1º). CJ-1 a CJ-4 de qualquer unidade, inclusive cedidos.
4. **De fora da carreira do Judiciário** (art. 3º, II). Com `cededFunctionOnly`, a base é só o CJ.
5. **Teto** (art. 3º, § 1º). Com `gaacta_rules.valueCeiling`, a verba soma na remuneração e para no que falta para o teto. O card mostra o corte. Contam o vencimento, a GAJ, o CJ, o AQ, a GAE ou GAS, a VPNI, o ATS e as parcelas marcadas na base, mesmo quando a pessoa tira alguma das primeiras da base. Também contam a periculosidade, a insalubridade e a substituição do próprio mês, que ficam fora da base. Não contam o abono de permanência nem, por decisão do responsável pelo projeto em 29/12/2026, as horas extras e o adicional noturno: a norma não os trata, e o card avisa. Com base manual, vale o valor informado, mais essas três verbas. Sem teto cadastrado, a verba fica pendente.
6. **13º e férias** (arts. 4º e 5º). Entra no 13º, sem IR e previdência, e fica fora do terço. A pessoa marca na composição.
7. **Licença compensatória de servidor:** desligada. Nenhuma norma do STF foi encontrada.
