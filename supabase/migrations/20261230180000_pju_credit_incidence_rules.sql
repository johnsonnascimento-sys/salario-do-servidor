-- IR e previdência padrão de cada verba no 13º e nas férias, por verba e competência.
-- Registra as regras que o motor já aplicava; nenhum resultado muda.
-- Sem validFrom, a regra vale desde sempre. O órgão substitui a lista de uma verba sem repetir as demais.
-- Aplicar antes da publicação do código.
DO $migration$
DECLARE
  law constant text := 'Lei nº 10.887/2004, art. 4º; Lei nº 7.713/1988, art. 3º';
  no_pension constant text := 'Lei nº 10.887/2004, art. 4º, § 1º; Lei nº 7.713/1988, art. 3º';
  simulation constant text := 'Padrão de simulação da calculadora; sem norma específica cadastrada';
  credit text;
  thirteenth jsonb := '{}';
  vacation jsonb := '{}';
BEGIN
  FOREACH credit IN ARRAY ARRAY['vencimento', 'origem', 'gaj', 'funcao', 'aqTitulo', 'aqTreino', 'vpniLei', 'vpniDecisao',
      'ats', 'gratificacao', 'abono', 'gaacta', 'licencaAcervo', 'licencaBage'] LOOP
    thirteenth := thirteenth || jsonb_build_object(credit, jsonb_build_array(jsonb_build_object(
      'ir', true,
      'pss', credit NOT IN ('funcao', 'aqTreino'),
      'reference', CASE WHEN credit IN ('funcao', 'aqTreino') THEN no_pension
        WHEN credit IN ('abono', 'gaacta', 'licencaAcervo', 'licencaBage') THEN simulation ELSE law END)));
    vacation := vacation || jsonb_build_object(credit, jsonb_build_array(jsonb_build_object(
      'ir', true,
      'reference', CASE WHEN credit IN ('gaacta', 'licencaAcervo', 'licencaBage') THEN simulation
        ELSE 'Lei nº 7.713/1988, art. 3º' END)));
  END LOOP;

  INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    SELECT 'PJU', 'credit_incidence_rules', jsonb_build_object('thirteenth', thirteenth, 'vacation', vacation), DATE '2026-12-28', NULL
    WHERE NOT EXISTS (SELECT 1 FROM public.power_config WHERE power_name = 'PJU' AND config_key = 'credit_incidence_rules');

  -- GAACTA no 13º: indenizatória na JMU e na Justiça Federal.
  UPDATE public.org_config o
    SET configuration = o.configuration || jsonb_build_object('credit_incidence_rules', jsonb_build_object('thirteenth',
      jsonb_build_object('gaacta', jsonb_build_array(jsonb_build_object('ir', false, 'pss', false, 'reference', r.reference)))))
    FROM (VALUES
      ('jmu', 'Resolução STM nº 397/2026, art. 4º (previdência); IR por interpretação da natureza indenizatória'),
      ('cjf', 'Resoluções CJF nº 986 e 987/2026, art. 4º (previdência); IR por interpretação da natureza indenizatória')
    ) AS r (slug, reference)
    WHERE o.org_slug = r.slug AND NOT o.configuration ? 'credit_incidence_rules';
END
$migration$;
