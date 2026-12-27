# Gratificação natalina (13º)

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e os módulos relacionados quando a mudança os afetar.

### 4.3 Gratificacao natalina (13o)

1. Nao cobrar PSS sobre FC/CJ no 13o.
2. Na 2a parcela, considerar base total aplicavel, aplicar abatimento da 1a parcela e concentrar desconto no resumo da 2a.
3. Se marcar 2a parcela, marcar automaticamente a 1a correspondente para evitar base incompleta.
4. Exibir totais brutos e liquidos por parcela.
5. No modo de ajuste manual do adiantamento recebido anteriormente (1ª parcela), a 2ª parcela apura automaticamente o saldo complementar necessário para integralizar a remuneração de referência e assegurar a retenção tributária legal completa sem exigir cálculo manual do usuário, preservando a possibilidade de edição avulsa.
6. A base de cálculo da remuneração de referência do 13º salário suporta composição dinâmica por checkboxes com valores em tempo real (similar ao GAACTA): as parcelas regulares (Vencimento, GAJ, FC/CJ, AQ Títulos, AQ Treinamento, VPNI, ATS e GAE/GAS) permanecem selecionadas por padrão, e parcelas complementares (Abono de Permanência, rubricas manuais de crédito criadas pelo usuário e ajustes avulsos) podem ser incluídas/excluídas interativamente, recalculando instantaneamente a base apurada e seus reflexos nas parcelas e retenções. O Abono de Permanência permanece selecionado por padrão (`decimoIncideAbono: true`), incidindo na composição do 13º quando o servidor tiver abono ativo (`recebeAbono`), e sendo marcado automaticamente no card do 13º salário sempre que o usuário adicionar o abono.

7. O recebimento do 13º oferece seleção unificada da 1ª e da 2ª parcelas. No fluxo versionado (`thirteenthPayroll`), composição da referência, adiantamentos e fechamento manual são entradas distintas; listas de lançamentos vinculados não criam créditos mensais nem duplicam as verbas da referência. A segunda parcela considera a primeira e abate o adiantamento uma única vez no holerite.
8. Adiantamentos e valores manuais podem ser individuais ou agrupados conforme o documento. A apuração mantém incidências por componente, distingue abono mensal de abono próprio do 13º e não inventa rateios para agrupamentos parciais de natureza desconhecida. Vínculos ausentes, sobreposição, divergências e adiantamentos acima da referência preservam entradas e impedem resultado definitivo até revisão.
9. Snapshots sem o fluxo versionado preservam o caminho anterior. Abrir ou cancelar a personalização não converte dados; seleções parciais antigas são sinalizadas e somente uma confirmação explícita aplica o recebimento unificado. A memória e as exportações preservam as listas e seus vínculos sem somá-los novamente aos créditos.
10. A JMU e o simulador CJF / Justiça Federal usam o mesmo padrão para a GAACTA indenizatória do 13º, conforme orientação do responsável pelo projeto em 12/12/2026. Quando houver CJ e regra de GAACTA vigente, o valor discriminado no contracheque pode ser informado na personalização da segunda parcela. O crédito aparece separadamente no fechamento, preserva o adiantamento e as bases de IR e previdência e substitui, para esse cálculo, a seleção da GAACTA mensal na composição. A referência empírica é a folha normal da JMU de novembro de 2026, que discrimina R$ 6.627,45 de GAACTA mensal e R$ 4.291,79 de GAACTA do 13º. Para o CJF / Justiça Federal, esse padrão de simulação usa o valor informado e deixa os avos e as incidências da folha oficial sujeitos à conferência com o órgão pagador. [Consulta pública do STM](https://www2.stm.jus.br/rem_web/index.php/)

O 13º da folha civil estadual tem conta própria, em [Remuneração de servidor civil estadual](REMUNERACAO_CIVIL_ESTADUAL.md#eventos-13º).

A personalização da base oferece a [seleção individual de GAACTA e das duas licenças compensatórias para simulação](GAACTA_E_LICENCA_COMPENSATORIA.md#uso-em-bases-personalizadas-de-créditos-eventuais).
