-- PM-SP, Entrega 5: enquadramento de todos os créditos no teto e teto de 2027 a conferir.
-- Teto: CE/SP, art. 115, XII; CF, art. 37, XI e § 11; STF, Tema 639.
-- "pending": enquadramento não confirmado; fica fora da soma, com aviso e excesso simulado (P-03, P-04, P-09).
-- P-08: a Lei nº 18.385/2025 vale só para 2026. O PL nº 964/2026 não é lei e não é usado como parâmetro.
-- NÃO altera abate_teto_activation, que continua DESLIGADA. Reaplicar não desfaz edição posterior.

BEGIN;

UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{versions,0,rubrics}', (config_value->'versions'->0->'rubrics') || $ceiling_e5${
  "dejem": {
    "kind": "pending",
    "provision": "LC nº 1.227/2013, art. 3º; exclusão do teto não confirmada"
  },
  "atividadeDelegada": {
    "kind": "pending",
    "provision": "Paga por convênio municipal; enquadramento não confirmado"
  },
  "gamMunicipal": {
    "kind": "pending",
    "provision": "Paga pela Prefeitura; enquadramento não confirmado (P-03)"
  },
  "bancasExaminadoras": {
    "kind": "pending",
    "provision": "Decreto nº 38.542/1994, art. 3º; enquadramento não confirmado (P-04)"
  },
  "comissoesExaminadoras": {
    "kind": "pending",
    "provision": "Decreto nº 38.542/1994, art. 3º; enquadramento não confirmado (P-04)"
  },
  "bonificacaoResultados": {
    "kind": "pending",
    "provision": "LC nº 1.245/2014; enquadramento não confirmado"
  },
  "rubricaAvulsa": {
    "kind": "pending",
    "provision": "Depende da natureza da verba lançada"
  },
  "diariaAlimentacao": {
    "kind": "excluded",
    "provision": "CF, art. 37, § 11; Decreto nº 64.744/2020"
  },
  "auxilioAlimentacao": {
    "kind": "excluded",
    "provision": "CF, art. 37, § 11; Lei nº 7.524/1991"
  }
}$ceiling_e5$::jsonb)
WHERE power_name = 'MILITAR_SP' AND config_key = 'abate_teto_rules' AND valid_to IS NULL
  AND NOT (config_value->'versions'->0->'rubrics' ? 'rubricaAvulsa');

UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{versions}', $subcap_e5$[
  {
    "valid_from": "2025-07-01",
    "valid_to": "2025-12-31",
    "amount": 36301.53,
    "label": "Subsídio do Governador (Lei nº 18.152/2025)",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/compilacao-lei-18152-02.06.2025.html"
  },
  {
    "valid_from": "2026-01-01",
    "valid_to": "2026-12-31",
    "amount": 36301.53,
    "label": "Subsídio do Governador (Lei nº 18.385/2025)",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/lei-18385-23.12.2025.html"
  },
  {
    "valid_from": "2027-01-01",
    "valid_to": null,
    "amount": 36301.53,
    "label": "Subsídio do Governador em 2026; 2027 a conferir",
    "pending_check": "o teto de 2027 depende de lei ainda não publicada (P-08). A simulação usa o valor de 2026 e não aplica o abate.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/lei-18385-23.12.2025.html"
  }
]$subcap_e5$::jsonb)
WHERE power_name = 'MILITAR_SP' AND config_key = 'constitutional_ceiling_subcap' AND valid_to IS NULL
  AND NOT config_value @> '{"versions":[{"valid_from":"2027-01-01"}]}'::jsonb;

COMMIT;
