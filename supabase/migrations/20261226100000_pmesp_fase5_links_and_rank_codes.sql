-- PMESP, Fase 5: homologação dos vínculos de Normas e vigências e códigos de padrão.
-- Códigos: Lei nº 18.441/2026, Anexo III; Lei nº 18.442/2026, anexo; LC nº 1.425/2025, Anexo IX.
-- Soldado é PM 22 e Aluno-Soldado (antigo Soldado de 2ª Classe) é PM 23; Cadetes do 2º ao 4º CFO são PM 34, 35 e 36.
-- Só muda o código exibido: nenhum valor, fórmula ou desconto. NÃO altera abate_teto_activation nem o status do órgão.
-- Reaplicar não muda nada nem desfaz edição posterior.

BEGIN;

-- Código de cada posto: [cadastrado errado, publicado no anexo].
UPDATE public.power_config AS cfg
SET config_value = jsonb_set(cfg.config_value, '{rank_versions}', fixed.versions)
FROM (
  SELECT source.id, jsonb_agg(
    version.item || jsonb_build_object('padrao_labels', (
      SELECT jsonb_object_agg(rank.key, CASE
        WHEN rank.value->>'standardCode' = codes.map->rank.key->>0
          THEN rank.value || jsonb_build_object('standardCode', codes.map->rank.key->>1)
        ELSE rank.value END)
      FROM jsonb_each(version.item->'padrao_labels') AS rank
    )) ORDER BY version.position) AS versions
  FROM public.power_config AS source
  CROSS JOIN (SELECT $codes${
  "Soldado": [
    "PM 23",
    "PM 22"
  ],
  "Aluno-Soldado": [
    "PM 22",
    "PM 23"
  ],
  "Aluno-Oficial 2º ano": [
    "PM 36",
    "PM 34"
  ],
  "Aluno-Oficial 3º ano": [
    "PM 37",
    "PM 35"
  ],
  "Aluno-Oficial 4º ano": [
    "PM 38",
    "PM 36"
  ]
}$codes$::jsonb AS map) AS codes
  CROSS JOIN LATERAL jsonb_array_elements(source.config_value->'rank_versions') WITH ORDINALITY AS version(item, position)
  WHERE source.power_name = 'MILITAR_SP' AND source.config_key = 'career_catalog' AND source.valid_to IS NULL
    -- Soldado como PM 23 só existe no cadastro errado; depois da correção, nada mais é trocado.
    AND source.config_value#>>'{rank_versions,0,padrao_labels,Soldado,standardCode}' = 'PM 23'
  GROUP BY source.id
) AS fixed
WHERE cfg.id = fixed.id;

-- "was" é o texto conferido hoje: vínculo editado depois no painel não é sobrescrito.
UPDATE public.normative_acts AS act
SET document = act.document || jsonb_build_object('checkedOn', '2026-12-26', 'applications', changed.applications),
    revision = act.revision + 1, updated_at = now()
FROM (
  SELECT target.id, count(patch.item) AS changes, jsonb_agg(
    CASE WHEN patch.item IS NULL THEN app.item ELSE app.item || (patch.item - 'was') END ORDER BY app.position) AS applications
  FROM public.normative_acts AS target
  CROSS JOIN LATERAL jsonb_array_elements(target.document->'applications') WITH ORDINALITY AS app(item, position)
  LEFT JOIN jsonb_array_elements($links$[
  {
    "id": "677464c7-410a-5455-8687-093b79a2ce19",
    "was": "Fundamenta os acréscimos por tempo de serviço.",
    "impact": "Quinquênio de 5% sem um incidir sobre o outro, e sexta-parte a partir do 4º quinquênio. Conferido em demonstrativos de 01 e 10/2026.",
    "status": "implemented",
    "evidence": "src/services/agency/engine/modules/militaryServiceTime.ts; tests/pmSpHolerite.test.ts; tests/pmSpFase5.test.ts"
  },
  {
    "id": "08c41e40-6dc8-53b1-9ad2-2bcaefcb8ed4",
    "was": "Alíquota descontada em folha.",
    "impact": "10,5% da remuneração do militar da ativa, como nos demonstrativos de 01 e 10/2026.",
    "status": "implemented",
    "evidence": "supabase/migrations/20261224150000_pm_sp_military_payroll_rules.sql; tests/pmSpHolerite.test.ts; tests/pmSpFase5.test.ts"
  },
  {
    "id": "db282f2d-3c72-5f38-9a46-0319661c2892",
    "was": "Valor do subteto de 07/2025 a 12/2025, conferido no texto oficial. Usado no ensaio do abate-teto.",
    "impact": "Valor do subteto de 07/2025 a 12/2025, conferido no texto oficial. O abate-teto continua desligado (P-09).",
    "status": "implemented",
    "evidence": "supabase/migrations/20261225010000_pm_sp_entrega5_ceiling.sql; tests/pmSpEntrega5.test.ts; tests/pmSpFase5.test.ts"
  },
  {
    "id": "dcdac665-6c3e-5f34-9693-1f34c949e8b9",
    "was": "Valor do subteto de 01/2026 a 12/2026, conferido no texto oficial. A lei não alcança 2027, que está a conferir até a publicação da lei nova (P-08).",
    "impact": "Valor do subteto de 01/2026 a 12/2026, conferido no texto oficial. A lei não alcança 2027 (P-08). O abate-teto continua desligado (P-09).",
    "status": "implemented",
    "evidence": "supabase/migrations/20261225010000_pm_sp_entrega5_ceiling.sql; tests/pmSpEntrega5.test.ts; tests/pmSpFase5.test.ts"
  },
  {
    "id": "d5e6e785-424c-5004-8ff9-61d6d380c008",
    "was": "Tabela vigente dos padrões.",
    "impact": "Os 19 padrões desde 04/2026, conferidos um a um no Anexo III.",
    "status": "implemented",
    "evidence": "supabase/migrations/20261224140000_register_pm_sp_power_and_org.sql; tests/pmSpFase5.test.ts"
  },
  {
    "id": "cefe6cdf-02c3-5263-87ea-7b35aa31d4e7",
    "was": "Nomes dos cargos no simulador.",
    "impact": "Nomes dos cargos desde 12/2026. Os códigos de padrão seguem o anexo da mesma lei. O PM 39 (Subcomandante) fica bloqueado, sem valor publicado.",
    "status": "implemented",
    "evidence": "supabase/migrations/20261224210000_pm_sp_entrega1_monthly_rules.sql; supabase/migrations/20261226100000_pmesp_fase5_links_and_rank_codes.sql; tests/pmSpFase5.test.ts"
  },
  {
    "id": "89b9e84c-5e78-59fd-89c3-9d1bb1ce108d",
    "was": "Tabela anterior dos padrões.",
    "impact": "Os 19 padrões de 07/2025 a 03/2026, conferidos um a um no Anexo IX.",
    "status": "implemented",
    "evidence": "supabase/migrations/20261224140000_register_pm_sp_power_and_org.sql; tests/pmSpFase5.test.ts"
  },
  {
    "id": "449984e7-b7a2-514c-a22f-73f9a03cbd1f",
    "was": "Rubrica por função.",
    "impact": "Percentuais de 16,5%, 12,4%, 11,6% e 8,3% do padrão, na redação em vigor.",
    "status": "implemented",
    "evidence": "src/services/agency/engine/modules/militaryFixedRemuneration.ts; tests/pmSpEntrega1.test.ts; tests/pmSpFase5.test.ts"
  },
  {
    "id": "c279b80c-bc3f-5fa0-8dfc-a0e6cbd22514",
    "was": "Gratificação secundária sobre o padrão.",
    "impact": "RETP igual ao padrão, como nos demonstrativos de 01 e 10/2026.",
    "status": "implemented",
    "evidence": "supabase/migrations/20261224140000_register_pm_sp_power_and_org.sql; tests/pmSpHolerite.test.ts; tests/pmSpFase5.test.ts"
  },
  {
    "id": "49dc4fde-0510-5f0a-bec9-859c656300cf",
    "was": "Conflita com os 10,5% descontados em folha.",
    "impact": "Os 11% não são usados na folha da ativa: os demonstrativos de 01 e 10/2026 descontam 10,5%. Falta conferir as exclusões da base (pro labore, aulas e verbas de local de trabalho).",
    "status": "review",
    "evidence": "src/services/agency/engine/modules/militaryPayroll.ts; tests/pmSpHolerite.test.ts"
  },
  {
    "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5021",
    "was": "Desconto da reserva, da reforma e da pensão. Falta conferir em holerite se a folha usa 11%. Quem acumula benefícios não é calculado.",
    "impact": "Desconto da reserva, da reforma e da pensão. Falta conferir em holerite se a folha usa 11%.",
    "status": "review",
    "evidence": "src/services/agency/engine/modules/militaryInactive.ts; tests/pmSpFase4Grupo1.test.ts"
  },
  {
    "id": "bbe0d7f0-3e00-5466-8e1d-5fc19e5ab196",
    "was": "Verba indenizatória.",
    "impact": "Valor, limite e ausência de previdência e CBPM seguem a lei. O art. 3º também afasta tributos, mas o simulador aplica o IRRF, pelo PUIL 022 do TJSP, com aviso e opção de retirar. Falta holerite com DEJEM; teto a conferir.",
    "status": "review",
    "evidence": "src/services/agency/engine/modules/militaryExtraDuty.ts; tests/pmSpEntrega2.test.ts"
  },
  {
    "id": "558b7077-6de2-51a5-9054-4de8678fdf4d",
    "was": "Adicional de insalubridade da PM.",
    "impact": "R$ 785,67 no grau máximo confere com demonstrativos de 01 e 10/2026. O art. 1º fala em servidores civis, e o ato que fixa os três valores não foi lido: falta o fundamento para o militar.",
    "status": "review",
    "evidence": "supabase/migrations/20261224210000_pm_sp_entrega1_monthly_rules.sql; tests/pmSpHolerite.test.ts"
  }
]$links$::jsonb) AS patch(item)
    ON patch.item->>'id' = app.item->>'id' AND app.item->>'status' = 'review' AND app.item->>'impact' = patch.item->>'was'
  GROUP BY target.id
) AS changed
WHERE act.id = changed.id AND changed.changes > 0;

COMMIT;
