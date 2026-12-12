# Item 13 · Coleta 1 de 12/12/2026

Revisão medida após a Etapa 4 e antes das otimizações **57c5dacacf42530fcc6c049cb2ea9e4036728709**. O comando `git pull --rebase origin main` confirmou a sincronização. Os scripts de ensaio foram acrescentados à parte. [Amostras brutas dos dois perfis](ITEM13_COLETA1.json).

## Motor e catálogo

Tempos em ms. Cada célula traz p50 / p95 de 30 chamadas após dez aquecimentos por série. Cronômetro `performance.now()` em torno da chamada, incluindo o await do motor, com parâmetros já mapeados. Mediana das posições 15 e 16 e p95 pela posição 29 em ordem crescente. A granularidade observada de 0,1 ms limita a comparação de diferenças pequenas.

| Série | Desktop | Móvel |
|---|---:|---:|
| calculateTotal com todas as entradas do plano | 0,1 / 0,2 | 0,3 / 0,6 |
| Controle com deduções e retroativo, sem marcador do piloto | 0,2 / 0,3 | 0,7 / 1,0 |
| Controle com abate efetivo de R$ 3.000 | 0,1 / 0,2 | 0,6 / 0,7 |
| filterCatalog | 3,8 / 5,0 | 19,1 / 20,3 |

Em novembro de 2026, a massa sintética usa dez créditos manuais, duas entradas de HE, sete horas noturnas, três dias de substituição, piloto ativo e retroativo de julho de 2025. **A primeira série termina antes das deduções.** O adicional noturno positivo gera `out_of_scope` e bloqueia o resultado definitivo. O abate simultâneo com todas as verbas é inviável nesta revisão. O primeiro controle preserva as entradas e apura R$ 240 de RPPS histórico. O segundo usa apenas a base de R$ 48.000 e teto de R$ 45.000. Comparar cada série com a correspondente e verificar o mesmo caminho de execução. [Regra do piloto](regras/TETO_REMUNERATORIO.md) · [Retorno antecipado](../services/agency/engine/AgencyCalculationEngine.ts#L152).

O catálogo em memória contém 1.000 atos, 3.000 aplicações e 2.000 relações em anel, uma alteração e uma revogação por ato. Busca por “desempenho”, JMU, implementado, 01/11/2026, sem arquivados. Retornaram 1.000 atos. O maior tempo foi 6,7 ms no desktop e 21,2 ms no móvel.

## Digitação

O React Profiler registrou **12 commits de atualização em cada perfil**, dois por tecla. Medianas de 3,75 ms e 20,30 ms. Cada par mostra o tempo de renderização do formulário atribuído a cada commit, em ms.

| Dígito acrescentado | Desktop | Móvel |
|---|---:|---:|
| 1 | 4,4 / 4,4 | 19,6 / 17,8 |
| 2 | 3,9 / 3,4 | 23,1 / 21,1 |
| 3 | 4,1 / 3,6 | 21,2 / 24,0 |
| 4 | 4,7 / 3,4 | 21,1 / 21,0 |
| 5 | 3,5 / 3,2 | 19,0 / 17,6 |
| 6 | 4,3 / 3,3 | 17,8 / 16,6 |

Instrumentação por `React.Profiler.onRender` e `react-dom/profiling` em produção. A medida é `actualDuration` da subárvore de `DynamicPayrollForm`. O componente hospedeiro com os hooks reais de estado e resultados renderizou 12 vezes durante a digitação. A montagem fica fora da contagem. O ensaio isolado usa a etapa IR em `ceiling_pending`, seleciona o zero de dependentes e insere 123456, um dígito por vez com pausa de 500 ms. A captura cobre somente o formulário. Faltam o perfil da página Calculator inteira na extensão DevTools e a duração isolada da fase de mutação do DOM, que o callback não fornece.

## Respostas de listagem

Os dois perfis receberam os mesmos corpos HTTP em JSON UTF-8 sem compressão. KB decimal, excluídos cabeçalhos.

| Serviço | Linhas | Respostas | Bytes | KB |
|---|---:|---:|---:|---:|
| listPayslips | 100 | 10 páginas de 10 | 289.402 | 289,402 |
| listOrgConfigs | 104 | 1 | 4.132.953 | 4.132,953 |

A primeira página de holerites teve 28.942 bytes. Os serviços e o cliente Supabase reais consultaram um servidor HTTP local de ensaio com projeção e paginação. A massa de listagem usa snapshots sintéticos reduzidos com dez créditos e vinte linhas de resultado e órgãos com 500 chaves determinísticas cada. O servidor registra o tamanho do corpo enviado. A medição direta do PostgREST hospedado ficou pendente por falta de sessões de aplicação de usuário e administrador sintéticos. O editor SQL opera em uma transação que reverte a massa antes de ela ficar visível a outras conexões. A serialização hospedada pode diferir.

## PostgreSQL 17.12 em salario-homolog-item08

O editor SQL executou o [lote de homologação](../../scripts/item13-homologacao.sql) com massa sintética, ANALYZE e ROLLBACK. A conferência posterior encontrou zero holerites, zero órgãos com o prefixo do ensaio e zero usuários com o UUID do ensaio. Os valores mínimo, médio e máximo de `pg_column_size` coincidiram em cada coluna.

| Coluna | Linhas | Bytes por valor |
|---|---:|---:|
| org_config.configuration | 104 | 40.416 |
| user_payslips.calculator_state | 100 | 404 |

Cada configuração em texto tinha 40.403 bytes. O usuário de ensaio passou por `is_active_beta_user()` sob papel `authenticated` e viu 100 linhas via RLS. A consulta mede a primeira página com o cache aquecido pela verificação da contagem. O tempo da contagem exata do cliente fica fora do plano.

```sql
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT * FROM public.user_payslips
ORDER BY updated_at DESC, id ASC LIMIT 10 OFFSET 0;
```

Plano observado em formato resumido, um loop por nó. Os 123 blocos compartilhados são cumulativos. Leituras físicas e blocos temporários ficaram em zero.

```text
Limit (actual time=4.329..4.331 rows=10)
  Incremental Sort (actual time=4.328..4.329 rows=10)
    Sort Key: updated_at DESC, id
    Presorted Key: updated_at
    Full-sort Groups: 1  quicksort  45 kB
    Index Scan using idx_user_payslips_user_updated on user_payslips
      (actual time=0.759..4.304 rows=11)
      Index Cond: user_id = auth.uid()  [expressão JWT abreviada]
      Filter: is_active_beta_user()
      Rows Removed by Filter: 0
      Buffers: shared hit=123
Planning: shared hit=58
Planning Time: 0.255 ms
Execution Time: 4.359 ms
```

## Repetição da Coleta 2

Após os Itens 14, 15 e 17, registrar data, HEAD e versões. Usar a mesma máquina AMD Ryzen 7 5700X, 16 processadores lógicos, Windows 11 Home 26300, Node v26.13.0 e Chrome 158.0.8127.109 headless com perfil temporário e cache desativado. Registrar desvios. Na raiz com dependências do lockfile instaladas, executar em PowerShell.

```powershell
git rev-parse HEAD
node -v
node scripts/item13-browser.mjs > "$env:TEMP/item13-coleta2.json"
```

O [executor](../../scripts/item13-browser.mjs) usa primeiro desktop 1440 × 900, DPR 1, CPU e rede livres. Depois usa 390 × 844, DPR 3, toque, CPU 4× e Fast 3G parametrizado em 150 ms, 200.000 B/s de download e 93.750 B/s de upload. Preservar a [massa, filtros e sequência](../../scripts/item13-browser.jsx). Se a listagem administrativa mudar de método, acompanhar a chamada da página e somar todas as páginas até 104 órgãos. Registrar também a primeira página, as projeções e os totais. Repetir o lote SQL integralmente no mesmo projeto com holerites inicialmente vazios, mantendo a ordenação e refletindo a projeção vigente no EXPLAIN. Conferir novamente as contagens após a reversão.
