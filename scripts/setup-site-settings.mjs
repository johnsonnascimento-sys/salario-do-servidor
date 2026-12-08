// Script administrativo sincronizado com a migration P0 para configurar site_settings.
// Requer variável de ambiente: DATABASE_URL (nunca hardcoded no Git).
import { createPgClient } from './lib/pg-client.mjs';

const SQL = `
CREATE TABLE IF NOT EXISTS public.site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read" ON public.site_settings;
DROP POLICY IF EXISTS "Allow authenticated update" ON public.site_settings;
DROP POLICY IF EXISTS "Allow authenticated insert" ON public.site_settings;
DROP POLICY IF EXISTS site_settings_public_read_donation ON public.site_settings;
DROP POLICY IF EXISTS site_settings_admin_all ON public.site_settings;

REVOKE ALL ON TABLE public.site_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.site_settings TO authenticated;

CREATE POLICY site_settings_public_read_donation ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (key IN ('pix_key', 'pix_qrcode_url'));

CREATE POLICY site_settings_admin_all ON public.site_settings
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());
`;

async function main() {
  const { client, host } = createPgClient('DATABASE_URL');
  try {
    console.log(`Conectando ao banco (${host})...`);
    await client.connect();
    await client.query(SQL);
    console.log('Tabela public.site_settings e políticas admin-only configuradas com sucesso.');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Erro ao configurar site_settings:', error.message);
  process.exit(1);
});
