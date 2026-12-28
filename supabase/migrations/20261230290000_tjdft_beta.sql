-- TJDFT: abre o simulador em beta com as normas do tribunal.
-- A ficha está em supabase/catalogs/pju/tjdft.json. Levantamento em src/docs/tjdft/LEVANTAMENTO.md.
-- Só grava sobre a ficha vazia "em breve". Reaplicar não muda nada.
-- Para voltar atrás:
--   UPDATE public.org_config SET status = 'coming_soon', configuration = '{}'::jsonb WHERE org_slug = 'tjdft';

BEGIN;

DO $tjdft$
DECLARE
  v_config jsonb := $tjdft_config${
  "payroll_rules": {
    "overtime_month_hours": 200
  },
  "adicional_noturno": {
    "enabled": true,
    "rate": 0.25,
    "reduced_hour_minutes": 52.5,
    "block_for_commissioned": false,
    "apply_to_overtime": true,
    "norm_reference": "Portaria Conjunta nº 47/2009, art. 4º",
    "weekly_hours_presets": [
      {
        "hours": 40,
        "divisor": 200,
        "label": "40h semanais (Divisor 200) — Regra do TJDFT",
        "shortLabel": "40h semanais (Divisor 200)"
      },
      {
        "hours": 30,
        "divisor": 150,
        "label": "30h semanais (Divisor 150) — Odontologia, Fisioterapia e Assistência Social"
      },
      {
        "hours": 20,
        "divisor": 100,
        "label": "20h semanais (Divisor 100) — Medicina"
      }
    ]
  },
  "periculosidade_activation": {
    "enabled": true
  },
  "dailies_rules": {
    "embarkation_label": "Adicional de locomoção",
    "tariff_versions": [
      {
        "valid_from": "2026-10-27",
        "valid_to": null,
        "source": "Portaria GPR nº 2.452/2019, sobre a diária de desembargador de R$ 1.394,85; limite de R$ 1.153,71 por diária",
        "minister_per_diem": 1394.85,
        "rates": {
          "desembargador": 1394.85,
          "juiz": 1325.11,
          "juiz_titular": 1325.11,
          "juiz_substituto": 1325.11,
          "cj": 767.17,
          "analista": 767.17,
          "tecnico": 627.68,
          "auxiliar": 627.68,
          "fc1": 627.68,
          "fc2": 627.68,
          "fc3": 627.68,
          "fc4": 627.68,
          "fc5": 627.68,
          "fc6": 627.68
        },
        "embarkation_additional": {
          "completo": 613.73,
          "metade": 0
        },
        "per_diem_limit": 1153.71,
        "embarkation_description": "O adicional de locomoção é de 44% da diária de desembargador e entra uma vez por viagem de ida e volta (art. 14 da Portaria GPR nº 2.452/2019). Não é devido a quem viaja com meio próprio."
      }
    ],
    "ldo_cap": {
      "enabled": true,
      "per_diem_limit": 1153.71,
      "allocate_embarkation_by_day": false,
      "after_discounts_by_day": false,
      "after_discounts_total": true
    },
    "derived_from_minister": {
      "assistance_percentage": 0.9,
      "full_time_accompaniment_percentage": 0,
      "reference_label": "Diária de referência do desembargador do TJDFT"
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
      "return_day_half_discount_business_day": true,
      "holidays": []
    },
    "normative_info": {
      "general_rule_label": "Resolução CNJ nº 73/2009",
      "branch_rule_label": "Portaria GPR nº 2.452/2019",
      "notes": [
        "O limite da LDO é de R$ 1.153,71 por diária. Ele vale para o total da viagem, com o adicional e já sem os auxílios. A conta fechou com 89 dos 91 pagamentos a servidores que o TJDFT publicou em 2025 e 2026.",
        "Os valores usam o subsídio de desembargador de R$ 41.845,49, que aparece nos pagamentos desde 27/10/2026. Até 28/07/2026, os pagamentos usavam R$ 37.589,95, e o limite era de R$ 1.116,82 até 10/06/2026. Para viagem antiga, confira o valor pago.",
        "A diária é paga pela metade sem pernoite, no dia da volta ou com hospedagem fornecida ou custeada por órgão público (art. 11).",
        "Quem acompanha desembargador ou juiz recebe 90% da diária da autoridade (art. 20). O substituto recebe a diária do titular (art. 16).",
        "O art. 18 manda descontar também a indenização de transporte dos dias com diária. A calculadora não faz esse desconto: confira com o tribunal.",
        "Com veículo próprio, o ressarcimento de R$ 1,03 por km não passa do custo das passagens aéreas e exige nota fiscal. O pedágio é pago à parte. Em grupo, só uma pessoa recebe (art. 26)."
      ]
    },
    "abroad": {
      "source": "Portaria GPR nº 2.452/2019, arts. 22 e 23 e Anexo, com a Portaria GPR nº 1.531/2023",
      "minister_per_diem": 727,
      "rates": {
        "desembargador": 727,
        "juiz": 691,
        "juiz_titular": 691,
        "juiz_substituto": 691,
        "cj": 400,
        "analista": 400,
        "tecnico": 327,
        "auxiliar": 327,
        "fc1": 327,
        "fc2": 327,
        "fc3": 327,
        "fc4": 327,
        "fc5": 327,
        "fc6": 327
      },
      "external_gloss": {
        "hospedagem": 0.5
      },
      "reduction_ids": [],
      "benefit_discounts": false,
      "notices": [
        "No exterior, a diária é inteira da partida ao retorno. Se houver pernoite no Brasil, conte esse dia como diária nacional inteira.",
        "Nos dias no exterior, os auxílios não são descontados e o limite da LDO não vale. Foi assim nos pagamentos que o TJDFT publicou em 2025."
      ],
      "embarkation_notice": "O adicional de locomoção não foi pago nas viagens ao exterior publicadas pelo TJDFT."
    },
    "own_vehicle": {
      "enabled": true,
      "rate_per_km": 1.03,
      "source": "Portaria GPR nº 2.452/2019, art. 26"
    }
  },
  "gaacta_rules": {
    "enabled": true,
    "openToAll": true,
    "percentageEditable": true,
    "cededFunctionOnly": true,
    "versions": [
      {
        "validFrom": "2026-04",
        "validTo": null,
        "percentage": 0.1,
        "reference": "No TJDFT, a Resolução do Pleno nº 7/2026, com a nº 9/2026, criou a GAACTA, com efeitos desde 01/04/2026.",
        "notice": "A norma permite até 10%. O ato do Presidente que fixa o percentual não foi encontrado: se o seu contracheque trouxer outro, mude o percentual abaixo."
      }
    ]
  },
  "commission_rules": {
    "enabled": true,
    "gaacta_source": {
      "label": "Resolução do Pleno do TJDFT nº 7/2026, art. 3º, com a Resolução do Pleno nº 9/2026",
      "url": "https://diarioadministrativo.tjdft.jus.br/"
    }
  },
  "transport_indemnity": {
    "enabled": true,
    "competenceMode": "current_month",
    "dayCount": "absence",
    "divisor": 30,
    "incidences": {
      "ir": false,
      "pss": false,
      "funpresp": false
    },
    "normativeLabel": "Resolução nº 5/1992 do TJDFT",
    "info": "Valor mensal fixo, menos 1/30 por dia de licença, férias ou falta, seja qual for o tamanho do mês (Resolução nº 5/1992, art. 3º, com a Resolução nº 7/2001).",
    "notes": [
      "A norma não diz em que folha o mês é pago. A calculadora usa o mês da folha.",
      "O valor é corrigido pelo IPCA todo mês de janeiro. O de 2027 depende de novo ato."
    ],
    "versions": [
      {
        "validFrom": "2025-05-01",
        "validTo": "2025-12-31",
        "fullAmount": 2289.21,
        "divisor": 30,
        "incidences": {
          "ir": false,
          "pss": false,
          "funpresp": false
        },
        "normativeLabel": "Resolução nº 5/1992 do TJDFT",
        "reference": "Portaria Conjunta nº 41/2025, art. 1º"
      },
      {
        "validFrom": "2026-01-01",
        "validTo": "2026-12-31",
        "fullAmount": 2391.3,
        "divisor": 30,
        "incidences": {
          "ir": false,
          "pss": false,
          "funpresp": false
        },
        "normativeLabel": "Resolução nº 5/1992 do TJDFT",
        "reference": "Portaria Conjunta nº 41/2025, com a correção anual da Portaria Conjunta nº 84/2025"
      }
    ]
  },
  "credit_incidence_rules": {
    "thirteenth": {
      "gaacta": [
        {
          "ir": false,
          "pss": false,
          "reference": "Resolução do Pleno do TJDFT nº 7/2026, art. 4º"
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
        "valid_from": "2018-11-23",
        "valid_to": null,
        "source": "https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2018/portaria-gpr-2313-de-20-11-2018",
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
            "id": "tjdft_instrutor",
            "kind": "course",
            "label": "Instrutoria presencial, sozinho",
            "hourValues": {
              "medio": 307.25,
              "graduacao": 326.45,
              "especializacao": 345.66,
              "mestrado": 364.86,
              "doutorado": 384.07
            },
            "allowPlanning": false
          },
          {
            "id": "tjdft_instrutor_dupla",
            "kind": "course",
            "label": "Instrutoria presencial com outro facilitador",
            "hourValues": {
              "medio": 230.44,
              "graduacao": 244.84,
              "especializacao": 259.24,
              "mestrado": 273.64,
              "doutorado": 288.05
            },
            "allowPlanning": false
          },
          {
            "id": "tjdft_instrutor_grupo",
            "kind": "course",
            "label": "Instrutoria presencial com mais de dois facilitadores",
            "hourValues": {
              "medio": 153.62,
              "graduacao": 163.22,
              "especializacao": 172.83,
              "mestrado": 182.43,
              "doutorado": 192.03
            },
            "allowPlanning": false
          },
          {
            "id": "tjdft_tutor",
            "kind": "course",
            "label": "Tutoria a distância",
            "hourValues": {
              "medio": 230.44,
              "graduacao": 244.84,
              "especializacao": 259.24,
              "mestrado": 273.64,
              "doutorado": 288.05
            },
            "allowPlanning": false
          },
          {
            "id": "tjdft_conteudista",
            "kind": "course",
            "label": "Elaboração de conteúdo",
            "hourValues": {
              "medio": 307.25,
              "graduacao": 326.45,
              "especializacao": 345.66,
              "mestrado": 364.86,
              "doutorado": 384.07
            },
            "allowPlanning": false,
            "hoursBasisNote": "Informe o dobro da carga horária do curso, como manda a Portaria."
          },
          {
            "id": "tjdft_revisao",
            "kind": "course",
            "label": "Revisão ou adaptação de conteúdo",
            "hourValues": {
              "medio": 307.25,
              "graduacao": 326.45,
              "especializacao": 345.66,
              "mestrado": 364.86,
              "doutorado": 384.07
            },
            "allowPlanning": false,
            "hoursBasisNote": "Informe a carga horária do conteúdo revisado ou adaptado."
          },
          {
            "id": "tjdft_resenha_artigo",
            "kind": "course",
            "label": "Correção de resenha de artigo e outras atividades",
            "hourValues": {
              "medio": 153.62,
              "graduacao": 163.22,
              "especializacao": 172.83,
              "mestrado": 182.43,
              "doutorado": 192.03
            },
            "allowPlanning": false,
            "hoursBasisNote": "Cada correção vale 1/4 de hora.",
            "unitLabel": "correções",
            "unitSingularLabel": "correção",
            "hoursPerUnit": 0.25,
            "wholeUnits": true
          },
          {
            "id": "tjdft_resenha_livro",
            "kind": "course",
            "label": "Correção de resenha de livro",
            "hourValues": {
              "medio": 153.62,
              "graduacao": 163.22,
              "especializacao": 172.83,
              "mestrado": 182.43,
              "doutorado": 192.03
            },
            "allowPlanning": false,
            "hoursBasisNote": "Cada resenha vale 1/3 de hora.",
            "unitLabel": "resenhas",
            "unitSingularLabel": "resenha",
            "hoursPerUnit": 0.3333333333333333,
            "wholeUnits": true
          },
          {
            "id": "tjdft_questoes",
            "kind": "course",
            "label": "Elaboração de questões de avaliação",
            "hourValues": {
              "medio": 153.62,
              "graduacao": 163.22,
              "especializacao": 172.83,
              "mestrado": 182.43,
              "doutorado": 192.03
            },
            "allowPlanning": false,
            "hoursBasisNote": "Cada questão vale 1/2 hora.",
            "unitLabel": "questões",
            "unitSingularLabel": "questão",
            "hoursPerUnit": 0.5,
            "wholeUnits": true
          }
        ]
      }
    ]
  },
  "org_capabilities": {
    "dailies": {
      "normProfile": "generic",
      "embarkationMode": "selector",
      "defaultAssistedAuthority": "desembargador_tjdft",
      "assistedAuthorities": [
        {
          "id": "desembargador_tjdft",
          "label": "Desembargador",
          "rateKey": "desembargador"
        },
        {
          "id": "juiz_tjdft",
          "label": "Juiz",
          "rateKey": "juiz_titular"
        }
      ]
    },
    "overtime": {
      "defaultWeeklyHours": 40,
      "defaultDivisor": 200,
      "monthlyHourCap": 44,
      "normBadgePrefix": "Portaria GPR nº 3.010/2022",
      "formulaLabel": "Portaria GPR nº 3.010/2022, art. 8º: divisor 200",
      "capNoticeRegular": "no art. 3º, II, da Portaria GPR nº 3.010/2022. As horas do recesso ficam fora desse limite",
      "helpNormReference": "arts. 3º a 8º da Portaria GPR nº 3.010/2022",
      "nightOvertimeNormReference": "Portaria Conjunta nº 47/2009, art. 4º",
      "notice": "São até 2 horas por dia útil e 180 por ano (220 em sistemas de TI). No recesso de 2026/2027, são até 7 horas por dia, com 100%. A hora do recesso usa o divisor 175 para quem não tem FC nem CJ e 200 para quem tem (Portaria Conjunta nº 75/2026, art. 14). Quem foi cedido ao TJDFT usa a remuneração do órgão de origem no recesso. Sem orçamento, há compensação em vez de pagamento.",
      "gaactaCumulationNote": "A Resolução do Pleno do TJDFT nº 7/2026 não trata de receber a GAACTA e as horas extras no mesmo mês. Confirme com o tribunal.",
      "weeklyHoursPresets": [
        {
          "hours": 40,
          "divisor": 200,
          "label": "40h semanais (Divisor 200) — Regra do TJDFT",
          "shortLabel": "40h semanais (Divisor 200)"
        },
        {
          "hours": 35,
          "divisor": 175,
          "label": "Recesso forense, sem FC ou CJ (Divisor 175)"
        },
        {
          "hours": 30,
          "divisor": 150,
          "label": "30h semanais (Divisor 150) — Odontologia, Fisioterapia e Assistência Social"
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
      "notice": "A Portaria Conjunta nº 47/2009, art. 4º, repete a regra da Lei nº 8.112/1990 e não diz a base nem o divisor. A calculadora usa a remuneração e o divisor 200: confira com o tribunal."
    },
    "substitution": {
      "notice": "Nos primeiros 30 dias, vale a remuneração mais vantajosa. Depois disso, e desde o início na vacância, vale a da função substituída (Portaria GPR nº 718/2000). A norma não diz o divisor: a calculadora divide a diferença por 30."
    },
    "transportIndemnity": {
      "allowCommissionedAdHoc": false,
      "eligibilityHelpText": "Destinada ao Oficial de Justiça Avaliador Federal que faz serviço externo para cumprir mandados."
    },
    "specialCompensation": {
      "gaactaAvailable": true,
      "historicalLicenseAvailable": false,
      "normativeProfile": "generic",
      "gaactaStart": "2026-04",
      "gaactaBeforeStartWarning": "A GAACTA começa em abril de 2026 no TJDFT.",
      "gaactaNotes": [
        "Recebem: servidor de gabinete de desembargador ou de juiz substituto de 2º grau, com ou sem função; quem tem CJ; agente de contratação, gestor e fiscal de contratos; e titular de unidade com FC e seu substituto legal (art. 2º).",
        "Não recebem: servidor do TJDFT cedido a outro órgão e quem só faz substituição eventual (art. 3º, §§ 2º e 3º).",
        "Para quem foi cedido ao TJDFT, o percentual incide só sobre o CJ ou a FC (art. 3º, § 4º).",
        "Continua nos afastamentos e nas licenças legais (art. 5º). O pagamento depende de orçamento (art. 6º)."
      ],
      "gaactaVacationNote": "O art. 4º da Resolução do Pleno do TJDFT nº 7/2026 deixa a GAACTA fora da base de adicionais e gratificações, como o terço de férias. A opção GAACTA abaixo serve só para simulação.",
      "gaactaThirteenthNotes": [
        "A Resolução do Pleno do TJDFT nº 7/2026 não diz se a GAACTA entra no 13º. Ela não é somada automaticamente: se o tribunal pagar, em Personalizar cálculo marque GAACTA na composição ou informe o valor do contracheque.",
        "Nesta simulação, a parte da GAACTA fica sem Imposto de Renda e sem previdência, por ser indenizatória (art. 4º)."
      ]
    },
    "occupationalPay": {
      "usesCjfCommissionReference": true,
      "insalubridadeNormBadge": "Portaria GPR nº 1.783/2014",
      "dangerPayNormativeProfile": "generic"
    },
    "gecc": {
      "normativeProfile": "generic",
      "normBadge": "Portaria GPR nº 2.313/2018"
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
}$tjdft_config$::jsonb;
  v_current public.org_config%ROWTYPE;
BEGIN
  SELECT * INTO v_current FROM public.org_config WHERE org_slug = 'tjdft' FOR UPDATE;
  IF FOUND AND v_current.configuration = v_config AND v_current.status <> 'coming_soon' THEN
    RETURN;
  END IF;
  IF FOUND AND (v_current.status <> 'coming_soon' OR coalesce(v_current.configuration, '{}'::jsonb) <> '{}'::jsonb) THEN
    RAISE EXCEPTION 'org_config(tjdft) diferente do esperado: confira antes de aplicar.';
  END IF;
  INSERT INTO public.org_config (org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order, configuration)
  VALUES ('tjdft', 'Tribunal de Justiça do Distrito Federal e dos Territórios', 'TJDFT', 'PJU', 'federal', 'pju', 'beta',
    'Simulador para servidores do TJDFT, com as normas do tribunal. Em beta: falta conferir com contracheques reais.', 50, v_config)
  ON CONFLICT (org_slug) DO UPDATE SET org_name = EXCLUDED.org_name, short_name = EXCLUDED.short_name, status = EXCLUDED.status,
    description = EXCLUDED.description, display_order = EXCLUDED.display_order, configuration = EXCLUDED.configuration;
END
$tjdft$;

-- Fichas de /admin/normas. O que já existir fica como está.
INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($tjdft_norms$[
 {
  "issuer": "TJDFT",
  "kind": "Portaria GPR",
  "number": "3.010",
  "year": "2022",
  "summary": "Horas extras no TJDFT.",
  "source": "https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2022/portaria-gpr-3010-de-16-12-2022",
  "publication": "2022-12-20",
  "validFrom": "2022-12-20",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Alterada pela Portaria GPR nº 3.038/2022. Lida no site do TJDFT, atualizado até setembro de 2025.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "504f9c10-4d34-5d5b-b183-c2ea94f8bbf9",
    "org": "tjdft",
    "subject": "Horas extras",
    "rule": "Divisor 200, ou 150 e 100 nas especialidades com jornada menor; 50% e 100%; 44 horas por mês",
    "provision": "Arts. 3º e 8º",
    "from": "2022-12-20",
    "to": "",
    "impact": "Divisor, acréscimos, jornadas e avisos dos limites.",
    "status": "implemented",
    "evidence": "org_config(tjdft).org_capabilities.overtime; tests/tjdftCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TJDFT",
  "kind": "Portaria Conjunta",
  "number": "75",
  "year": "2026",
  "summary": "Recesso forense de 20/12/2026 a 06/01/2027.",
  "source": "https://diarioadministrativo.tjdft.jus.br/",
  "publication": "2026-10-20",
  "validFrom": "2026-12-20",
  "validTo": "2027-01-06",
  "checkedOn": "2026-12-28",
  "notes": "Lida em PDF enviado pelo usuário. O Diário Administrativo não abriu no ambiente.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "cac93be5-ac05-54d8-bbde-2d9fd2247511",
    "org": "tjdft",
    "subject": "Horas do recesso",
    "rule": "Divisor 200 com FC ou CJ e 175 sem função, com 100%; até 7 horas por dia",
    "provision": "Arts. 14 e 16",
    "from": "2026-12-20",
    "to": "2027-01-06",
    "impact": "Opção de divisor 175 e aviso no card. A calculadora não confere a data.",
    "status": "implemented",
    "evidence": "org_config(tjdft).org_capabilities.overtime; tests/tjdftCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TJDFT",
  "kind": "Portaria Conjunta",
  "number": "47",
  "year": "2009",
  "summary": "Adicional noturno no TJDFT.",
  "source": "https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-conjuntas-gpr-e-cg/2009/00047.html",
  "publication": "2009-08-26",
  "validFrom": "2009-08-26",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Não diz a base nem o divisor.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "1e64cc28-12b4-5233-879d-929bf5853538",
    "org": "tjdft",
    "subject": "Adicional noturno",
    "rule": "25% das 22h às 5h, com hora de 52min30s",
    "provision": "Art. 4º",
    "from": "2009-08-26",
    "to": "",
    "impact": "Percentual, hora reduzida e aviso.",
    "status": "implemented",
    "evidence": "org_config(tjdft).adicional_noturno; tests/tjdftCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TJDFT",
  "kind": "Portaria GPR",
  "number": "2.452",
  "year": "2019",
  "summary": "Diárias e passagens no TJDFT.",
  "source": "https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2019/portaria-gpr-2452-de-20-12-2019",
  "publication": "2019-12-27",
  "validFrom": "2019-12-27",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Com as Portarias GPR nº 200/2022, 1.531/2023, 1.466/2024 e 487/2025. Lida no site do TJDFT, atualizado até setembro de 2025.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "c389307e-cffc-5efc-81ad-050395da5264",
    "org": "tjdft",
    "subject": "Diárias nacionais",
    "rule": "55% da diária de desembargador para analista e CJ e 45% para técnico, auxiliar e FC; adicional de 44%; desconto dos auxílios",
    "provision": "Arts. 10 a 20",
    "from": "2019-12-27",
    "to": "",
    "impact": "Valores, adicional, descontos e limite no total da viagem, iguais aos pagamentos publicados.",
    "status": "implemented",
    "evidence": "org_config(tjdft).dailies_rules; tests/tjdftCalculator.test.ts"
   },
   {
    "id": "261d27cc-024f-57bd-91de-bba371c85b43",
    "org": "tjdft",
    "subject": "Diárias no exterior",
    "rule": "Tabela em dólar, com diária inteira da partida ao retorno",
    "provision": "Arts. 22 e 23 e Anexo",
    "from": "2023-06-22",
    "to": "",
    "impact": "Tabela em dólar, sem adicional e sem desconto dos auxílios.",
    "status": "implemented",
    "evidence": "org_config(tjdft).dailies_rules.abroad; tests/tjdftCalculator.test.ts"
   },
   {
    "id": "40762379-ebbc-510f-b19d-14b0ba4a4924",
    "org": "tjdft",
    "subject": "Veículo próprio",
    "rule": "R$ 1,03 por km, até o custo das passagens aéreas",
    "provision": "Art. 26",
    "from": "",
    "to": "",
    "impact": "Valor por km. O limite aparece como aviso.",
    "status": "implemented",
    "evidence": "org_config(tjdft).dailies_rules.own_vehicle; tests/tjdftCalculator.test.ts"
   },
   {
    "id": "4c3c67da-b76c-5d16-9cc7-fe2bcb30305d",
    "org": "tjdft",
    "subject": "Limite e subsídio de referência",
    "rule": "Limite de R$ 1.153,71 por diária e subsídio de R$ 41.845,49, vistos nos pagamentos do fim de 2026",
    "provision": "Art. 10, parágrafo único",
    "from": "",
    "to": "",
    "impact": "Falta o ato que mudou os dois valores em 2026.",
    "status": "review",
    "evidence": "org_config(tjdft).dailies_rules.tariff_versions; tests/tjdftCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TJDFT",
  "kind": "Resolução do Pleno",
  "number": "7",
  "year": "2026",
  "summary": "Institui a GAACTA no TJDFT.",
  "source": "https://diarioadministrativo.tjdft.jus.br/",
  "publication": "",
  "validFrom": "2026-04-01",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Alterada pela Resolução do Pleno nº 9/2026, que antecipou os efeitos para 01/04/2026. Lida em PDF enviado pelo usuário.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "f8fc0f0a-4b53-5e75-86fc-9858cfaaaafb",
    "org": "tjdft",
    "subject": "GAACTA",
    "rule": "Até 10% da remuneração, também para quem não tem CJ; cedido ao TJDFT, só sobre CJ ou FC",
    "provision": "Arts. 2º a 6º",
    "from": "2026-04-01",
    "to": "",
    "impact": "10% preenchido, com opção de reduzir. A pessoa marca se recebe.",
    "status": "implemented",
    "evidence": "org_config(tjdft).gaacta_rules; tests/tjdftCalculator.test.ts"
   },
   {
    "id": "db5353cb-e88f-57f8-bc23-39c982080c9d",
    "org": "tjdft",
    "subject": "Percentual da GAACTA",
    "rule": "O Presidente fixa o percentual por ato próprio",
    "provision": "Art. 3º, § 1º",
    "from": "2026-04-01",
    "to": "",
    "impact": "Ato não encontrado. O card avisa.",
    "status": "review",
    "evidence": "org_config(tjdft).gaacta_rules; tests/tjdftCalculator.test.ts"
   },
   {
    "id": "f6241f6e-c586-5ece-8059-c03bc7821ac5",
    "org": "tjdft",
    "subject": "GAACTA no 13º",
    "rule": "A resolução não trata do 13º",
    "provision": "Art. 4º",
    "from": "2026-04-01",
    "to": "",
    "impact": "Não é somada automaticamente. O card avisa.",
    "status": "review",
    "evidence": "org_config(tjdft).org_capabilities.specialCompensation; tests/tjdftCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TJDFT",
  "kind": "Resolução",
  "number": "5",
  "year": "1992",
  "summary": "Indenização de transporte do Oficial de Justiça.",
  "source": "https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/resolucoes-do-conselho-especial/2001/00007.html",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Lida pelo texto da Resolução nº 7/2001, que mudou o art. 3º.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "04af6bb6-0460-513d-aeeb-9678f0a2ea60",
    "org": "tjdft",
    "subject": "Desconto por dia não trabalhado",
    "rule": "Menos 1/30 por dia de licença, férias ou falta, seja qual for o tamanho do mês",
    "provision": "Art. 3º",
    "from": "",
    "to": "",
    "impact": "Dias não trabalhados reduzem o valor integral.",
    "status": "implemented",
    "evidence": "org_config(tjdft).transport_indemnity; tests/tjdftCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TJDFT",
  "kind": "Portaria Conjunta",
  "number": "41",
  "year": "2025",
  "summary": "Valor da indenização de transporte.",
  "source": "https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-conjuntas-gpr-e-cg/2025/portaria-conjunta-41-de-14-05-2025",
  "publication": "2025-05-21",
  "validFrom": "2025-05-01",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "933879e8-d453-57e9-ad96-5aac8247bf95",
    "org": "tjdft",
    "subject": "Valor de 2025",
    "rule": "R$ 2.289,21 por mês",
    "provision": "Art. 1º",
    "from": "2025-05-01",
    "to": "2025-12-31",
    "impact": "Valor integral das folhas de maio a dezembro de 2025.",
    "status": "implemented",
    "evidence": "org_config(tjdft).transport_indemnity.versions; tests/tjdftCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TJDFT",
  "kind": "Portaria Conjunta",
  "number": "84",
  "year": "2025",
  "summary": "Correção anual da indenização de transporte.",
  "source": "https://diarioadministrativo.tjdft.jus.br/",
  "publication": "",
  "validFrom": "2026-01-01",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Lida em PDF enviado pelo usuário.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "efd60548-5501-5a2c-8dff-0d6cbf4dbcbc",
    "org": "tjdft",
    "subject": "Valor de 2026",
    "rule": "Correção pelo IPCA em janeiro; R$ 2.391,30 em 2026",
    "provision": "Art. 1º",
    "from": "2026-01-01",
    "to": "2026-12-31",
    "impact": "Valor informado pelo usuário. Falta o ato com o valor de 2026.",
    "status": "review",
    "evidence": "org_config(tjdft).transport_indemnity.versions; tests/tjdftCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TJDFT",
  "kind": "Portaria GPR",
  "number": "2.313",
  "year": "2018",
  "summary": "GECC da Escola de Formação Judiciária.",
  "source": "https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2018/portaria-gpr-2313-de-20-11-2018",
  "publication": "2018-11-23",
  "validFrom": "2018-11-23",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Alterada pela Portaria GPR nº 843/2019. Lida no site do TJDFT, atualizado até setembro de 2025.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "75211fe4-70be-5137-8c41-000d0663fae0",
    "org": "tjdft",
    "subject": "GECC",
    "rule": "Valor da hora por atividade e formação, a partir de R$ 384,07; 120 horas por ano, mais 120 com autorização",
    "provision": "Art. 13 e Anexo",
    "from": "2018-11-23",
    "to": "",
    "impact": "Tabela em reais, atividades por unidade e limites.",
    "status": "implemented",
    "evidence": "org_config(tjdft).gecc_rules; tests/tjdftCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TJDFT",
  "kind": "Portaria GPR",
  "number": "1.783",
  "year": "2014",
  "summary": "Insalubridade e periculosidade no TJDFT.",
  "source": "https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2014/portaria-gpr-1783-de-30-10-2014",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Com as Portarias GPR nº 1.714/2018, 937/2020 e 408/2025. Lida no site do TJDFT, atualizado até setembro de 2025.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "9731ca07-2127-5169-9511-8ea44fabe670",
    "org": "tjdft",
    "subject": "Insalubridade",
    "rule": "5%, 10% ou 20%; cedido usa o vencimento de origem, até o C13 de analista",
    "provision": "Arts. 3º e 8º",
    "from": "",
    "to": "",
    "impact": "Percentuais e base de cada vínculo.",
    "status": "implemented",
    "evidence": "org_config(tjdft).org_capabilities.occupationalPay; tests/tjdftCalculator.test.ts"
   },
   {
    "id": "dc18d4ee-8907-5fe2-87e6-be29e2f486c8",
    "org": "tjdft",
    "subject": "Periculosidade",
    "rule": "10% sobre o vencimento básico",
    "provision": "Arts. 3º e 8º",
    "from": "",
    "to": "",
    "impact": "Card ligado para servidor efetivo.",
    "status": "implemented",
    "evidence": "org_config(tjdft).periculosidade_activation; tests/tjdftCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TJDFT",
  "kind": "Portaria GPR",
  "number": "718",
  "year": "2000",
  "summary": "Substituição de função no TJDFT.",
  "source": "https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2000/00718.html",
  "publication": "2000-10-30",
  "validFrom": "2000-10-30",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Com a Portaria GPR nº 656/2007. Nenhuma revogação encontrada.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "ba332c95-a2ac-57cf-bfc4-a647c6adc3a0",
    "org": "tjdft",
    "subject": "Substituição de função",
    "rule": "Nos primeiros 30 dias, a remuneração mais vantajosa; depois, e na vacância, a da substituição",
    "provision": "Arts. 2º e 3º",
    "from": "2000-10-30",
    "to": "",
    "impact": "Aviso no card. O cálculo divide por 30, e a norma não diz o divisor.",
    "status": "review",
    "evidence": "org_config(tjdft).org_capabilities.substitution.notice; tests/tjdftCalculator.test.ts"
   }
  ]
 }
]$tjdft_norms$::jsonb) act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts n
  WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(act->>'issuer'))
    AND lower(btrim(n.document->>'kind')) = lower(btrim(act->>'kind'))
    AND replace(btrim(n.document->>'number'), '.', '') = replace(btrim(act->>'number'), '.', '')
    AND n.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

COMMIT;
