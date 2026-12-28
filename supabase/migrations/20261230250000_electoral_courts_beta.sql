-- Justiça Eleitoral (TSE e 27 TREs): abre o simulador em beta com as normas do TSE.
-- A ficha está em supabase/catalogs/pju/tse.json. Levantamento em src/docs/justica-eleitoral/LEVANTAMENTO.md.
-- Só grava sobre a ficha vazia "em breve". Reaplicar não muda nada. Os TREs são atendidos por esta ficha.
-- Para voltar atrás:
--   UPDATE public.org_config SET status = 'coming_soon', configuration = '{}'::jsonb WHERE org_slug = 'tse';

BEGIN;

DO $je$
DECLARE
  v_config jsonb := $je_config${
  "payroll_rules": {
    "overtime_month_hours": 200
  },
  "adicional_noturno": {
    "enabled": true,
    "rate": 0.25,
    "reduced_hour_minutes": 52.5,
    "block_for_commissioned": false,
    "apply_to_overtime": true,
    "norm_reference": "Lei nº 8.112/1990, art. 75"
  },
  "dailies_rules": {
    "embarkation_label": "Adicional de deslocamento",
    "tariff_versions": [
      {
        "valid_from": "2026-07-14",
        "valid_to": null,
        "source": "Portaria TSE nº 392/2026, sobre a diária de Ministro do STF de R$ 1.545,53; limite de R$ 1.153,37 da LDO de 2026",
        "minister_per_diem": 1545.53,
        "rates": {
          "ministro": 1545.53,
          "desembargador": 1545.53,
          "juiz": 1468.25,
          "juiz_titular": 1468.25,
          "juiz_substituto": 1468.25,
          "cj": 927.31,
          "analista": 927.31,
          "tecnico": 927.31,
          "auxiliar": 927.31,
          "fc1": 927.31,
          "fc2": 927.31,
          "fc3": 927.31,
          "fc4": 927.31,
          "fc5": 927.31,
          "fc6": 927.31
        },
        "embarkation_additional": {
          "completo": 741.85,
          "metade": 370.93
        },
        "per_diem_limit": 1153.37,
        "embarkation_description": "O adicional de deslocamento é de 80% da diária de nível superior e só existe em viagem nacional (art. 16 da Resolução TSE nº 23.323/2010). Não é devido em transporte próprio ou oficial."
      }
    ],
    "rate_reductions": [
      {
        "id": "ate_200_mil_habitantes",
        "label": "Cidade de até 200 mil habitantes",
        "factor": 0.8,
        "rates": {
          "ministro": 1236.42,
          "desembargador": 1236.42,
          "juiz": 1174.6,
          "juiz_titular": 1174.6,
          "juiz_substituto": 1174.6,
          "cj": 741.84,
          "analista": 741.84,
          "tecnico": 741.84,
          "auxiliar": 741.84,
          "fc1": 741.84,
          "fc2": 741.84,
          "fc3": 741.84,
          "fc4": 741.84,
          "fc5": 741.84,
          "fc6": 741.84
        },
        "embarkation_additional": {
          "completo": 593.47,
          "metade": 296.74
        },
        "reference": "Portaria TSE nº 392/2026. Não vale para capital, Distrito Federal e localidade especial, que têm a diária cheia. O adicional de R$ 593,47 segue a conta do TRE-AP: confira com o seu tribunal."
      }
    ],
    "ldo_cap": {
      "enabled": true,
      "per_diem_limit": 1153.37,
      "allocate_embarkation_by_day": false,
      "after_discounts_by_day": false,
      "additional_up_to_limit": true
    },
    "derived_from_minister": {
      "assistance_percentage": 0.8,
      "full_time_accompaniment_percentage": 0
    },
    "external_gloss": {
      "hospedagem": 0.5,
      "alimentacao": 0,
      "transporte": 0
    },
    "discount_rules": {
      "mandatory_benefit_discounts": true,
      "food_divisor": 22,
      "transport_divisor": 22,
      "exclude_weekends_and_holidays": true,
      "return_day_half_diem_business_day": true,
      "return_day_half_discount_business_day": false,
      "holidays": []
    },
    "normative_info": {
      "general_rule_label": "Resolução CNJ nº 73/2009",
      "branch_rule_label": "Resolução TSE nº 23.323/2010",
      "card_notice": "Todo servidor recebe a mesma diária, com ou sem CJ ou FC.",
      "notes": [
        "O limite da LDO, de R$ 1.153,37, soma uma diária cheia e o adicional, antes do desconto dos auxílios. Por isso o adicional pago é de R$ 226,06 nas capitais e de R$ 411,53 em cidade de até 200 mil habitantes. A conta foi conferida com os pagamentos que o TSE publicou em 2026.",
        "Em cidade de até 200 mil habitantes, o adicional segue a conta do TRE-AP: 80% da diária menor, ou R$ 593,47. A Resolução não detalha esse ponto: confira com o seu tribunal.",
        "Na viagem de um dia, sem pernoite, a diária cai pela metade e o adicional continua igual, como em pagamento publicado pelo TSE em 2026. O seu tribunal pode fazer outra conta.",
        "A diária é paga pela metade sem pernoite, no dia da volta, dentro da própria jurisdição ou com hospedagem fornecida ou custeada por órgão ou entidade (art. 14). Alimentação e transporte fornecidos não reduzem a diária.",
        "Quem acompanha ministro do TSE ou membro de TRE recebe 80% da diária da autoridade (art. 12).",
        "Quando a viagem passa por mais de uma cidade, há mais 40% da diária por destino (art. 16, § 1º). A calculadora não soma essa parte: use um crédito avulso.",
        "Os auxílios são descontados nos dias de diária, menos em fins de semana e feriados (art. 15). O dia da volta tem desconto inteiro, como fazem o TSE, o TRE-BA e o TRE-RN."
      ]
    },
    "abroad": {
      "source": "Resolução TSE nº 23.323/2010, arts. 6º a 8º, e Portaria TSE nº 392/2026",
      "minister_per_diem": 959.4,
      "rates": {
        "ministro": 959.4,
        "desembargador": 959.4,
        "juiz": 911.43,
        "juiz_titular": 911.43,
        "juiz_substituto": 911.43,
        "cj": 575.64,
        "analista": 575.64,
        "tecnico": 575.64,
        "auxiliar": 575.64,
        "fc1": 575.64,
        "fc2": 575.64,
        "fc3": 575.64,
        "fc4": 575.64,
        "fc5": 575.64,
        "fc6": 575.64
      },
      "external_gloss": {
        "hospedagem": 0.5
      },
      "reduction_ids": [],
      "notices": [
        "No exterior, a diária é inteira também no dia da partida e no da chegada. Se houver pernoite obrigatório no Brasil, conte esse dia como diária nacional.",
        "O limite da LDO vale só para viagem no território nacional."
      ],
      "embarkation_notice": "O adicional de deslocamento só é pago nos trechos nacionais (art. 16)."
    }
  },
  "gaacta_rules": {
    "enabled": true,
    "choiceLabel": "Onde você ocupa o cargo em comissão?",
    "choices": [
      {
        "id": "tre",
        "label": "TRE"
      },
      {
        "id": "tse",
        "label": "TSE"
      },
      {
        "id": "tse_assessor_chefe",
        "label": "TSE, Assessor-Chefe de Gabinete",
        "roles": [
          "cj3"
        ]
      }
    ],
    "versions": [
      {
        "validFrom": "2026-08",
        "validTo": null,
        "choices": [
          "tre"
        ],
        "percentage": 0.15,
        "reference": "Nos TREs, a Resolução TSE nº 23.773/2026 instituiu a GAACTA, com efeitos desde 01/08/2026."
      },
      {
        "validFrom": "2026-08",
        "validTo": "2026-09",
        "choices": [
          "tse",
          "tse_assessor_chefe"
        ],
        "percentage": 0.15,
        "reference": "No TSE, a Resolução TSE nº 23.773/2026 instituiu a GAACTA, com efeitos desde 01/08/2026.",
        "notice": "De 1º a 23 de agosto de 2026, o TSE pagava 15% para todos os CJ. Desde 24 de agosto, CJ-2, CJ-3 e CJ-4 têm percentual maior. A calculadora usa 15% no mês inteiro e não divide agosto: confira com o contracheque."
      },
      {
        "validFrom": "2026-09",
        "validTo": null,
        "choices": [
          "tse"
        ],
        "percentage": 0.15,
        "percentages": {
          "cj1": 0.15,
          "cj2": 0.17,
          "cj3": 0.2,
          "cj4": 0.225
        },
        "reference": "No TSE, o percentual varia por CJ desde 24/08/2026 (Resolução TSE nº 23.773/2026, art. 3º, com a Resolução TSE nº 23.785/2026)."
      },
      {
        "validFrom": "2026-09",
        "validTo": null,
        "choices": [
          "tse_assessor_chefe"
        ],
        "percentage": 0.225,
        "reference": "No TSE, o CJ-3 de Assessor-Chefe do Gabinete da Presidência ou de Gabinete de Ministro tem o percentual do CJ-4 desde 24/08/2026 (Resolução TSE nº 23.773/2026, art. 3º, com a Resolução TSE nº 23.785/2026)."
      }
    ]
  },
  "commission_rules": {
    "enabled": true,
    "gaacta_source": {
      "label": "Resolução TSE nº 23.773/2026, art. 3º, com a Resolução TSE nº 23.785/2026",
      "url": "https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=230"
    }
  },
  "credit_incidence_rules": {
    "thirteenth": {
      "gaacta": [
        {
          "ir": false,
          "pss": false,
          "reference": "Resolução TSE nº 23.773/2026, arts. 4º e 5º"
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
        "valid_from": "2017-12-19",
        "valid_to": null,
        "source": "https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2017&numDiario=245",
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
            "id": "superior",
            "label": "Nível superior"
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
        "activities": [
          {
            "id": "je_facilitador",
            "kind": "course",
            "label": "Facilitador de aprendizagem em curso presencial",
            "rates": {
              "superior": 1.6,
              "especializacao": 1.7,
              "mestrado": 1.8,
              "doutorado": 1.9
            },
            "allowPlanning": false,
            "hoursBasisNote": "O facilitador não recebe horas a mais por elaborar o material didático."
          },
          {
            "id": "je_tutoria",
            "kind": "course",
            "label": "Tutoria em curso a distância",
            "rates": {
              "superior": 0.9,
              "especializacao": 1.0,
              "mestrado": 1.1,
              "doutorado": 1.2
            },
            "allowPlanning": false
          },
          {
            "id": "je_material_presencial",
            "kind": "course",
            "label": "Elaboração de material didático de curso presencial",
            "rates": {
              "superior": 1.15,
              "especializacao": 1.15,
              "mestrado": 1.25,
              "doutorado": 1.35
            },
            "allowPlanning": false
          },
          {
            "id": "je_conteudo_ead",
            "kind": "course",
            "label": "Elaboração de conteúdo de curso a distância",
            "rates": {
              "superior": 1.3,
              "especializacao": 1.4,
              "mestrado": 1.5,
              "doutorado": 1.6
            },
            "allowPlanning": false
          },
          {
            "id": "je_banca",
            "kind": "exam",
            "label": "Banca examinadora ou comissão de concurso",
            "rates": {
              "superior": 0.6,
              "especializacao": 0.65,
              "mestrado": 0.7,
              "doutorado": 0.75
            },
            "allowPlanning": false
          },
          {
            "id": "je_logistica",
            "kind": "exam",
            "label": "Logística de concurso",
            "rates": {
              "superior": 0.8,
              "especializacao": 0.9,
              "mestrado": 1.0,
              "doutorado": 1.1
            },
            "allowPlanning": false
          },
          {
            "id": "je_aplicacao",
            "kind": "exam",
            "label": "Aplicação e fiscalização de provas",
            "rates": {
              "superior": 0.9,
              "especializacao": 0.9,
              "mestrado": 0.9,
              "doutorado": 0.9
            },
            "allowPlanning": false
          }
        ]
      }
    ]
  },
  "org_capabilities": {
    "dailies": {
      "normProfile": "generic",
      "embarkationMode": "selector",
      "teamRate": false,
      "defaultAssistedAuthority": "ministro_tse",
      "assistedAuthorities": [
        {
          "id": "ministro_tse",
          "label": "Ministro do TSE ou membro de TRE",
          "rateKey": "ministro"
        }
      ]
    },
    "overtime": {
      "defaultWeeklyHours": 40,
      "defaultDivisor": 200,
      "monthlyHourCap": 60,
      "normBadgePrefix": "Res. TSE nº 22.901/2008",
      "formulaLabel": "Res. TSE nº 22.901/2008, art. 9º: divisor 200",
      "capNoticeRegular": "no art. 4º da Resolução TSE nº 22.901/2008. O que passa disso, até 30 horas, vai para compensação",
      "helpNormReference": "arts. 2º a 11 da Resolução TSE nº 22.901/2008",
      "nightOvertimeNormReference": "art. 75 da Lei nº 8.112/1990",
      "notice": "O pagamento só existe nos períodos autorizados, como o das eleições e o recesso. Fora deles, a hora extra vira compensação. O domingo e o feriado só são pagos nos casos do art. 4º da Resolução TSE nº 22.901/2008.",
      "gaactaCumulationNote": "As Resoluções TSE nº 22.901/2008 e nº 23.773/2026 não proíbem receber a GAACTA e as horas extras no mesmo mês. Confirme com o tribunal.",
      "weeklyHoursPresets": [
        {
          "hours": 40,
          "divisor": 200,
          "label": "40h semanais (Divisor 200) — Regra da Justiça Eleitoral",
          "shortLabel": "40h semanais (Divisor 200)"
        },
        {
          "hours": 30,
          "divisor": 150,
          "label": "30h semanais (Divisor 150) — Jornada reduzida com redução de salário e Odontologia"
        },
        {
          "hours": 20,
          "divisor": 100,
          "label": "20h semanais (Divisor 100) — Medicina"
        }
      ],
      "customWeeklyHoursLabel": "Outra jornada personalizada..."
    },
    "nightShiftHelp": {
      "normProfile": "generic",
      "notice": "A Justiça Eleitoral não tem norma própria sobre o adicional noturno. O cálculo segue a Lei nº 8.112/1990, art. 75: confira com o seu tribunal."
    },
    "substitution": {
      "notice": "A calculadora divide a diferença por 30. Cada tribunal eleitoral tem regra própria sobre os dias que contam: confira com o seu."
    },
    "transportIndemnity": {
      "allowCommissionedAdHoc": false
    },
    "specialCompensation": {
      "gaactaAvailable": true,
      "historicalLicenseAvailable": false,
      "normativeProfile": "generic",
      "gaactaStart": "2026-08",
      "gaactaBeforeStartWarning": "A GAACTA começa em agosto de 2026 na Justiça Eleitoral.",
      "gaactaNotes": [
        "Vale para CJ-1 a CJ-4. Nos TREs, são 15% para todos. No TSE, são 15% no CJ-1, 17% no CJ-2, 20% no CJ-3 e 22,5% no CJ-4 e no CJ-3 de Assessor-Chefe do Gabinete da Presidência ou de Ministro.",
        "Não vale para quem é de carreira jurídica e foi cedido à Justiça Eleitoral (art. 2º, parágrafo único).",
        "Continua nas férias e nos afastamentos contados como efetivo exercício, menos na licença para capacitação (art. 5º)."
      ],
      "gaactaVacationNote": "O art. 4º da Resolução TSE nº 23.773/2026 deixa a GAACTA fora da base de adicionais e gratificações, como o terço de férias. A opção GAACTA abaixo serve só para simulação.",
      "gaactaThirteenthNotes": [
        "A GAACTA entra na base do 13º (Resolução TSE nº 23.773/2026, art. 5º, com o texto de dezembro de 2026). Ela não é somada automaticamente: em Personalizar cálculo, marque GAACTA na composição ou informe o valor do contracheque.",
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
      "normBadge": "Resolução TSE nº 23.545/2017"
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
}$je_config$::jsonb;
  v_current public.org_config%ROWTYPE;
BEGIN
  SELECT * INTO v_current FROM public.org_config WHERE org_slug = 'tse' FOR UPDATE;
  IF FOUND AND v_current.configuration = v_config AND v_current.status <> 'coming_soon' THEN
    RETURN;
  END IF;
  IF FOUND AND (v_current.status <> 'coming_soon' OR coalesce(v_current.configuration, '{}'::jsonb) <> '{}'::jsonb) THEN
    RAISE EXCEPTION 'org_config(tse) diferente do esperado: confira antes de aplicar.';
  END IF;
  INSERT INTO public.org_config (org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order, configuration)
  VALUES ('tse', 'Justiça Eleitoral (TSE e TREs)', 'TSE / TREs', 'PJU', 'federal', 'pju', 'beta',
    'Simulador para servidores do TSE e dos 27 TREs, com as normas do TSE. Em beta: falta conferir com contracheques reais.', 40, v_config)
  ON CONFLICT (org_slug) DO UPDATE SET org_name = EXCLUDED.org_name, short_name = EXCLUDED.short_name, status = EXCLUDED.status,
    description = EXCLUDED.description, display_order = EXCLUDED.display_order, configuration = EXCLUDED.configuration;
END
$je$;

-- Fichas de /admin/normas. O que já existir fica como está.
INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($je_norms$[
 {
  "issuer": "TSE",
  "kind": "Resolução",
  "number": "22.901",
  "year": "2008",
  "summary": "Serviço extraordinário na Justiça Eleitoral.",
  "source": "https://www.tse.jus.br/legislacao/compilada/res/2008/resolucao-no-22-901-de-12-de-agosto-de-2008",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Texto compilado até a Resolução TSE nº 23.629/2020. Cada TRE detalha as regras.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "370134c3-7538-543c-bb3b-8b70130b47e7",
    "org": "tse",
    "subject": "Horas extras",
    "rule": "Divisor 200, ou 150 e 100 nas jornadas de 30h e 20h; 50% em dia útil e sábado, 100% em domingo e feriado; 60 horas por mês",
    "provision": "Arts. 4º e 9º",
    "from": "",
    "to": "",
    "impact": "Divisor, acréscimos, jornadas e aviso do limite mensal.",
    "status": "implemented",
    "evidence": "org_config(tse).org_capabilities.overtime; tests/electoralCourtCalculator.test.ts"
   },
   {
    "id": "46ba0a42-8a86-5017-9a80-901176c7638b",
    "org": "tse",
    "subject": "Períodos de hora extra",
    "rule": "Pagamento só em período eleitoral, recesso, plebiscito, fechamento do cadastro e situação excepcional; domingo e feriado com exceções",
    "provision": "Arts. 2º e 4º",
    "from": "",
    "to": "",
    "impact": "Aviso no card. A calculadora não confere a data.",
    "status": "implemented",
    "evidence": "org_config(tse).org_capabilities.overtime.notice; tests/electoralCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TSE",
  "kind": "Resolução",
  "number": "23.629",
  "year": "2020",
  "summary": "Divisor 200 nas horas extras da Justiça Eleitoral.",
  "source": "https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2020&numDiario=175",
  "publication": "2020-09-01",
  "validFrom": "2020-09-01",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "dabe4168-dca1-500a-9850-249423cb60ce",
    "org": "tse",
    "subject": "Divisor das horas extras",
    "rule": "Divisor 200",
    "provision": "Altera o art. 9º da Resolução nº 22.901/2008",
    "from": "2020-09-01",
    "to": "",
    "impact": "Divisor padrão das horas extras.",
    "status": "implemented",
    "evidence": "org_config(tse).payroll_rules.overtime_month_hours; tests/electoralCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TSE",
  "kind": "Portaria",
  "number": "380",
  "year": "2026",
  "summary": "Serviço extraordinário no TSE em 2026.",
  "source": "https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=109",
  "publication": "2026-07-02",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "3312c5fb-b692-5dd3-b570-e9278583b5a5",
    "org": "tse",
    "subject": "Horas extras no TSE em 2026",
    "rule": "Organiza o serviço extraordinário do ano eleitoral no TSE",
    "provision": "",
    "from": "",
    "to": "",
    "impact": "Não muda o cálculo por hora. Vale só para o TSE.",
    "status": "review",
    "evidence": "Levantamento de 28/12/2026"
   }
  ]
 },
 {
  "issuer": "TSE",
  "kind": "Resolução",
  "number": "23.323",
  "year": "2010",
  "summary": "Diárias e passagens na Justiça Eleitoral.",
  "source": "https://www.tse.jus.br/legislacao/compilada/res/2010/resolucao-no-23-323-de-19-de-agosto-de-2010",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Os arts. 5º a 16 seguem com o texto original. As Resoluções nº 23.534/2017 e 23.707/2022 tratam de passagens.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "917f87d8-a138-5476-bf18-9249ebf66008",
    "org": "tse",
    "subject": "Diárias",
    "rule": "60% da diária de ministro para todo servidor; metade sem pernoite, na volta ou com hospedagem fornecida",
    "provision": "Arts. 11 e 14",
    "from": "",
    "to": "",
    "impact": "Valor único da diária e redução por hospedagem.",
    "status": "implemented",
    "evidence": "org_config(tse).dailies_rules; tests/electoralCourtCalculator.test.ts"
   },
   {
    "id": "a0ab81dc-88b7-5cf8-b2d6-3a28b156da87",
    "org": "tse",
    "subject": "Adicional de deslocamento",
    "rule": "80% da diária de nível superior, só em trecho nacional",
    "provision": "Art. 16",
    "from": "",
    "to": "",
    "impact": "Adicional de deslocamento do card.",
    "status": "implemented",
    "evidence": "org_config(tse).dailies_rules.tariff_versions[0].embarkation_additional; tests/electoralCourtCalculator.test.ts"
   },
   {
    "id": "ca1b3812-f4a1-52b2-9799-7b2e91b8d89c",
    "org": "tse",
    "subject": "Adicional por destino a mais",
    "rule": "Mais 40% da diária por destino",
    "provision": "Art. 16, § 1º",
    "from": "",
    "to": "",
    "impact": "Só aviso na ajuda. O valor entra como crédito avulso.",
    "status": "review",
    "evidence": "org_config(tse).dailies_rules.normative_info.notes"
   },
   {
    "id": "fb12db94-4fc2-5b2f-8d94-27a8c922d8e6",
    "org": "tse",
    "subject": "Acompanhamento de autoridade",
    "rule": "80% da diária de ministro do TSE ou membro de TRE",
    "provision": "Art. 12",
    "from": "",
    "to": "",
    "impact": "Opção em Situações especiais.",
    "status": "implemented",
    "evidence": "org_config(tse).org_capabilities.dailies.assistedAuthorities; tests/electoralCourtCalculator.test.ts"
   },
   {
    "id": "d0aa73b0-37ca-5e9b-af5b-7cceafb31fd7",
    "org": "tse",
    "subject": "Desconto dos auxílios nas diárias",
    "rule": "Alimentação e transporte, menos em fins de semana e feriados",
    "provision": "Art. 15",
    "from": "",
    "to": "",
    "impact": "Desconto por dia útil. O divisor 22 vem da prática do TSE, do TRE-BA e do TRE-RN.",
    "status": "implemented",
    "evidence": "org_config(tse).dailies_rules.discount_rules; tests/electoralCourtCalculator.test.ts"
   },
   {
    "id": "587eb4f6-34a7-5e9c-9675-999c20314ff3",
    "org": "tse",
    "subject": "Diárias no exterior",
    "rule": "Diária inteira na partida e na chegada, sem adicional",
    "provision": "Arts. 6º a 8º",
    "from": "",
    "to": "",
    "impact": "Viagem internacional do card.",
    "status": "implemented",
    "evidence": "org_config(tse).dailies_rules.abroad; tests/electoralCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TSE",
  "kind": "Portaria",
  "number": "392",
  "year": "2026",
  "summary": "Valores das diárias na Justiça Eleitoral.",
  "source": "https://www.tse.jus.br/legislacao/compilada/prt/2026/portaria-no-392-de-1o-de-julho-de-2026",
  "publication": "2026-07-14",
  "validFrom": "2026-07-14",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Republicada com o anexo em 16/07/2026. Revogou a Portaria TSE nº 54/2024.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "fc493ede-6867-5f77-be0a-0a5249bd20eb",
    "org": "tse",
    "subject": "Valores das diárias",
    "rule": "Servidor: R$ 927,31, R$ 741,84 em cidade de até 200 mil habitantes e US$ 575,64 no exterior",
    "provision": "Anexo",
    "from": "2026-07-14",
    "to": "",
    "impact": "Tabela de diárias.",
    "status": "implemented",
    "evidence": "org_config(tse).dailies_rules.tariff_versions; org_config(tse).dailies_rules.rate_reductions; tests/electoralCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "União",
  "kind": "Lei",
  "number": "15.321",
  "year": "2025",
  "summary": "Diretrizes orçamentárias de 2026.",
  "source": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15321.htm",
  "publication": "",
  "validFrom": "2026-01-01",
  "validTo": "2026-12-31",
  "checkedOn": "2026-12-28",
  "notes": "O valor de R$ 1.153,37 consta da Portaria TRE-AP nº 11/2026 e dos pagamentos publicados pelo TSE. Falta o limite de 2027.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "a1ed543f-e1cb-50bf-8a29-eb556475d1dc",
    "org": "tse",
    "subject": "Limite das diárias",
    "rule": "O limite da diária inclui o deslocamento",
    "provision": "Art. 18, XII e § 5º",
    "from": "2026-01-01",
    "to": "2026-12-31",
    "impact": "Diária e adicional param em R$ 1.153,37, antes dos descontos.",
    "status": "implemented",
    "evidence": "org_config(tse).dailies_rules.ldo_cap; tests/electoralCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TRE-AP",
  "kind": "Portaria",
  "number": "11",
  "year": "2026",
  "summary": "Diárias no TRE do Amapá, com o limite da LDO.",
  "source": "https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=AP&anoDiario=2026&numDiario=16",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Vale só para o TRE-AP. Usada como referência, com aviso no card.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "2f5626a2-f1d7-53dd-b86c-df88fe2b2d31",
    "org": "tse",
    "subject": "Limite e adicional em cidade menor",
    "rule": "Limite de R$ 1.153,37; adicional de 80% sobre a diária da localidade",
    "provision": "",
    "from": "",
    "to": "",
    "impact": "Referência para o adicional de R$ 593,47 em cidade de até 200 mil habitantes.",
    "status": "implemented",
    "evidence": "org_config(tse).dailies_rules.rate_reductions[0].embarkation_additional; tests/electoralCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TSE",
  "kind": "Resolução",
  "number": "23.773",
  "year": "2026",
  "summary": "GAACTA na Justiça Eleitoral.",
  "source": "https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=143",
  "publication": "",
  "validFrom": "2026-08-01",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "3657fb47-47bb-5c65-974f-80361a40de34",
    "org": "tse",
    "subject": "GAACTA",
    "rule": "15% da remuneração para CJ-1 a CJ-4, desde 01/08/2026",
    "provision": "Arts. 2º a 5º",
    "from": "2026-08-01",
    "to": "",
    "impact": "GAACTA nos TREs e, em agosto de 2026, no TSE.",
    "status": "implemented",
    "evidence": "org_config(tse).gaacta_rules; tests/electoralCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TSE",
  "kind": "Resolução",
  "number": "23.785",
  "year": "2026",
  "summary": "Altera a GAACTA da Justiça Eleitoral.",
  "source": "https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2026&numDiario=230",
  "publication": "2026-12-18",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Agosto de 2026 fica dividido no TSE: a calculadora avisa e usa 15%.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "68e78296-2dd6-5af4-bdb4-266895614c0d",
    "org": "tse",
    "subject": "GAACTA no TSE",
    "rule": "15% no CJ-1, 17% no CJ-2, 20% no CJ-3 e 22,5% no CJ-4 e no CJ-3 de Assessor-Chefe de Gabinete",
    "provision": "Altera o art. 3º da Resolução nº 23.773/2026",
    "from": "2026-08-24",
    "to": "",
    "impact": "Percentual por CJ quando a pessoa escolhe TSE.",
    "status": "implemented",
    "evidence": "org_config(tse).gaacta_rules.versions; tests/electoralCourtCalculator.test.ts"
   },
   {
    "id": "dc2d3752-6c38-5fe8-9386-24570fcd60b2",
    "org": "tse",
    "subject": "GAACTA no 13º",
    "rule": "A GAACTA entra no 13º salário",
    "provision": "Altera o art. 5º da Resolução nº 23.773/2026",
    "from": "",
    "to": "",
    "impact": "Aviso no card do 13º e tratamento sem IR e previdência.",
    "status": "implemented",
    "evidence": "org_config(tse).credit_incidence_rules.thirteenth.gaacta; tests/electoralCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TSE",
  "kind": "Resolução",
  "number": "23.545",
  "year": "2017",
  "summary": "Gratificação por encargo de curso ou concurso na Justiça Eleitoral.",
  "source": "https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2017&numDiario=245",
  "publication": "2017-12-19",
  "validFrom": "2017-12-19",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "8017133f-91ca-5dd8-bfa0-b61b68f99ccc",
    "org": "tse",
    "subject": "GECC",
    "rule": "Percentual por hora conforme a atividade e a formação; 120 horas por ano, mais 120 com autorização",
    "provision": "Art. 1º e Anexo II",
    "from": "2017-12-19",
    "to": "",
    "impact": "Tabela da GECC.",
    "status": "implemented",
    "evidence": "org_config(tse).gecc_rules; tests/electoralCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TSE",
  "kind": "Resolução",
  "number": "23.527",
  "year": "2017",
  "summary": "Reembolso de mandados na Justiça Eleitoral.",
  "source": "https://dje-rest.tse.jus.br/dje/rest/downloadDiario?tribunal=TSE&anoDiario=2017&numDiario=190",
  "publication": "2017-10-02",
  "validFrom": "2017-10-02",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "d60571c2-1aab-569e-9e12-d91893881c72",
    "org": "tse",
    "subject": "Reembolso por mandado",
    "rule": "Valor por mandado e limite mensal fixados por cada tribunal",
    "provision": "Arts. 6º e 8º",
    "from": "2017-10-02",
    "to": "",
    "impact": "Sem card próprio. O valor entra como crédito avulso.",
    "status": "review",
    "evidence": "Levantamento de 28/12/2026"
   }
  ]
 },
 {
  "issuer": "TSE",
  "kind": "Resolução",
  "number": "20.703",
  "year": "2000",
  "summary": "Substituição de cargo em comissão e função no TSE.",
  "source": "https://www.tse.jus.br/legislacao/compilada/res/2000",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Vale só para o TSE. Alterada pela Resolução nº 23.782/2026, que trata da designação. Os TREs têm regra própria.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "acdf6fbb-0c41-583a-bb1d-0ae11914f73f",
    "org": "tse",
    "subject": "Substituição de função",
    "rule": "Nos primeiros 30 dias, a remuneração mais vantajosa; depois, a da substituição. Dias não úteis antes ou depois do impedimento não contam",
    "provision": "Arts. 4º e 5º",
    "from": "",
    "to": "",
    "impact": "Aviso no card. O cálculo segue dividindo por 30.",
    "status": "review",
    "evidence": "org_config(tse).org_capabilities.substitution.notice; tests/electoralCourtCalculator.test.ts"
   }
  ]
 }
]$je_norms$::jsonb) act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts n
  WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(act->>'issuer'))
    AND lower(btrim(n.document->>'kind')) = lower(btrim(act->>'kind'))
    AND replace(btrim(n.document->>'number'), '.', '') = replace(btrim(act->>'number'), '.', '')
    AND n.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

COMMIT;
