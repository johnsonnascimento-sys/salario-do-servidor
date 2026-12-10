# Baseline de instalação limpa

`20261210_public_schema.sql` descreve o schema `public` (somente estrutura, sem dados) como estava no banco de produção em 10/12/2026, com as migrations até `20261210004500` aplicadas. Foi gerado em modo leitura a partir do catálogo do Postgres.

**Não é uma migration.** Nunca o aplique em banco existente. Ele existe porque as migrations antigas dependem de dados inseridos manualmente (por exemplo, `power_config` do PJU) e não podem ser reexecutadas do zero.

Instalação limpa = bootstrap de teste (`tests/fixtures/supabase-bootstrap.sql`: `auth`, `storage`, roles) + este baseline + toda migration posterior a `BASELINE_CUTOFF` (em `scripts/test-clean-migrations.mjs`). Rode com `npm run test:clean-install`.

Quando uma migration nova for criada, ela entra automaticamente no ensaio. Para reduzir o tempo de ensaio no futuro, gere um novo baseline e atualize `BASELINE_CUTOFF` e os contadores de deriva do script.