-- TJSP, fase 2, entrega 2a: power_config 'JUDICIARIO_SP' e órgão 'tjsp' em preparação (coming_soon).
-- Padrões por referência e grau, transcritos da LC nº 1.217/2013, Anexos I e II (src/docs/tjsp/TABELAS_OFICIAIS.json).
-- Não são totais: GJ, parcela fixa e RETEJ entram na entrega 2b. Nenhum cálculo é habilitado. Reaplicar não muda nada.

BEGIN;

DO $tjsp_power$
DECLARE
  item record;
BEGIN
  LOCK TABLE public.power_config IN SHARE ROW EXCLUSIVE MODE;

  FOR item IN SELECT * FROM (VALUES
    ('remuneration_model', $json${
      "type": "activity_gratification",
      "base_label": "Padrão",
      "gratification_label": "Gratificação Judiciária",
      "activity_gratification_rate": 0,
      "round_base_before_gratification": true
    }$json$::jsonb),
    ('payroll_rules', $json${
      "vr_rate_on_cj1": 0,
      "month_day_divisor": 30
    }$json$::jsonb),
    ('salary_bases', $json${
      "1-CE": {"A": 972.37, "B": 986.95, "C": 1001.76, "D": 1016.78, "E": 1032.04, "F": 1047.52, "G": 1078.94, "H": 1095.13, "I": 1111.55, "J": 1128.23, "K": 1145.15, "L": 1162.33, "M": 1197.20, "N": 1215.16, "O": 1233.38, "P": 1251.88, "Q": 1270.66, "R": 1289.72},
      "2-CE": {"A": 1210.17, "B": 1228.32, "C": 1246.74, "D": 1265.44, "E": 1284.43, "F": 1303.69, "G": 1342.80, "H": 1362.94, "I": 1383.39, "J": 1404.14, "K": 1425.20, "L": 1446.58, "M": 1489.98, "N": 1512.33, "O": 1535.01, "P": 1558.04, "Q": 1581.41, "R": 1605.13},
      "3-CE": {"A": 1253.91, "B": 1272.72, "C": 1291.81, "D": 1311.18, "E": 1330.85, "F": 1350.81, "G": 1391.34, "H": 1412.21, "I": 1433.39, "J": 1454.89, "K": 1476.72, "L": 1498.87, "M": 1543.83, "N": 1566.99, "O": 1590.49, "P": 1614.35, "Q": 1638.57, "R": 1663.15},
      "4-CE": {"A": 1560.09, "B": 1583.49, "C": 1607.25, "D": 1631.36, "E": 1655.83, "F": 1680.66, "G": 1731.08, "H": 1757.05, "I": 1783.41, "J": 1810.16, "K": 1837.31, "L": 1864.87, "M": 1920.81, "N": 1949.63, "O": 1978.87, "P": 2008.55, "Q": 2038.68, "R": 2069.26},
      "5-CE": {"A": 1968.34, "B": 1997.87, "C": 2027.83, "D": 2058.25, "E": 2089.13, "F": 2120.46, "G": 2184.08, "H": 2216.84, "I": 2250.09, "J": 2283.84, "K": 2318.10, "L": 2352.87, "M": 2423.46, "N": 2459.81, "O": 2496.71, "P": 2534.16, "Q": 2572.17, "R": 2610.75},
      "7-CE": {"A": 2618.80, "B": 2658.08, "C": 2697.95, "D": 2738.42, "E": 2779.50, "F": 2821.19, "G": 2905.83, "H": 2949.41, "I": 2993.65, "J": 3038.56, "K": 3084.14, "L": 3130.40, "M": 3224.31, "N": 3272.68, "O": 3321.77, "P": 3371.59, "Q": 3422.17, "R": 3473.50},
      "8-CE": {"A": 3499.27, "B": 3551.76, "C": 3605.04, "D": 3659.12, "E": 3714.00, "F": 3769.71, "G": 3882.80, "H": 3941.05, "I": 4000.16, "J": 4060.16, "K": 4121.07, "L": 4182.88, "M": 4308.37, "N": 4372.99, "O": 4438.59, "P": 4505.17, "Q": 4572.75, "R": 4641.34},
      "8J-CE": {"A": 2624.45, "B": 2663.82, "C": 2703.77, "D": 2744.33, "E": 2785.50, "F": 2827.28, "G": 2912.10, "H": 2955.78, "I": 3000.11, "J": 3045.12, "K": 3090.79, "L": 3137.15, "M": 3231.27, "N": 3279.74, "O": 3328.93, "P": 3378.87, "Q": 3429.55, "R": 3480.99},
      "11-CE": {"A": 1350.78, "B": 1371.04, "C": 1391.61, "D": 1412.48, "E": 1433.67, "F": 1455.17, "G": 1498.87, "H": 1521.35, "I": 1544.17, "J": 1567.33, "K": 1590.84, "L": 1614.71, "M": 1663.15, "N": 1688.09, "O": 1713.42, "P": 1739.12, "Q": 1765.20, "R": 1791.68},
      "12-CE": {"A": 2697.35, "B": 2737.81, "C": 2778.88, "D": 2820.56, "E": 2862.87, "F": 2905.81, "G": 2992.99, "H": 3037.89, "I": 3083.45, "J": 3129.71, "K": 3176.65, "L": 3224.30, "M": 3321.03, "N": 3370.85, "O": 3421.41, "P": 3472.73, "Q": 3524.82, "R": 3577.69},
      "13-CE": {"A": 2778.87, "B": 2820.57, "C": 2862.86, "D": 2905.82, "E": 2949.40, "F": 2993.65, "G": 3083.46, "H": 3129.71, "I": 3176.66, "J": 3224.31, "K": 3272.67, "L": 3321.76, "M": 3421.42, "N": 3472.74, "O": 3524.83, "P": 3577.70, "Q": 3631.37, "R": 3685.84},
      "I-CC": {"1": 1482.21, "2": 1704.54},
      "II-CC": {"1": 1712.16, "2": 1968.98},
      "III-CC": {"1": 1726.61, "2": 1985.60},
      "IV-CC": {"1": 1947.37, "2": 2239.47},
      "V-CC": {"1": 2430.92, "2": 2795.56},
      "VI-CC": {"1": 2687.15, "2": 3090.23},
      "VII-CC": {"1": 3229.84, "2": 3714.32},
      "VIII-CC": {"1": 4047.16, "2": 4654.23},
      "IX-CC": {"1": 4214.04, "2": 4846.14},
      "X-CC": {"1": 4283.68, "2": 4926.23},
      "XI-CC": {"1": 4486.04, "2": 5158.94},
      "XII-CC": {"1": 4777.75, "2": 5494.41},
      "XIII-CC": {"1": 5174.58, "2": 5950.77},
      "XIV-CC": {"1": 6372.96, "2": 7328.90}
    }$json$::jsonb),
    ('adjustment_schedule', $json${
      "0": {
        "date": "2026-03-01",
        "percentage": 0,
        "label": "Mar/2026 (Resolução TJSP nº 1.014/2026)",
        "status": "promulgated",
        "vetoed": false,
        "status_source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4424&idVolume=4424&pagina=1"
      }
    }$json$::jsonb),
    ('career_catalog', $json${
      "no_function_code": "0",
      "no_function_label": "Sem função",
      "cargo_labels": {
        "1-CE": "Referência 1 (Cargos efetivos, 40 horas)",
        "2-CE": "Referência 2 (Cargos efetivos, 40 horas)",
        "3-CE": "Referência 3 (Cargos efetivos, 40 horas)",
        "4-CE": "Referência 4 (Cargos efetivos, 40 horas)",
        "5-CE": "Referência 5 (Cargos efetivos, 40 horas)",
        "7-CE": "Referência 7 (Cargos efetivos, 40 horas)",
        "8-CE": "Referência 8 (Cargos efetivos, 40 horas)",
        "8J-CE": "Referência 8 (Cargos efetivos, jornada de 30 horas)",
        "11-CE": "Referência 11 (Cargos efetivos da área da saúde)",
        "12-CE": "Referência 12 (Cargos efetivos da área da saúde)",
        "13-CE": "Referência 13 (Cargos efetivos da área da saúde)",
        "I-CC": "Referência I (Cargos em comissão)",
        "II-CC": "Referência II (Cargos em comissão)",
        "III-CC": "Referência III (Cargos em comissão)",
        "IV-CC": "Referência IV (Cargos em comissão)",
        "V-CC": "Referência V (Cargos em comissão)",
        "VI-CC": "Referência VI (Cargos em comissão)",
        "VII-CC": "Referência VII (Cargos em comissão)",
        "VIII-CC": "Referência VIII (Cargos em comissão)",
        "IX-CC": "Referência IX (Cargos em comissão)",
        "X-CC": "Referência X (Cargos em comissão)",
        "XI-CC": "Referência XI (Cargos em comissão)",
        "XII-CC": "Referência XII (Cargos em comissão)",
        "XIII-CC": "Referência XIII (Cargos em comissão)",
        "XIV-CC": "Referência XIV (Cargos em comissão)"
      }
    }$json$::jsonb),
    ('constitutional_ceiling_subcap', $json${
      "sphere": "estadual",
      "power_scope": "judiciario",
      "versions": [
        {
          "valid_from": "2026-01-01",
          "valid_to": null,
          "percentage_of_federal": 0.9025,
          "label": "Subsídio de Desembargador (90,25% do subsídio de Ministro do STF)",
          "source": "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm"
        }
      ]
    }$json$::jsonb)
  ) AS entries(config_key, config_value) LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.power_config
      WHERE power_name = 'JUDICIARIO_SP' AND config_key = item.config_key AND valid_to IS NULL
    ) THEN
      INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
      VALUES ('JUDICIARIO_SP', item.config_key, item.config_value, DATE '2026-03-01', NULL);
    END IF;
  END LOOP;
END
$tjsp_power$;

INSERT INTO public.org_config (
  org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order, configuration
)
VALUES (
  'tjsp', 'Tribunal de Justiça do Estado de São Paulo', 'TJSP', 'JUDICIARIO_SP', 'estadual', 'estadual',
  'coming_soon', 'Servidores do Tribunal de Justiça do Estado de São Paulo. Simulador em preparação.', 1010, '{}'::jsonb
)
ON CONFLICT (org_slug) DO NOTHING;

COMMIT;
