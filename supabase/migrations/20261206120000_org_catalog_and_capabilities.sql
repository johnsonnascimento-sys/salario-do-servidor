-- Onda 3: Metadados de catálogo público leve em org_config, view public_org_catalog
-- e backfill idempotente de org_capabilities para JMU e CJF.
-- Preserva integralmente todas as configurações e históricos existentes.

ALTER TABLE public.org_config
  ADD COLUMN IF NOT EXISTS sphere text NOT NULL DEFAULT 'federal',
  ADD COLUMN IF NOT EXISTS branch text NOT NULL DEFAULT 'pju',
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS short_name text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 1000;

DO $constraints$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'org_config_sphere_check'
      AND conrelid = 'public.org_config'::regclass
  ) THEN
    ALTER TABLE public.org_config
      ADD CONSTRAINT org_config_sphere_check
      CHECK (sphere IN ('federal', 'estadual', 'distrital', 'municipal'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'org_config_branch_check'
      AND conrelid = 'public.org_config'::regclass
  ) THEN
    ALTER TABLE public.org_config
      ADD CONSTRAINT org_config_branch_check
      CHECK (length(trim(branch)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'org_config_status_check'
      AND conrelid = 'public.org_config'::regclass
  ) THEN
    ALTER TABLE public.org_config
      ADD CONSTRAINT org_config_status_check
      CHECK (status IN ('active', 'beta', 'coming_soon'));
  END IF;
END
$constraints$;

CREATE INDEX IF NOT EXISTS idx_org_config_catalog_order
  ON public.org_config (sphere, branch, status, display_order, org_name);

DO $backfill$
DECLARE
  jmu_capabilities jsonb := '{
    "dailies": {
      "embarkationMode": "selector",
      "defaultAssistedAuthority": "ministro_stm",
      "assistedAuthorities": [
        { "id": "ministro_stm", "label": "Ministro do STM" },
        { "id": "juiz_federal", "label": "Juiz Federal da JMU / Substituto" }
      ]
    },
    "overtime": {
      "defaultWeeklyHours": 35,
      "defaultDivisor": 175,
      "monthlyHourCap": 30,
      "recessMonthlyHourCap": 50,
      "normBadgePrefix": "Res. STM Nº 374/2025",
      "formulaLabel": "Res. STM 374/2025, art. 7º: (Jornada ÷ 6) × 30",
      "helpNormReference": "art. 7º da Resolução STM nº 374/2025",
      "nightOvertimeNormReference": "art. 10 do Ato Normativo STM nº 683/2023, com redação dada pelo Ato Normativo nº 737/2024",
      "gaactaIncompatibilityReference": "Res. STM nº 397/2026, art. 6º",
      "customWeeklyHoursLabel": "Outra jornada personalizada (art. 7º, § 2º)..."
    },
    "nightShiftHelp": {
      "normProfile": "stm",
      "commissionBlockTitle": "Vedado para titular de FC ou CJ",
      "commissionBlockMessage": "Não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada."
    },
    "transportIndemnity": {
      "allowCommissionedAdHoc": true,
      "eligibilityHelpText": "Destinada ao Oficial de Justiça Avaliador Federal ou servidor designado ad hoc. Exclua afastamentos e demais impedimentos, inclusive dias incompatíveis com diárias.",
      "adHocConfirmationReason": "Confirme a designação ad hoc e a atestação da diligência na JMU."
    },
    "specialCompensation": {
      "gaactaAvailable": true,
      "localCompensatoryLeaveId": "lotacao_bage",
      "historicalLicenseTitle": "Licença compensatória — cumulação de acervo (Resolução STM nº 376/2025)",
      "historicalLicenseToggleLabel": "Incluir licença por cumulação de acervo",
      "historicalLicenseStart": "2025-07",
      "historicalLicenseEnd": "2026-06",
      "gaactaStart": "2026-06",
      "normativeProfile": "stm",
      "historicalStartWarning": "A Licença Compensatória da Resolução STM nº 376/2025 tem efeitos a partir de julho de 2025.",
      "historicalEndWarning": "Esta competência é posterior ao período da licença por cumulação de acervo (Resolução nº 376/2025). A GAACTA tem efeitos financeiros a partir de junho de 2026.",
      "gaactaBeforeStartWarning": "A GAACTA tem efeitos financeiros na JMU a partir de junho de 2026."
    },
    "occupationalPay": {
      "usesCjfCommissionReference": false,
      "insalubridadeNormBadge": "Lei nº 8.270/1991, art. 12",
      "dangerPayNormativeProfile": "generic"
    },
    "gecc": {
      "normativeProfile": "stm",
      "normBadge": "ATN STM nº 31/2011, alterado pelo ATN STM nº 37/2013"
    },
    "benefits": {
      "normativeProfile": "stm",
      "showPjuJointOrdinances": true,
      "proportionalFoodLabelTag": "STM"
    },
    "personalAdvantages": {
      "atsHelpVariant": "jmu-cjf"
    },
    "abateTeto": {
      "allowSubstitutionEstimate": true
    }
  }'::jsonb;

  cjf_capabilities jsonb := '{
    "dailies": {
      "embarkationMode": "segments",
      "defaultAssistedAuthority": "desembargador_trf",
      "assistedAuthorities": [
        { "id": "desembargador_trf", "label": "Desembargador Federal / Membro de TRF" },
        { "id": "juiz_federal", "label": "Juiz Federal / Substituto" },
        { "id": "ministro_cjf", "label": "Ministro / Membro do CJF" }
      ]
    },
    "overtime": {
      "defaultWeeklyHours": 40,
      "defaultDivisor": 200,
      "monthlyHourCap": 44,
      "normBadgePrefix": "Res. CJF Nº 4/2008",
      "formulaLabel": "Res. CJF 4/2008, art. 46: (Jornada ÷ 6) × 30",
      "helpNormReference": "art. 46 da Resolução CJF nº 4/2008",
      "nightOvertimeNormReference": "art. 51, caput, §§ 1º e 2º, da Resolução CJF nº 4/2008",
      "gaactaIncompatibilityReference": "Res. STM nº 397/2026, art. 6º",
      "customWeeklyHoursLabel": "Outra jornada personalizada..."
    },
    "nightShiftHelp": {
      "normProfile": "cjf",
      "commissionBlockTitle": "Vedado para titular de FC ou CJ (Art. 52 da Resolução CJF nº 4/2008)",
      "commissionBlockMessage": "Na Justiça Federal, não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada. O cálculo continua liberado para fins de simulação."
    },
    "transportIndemnity": {
      "allowCommissionedAdHoc": false,
      "eligibilityHelpText": "Destinada ao Analista Judiciário, Área Judiciária, especialidade Oficial de Justiça Avaliador Federal. Exclua férias, licenças, afastamentos e dias usados no cálculo de diárias. É vedado o uso de veículo oficial ou suprimento de fundos para a finalidade.",
      "adHocConfirmationReason": "Confirme a designação ad hoc e a atestação da diligência."
    },
    "specialCompensation": {
      "gaactaAvailable": true,
      "historicalLicenseTitle": "Licença compensatória — regime histórico",
      "historicalLicenseToggleLabel": "Incluir licença compensatória histórica",
      "historicalLicenseStart": "2026-01",
      "historicalLicenseEnd": "2026-06",
      "gaactaStart": "2026-06",
      "normativeProfile": "cjf",
      "historicalStartWarning": "O regime histórico de licença compensatória do CJF tem efeitos a partir de janeiro de 2026.",
      "historicalEndWarning": "Esta competência é posterior ao período do regime histórico de licença compensatória do CJF. A GAACTA tem efeitos financeiros a partir de junho de 2026."
    },
    "occupationalPay": {
      "usesCjfCommissionReference": true,
      "insalubridadeNormBadge": "Resolução CJF nº 4/2008, art. 37",
      "dangerPayNormativeProfile": "cjf"
    },
    "gecc": {
      "normativeProfile": "cjf",
      "normBadge": "Resolução CJF nº 835/2023"
    },
    "benefits": {
      "normativeProfile": "cjf",
      "showPjuJointOrdinances": true,
      "proportionalFoodLabelTag": "PJU"
    },
    "personalAdvantages": {
      "atsHelpVariant": "jmu-cjf"
    },
    "abateTeto": {
      "allowSubstitutionEstimate": false
    }
  }'::jsonb;
BEGIN
  UPDATE public.org_config
  SET
    sphere = 'federal',
    branch = 'pju',
    status = 'active',
    short_name = COALESCE(NULLIF(trim(short_name), ''), 'JMU'),
    description = COALESCE(
      NULLIF(trim(description), ''),
      'Simulador completo para servidores da Justiça Militar da União (STM e Auditorias)'
    ),
    display_order = CASE WHEN display_order = 1000 THEN 10 ELSE display_order END,
    configuration = jsonb_set(
      COALESCE(configuration, '{}'::jsonb),
      '{org_capabilities}',
      jmu_capabilities || COALESCE(configuration->'org_capabilities', '{}'::jsonb),
      true
    )
  WHERE org_slug = 'jmu';

  UPDATE public.org_config
  SET
    sphere = 'federal',
    branch = 'pju',
    status = 'active',
    short_name = COALESCE(NULLIF(trim(short_name), ''), 'CJF / TRFs'),
    description = COALESCE(
      NULLIF(trim(description), ''),
      'Simulador completo para servidores do Conselho da Justiça Federal e TRFs'
    ),
    display_order = CASE WHEN display_order = 1000 THEN 20 ELSE display_order END,
    configuration = jsonb_set(
      COALESCE(configuration, '{}'::jsonb),
      '{org_capabilities}',
      cjf_capabilities || COALESCE(configuration->'org_capabilities', '{}'::jsonb),
      true
    )
  WHERE org_slug = 'cjf';

  UPDATE public.org_config
  SET
    short_name = upper(org_slug),
    branch = COALESCE(NULLIF(trim(lower(branch)), ''), lower(power_name))
  WHERE short_name IS NULL OR trim(short_name) = '';
END
$backfill$;

-- View pública leve para a Home: expõe exclusivamente metadados de catálogo,
-- sem trafegar a coluna JSONB configuration.
CREATE OR REPLACE VIEW public.public_org_catalog
WITH (security_invoker = true) AS
SELECT
  org_slug,
  org_name,
  COALESCE(NULLIF(trim(short_name), ''), upper(org_slug)) AS short_name,
  power_name,
  sphere,
  branch,
  status,
  description,
  display_order
FROM public.org_config
ORDER BY
  CASE status
    WHEN 'active' THEN 0
    WHEN 'beta' THEN 1
    ELSE 2
  END,
  display_order ASC,
  org_name ASC;

REVOKE ALL ON public.public_org_catalog FROM PUBLIC;
GRANT SELECT ON public.public_org_catalog TO anon, authenticated;
