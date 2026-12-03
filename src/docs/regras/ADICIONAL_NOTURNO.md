# Adicional Noturno

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e [Horas extras](HORAS_EXTRAS.md).

## Adicional Noturno na Justiça Federal (Resolução CJF nº 4/2008, arts. 51 e 52)

1. **Habilitação data-driven:** a verba é controlada pela chave `adicional_noturno` em `org_config.configuration` (habilitada para `cjf` no PJU com `rate: 0.25`, `reduced_hour_minutes: 52.5`, `block_for_commissioned: true` e `apply_to_overtime: true`). Órgãos sem a chave ativa não exibem o card nem a seção noturna em Horas Extras.
2. **Serviço noturno ordinário (Art. 51, caput, §§ 1º e 3º):** o serviço prestado entre 22h de um dia e 5h do dia seguinte tem o valor-hora acrescido de **25%**, computando-se cada hora como **52 minutos e 30 segundos** (fator $60 / 52{,}5$), consideradas as frações de hora. Alcança inclusive servidores em sistema de revezamento (§ 3º).
3. **Entrada de horas:** por padrão, o usuário informa as **horas relógio** trabalhadas entre 22h e 5h e o motor converte automaticamente para horas computadas (ex.: 7h relógio = 8h computadas). O card oferece opção explícita caso o usuário já disponha das horas convertidas pelo RH.
4. **Base de cálculo e divisor:** utiliza a mesma composição configurável de remuneração da Hora Extra (vencimento, GAJ, AQ, GAE/GAS, abono de permanência e créditos dinâmicos selecionáveis — excluídos 1/3 de férias e 13º salário) dividida pelo divisor mensal da jornada (padrão 200h na JF, editável por instância).
5. **Serviço extraordinário noturno (Art. 51, § 2º):** integrado opcionalmente ao card de [Horas extras](HORAS_EXTRAS.md). O acréscimo de 25% incide **sobre** o valor da hora extraordinária (+50% ou +100%), com aplicação da hora noturna reduzida de 52m30s.
6. **Vedação a FC/CJ (Art. 52):** não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão (CJ) ou função comissionada (FC). No card próprio de Adicional Noturno ordinário, quando houver FC/CJ ativa, o motor zera o valor (`inelegivelPorFuncao: true`). Em Horas Extras (inclusive durante substituição de função), o motor sinaliza `noturnoBloqueadoPorFuncao: true` para exibir o alerta informativo do Art. 52 na interface, sem travar ou zerar o cálculo da hora extra noturna simulada.
7. **Incidências tributárias e previdenciárias:** o Adicional Noturno integra a base do Imposto de Renda (com opções de IR mensal, IR-EA/RRA ou exclusão de IR) e **não** incide PSS.
