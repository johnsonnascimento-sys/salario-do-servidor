-- Proposta local. Aplicação em produção depende de aprovação específica.
-- Res. CJF nº 4/2008, arts. 54 a 58; Portarias CJF nº 43/2025, arts. 1º a 3º,
-- e nº 182/2026, arts. 1º a 3º. Preserva os efeitos financeiros de 2025 e 2026.
-- Referência capturada por SELECT em transação READ ONLY em 2026-12-07T02:03:44.281Z.
-- Pré-imagem conferível em tests/fixtures/cjf-transport-reference.json.
-- A comparação JSONB integral também preserva org_capabilities e todos os overrides.
-- Impressão informativa da captura remota: MD5 b6cb103de39c1a74ac9d3df22cd9c4ab.
DO $cjf_transport_repair$
DECLARE
  expected_reference_config constant jsonb := $reference_config$
{
  "gecc_rules": {
    "enabled": true,
    "versions": [
      {
        "source": "https://www.cjf.jus.br/publico/biblioteca/Res%20835-2023.pdf",
        "valid_to": null,
        "hoursMode": "certified",
        "activities": [
          {
            "id": "cjf_instrutoria",
            "kind": "course",
            "label": "Instrutoria presencial ou a distância síncrona",
            "rates": {
              "medio": 1.01,
              "mestrado": 1.28,
              "superior": 1.1,
              "doutorado": 1.35,
              "especializacao": 1.19
            },
            "allowPlanning": false,
            "hoursBasisNote": "A base é a carga horária da ação. Em atuação simultânea na mesma turma, confira o valor da hora abaixo.",
            "simultaneousHourPercent": 75
          },
          {
            "id": "cjf_tutoria",
            "kind": "course",
            "label": "Tutoria a distância assíncrona",
            "rates": {
              "medio": 0.55,
              "mestrado": 0.83,
              "superior": 0.64,
              "doutorado": 0.89,
              "especializacao": 0.74
            },
            "allowPlanning": false,
            "hoursBasisNote": "A base é a carga horária da ação."
          },
          {
            "id": "cjf_conteudista_inedito_sincrono",
            "kind": "course",
            "label": "Conteudoria — material inédito presencial ou síncrono",
            "rates": {
              "medio": 1.01,
              "mestrado": 1.28,
              "superior": 1.1,
              "doutorado": 1.35,
              "especializacao": 1.19
            },
            "allowPlanning": false,
            "hoursBasisNote": "Até 40% da carga horária da ação. A base é uma hora-aula por 10 laudas."
          },
          {
            "id": "cjf_conteudista_inedito_assincrono",
            "kind": "course",
            "label": "Conteudoria — material inédito assíncrono",
            "rates": {
              "medio": 1.01,
              "mestrado": 1.28,
              "superior": 1.1,
              "doutorado": 1.35,
              "especializacao": 1.19
            },
            "allowPlanning": false,
            "hoursBasisNote": "Até 100% da carga horária da ação. A base é uma hora-aula por 2 laudas."
          },
          {
            "id": "cjf_conteudista_atualizacao_sincrono",
            "kind": "course",
            "label": "Conteudoria — atualização presencial ou síncrona",
            "rates": {
              "medio": 1.01,
              "mestrado": 1.28,
              "superior": 1.1,
              "doutorado": 1.35,
              "especializacao": 1.19
            },
            "allowPlanning": false,
            "hoursBasisNote": "Pelo autor após um ano da primeira edição. Até 20% da carga horária da ação, com uma hora-aula por 10 laudas."
          },
          {
            "id": "cjf_conteudista_atualizacao_assincrono",
            "kind": "course",
            "label": "Conteudoria — atualização assíncrona",
            "rates": {
              "medio": 1.01,
              "mestrado": 1.28,
              "superior": 1.1,
              "doutorado": 1.35,
              "especializacao": 1.19
            },
            "allowPlanning": false,
            "hoursBasisNote": "Pelo autor após um ano da primeira edição ou por terceiro a qualquer tempo. Até 50% da carga horária da ação, com uma hora-aula por 2 laudas."
          },
          {
            "id": "cjf_conteudista_adaptacao_assincrono",
            "kind": "course",
            "label": "Conteudoria — adaptação de presencial ou síncrono para assíncrono",
            "rates": {
              "medio": 1.01,
              "mestrado": 1.28,
              "superior": 1.1,
              "doutorado": 1.35,
              "especializacao": 1.19
            },
            "allowPlanning": false,
            "hoursBasisNote": "Até 60% da carga horária da ação. A base é uma hora-aula por 2 laudas."
          },
          {
            "id": "cjf_conteudista_adaptacao_autoinstrucional",
            "kind": "course",
            "label": "Conteudoria — adaptação de curso com tutoria para autoinstrucional",
            "rates": {
              "medio": 1.01,
              "mestrado": 1.28,
              "superior": 1.1,
              "doutorado": 1.35,
              "especializacao": 1.19
            },
            "allowPlanning": false,
            "hoursBasisNote": "Até 50% da carga horária da ação. A base é uma hora-aula por 2 laudas."
          },
          {
            "id": "cjf_revisao",
            "kind": "course",
            "label": "Revisão ortográfica e gramatical",
            "rates": {
              "medio": 0.55,
              "mestrado": 0.83,
              "superior": 0.64,
              "doutorado": 0.89,
              "especializacao": 0.74
            },
            "allowPlanning": false,
            "hoursBasisNote": "A base é 50% da carga horária da ação, considerando uma hora por 20 laudas."
          },
          {
            "id": "cjf_coordenacao",
            "kind": "course",
            "label": "Coordenação de ação presencial ou a distância",
            "rates": {
              "medio": 0.89,
              "mestrado": 0.89,
              "superior": 0.89,
              "doutorado": 0.89,
              "especializacao": 0.89
            },
            "allowPlanning": false,
            "hoursBasisNote": "A base é a carga horária da ação."
          },
          {
            "id": "cjf_desenho_interface",
            "kind": "course",
            "label": "Desenho de interface em ação a distância assíncrona",
            "rates": {
              "medio": 0.55,
              "mestrado": 0.83,
              "superior": 0.64,
              "doutorado": 0.89,
              "especializacao": 0.74
            },
            "allowPlanning": false,
            "hoursBasisNote": "A base é a carga horária da ação."
          },
          {
            "id": "cjf_banca_exame_oral",
            "kind": "exam",
            "label": "Banca ou comissão — exames orais",
            "rates": {
              "medio": 0.92,
              "mestrado": 1.19,
              "superior": 1.01,
              "doutorado": 1.26,
              "especializacao": 1.1
            },
            "allowPlanning": false
          },
          {
            "id": "cjf_banca_analise_curricular",
            "kind": "exam",
            "label": "Banca ou comissão — análise curricular",
            "rates": {
              "medio": 0.37,
              "mestrado": 0.64,
              "superior": 0.46,
              "doutorado": 0.74,
              "especializacao": 0.55
            },
            "allowPlanning": false
          },
          {
            "id": "cjf_banca_questoes_trabalhos",
            "kind": "exam",
            "label": "Banca ou comissão — elaboração e correção de questões ou trabalhos e julgamento de monografias",
            "rates": {
              "medio": 1.01,
              "mestrado": 1.28,
              "superior": 1.1,
              "doutorado": 1.35,
              "especializacao": 1.19
            },
            "allowPlanning": false
          },
          {
            "id": "cjf_organizacao_planejamento",
            "kind": "exam",
            "label": "Organização de concurso — planejamento e coordenação",
            "rates": {
              "medio": 0.74,
              "mestrado": 0.74,
              "superior": 0.74,
              "doutorado": 0.74,
              "especializacao": 0.74
            },
            "allowPlanning": false
          },
          {
            "id": "cjf_organizacao_supervisao",
            "kind": "exam",
            "label": "Organização de concurso — supervisão",
            "rates": {
              "medio": 0.55,
              "mestrado": 0.55,
              "superior": 0.55,
              "doutorado": 0.55,
              "especializacao": 0.55
            },
            "allowPlanning": false
          },
          {
            "id": "cjf_organizacao_execucao",
            "kind": "exam",
            "label": "Organização de concurso — execução",
            "rates": {
              "medio": 0.46,
              "mestrado": 0.46,
              "superior": 0.46,
              "doutorado": 0.46,
              "especializacao": 0.46
            },
            "allowPlanning": false
          },
          {
            "id": "cjf_provas_aplicacao",
            "kind": "exam",
            "label": "Provas de concurso — aplicação",
            "rates": {
              "medio": 0.28,
              "mestrado": 0.28,
              "superior": 0.28,
              "doutorado": 0.28,
              "especializacao": 0.28
            },
            "allowPlanning": false
          },
          {
            "id": "cjf_provas_fiscalizacao",
            "kind": "exam",
            "label": "Provas de concurso — fiscalização",
            "rates": {
              "medio": 0.55,
              "mestrado": 0.55,
              "superior": 0.55,
              "doutorado": 0.55,
              "especializacao": 0.55
            },
            "allowPlanning": false
          },
          {
            "id": "cjf_provas_supervisao",
            "kind": "exam",
            "label": "Provas de concurso — supervisão",
            "rates": {
              "medio": 0.74,
              "mestrado": 0.74,
              "superior": 0.74,
              "doutorado": 0.74,
              "especializacao": 0.74
            },
            "allowPlanning": false
          }
        ],
        "incidences": {
          "ir": true,
          "pss": false,
          "ceiling": false,
          "funpresp": false
        },
        "valid_from": "2023-08-11",
        "minutesPerHour": 60,
        "educationLevels": [
          {
            "id": "medio",
            "label": "Nível médio completo"
          },
          {
            "id": "superior",
            "label": "Nível superior completo"
          },
          {
            "id": "especializacao",
            "label": "Especialização"
          },
          {
            "id": "mestrado",
            "label": "Mestrado"
          },
          {
            "id": "doutorado",
            "label": "Doutorado"
          }
        ],
        "annualHoursLimit": 120,
        "planningMaxPercent": 0,
        "exceptionalHoursLimit": 120
      }
    ]
  },
  "dailies_rules": {
    "discount_rules": {
      "holidays": []
    },
    "external_gloss": {
      "hospedagem": 0.5,
      "transporte": 0.25
    },
    "normative_info": {
      "notes": [
        "Regulamentado pela Resolução CJF Nº 340/2015 e Resolução CNJ Nº 73/2009",
        "Valores unitários vinculados à diária de Ministro do STF",
        "Adicional de transporte de 80% sobre a diária de Analista Judiciário para cobrir despesas de deslocamento (art. 17 da Res. CJF 340/2015)",
        "Equipe de trabalho: diária correspondente ao maior valor da diária entre os membros da equipe (art. 10, § 1º da Res. CJF 340/2015 c/c art. 6º, § 2º da Res. CNJ 73/2009)",
        "Acompanhamento de magistrado em tempo integral e mesma hospedagem: diária a 90% da autoridade assistida (art. 6º, § 5º da Res. CNJ 73/2009)"
      ],
      "branch_rule_label": "Resolução CJF Nº 340/2015",
      "general_rule_label": "Resolução CNJ Nº 73/2009"
    },
    "tariff_versions": [
      {
        "rates": {
          "cj": 850.04,
          "fc1": 695.49,
          "fc2": 695.49,
          "fc3": 695.49,
          "fc4": 695.49,
          "fc5": 695.49,
          "fc6": 695.49,
          "juiz": 1394.84,
          "tecnico": 695.49,
          "analista": 850.04,
          "auxiliar": 695.49,
          "ministro": 1545.53,
          "membro_cjf": 1545.53,
          "juiz_titular": 1394.84,
          "desembargador": 1468.25,
          "juiz_substituto": 1394.84
        },
        "source": "Portaria CJF nº 315/2026, vigente desde 10/06/2026",
        "valid_to": null,
        "valid_from": "2026-06-10",
        "per_diem_limit": 1165.27,
        "minister_per_diem": 1545.53,
        "embarkation_additional": {
          "metade": 340,
          "completo": 680
        },
        "embarkation_description": "A Portaria CJF nº 315/2026 fixa R$ 680,00 para o percurso integral. Os quatro trechos têm o mesmo valor e são considerados quando realizados sem veículo oficial."
      }
    ],
    "embarkation_label": "Adicional de transporte",
    "derived_from_minister": {
      "rates_percentages": {
        "cj": 0.55,
        "cj1": 0.55,
        "cj2": 0.55,
        "cj3": 0.55,
        "cj4": 0.55,
        "juiz": 0.9025,
        "auxiliar": 0.45,
        "juiz_titular": 0.9025,
        "desembargador": 0.95,
        "juiz_substituto": 0.9025
      },
      "assistance_percentage": 0.8,
      "embarkation_percentage_full": 0.44,
      "embarkation_percentage_half": 0.22,
      "full_time_accompaniment_percentage": 0.9
    },
    "embarkation_additional": {
      "metade": 322.73,
      "completo": 645.46
    },
    "embarkation_description": "Resolução CJF nº 340/2015 (art. 17): adicional de transporte para cobrir despesas de deslocamento de 80% sobre a diária básica de Analista Judiciário (equivalente a 44% da diária de Ministro do STF) para percurso completo e metade (22%) para apenas ida ou volta."
  },
  "payroll_rules": {
    "vr_rate_on_cj1": 0.05,
    "overtime_month_hours": 200
  },
  "commission_rules": {
    "enabled": true,
    "dailies_fc": {
      "amount": 695.49,
      "source": "Portaria CJF nº 315/2026, art. 1º. https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=343&data=10/06/2026&captchafield=firstAccess",
      "valid_from": "2026-06-10"
    },
    "gaacta_source": {
      "url": "https://www.cjf.jus.br/publico/biblioteca/Res_986-2026.pdf",
      "label": "Resolução CJF nº 986/2026, arts. 2º e 3º; limitada às estruturas do Conselho da Justiça Federal"
    },
    "compensatory_leave": {
      "source": "Resoluções CJF nº 965/2025 e nº 971/2025, arts. 1º a 3º. https://www.cjf.jus.br/publico/biblioteca/Res_965-2025.pdf e https://www.cjf.jus.br/publico/biblioteca/Res_971-2025_publ_DOU.pdf",
      "max_days": 4,
      "valid_to": "2026-06-01",
      "valid_from": "2026-01-01",
      "documented_gross": true,
      "eligible_functions": [
        "cj2",
        "cj3",
        "cj4"
      ]
    }
  },
  "org_capabilities": {
    "gecc": {
      "normBadge": "Resolução CJF nº 835/2023",
      "normativeProfile": "cjf"
    },
    "dailies": {
      "embarkationMode": "segments",
      "assistedAuthorities": [
        {
          "id": "desembargador_trf",
          "label": "Desembargador Federal / Membro de TRF"
        },
        {
          "id": "juiz_federal",
          "label": "Juiz Federal / Substituto"
        },
        {
          "id": "ministro_cjf",
          "label": "Ministro / Membro do CJF"
        }
      ],
      "defaultAssistedAuthority": "desembargador_trf"
    },
    "benefits": {
      "normativeProfile": "cjf",
      "showPjuJointOrdinances": true,
      "proportionalFoodLabelTag": "PJU"
    },
    "overtime": {
      "formulaLabel": "Res. CJF 4/2008, art. 46: (Jornada ÷ 6) × 30",
      "defaultDivisor": 200,
      "monthlyHourCap": 44,
      "normBadgePrefix": "Res. CJF Nº 4/2008",
      "helpNormReference": "art. 46 da Resolução CJF nº 4/2008",
      "defaultWeeklyHours": 40,
      "customWeeklyHoursLabel": "Outra jornada personalizada...",
      "nightOvertimeNormReference": "art. 51, caput, §§ 1º e 2º, da Resolução CJF nº 4/2008",
      "gaactaIncompatibilityReference": "Res. STM nº 397/2026, art. 6º"
    },
    "abateTeto": {
      "allowSubstitutionEstimate": false
    },
    "nightShiftHelp": {
      "normProfile": "cjf",
      "commissionBlockTitle": "Vedado para titular de FC ou CJ (Art. 52 da Resolução CJF nº 4/2008)",
      "commissionBlockMessage": "Na Justiça Federal, não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada. O cálculo continua liberado para fins de simulação."
    },
    "occupationalPay": {
      "insalubridadeNormBadge": "Resolução CJF nº 4/2008, art. 37",
      "dangerPayNormativeProfile": "cjf",
      "usesCjfCommissionReference": true
    },
    "personalAdvantages": {
      "atsHelpVariant": "jmu-cjf"
    },
    "transportIndemnity": {
      "eligibilityHelpText": "Destinada ao Analista Judiciário, Área Judiciária, especialidade Oficial de Justiça Avaliador Federal. Exclua férias, licenças, afastamentos e dias usados no cálculo de diárias. É vedado o uso de veículo oficial ou suprimento de fundos para a finalidade.",
      "allowCommissionedAdHoc": false,
      "adHocConfirmationReason": "Confirme a designação ad hoc e a atestação da diligência."
    },
    "specialCompensation": {
      "gaactaStart": "2026-06",
      "gaactaAvailable": true,
      "normativeProfile": "cjf",
      "historicalEndWarning": "Esta competência é posterior ao período do regime histórico de licença compensatória do CJF. A GAACTA tem efeitos financeiros a partir de junho de 2026.",
      "historicalLicenseEnd": "2026-06",
      "historicalLicenseStart": "2026-01",
      "historicalLicenseTitle": "Licença compensatória — regime histórico",
      "historicalStartWarning": "O regime histórico de licença compensatória do CJF tem efeitos a partir de janeiro de 2026.",
      "historicalLicenseToggleLabel": "Incluir licença compensatória histórica"
    }
  },
  "adicional_noturno": {
    "rate": 0.25,
    "enabled": true,
    "norm_reference": "Resolução CJF nº 4/2008, arts. 51 e 52",
    "apply_to_overtime": true,
    "reduced_hour_minutes": 52.5,
    "block_for_commissioned": true
  },
  "abate_teto_activation": {
    "versions": [
      {
        "enabled": true,
        "valid_to": null,
        "valid_from": "2026-11-01"
      }
    ]
  },
  "penosidade_activation": {
    "enabled": true
  },
  "periculosidade_activation": {
    "enabled": true
  }
}
$reference_config$::jsonb;
  proposed_rule constant jsonb := $transport_rule$
{
  "enabled": true,
  "competenceMode": "previous_month",
  "divisor": 20,
  "versions": [
    {
      "validFrom": "2025-01-01",
      "validTo": "2025-12-31",
      "fullAmount": 2289.21,
      "divisor": 20,
      "incidences": {
        "ir": false,
        "pss": false,
        "funpresp": false
      },
      "publicationDate": "2025-02-13",
      "financialEffectsFrom": "2025-01-01",
      "normativeLabel": "Res. CJF nº 4/2008 • Portaria nº 43/2025",
      "reference": "Portaria CJF nº 43, de 22/01/2025 (DOU 13/02/2025, Seção 1, p. 146), com efeitos financeiros a partir de 01/01/2025"
    },
    {
      "validFrom": "2026-01-01",
      "validTo": null,
      "fullAmount": 2391.3,
      "divisor": 20,
      "incidences": {
        "ir": false,
        "pss": false,
        "funpresp": false
      },
      "publicationDate": "2026-04-08",
      "financialEffectsFrom": "2026-01-01",
      "normativeLabel": "Res. CJF nº 4/2008 • Portaria nº 182/2026",
      "reference": "Portaria CJF nº 182, de 06/04/2026 (DOU 08/04/2026, Seção 1, p. 130), com efeitos financeiros a partir de 01/01/2026"
    }
  ],
  "normativeLabel": "Res. CJF nº 4/2008 • Portaria nº 182/2026",
  "info": "Ressarcimento das despesas com veículo particular utilizado em serviço externo pelo Analista Judiciário, Área Judiciária, especialidade Oficial de Justiça Avaliador Federal. O pagamento é realizado no mês seguinte ao da execução do serviço, integral a partir de 20 dias e proporcional (1/20 por dia) abaixo desse número.",
  "notes": [
    "O pagamento é realizado no mês seguinte ao da execução do serviço externo (art. 56 da Resolução CJF nº 4/2008). Os dias informados referem-se ao mês de serviço.",
    "São devidos 20 dias para o valor integral, ou 1/20 por dia de efetiva realização de serviço externo quando inferior a 20 dias (art. 55, caput e § 1º).",
    "Considere apenas dias de efetivo serviço externo, excluindo férias, licenças e demais afastamentos, ainda que considerados em lei como de efetivo exercício (art. 56, parágrafo único).",
    "Não computar os dias que servirem de base para o cálculo de diárias (art. 55, § 2º). A existência de diárias no mês não exclui automaticamente a indenização dos demais dias elegíveis.",
    "É vedada a concessão de suprimento de fundos para tal finalidade, bem como a utilização de veículo oficial (art. 57).",
    "A prestação dos serviços deve ser atestada pelo titular da unidade (art. 56); este cálculo constitui uma simulação.",
    "Valor integral: R$ 2.391,30 (20 dias), fixado pela Portaria CJF nº 182/2026, publicada no DOU em 08/04/2026, com efeitos financeiros desde 01/01/2026. Em 2025, o valor integral era R$ 2.289,21, conforme Portaria CJF nº 43/2025.",
    "Não incidem IR (Decreto nº 9.580/2018, art. 35, I, 'e'), PSS (Lei nº 10.887/2004, art. 4º, § 1º, III) nem contribuição Funpresp-Jud, nem há desconto sobre auxílio-alimentação."
  ],
  "incidences": {
    "ir": false,
    "pss": false,
    "funpresp": false
  }
}
$transport_rule$::jsonb;
  current_config jsonb;
  current_power text;
BEGIN
  PERFORM set_config('lock_timeout', '5s', true);
  SELECT configuration, power_name INTO STRICT current_config, current_power
    FROM public.org_config WHERE org_slug = 'cjf' FOR UPDATE;

  IF current_power IS DISTINCT FROM 'PJU'
     OR (current_config - 'transport_indemnity') IS DISTINCT FROM expected_reference_config THEN
    RAISE EXCEPTION 'CJF reference configuration changed; review the new snapshot before applying';
  END IF;

  IF current_config ? 'transport_indemnity' THEN
    IF current_config -> 'transport_indemnity' IS DISTINCT FROM proposed_rule THEN
      RAISE EXCEPTION 'CJF transport_indemnity differs; preserve and review the existing rule';
    END IF;
    RETURN;
  END IF;

  UPDATE public.org_config
    SET configuration = jsonb_set(current_config, '{transport_indemnity}', proposed_rule, true)
    WHERE org_slug = 'cjf';
END
$cjf_transport_repair$;
