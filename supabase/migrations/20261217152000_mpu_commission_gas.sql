-- GAS de segurança e de pesquisa para os vínculos comissionados abrangidos.
-- Lei 13.316/2016, art. 17, § 3º; Portaria PGR/MPU 61/2016, arts. 10 e 11, § 5º.
DO $commission_gas$
DECLARE
  gas_rule jsonb := '{
    "source": "Portaria PGR/MPU nº 61/2016, arts. 10, § 5º, e 11, § 5º",
    "references": [
      { "functions": ["cc1", "cc2", "cc3", "cc4", "cc5", "cc6", "cc7"], "cargo": "analista", "padrao": "A1" },
      { "functions": ["fc1", "fc2", "fc3"], "cargo": "tecnico", "padrao": "A1" }
    ]
  }';
  application jsonb := '{
    "id": "a1331600-0001-4000-8000-000000000026",
    "org": "mpu",
    "subject": "GAS para servidor efetivo de outro órgão ou exclusivamente comissionado",
    "rule": "Sob designação formal, incidem 35% (segurança institucional) ou 25% (pesquisa e análise) sobre o vencimento básico inicial de Analista (CC) ou de Técnico (FC).",
    "from": "2025-02-01",
    "to": "",
    "impact": "Apura a GAS concedida para o CC ou a FC informados, separadamente da retribuição comissionada.",
    "status": "implemented",
    "evidence": "power_config(MPU).commission_rules.gas; commissionGas.ts; baseCalculations.ts; tests/commissionEngine.test.ts"
  }';
  act public.normative_acts%ROWTYPE;
  provision text;
BEGIN
  UPDATE public.power_config
  SET config_value = jsonb_set(config_value, '{gas}', gas_rule)
  WHERE power_name = 'MPU' AND config_key = 'commission_rules'
    AND valid_to IS NULL AND NOT config_value ? 'gas';

  FOR act IN SELECT * FROM public.normative_acts
    WHERE (document->>'issuer' = 'União' AND document->>'number' = '13.316' AND document->>'year' = '2016')
       OR (lower(document->>'issuer') = 'pgr/mpu' AND document->>'number' = '61' AND document->>'year' = '2016')
    FOR UPDATE
  LOOP
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(act.document->'applications', '[]'::jsonb)) item
      WHERE item->>'id' = application->>'id') THEN CONTINUE; END IF;
    provision := CASE WHEN act.document->>'number' = '13.316' THEN 'Art. 17, §§ 2º e 3º'
      ELSE 'Arts. 10, § 5º, e 11, § 5º' END;
    UPDATE public.normative_acts
    SET document = jsonb_set(document, '{applications}', coalesce(document->'applications', '[]'::jsonb) ||
          jsonb_build_array(application || jsonb_build_object('provision', provision))),
        revision = revision + 1, updated_at = now()
    WHERE id = act.id;
  END LOOP;
END
$commission_gas$;
