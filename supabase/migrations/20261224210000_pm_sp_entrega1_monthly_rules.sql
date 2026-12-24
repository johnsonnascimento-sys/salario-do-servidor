-- PM-SP, Entrega 1: folha mensal, graus de insalubridade, remoção do limite artificial de quinquênios,
-- premissa contributiva condicional do pro labore e denominações por competência em career_catalog.
-- Mantém as 19 chaves de salary_bases e mantém abate_teto_activation DESLIGADA.
-- Fontes: LC nº 731/1993, LC nº 1.425/2025, Lei nº 18.441/2026, Lei nº 18.442/2026, LC nº 432/1985.

BEGIN;

UPDATE public.power_config
SET config_value = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(
        config_value,
        '{hazard_pay,versions,0}',
        (config_value->'hazard_pay'->'versions'->0) || $hazard${
          "degrees": {
            "minimo": 196.38,
            "medio": 392.81,
            "maximo": 785.67
          },
          "default_degree": "maximo"
        }$hazard$::jsonb,
        true
      ),
      '{service_time,max_input_periods}',
      'null'::jsonb,
      true
    ),
    '{service_time,versions,0,sixth_includes_hazard_pending}',
    '"P-01"'::jsonb,
    true
  ),
  '{pro_labore,pension_contribution_default}',
  'true'::jsonb,
  true
)
WHERE power_name = 'MILITAR_SP'
  AND config_key = 'military_payroll_rules'
  AND valid_to IS NULL
  AND NOT (config_value->'hazard_pay'->'versions'->0 ? 'degrees');

UPDATE public.power_config
SET config_value = config_value || $ranks${
  "rank_versions": [
    {
      "valid_from": "2025-07-01",
      "valid_to": "2026-11-30",
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2026/lei-18441-02.04.2026.html",
      "cargo_labels": {
        "oficial": "Oficial PM",
        "praca_especial": "Aspirante e Aluno-Oficial",
        "praca": "Praça PM"
      },
      "padrao_labels": {
        "Comandante-Geral": { "label": "Comandante-Geral", "standardCode": "PM 40" },
        "Coronel": { "label": "Coronel", "standardCode": "PM 16" },
        "Tenente-Coronel": { "label": "Tenente-Coronel", "standardCode": "PM 15" },
        "Major": { "label": "Major", "standardCode": "PM 14" },
        "Capitão": { "label": "Capitão", "standardCode": "PM 13" },
        "1º Tenente": { "label": "1º Tenente", "standardCode": "PM 12" },
        "2º Tenente": { "label": "2º Tenente", "standardCode": "PM 11" },
        "Aspirante a Oficial": { "label": "Aspirante a Oficial", "standardCode": "PM 29" },
        "Aluno-Oficial 4º ano": { "label": "Aluno-Oficial 4º ano", "standardCode": "PM 38" },
        "Aluno-Oficial 3º ano": { "label": "Aluno-Oficial 3º ano", "standardCode": "PM 37" },
        "Aluno-Oficial 2º ano": { "label": "Aluno-Oficial 2º ano", "standardCode": "PM 36" },
        "Aluno-Oficial 1º ano": {
          "label": "Aluno-Oficial 1º ano",
          "standardCode": "PM 33",
          "note": "Anexo III da Lei nº 18.441/2026 grafou PM 35 por erro tipográfico; valor preservado em R$ 2.337,49 (Lei nº 18.442/2026 usa PM 33)."
        },
        "Subtenente": { "label": "Subtenente", "standardCode": "PM 28" },
        "1º Sargento": { "label": "1º Sargento", "standardCode": "PM 27" },
        "2º Sargento": { "label": "2º Sargento", "standardCode": "PM 26" },
        "3º Sargento": { "label": "3º Sargento", "standardCode": "PM 25" },
        "Cabo": { "label": "Cabo", "standardCode": "PM 24" },
        "Soldado": { "label": "Soldado", "standardCode": "PM 23" },
        "Aluno-Soldado": { "label": "Aluno-Soldado", "standardCode": "PM 22" }
      }
    },
    {
      "valid_from": "2026-12-01",
      "valid_to": null,
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2026/lei-18442-02.04.2026.html",
      "cargo_labels": {
        "oficial": "Oficial PM",
        "praca_especial": "Aspirante e Cadete (CFO)",
        "praca": "Praça PM"
      },
      "padrao_labels": {
        "Comandante-Geral": { "label": "Comandante-Geral", "standardCode": "PM 40" },
        "Coronel": { "label": "Coronel", "standardCode": "PM 16" },
        "Tenente-Coronel": { "label": "Tenente-Coronel", "standardCode": "PM 15" },
        "Major": { "label": "Major", "standardCode": "PM 14" },
        "Capitão": { "label": "Capitão", "standardCode": "PM 13" },
        "1º Tenente": {
          "label": "1º Tenente",
          "standardCode": "PM 12",
          "note": "No regime novo (Lei nº 18.442/2026, art. 8º), o QOS ingressa como 1º Tenente PM (PM 12)."
        },
        "2º Tenente": { "label": "2º Tenente", "standardCode": "PM 11" },
        "Aspirante a Oficial": { "label": "Aspirante a Oficial", "standardCode": "PM 29" },
        "Aluno-Oficial 4º ano": { "label": "Cadete 4º CFO", "standardCode": "PM 38" },
        "Aluno-Oficial 3º ano": { "label": "Cadete 3º CFO", "standardCode": "PM 37" },
        "Aluno-Oficial 2º ano": { "label": "Cadete 2º CFO", "standardCode": "PM 36" },
        "Aluno-Oficial 1º ano": {
          "label": "Cadete 1º CFO",
          "standardCode": "PM 33",
          "note": "Lei nº 18.442/2026 fixa PM 33; o PM 35 no Anexo III da Lei nº 18.441/2026 é erro tipográfico com o mesmo valor (R$ 2.337,49)."
        },
        "Subtenente": { "label": "Subtenente", "standardCode": "PM 28" },
        "1º Sargento": { "label": "1º Sargento", "standardCode": "PM 27" },
        "2º Sargento": { "label": "2º Sargento", "standardCode": "PM 26" },
        "3º Sargento": { "label": "3º Sargento", "standardCode": "PM 25" },
        "Cabo": { "label": "Cabo", "standardCode": "PM 24" },
        "Soldado": {
          "label": "Soldado",
          "standardCode": "PM 23",
          "note": "Escalonamento para Cabo (15/12/2026 a 15/12/2028) depende de requisitos e ato administrativo; não há promoção automática."
        },
        "Aluno-Soldado": { "label": "Aluno-Soldado", "standardCode": "PM 22" }
      },
      "blocked_ranks": [
        {
          "key": "Subcomandante PM",
          "cargo": "oficial",
          "label": "Subcomandante PM",
          "standardCode": "PM 39",
          "status": "NC",
          "reason": "Padrão PM 39 (Subcomandante PM) não consta em salary_bases nem possui valor oficial confirmado; mantido bloqueado sem presumir PM 16 ou PM 40."
        }
      ],
      "course_notes": [
        "CHOE, CHO-MUS e CFS preservam a remuneração anterior durante o curso.",
        "Editais anteriores, acesso do QOEM e ingresso no oficialato de QOE/QOM seguem regras próprias."
      ]
    }
  ]
}$ranks$::jsonb
WHERE power_name = 'MILITAR_SP'
  AND config_key = 'career_catalog'
  AND valid_to IS NULL
  AND NOT (config_value ? 'rank_versions');

COMMIT;
