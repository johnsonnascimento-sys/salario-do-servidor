# Item 15 · Aceite de desempenho em 13/12/2026

Correção medida em `f3d52531e3c8a1121deba0ea52247681dc5039f8`, sobre o merge do PR #40 (`e9a8b56`). O hook publica o token do cálculo após uma renderização aplicada, sem atualizar estado durante a renderização. O motor evita calcular os valores de GAACTA e das duas licenças quando as três verbas estão inativas. As entradas legadas de Bagé com dias positivos continuam no fluxo de cálculo. O teste do hook verifica que o resultado de uma competência anterior não substitui o resultado já concluído da competência atual.

## Método

Três execuções completas e sequenciais de `npm exec --yes --package=node@26.13.0 -- node scripts/item13-browser.mjs`. Foram usados a mesma máquina da [Coleta 2](ITEM13_COLETA2.md) (Ryzen 7 5700G, Windows 10 Pro 19045), Chrome headless 158.0.8127.89, o mesmo código de ensaio, as mesmas massas sintéticas e os perfis desktop e móvel originais. Cada execução abriu um perfil temporário e mediu 30 chamadas depois de dez aquecimentos em cada série de CPU. A referência anterior às otimizações é a revisão `57c5dac` repetida na mesma máquina na Coleta 2. [Amostras das três execuções](ITEM15_ACEITE.json).

## Comparação

Tempos em ms. Cada célula de tempo mostra p50 / p95. A coluna corrigida usa a mediana dos três p50 e a mediana dos três p95, calculados por execução. Os intervalos mostram todos os p95 observados na revisão corrigida. A duração de digitação é a da subárvore do formulário medida pelo React Profiler.

| Medida | Perfil | Referência anterior | Coleta 2 antes da correção | Corrigido | Intervalo dos p95 corrigidos |
| --- | --- | ---: | ---: | ---: | ---: |
| Motor, bloqueio antes das deduções | Desktop | 0,10 / 0,20 | 0,10 / 0,20 | 0,10 / 0,20 | 0,20 |
| | Móvel | 0,45 / 0,60 | 0,40 / 1,10 | 0,50 / 0,60 | 0,60–0,70 |
| Motor, cálculo completo | Desktop | 0,20 / 0,30 | 0,10 / 0,20 | 0,10 / 0,20 | 0,20 |
| | Móvel | 1,00 / 1,50 | 0,60 / 0,90 | 0,80 / 1,20 | 1,00–1,40 |
| Motor, abate efetivo | Desktop | 0,10 / 0,20 | 0,10 / 0,20 | 0,10 / 0,20 | 0,20 |
| | Móvel | 0,70 / 1,10 | 0,60 / 1,00 | 0,60 / 1,00 | 0,90–1,20 |
| Formulário, digitação | Desktop | 4,05 / 6,00 | 3,95 / 5,10 | 4,05 / 4,90 | 4,60–6,10 |
| | Móvel | 28,00 / 37,00 | 21,75 / 32,40 | 25,25 / 34,00 | 27,30–40,90 |

Nas três execuções, o componente hospedeiro voltou de 18 para 12 renderizações, e a subárvore manteve 12 commits em seis teclas em cada perfil. O p95 móvel do bloqueio voltou à referência na mediana e variou entre 0,60 e 0,70 ms, dentro de um passo da resolução de 0,10 ms. O cálculo completo e a digitação móvel ainda melhoram em relação à revisão anterior às otimizações. Ambos ficaram mais lentos na mediana do que na medição única da Coleta 2 antes desta correção. A variação entre execuções limita conclusões sobre diferenças pequenas.

Os controles mantiveram o bloqueio `out_of_scope`, os R$ 240 de RPPS histórico e os R$ 3.000 de abate. O teste instrumentado confirma uma chamada a cada um dos cinco módulos compartilhados. As listagens conservaram 21.302 bytes para 100 holerites e 13.517 bytes para 104 órgãos. O maior p95 de `filterCatalog` nas três execuções foi 12,80 ms no móvel.

A consulta de holerites e as condições do banco ficaram fora do diff. A evidência de uso do índice sob RLS e de rollback permanece no [ensaio SQL da Coleta 2](ITEM13_COLETA2.md#postgresql-1712-em-homologação). Uma nova execução do lote SQL foi bloqueada pela política do ambiente de execução. A repetição desta rodada foi concluída no navegador com massa sintética.

**Aceite do Item 15.** As medições repetidas restabelecem a contagem de renderizações e o p95 móvel típico do caminho bloqueado. A apuração completa mantém o ganho de tempo em relação à revisão anterior às otimizações, com paridade dos controles e teste de contagem das chamadas.

