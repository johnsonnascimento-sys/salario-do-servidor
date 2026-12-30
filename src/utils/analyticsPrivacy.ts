import { pageview } from '@vercel/analytics';

const PRIVATE_PATHS = ['/admin', '/minha-area', '/acesso', '/login'];

/** Etapas do simulador contadas como páginas, porque o plano gratuito da Vercel não aceita eventos. */
export type SimulatorMilestone = 'resultado' | 'pdf' | 'excel';

let milestonePath: string | null = null;
const sentMilestones = new Set<string>();

/**
 * Endereço enviado à medição de acesso: só o caminho, sem parâmetros nem âncora, que podem trazer
 * escolhas da simulação ou dados de autenticação. Área pessoal e painel não são medidos.
 */
export function publicAnalyticsUrl(url: string): string | null {
  try {
    const { origin, pathname: currentPath } = new URL(url);
    const pathname = milestonePath ?? currentPath;
    const isPrivate = PRIVATE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
    return isPrivate ? null : `${origin}${pathname}`;
  } catch {
    return null;
  }
}

/**
 * Conta, uma vez por carregamento da página, quem chega ao resultado ou baixa um arquivo.
 * Só o órgão e a etapa são enviados, como em `/simulador/tst/resultado`.
 *
 * O caminho não vai em `pageview({ path })`: o script da Vercel o guardaria e o repetiria nas
 * páginas seguintes. Ele entra por `publicAnalyticsUrl`, chamada durante o próprio envio.
 */
export function trackSimulatorMilestone(orgSlug: string | undefined, milestone: SimulatorMilestone) {
  // `vai` indica que o script já carregou; antes disso o envio ficaria na fila e perderia o caminho.
  if (!orgSlug || !(window as { vai?: boolean }).vai) return;
  const path = `/simulador/${orgSlug}/${milestone}`;
  if (sentMilestones.has(path)) return;
  sentMilestones.add(path);
  milestonePath = path;
  try {
    pageview({});
  } catch {
    // A medição nunca interrompe a simulação nem o download.
  } finally {
    milestonePath = null;
  }
}
