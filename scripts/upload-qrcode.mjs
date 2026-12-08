// Script administrativo para publicar QR Code oficial do Pix no bucket assets.
// Requer variáveis de ambiente: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e PIX_KEY.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { requireSecretEnv } from './lib/pg-client.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_BYTES = 2 * 1024 * 1024;
const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

async function main() {
  const supabaseUrl = requireSecretEnv('SUPABASE_URL');
  const serviceRoleKey = requireSecretEnv('SUPABASE_SERVICE_ROLE_KEY');
  const pixKey = requireSecretEnv('PIX_KEY');
  const qrCodeFile = process.env.PIX_QRCODE_FILE?.trim()
    || path.join(__dirname, '../novo design/QR Code Pix Oficial.jpeg');

  if (!fs.existsSync(qrCodeFile)) {
    throw new Error(`Arquivo de QR Code não encontrado: ${qrCodeFile}`);
  }

  const ext = path.extname(qrCodeFile).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    throw new Error(`Formato não permitido (${ext}). Use .png, .jpg, .jpeg ou .webp.`);
  }

  const stats = fs.statSync(qrCodeFile);
  if (stats.size <= 0 || stats.size > MAX_BYTES) {
    throw new Error(`Tamanho de arquivo inválido (${stats.size} bytes). Limite máximo: ${MAX_BYTES} bytes.`);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const fileBuffer = fs.readFileSync(qrCodeFile);
  const fileName = `pix-qrcode-oficial-${Date.now()}${ext}`;
  const filePath = `qrcodes/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from('assets')
    .upload(filePath, fileBuffer, {
      contentType,
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Erro no upload: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from('assets').getPublicUrl(filePath);
  const publicUrl = data.publicUrl;

  const { error: settingsError } = await supabase.from('site_settings').upsert(
    [
      { key: 'pix_key', value: pixKey, updated_at: new Date().toISOString() },
      { key: 'pix_qrcode_url', value: publicUrl, updated_at: new Date().toISOString() },
    ],
    { onConflict: 'key' }
  );

  if (settingsError) {
    await supabase.storage.from('assets').remove([filePath]);
    throw new Error(`Erro ao atualizar site_settings: ${settingsError.message}`);
  }

  console.log(`QR Code publicado com sucesso: ${publicUrl}`);
}

main().catch((error) => {
  console.error('Erro ao publicar QR Code:', error.message);
  process.exit(1);
});
