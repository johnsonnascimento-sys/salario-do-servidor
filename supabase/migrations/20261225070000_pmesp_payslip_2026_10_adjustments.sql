-- PMESP: ajustes conferidos em demonstrativo real de 10/2026 (Cabo, 4 quinquênios, sexta-parte, terço de férias e pensão de 30%).
-- 1. Encerra a P-01: a sexta-parte inclui a insalubridade. O cálculo já era assim; sai a ressalva.
-- 2. Terço de férias: sem previdência (conferido) e sem CBPM por padrão, com aviso e opção de incluir (P-06).
-- 3. Pensão por percentual: base depois de previdência e CBPM, sem abater o IRRF; a parte sobre as férias reduz o IRRF do mês.
-- 4. Quinquênio, sexta-parte, CBPM e pensão por percentual são truncados em centavos, como em 01/2026 e 10/2026.
-- NÃO altera abate_teto_activation. Reaplicar não muda nada nem desfaz edição posterior.

BEGIN;

UPDATE public.power_config
SET config_value = jsonb_set(jsonb_set(
      (config_value #- '{service_time,versions,0,sixth_includes_hazard_pending}')
        || jsonb_build_object('cents_truncation', $truncation${"rubrics": ["quinquenio", "sexta_parte", "cbpm", "pensao_alimenticia"]}$truncation$::jsonb),
      '{vacation,versions,0}', (config_value#>'{vacation,versions,0}') || $vacation_payslip${"medical_default_included": false, "pension_checked": true}$vacation_payslip$::jsonb),
      '{alimony,versions,0}', (config_value#>'{alimony,versions,0}') || $alimony_payslip${"included_default": {"irrf": false, "cbpm": true}, "vacation_reduces_monthly_tax": true}$alimony_payslip$::jsonb)
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND config_value#>'{vacation,versions,0}' IS NOT NULL AND config_value#>'{alimony,versions,0}' IS NOT NULL
  AND NOT config_value ? 'cents_truncation';

-- Vínculos: só os que ainda têm o texto anterior.
WITH patches AS (
  SELECT item->>'id' AS id, item->>'old' AS old_impact, item - 'id' - 'old' AS patch FROM jsonb_array_elements($json$[
  {
    "id": "92181d08-e56b-5562-ab0d-8c3aa7647349",
    "old": "Bases do quinquênio e da sexta-parte.",
    "status": "implemented",
    "rule": "Quinquênio de 5% sobre padrão, RETP e pro labore; sexta-parte sobre essas parcelas, o quinquênio e a insalubridade",
    "impact": "Bases do quinquênio e da sexta-parte. O art. 3º, III, não cita a insalubridade, mas o demonstrativo de 10/2026 paga a sexta-parte sobre ela (código 010.009). A tela permite retirar.",
    "evidence": "src/services/agency/engine/modules/militaryServiceTime.ts; tests/pmSpHolerite.test.ts"
  },
  {
    "id": "5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c4002",
    "old": "CBPM de 2% sobre o terço de quem contribui, com opção de retirar. A previdência fica fora pela LC nº 1.013/2007. A prática da folha continua a conferir (P-06).",
    "impact": "O art. 8º prevê a CBPM de 2% sobre o terço, mas o demonstrativo de 10/2026 veio sem ela e sem previdência. A simulação começa sem o desconto, com aviso e opção de incluir (P-06).",
    "evidence": "src/services/agency/engine/modules/militaryVacation.ts; tests/pmSpHolerite.test.ts; tests/pmSpFase2.test.ts"
  },
  {
    "id": "dcde0850-38da-5def-bc08-e3be80b0d9b8",
    "old": "Desconto de assistência médica de 2%, sem representações de qualquer natureza na base. Vale na folha mensal, no 13º e no terço.",
    "impact": "Desconto de assistência médica de 2%, sem representações de qualquer natureza na base. Vale na folha mensal e no 13º; no terço de férias, só por opção."
  },
  {
    "id": "8ffdd3ba-152e-5ae5-9a17-dbe758a0c8bd",
    "old": "O valor informado entra nas deduções legais do IRRF mensal só quando há título. Sem resposta, não deduz e o líquido fica não definitivo. O desconto simplificado continua aplicado quando é maior. A pensão sobre 13º e férias não é calculada.",
    "impact": "Entra nas deduções legais do IRRF mensal só quando há título. Sem resposta, não deduz e o líquido fica não definitivo. O desconto simplificado continua aplicado quando é maior. Por percentual, alcança 13º e férias; a parte sobre as férias reduz o IRRF do mês, como no demonstrativo de 10/2026.",
    "evidence": "src/services/agency/engine/modules/militaryAlimonyMonth.ts; tests/pmSpHolerite.test.ts"
  }
]$json$::jsonb) AS item
), targets AS (
  SELECT act.id AS act_id, jsonb_agg(CASE WHEN patches.id IS NOT NULL THEN item || patches.patch ELSE item END ORDER BY position) AS applications
  FROM public.normative_acts AS act
  CROSS JOIN LATERAL jsonb_array_elements(act.document->'applications') WITH ORDINALITY AS list(item, position)
  LEFT JOIN patches ON patches.id = item->>'id' AND patches.old_impact = item->>'impact'
  GROUP BY act.id
)
UPDATE public.normative_acts AS act
SET document = act.document || jsonb_build_object('applications', targets.applications, 'checkedOn', '2026-12-25'),
    revision = act.revision + 1, updated_at = now()
FROM targets
WHERE targets.act_id = act.id AND targets.applications IS DISTINCT FROM act.document->'applications';

COMMIT;
