-- Remove o registro legado genérico 'pju' da tabela org_config.
-- 'PJU' é um Poder em power_config, não um órgão individual no catálogo público.
DELETE FROM public.org_config
WHERE org_slug = 'pju';
