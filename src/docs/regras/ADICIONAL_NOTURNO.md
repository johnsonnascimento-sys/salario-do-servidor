# Adicional Noturno

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e [Horas extras](HORAS_EXTRAS.md).

## Adicional Noturno na Justiça Federal, na Justiça Militar da União e no MPU

1. **Habilitação data-driven:** a verba é controlada pela chave `adicional_noturno` em `org_config.configuration` (habilitada no PJU para `cjf` com `rate: 0.25`, `reduced_hour_minutes: 52.5`, `block_for_commissioned: true` e `apply_to_overtime: true`; para `jmu` com `rate: 0.25`, `reduced_hour_minutes: 52.5`, `block_for_commissioned: false` e `apply_to_overtime: true`; e no `mpu` com `rate: 0.25`, `reduced_hour_minutes: 52.5`, `block_for_commissioned: true` e `apply_to_overtime: true`). Órgãos sem a chave ativa não exibem o card nem a seção noturna em Horas Extras.
2. **Serviço noturno ordinário:**
   - **Justiça Federal (Resolução CJF nº 4/2008, art. 51, caput, §§ 1º e 3º):** o serviço prestado entre 22h de um dia e 5h do dia seguinte tem o valor-hora acrescido de **25%**, computando-se cada hora como **52 minutos e 30 segundos** (fator $60 / 52{,}5$), consideradas as frações de hora. Alcança inclusive servidores em sistema de revezamento (§ 3º).
   - **Justiça Militar da União (Ato Normativo STM nº 683/2023, art. 10, com redação dada pelo Ato Normativo nº 737/2024, c/c art. 75 da Lei nº 8.112/1990):** o trabalho exercido durante o período da noite (22h às 5h) é remunerado pelo adicional noturno de **25%**, com hora noturna reduzida de **52 minutos e 30 segundos** e cômputo de frações.
   - **MPU (Art. 75 da Lei nº 8.112/1990 e Portaria PGR/MPU nº 78/2019):** o serviço prestado entre 22h e 5h é remunerado com acréscimo de **25%** e hora reduzida de **52 minutos e 30 segundos** (com frações), utilizando os divisores da jornada regulamentar: **200h** (40h semanais, regra geral), **150h** (30h semanais, demais carreiras da saúde) e **100h** (20h semanais, médicos).
3. **Entrada de horas:** por padrão, o usuário informa as **horas relógio** trabalhadas entre 22h e 5h e o motor converte automaticamente para horas computadas (ex.: 7h relógio = 8h computadas). O card oferece opção explícita caso o usuário já disponha das horas convertidas pelo RH.
4. **Base de cálculo e divisor:** utiliza a mesma composição configurável de remuneração da Hora Extra (vencimento, GAJ/GAMPU, AQ, GAE/GAS/Perícia/Projeto, abono de permanência e créditos dinâmicos selecionáveis — excluídos 1/3 de férias e 13º salário) dividida pelo divisor mensal da jornada (padrão **200h** na JF e no MPU, **175h** na JMU, editável por instância conforme os presets do órgão).
5. **Serviço extraordinário noturno (art. 75, parágrafo único, da Lei nº 8.112/1990; art. 51, § 2º, da Resolução CJF nº 4/2008; art. 10 do Ato Normativo STM nº 683/2023):** integrado opcionalmente ao card de [Horas extras](HORAS_EXTRAS.md). O acréscimo de 25% incide **sobre** o valor da hora extraordinária (+50% ou +100%), com aplicação da hora noturna reduzida de 52m30s.
6. **Vedação / atenção para FC, CC e CNE:**
   - **Justiça Federal (Art. 52 da Resolução CJF nº 4/2008):** não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão (CJ) ou função comissionada (FC). Tanto no card próprio de Adicional Noturno ordinário (`inelegivelPorFuncao: true`) quanto em Horas Extras — inclusive durante substituição de função — (`noturnoBloqueadoPorFuncao: true`), o motor sinaliza a condição para exibir o alerta informativo do Art. 52 na interface, sem travar ou zerar o cálculo simulado.
   - **MPU (Art. 19, § 1º, da Lei nº 8.112/1990 e Portaria PGR/MPU nº 78/2019):** ocupantes de FC, CC ou CNE submetem-se ao regime de integral dedicação ao serviço (`block_for_commissioned: true`); o motor sinaliza o aviso informativo de conferência administrativa na unidade sem travar o cálculo simulado.
   - **Justiça Militar da União:** não há vedação expressa para ocupantes de FC ou CJ (`block_for_commissioned: false`). O cálculo ordinário e a hora extra noturna ocorrem normalmente, sem alerta de vedação.
7. **Incidências tributárias e previdenciárias:** o Adicional Noturno integra a base do Imposto de Renda (com opções de IR mensal, IR-EA/RRA ou exclusão de IR) e **não** incide PSS.

A personalização da base oferece a [seleção individual de GAACTA e das duas licenças compensatórias para simulação](GAACTA_E_LICENCA_COMPENSATORIA.md#uso-em-bases-personalizadas-de-créditos-eventuais).

**Sem o cadastro:** se faltarem `rate`, `reduced_hour_minutes` (quando houver horas a converter) ou o divisor mensal, o motor avisa que a verba está pendente. O código não presume 25%, 52m30s nem 200h.

**Jornadas do card:** vêm de `adicional_noturno.weekly_hours_presets`. Sem essa lista, valem as da hora extra (`org_capabilities.overtime.weeklyHoursPresets`). A JMU usa lista própria porque oferece 40h (divisor 200) só no adicional noturno.

**Justiça do Trabalho:** [Resolução CSJT nº 211/2017](https://juslaboris.tst.jus.br/handle/20.500.12178/121170), art. 4º: mesma base e mesmo divisor das horas extras. Nenhuma norma encontrada veda o adicional a FC e CJ. Por isso o cálculo não bloqueia (`block_for_commissioned: false`). Falta confirmar com contracheque.

**Justiça Eleitoral:** nenhuma norma própria encontrada. O cálculo segue a Lei nº 8.112/1990, art. 75, com divisor 200 e sem bloqueio para FC e CJ, e o card avisa (`org_capabilities.nightShiftHelp.notice`). O TRE-RO usa a mesma conta (Resolução nº 44/2026, art. 12).

**TJDFT:** a [Portaria Conjunta nº 47/2009](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-conjuntas-gpr-e-cg/2009/00047.html), art. 4º, repete a Lei nº 8.112/1990 e não diz a base nem o divisor. O motor usa a remuneração e o divisor 200, sem bloqueio para FC e CJ, e o card avisa. A lista de jornadas é própria, porque o divisor 175 vale só no recesso.

**STJ:** a [Instrução Normativa STJ/GDG nº 2/2016](https://bdjur.stj.jus.br/handle/2011/97884) repete a Lei nº 8.112/1990 e não diz a base nem o divisor. O motor usa a remuneração e o divisor 175, o mesmo da hora extra, sem bloqueio para FC e CJ, e o card avisa.

**STF:** não há norma geral. A [IN nº 336/2026](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/NGLlN58B1UTUOSRpvML3), do plantão da Polícia Judicial, repete a Lei nº 8.112/1990 e não diz a base nem o divisor. O motor usa a remuneração e o divisor 200, o mesmo da hora extra, e o card avisa.
