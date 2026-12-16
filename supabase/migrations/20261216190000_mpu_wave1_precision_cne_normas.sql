-- Onda 1 MPU: precisão de centavos (arredondamento VB -> GAMPU e tabela nominal FC/CC/CNE da Lei nº 15.373/2026),
-- inclusão de CNE, atualização de capabilities de hora extra (Portaria PGR/MPU nº 707/2006) e catálogo /admin/normas.

BEGIN;

-- 1. Atualiza power_config do MPU:
--    - remuneration_model.round_base_before_gratification = true
--    - salary_bases.funcoes.cne (base Fev/2025: 11888.74)
--    - salary_bases.funcoes_by_period['1'] (valores exatos de Jul/2026 pela Lei nº 15.373/2026)
UPDATE public.power_config
SET config_value = jsonb_set(
      coalesce(config_value, '{}'::jsonb),
      '{round_base_before_gratification}',
      'true'::jsonb,
      true
    ),
    updated_at = now()
WHERE power_name = 'MPU'
  AND config_key = 'remuneration_model'
  AND valid_to IS NULL
  AND coalesce(config_value->'round_base_before_gratification', 'false'::jsonb) IS DISTINCT FROM 'true'::jsonb;

UPDATE public.power_config
SET config_value = jsonb_set(
      jsonb_set(
        coalesce(config_value, '{}'::jsonb),
        '{funcoes,cne}',
        '11888.74'::jsonb,
        true
      ),
      '{funcoes_by_period}',
      coalesce(config_value->'funcoes_by_period', '{}'::jsonb) || jsonb_build_object(
        '1',
        '{
          "fc1": 1312.57,
          "fc2": 1526.19,
          "fc3": 2176.91,
          "cc1": 2898.07,
          "cc2": 4153.94,
          "cc3": 4589.90,
          "cc4": 7715.50,
          "cc5": 9528.81,
          "cc6": 10832.33,
          "cc7": 12228.40,
          "cne": 12839.84
        }'::jsonb
      ),
      true
    ),
    updated_at = now()
WHERE power_name = 'MPU'
  AND config_key = 'salary_bases'
  AND valid_to IS NULL;

-- 2. Atualiza org_config('mpu').org_capabilities.overtime com referência à Portaria PGR/MPU nº 707/2006.
UPDATE public.org_config
SET configuration = jsonb_set(
      coalesce(configuration, '{}'::jsonb),
      '{org_capabilities,overtime}',
      coalesce(configuration #> '{org_capabilities,overtime}', '{}'::jsonb) || '{
        "normBadgePrefix": "Portaria PGR/MPU nº 707/2006 · Lei nº 8.112/1990",
        "capNoticeRegular": "nos limites regulamentares de 2h/dia, 44h/mês e 220h/ano (Portaria PGR/MPU nº 707/2006)",
        "helpNormReference": "Portaria PGR/MPU nº 707/2006 e art. 73 da Lei nº 8.112/1990"
      }'::jsonb,
      true
    )
WHERE org_slug = 'mpu'
  AND power_name = 'MPU';

-- 3. Atualiza ficha da Portaria PGR/MPU nº 30/2026 (citar sucessão pelas Portarias nº 32 e nº 33/2026 e diferenças fev-abr/2026)
--    e insere fichas regulamentares faltantes da Onda 1 em normative_acts de forma idempotente.
DO $mpu_wave1_acts$
DECLARE
  act jsonb;
  current_act public.normative_acts%ROWTYPE;
BEGIN
  SELECT * INTO current_act
  FROM public.normative_acts
  WHERE document->>'issuer' = 'PGR/MPU'
    AND document->>'kind' = 'Portaria'
    AND document->>'number' = '30'
    AND document->>'year' = '2026'
  FOR UPDATE;

  IF FOUND AND coalesce(current_act.document->>'notes', '') NOT LIKE '%33/2026%' THEN
    UPDATE public.normative_acts
    SET document = jsonb_set(
          jsonb_set(
            current_act.document,
            '{notes}',
            to_jsonb('Portarias PGR/MPU nº 30/2026 e nº 32/2026 (alimentação: R$ 1.860,51); Portarias PGR/MPU nº 31/2026 e nº 33/2026 (pré-escolar: R$ 1.288,47). Vigência prospectiva das revogadoras em 01/05/2026 com reconhecimento administrativo das diferenças de 06/02 a 30/04/2026.'::text)
          ),
          '{checkedOn}',
          '"2026-12-16"'::jsonb
        ),
        revision = revision + 1,
        updated_at = now()
    WHERE id = current_act.id;
  END IF;

  FOR act IN SELECT value FROM jsonb_array_elements($acts$[
    {
      "issuer": "União",
      "kind": "Lei",
      "number": "14.591",
      "year": "2023",
      "summary": "Altera a Lei nº 13.316/2016 para exigir curso superior em nível de graduação para ingresso no cargo de Técnico do MPU e do CNMP, convertendo o AQ de graduação em VPNI.",
      "source": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14591.htm",
      "publication": "2023-05-26",
      "validFrom": "2023-05-26",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Exigência de nível superior mantida pelo STF ao julgar improcedente a ADI 7710 (maio/2025). O AQ de 5% por curso superior foi convertido em VPNI para Técnicos antigos e absorvido ao obter pós-graduação.",
      "applications": [
        {
          "id": "a1459100-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Adicional de Qualificação",
          "rule": "Exigência de graduação para Técnico e restrição do AQ de graduação (5%) aos Técnicos antigos",
          "provision": "Art. 1º (altera Lei nº 13.316/2016, art. 7º, II)",
          "from": "2025-02-01",
          "to": "",
          "impact": "Mantém o AQ de graduação (5%) restrito ao cargo de Técnico e orienta a conversão em VPNI na ajuda da calculadora.",
          "status": "implemented",
          "evidence": "src/services/config/orgCapabilities.ts (isAqTitleAllowedForCareer); src/components/Calculator/DynamicPayrollAQSection.tsx"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "32",
      "year": "2019",
      "summary": "Regulamenta o exercício e a substituição de cargos em comissão (CC-1 a CC-7 e CNE) e funções de confiança (FC-1 a FC-3) no âmbito do MPU.",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2019-08-30",
      "validFrom": "2019-08-30",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Arts. 12 e 13: nos primeiros 30 dias ininterruptos o substituto acumula atribuições e recebe a retribuição mais vantajosa proporcional aos dias; após 30 dias, exerce exclusivamente o cargo ou função substituído.",
      "applications": [
        {
          "id": "a0003219-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Substituição de função",
          "rule": "Regras de exercício e substituição de FC-1..FC-3, CC-1..CC-7 e CNE",
          "provision": "Arts. 1º a 13",
          "from": "2025-02-01",
          "to": "",
          "impact": "Orienta o card de substituição de função no MPU e referencia a tabela completa de FC/CC/CNE.",
          "status": "implemented",
          "evidence": "src/components/Calculator/presetInstanceHelp.tsx; power_config(MPU).salary_bases"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "61",
      "year": "2016",
      "summary": "Regulamenta a Gratificação de Atividade de Segurança (GAS) no âmbito do Ministério Público da União.",
      "source": "https://biblioteca.mpf.mp.br/server/api/core/bitstreams/ab71c2c9-fadb-4bb5-a336-52f542ed869f/content",
      "publication": "2016-07-22",
      "validFrom": "2016-07-22",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Detalha a GAS de 35% para segurança institucional (sujeita a TAF pela Portaria nº 104/2022) e a GAS de 25% para pesquisa e análise de informações (art. 11).",
      "applications": [
        {
          "id": "a0006116-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "GAS — Segurança e Pesquisa",
          "rule": "Percentuais de 35% (segurança institucional) e 25% (pesquisa e análise) sobre o vencimento básico",
          "provision": "Arts. 1º e 11",
          "from": "2025-02-01",
          "to": "",
          "impact": "Alimenta as duas modalidades de GAS selecionáveis no simulador do MPU/CNMP.",
          "status": "implemented",
          "evidence": "power_config(MPU).gratification_percentages.gas + specific_gratification_rates.gas_pesquisa"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "90",
      "year": "2019",
      "summary": "Regulamenta a concessão da Gratificação de Perícia (35% sobre o vencimento básico) aos Analistas do MPU.",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2019-09-13",
      "validFrom": "2019-09-13",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Privativa de Analista do MPU; vedada a Técnicos, comissionados sem vínculo e durante férias ou licenças; incompatível com hora extra, GAS e Projeto.",
      "applications": [
        {
          "id": "a0009019-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Gratificação de Perícia",
          "rule": "Restrição da Gratificação de Perícia (35% do VB) ao cargo de Analista do MPU",
          "provision": "Arts. 1º a 11",
          "from": "2025-02-01",
          "to": "",
          "impact": "Oculta e bloqueia a Gratificação de Perícia quando o cargo selecionado é Técnico do MPU.",
          "status": "implemented",
          "evidence": "src/services/config/orgCapabilities.ts (isSpecificGratificationAllowedForCareer); baseCalculations.ts; GratificationCard.tsx"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "346",
      "year": "2025",
      "summary": "Regulamenta a Gratificação de Projeto (35% sobre o vencimento básico) para projetos de Especial Interesse da Administração no MPU.",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2025-06-05",
      "validFrom": "2025-06-05",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Art. 15: incompatível com hora extra, Perícia, GAS e GECC sobre o mesmo projeto; vedada em férias e licenças.",
      "applications": [
        {
          "id": "a0346250-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Gratificação de Projeto",
          "rule": "Percentual de 35% sobre o VB e vedações de acumulação com hora extra, Perícia e GAS",
          "provision": "Arts. 1º a 15",
          "from": "2025-06-05",
          "to": "",
          "impact": "Habilita a opção Gratificação de Projeto (35%) com alerta de vedação com hora extra e orientação sobre férias/licenças.",
          "status": "implemented",
          "evidence": "power_config(MPU).gratification_percentages.projeto; GratificationCard.tsx; OvertimeCard.tsx"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "47",
      "year": "2026",
      "summary": "Altera a Portaria PGR/MPU nº 346/2025 para autorizar, excepcionalmente, o pagamento mensal da Gratificação de Projeto em sistemas estruturantes nacionais de TI.",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2026-05-07",
      "validFrom": "2026-05-07",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Acrescentou o art. 12-A (pagamento mensal condicionado à previsão no TAP e comprovação quadrimestral de entregas) e art. 19-A.",
      "applications": [
        {
          "id": "a0004726-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Gratificação de Projeto",
          "rule": "Pagamento mensal excepcional em sistemas estruturantes nacionais de TI",
          "provision": "Art. 12-A",
          "from": "2026-05-07",
          "to": "",
          "impact": "Referenciada na ajuda do card e na documentação canônica do módulo.",
          "status": "implemented",
          "evidence": "src/components/Calculator/DynamicPayrollRemunerationSection.tsx; src/docs/regras/GAE_GAS.md"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "707",
      "year": "2006",
      "summary": "Regulamenta a jornada de trabalho, controle de frequência, banco de horas e serviço extraordinário dos servidores do Ministério Público da União.",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2006-12-20",
      "validFrom": "2006-12-20",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Divisor 200 (40h semanais), teto de 10h diárias e limites de hora extra de 2h/dia, 44h/mês e 220h/ano (afastados no período eleitoral).",
      "applications": [
        {
          "id": "a0707060-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Serviço extraordinário (HE)",
          "rule": "Jornada de 40h semanais (divisor 200) e limites de 2h/dia, 44h/mês e 220h/ano",
          "provision": "Disposições de jornada e serviço extraordinário",
          "from": "2025-02-01",
          "to": "",
          "impact": "Configura divisor 200, limite mensal de 44h e avisos regulamentares do card de Horas Extras no MPU.",
          "status": "implemented",
          "evidence": "org_config(mpu).org_capabilities.overtime; power_config(MPU).payroll_rules.overtime_month_hours"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "33",
      "year": "2026",
      "summary": "Revoga a Portaria PGR/MPU nº 31/2026 e fixa o valor de referência da assistência pré-escolar (R$ 1.288,47) exclusivamente para os servidores do MPU.",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2026-04-07",
      "validFrom": "2026-05-01",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Texto integral não localizado nos repositórios públicos consultados em 16/12/2026; valor de R$ 1.288,47 e vigência prospectiva confirmados por ementário e cobertura sindical.",
      "applications": [
        {
          "id": "a0003326-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Assistência pré-escolar",
          "rule": "Valor de referência de R$ 1.288,47 por dependente para servidores (texto integral a conferir)",
          "provision": "Ementa e art. 1º (a confirmar na íntegra)",
          "from": "2026-05-01",
          "to": "",
          "impact": "Valor de R$ 1.288,47 ativo desde 02/2026; pendente conferência do texto integral para confirmar cota-parte e limite etário no MPU.",
          "status": "review",
          "evidence": "power_config(MPU).benefits.auxilio_preescolar['2026_fev06']"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "93",
      "year": "2022",
      "summary": "Substitui a Portaria PGR/MPU nº 350/2010 e regulamenta a concessão do Auxílio-Transporte no âmbito do Ministério Público da União.",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2022-06-29",
      "validFrom": "2022-06-29",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Texto integral não localizado nos repositórios públicos consultados em 16/12/2026; mantém-se a fórmula tradicional de cota-parte de 6% sobre o VB proporcional a 22 dias até conferência direta na SGP.",
      "applications": [
        {
          "id": "a0009322-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Auxílio-transporte",
          "rule": "Regulamentação vigente do auxílio-transporte no MPU (texto integral a conferir)",
          "provision": "Texto integral a confirmar na SGP do ramo",
          "from": "2025-02-01",
          "to": "",
          "impact": "Referenciada na ajuda do benefício; mantém cota-parte de 6% sobre o VB proporcional a 22 dias.",
          "status": "review",
          "evidence": "src/components/Calculator/BenefitHelp.tsx; power_config(MPU).payroll_rules.transport_*"
        }
      ],
      "relations": []
    }
  ]$acts$::jsonb) LOOP
    INSERT INTO public.normative_acts (document)
    SELECT act
    WHERE NOT EXISTS (
      SELECT 1 FROM public.normative_acts n
      WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(act->>'issuer'))
        AND lower(btrim(n.document->>'kind')) = lower(btrim(act->>'kind'))
        AND replace(btrim(n.document->>'number'), '.', '') = replace(btrim(act->>'number'), '.', '')
        AND n.document->>'year' = act->>'year'
    )
    ON CONFLICT DO NOTHING;
  END LOOP;
END
$mpu_wave1_acts$;

COMMIT;
