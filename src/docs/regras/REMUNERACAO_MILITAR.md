# Remuneração de militar estadual

Regras comuns em [PROJECT_RULES.md](../../../PROJECT_RULES.md). Levantamento e fontes no [plano da PM-SP](../PLANO_PM_SP_2026-12-24.md).

## Ativação

A folha militar é usada quando a configuração efetiva tem `military_payroll_rules` (camada `power_config`). Nenhuma regra depende do `org_slug`. As regras federais (PSS, Funpresp, benefícios, FC/CJ, AQ) não entram nesse cálculo.

## Tela

Com `military_payroll_rules`, a rota do simulador mostra a tela militar no lugar do formulário federal. A competência define sozinha a tabela de padrões e a de IR. Os postos aparecem do maior para o menor padrão. Não há salvamento de holerite nem exportação, e os dados não são guardados no navegador.

## Composição mensal

| Rubrica | Regra | Previdência | IRRF |
| --- | --- | --- | --- |
| Padrão | `salary_bases`, ajustado por `adjustment_schedule` | Sim | Sim |
| RETP | `remuneration_model` (`activity_gratification_rate` 1) | Sim | Sim |
| Insalubridade | Valor fixo de `hazard_pay`; ligada por padrão | Sim | Sim |
| Previdência militar | Alíquota única de `pension`, sem teto, sobre o total | — | Deduz |
| CBPM | Alíquota de `medical_assistance` sobre o total; ligada por padrão | — | Não deduz |

O IRRF usa a tabela mensal global, o redutor e a dedução por dependente, sem desconto simplificado. Previdência, CBPM e IRRF são arredondados a centavos antes da soma.

## Vigência e limites

Cada regra é resolvida pela competência; sem vigência que cubra o mês, o cálculo é recusado. As vigências começam em 07/2025 e o IRRF depende da tabela global cadastrada para o mês.

Rubricas manuais, 13º e férias ainda não são calculados e são recusados. Tempo de serviço, pro labore, DEJEM, diárias e abate-teto ficam para as etapas seguintes.

## A conferir

Com holerite real: alíquota de 10,5% (a LC nº 1.013/2007 fala em 11%), base sobre a totalidade (a lei estadual exclui parcelas de local de trabalho, salvo opção) e valor de R$ 785,67 da insalubridade, tomado da folha pública. O fundamento da insalubridade para a PM (LC nº 432/1985 cita servidores civis) também está em aberto.
