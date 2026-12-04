# Adicional Noturno

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e [Horas extras](HORAS_EXTRAS.md).

## Adicional Noturno na Justiça Federal e na Justiça Militar da União

1. **Habilitação data-driven:** a verba é controlada pela chave `adicional_noturno` em `org_config.configuration` (habilitada no PJU para `cjf` com `rate: 0.25`, `reduced_hour_minutes: 52.5`, `block_for_commissioned: true` e `apply_to_overtime: true`; e para `jmu` com `rate: 0.25`, `reduced_hour_minutes: 52.5`, `block_for_commissioned: false` e `apply_to_overtime: true`). Órgãos sem a chave ativa não exibem o card nem a seção noturna em Horas Extras.
2. **Serviço noturno ordinário:**
   - **Justiça Federal (Resolução CJF nº 4/2008, art. 51, caput, §§ 1º e 3º):** o serviço prestado entre 22h de um dia e 5h do dia seguinte tem o valor-hora acrescido de **25%**, computando-se cada hora como **52 minutos e 30 segundos** (fator $60 / 52{,}5$), consideradas as frações de hora. Alcança inclusive servidores em sistema de revezamento (§ 3º).
   - **Justiça Militar da União (Ato Normativo STM nº 683/2023, art. 10, com redação dada pelo Ato Normativo nº 737/2024, c/c art. 75 da Lei nº 8.112/1990):** o trabalho exercido durante o período da noite (22h às 5h) é remunerado pelo adicional noturno de **25%**, com hora noturna reduzida de **52 minutos e 30 segundos** e cômputo de frações.
3. **Entrada de horas:** por padrão, o usuário informa as **horas relógio** trabalhadas entre 22h e 5h e o motor converte automaticamente para horas computadas (ex.: 7h relógio = 8h computadas). O card oferece opção explícita caso o usuário já disponha das horas convertidas pelo RH.
4. **Base de cálculo e divisor:** utiliza a mesma composição configurável de remuneração da Hora Extra (vencimento, GAJ, AQ, GAE/GAS, abono de permanência e créditos dinâmicos selecionáveis — excluídos 1/3 de férias e 13º salário) dividida pelo divisor mensal da jornada (padrão **200h** na JF e **175h** na JMU, editável por instância).
5. **Serviço extraordinário noturno (art. 75, parágrafo único, da Lei nº 8.112/1990; art. 51, § 2º, da Resolução CJF nº 4/2008; art. 10 do Ato Normativo STM nº 683/2023):** integrado opcionalmente ao card de [Horas extras](HORAS_EXTRAS.md). O acréscimo de 25% incide **sobre** o valor da hora extraordinária (+50% ou +100%), com aplicação da hora noturna reduzida de 52m30s.
6. **Vedação a FC/CJ:**
   - **Justiça Federal (Art. 52 da Resolução CJF nº 4/2008):** não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão (CJ) ou função comissionada (FC). Tanto no card próprio de Adicional Noturno ordinário (`inelegivelPorFuncao: true`) quanto em Horas Extras — inclusive durante substituição de função — (`noturnoBloqueadoPorFuncao: true`), o motor sinaliza a condição para exibir o alerta informativo do Art. 52 na interface, sem travar ou zerar o cálculo simulado.
   - **Justiça Militar da União:** não há vedação expressa para ocupantes de FC ou CJ (`block_for_commissioned: false`). O cálculo ordinário e a hora extra noturna ocorrem normalmente, sem alerta de vedação.
7. **Incidências tributárias e previdenciárias:** o Adicional Noturno integra a base do Imposto de Renda (com opções de IR mensal, IR-EA/RRA ou exclusão de IR) e **não** incide PSS.

A personalização da base oferece a [seleção individual de GAACTA e das duas licenças compensatórias para simulação](GAACTA_E_LICENCA_COMPENSATORIA.md#uso-em-bases-personalizadas-de-créditos-eventuais).
