-- IR e previdência padrão de cada verba no 13º e nas férias do MPU, no mesmo formato do PJU.
-- Registra as regras que o motor já aplicava, com duas correções das portarias do MPU:
-- 1. No 13º, a GAS só entra na previdência por opção do servidor (Portaria PGR/MPU nº 61/2016, art. 25).
-- 2. Perícia e Projeto não entram na previdência nem servem de base para outras vantagens
--    (Portarias PGR/MPU nº 90/2019, art. 13, e nº 346/2025, art. 17).
-- Efeito na tela: "Personalizar cálculo" passa a mostrar IR e previdência por verba também no MPU.
-- GAACTA e licenças compensatórias ficam de fora: o MPU não tem essas verbas.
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
      'ats', 'gratificacao', 'abono'] LOOP
    thirteenth := thirteenth || jsonb_build_object(credit, jsonb_build_array(jsonb_build_object(
      'ir', true,
      'pss', credit NOT IN ('funcao', 'aqTreino'),
      'reference', CASE WHEN credit IN ('funcao', 'aqTreino') THEN no_pension
        WHEN credit = 'abono' THEN simulation ELSE law END)));
    vacation := vacation || jsonb_build_object(credit, jsonb_build_array(jsonb_build_object(
      'ir', true,
      'reference', 'Lei nº 7.713/1988, art. 3º')));
  END LOOP;

  thirteenth := jsonb_set(thirteenth, '{gratificacao,0}', thirteenth #> '{gratificacao,0}' || jsonb_build_object(
    'pssByOption', true,
    'reference', 'Lei nº 10.887/2004, art. 4º, § 2º; Portaria PGR/MPU nº 61/2016, art. 25'));

  INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    SELECT 'MPU', 'credit_incidence_rules', jsonb_build_object('thirteenth', thirteenth, 'vacation', vacation,
      'gratificationsOutsideBases', jsonb_build_array('pericia', 'projeto')), DATE '2026-12-28', NULL
    WHERE NOT EXISTS (SELECT 1 FROM public.power_config WHERE power_name = 'MPU' AND config_key = 'credit_incidence_rules');
END
$migration$;
