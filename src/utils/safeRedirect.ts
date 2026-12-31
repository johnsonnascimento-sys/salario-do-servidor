const ALLOWED_EXACT_ROUTES = new Set([
  '/',
  '/minha-area',
  '/minha-area/contracheques',
  '/minha-area/holerites',
  '/beta-access',
  '/apoiar',
  '/quem-somos',
  '/privacidade',
]);

const ALLOWED_ROUTE_PATTERNS = [
  /^\/minha-area\/contracheques\/[a-zA-Z0-9_-]+$/,
  /^\/minha-area\/holerites\/[a-zA-Z0-9_-]+$/,
  /^\/simulador\/[a-z0-9-]+$/i,
];

const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

export function sanitizeInternalRedirect(
  raw: string | null | undefined,
  fallback = '/minha-area'
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (CONTROL_CHAR_REGEX.test(trimmed)) return fallback;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, 'https://local.invalid');
  } catch {
    return fallback;
  }

  if (parsed.origin !== 'https://local.invalid') {
    return fallback;
  }

  const pathname = parsed.pathname.length > 1 ? parsed.pathname.replace(/\/+$/, '') : parsed.pathname;
  const isKnownRoute =
    ALLOWED_EXACT_ROUTES.has(pathname) ||
    ALLOWED_ROUTE_PATTERNS.some((pattern) => pattern.test(pathname));

  if (!isKnownRoute) {
    return fallback;
  }

  return `${pathname}${parsed.search}${parsed.hash}`;
}
