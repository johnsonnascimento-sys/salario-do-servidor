-- STJ: abre o simulador em beta com as normas do tribunal.
-- A ficha está em supabase/catalogs/pju/stj.json. Levantamento em src/docs/stj/LEVANTAMENTO.md.
-- Só grava sobre a ficha vazia "em breve". Reaplicar não muda nada.
-- Para voltar atrás:
--   UPDATE public.org_config SET status = 'coming_soon', configuration = '{}'::jsonb WHERE org_slug = 'stj';

BEGIN;

DO $stj$
DECLARE
  v_config jsonb := $stj_config${
  "payroll_rules": {
    "overtime_month_hours": 175
  },
  "adicional_noturno": {
    "enabled": true,
    "rate": 0.25,
    "reduced_hour_minutes": 52.5,
    "block_for_commissioned": false,
    "apply_to_overtime": true,
    "norm_reference": "Instrução Normativa STJ/GDG nº 2/2016"
  },
  "periculosidade_activation": {
    "enabled": true
  },
  "dailies_rules": {
    "embarkation_label": "Adicional de deslocamento",
    "tariff_versions": [
      {
        "valid_from": "2025-05-14",
        "valid_to": null,
        "source": "Portaria STJ/GDG nº 358/2025; limite de R$ 1.153,37 por diária, visto nos pagamentos de 2026",
        "minister_per_diem": 1545.53,
        "rates": {
          "ministro": 1545.53,
          "desembargador": 1545.53,
          "juiz": 1468.25,
          "juiz_titular": 1468.25,
          "juiz_substituto": 1468.25,
          "cj": 927.32,
          "analista": 927.32,
          "tecnico": 927.32,
          "auxiliar": 927.32,
          "fc1": 927.32,
          "fc2": 927.32,
          "fc3": 927.32,
          "fc4": 927.32,
          "fc5": 927.32,
          "fc6": 927.32
        },
        "embarkation_additional": {
          "completo": 102,
          "metade": 0
        },
        "per_diem_limit": 1153.37,
        "embarkation_description": "O adicional de deslocamento é de 11% da diária de servidor e só existe em viagem nacional (art. 10 da Resolução STJ nº 1/2015). Entra uma vez por viagem de ida e volta. Com mais de uma cidade de destino, o tribunal pode pagar mais de uma vez."
      }
    ],
    "rate_reductions": [
      {
        "id": "mais_de_45_dias",
        "label": "Evento com mais de 45 dias",
        "factor": 0.6,
        "reference": "Art. 7º da Resolução STJ nº 1/2015."
      }
    ],
    "ldo_cap": {
      "enabled": true,
      "per_diem_limit": 1153.37,
      "allocate_embarkation_by_day": false,
      "after_discounts_by_day": false,
      "after_discounts_total": true
    },
    "derived_from_minister": {
      "assistance_percentage": 0.8,
      "full_time_accompaniment_percentage": 0.9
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
      "branch_rule_label": "Resolução STJ nº 1/2015",
      "card_notice": "Todo servidor recebe a mesma diária, com ou sem CJ ou FC.",
      "notes": [
        "O limite da LDO é de R$ 1.153,37 por diária. Ele vale para o total da viagem, com o adicional e já sem os auxílios. A conta fechou com 214 dos 218 pagamentos nacionais conferidos, de oito meses de 2026. Na prática, só atinge quem acompanha autoridade.",
        "Nos pagamentos publicados, o adicional de R$ 102,00 às vezes não aparece, e a lista não diz o motivo. Se você não recebeu, escolha a opção sem adicional.",
        "A diária é paga pela metade sem pernoite, no dia da volta ou com hospedagem custeada por outro órgão ou entidade (art. 9º).",
        "Quem acompanha ministro, juiz auxiliar ou juiz instrutor recebe 80% da diária da autoridade na assistência direta e 90% em tempo integral, com hospedagem no mesmo local (art. 5º).",
        "Os auxílios são descontados nos dias de diária, menos em fins de semana e feriados (art. 16). O dia da volta tem desconto inteiro, como nos pagamentos de 2026.",
        "Não há diária dentro da mesma região metropolitana, salvo com pernoite (art. 18)."
      ]
    },
    "abroad": {
      "source": "Resolução STJ nº 1/2015, art. 13, e Portaria STJ/GDG nº 358/2025",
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
        "São no máximo cinco diárias no exterior, ou sete na Ásia, salvo situação imprevista e justificada (art. 13). A calculadora não confere esse limite.",
        "A diária é inteira, da data do desembarque no exterior até o dia do embarque de volta. Se a volta à sede for no dia seguinte ao da chegada ao Brasil, conte uma diária nacional inteira.",
        "Com hospedagem, alimentação e transporte pagos por outro órgão, não há diária no exterior.",
        "Os auxílios são descontados nos dias úteis que você informar (art. 16). A lista de pagamentos do STJ traz, nessas viagens, um abatimento em dólar sem dizer o motivo: confira com o tribunal."
      ],
      "embarkation_notice": "O adicional de deslocamento só é pago em viagem nacional (art. 10)."
    }
  },
  "gaacta_rules": {
    "enabled": true,
    "choiceLabel": "Você chefia gabinete ou é Assessor-Chefe Especial da Presidência?",
    "baseCeiling": true,
    "choices": [
      {
        "id": "stj_chefia",
        "label": "Sim",
        "roles": [
          "cj3"
        ]
      },
      {
        "id": "stj",
        "label": "Não"
      }
    ],
    "versions": [
      {
        "validFrom": "2026-06",
        "validTo": "2026-08",
        "choices": [
          "stj"
        ],
        "percentage": 0.15,
        "reference": "No STJ, a Resolução STJ/GP nº 30/2026 instituiu a GAACTA, com efeitos desde 01/06/2026."
      },
      {
        "validFrom": "2026-08",
        "validTo": "2026-09",
        "choices": [
          "stj"
        ],
        "percentage": 0.15,
        "reference": "No STJ, a Resolução STJ/GP nº 30/2026 instituiu a GAACTA, com efeitos desde 01/06/2026.",
        "notice": "De 1º a 23 de agosto de 2026, o STJ pagava 15% para todos os CJ. Desde 24 de agosto, CJ-2, CJ-3 e CJ-4 têm percentual maior. A calculadora usa 15% no mês inteiro e não divide agosto: confira com o contracheque."
      },
      {
        "validFrom": "2026-09",
        "validTo": null,
        "choices": [
          "stj"
        ],
        "percentage": 0.15,
        "percentages": {
          "cj1": 0.15,
          "cj2": 0.17,
          "cj3": 0.2,
          "cj4": 0.225
        },
        "reference": "No STJ, o percentual varia por CJ desde 24/08/2026 (Resolução STJ/GP nº 30/2026, art. 3º, com a Resolução STJ/GP nº 81/2026)."
      },
      {
        "validFrom": "2026-09",
        "validTo": null,
        "choices": [
          "stj_chefia"
        ],
        "percentage": 0.225,
        "reference": "No STJ, o CJ-3 que chefia gabinete ou é Assessor-Chefe Especial da Presidência tem o percentual do CJ-4 desde 24/08/2026 (Resolução STJ/GP nº 30/2026, art. 3º, IV e § 1º, com a Resolução STJ/GP nº 81/2026)."
      }
    ]
  },
  "commission_rules": {
    "enabled": true,
    "gaacta_source": {
      "label": "Resolução STJ/GP nº 30/2026, art. 3º, com a Resolução STJ/GP nº 81/2026",
      "url": "https://bdjur.stj.jus.br/handle/2011/213601"
    }
  },
  "credit_incidence_rules": {
    "thirteenth": {
      "gaacta": [
        {
          "ir": false,
          "pss": false,
          "reference": "Resolução STJ/GP nº 30/2026, arts. 4º e 5º"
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
        "valid_from": "2023-05-19",
        "valid_to": null,
        "source": "https://bdjur.stj.jus.br/handle/2011/169164",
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
            "label": "Ensino médio"
          },
          {
            "id": "graduacao",
            "label": "Graduação"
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
            "id": "stj_instrutor",
            "kind": "course",
            "label": "Instrutoria presencial ou híbrida",
            "rates": {
              "medio": 1.19,
              "graduacao": 1.26,
              "especializacao": 1.33,
              "mestrado": 1.4,
              "doutorado": 1.47
            },
            "allowPlanning": false
          },
          {
            "id": "stj_tutor",
            "kind": "course",
            "label": "Tutoria a distância ou híbrida",
            "rates": {
              "medio": 1.19,
              "graduacao": 1.26,
              "especializacao": 1.33,
              "mestrado": 1.4,
              "doutorado": 1.47
            },
            "allowPlanning": false
          },
          {
            "id": "stj_tutor_auxiliar",
            "kind": "course",
            "label": "Tutoria auxiliar a distância",
            "rates": {
              "medio": 0.77,
              "graduacao": 0.84,
              "especializacao": 0.91,
              "mestrado": 0.98,
              "doutorado": 1.05
            },
            "allowPlanning": false,
            "hoursBasisNote": "O tribunal pode aceitar até 10% a mais de horas pela revisão de conteúdo com produção própria."
          },
          {
            "id": "stj_monitor",
            "kind": "course",
            "label": "Monitoria auxiliar a distância",
            "rates": {
              "medio": 0.77,
              "graduacao": 0.84,
              "especializacao": 0.91,
              "mestrado": 0.98,
              "doutorado": 1.05
            },
            "allowPlanning": false
          },
          {
            "id": "stj_coordenador",
            "kind": "course",
            "label": "Coordenação científica de evento ou seminário",
            "rates": {
              "medio": 0.77,
              "graduacao": 0.84,
              "especializacao": 0.91,
              "mestrado": 0.98,
              "doutorado": 1.05
            },
            "allowPlanning": false
          },
          {
            "id": "stj_coach",
            "kind": "course",
            "label": "Coach individual ou em equipe",
            "rates": {
              "medio": 0.77,
              "graduacao": 0.84,
              "especializacao": 0.91,
              "mestrado": 0.98,
              "doutorado": 1.05
            },
            "allowPlanning": false
          },
          {
            "id": "stj_conteudista",
            "kind": "course",
            "label": "Elaboração de conteúdo",
            "rates": {
              "medio": 1.47,
              "graduacao": 1.54,
              "especializacao": 1.61,
              "mestrado": 1.68,
              "doutorado": 1.75
            },
            "allowPlanning": false
          },
          {
            "id": "stj_desenhista",
            "kind": "course",
            "label": "Desenho de interface de curso a distância",
            "rates": {
              "medio": 1.47,
              "graduacao": 1.54,
              "especializacao": 1.61,
              "mestrado": 1.68,
              "doutorado": 1.75
            },
            "allowPlanning": false
          },
          {
            "id": "stj_curador",
            "kind": "course",
            "label": "Curadoria de conhecimento",
            "rates": {
              "medio": 1.47,
              "graduacao": 1.54,
              "especializacao": 1.61,
              "mestrado": 1.68,
              "doutorado": 1.75
            },
            "allowPlanning": false,
            "hoursBasisNote": "Converta as trilhas em horas: 18 horas por trilha."
          },
          {
            "id": "stj_revisor",
            "kind": "course",
            "label": "Revisão de textos",
            "rates": {
              "medio": 1.19,
              "graduacao": 1.26,
              "especializacao": 1.33,
              "mestrado": 1.4,
              "doutorado": 1.47
            },
            "allowPlanning": false,
            "hoursBasisNote": "Converta as laudas em horas: 0,25 hora a cada 20 laudas."
          },
          {
            "id": "stj_avaliador_conteudo",
            "kind": "course",
            "label": "Avaliação de conteúdo de artigo ou monografia",
            "rates": {
              "medio": 1.19,
              "graduacao": 1.26,
              "especializacao": 1.33,
              "mestrado": 1.4,
              "doutorado": 1.47
            },
            "allowPlanning": false,
            "hoursBasisNote": "Converta as laudas em horas: 0,5 hora a cada 20 laudas."
          },
          {
            "id": "stj_avaliador_formatacao",
            "kind": "course",
            "label": "Avaliação de formatação de artigo ou monografia",
            "rates": {
              "medio": 1.19,
              "graduacao": 1.26,
              "especializacao": 1.33,
              "mestrado": 1.4,
              "doutorado": 1.47
            },
            "allowPlanning": false,
            "hoursBasisNote": "Converta as laudas em horas: 0,25 hora a cada 20 laudas."
          },
          {
            "id": "stj_avaliador_recursos",
            "kind": "course",
            "label": "Avaliação de recursos de artigo ou monografia",
            "rates": {
              "medio": 1.19,
              "graduacao": 1.26,
              "especializacao": 1.33,
              "mestrado": 1.4,
              "doutorado": 1.47
            },
            "allowPlanning": false,
            "hoursBasisNote": "Converta as laudas em horas: 1 hora a cada 30 laudas."
          },
          {
            "id": "stj_libras",
            "kind": "course",
            "label": "Interpretação de Libras",
            "rates": {
              "medio": 0.6,
              "graduacao": 0.6,
              "especializacao": 0.6,
              "mestrado": 0.6,
              "doutorado": 0.6
            },
            "allowPlanning": false
          },
          {
            "id": "stj_comissao",
            "kind": "exam",
            "label": "Comissão de concurso público",
            "rates": {
              "medio": 0.98,
              "graduacao": 0.98,
              "especializacao": 0.98,
              "mestrado": 0.98,
              "doutorado": 0.98
            },
            "allowPlanning": false
          },
          {
            "id": "stj_banca",
            "kind": "exam",
            "label": "Banca multiprofissional para candidatos com deficiência",
            "rates": {
              "medio": 0.98,
              "graduacao": 0.98,
              "especializacao": 0.98,
              "mestrado": 0.98,
              "doutorado": 0.98
            },
            "allowPlanning": false
          },
          {
            "id": "stj_recursos_concurso",
            "kind": "exam",
            "label": "Avaliação de recursos de concurso público",
            "rates": {
              "medio": 0.98,
              "graduacao": 0.98,
              "especializacao": 0.98,
              "mestrado": 0.98,
              "doutorado": 0.98
            },
            "allowPlanning": false,
            "hoursBasisNote": "Converta as laudas em horas: 1 hora a cada 30 laudas."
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
      "defaultAssistedAuthority": "ministro_stj",
      "assistedAuthorities": [
        {
          "id": "ministro_stj",
          "label": "Ministro do STJ",
          "rateKey": "ministro"
        },
        {
          "id": "juiz_stj",
          "label": "Juiz auxiliar ou instrutor",
          "rateKey": "juiz_titular"
        }
      ]
    },
    "overtime": {
      "defaultWeeklyHours": 35,
      "defaultDivisor": 175,
      "monthlyHourCap": 44,
      "normBadgePrefix": "Resolução STJ nº 41/2012",
      "formulaLabel": "Resolução STJ nº 41/2012, art. 13: divisor 175",
      "capNoticeRegular": "no art. 9º da Resolução STJ nº 41/2012. O que passa disso vai para o banco de horas",
      "helpNormReference": "arts. 7º a 14 da Resolução STJ nº 41/2012",
      "nightOvertimeNormReference": "Instrução Normativa STJ/GDG nº 2/2016",
      "notice": "São até 2 horas por dia útil, 10 em cada sábado, domingo ou feriado e 134 por ano. Quem trabalha em escala de plantão não recebe hora extra. O recesso, de 20/12 a 06/01, é feriado no STJ: a hora paga leva 100% e conta nos mesmos limites, ou vira compensação em dobro. Nenhum ato traz o percentual do recesso: confira com o tribunal.",
      "gaactaCumulationNote": "As Resoluções STJ nº 41/2012 e STJ/GP nº 30/2026 não tratam de receber a GAACTA e as horas extras no mesmo mês. Confirme com o tribunal.",
      "weeklyHoursPresets": [
        {
          "hours": 35,
          "divisor": 175,
          "label": "35h semanais (Divisor 175) — Regra do STJ",
          "shortLabel": "35h semanais (Divisor 175)"
        }
      ],
      "customWeeklyHoursLabel": "Outra jornada personalizada..."
    },
    "nightShiftHelp": {
      "normProfile": "generic",
      "notice": "A Instrução Normativa STJ/GDG nº 2/2016 repete a regra da Lei nº 8.112/1990 e não diz a base nem o divisor. A calculadora usa a remuneração e o divisor 175, o mesmo da hora extra: confira com o tribunal."
    },
    "substitution": {
      "notice": "Nos primeiros 30 dias, vale a remuneração mais vantajosa. Depois disso, e desde o início na vacância, vale a da função substituída. Só há pagamento para cargo ou função gerencial, e o dia de afastamento do substituto não conta (Resolução STJ/GP nº 1/2017, art. 10). A norma não diz o divisor: a calculadora divide a diferença por 30."
    },
    "specialCompensation": {
      "gaactaAvailable": true,
      "historicalLicenseAvailable": false,
      "normativeProfile": "generic",
      "gaactaStart": "2026-06",
      "gaactaBeforeStartWarning": "A GAACTA começa em junho de 2026 no STJ.",
      "gaactaNotes": [
        "Só algumas unidades recebem (art. 2º). CJ-2 e CJ-3: gabinete que recebe 4.500 processos novos por ano. CJ-1 a CJ-4: unidades ligadas diretamente à Presidência e à Vice-Presidência; gabinetes de origem do Presidente, do Vice e do Corregedor Nacional; gabinete do Diretor da Revista; Enfam; e Ouvidoria. Também recebe o servidor do STJ cedido ao CNJ e lotado só na Corregedoria Nacional.",
        "São 15% no CJ-1, 17% no CJ-2, 20% no CJ-3 e 22,5% no CJ-4. O CJ-3 que chefia gabinete ou é Assessor-Chefe Especial da Presidência recebe 22,5% se o cargo tiver, formalmente, a direção da unidade, a coordenação de equipe e a supervisão do trabalho (art. 3º, § 1º).",
        "A base não passa do teto do funcionalismo (art. 3º, § 2º).",
        "Continua nos afastamentos contados como efetivo exercício, menos na licença para capacitação (art. 5º)."
      ],
      "gaactaVacationNote": "O art. 4º da Resolução STJ/GP nº 30/2026 deixa a GAACTA fora da base de adicionais e gratificações, como o terço de férias. A opção GAACTA abaixo serve só para simulação.",
      "gaactaThirteenthNotes": [
        "A GAACTA entra na base do 13º (Resolução STJ/GP nº 30/2026, art. 5º, com a nº 69/2026). Ela não é somada automaticamente: em Personalizar cálculo, marque GAACTA na composição ou informe o valor do contracheque.",
        "Nesta simulação, a parte da GAACTA fica sem Imposto de Renda e sem previdência, por ser indenizatória. A opção da composição usa o valor mensal inteiro. Confirme com o tribunal a proporção de meses."
      ]
    },
    "occupationalPay": {
      "usesCjfCommissionReference": true,
      "insalubridadeNormBadge": "Instrução Normativa STJ/GP nº 6/2026",
      "dangerPayNormativeProfile": "generic"
    },
    "gecc": {
      "normativeProfile": "generic",
      "normBadge": "Resolução STJ/GP nº 22/2022"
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
}$stj_config$::jsonb;
  v_current public.org_config%ROWTYPE;
BEGIN
  SELECT * INTO v_current FROM public.org_config WHERE org_slug = 'stj' FOR UPDATE;
  IF FOUND AND v_current.configuration = v_config AND v_current.status <> 'coming_soon' THEN
    RETURN;
  END IF;
  IF FOUND AND (v_current.status <> 'coming_soon' OR coalesce(v_current.configuration, '{}'::jsonb) <> '{}'::jsonb) THEN
    RAISE EXCEPTION 'org_config(stj) diferente do esperado: confira antes de aplicar.';
  END IF;
  INSERT INTO public.org_config (org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order, configuration)
  VALUES ('stj', 'Superior Tribunal de Justiça', 'STJ', 'PJU', 'federal', 'pju', 'beta',
    'Simulador para servidores do STJ, com as normas do tribunal. Em beta: falta conferir com contracheques reais.', 60, v_config)
  ON CONFLICT (org_slug) DO UPDATE SET org_name = EXCLUDED.org_name, short_name = EXCLUDED.short_name, status = EXCLUDED.status,
    description = EXCLUDED.description, display_order = EXCLUDED.display_order, configuration = EXCLUDED.configuration;
END
$stj$;

-- Fichas de /admin/normas. O que já existir fica como está.
INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($stj_norms$[
 {
  "issuer": "STJ",
  "kind": "Resolução STJ/GP",
  "number": "30",
  "year": "2026",
  "summary": "Institui a GAACTA no STJ.",
  "source": "https://bdjur.stj.jus.br/handle/2011/213601",
  "publication": "2026-05-18",
  "validFrom": "2026-06-01",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Lida no BDJur, com as alterações das Resoluções STJ/GP nº 61, 69 e 81/2026.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "e211214a-4243-5c89-907a-b696c62c793d",
    "org": "stj",
    "subject": "GAACTA",
    "rule": "CJ-1 a CJ-4 das unidades do art. 2º, sobre a remuneração limitada ao teto",
    "provision": "Arts. 2º a 4º",
    "from": "2026-06-01",
    "to": "",
    "impact": "A pessoa marca se recebe. O card lista as unidades. A base para no teto.",
    "status": "implemented",
    "evidence": "org_config(stj).gaacta_rules; tests/stjCalculator.test.ts"
   },
   {
    "id": "22ded2ff-569f-547b-9d38-13a151bcd776",
    "org": "stj",
    "subject": "GAACTA no 13º",
    "rule": "Entra na base do 13º; a norma não diz a proporção de meses",
    "provision": "Art. 5º",
    "from": "2026-11-13",
    "to": "",
    "impact": "Não é somada automaticamente. O card avisa.",
    "status": "review",
    "evidence": "org_config(stj).org_capabilities.specialCompensation; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Resolução STJ/GP",
  "number": "61",
  "year": "2026",
  "summary": "Retira a vedação da GAACTA a carreira jurídica cedida ao STJ.",
  "source": "https://bdjur.stj.jus.br/handle/2011/217447",
  "publication": "2026-11-04",
  "validFrom": "2026-11-04",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "e30e3038-b7fe-5cc2-b2d8-68ccffb0d863",
    "org": "stj",
    "subject": "GAACTA de carreira jurídica cedida",
    "rule": "Deixou de haver vedação",
    "provision": "Altera o art. 2º da Resolução nº 30/2026",
    "from": "2026-11-04",
    "to": "",
    "impact": "O card não traz vedação.",
    "status": "implemented",
    "evidence": "org_config(stj).org_capabilities.specialCompensation; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Resolução STJ/GP",
  "number": "69",
  "year": "2026",
  "summary": "Inclui a GAACTA na base do 13º.",
  "source": "https://bdjur.stj.jus.br/handle/2011/217571",
  "publication": "2026-11-13",
  "validFrom": "2026-11-13",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "72eb3eb8-2ed0-5531-8d60-ce5bb72a3fd3",
    "org": "stj",
    "subject": "Natureza e 13º da GAACTA",
    "rule": "Fora de tributos e adicionais, com entrada no 13º",
    "provision": "Altera os arts. 4º e 5º da Resolução nº 30/2026",
    "from": "2026-11-13",
    "to": "",
    "impact": "Parte da GAACTA no 13º sem Imposto de Renda e sem previdência.",
    "status": "implemented",
    "evidence": "org_config(stj).credit_incidence_rules; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Resolução STJ/GP",
  "number": "81",
  "year": "2026",
  "summary": "Percentuais da GAACTA por cargo em comissão.",
  "source": "https://bdjur.stj.jus.br/handle/2011/218375",
  "publication": "2026-12-24",
  "validFrom": "2026-08-24",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Efeitos retroativos a 24/08/2026.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "48975502-38d7-5167-849b-6d4fcdfb2499",
    "org": "stj",
    "subject": "Percentual da GAACTA",
    "rule": "15% no CJ-1, 17% no CJ-2, 20% no CJ-3 e 22,5% no CJ-4 e no CJ-3 de chefia de gabinete ou Assessor-Chefe Especial da Presidência",
    "provision": "Art. 1º",
    "from": "2026-08-24",
    "to": "",
    "impact": "Percentual por CJ desde setembro de 2026. Agosto inteiro fica em 15%, com aviso. Só o CJ-3 responde à pergunta.",
    "status": "implemented",
    "evidence": "org_config(stj).gaacta_rules; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Resolução STJ",
  "number": "1",
  "year": "2015",
  "summary": "Diárias no STJ.",
  "source": "https://bdjur.stj.jus.br/handle/2011/85892",
  "publication": "2015-02-06",
  "validFrom": "2015-02-06",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Texto atualizado até a Resolução STJ/GP nº 29/2026.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "5222a9ae-0f11-59bf-a538-09c036f4ae27",
    "org": "stj",
    "subject": "Diárias nacionais",
    "rule": "60% da diária de ministro para todo servidor; adicional de 11%; metade na volta, sem pernoite ou com hospedagem paga; desconto dos auxílios",
    "provision": "Arts. 5º a 10 e 16",
    "from": "2015-02-06",
    "to": "",
    "impact": "Valores, adicional, descontos e acompanhamento de autoridade.",
    "status": "implemented",
    "evidence": "org_config(stj).dailies_rules; tests/stjCalculator.test.ts"
   },
   {
    "id": "a65d8161-c31d-586b-9914-bf157e44b32f",
    "org": "stj",
    "subject": "Diárias no exterior",
    "rule": "Diária inteira em dólar; no máximo cinco, ou sete na Ásia",
    "provision": "Art. 13",
    "from": "2015-02-06",
    "to": "",
    "impact": "Tabela em dólar. O máximo de diárias aparece como aviso.",
    "status": "implemented",
    "evidence": "org_config(stj).dailies_rules.abroad; tests/stjCalculator.test.ts"
   },
   {
    "id": "2f1101a4-e0ce-5104-a07b-6f9bc81dfa75",
    "org": "stj",
    "subject": "Limite da LDO nas diárias",
    "rule": "R$ 1.153,37 por diária, visto nos pagamentos de 2026",
    "provision": "Lei nº 15.321/2025, art. 18, XII",
    "from": "",
    "to": "",
    "impact": "Falta o ato do STJ que fixa o limite.",
    "status": "review",
    "evidence": "org_config(stj).dailies_rules.ldo_cap; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Portaria STJ/GDG",
  "number": "358",
  "year": "2025",
  "summary": "Valores das diárias do STJ.",
  "source": "https://bdjur.stj.jus.br/handle/2011/201018",
  "publication": "2025-05-14",
  "validFrom": "2025-05-14",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "2aa43da3-5acd-5952-af65-b1d5fc272f84",
    "org": "stj",
    "subject": "Valor das diárias",
    "rule": "Servidor: R$ 927,32 e US$ 575,64. Ministro: R$ 1.545,53 e US$ 959,40. Juiz: R$ 1.468,25 e US$ 911,43",
    "provision": "Anexo",
    "from": "2025-05-14",
    "to": "",
    "impact": "Tabela nacional e tabela em dólar.",
    "status": "implemented",
    "evidence": "org_config(stj).dailies_rules.tariff_versions; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Resolução STJ",
  "number": "41",
  "year": "2012",
  "summary": "Horas extras no STJ.",
  "source": "https://bdjur.stj.jus.br/handle/2011/51747",
  "publication": "2012-12-19",
  "validFrom": "2012-12-19",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "3120c364-58e7-5b14-8f91-aa50b7664b77",
    "org": "stj",
    "subject": "Horas extras",
    "rule": "Divisor 175; 50% e 100%; 2 horas por dia, 44 por mês e 134 por ano",
    "provision": "Arts. 7º a 14",
    "from": "2012-12-19",
    "to": "",
    "impact": "Divisor, acréscimos e avisos dos limites.",
    "status": "implemented",
    "evidence": "org_config(stj).org_capabilities.overtime; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Portaria GDG",
  "number": "774",
  "year": "2012",
  "summary": "Trabalho no recesso do STJ.",
  "source": "https://bdjur.stj.jus.br/handle/2011/51589",
  "publication": "2012-12-10",
  "validFrom": "2012-12-10",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Cita a Resolução nº 39/2012, revogada pela Emenda Regimental nº 16/2014, que manteve o feriado de 20/12 a 06/01.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "983c073f-a35e-56d2-82b5-7d9ca19f4682",
    "org": "stj",
    "subject": "Recesso",
    "rule": "Compensação em dobro ou hora extra, nos mesmos limites",
    "provision": "Arts. 1º e 3º",
    "from": "2012-12-10",
    "to": "",
    "impact": "Aviso no card. O 100% resulta da leitura do Regimento Interno com a Resolução nº 41/2012: falta ato que traga o percentual.",
    "status": "review",
    "evidence": "org_config(stj).org_capabilities.overtime.notice; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Instrução Normativa STJ/GDG",
  "number": "2",
  "year": "2016",
  "summary": "Adicional noturno no STJ.",
  "source": "https://bdjur.stj.jus.br/handle/2011/97884",
  "publication": "2016-02-16",
  "validFrom": "2016-02-16",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Não diz a base nem o divisor.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "ba9132aa-65c5-57c5-8346-ac734dd24cd8",
    "org": "stj",
    "subject": "Adicional noturno",
    "rule": "25% das 22h às 5h, com hora de 52min30s, também sobre a hora extra",
    "provision": "Arts. 1º a 3º",
    "from": "2016-02-16",
    "to": "",
    "impact": "Percentual, hora reduzida e aviso sobre o divisor 175.",
    "status": "implemented",
    "evidence": "org_config(stj).adicional_noturno; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Resolução STJ/GP",
  "number": "1",
  "year": "2017",
  "summary": "Funções, cargos em comissão e substituição no STJ.",
  "source": "https://bdjur.stj.jus.br/handle/2011/107341",
  "publication": "2017-01-19",
  "validFrom": "2017-01-19",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "As alterações de 2018 e 2019 tratam só do art. 2º.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "1b0213f5-c5d8-51ec-ada8-b9a3c6fd0298",
    "org": "stj",
    "subject": "Substituição de função",
    "rule": "Nos primeiros 30 dias, a remuneração mais vantajosa; depois, e na vacância, a da substituição",
    "provision": "Art. 10",
    "from": "2017-01-19",
    "to": "",
    "impact": "Aviso no card. O cálculo divide por 30, e a norma não diz o divisor.",
    "status": "review",
    "evidence": "org_config(stj).org_capabilities.substitution.notice; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Resolução STJ/GP",
  "number": "22",
  "year": "2022",
  "summary": "GECC no STJ.",
  "source": "https://bdjur.stj.jus.br/handle/2011/169164",
  "publication": "2022-10-05",
  "validFrom": "2022-10-05",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Republicada em 19/05/2023. A tabela lida é a da republicação.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "e137b218-2062-5ed6-991a-108d56fe36c3",
    "org": "stj",
    "subject": "GECC",
    "rule": "0,60% a 1,75% do maior vencimento básico federal por hora; 120 horas por ano, mais 120 com autorização",
    "provision": "Arts. 3º e 17 e Anexos I e II",
    "from": "2023-05-19",
    "to": "",
    "impact": "Percentual por atividade e formação e limites. Laudas e trilhas são informadas já em horas.",
    "status": "implemented",
    "evidence": "org_config(stj).gecc_rules; tests/stjCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STJ",
  "kind": "Instrução Normativa STJ/GP",
  "number": "6",
  "year": "2026",
  "summary": "Insalubridade e periculosidade no STJ.",
  "source": "https://bdjur.stj.jus.br/handle/2011/215018",
  "publication": "2026-07-16",
  "validFrom": "2026-07-16",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Revogou a Portaria nº 376/2012.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "8f8e3b3e-e7ed-5bec-9026-c5d571621dcf",
    "org": "stj",
    "subject": "Insalubridade",
    "rule": "5%, 10% ou 20%; cedido usa o vencimento de origem, até o C13 de analista",
    "provision": "Art. 9º",
    "from": "2026-07-16",
    "to": "",
    "impact": "Percentuais e base de cada vínculo.",
    "status": "implemented",
    "evidence": "org_config(stj).org_capabilities.occupationalPay; tests/stjCalculator.test.ts"
   },
   {
    "id": "88b3ccf7-8b20-5050-822a-2040c83bb827",
    "org": "stj",
    "subject": "Periculosidade",
    "rule": "10% sobre o vencimento básico; agente ou inspetor da polícia judicial recebe só a GAS",
    "provision": "Art. 9º, § 4º",
    "from": "2026-07-16",
    "to": "",
    "impact": "Card ligado para servidor efetivo. Não bloqueia quem marca GAS.",
    "status": "implemented",
    "evidence": "org_config(stj).periculosidade_activation; tests/stjCalculator.test.ts"
   }
  ]
 }
]$stj_norms$::jsonb) act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts n
  WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(act->>'issuer'))
    AND lower(btrim(n.document->>'kind')) = lower(btrim(act->>'kind'))
    AND replace(btrim(n.document->>'number'), '.', '') = replace(btrim(act->>'number'), '.', '')
    AND n.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

COMMIT;
