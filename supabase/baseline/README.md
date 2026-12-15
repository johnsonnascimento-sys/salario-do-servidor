# Baseline de instalação limpa

A instalação limpa usa o baseline estrutural no corte `20261210004500`, mais as migrations posteriores. O snapshot de `public` foi extraído em modo leitura em 10/12/2026. Os arquivos históricos até o corte ficam no repositório para rastreabilidade. Eles dependem de dados inseridos fora das migrations.

O preparador gera a migration do baseline em um diretório Supabase separado, restabelece as concessões explícitas de `public` e incorpora a configuração do bucket `assets` e suas políticas de Storage. A CLI registra a versão instalada em `supabase_migrations.schema_migrations`. A segunda execução no mesmo banco deve encontrar as versões já registradas. A instrução de instalação rejeita bancos que já tenham relações de aplicação em `public` ou o bucket `assets`. Projetos existentes continuam a receber apenas as migrations incrementais aprovadas pelo fluxo de manutenção.

## Supabase local

Use Node 24, Docker e a CLI 2.122.1. A partir da raiz deste repositório, em Bash:

```sh
workdir=$(mktemp -d)
npx --yes supabase@2.122.1 --workdir "$workdir" init
npx --yes supabase@2.122.1 --workdir "$workdir" start
node scripts/prepare-supabase-install.mjs "$workdir"
npx --yes supabase@2.122.1 --workdir "$workdir" migration up --local
npx --yes supabase@2.122.1 --workdir "$workdir" migration list --local
npx --yes supabase@2.122.1 --workdir "$workdir" migration up --local
```

Em PowerShell, crie um diretório temporário vazio e use a mesma sequência com `$workdir` apontando para ele. Execute `supabase/tests/baseline_install.sql` antes e depois da segunda chamada, com `psql -X -v ON_ERROR_STOP=1 -f supabase/tests/baseline_install.sql` e a conexão PostgreSQL local. O teste faz rollback da massa sintética e verifica concessões, Storage e RLS para uma sessão autenticada comum.

## Homologação

Use um projeto Supabase descartável confirmado como vazio. Inicialize outro diretório isolado, gere os arquivos e use `migration up --db-url "$SALARIO_HOMOLOG_DB_URL"` com a conexão PostgreSQL desse projeto. Repita a chamada, confira que a tabela de histórico contém exatamente as versões geradas e rode o SQL de verificação antes e depois da reaplicação. Em caso de falha, preserve a evidência e repita o ensaio em outra instância vazia. O fluxo usa as migrations pendentes e dispensa reset remoto ou edição manual do histórico.

O resultado é uma instalação estrutural. O baseline gera apenas os registros mínimos de JMU e CJF, necessários às migrations de auxílio-natalidade; isso não provisiona a configuração remuneratória desses órgãos. A configuração remuneratória, o catálogo de órgãos, as contas e allowlists e os arquivos de Storage exigem provisionamento separado. O hook de cadastro precisa ser habilitado na configuração do Auth para uso pelo aplicativo. Para o teste rápido, `npm run test:clean-install` executa o mesmo SQL em PGlite com objetos simulados.
