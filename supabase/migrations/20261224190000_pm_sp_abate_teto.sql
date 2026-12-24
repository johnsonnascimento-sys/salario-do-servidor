-- PM-SP, etapa 6: matriz de rubricas do abate-teto (CE/SP, art. 115, XII; CF, art. 37, XI e § 11).
-- A ativação fica DESLIGADA até a homologação. Não altera a matriz nem a ativação da JMU e do CJF.

BEGIN;

INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
SELECT 'MILITAR_SP', 'abate_teto_rules', $rules${
  "versions": [
    {
      "valid_from": "2025-07-01",
      "valid_to": null,
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/constituicao/1989/compilacao-constituicao-0-05.10.1989.html",
      "rubrics": {
        "vencimento": {
          "kind": "monthly",
          "provision": "CE/SP, art. 115, XII"
        },
        "gaj": {
          "kind": "monthly",
          "provision": "CE/SP, art. 115, XII"
        },
        "proLabore": {
          "kind": "monthly",
          "provision": "CE/SP, art. 115, XII"
        },
        "insalubridade": {
          "kind": "monthly",
          "provision": "CE/SP, art. 115, XII"
        },
        "quinquenios": {
          "kind": "monthly",
          "provision": "CE/SP, art. 115, XII"
        },
        "sextaParte": {
          "kind": "monthly",
          "provision": "CE/SP, art. 115, XII"
        },
        "dejem": {
          "kind": "excluded",
          "provision": "CF, art. 37, § 11; LC nº 1.227/2013, art. 3º (A conferir)"
        },
        "atividadeDelegada": {
          "kind": "excluded",
          "provision": "Paga por convênio municipal; enquadramento A conferir"
        },
        "diariaAlimentacao": {
          "kind": "excluded",
          "provision": "CF, art. 37, § 11; Decreto nº 64.744/2020 (A conferir)"
        },
        "decimoTerceiro": {
          "kind": "separate",
          "provision": "CE/SP, art. 115, XII; apurado à parte (A conferir)"
        },
        "ferias": {
          "kind": "separate",
          "provision": "CE/SP, art. 115, XII; apurado à parte (A conferir)"
        }
      }
    }
  ]
}$rules$::jsonb, DATE '2025-07-01', NULL
WHERE NOT EXISTS (
  SELECT 1 FROM public.power_config
  WHERE power_name = 'MILITAR_SP' AND config_key = 'abate_teto_rules' AND valid_to IS NULL
);

UPDATE public.org_config
SET configuration = coalesce(configuration, '{}'::jsonb)
  || jsonb_build_object('abate_teto_activation', $activation${"versions": [{"valid_from": "2025-07-01", "valid_to": null, "enabled": false}]}$activation$::jsonb)
WHERE org_slug = 'pm-sp' AND NOT coalesce(configuration, '{}'::jsonb) ? 'abate_teto_activation';

COMMIT;
