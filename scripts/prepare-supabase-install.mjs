import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('../supabase/', import.meta.url);
const cutoff = '20261210004500';
const read = path => readFileSync(new URL(path, root), 'utf8').replace(/^\uFEFF/, '');

export function installationMigrations() {
  const baseline = read('baseline/20261210_public_schema.sql');
  const grantMarker = '-- Table grants';
  if (!baseline.includes(grantMarker)) throw new Error('Baseline sem seção de concessões.');
  const storage = read('migrations/20261207220000_p0_hardening_site_settings_and_storage.sql')
    .match(/^CREATE POLICY assets_qrcodes_admin_select[\s\S]*?(?=^COMMIT;)/m);
  if (!storage) throw new Error('Políticas originais de Storage ausentes.');

  const sql = `
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p', 'v', 'm', 'f'))
    OR EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'assets') THEN
    RAISE EXCEPTION 'Baseline requer um projeto Supabase vazio';
  END IF;
END;
$$;
SET LOCAL search_path = public, extensions;
${baseline.replace(grantMarker, () => `
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated, service_role;
DO $$
DECLARE routine regprocedure;
BEGIN
  FOR routine IN
    SELECT oid::regprocedure FROM pg_proc
    WHERE pronamespace = 'public'::regnamespace AND prokind = 'f'
      AND NOT EXISTS (SELECT 1 FROM pg_depend
        WHERE classid = 'pg_proc'::regclass AND objid = pg_proc.oid AND deptype = 'e')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated, service_role', routine);
  END LOOP;
END;
$$;
`)}
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.hook_before_user_created(jsonb) TO supabase_auth_admin;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('assets', 'assets', true, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp']);
${storage[0]}
-- Minimal catalog prerequisites for the JMU/CJF incrementals on a fresh install.
-- Full payroll configuration is provisioned separately.
INSERT INTO public.org_config (org_slug, org_name, short_name, power_name, display_order, configuration)
VALUES
  ('jmu', 'Justiça Militar da União', 'JMU', 'PJU', 10, '{"org_capabilities":{}}'::jsonb),
  ('cjf', 'Justiça Federal (CJF e TRFs)', 'CJF / TRFs', 'PJU', 20, '{"org_capabilities":{}}'::jsonb);
SET check_function_bodies = on;
`;
  const migrations = new Map([[`${cutoff}_installation_baseline.sql`, sql]]);
  const versions = new Set();
  for (const file of readdirSync(new URL('migrations/', root)).sort()) {
    const version = file.match(/^(\d+)_.*\.sql$/)?.[1];
    if (!version || version <= cutoff) continue;
    if (version.length !== cutoff.length || versions.has(version)) {
      throw new Error(`Versão incremental inválida ou repetida: ${file}`);
    }
    versions.add(version);
    migrations.set(file, read(`migrations/${file}`));
  }
  return migrations;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const workdir = process.argv[2];
  if (!workdir || !readdirSync(workdir).includes('supabase')) {
    throw new Error('Informe o diretório de um projeto Supabase descartável já inicializado.');
  }
  const destination = join(workdir, 'supabase', 'migrations');
  const migrations = installationMigrations();
  mkdirSync(destination, { recursive: true });
  if (readdirSync(destination).length) throw new Error('O diretório de migrations deve estar vazio.');
  for (const [file, sql] of migrations) writeFileSync(join(destination, file), sql, { flag: 'wx' });
  console.log(`${migrations.size} migration(s) preparadas em ${destination}.`);
}
