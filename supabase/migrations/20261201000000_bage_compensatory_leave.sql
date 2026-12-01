-- Resolução STM 366/2025, arts. 6º III, 7º, 8º e 12.
-- Regra própria de aquisição. Conversão sem IR/PSS conforme orientação do responsável em 01/12/2026.
-- Versões de efeitos ficam no JSON, preservando eventual histórico anterior.
DO $migration$
DECLARE
  candidate jsonb := '{"versions":[{"id":"lotacao_bage","label":"Lotação e residência em Bagé — Resolução STM nº 366/2025","validFrom":"2025-01","validTo":null,"acquisitionDays":4,"maxDaysPerMonth":7,"conversionStatus":"confirmed","incidences":{"ir":false,"pss":false},"conversionDivisor":"payroll","reference":"Resolução STM nº 366/2025, arts. 6º, III e §§ 1º a 3º, 7º, 8º e 12. BJM nº 3 de 24/01/2025, p. 153-157; SEI 4137898, CRC 5E68272A. Efeitos financeiros desde 01/01/2025. Conversão: divisor mensal da folha, sem IR/PSS, conforme orientação do responsável em 01/12/2026 (arts. 8º, § 6º, e 10)."}]}';
BEGIN
  IF EXISTS (SELECT 1 FROM public.org_config WHERE org_slug IN ('jmu','stm')
      AND configuration ? 'compensatory_leave_rules'
      AND configuration->'compensatory_leave_rules' IS DISTINCT FROM candidate) THEN
    RAISE EXCEPTION 'Há regras locais de licença compensatória diferentes; revisar antes de mesclar';
  END IF;
  UPDATE public.org_config SET configuration = jsonb_set(
    COALESCE(configuration,'{}'::jsonb), '{compensatory_leave_rules}', candidate, true)
    WHERE org_slug IN ('jmu','stm') AND NOT (configuration ? 'compensatory_leave_rules');
END
$migration$;
