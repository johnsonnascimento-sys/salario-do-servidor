-- STF: abre o simulador em beta com as normas do tribunal.
-- A ficha está em supabase/catalogs/pju/stf.json. Levantamento em src/docs/stf/LEVANTAMENTO.md.
-- Só grava sobre a ficha vazia "em breve". Reaplicar não muda nada.
-- Para voltar atrás:
--   UPDATE public.org_config SET status = 'coming_soon', configuration = '{}'::jsonb WHERE org_slug = 'stf';

BEGIN;

DO $stf$
DECLARE
  v_config jsonb := $stf_config${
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
 "periculosidade_activation": {
  "enabled": true
 },
 "dailies_rules": {
  "embarkation_label": "Adicional de embarque e desembarque",
  "embarkation_per_city": true,
  "tariff_versions": [
   {
    "valid_from": "2025-02-12",
    "valid_to": null,
    "source": "Instrução Normativa STF nº 314/2025; limite de R$ 1.164,45 por diária, visto nos pagamentos de 2026",
    "minister_per_diem": 1545.53,
    "rates": {
     "ministro": 1545.53,
     "cj": 1081.87,
     "analista": 1081.87,
     "tecnico": 1081.87,
     "auxiliar": 1081.87,
     "fc1": 1081.87,
     "fc2": 1081.87,
     "fc3": 1081.87,
     "fc4": 1081.87,
     "fc5": 1081.87,
     "fc6": 1081.87
    },
    "embarkation_additional": {
     "completo": 95,
     "metade": 0
    },
    "per_diem_limit": 1164.45,
    "embarkation_description": "São R$ 95,00 por cidade de destino, só em viagem nacional (art. 16, § 6º, da Instrução Normativa STF nº 291/2024)."
   }
  ],
  "rate_reductions": [
   {
    "id": "mais_de_30_dias",
    "label": "Evento nacional com mais de 30 dias",
    "factor": 0.6,
    "reference": "Art. 18 da Instrução Normativa STF nº 291/2024."
   }
  ],
  "ldo_cap": {
   "enabled": true,
   "per_diem_limit": 1164.45,
   "earlier_limits": [
    {
     "valid_to": "2026-01",
     "per_diem_limit": 1116.82
    }
   ],
   "allocate_embarkation_by_day": false,
   "after_discounts_by_day": false,
   "after_discounts_total": true,
   "assisted_by_day": true
  },
  "derived_from_minister": {
   "assistance_percentage": 0.8,
   "full_time_accompaniment_percentage": 0.9,
   "truncate_cents": true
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
   "general_rule_label": "Lei nº 8.112/1990, art. 58",
   "branch_rule_label": "Instrução Normativa STF nº 291/2024",
   "card_notice": "Todo servidor recebe a mesma diária, com ou sem CJ ou FC, menos em três cargos da direção.",
   "notes": [
    "O diretor-geral, o secretário-geral da Presidência e o chefe de gabinete da Presidência têm diária maior: R$ 1.468,25 no país e US$ 911,43 no exterior. A calculadora não tem essa opção e usa o valor dos demais servidores.",
    "A norma manda respeitar o limite da LDO, mas não diz o valor. Nos pagamentos publicados, ele é de R$ 1.164,45 por diária desde fevereiro de 2026 e era de R$ 1.116,82 antes. Vale para o total da viagem, com o adicional e já sem os auxílios. Para quem acompanha ministro, vale também em cada dia. Confira com o tribunal.",
    "A diária é paga pela metade sem pernoite, no dia da volta de viagem nacional ou com hospedagem paga pelo STF ou por outro órgão (art. 16).",
    "Quem acompanha ministro recebe 80% da diária dele na assistência direta e 90% em tempo integral, com hospedagem no mesmo local (art. 17).",
    "Os auxílios são descontados nos dias de diária, menos em fins de semana e feriados. A meia diária tem desconto inteiro.",
    "Não se paga hora extra junto com diária (art. 10 da Instrução Normativa STF nº 292/2024)."
   ]
  },
  "abroad": {
   "source": "Instrução Normativa STF nº 291/2024, arts. 27 e 28, com os valores da nº 314/2025",
   "minister_per_diem": 959.4,
   "rates": {
    "ministro": 959.4,
    "cj": 671.58,
    "analista": 671.58,
    "tecnico": 671.58,
    "auxiliar": 671.58,
    "fc1": 671.58,
    "fc2": 671.58,
    "fc3": 671.58,
    "fc4": 671.58,
    "fc5": 671.58,
    "fc6": 671.58
   },
   "external_gloss": {
    "hospedagem": 0.5
   },
   "reduction_ids": [],
   "notices": [
    "A diária é inteira, do dia da partida até o dia da volta, inclusive (art. 28). Se a ida ou a volta exigir pernoite no Brasil, fora do Distrito Federal, conte também uma diária nacional inteira.",
    "Os pagamentos publicados não mostram desconto de alimentação nas viagens ao exterior. Por isso, ele só entra se você informar os dias úteis: confira com o tribunal."
   ],
   "embarkation_notice": "O adicional de embarque e desembarque só é pago em viagem nacional (art. 16, § 6º)."
  }
 },
 "gaacta_rules": {
  "enabled": true,
  "choiceLabel": "Você chefia gabinete?",
  "valueCeiling": true,
  "cededFunctionOnly": true,
  "choices": [
   {
    "id": "stf_chefia",
    "label": "Sim",
    "roles": [
     "cj3"
    ]
   },
   {
    "id": "stf",
    "label": "Não"
   }
  ],
  "versions": [
   {
    "validFrom": "2026-09",
    "validTo": null,
    "choices": [
     "stf"
    ],
    "percentage": 0.15,
    "percentages": {
     "cj1": 0.15,
     "cj2": 0.17,
     "cj3": 0.2,
     "cj4": 0.225
    },
    "reference": "No STF, o percentual varia por CJ desde 24/08/2026 (Resolução STF nº 919/2026, art. 2º)."
   },
   {
    "validFrom": "2026-09",
    "validTo": null,
    "choices": [
     "stf_chefia"
    ],
    "percentage": 0.225,
    "reference": "No STF, o CJ-3 em chefia de gabinete tem o percentual do CJ-4 (Resolução STF nº 919/2026, art. 2º, IV)."
   }
  ]
 },
 "commission_rules": {
  "enabled": true,
  "gaacta_source": {
   "label": "Resolução STF nº 919/2026, arts. 2º e 3º",
   "url": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/W0XBOqABUnTwO_PpmEDp"
  }
 },
 "credit_incidence_rules": {
  "thirteenth": {
   "gaacta": [
    {
     "ir": false,
     "pss": false,
     "reference": "Resolução STF nº 919/2026, arts. 4º e 5º"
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
    "valid_from": "2021-04-15",
    "valid_to": null,
    "source": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/2996",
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
      "id": "stf_docencia",
      "kind": "course",
      "label": "Docência presencial ou virtual ao vivo",
      "rates": {
       "superior": 1.6,
       "especializacao": 1.7,
       "mestrado": 1.8,
       "doutorado": 1.9
      },
      "allowPlanning": false
     },
     {
      "id": "stf_mentoria",
      "kind": "course",
      "label": "Mentoria em curso a distância",
      "rates": {
       "superior": 1.6,
       "especializacao": 1.7,
       "mestrado": 1.8,
       "doutorado": 1.9
      },
      "allowPlanning": false
     },
     {
      "id": "stf_tutoria",
      "kind": "course",
      "label": "Tutoria em curso a distância",
      "rates": {
       "superior": 0.9,
       "especializacao": 1,
       "mestrado": 1.1,
       "doutorado": 1.2
      },
      "allowPlanning": false,
      "hoursBasisNote": "O tribunal soma as horas do material didático e a duração das videoaulas."
     },
     {
      "id": "stf_material",
      "kind": "course",
      "label": "Elaboração de material didático a distância",
      "rates": {
       "superior": 1.3,
       "especializacao": 1.4,
       "mestrado": 1.5,
       "doutorado": 1.6
      },
      "allowPlanning": false,
      "hoursBasisNote": "O tribunal calcula as horas conforme as páginas, os vídeos e as atividades."
     },
     {
      "id": "stf_videoaula",
      "kind": "course",
      "label": "Produção de videoaula",
      "rates": {
       "superior": 0.5,
       "especializacao": 0.5,
       "mestrado": 0.5,
       "doutorado": 0.5
      },
      "allowPlanning": false,
      "hoursBasisNote": "Converta a duração do vídeo em horas: 4 minutos valem 1 hora com edição complexa, e 20 minutos valem 1 hora sem ela."
     },
     {
      "id": "stf_transposicao",
      "kind": "course",
      "label": "Transposição de material didático para a web",
      "rates": {
       "superior": 0.85,
       "especializacao": 0.85,
       "mestrado": 0.85,
       "doutorado": 0.85
      },
      "allowPlanning": false,
      "hoursBasisNote": "O tribunal calcula as horas conforme as páginas, os vídeos e as atividades."
     },
     {
      "id": "stf_revisao",
      "kind": "course",
      "label": "Revisão de material didático",
      "rates": {
       "superior": 0.5,
       "especializacao": 0.5,
       "mestrado": 0.5,
       "doutorado": 0.5
      },
      "allowPlanning": false,
      "hoursBasisNote": "O tribunal calcula as horas conforme as páginas, os vídeos e as atividades."
     },
     {
      "id": "stf_teste_fisico",
      "kind": "course",
      "label": "Aplicação de teste de condicionamento físico",
      "rates": {
       "superior": 1.2,
       "especializacao": 1.2,
       "mestrado": 1.2,
       "doutorado": 1.2
      },
      "allowPlanning": false
     },
     {
      "id": "stf_curadoria",
      "kind": "course",
      "label": "Curadoria de trilha de aprendizagem",
      "rates": {
       "superior": 1.1,
       "especializacao": 1.1,
       "mestrado": 1.1,
       "doutorado": 1.1
      },
      "allowPlanning": false,
      "hoursBasisNote": "Converta as trilhas em horas: 20 horas por trilha."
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
   "defaultAssistedAuthority": "ministro_stf",
   "assistedAuthorities": [
    {
     "id": "ministro_stf",
     "label": "Ministro do STF",
     "rateKey": "ministro"
    }
   ]
  },
  "overtime": {
   "defaultWeeklyHours": 40,
   "defaultDivisor": 200,
   "normBadgePrefix": "Instrução Normativa STF nº 292/2024",
   "formulaLabel": "Instrução Normativa STF nº 292/2024, art. 11: divisor 200",
   "helpNormReference": "arts. 2º a 12 da Instrução Normativa STF nº 292/2024",
   "nightOvertimeNormReference": "Lei nº 8.112/1990, art. 75",
   "notice": "São até 2 horas de segunda a sexta e 9 em cada dia de fim de semana ou feriado. A norma não fixa limite por mês. Domingo, feriado e recesso pagam 100%; os outros dias, 50%. O recesso passou a 100% em 19/12/2025: antes, pagava 50% de segunda a sábado. Não se paga hora extra junto com diária, e a hora pode virar banco de horas com os mesmos percentuais.",
   "gaactaCumulationNote": "A Instrução Normativa STF nº 292/2024 e a Resolução STF nº 919/2026 não tratam de receber a GAACTA e as horas extras no mesmo mês. Confirme com o tribunal.",
   "weeklyHoursPresets": [
    {
     "hours": 40,
     "divisor": 200,
     "label": "40h semanais (Divisor 200) — Regra do STF",
     "shortLabel": "40h semanais (Divisor 200)"
    },
    {
     "hours": 30,
     "divisor": 150,
     "label": "Odontologia, Fisioterapia ou Assistência Social (Divisor 150)"
    },
    {
     "hours": 20,
     "divisor": 100,
     "label": "Medicina (Divisor 100)"
    }
   ],
   "customWeeklyHoursLabel": "Outra jornada personalizada..."
  },
  "nightShiftHelp": {
   "normProfile": "generic",
   "notice": "O STF não tem norma geral de adicional noturno. A Instrução Normativa STF nº 336/2026, do plantão da Polícia Judicial, repete a Lei nº 8.112/1990 e não diz a base nem o divisor. A calculadora usa a remuneração e o divisor 200, o mesmo da hora extra: confira com o tribunal."
  },
  "substitution": {
   "notice": "Nos primeiros 30 dias, vale a remuneração mais vantajosa. Depois disso, e desde o início na vacância, vale a da função substituída. Só recebe quem foi designado adjunto ou substituto (Regulamento da Secretaria do STF, arts. 83 e 84). A norma não diz o divisor: a calculadora divide a diferença por 30."
  },
  "specialCompensation": {
   "gaactaAvailable": true,
   "historicalLicenseAvailable": false,
   "normativeProfile": "generic",
   "gaactaStart": "2026-09",
   "gaactaBeforeStartWarning": "A GAACTA do STF começou em 24/08/2026. A norma não diz como pagar os oito dias de agosto: use o valor do contracheque. A calculadora começa em setembro de 2026.",
   "gaactaNotes": [
    "CJ-1 a CJ-4 recebem em qualquer unidade, inclusive cedidos. Magistrado não recebe (art. 1º).",
    "São 15% no CJ-1, 17% no CJ-2, 20% no CJ-3 e 22,5% no CJ-4. O CJ-3 em chefia de gabinete recebe 22,5% se o cargo tiver, formalmente, a direção da unidade, a coordenação de equipe e a supervisão do trabalho (art. 2º).",
    "Para quem não é da carreira do Judiciário, a base é só o valor do CJ (art. 3º, II).",
    "A GAACTA conta no teto do funcionalismo: a calculadora paga só o que cabe até ele (art. 3º, § 1º). Contam no limite: vencimento, GAJ, CJ, AQ, GAE ou GAS, VPNI, ATS, periculosidade, insalubridade, substituição e os outros créditos marcados na base. Horas extras e adicional noturno ficam fora da conta, porque a norma não diz se contam. Quem recebe salário de outro órgão precisa conferir o corte com o tribunal.",
    "Exige trabalho presencial, salvo autorização da chefia (art. 6º). Continua nos afastamentos contados como efetivo exercício, menos na licença para capacitação (art. 5º)."
   ],
   "gaactaVacationNote": "O art. 4º da Resolução STF nº 919/2026 deixa a GAACTA fora da base de adicionais e gratificações, como o terço de férias. A opção GAACTA abaixo serve só para simulação.",
   "gaactaThirteenthNotes": [
    "A GAACTA entra na base do 13º (Resolução STF nº 919/2026, art. 5º). Ela não é somada automaticamente: em Personalizar cálculo, marque GAACTA na composição ou informe o valor do contracheque.",
    "Nesta simulação, a parte da GAACTA fica sem Imposto de Renda e sem previdência, por ser indenizatória. A opção da composição usa o valor mensal inteiro. Confirme com o tribunal a proporção de meses."
   ]
  },
  "occupationalPay": {
   "usesCjfCommissionReference": true,
   "externalBaseWithoutLimit": true,
   "insalubridadeNormBadge": "Instrução Normativa STF nº 306/2024",
   "dangerPayNormativeProfile": "generic",
   "gasCumulationUnsettledOrgan": "STF",
   "notice": "No trabalho híbrido, o STF paga o adicional na proporção das horas presenciais (Instrução Normativa STF nº 306/2024, art. 3º, §§ 4º e 5º). A calculadora mostra o valor inteiro."
  },
  "gecc": {
   "normativeProfile": "generic",
   "normBadge": "Instrução Normativa STF nº 254/2021"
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
}$stf_config$::jsonb;
  v_current public.org_config%ROWTYPE;
BEGIN
  SELECT * INTO v_current FROM public.org_config WHERE org_slug = 'stf' FOR UPDATE;
  IF FOUND AND v_current.configuration = v_config AND v_current.status <> 'coming_soon' THEN
    RETURN;
  END IF;
  IF FOUND AND (v_current.status <> 'coming_soon' OR coalesce(v_current.configuration, '{}'::jsonb) <> '{}'::jsonb) THEN
    RAISE EXCEPTION 'org_config(stf) diferente do esperado: confira antes de aplicar.';
  END IF;
  INSERT INTO public.org_config (org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order, configuration)
  VALUES ('stf', 'Supremo Tribunal Federal', 'STF', 'PJU', 'federal', 'pju', 'beta',
    'Simulador para servidores do STF, com as normas do tribunal. Em beta: falta conferir com contracheques reais.', 70, v_config)
  ON CONFLICT (org_slug) DO UPDATE SET org_name = EXCLUDED.org_name, short_name = EXCLUDED.short_name, status = EXCLUDED.status,
    description = EXCLUDED.description, display_order = EXCLUDED.display_order, configuration = EXCLUDED.configuration;
END
$stf$;

-- Fichas de /admin/normas. O que já existir fica como está.
INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($stf_norms$[
 {
  "issuer": "STF",
  "kind": "Resolução",
  "number": "919",
  "year": "2026",
  "summary": "Institui a GAACTA no STF.",
  "source": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/W0XBOqABUnTwO_PpmEDp",
  "publication": "2026-08-24",
  "validFrom": "2026-08-24",
  "validTo": "",
  "checkedOn": "2026-12-29",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "eb204de5-8d12-595b-9fdd-686788fc5424",
    "org": "stf",
    "subject": "GAACTA",
    "rule": "CJ-1 a CJ-4 de qualquer unidade: 15%, 17%, 20% e 22,5%; CJ-3 em chefia de gabinete, 22,5%",
    "provision": "Arts. 1º a 3º",
    "from": "2026-08-24",
    "to": "",
    "impact": "Calculada desde setembro de 2026. Agosto só tem aviso, porque a norma não trata do mês parcial.",
    "status": "implemented",
    "evidence": "org_config(stf).gaacta_rules; tests/stfCalculator.test.ts"
   },
   {
    "id": "745b2f03-731d-59b4-8d57-4b748b9748c3",
    "org": "stf",
    "subject": "GAACTA no teto",
    "rule": "Soma na remuneração para o teto do funcionalismo",
    "provision": "Art. 3º, § 1º",
    "from": "2026-08-24",
    "to": "",
    "impact": "A verba para no que falta para o teto. O card mostra o corte.",
    "status": "implemented",
    "evidence": "org_config(stf).gaacta_rules; tests/stfCalculator.test.ts"
   },
   {
    "id": "350907c9-9af0-57ae-aede-48bff5436e28",
    "org": "stf",
    "subject": "GAACTA no 13º",
    "rule": "Entra na base do 13º; a norma não diz a proporção de meses",
    "provision": "Art. 5º",
    "from": "2026-08-24",
    "to": "",
    "impact": "Não é somada automaticamente. O card avisa.",
    "status": "review",
    "evidence": "org_config(stf).org_capabilities.specialCompensation; tests/stfCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STF",
  "kind": "Instrução Normativa",
  "number": "291",
  "year": "2024",
  "summary": "Regula passagens e diárias no STF.",
  "source": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/consolidado/3324",
  "publication": "2024-02-23",
  "validFrom": "2024-02-23",
  "validTo": "",
  "checkedOn": "2026-12-29",
  "notes": "Texto consolidado até a Instrução Normativa nº 347/2026.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "5c3e24dc-2a28-53f6-98ee-7b3bb7ad5c70",
    "org": "stf",
    "subject": "Diárias nacionais",
    "rule": "Metade sem pernoite, na volta ou com hospedagem paga; adicional por cidade; 80% ou 90% da diária de ministro para quem o acompanha; 60% em evento de mais de 30 dias",
    "provision": "Arts. 15 a 18",
    "from": "2024-02-23",
    "to": "",
    "impact": "Card de diárias em beta, com o campo de cidades de destino.",
    "status": "implemented",
    "evidence": "org_config(stf).dailies_rules; tests/stfCalculator.test.ts"
   },
   {
    "id": "01b47040-d839-51b7-b95e-102fc0cf7528",
    "org": "stf",
    "subject": "Diárias no exterior",
    "rule": "Diária inteira em dólar, do dia da partida ao dia da volta",
    "provision": "Arts. 27 e 28",
    "from": "2024-02-23",
    "to": "",
    "impact": "Opção de viagem ao exterior no card.",
    "status": "implemented",
    "evidence": "org_config(stf).dailies_rules.abroad; tests/stfCalculator.test.ts"
   },
   {
    "id": "14a75717-7195-5d39-895a-8c3da01574ce",
    "org": "stf",
    "subject": "Limite da LDO nas diárias",
    "rule": "A diária respeita o limite da LDO; a norma não diz o valor",
    "provision": "Art. 15, parágrafo único",
    "from": "2024-02-23",
    "to": "",
    "impact": "R$ 1.164,45 desde 02/2026 e R$ 1.116,82 antes, vistos nos pagamentos. Falta o ato.",
    "status": "review",
    "evidence": "org_config(stf).dailies_rules.ldo_cap; tests/stfCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STF",
  "kind": "Instrução Normativa",
  "number": "314",
  "year": "2025",
  "summary": "Atualiza os valores das diárias do STF.",
  "source": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/irX-_5QBMi2vwso7QAPI",
  "publication": "2025-02-12",
  "validFrom": "2025-02-12",
  "validTo": "",
  "checkedOn": "2026-12-29",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "4c8d0fdc-0b2d-5986-9af7-8310b7dd3e25",
    "org": "stf",
    "subject": "Valor das diárias",
    "rule": "Ministro: R$ 1.545,53 e US$ 959,40; demais servidores: R$ 1.081,87 e US$ 671,58",
    "provision": "Anexo",
    "from": "2025-02-12",
    "to": "",
    "impact": "Valores do card. Os três cargos de R$ 1.468,25 só têm aviso.",
    "status": "implemented",
    "evidence": "org_config(stf).dailies_rules; tests/stfCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STF",
  "kind": "Instrução Normativa",
  "number": "292",
  "year": "2024",
  "summary": "Regula o serviço extraordinário no STF.",
  "source": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/consolidado/3328",
  "publication": "2024-02-27",
  "validFrom": "2024-02-27",
  "validTo": "",
  "checkedOn": "2026-12-29",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "91aba3a7-7cf1-5bc7-b687-e9a98ac3921b",
    "org": "stf",
    "subject": "Horas extras",
    "rule": "Divisor 200, ou 100 em Medicina e 150 em Odontologia, Fisioterapia e Assistência Social; 50% e 100%; 2 h em dia útil e 9 h em fim de semana ou feriado",
    "provision": "Arts. 3º e 11",
    "from": "2024-02-27",
    "to": "",
    "impact": "Divisores e percentuais no card. Os limites por dia são só aviso.",
    "status": "implemented",
    "evidence": "org_config(stf).org_capabilities.overtime; tests/stfCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STF",
  "kind": "Instrução Normativa",
  "number": "328",
  "year": "2025",
  "summary": "Fixa 100% para a hora extra no recesso.",
  "source": "https://digital.stf.jus.br/publico/publicacao/802446",
  "publication": "2026-01-07",
  "validFrom": "2025-12-19",
  "validTo": "",
  "checkedOn": "2026-12-29",
  "notes": "Vale desde a assinatura, em 19/12/2025.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "111e75c2-9e25-5ac5-937d-5f578d6e105a",
    "org": "stf",
    "subject": "Hora extra no recesso",
    "rule": "100% no recesso forense",
    "provision": "Art. 1º",
    "from": "2025-12-19",
    "to": "",
    "impact": "O card avisa. A pessoa lança as horas em 100%.",
    "status": "implemented",
    "evidence": "org_config(stf).org_capabilities.overtime; tests/stfCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STF",
  "kind": "Portaria GDG",
  "number": "235",
  "year": "2026",
  "summary": "Regula o recesso forense de 20/12/2026 a 06/01/2027.",
  "source": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/e_2JDqIBmUHkFrFXnrQz",
  "publication": "2026-11-23",
  "validFrom": "2026-12-20",
  "validTo": "",
  "checkedOn": "2026-12-29",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "f27dfb09-8e1f-5ad7-ac97-04d26b8e552c",
    "org": "stf",
    "subject": "Recesso",
    "rule": "Recesso de 20/12/2026 a 06/01/2027",
    "provision": "Art. 1º",
    "from": "2026-12-20",
    "to": "",
    "impact": "Só o período de referência. A calculadora não marca o recesso sozinha.",
    "status": "review",
    "evidence": "org_config(stf).org_capabilities.overtime; tests/stfCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STF",
  "kind": "Instrução Normativa",
  "number": "336",
  "year": "2026",
  "summary": "Regula o plantão da Polícia Judicial do STF.",
  "source": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/NGLlN58B1UTUOSRpvML3",
  "publication": "2026-07-06",
  "validFrom": "2026-07-06",
  "validTo": "",
  "checkedOn": "2026-12-29",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "efe3b070-683a-5eff-a4d5-9b0b167b101e",
    "org": "stf",
    "subject": "Adicional noturno",
    "rule": "Das 22h às 5h, conforme a Lei nº 8.112/1990; a norma não diz a base nem o divisor",
    "provision": "Art. 15",
    "from": "2026-07-06",
    "to": "",
    "impact": "Divisor 200, com aviso.",
    "status": "review",
    "evidence": "org_config(stf).org_capabilities.nightShiftHelp; tests/stfCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STF",
  "kind": "Instrução Normativa",
  "number": "254",
  "year": "2021",
  "summary": "Regula a instrutoria interna no STF.",
  "source": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/2996",
  "publication": "2021-04-15",
  "validFrom": "2021-04-15",
  "validTo": "",
  "checkedOn": "2026-12-29",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "3f1a891c-0e60-504d-bac2-21e1244d4796",
    "org": "stf",
    "subject": "GECC",
    "rule": "0,50% a 1,90% do maior vencimento básico federal por hora; 120 h por ano",
    "provision": "Art. 7º e Anexo II",
    "from": "2021-04-15",
    "to": "",
    "impact": "Nove atividades no card.",
    "status": "implemented",
    "evidence": "org_config(stf).gecc_rules; tests/stfCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STF",
  "kind": "Instrução Normativa",
  "number": "306",
  "year": "2024",
  "summary": "Regula os adicionais de insalubridade e periculosidade no STF.",
  "source": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/ULUJoJIBMi2vwso7IQPE",
  "publication": "2024-10-11",
  "validFrom": "2024-10-11",
  "validTo": "",
  "checkedOn": "2026-12-29",
  "notes": "",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "aa27c380-8eaf-529b-9aed-998dfed13593",
    "org": "stf",
    "subject": "Insalubridade",
    "rule": "5%, 10% ou 20% do vencimento básico; cedido, sobre o vencimento de origem",
    "provision": "Art. 7º",
    "from": "2024-10-11",
    "to": "",
    "impact": "O cedido não tem o limite do C13.",
    "status": "implemented",
    "evidence": "org_config(stf).org_capabilities.occupationalPay; tests/stfCalculator.test.ts"
   },
   {
    "id": "8208b714-ae52-5b3d-a136-7af6ec7b6e9c",
    "org": "stf",
    "subject": "Periculosidade",
    "rule": "10% do vencimento básico; cedido, sobre o vencimento de origem",
    "provision": "Art. 7º",
    "from": "2024-10-11",
    "to": "",
    "impact": "Card ligado para servidor efetivo.",
    "status": "implemented",
    "evidence": "org_config(stf).periculosidade_activation; tests/stfCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "STF",
  "kind": "Resolução",
  "number": "819",
  "year": "2024",
  "summary": "Torna público o Regulamento da Secretaria do STF.",
  "source": "https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/consolidado/3319",
  "publication": "2024-02-06",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-29",
  "notes": "Regulamento consolidado até o Ato Regulamentar nº 32/2026. O texto lido não diz a data de início.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "8be41e2b-d37c-5e64-9211-fc29a153a451",
    "org": "stf",
    "subject": "Substituição de função",
    "rule": "Nos primeiros 30 dias, a remuneração mais vantajosa; depois, e na vacância, a da substituição; a norma não diz o divisor",
    "provision": "Regulamento, arts. 83 e 84",
    "from": "",
    "to": "",
    "impact": "Divisor 30 no card, com aviso.",
    "status": "review",
    "evidence": "org_config(stf).org_capabilities.substitution; tests/stfCalculator.test.ts"
   }
  ]
 }
]$stf_norms$::jsonb) act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts n
  WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(act->>'issuer'))
    AND lower(btrim(n.document->>'kind')) = lower(btrim(act->>'kind'))
    AND replace(btrim(n.document->>'number'), '.', '') = replace(btrim(act->>'number'), '.', '')
    AND n.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

COMMIT;
