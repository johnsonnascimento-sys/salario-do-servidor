# Diárias

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) para as regras comuns.

Quando a mudança afetar os dias elegíveis de diligência externa, consulte [Indenização de transporte](INDENIZACAO_DE_TRANSPORTE.md).

## Regras gerais

1. Em modo por datas, `data_fim >= data_inicio`.
2. Diarias devem aparecer separadas do bloco de holerite.
3. Adicional de embarque / deslocamento deve aparecer em linha propria com nomenclatura dinamica orientada pelo orgao (`embarkationLabel`).
4. Exibir total de diarias liquidas.
5. No PJU, os valores de diarias e adicionais sao data-driven e podem ser derivados percentualmente da diaria de Ministro do STF (Res. CNJ 73/2009) com regras e percentuais setoriais por ramo/orgao (Ato STM 799/2024, Res. CJF 340/2015, etc.).
6. No modo por datas, fins de semana sao deduzidos automaticamente por calendario, e feriados/pontos facultativos locais podem ser marcados interativamente pelo usuario para a viagem, evitando acoplamento a calendarios fixos de orgaos especificos.
7. Para servidores do PJU, disponibilizar opcao de viagem em assessoramento direto a magistrado com diaria a 80% do Ministro do STF (art. 6º, § 1º, da Res. CNJ 73/2009 c/c Res. CNJ 564/2024), mantendo a diaria comum no percentual regular do cargo/funcao (como CJ-4 a 60%).
8. Na JMU e na Justiça Federal, descontar das diárias o auxílio-transporte devido após a cota-parte, proporcionalmente aos dias de desconto e ao divisor configurado (art. 10, § 3º, do Ato Normativo STM nº 799/2024 e art. 9º da Resolução CJF nº 4/2008). Se o gasto informado for igual ou inferior à cota-parte em centavos, zerar o crédito e o débito do benefício. Quando configurado o meio desconto no retorno, o motor fornece seu valor ao detalhamento.

## Tela do card

1. O card tem uma tela só, na ordem da viagem: Viagem, adicional do órgão, O que foi fornecido a você, Situações especiais e Desconto dos auxílios. O total fica no fim, e a conta e as normas ficam em "Ver detalhamento do cálculo". Títulos, opções e total seguem os componentes e estilos dos demais cards. Não há "Personalizar cálculo": cada escolha aparece em um único lugar e vale na hora.
2. Lançamento novo começa pelas datas. "Não sei as datas" abre a quantidade de diárias com os dias úteis ao lado. Lançamento salvo por quantidade continua por quantidade.
3. Um campo de dias úteis serve para os dois auxílios. Ele se divide quando a pessoa pede ou quando os valores salvos são diferentes. Com diária e sem dias úteis, o card avisa que nenhum auxílio é descontado.
4. "O que foi fornecido a você" mostra só o que reduz a diária no órgão (`external_gloss`, e `abroad.external_gloss` no exterior), com o percentual.
5. Durante o recálculo, o valor anterior fica oculto. Se o motor recusar o cálculo, o card mostra o motivo.
6. `abroad.embarkation_notice` aparece junto do adicional. `abroad.discount_notice` indica dúvida da norma: os dias úteis no exterior só entram se a pessoa pedir.

## Regras de Diárias no Poder Judiciário da União (PJU)

> As regras gerais acima e o item de assessoramento abaixo preservam duas formulações existentes para a referência de 80%. A divergência está registrada para conferência normativa.

1. A referência máxima de valor é a diária de Ministro do Supremo Tribunal Federal (STF), conforme Resolução CNJ Nº 73/2009 e normas setoriais.
2. Escalonamento na Justiça Federal (Resolução CJF nº 340/2015, art. 10). A calculadora usa os valores nacionais nominais da tabela ativa em `dailies_rules.tariff_versions`, independentemente da competência da folha. A Portaria CJF nº 315/2026 vigora desde 10/06/2026 e fixa o limite nacional de R$ 1.165,27.
   - Membro do CJF: 100% da diária de Ministro do STF (R$ 1.545,53).
   - Membro de TRF (Desembargador Federal): 95% da diária de Ministro do STF (R$ 1.468,25).
   - Juiz Federal ou Juiz Federal Substituto: 95% da diária do membro do TRF (R$ 1.394,84).
   - Analista Judiciário ou Cargo em Comissão (CJ-1 a CJ-4): 55% da diária de Ministro do STF (R$ 850,04).
   - Técnico Judiciário: 45% da diária de Ministro do STF (R$ 695,49).
   - Função Comissionada (FC-1 a FC-6): só define a diária de quem vem de fora da carreira (45%, R$ 695,49). Na carreira vale o cargo efetivo: o analista com FC recebe R$ 850,04. A Portaria CJF nº 315/2026 não trata do acúmulo; a leitura foi adotada em 28/12/2026, com base em tabela de valores da Justiça Federal organizada só por cargo efetivo.
   - Auxiliar Judiciário: equipara-se ao Técnico Judiciário (45%, conforme art. 10, § 7º).
   - Benefício fornecido: só a hospedagem reduz a diária, à metade (art. 6º, II, "c"). Alimentação e transporte fornecidos não reduzem.
3. Escalonamento no Superior Tribunal Militar (Ato Normativo STM Nº 799/2024):
   - Ministro do STM: 100% da diária de Ministro do STF (R$ 1.466,95).
   - Juiz Federal da JMU / Diretor-Geral e Secretário-Geral: 95% do Ministro do STM (R$ 1.393,60).
   - Demais Cargos em Comissão: 60% do Ministro do STM (R$ 880,17).
   - Analista Judiciário: 55% do Ministro do STM (R$ 806,82).
   - Técnico Judiciário: 45% do Ministro do STM (R$ 660,13).
4. Assessoramento direto ou segurança a magistrado (art. 6º, § 4º da Resolução CNJ Nº 73/2009, art. 10, § 3º da Resolução CJF Nº 340/2015 e art. 9º do Ato Normativo STM Nº 799/2024):
   - O servidor que se afastar em assistência direta a magistrado faz jus a diária correspondente a **80% do valor da diária atribuído à autoridade assistida**.
   - As opções de autoridades assistidas e suas fundamentações são estritamente segregadas por ramo judiciário:
     - **Na Justiça Militar da União (JMU / STM)**:
       - Ministro do STM (100% STF) -> 80% de R$ 1.466,95 = **R$ 1.173,56**.
       - Juiz Federal da JMU / Substituto (95% do STM) -> 80% de R$ 1.393,60 = **R$ 1.114,88**.
       - Não exibir opções da Justiça Federal (como Desembargador de TRF ou Membro do CJF).
     - **Na Justiça Federal (CJF e TRFs)**:
       - Desembargador Federal / Membro de TRF (95% STF) -> 80% de R$ 1.468,25 = **R$ 1.174,60**.
       - Juiz Federal / Substituto (95% do TRF) -> 80% de R$ 1.394,84 = **R$ 1.115,87**.
       - Ministro / Membro do CJF (100% STF) -> 80% de R$ 1.545,53 = **R$ 1.236,42**.
       - Não exibir opções da JMU (como Ministro do STM).
   - A opção não se aplica a magistrados em deslocamento institucional.
    - **Acompanhamento de autoridade em tempo integral e hospedagem no mesmo local** (art. 9º, § 1º do Ato Normativo STM Nº 799/2024 e art. 6º, § 5º da Resolução CNJ Nº 73/2009):
      - O servidor que prestar assistência com exigência de acompanhamento em tempo integral e hospedagem no mesmo local faz jus a diária correspondente a **90% do valor da diária atribuído à autoridade assistida**.
      - **Na Justiça Militar da União (JMU / STM)**:
        - Ministro do STM (100% STF) -> 90% de R$ 1.466,95 = **R$ 1.320,26**.
        - Juiz Federal da JMU / Substituto (95% do STM) -> 90% de R$ 1.393,60 = **R$ 1.254,24**.
      - **Na Justiça Federal (CJF e TRFs)**:
        - Desembargador Federal / Membro de TRF (95% STF) -> 90% de R$ 1.468,25 = **R$ 1.321,43**.
        - Juiz Federal / Substituto (95% do TRF) -> 90% de R$ 1.394,84 = **R$ 1.255,36**.
        - Ministro / Membro do CJF (100% STF) -> 90% de R$ 1.545,53 = **R$ 1.390,98**.
   - Os dois percentuais vêm de `dailies_rules.derived_from_minister` (`assistance_percentage` e `full_time_accompaniment_percentage`): do poder no PJU e no MPU, com ajuste do órgão quando houver. Sem o cadastro, a diária de assessoramento fica pendente.
5. Adicional de Transporte / Embarque no PJU:
   - **Na Justiça Militar da União (JMU / STM - Ato Normativo STM Nº 799/2024, art. 8º):** Denominado "Adicional de embarque e desembarque", correspondente a 40% da diária de Ministro do STM para ida e volta (R$ 586,78) e 20% para ida ou volta (R$ 293,39).
   - **Na Justiça Federal (CJF e TRFs, Resolução CJF nº 340/2015, art. 17 e Anexo / art. 19):** O “Adicional de transporte” cobre as despesas de deslocamento até os locais de embarque e desembarque. O valor do percurso integral é o nominal da Portaria CJF nº 315/2026, **R$ 680,00**.
     - Conforme o Anexo da Res. CJF 340/2015 ("Uso de Veículo Oficial") e art. 17, § 2º, a viagem padrão é dividida em **4 trechos autônomos de 25% cada**:
       1. Afastamento: residência ou trabalho até o local de embarque (25%);
       2. Afastamento: local de desembarque até o trabalho ou hospedagem (25%);
       3. Retorno: trabalho ou hospedagem até o local de embarque (25%);
       4. Retorno: local de desembarque até a residência ou trabalho (25%).
     - O adicional não é devido nos trechos realizados com utilização de veículo oficial. A calculadora permite selecionar cada trecho sem veículo oficial e aplica a proporção correspondente sobre o valor nominal configurado.

6. Equipe de Trabalho no PJU (art. 8º do Ato Normativo STM Nº 799/2024, art. 10, § 1º da Resolução CJF Nº 340/2015 e art. 6º, § 2º da Resolução CNJ Nº 73/2009):
   - Os servidores que se afastarem em equipe de trabalho recebem diárias em valores equivalentes, correspondentes ao **maior valor da diária atribuído entre os servidores membros da equipe**.
   - **Na Justiça Militar da União (JMU / STM - art. 8º do Ato Normativo STM Nº 799/2024)**:
     - Se um Técnico Judiciário (45% STM = R$ 660,13) se deslocar em equipe com um Analista Judiciário (55% STM = R$ 806,82), recebe a diária de Analista (**R$ 806,82**).
     - Se o Técnico Judiciário se deslocar com um ocupante de Cargo em Comissão (CJ-1 a CJ-4, 60% STM = R$ 880,17), recebe a diária de CJ (**R$ 880,17**).
     - Se um Analista Judiciário se deslocar com ocupante de CJ, recebe a diária de CJ (**R$ 880,17**).
     - O servidor nunca recebe valor inferior ao do seu próprio cargo/função (`Math.max(regularRate, teamRate)`).
   - **Na Justiça Federal (CJF e TRFs - art. 10, § 1º da Resolução CJF Nº 340/2015 c/c art. 6º, § 2º da Resolução CNJ Nº 73/2009)**:
     - Se um Técnico Judiciário (R$ 695,49) se deslocar em equipe com um Analista Judiciário ou com um ocupante de Cargo em Comissão (CJ-1 a CJ-4), recebe a diária correspondente (**R$ 850,04**).
     - Se um Analista Judiciário se deslocar com ocupante de CJ, mantém a diária de 55% (**R$ 850,04**).
     - Se um Auxiliar Judiciário se deslocar com Técnico, recebe a diária de Técnico (**R$ 695,49**).
     - O servidor nunca recebe valor inferior ao do seu próprio cargo/função (`Math.max(regularRate, teamRate)`).
   - A opção não se aplica a magistrados em deslocamento institucional.

## Regras de Diárias e Veículo Próprio no Ministério Público da União (MPU)

Disciplinadas pela [Portaria PGR/MPU nº 41/2014 consolidada](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/0257da95-b657-4206-83ab-91e845c0e17a/content) (com atualizações até a **Portaria PGR/MPU nº 28/2025** e a **Portaria PGR/MPU nº 93/2026**):

1. **Valores nominais vigentes no território nacional (Anexo I — Portaria nº 28/2025):**
   - PGR / Procuradores-Gerais de Ramo / Subprocuradores-Gerais: `100%` da diária do Ministro do STF (`R$ 1.545,53`, equivalente a `1/30` de `R$ 46.366,19`).
   - Secretário-Geral, Diretor-Geral, Chefe de Gabinete, Membro Auxiliar, **CC-5 a CC-7 e CNE** e Procurador Regional: `95%` da diária do PGR (`R$ 1.468,25`).
   - Procurador da República / do Trabalho / Promotor: `90,25%` da diária do PGR (`R$ 1.394,84`).
   - **Analista do MPU / CC-1 a CC-4** / Colaborador Nível Superior: **`R$ 763,60`**.
   - **Técnico do MPU / FC-1 a FC-3** / Colaborador Nível Médio: **`R$ 624,76`**.
2. **Limite unitário nacional para servidores (art. 6º, § 7º — Portaria nº 28/2025).** O motor aplica **`R$ 1.085,00`** a cada dia, incluindo o adicional de trecho no dia correspondente. Para ida e volta no mesmo dia, a soma dos dois trechos entra no mesmo limite. Um lançamento salvo com trecho único sem indicação de sentido pede essa informação quando o resultado depende dela.
3. **Indenização adicional por trecho na origem (art. 1º, § 1º, e Anexo I — Portaria nº 28/2025):** `15%` da diária do PGR por trecho quando não fornecido transporte pela Administração (`R$ 231,83` ida ou volta; `R$ 463,66` ida e volta).
4. **Assessoramento técnico a membro (art. 7º e Anexo I — Portaria nº 28/2025):**
   - **Assessoramento técnico direto (60%):** `60%` da diária do membro assessorado (PGR/Subprocurador, Procurador Regional ou Procurador da República), limitado ao teto nacional de `R$ 1.085,00`.
   - **Assessoramento técnico especial (80%):** exigência de acompanhamento em tempo integral e hospedagem em mesmo local de alto custo, `80%` da diária do membro assessorado, também limitado a `R$ 1.085,00`.
5. **Equipe de trabalho, meia diária e glosa (art. 6º, §§ 1º e 4º):** Em equipe de trabalho, aplica-se o maior valor entre os servidores integrantes; o dia de retorno à sede e deslocamentos sem pernoite têm meia diária (`50%`); hospedagem custeada pela União reduz a diária em `50%`.
6. **Descontos obrigatórios (art. 6º, § 2º).** O motor aplica o desconto proporcional dos auxílios devidos (divisor `22`). No lançamento por datas, exclui fins de semana e feriados informados. No lançamento por quantidade, informe os dias úteis de desconto para cada auxílio. O perfil do MPU aplica a regra mesmo em holerites salvos com os controles de desconto desmarcados. Se o auxílio-transporte foi calculado pelos dias de deslocamento presencial, o valor já exclui os dias de viagem sem deslocamento elegível.
7. **Deslocamento em veículo próprio.** O art. 6º, § 3º, o art. 15, §§ 1º e 2º, e o Anexo I preveem **`R$ 1,53/km`**, limitados a **`1.000 km` por viagem**, contando ida e volta na rota rodoviária de menor percurso. Informe se há voo regular na sede. Se houver, informe os dois custos totais documentados para a mesma viagem, incluindo a indenização no custo rodoviário. A simulação exige que o custo em veículo próprio seja igual ou inferior ao do transporte aéreo. A indenização fica no bloco de Diárias e é isenta de IR, PSS/INSS e Funpresp. Teto remuneratório, corte do § 7º, glosa e descontos de auxílios ficam fora dessa parcela.

**Sem o cadastro:** se faltarem a diária de Ministro (ou do PGR), o percentual da autoridade assistida ou o divisor do desconto dos auxílios, o motor avisa que as diárias estão pendentes. O código não presume valores.

## Regras de Diárias na Justiça do Trabalho

Base: [Resolução CSJT nº 124/2013](https://juslaboris.tst.jus.br/handle/20.500.12178/29159). Valores em `org_config(tst).dailies_rules`.

1. **Valor.** Percentual da diária de Ministro do STF (R$ 1.545,53): desembargador 95%, juiz 90%, analista e CJ 55%, técnico e auxiliar 45%. A FC não muda a diária de quem tem cargo do Judiciário; quem é de fora e ocupa FC recebe 45% (`commission_rules.dailies_fc`). Adicional de deslocamento: 80% da diária básica de analista.
2. **Reduções marcadas pela pessoa** (`rate_reductions`): destino no país que não é sede de TRT, 80%; mais de 7 dias na mesma localidade e finalidade, 60%, só para servidor. As duas se multiplicam. O adicional não muda. Nenhuma se aplica a valor diário documentado.
3. **Limite por dia** (`ldo_cap.after_discounts_by_day`, art. 25-A). O motor soma a diária do dia e a parte do adicional, tira os descontos dos auxílios e compara com R$ 1.153,37. A meia diária usa metade do limite. O corte é a soma dos excessos (`src/utils/dailiesDayCap.ts`). Sem essa chave, os outros órgãos mantêm o cálculo anterior.
4. **Hospedagem fornecida** reduz o dia à metade. O dia que já tem meia diária não cai de novo.
5. **Lançamento por quantidade.** Os dias de desconto ocupam os primeiros dias da viagem. O lançamento por datas usa os dias úteis reais.
6. **Autoridade assistida** com `rateKey` usa a diária da tabela do órgão.
7. **Fora do cálculo, com aviso:** tabela do TST ([Ato GDGSET.GP nº 400/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/268126)) e valores menores que o TRT fixe dentro da própria região (art. 6º, § 2º).

## Regras de Diárias na Justiça Eleitoral

Base: [Resolução TSE nº 23.323/2010](https://www.tse.jus.br/legislacao/compilada/res/2010/resolucao-no-23-323-de-19-de-agosto-de-2010) e [Portaria TSE nº 392/2026](https://www.tse.jus.br/legislacao/compilada/prt/2026/portaria-no-392-de-1o-de-julho-de-2026). Valores em `org_config(tse).dailies_rules`.

1. **Valor único.** Todo servidor recebe R$ 927,31, com ou sem CJ ou FC. Por isso a opção "Equipe de trabalho" não aparece (`org_capabilities.dailies.teamRate: false`).
2. **Cidade de até 200 mil habitantes.** R$ 741,84. A tabela própria fica em `rate_reductions[].rates`, porque 80% de R$ 927,31 dá um centavo a mais. O adicional é R$ 593,47, pela conta do TRE-AP, com aviso.
3. **Adicional de deslocamento.** 80% da diária de nível superior, R$ 741,85, só em trecho nacional.
4. **Limite da LDO** (`ldo_cap.additional_up_to_limit`). Uma diária cheia mais o adicional para em R$ 1.153,37, antes do desconto dos auxílios. O adicional pago fica em R$ 226,06, ou R$ 411,53 em cidade menor. Não depende do sentido nem da duração. O card mostra o valor pago e o valor sem o limite.
5. **Metade da diária** (art. 14). Sem pernoite, na volta ou com hospedagem fornecida. Alimentação e transporte não reduzem. O dia que já tem meia diária não cai de novo.
6. **Desconto dos auxílios** (art. 15). Por dia útil, com divisor 22 e desconto inteiro na volta, como fazem o TSE, o TRE-BA e o TRE-RN.
7. **Autoridade assistida** (art. 12). 80% da diária de ministro do TSE ou membro de TRE. Não há percentual maior em tempo integral (`full_time_accompaniment_percentage: 0` esconde a opção).
8. **Fora do cálculo, com aviso:** mais 40% por destino a mais (art. 16, § 1º). A pessoa usa um crédito avulso.
9. **Prova.** `tests/electoralCourtCalculator.test.ts` repete pagamentos publicados pelo TSE em 2026, com diferença de até 2 centavos.

## Regras de Diárias no TJDFT

Base: [Portaria GPR nº 2.452/2019](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2019/portaria-gpr-2452-de-20-12-2019) e alterações. Valores em `org_config(tjdft).dailies_rules`.

1. **Valores.** Sobre a diária de desembargador, R$ 1.394,85: 55% para analista e CJ (R$ 767,17) e 45% para técnico, auxiliar e FC (R$ 627,68).
2. **Adicional de locomoção** (art. 14). R$ 613,73, uma vez por viagem de ida e volta. A norma não prevê valor para um só trecho: com `embarkation_additional.metade: 0`, a opção não aparece.
3. **Limite da LDO** (`ldo_cap.after_discounts_total`). Diárias mais adicional, menos os auxílios, param em R$ 1.153,71 × número de diárias. Na meia diária isolada, o limite é a metade.
4. **Metade da diária** (art. 11). Sem pernoite, na volta ou com hospedagem fornecida. O dia que já tem meia diária não cai de novo.
5. **Desconto dos auxílios** (art. 18). Por dia útil, com divisor 22 e meio desconto na volta. O desconto da indenização de transporte fica como aviso.
6. **Autoridade assistida** (art. 20). 90% da diária de desembargador ou de juiz.
7. **Veículo próprio** (art. 26). R$ 1,03 por km. O limite pelo custo das passagens fica como aviso.
8. **Vigência.** Os valores aparecem nos pagamentos desde 27/10/2026. Antes, a base e o limite eram menores, e o ato da mudança não foi encontrado.
9. **Prova.** A regra fechou com 89 dos 91 pagamentos publicados em 2025 e 2026. `tests/tjdftCalculator.test.ts` guarda os casos principais.

## Regras de Diárias no STJ

Base: [Resolução STJ nº 1/2015](https://bdjur.stj.jus.br/handle/2011/85892) e [Portaria STJ/GDG nº 358/2025](https://bdjur.stj.jus.br/handle/2011/201018). Valores em `org_config(stj).dailies_rules`.

1. **Valor único.** R$ 927,32 para todo servidor, com ou sem CJ ou FC. Por isso "Equipe de trabalho" não aparece.
2. **Adicional de deslocamento** (art. 10). R$ 102,00, uma vez por viagem de ida e volta, só em viagem nacional.
3. **Limite da LDO** (`ldo_cap.after_discounts_total`). Diárias mais adicional, menos os auxílios, param em R$ 1.153,37 × número de diárias. O valor vem dos pagamentos: falta o ato do STJ.
4. **Metade da diária** (art. 9º). Sem pernoite, na volta ou com hospedagem paga por outro órgão.
5. **Desconto dos auxílios** (art. 16). Por dia útil, com divisor 22 e desconto inteiro na volta.
6. **Autoridade assistida** (art. 5º). 80% da diária de ministro ou de juiz auxiliar ou instrutor, ou 90% em tempo integral.
7. **Evento de mais de 45 dias** (art. 7º). 60% da diária.
8. **Exterior** (art. 13). Máximo de cinco diárias, ou sete na Ásia: aviso, sem bloqueio.
9. **Prova.** A regra fechou com 214 dos 218 pagamentos nacionais conferidos, de oito meses de 2026. `tests/stjCalculator.test.ts` guarda casos sem dados pessoais.

## Regras de Diárias no STF

Base: [IN nº 291/2024, consolidada](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/consolidado/3324), com os valores da [nº 314/2025](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/irX-_5QBMi2vwso7QAPI). Valores em `org_config(stf).dailies_rules`.

1. **Valor único.** R$ 1.081,87 para todo servidor, com ou sem CJ ou FC. O diretor-geral, o secretário-geral da Presidência e o chefe de gabinete da Presidência recebem R$ 1.468,25: só aviso, sem opção no card.
2. **Adicional de embarque e desembarque** (art. 16, § 6º). R$ 95,00 por cidade de destino, só em viagem nacional. Com `embarkation_per_city`, o card pergunta as cidades de destino, com 1 já preenchido.
3. **Limite da LDO** (art. 15, parágrafo único). Diárias mais adicional, menos os auxílios, param em limite × número de diárias. São R$ 1.164,45 desde 02/2026 e R$ 1.116,82 antes (`ldo_cap.earlier_limits`), conforme o mês da folha. Os valores vêm dos pagamentos: falta o ato do STF.
4. **Quem acompanha ministro** (art. 17). 80% da diária dele, ou 90% em tempo integral, com os centavos cortados (`truncate_cents`). Com `ldo_cap.assisted_by_day`, cada dia, já sem os auxílios e sem o adicional, para no limite antes da soma.
5. **Metade da diária** (art. 16, § 1º). Sem pernoite, na volta ou com hospedagem paga pelo STF ou por outro órgão.
6. **Desconto dos auxílios** (art. 24). Por dia útil, com divisor 22 e desconto inteiro na meia diária.
7. **Evento nacional de mais de 30 dias** (art. 18). 60% da diária.
8. **Exterior** (arts. 27 e 28). Diária inteira do dia da partida ao dia da volta. O desconto de alimentação só entra se a pessoa informar os dias úteis.
9. **Prova.** De 1.921 pagamentos nacionais, 1.619 fecham com uma diária só na viagem. `tests/stfCalculator.test.ts` guarda casos sem dados pessoais.

## Viagem internacional

A pessoa escolhe **Nacional** ou **Internacional** no card. A opção só aparece quando o órgão tem `dailies_rules.abroad` em `org_config`: JMU, Justiça Federal, Justiça do Trabalho, Justiça Eleitoral, TJDFT, STJ, STF e MPU. A Regra geral do PJU não tem.

| Órgão | Norma | Analista | Técnico | CJ / CC | Adicional |
| --- | --- | --- | --- | --- | --- |
| JMU | Ato Normativo STM nº 799/2024, art. 11 e Anexo II | US$ 527,67 | US$ 431,73 | US$ 575,64 | US$ 383,76 (ida e volta) |
| Justiça Federal | Resolução CJF nº 340/2015, arts. 7º a 9º, e Portaria CJF nº 315/2026 | US$ 527,67 | US$ 431,73 | US$ 527,67 | R$ 680,00, em reais |
| Justiça do Trabalho | Resolução CSJT nº 124/2013, arts. 17 a 20 e Anexo I | US$ 527,67 | US$ 431,73 | US$ 527,67 | Só em viagem nacional (art. 3º) |
| Justiça Eleitoral | Resolução TSE nº 23.323/2010, arts. 6º a 8º, e Portaria TSE nº 392/2026 | US$ 575,64 | US$ 575,64 | US$ 575,64 | Só em trecho nacional (art. 16) |
| TJDFT | Portaria GPR nº 2.452/2019, arts. 22 e 23 e Anexo | US$ 400,00 | US$ 327,00 | US$ 400,00 | Não foi pago nas viagens publicadas |
| STJ | Resolução STJ nº 1/2015, art. 13, e Portaria STJ/GDG nº 358/2025 | US$ 575,64 | US$ 575,64 | US$ 575,64 | Só em viagem nacional (art. 10) |
| STF | IN STF nº 291/2024, arts. 27 e 28, e nº 314/2025 | US$ 671,58 | US$ 671,58 | US$ 671,58 | Só em viagem nacional (art. 16, § 6º) |
| MPU | Portaria PGR/MPU nº 41/2014, arts. 17 a 19 e Anexo I | US$ 527,67 | US$ 431,73 | CC-1 a CC-4: US$ 527,67; CC-5 em diante: US$ 911,43 | Fora do cálculo, com aviso |

1. **Origem dos valores.** JMU e Justiça Federal têm tabela publicada em dólar. Nos TRTs e no MPU, o valor é o percentual da norma sobre a diária de Ministro do STF no exterior, US$ 959,40.
2. **Dias.** São lançados por quantidade, inteiros, sem meia diária na volta. Na JMU, contam as datas do evento (art. 11, §§ 1º e 2º).
3. **Câmbio.** A pessoa informa a cotação. Sem ela, o card mostra só o dólar e nada entra em reais.
4. **Dias no Brasil.** O pernoite em território nacional, na ida ou na volta, é lançado à parte e segue a regra nacional, sem o adicional.
5. **Limite da LDO.** Não reduz os dias no exterior. O limite é da diária nacional (Portaria CJF nº 315/2026, art. 1º, parágrafo único, e Portaria PGR/MPU nº 41/2014, art. 6º, § 7º). Na JMU, a coluna do limite só existe no Anexo I. Nos dias no Brasil, o limite continua valendo.
6. **Descontos dos auxílios.** A pessoa informa os dias úteis no exterior. O Ato do STM só prevê o desconto ao tratar da diária nacional, e o card avisa. No TJDFT, os pagamentos publicados não têm esse desconto: `abroad.benefit_discounts: false` tira a pergunta.
7. **Benefícios fornecidos.** JMU: 55%, 25% e 20%. Justiça Federal, do Trabalho, Eleitoral, TJDFT, STJ e STF: hospedagem reduz à metade. MPU: hospedagem ou alimentação reduz à metade, sem somar as duas.
8. **Reduções.** Nos TRTs, a de mais de 7 dias vale no exterior; a de destino no país, não.
9. **Quem vem de fora da carreira com FC** usa o valor da função na tabela. Se a norma não traz esse valor, como na JMU, o motor avisa que as diárias estão pendentes.
10. **Pendência do MPU.** A Portaria não diz se os 15% por trecho são calculados em dólar ou em reais na viagem ao exterior.
