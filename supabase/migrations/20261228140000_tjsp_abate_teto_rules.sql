-- TJSP, fase 9: matriz de rubricas do abate-teto (CE/SP, art. 115, XII e § 7º; Resolução CNJ nº 14/2006, arts. 2º a 4º), no poder 'JUDICIARIO_SP'.
-- A ativação fica DESLIGADA: a folha só mostra a estimativa e o líquido não muda. Verba sem norma que a classifique fica 'pending'.
-- Só acrescenta o que falta: valor já cadastrado ou editado prevalece. O órgão continua coming_soon. Reaplicar não muda nada.

BEGIN;

INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
SELECT 'JUDICIARIO_SP', entries.config_key, entries.config_value, DATE '2026-03-01', NULL
FROM (VALUES
    ('abate_teto_rules', $json${
      "versions": [
        {
          "valid_from": "2026-03-01",
          "valid_to": null,
          "source": "https://atos.cnj.jus.br/atos/detalhar/178",
          "rubrics": {
            "padrao": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "gj": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "parcela_fixa": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "diferenca_gabinete": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "retej": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "decimos": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "diferenca_comissao": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, II, f"
            },
            "gdac": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "pesquisador": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "estenotipista": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "representacao": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "aq_permanente": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "aq_incorporado": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "aq_nao_incorporado": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "quinquenio_permanente": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "quinquenio_nao_incorporado": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "sexta_permanente": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "sexta_nao_incorporada": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "insalubridade": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"
            },
            "substituicao": {
              "kind": "monthly",
              "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, II, c"
            },
            "abono_permanencia": {
              "kind": "pending",
              "provision": "Resolução CNJ nº 14/2006, art. 4º, IV, exclui; há decisões em contrário (A conferir)"
            },
            "alimentacao": {
              "kind": "excluded",
              "provision": "Resolução CNJ nº 14/2006, art. 4º, I, b (A conferir)"
            },
            "transporte": {
              "kind": "excluded",
              "provision": "Resolução CNJ nº 14/2006, art. 4º, I, g (A conferir)"
            },
            "saude": {
              "kind": "excluded",
              "provision": "Resolução CNJ nº 14/2006, art. 4º, III, b (A conferir)"
            },
            "creche": {
              "kind": "excluded",
              "provision": "Resolução CNJ nº 14/2006, art. 4º, III, a (A conferir)"
            },
            "filho_deficiencia": {
              "kind": "pending",
              "provision": "Não é citada na Resolução CNJ nº 14/2006, art. 4º; falta lei que a diga indenizatória (CE/SP, art. 115, § 7º)"
            },
            "pecunia": {
              "kind": "excluded",
              "provision": "Resolução CNJ nº 14/2006, art. 4º, I, h e j (A conferir)"
            },
            "diligencias": {
              "kind": "pending",
              "provision": "Não é citada na Resolução CNJ nº 14/2006, art. 4º; falta lei que a diga indenizatória (CE/SP, art. 115, § 7º)"
            },
            "decimo_terceiro": {
              "kind": "separate",
              "provision": "Resolução CNJ nº 14/2006, art. 3º, II"
            },
            "terco_ferias": {
              "kind": "separate",
              "provision": "Resolução CNJ nº 14/2006, art. 3º, III"
            }
          }
        }
      ]
    }$json$::jsonb),
    ('abate_teto_activation', $json${
      "versions": [
        {
          "valid_from": "2026-03-01",
          "valid_to": null,
          "enabled": false
        }
      ]
    }$json$::jsonb)
) AS entries(config_key, config_value)
WHERE NOT EXISTS (
  SELECT 1 FROM public.power_config AS cfg
  WHERE cfg.power_name = 'JUDICIARIO_SP' AND cfg.config_key = entries.config_key AND cfg.valid_to IS NULL
);

COMMIT;
