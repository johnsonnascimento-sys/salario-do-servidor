const PRIVATE_PATHS = ['/admin', '/minha-area', '/acesso', '/login'];

/**
 * Endereço enviado à medição de acesso: só o caminho, sem parâmetros nem âncora, que podem trazer
 * escolhas da simulação ou dados de autenticação. Área pessoal e painel não são medidos.
 */
export function publicAnalyticsUrl(url: string): string | null {
  try {
    const { origin, pathname } = new URL(url);
    const isPrivate = PRIVATE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
    return isPrivate ? null : `${origin}${pathname}`;
  } catch {
    return null;
  }
}
