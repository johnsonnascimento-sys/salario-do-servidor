-- TJSP, subfase 11d: correções da revisão independente (src/docs/tjsp/revisao/DIVERGENCIAS.md), no poder 'JUDICIARIO_SP'.
-- V-08: Auxiliar e Oficial de Gabinete Judiciário exigem ensino médio (LC nº 1.111/2010, Anexo VII, Subanexo 2).
-- V-13: GDAC, Pesquisador e Estenotipista são não incorporadas e ficam fora da base padrão da SPPREV (Comunicado SGP nº 87/2025, item 7).
-- V-20: insalubridade entra na SPPREV de quem optou pela base ampliada (LC nº 1.012/2007, art. 8º, § 2º; Comunicado SGP nº 87/2025).
-- Troca só o valor antigo: se o banco tiver outro, ele fica. O órgão continua coming_soon. Reaplicar não muda nada.

BEGIN;

UPDATE public.power_config AS cfg
SET config_value = jsonb_set(cfg.config_value, '{versions}', (
  SELECT jsonb_agg(jsonb_set(version.item, '{positions}', (
    SELECT jsonb_agg(CASE
      WHEN fix.value IS NOT NULL AND position.item->>'required_education' = fix.value->>'from'
        THEN jsonb_set(position.item, '{required_education}', fix.value->'to')
      ELSE position.item END ORDER BY position.ord)
    FROM jsonb_array_elements(version.item->'positions') WITH ORDINALITY AS position(item, ord)
    LEFT JOIN jsonb_array_elements(patch.value->'required_education') AS fix(value) ON fix.value->>'id' = position.item->>'id'
  )) ORDER BY version.ord)
  FROM jsonb_array_elements(cfg.config_value->'versions') WITH ORDINALITY AS version(item, ord)))
FROM (SELECT $tjsp_positions${
  "required_education": [
    {"id": "auxiliar_de_gabinete_judiciario", "from": "superior", "to": "medio"},
    {"id": "oficial_de_gabinete_judiciario", "from": "superior", "to": "medio"}
  ]
}$tjsp_positions$::jsonb AS value) AS patch
WHERE cfg.power_name = 'JUDICIARIO_SP' AND cfg.config_key = 'state_civil_positions' AND cfg.valid_to IS NULL;

UPDATE public.power_config AS cfg
SET config_value = cfg.config_value || jsonb_build_object(
  'rubrics', (
    SELECT jsonb_agg(CASE
      WHEN fix.value IS NOT NULL AND rubric.item->'bases'->>'spprev' = fix.value->>'from'
        THEN jsonb_set(rubric.item, '{bases,spprev}', fix.value->'to')
      ELSE rubric.item END ORDER BY rubric.ord)
    FROM jsonb_array_elements(cfg.config_value->'rubrics') WITH ORDINALITY AS rubric(item, ord)
    LEFT JOIN jsonb_array_elements(patch.value->'spprev') AS fix(value) ON fix.value->>'id' = rubric.item->>'id'))
FROM (SELECT $tjsp_rules${
  "spprev": [
    {"id": "gdac", "from": "yes", "to": "option_off"},
    {"id": "pesquisador", "from": "yes", "to": "option_off"},
    {"id": "estenotipista", "from": "yes", "to": "option_off"},
    {"id": "insalubridade", "from": "no", "to": "option_off"}
  ]
}$tjsp_rules$::jsonb AS value) AS patch
WHERE cfg.power_name = 'JUDICIARIO_SP' AND cfg.config_key = 'state_civil_payroll_rules' AND cfg.valid_to IS NULL;

COMMIT;
