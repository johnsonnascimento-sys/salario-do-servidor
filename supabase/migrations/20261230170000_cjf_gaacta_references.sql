-- GAACTA na Justiça Federal: as referências passam a citar as normas do CJF.
-- Resolução CJF nº 986/2026 (Conselho) e nº 987/2026 (1º e 2º graus). Percentual e vigência não mudam.
-- As duas resoluções não vedam o acúmulo com serviço extraordinário, por isso a referência do STM sai.
DO $migration$
DECLARE
  old_rule constant text := 'Resolução STM nº 397/2026 / JF (CJ-1 a CJ-4); efeitos a partir de 01/06/2026';
  old_source constant text := 'Resolução CJF nº 986/2026, arts. 2º e 3º; limitada às estruturas do Conselho da Justiça Federal';
BEGIN
  UPDATE public.org_config
    SET configuration = jsonb_set(configuration, '{gaacta_rules,versions,0,reference}',
      to_jsonb('Resoluções CJF nº 986/2026 (Conselho) e nº 987/2026 (1º e 2º graus), arts. 2º, 3º e 7º'::text))
    WHERE org_slug = 'cjf' AND configuration #>> '{gaacta_rules,versions,0,reference}' = old_rule;

  UPDATE public.org_config
    SET configuration = jsonb_set(configuration, '{commission_rules,gaacta_source,label}',
      to_jsonb('Resoluções CJF nº 986/2026 (Conselho) e nº 987/2026 (1º e 2º graus), arts. 2º e 3º'::text))
    WHERE org_slug = 'cjf' AND configuration #>> '{commission_rules,gaacta_source,label}' = old_source;

  UPDATE public.org_config
    SET configuration = configuration #- '{org_capabilities,overtime,gaactaIncompatibilityReference}'
    WHERE org_slug = 'cjf'
      AND configuration #>> '{org_capabilities,overtime,gaactaIncompatibilityReference}' = 'Res. STM nº 397/2026, art. 6º';
END
$migration$;
