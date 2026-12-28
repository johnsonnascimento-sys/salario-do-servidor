-- Justiça do Trabalho (TST, CSJT e TRTs): abre o simulador em beta com as normas do CSJT.
-- A ficha está em supabase/catalogs/pju/tst.json. Levantamento em src/docs/justica-do-trabalho/LEVANTAMENTO.md.
-- Só grava sobre a ficha vazia "em breve". Reaplicar não muda nada. Os TRTs e o CSJT continuam atendidos por esta ficha.
-- Para voltar atrás:
--   UPDATE public.org_config SET status = 'coming_soon', configuration = '{}'::jsonb WHERE org_slug = 'tst';

BEGIN;

DO $jt$
DECLARE
  v_config jsonb := $jt_config${
  "payroll_rules": {
    "overtime_month_hours": 200,
    "specific_gratification_pss_defaults": {
      "gas": true
    }
  },
  "adicional_noturno": {
    "enabled": true,
    "rate": 0.25,
    "reduced_hour_minutes": 52.5,
    "block_for_commissioned": false,
    "apply_to_overtime": true,
    "norm_reference": "Lei nº 8.112/1990, art. 75, e Resolução CSJT nº 211/2017, art. 4º"
  },
  "dailies_rules": {
    "embarkation_label": "Adicional de deslocamento",
    "tariff_versions": [
      {
        "valid_from": "2026-01-01",
        "valid_to": null,
        "source": "Resolução CSJT nº 124/2013, Anexo I, sobre a diária de Ministro do STF de R$ 1.545,53; limite do Ato Conjunto TST/CSJT/GP nº 1/2026",
        "minister_per_diem": 1545.53,
        "rates": {
          "ministro": 1545.53,
          "desembargador": 1468.25,
          "juiz": 1390.98,
          "juiz_titular": 1390.98,
          "juiz_substituto": 1390.98,
          "cj": 850.04,
          "analista": 850.04,
          "tecnico": 695.49,
          "auxiliar": 695.49
        },
        "embarkation_additional": {
          "completo": 680.03,
          "metade": 340.02
        },
        "per_diem_limit": 1153.37,
        "embarkation_description": "O adicional de deslocamento é de 80% da diária básica de Analista Judiciário (art. 3º da Resolução CSJT nº 124/2013). Não é devido quando há veículo oficial. Em viagem de ida e volta, metade entra no dia da chegada ao destino e metade no dia da saída."
      }
    ],
    "rate_reductions": [
      {
        "id": "outras_localidades",
        "label": "Destino no país que não é sede de TRT",
        "factor": 0.8,
        "reference": "Anexo I da Resolução CSJT nº 124/2013. O valor cheio vale para cidade sede de TRT e para o exterior."
      },
      {
        "id": "mais_de_7_dias",
        "label": "Mais de 7 dias na mesma localidade e com a mesma finalidade",
        "factor": 0.6,
        "server_only": true,
        "reference": "Art. 6º, §§ 3º a 5º, da Resolução CSJT nº 124/2013."
      }
    ],
    "ldo_cap": {
      "enabled": true,
      "per_diem_limit": 1153.37,
      "allocate_embarkation_by_day": true,
      "after_discounts_by_day": true
    },
    "external_gloss": {
      "hospedagem": 0.5,
      "alimentacao": 0,
      "transporte": 0
    },
    "discount_rules": {
      "mandatory_benefit_discounts": true,
      "holidays": []
    },
    "normative_info": {
      "general_rule_label": "Resolução CNJ nº 73/2009",
      "card_notice": "Valores da Resolução CSJT nº 124/2013, para os TRTs. O TST tem tabela própria (Ato GDGSET.GP nº 400/2026): se você é do TST, confira o valor com o órgão.",
      "branch_rule_label": "Resolução CSJT nº 124/2013, com as alterações até a Resolução CSJT nº 385/2024",
      "notes": [
        "Os valores valem para os TRTs. No TST, o Ato GDGSET.GP nº 400/2026 paga ao servidor 60% da diária de Ministro do STF e tem outro adicional de deslocamento. Se você é do TST ou do CSJT, confira o valor com o órgão.",
        "O TRT pode fixar diárias menores para viagens dentro da própria região (art. 6º, § 2º). Nesse caso, use o valor do seu tribunal em um crédito avulso.",
        "O limite de R$ 1.153,37 é conferido em cada dia, já com o adicional e depois dos descontos dos auxílios. No dia de meia diária, vale metade do limite (art. 25-A).",
        "Hospedagem fornecida pela Administração reduz a diária à metade (art. 2º, II, b). Alimentação e transporte fornecidos não têm redução prevista na Resolução."
      ]
    }
  },
  "transport_indemnity": {
    "enabled": true,
    "competenceMode": "previous_month",
    "divisor": 20,
    "incidences": {
      "ir": false,
      "pss": false,
      "funpresp": false
    },
    "normativeLabel": "Res. CSJT nº 11/2005 • Ato CSJT nº 65/2026",
    "info": "Ressarcimento de quem usa veículo próprio em serviço externo por força das atribuições do cargo. É pago no mês seguinte: valor integral a partir de 20 dias e 1/20 por dia abaixo disso.",
    "notes": [
      "O pagamento é feito no mês seguinte ao do serviço (art. 3º da Resolução CSJT nº 11/2005). Os dias informados são os do mês de serviço.",
      "Valor integral a partir de 20 dias de serviço externo no mês; abaixo disso, 1/20 por dia (art. 2º).",
      "Não acumula com passagens, auxílio-transporte ou outra vantagem paga pelo mesmo motivo, nem com o uso de veículo oficial.",
      "Valor integral: R$ 2.391,30 desde 29/05/2026 (Ato CSJT nº 65/2026) e R$ 2.289,21 desde 01/03/2025 (Ato CSJT nº 39/2025). O pagamento depende de disponibilidade orçamentária do tribunal.",
      "Para serviço de maio de 2026, o valor mudou no dia 29. A calculadora não divide o mês: confira com o tribunal."
    ],
    "versions": [
      {
        "validFrom": "2025-03-01",
        "validTo": "2026-05-28",
        "fullAmount": 2289.21,
        "divisor": 20,
        "incidences": {
          "ir": false,
          "pss": false,
          "funpresp": false
        },
        "normativeLabel": "Res. CSJT nº 11/2005 • Ato CSJT nº 39/2025",
        "reference": "Ato CSJT nº 39, de 29/04/2025, com efeitos desde 01/03/2025"
      },
      {
        "validFrom": "2026-05-29",
        "validTo": null,
        "fullAmount": 2391.3,
        "divisor": 20,
        "incidences": {
          "ir": false,
          "pss": false,
          "funpresp": false
        },
        "normativeLabel": "Res. CSJT nº 11/2005 • Ato CSJT nº 65/2026",
        "reference": "Ato CSJT nº 65/2026, com efeitos desde 29/05/2026"
      }
    ]
  },
  "gaacta_rules": {
    "enabled": true,
    "versions": [
      {
        "validFrom": "2026-06",
        "validTo": "2026-09",
        "percentage": 0.15,
        "reference": "No TST, no CSJT e na Enamat, a Resolução Administrativa TST nº 2.921/2026 instituiu a GAACTA, com efeitos desde 01/06/2026.",
        "notice": "De junho a agosto de 2026, a GAACTA existia só no TST, no CSJT e na Enamat. Nos TRTs, ela começa em setembro de 2026."
      },
      {
        "validFrom": "2026-09",
        "validTo": null,
        "percentage": 0.15,
        "reference": "Nos TRTs, a Resolução CSJT nº 458/2026 instituiu a GAACTA, com efeitos desde 01/09/2026. No TST, no CSJT e na Enamat vale a Resolução Administrativa TST nº 2.921/2026."
      }
    ]
  },
  "commission_rules": {
    "enabled": true,
    "dailies_fc": {
      "valid_from": "2026-01-01",
      "amount": 695.49,
      "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/29159"
    },
    "gaacta_source": {
      "label": "Resolução CSJT nº 458/2026, arts. 2º a 4º, e Resolução Administrativa TST nº 2.921/2026",
      "url": "https://juslaboris.tst.jus.br/handle/20.500.12178/272035"
    }
  },
  "credit_incidence_rules": {
    "thirteenth": {
      "gaacta": [
        {
          "ir": false,
          "pss": false,
          "reference": "Resolução CSJT nº 458/2026, art. 5º"
        }
      ]
    }
  },
  "birth_allowance_rules": {
    "enabled": true,
    "versions": [
      {
        "valid_from": "2023-05-01",
        "valid_to": null,
        "additionalChildPercent": 50,
        "source": "Lei nº 8.112/1990, art. 196",
        "incidences": {
          "ir": false,
          "pss": false,
          "funpresp": false,
          "ceiling": false
        }
      }
    ]
  },
  "gecc_rules": {
    "enabled": true,
    "versions": [
      {
        "valid_from": "2026-12-01",
        "valid_to": null,
        "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/273604",
        "hoursMode": "certified",
        "minutesPerHour": 60,
        "planningMaxPercent": 0,
        "annualHoursLimit": 120,
        "exceptionalHoursLimit": 120,
        "incidences": {
          "ir": true,
          "pss": false,
          "ceiling": false,
          "funpresp": false
        },
        "educationLevels": [
          {
            "id": "medio",
            "label": "Sem nível superior"
          },
          {
            "id": "superior",
            "label": "Nível superior"
          },
          {
            "id": "especializacao",
            "label": "Especialização"
          },
          {
            "id": "especializacao_area",
            "label": "Especialização na área do curso"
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
        "activities": [
          {
            "id": "jt_instrutoria",
            "kind": "course",
            "label": "Instrutoria presencial ou a distância",
            "rates": {
              "medio": 1.28,
              "superior": 1.6,
              "especializacao": 1.7,
              "especializacao_area": 1.75,
              "mestrado": 1.8,
              "doutorado": 1.9
            },
            "allowPlanning": false,
            "hoursBasisNote": "O percentual do ato é o máximo por hora. O tribunal pode pagar menos."
          },
          {
            "id": "jt_conteudo_ead",
            "kind": "course",
            "label": "Elaboração de conteúdo para curso a distância",
            "rates": {
              "medio": 1.28,
              "superior": 1.6,
              "especializacao": 1.7,
              "especializacao_area": 1.75,
              "mestrado": 1.8,
              "doutorado": 1.9
            },
            "allowPlanning": false,
            "hoursBasisNote": "O percentual do ato é o máximo por hora. O tribunal pode pagar menos."
          },
          {
            "id": "jt_coordenacao_pedagogica",
            "kind": "course",
            "label": "Coordenação técnica ou pedagógica",
            "rates": {
              "medio": 1.28,
              "superior": 1.6,
              "especializacao": 1.7,
              "especializacao_area": 1.75,
              "mestrado": 1.8,
              "doutorado": 1.9
            },
            "allowPlanning": false,
            "hoursBasisNote": "O percentual do ato é o máximo por hora. O tribunal pode pagar menos."
          },
          {
            "id": "jt_material_didatico",
            "kind": "course",
            "label": "Elaboração de material didático",
            "rates": {
              "medio": 0.8,
              "superior": 1.0,
              "especializacao": 1.05,
              "especializacao_area": 1.05,
              "mestrado": 1.1,
              "doutorado": 1.15
            },
            "allowPlanning": false,
            "hoursBasisNote": "O percentual do ato é o máximo por hora. O tribunal pode pagar menos."
          },
          {
            "id": "jt_monitoria",
            "kind": "course",
            "label": "Monitoria",
            "rates": {
              "medio": 0.72,
              "superior": 0.9,
              "especializacao": 0.95,
              "especializacao_area": 1.0,
              "mestrado": 1.05,
              "doutorado": 1.1
            },
            "allowPlanning": false,
            "hoursBasisNote": "O percentual do ato é o máximo por hora. O tribunal pode pagar menos."
          },
          {
            "id": "jt_banca",
            "kind": "exam",
            "label": "Banca examinadora ou comissão de concurso",
            "rates": {
              "medio": 1.28,
              "superior": 1.6,
              "especializacao": 1.7,
              "especializacao_area": 1.75,
              "mestrado": 1.8,
              "doutorado": 1.9
            },
            "allowPlanning": false,
            "hoursBasisNote": "O percentual do ato é o máximo por hora. O tribunal pode pagar menos."
          },
          {
            "id": "jt_logistica_planejamento",
            "kind": "exam",
            "label": "Planejamento e coordenação da logística de concurso",
            "rates": {
              "medio": 0.72,
              "superior": 0.9,
              "especializacao": 0.95,
              "especializacao_area": 1.0,
              "mestrado": 1.05,
              "doutorado": 1.1
            },
            "allowPlanning": false,
            "hoursBasisNote": "O percentual do ato é o máximo por hora. O tribunal pode pagar menos."
          },
          {
            "id": "jt_supervisao",
            "kind": "exam",
            "label": "Supervisão de concurso",
            "rates": {
              "medio": 0.72,
              "superior": 0.9,
              "especializacao": 0.95,
              "especializacao_area": 1.0,
              "mestrado": 1.05,
              "doutorado": 1.1
            },
            "allowPlanning": false,
            "hoursBasisNote": "O percentual do ato é o máximo por hora. O tribunal pode pagar menos."
          },
          {
            "id": "jt_logistica_execucao",
            "kind": "exam",
            "label": "Execução da logística de concurso",
            "rates": {
              "medio": 0.64,
              "superior": 0.8,
              "especializacao": 0.85,
              "especializacao_area": 0.85,
              "mestrado": 0.9,
              "doutorado": 0.95
            },
            "allowPlanning": false,
            "hoursBasisNote": "O percentual do ato é o máximo por hora. O tribunal pode pagar menos."
          },
          {
            "id": "jt_avaliacao_resultados",
            "kind": "exam",
            "label": "Avaliação de resultados",
            "rates": {
              "medio": 0.56,
              "superior": 0.7,
              "especializacao": 0.75,
              "especializacao_area": 0.75,
              "mestrado": 0.8,
              "doutorado": 0.85
            },
            "allowPlanning": false,
            "hoursBasisNote": "O percentual do ato é o máximo por hora. O tribunal pode pagar menos."
          }
        ]
      }
    ]
  },
  "org_capabilities": {
    "dailies": {
      "normProfile": "generic",
      "embarkationMode": "selector",
      "defaultAssistedAuthority": "desembargador_trt",
      "assistedAuthorities": [
        {
          "id": "desembargador_trt",
          "label": "Desembargador do Trabalho ou Juiz Auxiliar",
          "rateKey": "desembargador"
        },
        {
          "id": "juiz_trabalho",
          "label": "Juiz do Trabalho titular ou substituto",
          "rateKey": "juiz_titular"
        }
      ]
    },
    "overtime": {
      "defaultWeeklyHours": 40,
      "defaultDivisor": 200,
      "normBadgePrefix": "Res. CSJT nº 101/2012",
      "formulaLabel": "Res. CSJT nº 101/2012, art. 7º: divisor 200",
      "helpNormReference": "arts. 4º a 8º da Resolução CSJT nº 101/2012 e, no TST e no CSJT, arts. 21 a 23 do Ato Conjunto TST.CSJT.GP nº 63/2024",
      "nightOvertimeNormReference": "Resolução CSJT nº 211/2017, art. 4º",
      "gaactaCumulationNote": "No TST e no CSJT, a Resolução Administrativa TST nº 2.940/2026 permite receber a GAACTA e as horas extras juntas. A norma dos TRTs não trata do assunto: confirme com o tribunal. Quem ocupa CJ só recebe hora extra em sábado, domingo, feriado ou recesso.",
      "weeklyHoursPresets": [
        {
          "hours": 40,
          "divisor": 200,
          "label": "40h semanais (Divisor 200) — Regra da Justiça do Trabalho",
          "shortLabel": "40h semanais (Divisor 200)"
        },
        {
          "hours": 30,
          "divisor": 150,
          "label": "30h semanais (Divisor 150) — Jornada legal especial, no TST e no CSJT"
        },
        {
          "hours": 20,
          "divisor": 100,
          "label": "20h semanais (Divisor 100) — Jornada legal especial, no TST e no CSJT"
        }
      ],
      "customWeeklyHoursLabel": "Outra jornada personalizada..."
    },
    "nightShiftHelp": {
      "normProfile": "generic"
    },
    "transportIndemnity": {
      "allowCommissionedAdHoc": false,
      "eligibilityHelpText": "Destinada a quem faz serviço externo com meio próprio de locomoção por força das atribuições do cargo, como o Oficial de Justiça Avaliador Federal. Conte só os dias de serviço externo efetivo."
    },
    "specialCompensation": {
      "gaactaAvailable": true,
      "historicalLicenseAvailable": false,
      "normativeProfile": "generic",
      "gaactaStart": "2026-06",
      "gaactaBeforeStartWarning": "A GAACTA começa em junho de 2026 no TST, no CSJT e na Enamat e em setembro de 2026 nos TRTs.",
      "gaactaNotes": [
        "Vale para CJ-1 a CJ-4. Nos TRTs, só três CJ-4 por tribunal recebem: Secretário-Geral da Presidência, Secretário-Geral Judiciário e Diretor-Geral (art. 3º, parágrafo único).",
        "Quem é servidor do Judiciário tem 15% sobre a remuneração. Quem ocupa CJ sem vínculo efetivo, ou veio de fora do Judiciário, tem 15% só sobre o valor do CJ (art. 4º).",
        "A GAACTA depende de trabalho presencial. O Ato CSJT.GP.SG.SEJUR nº 154/2026 detalhou a exigência nos TRTs. Confira a sua situação com o tribunal."
      ],
      "gaactaVacationNote": "O art. 5º da Resolução CSJT nº 458/2026 deixa a GAACTA fora da base de adicionais e gratificações, como o terço de férias. A opção GAACTA abaixo serve só para simulação.",
      "gaactaThirteenthNotes": [
        "A GAACTA entra na base do 13º (Resolução CSJT nº 458/2026, art. 5º, parágrafo único, e, no TST, Resolução Administrativa nº 2.921/2026). Ela não é somada automaticamente: em Personalizar cálculo, marque GAACTA na composição ou informe o valor do contracheque.",
        "Nesta simulação, a parte da GAACTA fica sem Imposto de Renda e sem previdência, por ser indenizatória. A opção da composição usa o valor mensal inteiro. Confirme com o tribunal a proporção de meses."
      ]
    },
    "occupationalPay": {
      "usesCjfCommissionReference": false,
      "insalubridadeNormBadge": "Lei nº 8.270/1991, art. 12",
      "dangerPayNormativeProfile": "generic"
    },
    "gecc": {
      "normativeProfile": "generic",
      "normBadge": "Ato Conjunto CSJT.ENAMAT.GP nº 69/2026 · Portaria CNJ nº 351/2025"
    },
    "birthAllowance": {
      "normativeProfile": "generic",
      "normBadge": "Lei nº 8.112/1990, art. 196"
    },
    "benefits": {
      "normativeProfile": "pju_generic",
      "showPjuJointOrdinances": true,
      "proportionalFoodLabelTag": "PJU"
    },
    "abateTeto": {
      "allowSubstitutionEstimate": false
    }
  }
}$jt_config$::jsonb;
  v_current public.org_config%ROWTYPE;
BEGIN
  SELECT * INTO v_current FROM public.org_config WHERE org_slug = 'tst' FOR UPDATE;
  IF FOUND AND v_current.configuration = v_config AND v_current.status <> 'coming_soon' THEN
    RETURN;
  END IF;
  IF FOUND AND (v_current.status <> 'coming_soon' OR coalesce(v_current.configuration, '{}'::jsonb) <> '{}'::jsonb) THEN
    RAISE EXCEPTION 'org_config(tst) diferente do esperado: confira antes de aplicar.';
  END IF;
  INSERT INTO public.org_config (org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order, configuration)
  VALUES ('tst', 'Justiça do Trabalho (TST, CSJT e TRTs)', 'TST / CSJT / TRTs', 'PJU', 'federal', 'pju', 'beta',
    'Simulador para servidores do TST, do CSJT e dos TRTs, com as normas do CSJT. Em beta: falta conferir com contracheques reais.', 30, v_config)
  ON CONFLICT (org_slug) DO UPDATE SET org_name = EXCLUDED.org_name, short_name = EXCLUDED.short_name, status = EXCLUDED.status,
    description = EXCLUDED.description, display_order = EXCLUDED.display_order, configuration = EXCLUDED.configuration;
END
$jt$;

-- Fichas de /admin/normas. O que já existir fica como está.
INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($jt_norms$[
 {
  "issuer": "CSJT",
  "kind": "Resolução",
  "number": "101",
  "year": "2012",
  "summary": "Serviço extraordinário na Justiça do Trabalho de 1º e 2º graus.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/22417",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Texto consolidado até a Resolução CSJT nº 220/2018. Data de publicação do ato original a conferir.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "8ac46eee-87ca-5ccc-8ca3-b2103021ddde",
    "org": "tst",
    "subject": "Horas extras",
    "rule": "Base sem terço de férias e 13º; divisor 200; 50% em dia útil e sábado, 100% em domingo, feriado e recesso",
    "provision": "Arts. 4º a 8º",
    "from": "",
    "to": "",
    "impact": "Divisor e acréscimos das horas extras.",
    "status": "implemented",
    "evidence": "org_config(tst).payroll_rules.overtime_month_hours; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TST/CSJT",
  "kind": "Ato Conjunto",
  "number": "63",
  "year": "2024",
  "summary": "Jornada, serviço extraordinário e banco de horas no TST e no CSJT.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/240215",
  "publication": "",
  "validFrom": "2024-10-11",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Texto consolidado, com alteração de 07/08/2026.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "45ea9ea0-a5b7-5fb8-898e-d6776ee4af46",
    "org": "tst",
    "subject": "Horas extras no TST e no CSJT",
    "rule": "Divisor 200; 150 e 100 nas jornadas legais especiais de 30h e 20h",
    "provision": "Arts. 21 a 23",
    "from": "",
    "to": "",
    "impact": "Opções de jornada das horas extras.",
    "status": "implemented",
    "evidence": "org_config(tst).org_capabilities.overtime.weeklyHoursPresets; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Resolução",
  "number": "211",
  "year": "2017",
  "summary": "Uniformiza cálculos da folha de pagamento na Justiça do Trabalho.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/121170",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Texto consolidado até a Resolução CSJT nº 440/2026.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "6ca3bf6a-a810-5399-9d06-f37b86896bde",
    "org": "tst",
    "subject": "Adicional noturno",
    "rule": "Mesma base e mesmo divisor das horas extras; não reflete nas férias",
    "provision": "Art. 4º",
    "from": "",
    "to": "",
    "impact": "Card de adicional noturno. A norma não trata de FC e CJ.",
    "status": "implemented",
    "evidence": "org_config(tst).adicional_noturno; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Resolução",
  "number": "458",
  "year": "2026",
  "summary": "Institui a GAACTA na Justiça do Trabalho de 1º e 2º graus.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/272035",
  "publication": "2026-10-07",
  "validFrom": "2026-10-07",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Referendou o Ato CSJT.GP.SG.SEJUR nº 95/2026. Alterada pelo Ato nº 154/2026 quanto ao trabalho presencial.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "1952d0cb-6329-510c-89e1-52ebdecf50a1",
    "org": "tst",
    "subject": "GAACTA nos TRTs",
    "rule": "15% para CJ-1 a CJ-4; no CJ sem vínculo ou de fora do Judiciário, só sobre o CJ; entra no 13º",
    "provision": "Arts. 2º a 5º e 11",
    "from": "2026-09-01",
    "to": "",
    "impact": "GAACTA mensal e no 13º.",
    "status": "implemented",
    "evidence": "org_config(tst).gaacta_rules; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TST",
  "kind": "Resolução Administrativa",
  "number": "2921",
  "year": "2026",
  "summary": "Institui a GAACTA no TST, no CSJT e na Enamat.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/265606",
  "publication": "2026-05-20",
  "validFrom": "2026-05-20",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "205a5e7d-015f-5c48-adea-5056936b0fc1",
    "org": "tst",
    "subject": "GAACTA no TST e no CSJT",
    "rule": "15% para CJ-1 a CJ-4 nas estruturas listadas",
    "provision": "Resolução inteira",
    "from": "2026-06-01",
    "to": "",
    "impact": "GAACTA de junho a agosto de 2026, com aviso para os TRTs.",
    "status": "implemented",
    "evidence": "org_config(tst).gaacta_rules; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TST",
  "kind": "Resolução Administrativa",
  "number": "2940",
  "year": "2026",
  "summary": "Autoriza acumular a GAACTA com horas extras no TST, no CSJT e na Enamat.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/267270",
  "publication": "2026-06-16",
  "validFrom": "2026-06-16",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "52c803bb-8f4a-5239-87e6-2087d41ec267",
    "org": "tst",
    "subject": "GAACTA e horas extras",
    "rule": "Acúmulo permitido, com autorização prévia",
    "provision": "Resolução inteira",
    "from": "2026-06-16",
    "to": "",
    "impact": "Aviso nos cards. O cálculo não bloqueia o acúmulo.",
    "status": "implemented",
    "evidence": "org_config(tst).org_capabilities.overtime.gaactaCumulationNote; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Resolução",
  "number": "11",
  "year": "2005",
  "summary": "Indenização de transporte na Justiça do Trabalho.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/5350",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Texto consolidado até a Resolução CSJT nº 345/2022. DJU de 21/12/2005.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "e9126874-22d3-55fa-b7b3-2a24cd3ae957",
    "org": "tst",
    "subject": "Indenização de transporte",
    "rule": "Integral a partir de 20 dias; 1/20 por dia abaixo; paga no mês seguinte",
    "provision": "Arts. 1º a 3º",
    "from": "",
    "to": "",
    "impact": "Regra dos dias.",
    "status": "implemented",
    "evidence": "org_config(tst).transport_indemnity; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Ato",
  "number": "39",
  "year": "2025",
  "summary": "Valor da indenização de transporte: R$ 2.289,21.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/249176",
  "publication": "2025-04-30",
  "validFrom": "2025-03-01",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Ato de 29/04/2025, com efeitos desde 01/03/2025.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "6bc92205-fea4-587b-904b-54518e7afb8a",
    "org": "tst",
    "subject": "Indenização de transporte",
    "rule": "R$ 2.289,21",
    "provision": "Art. 1º",
    "from": "2025-03-01",
    "to": "",
    "impact": "Valor até 28/05/2026.",
    "status": "implemented",
    "evidence": "org_config(tst).transport_indemnity.versions; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Ato",
  "number": "65",
  "year": "2026",
  "summary": "Valor da indenização de transporte: R$ 2.391,30.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/267349",
  "publication": "2026-06-18",
  "validFrom": "2026-05-29",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "870e1790-95fd-5b9e-8547-2a926e2bbb24",
    "org": "tst",
    "subject": "Indenização de transporte",
    "rule": "R$ 2.391,30",
    "provision": "Art. 1º",
    "from": "2026-05-29",
    "to": "",
    "impact": "Valor atual.",
    "status": "implemented",
    "evidence": "org_config(tst).transport_indemnity.versions; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Resolução",
  "number": "124",
  "year": "2013",
  "summary": "Diárias na Justiça do Trabalho de 1º e 2º graus.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/29159",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Republicação 8, com as alterações até a Resolução CSJT nº 385/2024. O anexo está na republicação.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "56912ab1-46db-5761-bca0-65dd91786213",
    "org": "tst",
    "subject": "Diárias dos TRTs",
    "rule": "Percentuais da diária de Ministro do STF por cargo e destino; adicional de 80% da diária de analista; 60% acima de 7 dias; limite conferido por dia",
    "provision": "Arts. 2º, 3º, 5º, 6º, 7º e 25-A e Anexo I",
    "from": "",
    "to": "",
    "impact": "Card de diárias.",
    "status": "implemented",
    "evidence": "org_config(tst).dailies_rules; src/utils/dailiesDayCap.ts; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TST/CSJT",
  "kind": "Ato Conjunto",
  "number": "1",
  "year": "2026",
  "summary": "Limite da diária nacional em 2026: R$ 1.153,37.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/259629",
  "publication": "2026-01-19",
  "validFrom": "2026-01-19",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Vale para 2026, enquanto vigorar o art. 18, XII, da LDO 2026.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "87d083fc-29a7-51fe-9c1f-8e809520aaab",
    "org": "tst",
    "subject": "Limite das diárias",
    "rule": "R$ 1.153,37 por dia",
    "provision": "Art. 1º",
    "from": "2026-01-19",
    "to": "",
    "impact": "Corte da LDO.",
    "status": "implemented",
    "evidence": "org_config(tst).dailies_rules.ldo_cap; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TST",
  "kind": "Ato GDGSET.GP",
  "number": "400",
  "year": "2026",
  "summary": "Diárias e passagens no TST.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/268126",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Ato de 31/07/2026. Data de publicação a conferir.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "1729dbae-cde3-56f1-9c49-8b79d5de38cf",
    "org": "tst",
    "subject": "Diárias do TST",
    "rule": "Servidor: 60% da diária de Ministro do STF; adicional de deslocamento próprio; 60% acima de 45 dias",
    "provision": "Arts. 25 a 27 e tabela",
    "from": "",
    "to": "",
    "impact": "Diferente dos TRTs. O simulador avisa e não calcula.",
    "status": "update",
    "evidence": ""
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Resolução",
  "number": "315",
  "year": "2021",
  "summary": "Polícia judicial e GAS na Justiça do Trabalho.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/195974",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Lida nos arts. 35 e 48. Alterações posteriores a conferir.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "ca3b13b1-a699-5421-8cf0-0a7b0e0de54d",
    "org": "tst",
    "subject": "GAS",
    "rule": "35% do vencimento, vedada com FC ou CJ; entra na previdência, exceto para quem ingressou até 31/12/2003",
    "provision": "Arts. 35 e 48",
    "from": "",
    "to": "",
    "impact": "A GAS começa com a previdência marcada.",
    "status": "implemented",
    "evidence": "org_config(tst).payroll_rules.specific_gratification_pss_defaults; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Resolução",
  "number": "456",
  "year": "2026",
  "summary": "Adicional de qualificação na Justiça do Trabalho.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/271995",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Resolução de 28/08/2026. Revogou a Resolução CSJT nº 196/2017. Data de publicação a conferir.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "10883a8c-1110-578b-947a-64c1a21d1c0e",
    "org": "tst",
    "subject": "Adicional de qualificação",
    "rule": "Múltiplos do VR iguais aos do PJU",
    "provision": "Resolução inteira",
    "from": "",
    "to": "",
    "impact": "Usa a regra comum do PJU.",
    "status": "implemented",
    "evidence": "power_config(PJU).aq_rules"
   }
  ]
 },
 {
  "issuer": "CSJT/ENAMAT",
  "kind": "Ato Conjunto",
  "number": "69",
  "year": "2026",
  "summary": "GECC na Justiça do Trabalho.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/273604",
  "publication": "2026-11-18",
  "validFrom": "2026-11-18",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Os percentuais são os da Portaria CNJ nº 351/2025.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "ce24a69d-efe3-55f5-ad0c-3e842a83a45e",
    "org": "tst",
    "subject": "GECC",
    "rule": "Percentual máximo por hora sobre o maior vencimento básico federal; 80% para quem não tem nível superior; 120 horas por ano e mais 120 com autorização",
    "provision": "Ato inteiro",
    "from": "2026-11-18",
    "to": "",
    "impact": "GECC desde dezembro de 2026, primeiro mês completo.",
    "status": "implemented",
    "evidence": "org_config(tst).gecc_rules; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CNJ",
  "kind": "Portaria",
  "number": "351",
  "year": "2025",
  "summary": "Atualiza os percentuais da GECC no Judiciário.",
  "source": "https://atos.cnj.jus.br/atos/detalhar/6379",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Anexo lido em atos.cnj.jus.br. Data de publicação a conferir.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "6866799a-0b8a-537c-8e30-66f54b559e82",
    "org": "tst",
    "subject": "GECC",
    "rule": "Percentuais por atividade e formação",
    "provision": "Anexo",
    "from": "",
    "to": "",
    "impact": "Tabela da GECC da Justiça do Trabalho.",
    "status": "implemented",
    "evidence": "org_config(tst).gecc_rules; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Resolução",
  "number": "165",
  "year": "2016",
  "summary": "Substituição de função e cargo em comissão.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/83793",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Texto consolidado até a Resolução CSJT nº 363/2023.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "885d8990-5426-5316-896d-c201a2581394",
    "org": "tst",
    "subject": "Substituição",
    "rule": "Proporcional aos dias do mês, de 28 a 31",
    "provision": "Art. 8º, § 3º",
    "from": "",
    "to": "",
    "impact": "O simulador divide por 30. Diferença pequena em meses que não têm 30 dias.",
    "status": "review",
    "evidence": ""
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Ato CSJT.GP.SG.SEJUR",
  "number": "61",
  "year": "2025",
  "summary": "Grupo de trabalho sobre difícil provimento e adicional de atividade penosa.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/254258",
  "publication": "2025-08-15",
  "validFrom": "2025-08-15",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "3655b970-b2a4-53b5-9254-c23488b038ab",
    "org": "tst",
    "subject": "Penosidade",
    "rule": "O CSJT ainda estudava o adicional para servidores",
    "provision": "Art. 1º, II",
    "from": "2025-08-15",
    "to": "",
    "impact": "Adicional não habilitado na Justiça do Trabalho.",
    "status": "review",
    "evidence": ""
   }
  ]
 }
]$jt_norms$::jsonb) act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts n
  WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(act->>'issuer'))
    AND lower(btrim(n.document->>'kind')) = lower(btrim(act->>'kind'))
    AND replace(btrim(n.document->>'number'), '.', '') = replace(btrim(act->>'number'), '.', '')
    AND n.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

COMMIT;
