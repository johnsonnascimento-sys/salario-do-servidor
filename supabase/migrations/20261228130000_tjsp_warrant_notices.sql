-- TJSP, fase 8, entrega 8b: cota e antecipação mensais das diligências da justiça gratuita, no poder 'JUDICIARIO_SP'.
-- Comunicados CG nº 243, 407, 774 e 960/2026 (NSCGJ, Tomo I, arts. 1.045 e 1.046), por mês de cumprimento.
-- Só acrescenta o que falta: valor já cadastrado ou editado prevalece. O órgão continua coming_soon. Reaplicar não muda nada.

BEGIN;

UPDATE public.power_config AS cfg
SET config_value = cfg.config_value || jsonb_build_object(
  'warrant_reimbursement', (patch.value->'warrant_reimbursement') || (cfg.config_value->'warrant_reimbursement'))
FROM (SELECT $tjsp_patch${
  "warrant_reimbursement": {
    "label": "Ressarcimento de diligências",
    "notices": [
      {
        "month": "2026-02",
        "quota_value": 94.59,
        "advance_amount": 2162.94,
        "source": "https://portal.tjsp.jus.br/Corregedoria/Comunicados/Comunicado?codigoComunicado=63265"
      },
      {
        "month": "2026-04",
        "quota_value": 95.25,
        "advance_amount": 2311.31,
        "source": "https://portal.tjsp.jus.br/Corregedoria/Comunicados/Comunicado?codigoComunicado=68137"
      },
      {
        "month": "2026-08",
        "quota_value": 95.91,
        "advance_amount": 2642.17,
        "source": "https://portal.tjsp.jus.br/Corregedoria/Comunicados/Comunicado?codigoComunicado=78481"
      },
      {
        "month": "2026-10",
        "quota_value": 97.83,
        "advance_amount": 2604.81,
        "source": "https://portal.tjsp.jus.br/Corregedoria/Comunicados/Comunicado?codigoComunicado=84100"
      }
    ]
  }
}$tjsp_patch$::jsonb AS value) AS patch
WHERE cfg.power_name = 'JUDICIARIO_SP' AND cfg.config_key = 'state_civil_payroll_rules' AND cfg.valid_to IS NULL;

COMMIT;
