-- PM-SP, etapa 7: publica o simulador em beta. O abate-teto segue desligado; sem conferência com holerite real.

BEGIN;

UPDATE public.org_config
SET status = 'beta',
    description = 'Militares da ativa da Polícia Militar do Estado de São Paulo (LC nº 731/1993 e Lei nº 18.441/2026). Versão beta, a conferir com o holerite.'
WHERE org_slug = 'pm-sp' AND status = 'coming_soon';

COMMIT;
