# Insalubridade

As regras comuns estão em [PROJECT_RULES.md](../../../PROJECT_RULES.md).

## Enquadramento e base

O card recebe um grau de insalubridade ou a modalidade de trabalhos com raios X ou substâncias radioativas reconhecida pelo órgão. A calculadora usa a informação do laudo ou do ato. A escolha entre insalubridade e periculosidade cabe ao servidor conforme o art. 68, § 1º, da [Lei nº 8.112/1990](https://www.planalto.gov.br/ccivil_03/leis/l8112cons.htm). O motor bloqueia lançamentos manuais identificáveis que duplicam a parcela ou acumulam insalubridade e periculosidade.

O card de [Periculosidade](PERICULOSIDADE.md) usa a mesma coleção de lançamentos. Quando há um grau de insalubridade para a mesma competência da periculosidade, a apuração fica pendente até o servidor manter o adicional escolhido.

O art. 12, I e §§ 1º a 3º, da [Lei nº 8.270/1991](https://www.planalto.gov.br/ccivil_03/leis/l8270.htm) define os graus mínimo, médio e máximo de insalubridade em 5%, 10% e 20%, a gratificação por trabalhos com raios X ou substâncias radioativas em 10% e o adicional de irradiação ionizante ([Decreto nº 877/1993](https://www.planalto.gov.br/ccivil_03/decreto/1990-1994/d0877.htm)) em 5%, 10% e 20%, sobre o vencimento básico do cargo efetivo. O motor lê a tabela de `global_config.occupational_pay` por competência.

No **MPU**, o simulador mantém pendente a combinação de modalidades de **insalubridade**, **periculosidade**, **irradiação ionizante** (habilitada por `org_capabilities.occupationalPay.ionizingRadiationEnabled`) e **trabalhos com raios X** na mesma competência de origem (`org_capabilities.occupationalPay.inaccumulableOccupationalModalities: true`). O art. 68, § 1º, da Lei nº 8.112/1990 exige a opção entre insalubridade e periculosidade. A combinação de irradiação ionizante e raios X exige análise do ato de concessão, pois há [precedente do STJ](https://processo.stj.jus.br/SCON/GetInteiroTeorDoAcordao?dt_publicacao=20%2F02%2F2018&num_registro=201502339440) que admite as duas verbas quando os respectivos requisitos são atendidos. Os adicionais sujeitam-se ao teto remuneratório conforme o art. 4º da [Resolução CNMP nº 10/2006](https://www.cnmp.mp.br/atos-e-normas/norma/317/) (`power_config.occupational_ceiling`).

O seletor permite incluir vários cartões independentes, como em Horas Extras. Cada cartão corresponde a um lançamento completo e tem modalidade, tributação e competências de origem próprias. Competências repetidas em cartões diferentes contam uma só vez para o número de meses do RRA, conforme a regra de [IR-EA/RRA](IR_RRA.md), mas cada cartão representa o valor integral informado para aquele mês. O motor soma os créditos mensais, calcula IR e contribuição ao RGPS sobre as bases agregadas e distribui os valores em centavos entre os lançamentos. No piloto do teto, lançamentos ocupacionais da mesma competência e código são somados.

Na Justiça Federal, os arts. 32 a 41 da [Resolução CJF nº 4/2008](https://www.cjf.jus.br/publico/biblioteca/Res%20004-2008.pdf) aplicam o vencimento básico do cargo efetivo mesmo com FC/CJ, limitam o vencimento básico de origem de requisitado ao Analista C13 e usam o próprio C13 para comissionado sem vínculo. A referência original C15 é enquadrada no C13 pelo Anexo V da Lei nº 11.416/2006. A regra do CJF e a série do vencimento do Analista C13 ficam em `power_config`. O art. 41 trata da não incorporação da insalubridade e periculosidade aos proventos. A Resolução nº 988/2026 alterou a regra de perícia do art. 39, § 2º.

Para servidor de carreira, em qualquer órgão, a base é obtida dos Dados Básicos pelo cargo, padrão e competência selecionados; o card apenas a exibe e não oferece campo manual. Se a tabela não fornecer uma base positiva, a apuração fica pendente até corrigir os Dados Básicos. Na Justiça Federal, para comissionado sem vínculo, a referência C13 é aplicada pelo motor; para requisitado, o vencimento básico de origem é obtido dos Dados Básicos do vínculo e limitado pelo C13.

Em **Personalizar cálculo**, só o vencimento vem marcado. A função e o AQ, quando marcados, usam a tabela do período da folha, inclusive o AQ em múltiplos do valor de referência. Para vínculo sem carreira no órgão, a função é a retribuição apurada para a opção informada e o AQ não entra. O mesmo vale para [Periculosidade](PERICULOSIDADE.md) e [Penosidade](PENOSIDADE.md).

A cobertura inicial começa em 02/2025. A série salarial muda em 07/2026, conforme o Anexo I da Lei nº 15.293/2025. Vigência legal e cobertura do simulador são registradas separadamente. Lacuna, sobreposição ou regra que cobre só parte do mês deixa a apuração pendente.

## Incidências e memória

A atribuição do IR mensal no holerite segue o [critério compartilhado com a GECC](GECC.md#tributação-na-jmu-e-no-cjf).

O IR é mensal por padrão. O ajuste permite exclusão documentada e RRA, pelo art. 12-A da Lei nº 7.713/1988. Ao selecionar RRA, a interface apresenta a lista de competências de origem; use **Adicionar competência** para incluir cada mês integral reconhecido na origem. O motor resolve percentual e base por mês e soma os subtotais arredondados. A escolha do regime preserva o bruto. Para valores de um mesmo crédito que combinem exercícios anteriores e o próprio ano ou remunerações de origem distintas, a entrada atual exige apuração separada.

A parcela fica fora do PSS. Em **Configurar Funpresp**, o participante pode marcar **Incluir na base da Funpresp** para somar o adicional mensal integral à base compartilhada, seguindo o mesmo layout simplificado da VPNI e da Periculosidade, ou confirmar que não houve opção de inclusão. Retroativo com contribuição ao RGPS fica pendente. Exclusivo CJ integra a parcela ao INSS mensal. No requisitado vinculado ao RGPS o servidor confirma que o desconto documentado da folha já considera a parcela, seguindo o fluxo do perfil existente.

Férias podem ser calculadas na mesma folha sem confirmação no card de Insalubridade. Quando o demonstrativo incluir a parcela na base de férias, use **Outras parcelas** na [personalização de férias](FERIAS.md) para reproduzir a remuneração de referência.

Quando houver recebimento de 13º, o card de Insalubridade (inclusive raios X) permite confirmar, por lançamento, que a parcela fica fora da composição. A confirmação vale para o órgão, a competência e a modalidade informados. A inclusão automática do adicional na referência do 13º permanece sem cobertura. Um 13º configurado sem parcelas selecionadas fica fora dessa conferência.

No piloto de [abate-teto](TETO_REMUNERATORIO.md), o crédito da competência entra na base mensal, segundo o art. 2º, I e art. 4º, § 1º, da Resolução CNJ nº 14/2006. Excesso com incidências distintas permanece pendente. Fora do piloto, a parcela da competência exige conferência quando o total dos créditos correntes pode ultrapassar o teto. A apuração automática do teto não cobre os meses retroativos.

Holerite, PDF e Excel apresentam cada lançamento e guardam sua memória por competência. Snapshots antigos com um único adicional são migrados para um cartão sem alterar seus dados.

A personalização da base oferece a [seleção individual de GAACTA e das duas licenças compensatórias para simulação](GAACTA_E_LICENCA_COMPENSATORIA.md#uso-em-bases-personalizadas-de-créditos-eventuais).

## TJDFT

[Portaria GPR nº 1.783/2014](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2014/portaria-gpr-1783-de-30-10-2014), art. 8º: 5%, 10% ou 20%, e 10% para raios X. O cedido usa o vencimento de origem, até o C13 de analista. É a mesma regra da Justiça Federal, ligada por `org_capabilities.occupationalPay.usesCjfCommissionReference`.

## STJ

[Instrução Normativa STJ/GP nº 6/2026](https://bdjur.stj.jus.br/handle/2011/215018), art. 9º: 5%, 10% ou 20%, e 10% para raios X. O cedido usa o vencimento de origem, até o C13 de analista (`org_capabilities.occupationalPay.usesCjfCommissionReference`).

## STF

[IN nº 306/2024](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/ULUJoJIBMi2vwso7IQPE), art. 7º: 5%, 10% ou 20%, e 10% para raios X. O cedido usa o vencimento de origem inteiro, **sem** o limite do C13 (`org_capabilities.occupationalPay.externalBaseWithoutLimit`). O CJ sem vínculo usa o C13 de analista. No trabalho híbrido, o adicional é proporcional às horas presenciais (art. 3º, §§ 4º e 5º): a calculadora mostra o valor inteiro e o card avisa (`org_capabilities.occupationalPay.notice`).
