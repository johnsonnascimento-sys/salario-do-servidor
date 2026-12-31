-- Registra org_capabilities.healthAssistance para os 8 órgãos ativos/beta do PJU e MPU.
-- pju-geral permanece sem o campo (exibe "Varia por tribunal" no comparador).

UPDATE org_config
SET configuration = jsonb_set(
  jsonb_set(
    configuration,
    '{org_capabilities}',
    COALESCE(configuration->'org_capabilities', '{}'::jsonb),
    true
  ),
  '{org_capabilities,healthAssistance}',
  '{"hasSelfManagement": true, "selfManagementName": "PLAS/JMU", "hasHealthAllowance": false}'::jsonb,
  true
)
WHERE org_slug = 'jmu';

UPDATE org_config
SET configuration = jsonb_set(
  jsonb_set(
    configuration,
    '{org_capabilities}',
    COALESCE(configuration->'org_capabilities', '{}'::jsonb),
    true
  ),
  '{org_capabilities,healthAssistance}',
  '{"hasSelfManagement": false, "hasHealthAllowance": true, "note": "Alguns TRFs também oferecem autogestão local"}'::jsonb,
  true
)
WHERE org_slug = 'cjf';

UPDATE org_config
SET configuration = jsonb_set(
  jsonb_set(
    configuration,
    '{org_capabilities}',
    COALESCE(configuration->'org_capabilities', '{}'::jsonb),
    true
  ),
  '{org_capabilities,healthAssistance}',
  '{"hasSelfManagement": true, "selfManagementName": "TST-Saúde", "hasHealthAllowance": true, "note": "TST-Saúde no TST; nos TRTs, auxílio-saúde e/ou autogestão local"}'::jsonb,
  true
)
WHERE org_slug = 'tst';

UPDATE org_config
SET configuration = jsonb_set(
  jsonb_set(
    configuration,
    '{org_capabilities}',
    COALESCE(configuration->'org_capabilities', '{}'::jsonb),
    true
  ),
  '{org_capabilities,healthAssistance}',
  '{"hasSelfManagement": false, "hasHealthAllowance": true, "note": "Alguns TREs também oferecem plano/autogestão local"}'::jsonb,
  true
)
WHERE org_slug = 'tse';

UPDATE org_config
SET configuration = jsonb_set(
  jsonb_set(
    configuration,
    '{org_capabilities}',
    COALESCE(configuration->'org_capabilities', '{}'::jsonb),
    true
  ),
  '{org_capabilities,healthAssistance}',
  '{"hasSelfManagement": true, "selfManagementName": "Pró-Saúde", "hasHealthAllowance": true}'::jsonb,
  true
)
WHERE org_slug = 'tjdft';

UPDATE org_config
SET configuration = jsonb_set(
  jsonb_set(
    configuration,
    '{org_capabilities}',
    COALESCE(configuration->'org_capabilities', '{}'::jsonb),
    true
  ),
  '{org_capabilities,healthAssistance}',
  '{"hasSelfManagement": true, "selfManagementName": "Pró-Ser", "hasHealthAllowance": true}'::jsonb,
  true
)
WHERE org_slug = 'stj';

UPDATE org_config
SET configuration = jsonb_set(
  jsonb_set(
    configuration,
    '{org_capabilities}',
    COALESCE(configuration->'org_capabilities', '{}'::jsonb),
    true
  ),
  '{org_capabilities,healthAssistance}',
  '{"hasSelfManagement": true, "selfManagementName": "STF-Med", "hasHealthAllowance": true}'::jsonb,
  true
)
WHERE org_slug = 'stf';

UPDATE org_config
SET configuration = jsonb_set(
  jsonb_set(
    configuration,
    '{org_capabilities}',
    COALESCE(configuration->'org_capabilities', '{}'::jsonb),
    true
  ),
  '{org_capabilities,healthAssistance}',
  '{"hasSelfManagement": true, "selfManagementName": "Plan-Assiste", "hasHealthAllowance": false}'::jsonb,
  true
)
WHERE org_slug = 'mpu';
