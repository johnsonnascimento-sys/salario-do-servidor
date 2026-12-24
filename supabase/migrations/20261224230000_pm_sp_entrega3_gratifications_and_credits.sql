-- PM-SP, Entrega 3: Gratificações e créditos (pacotes 3A a 3E).
-- Adiciona regras data-driven para:
--   3A: Compensação Orgânica / Aviação Policial — CAvPM (LC nº 745/1993; Dec. nº 38.541/1994)
--   3B: Gratificações de Representação (Dec. nº 53.966/2009; MPSP P-02; GAM Prefeitura SP P-03)
--   3C: Aulas, Bancas e Comissões (LC nº 731/1993, art. 9º; LC nº 1.249/2014; Dec. nº 38.542/1994, P-04)
--   3D: Bonificação por Resultados — BR (LC nº 1.245/2014; Dec. nº 70.482/2026; PUIL 015/TJSP)
--   3E: Diárias de Viagem Nacional (Dec. nº 48.292/2003)
-- Mantém abate_teto_activation DESLIGADA, P-01 intacta e P-07 (UFESP 2027) em pending_check: true.

BEGIN;

UPDATE public.power_config
SET config_value = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          config_value,
          '{organic_compensation}',
          $organic_comp${
            "label": "Compensação Orgânica (Aviação Policial — CAvPM)",
            "versions": [
              {
                "valid_from": "2025-07-01",
                "valid_to": null,
                "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/original-lei.complementar-745-29.12.1993.html",
                "decree_source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/1994/decreto-38541-19.04.1994.html",
                "max_health_leave_days": 45,
                "roles": {
                  "piloto": { "label": "Piloto", "min_annual_hours": 50, "rate": 0.40 },
                  "tripulante": { "label": "Tripulante Operacional", "min_annual_hours": 30, "rate": 0.40 },
                  "manutencao_voo_teste": { "label": "Manutenção em Voo de Teste", "min_annual_hours": 20, "rate": 0.40 },
                  "aprendizagem": { "label": "Aprendizagem", "min_annual_hours": 30, "rate": 0.20 }
                }
              }
            ]
          }$organic_comp$::jsonb,
          true
        ),
        '{representation_gratification}',
        $representation${
          "label": "Gratificação de Representação",
          "incorporation_cutoff_date": "2019-11-13",
          "executive": {
            "label": "Executivo Estadual (Decreto nº 53.966/2009)",
            "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2009/decreto-53966-22.01.2009.html",
            "versions": [
              {
                "valid_from": "2025-07-01",
                "valid_to": null,
                "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2009/decreto-53966-22.01.2009.html",
                "groups": {
                  "I": 16.64,
                  "II": 14.56,
                  "III": 12.90,
                  "IV": 11.65,
                  "V": 10.40,
                  "VI": 9.78,
                  "VII": 8.32,
                  "VIII": 6.66,
                  "IX": 6.45,
                  "X": 5.41,
                  "XI": 5.00,
                  "XII": 3.54,
                  "XIII": 3.33,
                  "XIV": 2.70,
                  "XV": 2.29,
                  "XVI": 1.87,
                  "XVII": 1.04
                }
              }
            ]
          },
          "mpsp": {
            "label": "Assessoria Policial Militar — MPSP",
            "automatic_table_suspended": true,
            "pending_id": "P-02",
            "pending_reason": "Tabela automática suspensa até conferência do anexo/republicação de 05/10/2026 da Res. nº 2.351/2026-PGJ (59,97 vs 59,57 UBVs).",
            "source": "https://doe.sp.gov.br/executivo/ministerio-publico/resolucao-n-2351-2026-pgj-de-11-de-setembro-de-2026-202609111142112202119855"
          },
          "gam_pmsp": {
            "label": "Gratificação por Assistência Militar — Prefeitura SP (GAM)",
            "pending_id": "P-03",
            "blocked_from": "2026-11",
            "source": "https://legislacao.prefeitura.sp.gov.br/lei-13858-de-25-de-junho-de-2004",
            "versions": [
              {
                "valid_from": "2026-05-01",
                "valid_to": "2026-10-31",
                "cda6_value": 12434.25,
                "source": "https://legislacao.prefeitura.sp.gov.br/lei-18463-de-13-de-maio-de-2026/consolidado",
                "rates_by_padrao": {
                  "Coronel": 0.90,
                  "Tenente-Coronel": 0.90,
                  "Major": 0.80,
                  "Capitão": 0.70,
                  "1º Tenente": 0.70,
                  "2º Tenente": 0.70,
                  "Subtenente": 0.60,
                  "1º Sargento": 0.50,
                  "2º Sargento": 0.50,
                  "3º Sargento": 0.50,
                  "Cabo": 0.40,
                  "Soldado": 0.40
                }
              }
            ]
          }
        }$representation$::jsonb,
        true
      ),
      '{teaching_and_exams}',
      $teaching_exams${
        "label": "Aulas, Bancas e Comissões",
        "reference_cargo": "oficial",
        "reference_padrao": "Capitão",
        "versions": [
          {
            "valid_from": "2025-07-01",
            "valid_to": null,
            "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2014/lei.complementar-1249-03.07.2014.html",
            "decree_source": "https://www.al.sp.gov.br/norma/13523",
            "max_weekly_class_hours": 10,
            "max_designation_exam_hours": 10,
            "exam_pending_id": "P-04",
            "levels": {
              "csp": { "label": "Curso Superior de Polícia (CSP)", "rate": 0.045 },
              "cao": { "label": "Curso de Aperfeiçoamento de Oficiais (CAO)", "rate": 0.035 },
              "cfo": { "label": "Curso de Formação de Oficiais (CFO)", "rate": 0.025 },
              "cfs": { "label": "Curso de Formação/Aperfeiçoamento de Sargentos (CFS/CAS)", "rate": 0.02 },
              "cfsd": { "label": "Curso de Formação de Soldados / Estágios (CFSD)", "rate": 0.01 }
            }
          }
        ]
      }$teaching_exams$::jsonb,
      true
    ),
    '{results_bonus}',
    $results_bonus${
      "label": "Bonificação por Resultados (BR)",
      "versions": [
        {
          "valid_from": "2026-01-01",
          "valid_to": "2026-12-31",
          "evaluated_year": 2025,
          "standard_bimester_ubv": 20,
          "standard_annual_ubv": 120,
          "additional_bimester_ubv": 30,
          "additional_annual_ubv": 180,
          "min_participation_numerator": 2,
          "min_participation_denominator": 3,
          "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2026/decreto-70482-24.03.2026.html",
          "irrf_source": "https://www.tjsp.jus.br/NugepNac/Precedentes/EntendimentosFirmadosView?codigoNoticia=92128&pagina=1"
        }
      ]
    }$results_bonus$::jsonb,
    true
  ),
  '{travel_dailies}',
  $travel_dailies${
    "label": "Diárias de Viagem Nacional",
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2003/decreto-48292-02.12.2003.html",
        "ufesp_by_padrao": {
          "Comandante-Geral": 9,
          "Coronel": 9,
          "Tenente-Coronel": 9,
          "Major": 9,
          "Capitão": 9,
          "1º Tenente": 9,
          "2º Tenente": 9,
          "Aspirante a Oficial": 9,
          "Subtenente": 7,
          "1º Sargento": 7,
          "2º Sargento": 7,
          "3º Sargento": 7,
          "Cabo": 7,
          "Soldado": 7,
          "Aluno-Oficial 4º ano": 7,
          "Aluno-Oficial 3º ano": 7,
          "Aluno-Oficial 2º ano": 7,
          "Aluno-Oficial 1º ano": 7
        },
        "pending_rank_padroes": [
          "Aluno-Soldado",
          "Aluno-Oficial 4º ano",
          "Aluno-Oficial 3º ano",
          "Aluno-Oficial 2º ano",
          "Aluno-Oficial 1º ano"
        ],
        "destination_rates": {
          "df_manaus": 1.0,
          "capitais_80": 0.8,
          "outras_capitais_70": 0.7,
          "municipio_grande_50": 0.5,
          "base_0": 0.0
        },
        "large_city_min_population": 200000,
        "large_city_min_distance_km": 70,
        "governor_support_rate": 0.25,
        "public_lodging_fraction": 0.5,
        "max_monthly_ratio_without_auth": 0.5,
        "max_monthly_ratio_absolute": 1.0,
        "max_anticipated_dailies": 30
      }
    ]
  }$travel_dailies$::jsonb,
  true
)
WHERE power_name = 'MILITAR_SP'
  AND config_key = 'military_payroll_rules'
  AND valid_to IS NULL
  AND NOT (config_value ? 'organic_compensation');

UPDATE public.power_config
SET config_value = jsonb_set(
  config_value,
  '{versions,0,rubrics}',
  (config_value->'versions'->0->'rubrics') || $ceiling_e3${
    "compensacaoOrganica": {
      "kind": "monthly",
      "provision": "CE/SP, art. 115, XII; LC nº 745/1993"
    },
    "representacaoMensal": {
      "kind": "monthly",
      "provision": "CE/SP, art. 115, XII; Decreto nº 53.966/2009"
    },
    "aulasPm": {
      "kind": "monthly",
      "provision": "CE/SP, art. 115, XII; LC nº 731/1993, art. 9º"
    },
    "diariaViagem": {
      "kind": "excluded",
      "provision": "CF, art. 37, § 11; Decreto nº 48.292/2003"
    }
  }$ceiling_e3$::jsonb,
  true
)
WHERE power_name = 'MILITAR_SP'
  AND config_key = 'abate_teto_rules'
  AND valid_to IS NULL
  AND NOT (config_value->'versions'->0->'rubrics' ? 'compensacaoOrganica');

COMMIT;
