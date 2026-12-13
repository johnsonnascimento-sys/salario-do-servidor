# Item 13 · Coleta 2 de 13/12/2026

A revisão integrada medida foi `8e24efa781288c34c43aa2c1550b80786ba62b2f`, após os PRs dos Itens 16 ([#37](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/37)), 15 ([#38](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/38)) e 17 ([#39](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/39)). A [Coleta 1](ITEM13_COLETA1.md) mediu `57c5dacacf42530fcc6c049cb2ea9e4036728709` em 12/12/2026. Os [dados brutos desta coleta](ITEM13_COLETA2.json) incluem a repetição local da revisão anterior, o resultado da revisão integrada e o plano de execução em homologação.

## Protocolo e ambiente

A Coleta 1 usou Ryzen 7 5700X, Windows 11 Home 26300 e Chrome headless 158.0.8127.109. Na máquina disponível para a Coleta 2, repetimos a revisão anterior e a integrada com Ryzen 7 5700G (16 processadores lógicos), Windows 10 Pro 19045, Chrome headless 158.0.8127.89 e Node 26.13.0. Assim, a comparação de tempos usa o par medido nesta máquina. Os valores históricos continuam na tabela como referência.

Foram usados os perfis e as massas da Coleta 1. Desktop com 1440 × 900 e DPR 1, sem limitação de CPU ou rede. Móvel com 390 × 844, DPR 3, toque, CPU 4× mais lenta e Fast 3G (150 ms, download de 200.000 B/s e upload de 93.750 B/s). Ambos usam cache desativado. Para repetir a revisão anterior, sobrepor somente `scripts/item13-browser.mjs` e `scripts/item13-browser.jsx` de `e9e7775` ao código de `57c5dac`. Na revisão integrada, usar os scripts versionados em `8e24efa`. O lockfile é igual nas duas revisões. Executar `node scripts/item13-browser.mjs` em cada raiz com Node 26.13.0.

## Motor, catálogo e digitação

Tempos em ms. Motor e catálogo são p50 / p95 de 30 chamadas após dez aquecimentos. A linha de digitação usa a duração do formulário medida pelo React Profiler em 12 commits de atualização por perfil.

| Medida | Perfil | Coleta 1 publicada | Revisão anterior, repetida | Coleta 2 |
| --- | --- | ---: | ---: | ---: |
| `calculateTotal`, piloto bloqueado pelo adicional noturno | Desktop | 0,10 / 0,20 | 0,10 / 0,20 | 0,10 / 0,20 |
| | Móvel | 0,30 / 0,60 | 0,45 / 0,60 | 0,40 / 1,10 |
| `calculateTotal`, controle completo com deduções | Desktop | 0,20 / 0,30 | 0,20 / 0,30 | 0,10 / 0,20 |
| | Móvel | 0,70 / 1,00 | 1,00 / 1,50 | 0,60 / 0,90 |
| `calculateTotal`, controle com abate efetivo | Desktop | 0,10 / 0,20 | 0,10 / 0,20 | 0,10 / 0,20 |
| | Móvel | 0,60 / 0,70 | 0,70 / 1,10 | 0,60 / 1,00 |
| `filterCatalog` | Desktop | 3,80 / 5,00 | 4,10 / 6,00 | 1,50 / 2,10 |
| | Móvel | 19,10 / 20,30 | 27,65 / 29,80 | 5,10 / 6,00 |
| Digitação, `DynamicPayrollForm` | Desktop | 3,75 / — | 4,05 / 6,00 | 3,95 / 5,10 |
| | Móvel | 20,30 / — | 28,00 / 37,00 | 21,75 / 32,40 |

Nos dois perfis a simulação com todas as parcelas parou antes das deduções, com `out_of_scope` no motor e `ceiling_pending` na interface. Os controles preservaram R$ 240 de RPPS histórico e R$ 3.000 de abate. A instrumentação do teste de abate-teto confirma uma chamada a cada um dos cinco módulos compartilhados na apuração completa. O catálogo retornou os 1.000 atos, com máximo de 2,30 ms no desktop e 6,00 ms no móvel.

O formulário manteve 12 commits em seis teclas. O componente hospedeiro foi renderizado 18 vezes por perfil, ante 12 na revisão anterior. A duração mediana dos commits caiu na comparação pareada. O p95 móvel da série com bloqueio antes das deduções subiu de 0,60 para 1,10 ms. A resolução do cronômetro é de 0,10 ms e houve uma coleta por revisão. O profiler mede a subárvore do formulário e não isola o tempo de mutação do DOM nem cobre toda a página.

## Respostas HTTP de listagem

Corpos JSON UTF-8 sem compressão, medidos pelo servidor sintético com o cliente Supabase e os serviços reais. Os volumes foram idênticos nos perfis desktop e móvel e os da repetição anterior coincidiram com a Coleta 1.

| Serviço | Linhas | Páginas antes → depois | Bytes antes → depois | Redução |
| --- | ---: | ---: | ---: | ---: |
| Holerites | 100 | 10 → 10 | 289.402 → 21.302 | 92,64% |
| Órgãos | 104 | 1 → 5 | 4.132.953 → 13.517 | 99,67% |

A primeira página caiu de 28.942 para 2.132 bytes em holerites e de 4.132.953 para 3.257 bytes em órgãos. Holerites projetam oito campos de resumo. Órgãos projetam ID, slug, nome e poder. Detalhes, leitura de anos e serialização do PostgREST hospedado ficaram fora da medição, assim como na Coleta 1.

## PostgreSQL 17.12 em homologação

O [lote SQL](../../scripts/item13-homologacao.sql) rodou no mesmo projeto `salario-homolog-item08`, em transação revertida. Para o `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` da primeira página, foi aplicada a projeção `id,title,agency_slug,agency_name,month_ref,year_ref,notes,liquido`, com `ORDER BY updated_at DESC, id ASC LIMIT 10 OFFSET 0`. A sessão usou papel `authenticated`, passou por `is_active_beta_user()` e enxergou 100 holerites pela RLS.

| Medida | Coleta 1 | Coleta 2 |
| --- | ---: | ---: |
| `pg_column_size(org_config.configuration)`, por órgão | 40.416 bytes | 40.416 bytes |
| `pg_column_size(user_payslips.calculator_state)`, por holerite | 404 bytes | 404 bytes |
| Tempo de execução SQL | 4,359 ms | 4,035 ms |
| Blocos compartilhados, execução | 123 | 123 |
| Memória da ordenação incremental | 45 kB | 26 kB |

O plano manteve `Index Scan using idx_user_payslips_user_updated`, com condição pelo usuário autenticado e filtro do beta. Foram lidas 11 linhas pelo índice para devolver 10. Não houve leituras físicas nem blocos temporários. Após o rollback, a conferência encontrou zero holerites, órgãos e contas sintéticas, inclusive perfis.

A Coleta 2 comprova os critérios dos Itens 13 e 14. O Item 15 tem ganhos no cálculo completo e nos tempos de commit da comparação pareada. Sua avaliação de desempenho permanece em aberto por causa das renderizações adicionais e da piora de p95 móvel no cenário com bloqueio.


**Atualização de 13/12/2026.** A correção e a repetição em três rodadas foram registradas no [aceite do Item 15](ITEM15_ACEITE.md).
