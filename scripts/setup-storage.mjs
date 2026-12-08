// Script administrativo sincronizado com a migration P0 para configurar o bucket assets.
// Requer variável de ambiente: DATABASE_URL (nunca hardcoded no Git).
import { createPgClient } from './lib/pg-client.mjs';

const SQL = `
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('assets', 'assets', true, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp'];

DROP POLICY IF EXISTS "Public read access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update" ON storage.objects;
DROP POLICY IF EXISTS assets_qrcodes_admin_select ON storage.objects;
DROP POLICY IF EXISTS assets_qrcodes_admin_insert ON storage.objects;
DROP POLICY IF EXISTS assets_qrcodes_admin_update ON storage.objects;
DROP POLICY IF EXISTS assets_qrcodes_admin_delete ON storage.objects;

CREATE POLICY assets_qrcodes_admin_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'assets'
    AND public.is_admin_user()
    AND name ~* '^qrcodes/[a-z0-9][a-z0-9._-]*\\.(png|jpe?g|webp)$'
    AND name NOT LIKE '%..%'
  );

CREATE POLICY assets_qrcodes_admin_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'assets'
    AND public.is_admin_user()
    AND name ~* '^qrcodes/[a-z0-9][a-z0-9._-]*\\.(png|jpe?g|webp)$'
    AND name NOT LIKE '%..%'
  );

CREATE POLICY assets_qrcodes_admin_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'assets'
    AND public.is_admin_user()
    AND name ~* '^qrcodes/[a-z0-9][a-z0-9._-]*\\.(png|jpe?g|webp)$'
    AND name NOT LIKE '%..%'
  )
  WITH CHECK (
    bucket_id = 'assets'
    AND public.is_admin_user()
    AND name ~* '^qrcodes/[a-z0-9][a-z0-9._-]*\\.(png|jpe?g|webp)$'
    AND name NOT LIKE '%..%'
  );

CREATE POLICY assets_qrcodes_admin_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'assets'
    AND public.is_admin_user()
    AND name ~* '^qrcodes/[a-z0-9][a-z0-9._-]*\\.(png|jpe?g|webp)$'
    AND name NOT LIKE '%..%'
  );
`;

async function main() {
  const { client, host } = createPgClient('DATABASE_URL');
  try {
    console.log(`Conectando ao banco (${host})...`);
    await client.connect();
    await client.query(SQL);
    console.log("Bucket 'assets' e políticas admin-only configurados com sucesso.");
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Erro ao configurar Storage:', error.message);
  process.exit(1);
});
