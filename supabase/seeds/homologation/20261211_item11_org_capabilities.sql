-- Item 11: explicita as capacidades que ainda vinham do fallback em JMU e CJF.
-- Carga manual de homologação. Execute dentro da transação de provisionamento.
DO $item11$
DECLARE
  overrides constant jsonb := '{
    "cjf": {
      "dailies": {"normProfile": "cjf"},
      "overtime": {
        "weeklyHoursPresets": [
          {"hours": 40, "divisor": 200, "label": "40h semanais (Divisor 200) — Padrão da JF (art. 46, § 1º)", "shortLabel": "40h semanais (Divisor 200) — Padrão da JF"},
          {"hours": 35, "divisor": 175, "label": "35h semanais (Divisor 175) — Jornada especial de 35h"},
          {"hours": 30, "divisor": 150, "label": "30h semanais (Divisor 150) — Jornada especial de 30h"},
          {"hours": 20, "divisor": 100, "label": "20h semanais (Divisor 100) — Médicos / Odontólogos (Lei 9.436/97)"}
        ],
        "capNoticeRegular": "no art. 45, § 3º da Resolução CJF Nº 4/2008 (redação da Resolução CJF Nº 973/2025)"
      }
    },
    "jmu": {
      "dailies": {"normProfile": "stm"},
      "overtime": {
        "weeklyHoursPresets": [
          {"hours": 35, "divisor": 175, "label": "35h semanais (Divisor 175) — Padrão da JMU (art. 7º, § 1º, I)", "shortLabel": "35h semanais (Divisor 175) — Padrão da JMU"},
          {"hours": 30, "divisor": 150, "label": "30h semanais (Divisor 150) — Jornada especial (art. 7º, § 1º, II)"},
          {"hours": 20, "divisor": 100, "label": "20h semanais (Divisor 100) — Jornada especial (art. 7º, § 1º, III)"}
        ],
        "capNoticeRegular": "no art. 6º, caput da Resolução STM Nº 374/2025 (redação da Resolução STM nº 399/2026; limite de 50h no recesso forense)",
        "capNoticeRecess": "no art. 6º, § 1º da Resolução STM Nº 374/2025 para período de recesso forense"
      }
    }
  }'::jsonb;
  org record;
  capability_group record;
  field record;
  candidate jsonb;
  existing_value jsonb;
  field_path text[];
BEGIN
  FOR org IN SELECT key AS slug, value FROM jsonb_each(overrides) ORDER BY key LOOP
    SELECT configuration INTO STRICT candidate
      FROM public.org_config
      WHERE org_slug = org.slug AND power_name = 'PJU' AND status = 'active'
      FOR UPDATE;

    FOR capability_group IN SELECT key, value FROM jsonb_each(org.value) LOOP
      IF jsonb_typeof(candidate #> ARRAY['org_capabilities', capability_group.key]) IS DISTINCT FROM 'object' THEN
        RAISE EXCEPTION 'Grupo de capacidades ausente ou inválido para %: %', org.slug, capability_group.key;
      END IF;

      FOR field IN SELECT key, value FROM jsonb_each(capability_group.value) LOOP
        field_path := ARRAY['org_capabilities', capability_group.key, field.key];
        existing_value := candidate #> field_path;

        IF existing_value IS NULL THEN
          candidate := jsonb_set(candidate, field_path, field.value);
        ELSIF existing_value IS DISTINCT FROM field.value THEN
          RAISE EXCEPTION 'Capacidade já cadastrada diverge para %: %', org.slug, field_path;
        END IF;
      END LOOP;
    END LOOP;

    UPDATE public.org_config
      SET configuration = candidate
      WHERE org_slug = org.slug AND configuration IS DISTINCT FROM candidate;
  END LOOP;
END
$item11$;
