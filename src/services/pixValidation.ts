export const ALLOWED_PIX_QR_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const ALLOWED_PIX_QR_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp'] as const;
export const MAX_PIX_QR_BYTES = 2 * 1024 * 1024;

const PLACEHOLDER_PIX_KEYS = new Set(['seu-pix-aqui@email.com']);
const RELATIVE_QR_PATH_REGEX = /^qrcodes\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.(png|jpe?g|webp)$/i;
const PUBLIC_STORAGE_QR_PATH_REGEX =
  /^\/storage\/v1\/object\/public\/assets\/qrcodes\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.(png|jpe?g|webp)$/i;
const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/;

export function validatePixKey(rawValue: string | null | undefined): string | null {
  if (!rawValue) return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;
  if (PLACEHOLDER_PIX_KEYS.has(trimmed.toLowerCase())) return null;
  if (CONTROL_CHARS_REGEX.test(trimmed)) return null;
  if (trimmed.length < 5 || trimmed.length > 512) return null;
  return trimmed;
}

export function resolveTrustedPixQrUrl(
  rawValue: string | null | undefined,
  supabaseUrl: string
): string | null {
  if (!rawValue || !supabaseUrl) return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;
  if (trimmed.toLowerCase().startsWith('data:')) return null;
  if (trimmed.includes('..') || CONTROL_CHARS_REGEX.test(trimmed)) return null;

  let trustedOrigin: string;
  try {
    const parsedSupabase = new URL(supabaseUrl);
    if (parsedSupabase.protocol !== 'https:') return null;
    trustedOrigin = parsedSupabase.origin;
  } catch {
    return null;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') return null;
      if (parsed.origin !== trustedOrigin) return null;
      if (parsed.search || parsed.hash) return null;
      if (parsed.pathname.includes('..')) return null;
      if (!PUBLIC_STORAGE_QR_PATH_REGEX.test(parsed.pathname)) return null;
      return `${trustedOrigin}${parsed.pathname}`;
    } catch {
      return null;
    }
  }

  const withoutLeadingSlash = trimmed.replace(/^\/+/, '');
  const withoutBucketPrefix = withoutLeadingSlash.replace(/^assets\/+/i, '');
  const normalizedPath = withoutBucketPrefix.toLowerCase().startsWith('qrcodes/')
    ? `qrcodes/${withoutBucketPrefix.slice('qrcodes/'.length)}`
    : `qrcodes/${withoutBucketPrefix}`;

  if (!RELATIVE_QR_PATH_REGEX.test(normalizedPath)) return null;
  return `${trustedOrigin}/storage/v1/object/public/assets/${normalizedPath}`;
}

export type PixQrFileValidation =
  | { valid: true; ext: string; reason?: never }
  | { valid: false; ext?: never; reason: string };

export function validatePixQrFile(file: {
  name: string;
  type: string;
  size: number;
}): PixQrFileValidation {
  if (!file || typeof file.name !== 'string') {
    return { valid: false, reason: 'Arquivo inválido.' };
  }

  if (file.size <= 0 || file.size > MAX_PIX_QR_BYTES) {
    return { valid: false, reason: 'O QR Code deve ter entre 1 byte e 2 MB.' };
  }

  const normalizedType = (file.type || '').trim().toLowerCase();
  if (!(ALLOWED_PIX_QR_MIME_TYPES as readonly string[]).includes(normalizedType)) {
    return { valid: false, reason: 'Formato não permitido. Envie PNG, JPEG ou WebP.' };
  }

  const lastDot = file.name.lastIndexOf('.');
  const ext = lastDot >= 0 ? file.name.slice(lastDot + 1).trim().toLowerCase() : '';
  if (!(ALLOWED_PIX_QR_EXTENSIONS as readonly string[]).includes(ext)) {
    return { valid: false, reason: 'Extensão de arquivo inválida. Use .png, .jpg, .jpeg ou .webp.' };
  }

  const mimeMatchesExt =
    (ext === 'png' && normalizedType === 'image/png') ||
    ((ext === 'jpg' || ext === 'jpeg') && normalizedType === 'image/jpeg') ||
    (ext === 'webp' && normalizedType === 'image/webp');

  if (!mimeMatchesExt) {
    return { valid: false, reason: 'O tipo MIME não corresponde à extensão do arquivo.' };
  }

  return { valid: true, ext };
}
