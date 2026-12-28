-- Foco no PJU e no MPU (src/docs/PLANO_FOCO_PJU_MPU_2026-12-28.md, entrega 2a).
-- Arquiva os 35 órgãos do Executivo, do Legislativo e da esfera estadual: saem do catálogo público, e o simulador
-- do TJSP e o da PMESP mostram o aviso de encerramento.
-- Aplicar SÓ depois de publicar o código que entende `archived`. O código anterior mostraria "órgão não encontrado".
-- Nenhuma configuração, tabela ou ficha normativa é apagada, e nenhum cálculo muda. Reaplicar não muda nada.
--
-- Volta (a restrição e a view podem ficar como estão):
--   UPDATE public.org_config
--   SET status = CASE WHEN org_slug IN ('pmesp', 'tjsp') THEN 'beta' ELSE 'coming_soon' END
--   WHERE status = 'archived';

BEGIN;

ALTER TABLE public.org_config DROP CONSTRAINT IF EXISTS org_config_status_check;
ALTER TABLE public.org_config ADD CONSTRAINT org_config_status_check
  CHECK (status IN ('active', 'beta', 'coming_soon', 'archived'));

-- Mesmas colunas, ordem e permissões; só deixa de listar os arquivados.
CREATE OR REPLACE VIEW public.public_org_catalog
WITH (security_invoker = true) AS
SELECT
  org_slug,
  org_name,
  COALESCE(NULLIF(trim(short_name), ''), upper(org_slug)) AS short_name,
  power_name,
  sphere,
  branch,
  status,
  description,
  display_order
FROM public.org_config
WHERE status <> 'archived'
ORDER BY
  CASE status
    WHEN 'active' THEN 0
    WHEN 'beta' THEN 1
    ELSE 2
  END,
  display_order ASC,
  org_name ASC;

UPDATE public.org_config
SET status = 'archived'
WHERE status <> 'archived'
  AND org_slug IN (
    'pmesp', 'tjsp',
    'camara', 'senado', 'tcu',
    'agu', 'anac', 'anatel', 'aneel', 'anvisa', 'bcb', 'cgu', 'cvm', 'dnit', 'fazenda',
    'ibama', 'ibge', 'icmbio', 'inss', 'ipea', 'mapa', 'mcti', 'md', 'mec', 'mgi',
    'mjsp', 'mma', 'mme', 'mpo', 'mre', 'ms', 'mte', 'pf', 'prf', 'rfb'
  );

DO $check$
DECLARE
  unexpected text;
BEGIN
  SELECT string_agg(org_slug || ' (' || status || ')', ', ' ORDER BY org_slug) INTO unexpected
  FROM public.org_config
  WHERE (branch IN ('pju', 'mpu')) = (status = 'archived');
  IF unexpected IS NOT NULL THEN
    RAISE EXCEPTION 'Situação inesperada após o arquivamento: %', unexpected;
  END IF;
END;
$check$;

COMMIT;
