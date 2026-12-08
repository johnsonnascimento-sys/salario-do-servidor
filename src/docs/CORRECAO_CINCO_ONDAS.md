# Validação local do plano de correção das cinco ondas

A revisão parte do commit `189727b` e usa a branch local `codex/correcao-cinco-ondas`.

## Referência por rubrica

Foram consultadas separadamente as configurações efetivas públicas da JMU e do CJF. As quatro simulações usaram dezembro de 2026, Técnico Judiciário, sem FC/CJ, AQ ou dependentes, regime previdenciário anterior, sem Funpresp e com auxílio-alimentação de R$ 1.860,51. As chaves usadas nas tabelas foram `2026` para PSS e `2025_maio` para IR, com o período salarial `2`.

| Rubrica (R$) | JMU A1 | JMU A2 | CJF A1 | CJF A2 |
| --- | ---: | ---: | ---: | ---: |
| Vencimento | 4.073,63 | 4.195,86 | 4.073,63 | 4.195,86 |
| GAJ | 5.703,08 | 5.874,21 | 5.703,08 | 5.874,21 |
| Auxílio-alimentação | 1.860,51 | 1.860,51 | 1.860,51 | 1.860,51 |
| PSS | 1.176,76 | 1.219,29 | 1.176,76 | 1.219,29 |
| IR mensal | 1.456,26 | 1.525,24 | 1.456,26 | 1.525,24 |
| Total de créditos | 11.637,22 | 11.930,58 | 11.637,22 | 11.930,58 |
| Total de débitos | 2.633,02 | 2.744,53 | 2.633,02 | 2.744,53 |
| **Líquido dos lançamentos** | **9.004,20** | **9.186,05** | **9.004,20** | **9.186,05** |

No A1, o motor retornava líquido de R$ 9.004,20946358 e o agrupamento anterior somava R$ 9.004,2078808. No A2, o motor retornava R$ 9.186,05758046 e o agrupamento anterior somava R$ 9.186,0528696. O agrupamento arredondava o saldo de IR mensal de forma isolada e ainda somava frações de centavo nas demais rubricas. O A2 aparecia como R$ 9.186,05 no resultado e como R$ 9.186,06 no rodapé.

Os valores do motor antes da conversão foram iguais nos dois órgãos.

| Rubrica do motor (R$) | A1 | A2 |
| --- | ---: | ---: |
| Vencimento | 4.073,6304 | 4.195,8648 |
| GAJ | 5.703,08256 | 5.874,21072 |
| Auxílio-alimentação | 1.860,51 | 1.860,51 |
| PSS | 1.176,7550792 | 1.219,2926504 |
| IR mensal | 1.456,25841722 | 1.525,23528914 |

A composição final do demonstrativo converte cada lançamento em centavos antes da soma. O cálculo das bases, o IR, o PSS e suas memórias permanecem com a precisão do motor. O IR mensal entra uma vez na composição e o IR de exercícios anteriores inclui a parcela já apurada para adicional noturno. O líquido de diárias conserva o valor apurado pelo motor, com seu bloco próprio. Os novos snapshots registram a origem das linhas de diárias. Snapshots antigos são lidos a partir dos dados salvos.

## Navegador

O Chrome executou a aplicação local contra as consultas públicas do Supabase. A automação permitiu somente requisições de leitura ao Supabase.

| Verificação | Resultado |
| --- | --- |
| Home `/beta-access` | 104 em Todos, 66 no Judiciário, 5 no MPU, 3 no Legislativo e 30 no Executivo |
| Buscas | JMU, CJF, Senado, RFB e MPF localizaram as respectivas fichas |
| Busca por Justiça | JMU e CJF nas duas primeiras posições, seguidos por órgãos em preparação |
| Senado e RFB | Exibiram **Em breve**. Apenas `public_org_catalog` retornou HTTP 200, com projeção sem `configuration` |
| Órgão inexistente e falha temporária | Slug ausente mostrou a mensagem de órgão não encontrado. Resposta 503 simulada mostrou a mensagem de falha operacional |
| JMU e CJF | A1 e A2 exibiram os valores da tabela no resultado, no detalhamento e nos rodapés desktop e móvel. Foram baixados e conferidos um PDF e uma planilha para cada combinação |
| JMU A2 com uma diária | Holerite de R$ 9.186,05, diária líquida de R$ 660,13 e total de R$ 9.846,18 conferidos na interface e na planilha |
| Alias `stm` | Abriu a JMU e reproduziu A1/A2 em desktop e móvel |
| Requisições das rotas ativas | View leve e configuração retornaram HTTP 200. Nenhuma chamada a `agencies` ou HTTP 406 foi registrada |

O nome da ficha da JMU foi conferido também em publicação institucional do STM. [Relatório de Desempenho de Acessibilidade e Inclusão da Justiça Militar da União de 2025](https://www.stm.jus.br/images/gestao-estrategica/gestao-socioambiental-acessibilidade/relatorios-acessibilidade/Relatorio_de_Desempenho_Acessibilidade_2025_R03_Acessivel_2_4859249.pdf#page=8)

## Proposta SQL

O [relatório do CJF](cjf-transporte/README.md), o [diff JSONB](cjf-transporte/expected-configuration-diff.json) e os [SELECTs de verificação](cjf-transporte/verification.sql) documentam a configuração de referência, as fontes oficiais e as condições de aplicação. O ensaio executou 10 cenários PostgreSQL em memória, 57 verificações de paridade no módulo e 3 comparações integrais no motor.

Em 07/12/2026, um `SELECT` inicial no editor SQL do Supabase de produção encontrou um registro do CJF no PJU, com nove chaves, sem `transport_indemnity` e com a mesma impressão MD5 da pré-imagem revisada (`b6cb103de39c1a74ac9d3df22cd9c4ab`). Após a execução da migração `supabase/migrations/20261207021000_cjf_transport_indemnity_guarded.sql` em produção, a verificação pós-aplicação confirmou `has_transport_indemnity = true`, `configuration_key_count = 10` e `original_serialized_configuration_preserved = true`.

Na sequência, em homologação autenticada no Painel Administrativo (`/admin/normas`) em 07/12/2026, as fichas normativas do CJF foram atualizadas, cadastradas e conferidas no filtro `CJF / Justiça Federal`:

- **Resolução CJF nº 4/2008** (preservados integralmente os vínculos anteriores de Insalubridade e Penosidade): adicionada a aplicação de **Indenização de transporte** (`Arts. 54 a 58`) para `CJF / Justiça Federal`, início dos efeitos em `19/03/2008`, situação `Implementado` e evidência da migração verificada em produção.
- **Portaria CJF nº 43/2025**: cadastrada (`Arts. 1º a 3º e parágrafo único do art. 3º`, DOU `13/02/2025`, Seção 1, p. 146, efeitos de `01/01/2025` a `31/12/2025`, valor integral `R$ 2.289,21`), situação `A conferir` e observação mantendo pendente a comprovação documental da autorização da Corregedoria Nacional de Justiça.
- **Portaria CJF nº 182/2026**: cadastrada (`Arts. 1º a 3º`, DOU `08/04/2026`, Seção 1, p. 130, efeitos a partir de `01/01/2026`, valor integral `R$ 2.391,30`), vinculando a revogação integral da Portaria CJF nº 43/2025 e marcada como `Implementado` com evidência da migração em produção.

## Regressão

Os 11 comandos solicitados passaram, executados nesta ordem.

1. `npm run catalog:validate`
2. `npm run test:catalog-pipeline`
3. `npm run test:remuneration-models`
4. `npm run test:org-catalog`
5. `npm run test:abate-teto`
6. `npm run validate:calculator-modules`
7. `npm run typecheck`
8. `npm run test:loading`
9. `npm run test:payslip`
10. `npm run test:exports`
11. `npm run test:transport-indemnity`

Também passaram `test:dailies`, `test:thirteenth`, `test:ir-ea`, `test:commission`, `test:gecc`, `test:cjf-transport-migration` e `git diff --check`.

## Pendências

A publicação do código na `main` foi autorizada separadamente. Busca pública confirmou o texto da Portaria CJF nº 43/2025 (Processo `0002482-64.2024.4.90.8000`, condicionante do parágrafo único do art. 3º e revogação posterior pela Portaria CJF nº 182/2026), sem localizar registro público da autorização da Corregedoria Nacional de Justiça.

Permanecem pendentes apenas itens que dependem de comprovação documental ou histórica externa:

1. Comprovação documental da autorização da Corregedoria Nacional de Justiça prevista no art. 3º, parágrafo único, da Portaria CJF nº 43/2025.
2. Comparação com um snapshot histórico de produção anterior às cinco ondas.
