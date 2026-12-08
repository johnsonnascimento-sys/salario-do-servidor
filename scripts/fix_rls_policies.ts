// Script legado desabilitado por segurança: políticas permissivas (auth.uid() IS NOT NULL)
// violam as regras de governança e foram substituídas pelas migrations em supabase/migrations/.

function main() {
  console.error(
    'Script desabilitado: não aplique políticas permissivas por este arquivo. ' +
    'Gerencie políticas de RLS exclusivamente via supabase/migrations/.'
  );
  process.exit(1);
}

main();
