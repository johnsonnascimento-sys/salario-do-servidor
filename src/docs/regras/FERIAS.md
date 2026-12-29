# Férias

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e os módulos relacionados quando a mudança os afetar.

### 4.3.1 Férias (1/3 Constitucional)

1. O adicional de 1/3 de férias (art. 7º, XVII, da CF/88 c/c art. 76 da Lei nº 8.112/1990) incide sobre a remuneração de referência apurada no período de usufruto.
2. A base de cálculo da remuneração de referência das férias suporta composição dinâmica por checkboxes com valores em tempo real (mesmo comportamento da Gratificação Natalina e da GAACTA): parcelas regulares (Vencimento, GAJ, FC/CJ, AQ Títulos, AQ Treinamento, VPNI, ATS e GAE/GAS) permanecem selecionadas por padrão, e parcelas complementares (Abono de Permanência, rubricas manuais de crédito criadas pelo usuário e ajustes avulsos) podem ser incluídas/excluídas interativamente, recalculando instantaneamente o 1/3 apurado e suas retenções de IRRF.
3. O Abono de Permanência permanece selecionado por padrão (`feriasIncideAbono: true`), incidindo na composição quando o servidor tiver abono ativo (`recebeAbono`), e sendo marcado automaticamente no card de Férias sempre que o usuário adicionar o abono.
4. Suporte a férias antecipadas (`feriasAntecipadas` e `feriasDescManual`) para dedução integral ou personalizada no contracheque posterior.
5. O IRRF incidente sobre o adicional de 1/3 de férias é apurado em separado pela tabela progressiva mensal vigente, utilizando as deduções legais aplicáveis (dependentes, sem substituição automática pelo desconto simplificado para servidores efetivos de carreira, conforme prática confirmada em contracheque real da JMU) e aplicando, a partir da competência 01/2026, o redutor mensal instituído pela Lei nº 15.270/2025 (art. 3º-A da Lei nº 9.250/1995 c/c IN RFB nº 2.299/2025).
6. O IR padrão de cada verba do terço vem de `credit_incidence_rules.vacation`, no mesmo formato da [regra 13 do 13º](DECIMO_TERCEIRO.md). Verba sem IR soma ao terço e sai só da base do imposto. O valor manual do adicional é tributado por inteiro. A previdência não se aplica ao terço nesse cadastro.
7. Nos órgãos com `credit_incidence_rules.vacation`, "Personalizar cálculo" mostra o IR em cada verba marcada, já no padrão. A escolha da pessoa vence o cadastro. `feriasIncidencias` guarda só o que difere do padrão. Nada muda até "Aplicar ajustes". A verba alterada recebe a marca "alterado", e o card fechado avisa quais são. "Restaurar IR padrão" não mexe nas verbas escolhidas nem nos valores. Com valor manual, as caixas ficam ocultas e o IR incide sobre o adicional inteiro. O terço de crédito avulso é sempre tributado. A troca para órgão sem o cadastro remove as alterações e avisa.
8. Na JMU e no CJF, a norma deixa a GAACTA fora da base de adicionais e gratificações (art. 4º da Resolução STM nº 397/2026 e das Resoluções CJF nº 986 e 987/2026). Ela começa desmarcada no terço. Para CJ alcançado pela regra na competência, "Personalizar cálculo" avisa que a opção serve só para simulação.
9. No MPU, Perícia e Projeto começam desmarcadas no terço, porque a norma as exclui da base de outras vantagens ([regra 4 do MPU](GAE_GAS.md)).

Na folha federal, adicionar o card de férias marca o recebimento do adicional neste mês. “Já recebi o adicional de férias antes” usa as opções de abatimento integral ou valor informado já disponíveis. Abrir um holerite só mostra a escolha gravada.

O terço da folha civil estadual tem conta própria, em [Remuneração de servidor civil estadual](REMUNERACAO_CIVIL_ESTADUAL.md#eventos-terço-de-férias).

A personalização da base oferece a [seleção individual de GAACTA e das duas licenças compensatórias para simulação](GAACTA_E_LICENCA_COMPENSATORIA.md#uso-em-bases-personalizadas-de-créditos-eventuais).
