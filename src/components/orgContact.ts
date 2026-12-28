export const CONTACT_EMAIL = 'contato@salariodoservidor.com.br';

export function buildOrgPriorityMailto(orgLabel: string): string {
  const label = orgLabel.trim();
  const subject = `Solicitação de prioridade: ${label}`;
  const body = `Olá,\n\nGostaria de pedir prioridade para as normas próprias de: ${label}.\n\nCargo/carreira (opcional): `;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
