-- TJSP: abre o simulador em beta, por decisão do responsável, sem conferência com holerite real (decisão D-09, alternativa).
-- Só muda o status e a descrição de quem ainda está em preparação. A descrição editada no painel fica. Reaplicar não muda nada.
-- Nenhum cálculo muda, e o abate-teto continua desligado.

BEGIN;

UPDATE public.org_config
SET status = 'beta',
    description = CASE
      WHEN description = 'Servidores do Tribunal de Justiça do Estado de São Paulo. Simulador em preparação.'
        THEN 'Servidores do Tribunal de Justiça do Estado de São Paulo. Versão beta, ainda não conferida com holerite real.'
      ELSE description
    END
WHERE org_slug = 'tjsp' AND status = 'coming_soon';

COMMIT;
