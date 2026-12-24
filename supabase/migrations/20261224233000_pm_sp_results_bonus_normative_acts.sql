-- Fichas da Bonificação por Resultados da PM-SP em Normas e vigências (PROJECT_RULES.md, §6.1).
-- Não altera valores, fórmulas nem configuração de cálculo.

BEGIN;

INSERT INTO public.normative_acts (document) VALUES
($json${
  "issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.245", "year": "2014",
  "summary": "Institui a Bonificação por Resultados das Polícias Civil, Técnico-Científica e Militar.",
  "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2014/compilacao-lei.complementar-1245-27.06.2014.html",
  "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-24", "archived": false,
  "notes": "Art. 14: vigência na publicação, com efeitos desde 01/01/2014. Data no Diário Oficial a conferir. Texto compilado com as LCs 1.351/2019 e 1.361/2021. A LC 1.361/2021 retirou do art. 2º, parágrafo único, a menção à assistência médica.",
  "applications": [
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c1001","org":"pm-sp","subject":"Bonificação por Resultados","rule":"Teto anual de 120 UBVs, ou 180 com o adicional, e participação mínima de 2/3","provision":"Art. 8º, caput e § 2º, e art. 9º","from":"2020-01-01","to":"","impact":"Limita a soma das cotas do ano e exclui quem não alcança a participação mínima.","status":"implemented","evidence":"src/services/agency/engine/modules/militaryResultsBonus.ts; tests/pmSpAuditoria.test.ts"},
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c1002","org":"pm-sp","subject":"Bonificação por Resultados","rule":"Sem desconto previdenciário nem reflexos","provision":"Art. 2º, parágrafo único","from":"2021-10-21","to":"","impact":"Fora da base da SPPREV e de 13º e férias. CBPM e teto continuam a conferir.","status":"review","evidence":"src/services/agency/engine/modules/militaryResultsBonus.ts"},
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c1003","org":"pm-sp","subject":"Bonificação por Resultados","rule":"Vedações de pagamento","provision":"Art. 10, I a IV","from":"2020-01-01","to":"","impact":"O simulador trata assessoria com gratificação e formação inicial, mas não pergunta sobre vantagem de mesma natureza (inciso I).","status":"update","evidence":"src/services/agency/engine/modules/militaryResultsBonus.ts"}
  ],
  "relations": []
}$json$::jsonb),
($json${
  "issuer": "Estado de São Paulo", "kind": "Decreto", "number": "70.482", "year": "2026",
  "summary": "Fixa o valor anual máximo da Bonificação por Resultados da Segurança Pública no exercício de 2025.",
  "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2026/decreto-70482-24.03.2026.html",
  "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-24", "archived": false,
  "notes": "Vale para o período de avaliação de 2025. Data no Diário Oficial a conferir. O bônus adicional depende de deliberação da Comissão Intersecretarial, cujo ato não foi conferido.",
  "applications": [
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c2001","org":"pm-sp","subject":"Bonificação por Resultados","rule":"Até 6 cotas bimestrais de 20 UBVs (30 com o adicional); total anual de 120 UBVs (180)","provision":"Art. 1º e parágrafo único","from":"2026-03-24","to":"","impact":"Limita cada cota e o total do exercício avaliado de 2025. Cotas padrão e adicionais podem conviver.","status":"implemented","evidence":"src/services/agency/engine/modules/militaryResultsBonus.ts; tests/pmSpAuditoria.test.ts"}
  ],
  "relations": []
}$json$::jsonb)
ON CONFLICT DO NOTHING;

COMMIT;
