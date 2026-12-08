// Script legado desabilitado por segurança (Item 12 do PLANO_SEGURANCA.md):
// continha fallback literal de projeto/chave e não aplica mais migrations.
function main() {
  console.error(
    'Script legado desabilitado: aplique migrations apenas pelos arquivos versionados em supabase/migrations/.'
  );
  process.exit(1);
}

main();
