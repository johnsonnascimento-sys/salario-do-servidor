-- PLAS/JMU (Justiça Militar da União): Resolução STM nº 334/2023 e
-- Atos Deliberativos CDPLAS/JMU nº 142, 151, 153 e 159/2026.
-- Idempotente e incremental sobre org_config('jmu') e normative_acts.

DO $jmu_plas$
DECLARE
  v_health_value jsonb := $health${
    "enabled": true,
    "planName": "PLAS/JMU",
    "versions": [
      {
        "valid_from": "2026-05-01",
        "valid_to": "2026-09-30",
        "source": "Resolução STM nº 334/2023 · Atos Deliberativos CDPLAS/JMU nº 142, 151 e 153/2026",
        "sourceUrl": "https://plasjmu.com.br/regulamentos/",
        "guarantorFundMonthly": 27.77,
        "guarantorFundMode": "per_beneficiary",
        "guarantorFundLabel": "Reserva Financeira",
        "coparticipationBimonthlyLimitGeneral": 0,
        "coparticipationBimonthlyLimitSpecial": 0,
        "monthlyPayrollCap": {
          "rate": 0.10,
          "basis": "holder_net_pay",
          "label": "10% da remuneração líquida do titular"
        },
        "allowIndividualTierSelection": true,
        "specialDependentMaxAgeNote": "Idade máxima para permanência do Dependente Especial: até 39 anos, 11 meses e 29 dias (Res. STM nº 334/2023, art. 7º, III).",
        "coparticipationRateNote": "Coparticipação de 20% sobre procedimentos médicos e odontológicos ambulatoriais, isentas quimioterapia, radioterapia, hemodiálise e terapia com imunobiológicos (AD nº 142/2026).",
        "planTiers": [
          { "id": "basico", "label": "Plano Básico" },
          { "id": "superior", "label": "Plano Superior" }
        ],
        "ageBands": [
          { "id": "00_18", "label": "00–18", "holderAndDependent": 159.97, "specialBeneficiary": 0 },
          { "id": "19_23", "label": "19–23", "holderAndDependent": 191.96, "specialBeneficiary": 729.39 },
          { "id": "24_28", "label": "24–28", "holderAndDependent": 230.35, "specialBeneficiary": 802.32 },
          { "id": "29_33", "label": "29–33", "holderAndDependent": 276.43, "specialBeneficiary": 922.66 },
          { "id": "34_38", "label": "34–38", "holderAndDependent": 331.71, "specialBeneficiary": 1014.93 },
          { "id": "39_43", "label": "39–43", "holderAndDependent": 398.06, "specialBeneficiary": 0 },
          { "id": "44_48", "label": "44–48", "holderAndDependent": 477.67, "specialBeneficiary": 0 },
          { "id": "49_53", "label": "49–53", "holderAndDependent": 573.20, "specialBeneficiary": 0 },
          { "id": "54_58", "label": "54–58", "holderAndDependent": 687.85, "specialBeneficiary": 0 },
          { "id": "59_plus", "label": "59 ou +", "holderAndDependent": 825.42, "specialBeneficiary": 0 }
        ],
        "holderGroups": [
          {
            "id": "g1_magistrado",
            "groupCode": "G1",
            "label": "G1 - Magistrado",
            "ratesByTier": {
              "basico": { "00_18": 191.96, "19_23": 230.35, "24_28": 276.43, "29_33": 331.71, "34_38": 398.06, "39_43": 477.67, "44_48": 573.20, "49_53": 687.85, "54_58": 825.42, "59_plus": 990.50 },
              "superior": { "00_18": 364.72, "19_23": 437.66, "24_28": 525.21, "29_33": 630.24, "34_38": 756.31, "39_43": 907.57, "44_48": 1089.08, "49_53": 1306.91, "54_58": 1568.29, "59_plus": 1881.95 }
            }
          },
          {
            "id": "g1_analista",
            "groupCode": "G1",
            "label": "G1 - Analista Judiciário",
            "matchCargo": ["analista"],
            "ratesByTier": {
              "basico": { "00_18": 159.97, "19_23": 191.96, "24_28": 230.35, "29_33": 276.43, "34_38": 331.71, "39_43": 398.06, "44_48": 477.67, "49_53": 573.20, "54_58": 687.85, "59_plus": 825.42 },
              "superior": { "00_18": 303.94, "19_23": 364.72, "24_28": 437.66, "29_33": 525.21, "34_38": 630.24, "39_43": 756.31, "44_48": 907.57, "49_53": 1089.08, "54_58": 1306.91, "59_plus": 1568.29 }
            }
          },
          {
            "id": "g1_tecnico",
            "groupCode": "G1",
            "label": "G1 - Técnico Judiciário",
            "matchCargo": ["tecnico"],
            "ratesByTier": {
              "basico": { "00_18": 133.31, "19_23": 159.97, "24_28": 191.96, "29_33": 230.35, "34_38": 276.43, "39_43": 331.71, "44_48": 398.06, "49_53": 477.67, "54_58": 573.20, "59_plus": 687.85 },
              "superior": { "00_18": 253.28, "19_23": 303.94, "24_28": 364.72, "29_33": 437.66, "34_38": 525.21, "39_43": 630.24, "44_48": 756.31, "49_53": 907.57, "54_58": 1089.08, "59_plus": 1306.91 }
            }
          },
          {
            "id": "g2_cj",
            "groupCode": "G2",
            "label": "G2 - Cargos em Comissão (CJ)",
            "matchCommissionKind": ["cj"],
            "ratesByTier": {
              "basico": { "00_18": 213.56, "19_23": 256.27, "24_28": 307.52, "29_33": 369.03, "34_38": 442.83, "39_43": 531.40, "44_48": 637.68, "49_53": 765.22, "54_58": 918.26, "59_plus": 1101.92 },
              "superior": { "00_18": 405.76, "19_23": 486.91, "24_28": 584.29, "29_33": 701.15, "34_38": 841.38, "39_43": 1009.66, "44_48": 1211.59, "49_53": 1453.91, "54_58": 1744.69, "59_plus": 2093.63 }
            }
          },
          {
            "id": "g2_fc",
            "groupCode": "G2",
            "label": "G2 - Funções Comissionadas (FC)",
            "matchCommissionKind": ["fc"],
            "ratesByTier": {
              "basico": { "00_18": 154.54, "19_23": 185.44, "24_28": 222.53, "29_33": 267.04, "34_38": 320.45, "39_43": 384.54, "44_48": 461.45, "49_53": 553.74, "54_58": 664.49, "59_plus": 797.39 },
              "superior": { "00_18": 293.62, "19_23": 352.34, "24_28": 422.81, "29_33": 507.37, "34_38": 608.85, "39_43": 730.62, "44_48": 876.74, "49_53": 1052.09, "54_58": 1262.51, "59_plus": 1515.01 }
            }
          },
          {
            "id": "g4_classe_4",
            "groupCode": "G4",
            "label": "G4 - Classe 4 - Militar (Oficiais Generais)",
            "isMilitary": true,
            "ratesByTier": {
              "basico": { "00_18": 230.35, "19_23": 276.43, "24_28": 331.71, "29_33": 398.06, "34_38": 477.67, "39_43": 573.20, "44_48": 687.85, "49_53": 825.42, "54_58": 990.50, "59_plus": 1188.60 },
              "superior": { "00_18": 437.66, "19_23": 525.21, "24_28": 630.24, "29_33": 756.31, "34_38": 907.57, "39_43": 1089.08, "44_48": 1306.91, "49_53": 1568.29, "54_58": 1881.95, "59_plus": 2258.34 }
            }
          },
          {
            "id": "g4_classe_3",
            "groupCode": "G4",
            "label": "G4 - Classe 3 - Militar (Oficiais Superiores)",
            "isMilitary": true,
            "ratesByTier": {
              "basico": { "00_18": 191.96, "19_23": 230.35, "24_28": 276.43, "29_33": 331.71, "34_38": 398.06, "39_43": 477.67, "44_48": 573.20, "49_53": 687.85, "54_58": 825.42, "59_plus": 990.50 },
              "superior": { "00_18": 364.72, "19_23": 437.66, "24_28": 525.21, "29_33": 630.24, "34_38": 756.31, "39_43": 907.57, "44_48": 1089.08, "49_53": 1306.91, "54_58": 1568.29, "59_plus": 1881.95 }
            }
          },
          {
            "id": "g4_classe_2",
            "groupCode": "G4",
            "label": "G4 - Classe 2 - Militar (Oficiais Interm. e Subalternos)",
            "isMilitary": true,
            "ratesByTier": {
              "basico": { "00_18": 159.97, "19_23": 191.96, "24_28": 230.35, "29_33": 276.43, "34_38": 331.71, "39_43": 398.06, "44_48": 477.67, "49_53": 573.20, "54_58": 687.85, "59_plus": 825.42 },
              "superior": { "00_18": 303.94, "19_23": 364.72, "24_28": 437.66, "29_33": 525.21, "34_38": 630.24, "39_43": 756.31, "44_48": 907.57, "49_53": 1089.08, "54_58": 1306.91, "59_plus": 1568.29 }
            }
          },
          {
            "id": "g4_classe_1",
            "groupCode": "G4",
            "label": "G4 - Classe 1 - Militar (Graduados)",
            "isMilitary": true,
            "ratesByTier": {
              "basico": { "00_18": 133.31, "19_23": 159.97, "24_28": 191.96, "29_33": 230.35, "34_38": 276.43, "39_43": 331.71, "44_48": 398.06, "49_53": 477.67, "54_58": 573.20, "59_plus": 687.85 },
              "superior": { "00_18": 253.28, "19_23": 303.94, "24_28": 364.74, "29_33": 437.66, "34_38": 525.21, "39_43": 630.24, "44_48": 756.31, "49_53": 907.57, "54_58": 1089.08, "59_plus": 1306.91 }
            }
          }
        ],
        "indirectDependentRatesByTier": {
          "basico": { "00_18": 297.94, "19_23": 348.58, "24_28": 407.85, "29_33": 477.18, "34_38": 558.30, "39_43": 653.21, "44_48": 764.26, "49_53": 894.19, "54_58": 1046.20, "59_plus": 1224.05 },
          "superior": { "00_18": 566.08, "19_23": 662.31, "24_28": 774.90, "29_33": 906.64, "34_38": 1060.77, "39_43": 1241.10, "44_48": 1452.08, "49_53": 1698.94, "54_58": 1987.76, "59_plus": 2325.68 }
        },
        "specialDependentRatesByTier": {
          "basico": { "19_23": 729.39, "24_28": 802.32, "29_33": 922.66, "34_38": 1014.93 },
          "superior": { "19_23": 1385.84, "24_28": 1524.42, "29_33": 1753.08, "34_38": 1928.39 }
        }
      },
      {
        "valid_from": "2026-10-01",
        "valid_to": null,
        "source": "Resolução STM nº 334/2023 · Atos Deliberativos CDPLAS/JMU nº 142, 151, 153 e 159/2026",
        "sourceUrl": "https://plasjmu.com.br/regulamentos/",
        "guarantorFundMonthly": 27.77,
        "guarantorFundMode": "per_beneficiary",
        "guarantorFundLabel": "Reserva Financeira",
        "coparticipationBimonthlyLimitGeneral": 0,
        "coparticipationBimonthlyLimitSpecial": 0,
        "monthlyPayrollCap": {
          "rate": 0.10,
          "basis": "holder_net_pay",
          "label": "10% da remuneração líquida do titular"
        },
        "allowIndividualTierSelection": true,
        "specialDependentMaxAgeNote": "Idade máxima para permanência do Dependente Especial: até 39 anos, 11 meses e 29 dias (Res. STM nº 334/2023, art. 7º, III; AD nº 159/2026).",
        "coparticipationRateNote": "Coparticipação de 20% sobre procedimentos médicos e odontológicos ambulatoriais, isentas quimioterapia, radioterapia, hemodiálise e terapia com imunobiológicos (AD nº 142/2026).",
        "planTiers": [
          { "id": "basico", "label": "Plano Básico" },
          { "id": "superior", "label": "Plano Superior" }
        ],
        "ageBands": [
          { "id": "00_18", "label": "00–18", "holderAndDependent": 159.97, "specialBeneficiary": 0 },
          { "id": "19_23", "label": "19–23", "holderAndDependent": 191.96, "specialBeneficiary": 650.00 },
          { "id": "24_28", "label": "24–28", "holderAndDependent": 230.35, "specialBeneficiary": 650.00 },
          { "id": "29_33", "label": "29–33", "holderAndDependent": 276.43, "specialBeneficiary": 650.00 },
          { "id": "34_38", "label": "34–38", "holderAndDependent": 331.71, "specialBeneficiary": 780.00 },
          { "id": "39_43", "label": "39–43", "holderAndDependent": 398.06, "specialBeneficiary": 780.00 },
          { "id": "44_48", "label": "44–48", "holderAndDependent": 477.67, "specialBeneficiary": 0 },
          { "id": "49_53", "label": "49–53", "holderAndDependent": 573.20, "specialBeneficiary": 0 },
          { "id": "54_58", "label": "54–58", "holderAndDependent": 687.85, "specialBeneficiary": 0 },
          { "id": "59_plus", "label": "59 ou +", "holderAndDependent": 825.42, "specialBeneficiary": 0 }
        ],
        "holderGroups": [
          {
            "id": "g1_magistrado",
            "groupCode": "G1",
            "label": "G1 - Magistrado",
            "ratesByTier": {
              "basico": { "00_18": 191.96, "19_23": 230.35, "24_28": 276.43, "29_33": 331.71, "34_38": 398.06, "39_43": 477.67, "44_48": 573.20, "49_53": 687.85, "54_58": 825.42, "59_plus": 990.50 },
              "superior": { "00_18": 364.72, "19_23": 437.66, "24_28": 525.21, "29_33": 630.24, "34_38": 756.31, "39_43": 907.57, "44_48": 1089.08, "49_53": 1306.91, "54_58": 1568.29, "59_plus": 1881.95 }
            }
          },
          {
            "id": "g1_analista",
            "groupCode": "G1",
            "label": "G1 - Analista Judiciário",
            "matchCargo": ["analista"],
            "ratesByTier": {
              "basico": { "00_18": 159.97, "19_23": 191.96, "24_28": 230.35, "29_33": 276.43, "34_38": 331.71, "39_43": 398.06, "44_48": 477.67, "49_53": 573.20, "54_58": 687.85, "59_plus": 825.42 },
              "superior": { "00_18": 303.94, "19_23": 364.72, "24_28": 437.66, "29_33": 525.21, "34_38": 630.24, "39_43": 756.31, "44_48": 907.57, "49_53": 1089.08, "54_58": 1306.91, "59_plus": 1568.29 }
            }
          },
          {
            "id": "g1_tecnico",
            "groupCode": "G1",
            "label": "G1 - Técnico Judiciário",
            "matchCargo": ["tecnico"],
            "ratesByTier": {
              "basico": { "00_18": 133.31, "19_23": 159.97, "24_28": 191.96, "29_33": 230.35, "34_38": 276.43, "39_43": 331.71, "44_48": 398.06, "49_53": 477.67, "54_58": 573.20, "59_plus": 687.85 },
              "superior": { "00_18": 253.28, "19_23": 303.94, "24_28": 364.72, "29_33": 437.66, "34_38": 525.21, "39_43": 630.24, "44_48": 756.31, "49_53": 907.57, "54_58": 1089.08, "59_plus": 1306.91 }
            }
          },
          {
            "id": "g2_cj",
            "groupCode": "G2",
            "label": "G2 - Cargos em Comissão (CJ)",
            "matchCommissionKind": ["cj"],
            "ratesByTier": {
              "basico": { "00_18": 213.56, "19_23": 256.27, "24_28": 307.52, "29_33": 369.03, "34_38": 442.83, "39_43": 531.40, "44_48": 637.68, "49_53": 765.22, "54_58": 918.26, "59_plus": 1101.92 },
              "superior": { "00_18": 405.76, "19_23": 486.91, "24_28": 584.29, "29_33": 701.15, "34_38": 841.38, "39_43": 1009.66, "44_48": 1211.59, "49_53": 1453.91, "54_58": 1744.69, "59_plus": 2093.63 }
            }
          },
          {
            "id": "g2_fc",
            "groupCode": "G2",
            "label": "G2 - Funções Comissionadas (FC)",
            "matchCommissionKind": ["fc"],
            "ratesByTier": {
              "basico": { "00_18": 154.54, "19_23": 185.44, "24_28": 222.53, "29_33": 267.04, "34_38": 320.45, "39_43": 384.54, "44_48": 461.45, "49_53": 553.74, "54_58": 664.49, "59_plus": 797.39 },
              "superior": { "00_18": 293.62, "19_23": 352.34, "24_28": 422.81, "29_33": 507.37, "34_38": 608.85, "39_43": 730.62, "44_48": 876.74, "49_53": 1052.09, "54_58": 1262.51, "59_plus": 1515.01 }
            }
          },
          {
            "id": "g4_classe_4",
            "groupCode": "G4",
            "label": "G4 - Classe 4 - Militar (Oficiais Generais)",
            "isMilitary": true,
            "ratesByTier": {
              "basico": { "00_18": 230.35, "19_23": 276.43, "24_28": 331.71, "29_33": 398.06, "34_38": 477.67, "39_43": 573.20, "44_48": 687.85, "49_53": 825.42, "54_58": 990.50, "59_plus": 1188.60 },
              "superior": { "00_18": 437.66, "19_23": 525.21, "24_28": 630.24, "29_33": 756.31, "34_38": 907.57, "39_43": 1089.08, "44_48": 1306.91, "49_53": 1568.29, "54_58": 1881.95, "59_plus": 2258.34 }
            }
          },
          {
            "id": "g4_classe_3",
            "groupCode": "G4",
            "label": "G4 - Classe 3 - Militar (Oficiais Superiores)",
            "isMilitary": true,
            "ratesByTier": {
              "basico": { "00_18": 191.96, "19_23": 230.35, "24_28": 276.43, "29_33": 331.71, "34_38": 398.06, "39_43": 477.67, "44_48": 573.20, "49_53": 687.85, "54_58": 825.42, "59_plus": 990.50 },
              "superior": { "00_18": 364.72, "19_23": 437.66, "24_28": 525.21, "29_33": 630.24, "34_38": 756.31, "39_43": 907.57, "44_48": 1089.08, "49_53": 1306.91, "54_58": 1568.29, "59_plus": 1881.95 }
            }
          },
          {
            "id": "g4_classe_2",
            "groupCode": "G4",
            "label": "G4 - Classe 2 - Militar (Oficiais Interm. e Subalternos)",
            "isMilitary": true,
            "ratesByTier": {
              "basico": { "00_18": 159.97, "19_23": 191.96, "24_28": 230.35, "29_33": 276.43, "34_38": 331.71, "39_43": 398.06, "44_48": 477.67, "49_53": 573.20, "54_58": 687.85, "59_plus": 825.42 },
              "superior": { "00_18": 303.94, "19_23": 364.72, "24_28": 437.66, "29_33": 525.21, "34_38": 630.24, "39_43": 756.31, "44_48": 907.57, "49_53": 1089.08, "54_58": 1306.91, "59_plus": 1568.29 }
            }
          },
          {
            "id": "g4_classe_1",
            "groupCode": "G4",
            "label": "G4 - Classe 1 - Militar (Graduados)",
            "isMilitary": true,
            "ratesByTier": {
              "basico": { "00_18": 133.31, "19_23": 159.97, "24_28": 191.96, "29_33": 230.35, "34_38": 276.43, "39_43": 331.71, "44_48": 398.06, "49_53": 477.67, "54_58": 573.20, "59_plus": 687.85 },
              "superior": { "00_18": 253.28, "19_23": 303.94, "24_28": 364.74, "29_33": 437.66, "34_38": 525.21, "39_43": 630.24, "44_48": 756.31, "49_53": 907.57, "54_58": 1089.08, "59_plus": 1306.91 }
            }
          }
        ],
        "indirectDependentRatesByTier": {
          "basico": { "00_18": 297.94, "19_23": 348.58, "24_28": 407.85, "29_33": 477.18, "34_38": 558.30, "39_43": 653.21, "44_48": 764.26, "49_53": 894.19, "54_58": 1046.20, "59_plus": 1224.05 },
          "superior": { "00_18": 566.08, "19_23": 662.31, "24_28": 774.90, "29_33": 906.64, "34_38": 1060.77, "39_43": 1241.10, "44_48": 1452.08, "49_53": 1698.94, "54_58": 1987.76, "59_plus": 2325.68 }
        },
        "specialDependentRatesByTier": {
          "basico": { "19_23": 650.00, "24_28": 650.00, "29_33": 650.00, "34_38": 780.00, "39_43": 780.00 },
          "superior": { "19_23": 1235.00, "24_28": 1235.00, "29_33": 1235.00, "34_38": 1482.00, "39_43": 1482.00 }
        }
      }
    ]
  }$health$::jsonb;

  v_cap_health jsonb := '{
    "normativeProfile": "stm",
    "planName": "PLAS/JMU",
    "normBadge": "Res. STM nº 334/2023 · ADs nº 142, 151, 153 e 159/2026"
  }'::jsonb;

  v_act jsonb;
  v_ad153_id uuid;
BEGIN
  LOCK TABLE public.org_config, public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  UPDATE public.org_config
  SET configuration = jsonb_set(
        jsonb_set(
          coalesce(configuration, '{}'::jsonb),
          '{health_plan_rules}',
          v_health_value,
          true
        ),
        '{org_capabilities,healthPlan}',
        v_cap_health,
        true
      ),
      updated_at = now()
  WHERE org_slug = 'jmu';

  FOR v_act IN SELECT value FROM jsonb_array_elements($acts$[
    {
      "issuer": "STM",
      "kind": "Resolução",
      "number": "334",
      "year": "2023",
      "summary": "Dispõe sobre o Regulamento Geral do Plano de Saúde da Justiça Militar da União (PLAS/JMU).",
      "source": "https://plasjmu.com.br/wp-content/uploads/2025/10/resolucao_plasjmu_334_ago23.pdf",
      "publication": "2023-08-28",
      "validFrom": "2023-08-28",
      "validTo": "",
      "checkedOn": "2026-12-17",
      "archived": false,
      "notes": "Arts. 5º a 7º (titulares, dependentes diretos, indiretos e especiais) e art. 36, II e III (custeio per capita e coparticipação).",
      "applications": [
        {
          "id": "b0334230-4001-4000-8000-000000000001",
          "org": "jmu",
          "subject": "PLAS/JMU — Regulamento Geral",
          "rule": "Classificação de titulares e dependentes (diretos, indiretos e especiais até 39 anos) e custeio por contribuição mensal per capita e coparticipação.",
          "provision": "Arts. 5º a 7º e art. 36, II e III",
          "from": "2026-05-01",
          "to": "",
          "impact": "Habilita o desconto do PLAS/JMU na etapa Descontos da calculadora da JMU.",
          "status": "implemented",
          "evidence": "org_config(jmu).health_plan_rules; healthPlanCalculations.ts; HealthPlanCard.tsx; tests/healthPlan.test.ts"
        }
      ],
      "relations": []
    },
    {
      "issuer": "CDPLAS/JMU",
      "kind": "Ato Deliberativo",
      "number": "142",
      "year": "2026",
      "summary": "Estabelece a coparticipação de 20% para procedimentos médicos e odontológicos ambulatoriais e o limite mensal de consignação de 10% da remuneração líquida do titular.",
      "source": "https://plasjmu.com.br/wp-content/uploads/2026/01/SEI_4739215_Ato_Deliberativo_142.pdf",
      "publication": "2026-01-15",
      "validFrom": "2026-01-15",
      "validTo": "",
      "checkedOn": "2026-12-17",
      "archived": false,
      "notes": "Art. 1º, parágrafo único define as deduções da base líquida (IRRF, previdência, pensão alimentícia, auxílios, 1/3 férias, 13º, abono, indenizatórias e abate-teto).",
      "applications": [
        {
          "id": "b0142260-4001-4000-8000-000000000001",
          "org": "jmu",
          "subject": "PLAS/JMU — Consignação de coparticipação (10%)",
          "rule": "Consignação mensal da coparticipação limitada a 10% da remuneração líquida do titular; coparticipação ambulatorial de 20% com isenções específicas.",
          "provision": "Arts. 1º e 2º",
          "from": "2026-05-01",
          "to": "",
          "impact": "Aplica teto mensal de 10% sobre a remuneração líquida do titular na coparticipação em folha do PLAS/JMU.",
          "status": "implemented",
          "evidence": "org_config(jmu).health_plan_rules.versions[].monthlyPayrollCap; healthPlanNetBase.ts"
        }
      ],
      "relations": []
    },
    {
      "issuer": "CDPLAS/JMU",
      "kind": "Ato Deliberativo",
      "number": "151",
      "year": "2026",
      "summary": "Estabelece o desconto mensal de R$ 27,77 por beneficiário para composição da Reserva Financeira do PLAS/JMU.",
      "source": "https://plasjmu.com.br/wp-content/uploads/2026/05/sei_stm_-_4890545_-_ato_deliberativo_151_reserva_financeira.pdf",
      "publication": "2026-05-04",
      "validFrom": "2026-05-01",
      "validTo": "",
      "checkedOn": "2026-12-17",
      "archived": false,
      "notes": "Incide por beneficiário inscrito (titular e cada dependente).",
      "applications": [
        {
          "id": "b0151260-4001-4000-8000-000000000001",
          "org": "jmu",
          "subject": "PLAS/JMU — Reserva Financeira (R$ 27,77 por beneficiário)",
          "rule": "Cobrança mensal de R$ 27,77 por beneficiário (titular e dependentes) descontada no contracheque do titular.",
          "provision": "Art. 2º",
          "from": "2026-05-01",
          "to": "",
          "impact": "Multiplica R$ 27,77 pelo total de beneficiários incluídos no card PLAS/JMU.",
          "status": "implemented",
          "evidence": "org_config(jmu).health_plan_rules.versions[].guarantorFundMonthly; healthPlanCalculations.ts"
        }
      ],
      "relations": []
    },
    {
      "issuer": "CDPLAS/JMU",
      "kind": "Ato Deliberativo",
      "number": "153",
      "year": "2026",
      "summary": "Estabelece os valores da contribuição mensal dos beneficiários do PLAS/JMU nos planos Básico e Superior (Grupos 1 a 4).",
      "source": "https://plasjmu.com.br/wp-content/uploads/2026/05/sei_stm_-_4922260_-_ato_deliberativo_153_contribuicao-mensal.pdf",
      "publication": "2026-05-04",
      "validFrom": "2026-05-01",
      "validTo": "",
      "checkedOn": "2026-12-17",
      "archived": false,
      "notes": "Art. 2º, § 1º: militar com FC/CJ paga pelo grupo/faixa de maior valor. Art. 7º, parágrafo único: adesão individual ao Plano Superior.",
      "applications": [
        {
          "id": "b0153260-4001-4000-8000-000000000001",
          "org": "jmu",
          "subject": "PLAS/JMU — Tabelas Plano Básico e Plano Superior (05/2026)",
          "rule": "Mensalidades por faixa etária, grupo de beneficiário (G1, G2, G3 e G4 Militar) e modalidade (Básico/Superior) a partir de maio de 2026.",
          "provision": "Arts. 1º a 7º",
          "from": "2026-05-01",
          "to": "",
          "impact": "Apura mensalidades individuais por grupo, modalidade e faixa etária na calculadora da JMU.",
          "status": "implemented",
          "evidence": "org_config(jmu).health_plan_rules.versions[0]; healthPlanTierHelpers.ts"
        }
      ],
      "relations": []
    }
  ]$acts$::jsonb) LOOP
    INSERT INTO public.normative_acts (document)
    SELECT v_act
    WHERE NOT EXISTS (
      SELECT 1 FROM public.normative_acts n
      WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(v_act->>'issuer'))
        AND lower(btrim(n.document->>'kind')) = lower(btrim(v_act->>'kind'))
        AND replace(btrim(n.document->>'number'), '.', '') = replace(btrim(v_act->>'number'), '.', '')
        AND n.document->>'year' = v_act->>'year'
    )
    ON CONFLICT DO NOTHING;
  END LOOP;

  SELECT id INTO v_ad153_id
  FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'cdplas/jmu'
    AND lower(btrim(document->>'kind')) = 'ato deliberativo'
    AND document->>'number' = '153'
    AND document->>'year' = '2026'
  LIMIT 1;

  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'CDPLAS/JMU',
    'kind', 'Ato Deliberativo',
    'number', '159',
    'year', '2026',
    'summary', 'Altera a linha G3 - Dependente Especial das tabelas do art. 4º do Ato Deliberativo nº 153/2026 a partir de 1º de outubro de 2026.',
    'source', 'https://plasjmu.com.br/wp-content/uploads/2026/09/SEI_5123573_Ato_Deliberativo_159-2.pdf',
    'publication', '2026-09-14',
    'validFrom', '2026-10-01',
    'validTo', '',
    'checkedOn', '2026-12-17',
    'archived', false,
    'notes', 'Fixa R$ 650,00 (19-33) e R$ 780,00 (34-43, até 39a 11m 29d) no Plano Básico; R$ 1.235,00 e R$ 1.482,00 no Plano Superior.',
    'relations', CASE WHEN v_ad153_id IS NOT NULL THEN jsonb_build_array(jsonb_build_object(
      'kind', 'amends',
      'targetId', v_ad153_id::text,
      'from', '2026-10-01',
      'provision', 'Art. 4º, alíneas a e b (linha G3 - Dependente Especial)',
      'source', 'https://plasjmu.com.br/wp-content/uploads/2026/09/SEI_5123573_Ato_Deliberativo_159-2.pdf'
    )) ELSE '[]'::jsonb END,
    'applications', jsonb_build_array(jsonb_build_object(
      'id', 'b0159260-4001-4000-8000-000000000001',
      'org', 'jmu',
      'subject', 'PLAS/JMU — Dependente Especial (10/2026)',
      'rule', 'Novos valores de contribuição mensal para G3 - Dependente Especial (19 a 39 anos) a partir de 01/10/2026.',
      'provision', 'Arts. 1º e 2º',
      'from', '2026-10-01',
      'to', '',
      'impact', 'Atualiza a tabela de Dependente Especial para competências a partir de 10/2026 mantendo histórico anterior.',
      'status', 'implemented',
      'evidence', 'org_config(jmu).health_plan_rules.versions[1]; tests/healthPlan.test.ts'
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts n
    WHERE lower(btrim(n.document->>'issuer')) = 'cdplas/jmu'
      AND lower(btrim(n.document->>'kind')) = 'ato deliberativo'
      AND n.document->>'number' = '159'
      AND n.document->>'year' = '2026'
  )
  ON CONFLICT DO NOTHING;
END
$jmu_plas$;
