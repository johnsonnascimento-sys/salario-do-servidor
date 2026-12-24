-- PM-SP, Entrega 4: fichas de 13º e férias em Normas e vigências (PROJECT_RULES.md, §6.1).
-- Não altera valores, fórmulas nem configuração de cálculo. Pode ser reaplicada sem duplicar vínculos.

BEGIN;

INSERT INTO public.normative_acts (document) VALUES
($json${
  "issuer": "Estado de São Paulo", "kind": "Decreto", "number": "42.564", "year": "1997",
  "summary": "Pagamento e antecipação do 13º salário até 31/12/2025.",
  "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/1997/decreto-42564-01.12.1997.html",
  "publication": "", "validFrom": "1997-12-01", "validTo": "2025-12-31", "checkedOn": "2026-12-24", "archived": false,
  "notes": "Revogado pelo Decreto nº 70.310/2025, art. 7º. Efeitos a partir do exercício de 1998. O art. 1º, I, não separa parcelas permanentes e variáveis. O art. 3º manda descontar previdência e Caixa Beneficente em cada parcela.",
  "applications": [
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c3001","org":"pm-sp","subject":"13º salário","rule":"1ª parte de 50% da remuneração do mês anterior, com previdência em cada parcela","provision":"Arts. 1º, I, e 3º","from":"2025-07-01","to":"2025-12-31","impact":"1ª parte de julho a dezembro de 2025. A inclusão das variáveis na 1ª parte continua a conferir.","status":"review","evidence":"src/services/agency/engine/modules/militaryThirteenth.ts; tests/pmSpEntrega4.test.ts"}
  ],
  "relations": []
}$json$::jsonb),
($json${
  "issuer": "Estado de São Paulo", "kind": "Decreto", "number": "29.439", "year": "1988",
  "summary": "Acréscimo de um terço à retribuição mensal nas férias, inclusive para a Polícia Militar.",
  "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/1988/decreto-29439-28.12.1988.html",
  "publication": "", "validFrom": "1988-10-05", "validTo": "", "checkedOn": "2026-12-24", "archived": false,
  "notes": "Art. 11: efeitos desde 05/10/1988. Data no Diário Oficial a conferir.",
  "applications": [
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c4001","org":"pm-sp","subject":"1/3 de férias","rule":"Um terço da retribuição do dia de início das férias, proporcional quando o período é menor que 30 dias","provision":"Arts. 1º, 2º, 3º e 7º, I","from":"2025-07-01","to":"","impact":"Base e proporcionalidade do terço.","status":"implemented","evidence":"src/services/agency/engine/modules/militaryVacation.ts; tests/pmSpEntrega4.test.ts"},
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c4002","org":"pm-sp","subject":"1/3 de férias","rule":"Contribuições de previdência e Caixa Beneficente sobre o terço","provision":"Art. 8º","from":"","to":"","impact":"Pendência P-06: o simulador não desconta e marca o líquido como não definitivo.","status":"review","evidence":""}
  ],
  "relations": []
}$json$::jsonb),
($json${
  "issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "745", "year": "1993",
  "summary": "Gratificação de compensação orgânica por atividade de voo na Polícia Militar.",
  "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/lei.complementar-745-29.12.1993.html",
  "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-24", "archived": false,
  "notes": "Data no Diário Oficial a conferir.",
  "applications": [
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c5001","org":"pm-sp","subject":"13º salário","rule":"Compensação orgânica entra no 13º como parcela variável","provision":"Art. 10","from":"2025-07-01","to":"","impact":"Média do ano ou valor do mês de referência, o que for maior.","status":"implemented","evidence":"src/services/agency/engine/modules/militaryThirteenthVariables.ts; tests/pmSpEntrega4.test.ts"}
  ],
  "relations": []
}$json$::jsonb)
ON CONFLICT DO NOTHING;

-- Vínculo da LC nº 644/1989: conserva o existente, já conferido, e acrescenta os demais.
UPDATE public.normative_acts
SET document = document || $json${
  "notes": "Texto compilado. Os arts. 2º e 3º remetem aos §§ 1º e 2º do art. 1º, e não ao § 3º: em ano incompleto, o motor usa a média das variáveis sem comparar com o último mês.",
  "applications": [
    {"id":"d6e65cb7-514a-5eba-a3a3-40531b1b9e2b","org":"pm-sp","subject":"13º salário","rule":"Parcelas permanentes mais, para cada variável, o maior entre 1/12 da quantidade anual e o valor de dezembro","provision":"Art. 1º, §§ 1º a 3º","from":"2025-07-01","to":"","impact":"Base do 13º em ano completo.","status":"implemented","evidence":"src/services/agency/engine/modules/militaryThirteenthVariables.ts; tests/pmSpEntrega4.test.ts"},
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c6001","org":"pm-sp","subject":"13º salário","rule":"Um avo por mês de serviço; fração de 15 dias ou mais conta como mês","provision":"Arts. 2º e 3º","from":"2025-07-01","to":"","impact":"Ingresso, saída e afastamento sem vencimentos no ano.","status":"implemented","evidence":"src/services/agency/engine/modules/militaryThirteenthTwelfths.ts; tests/pmSpEntrega4.test.ts"},
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c6002","org":"pm-sp","subject":"13º salário","rule":"Variáveis em ano incompleto","provision":"Art. 1º, §§ 2º e 3º, c/c arts. 2º e 3º","from":"2025-07-01","to":"","impact":"Critério do órgão pagador não confirmado: o simulador usa a média e marca o líquido como não definitivo.","status":"review","evidence":""},
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c6003","org":"pm-sp","subject":"13º salário","rule":"Licença por doença em família","provision":"Art. 4º","from":"","to":"","impact":"Aplicação ao militar não confirmada. Não calculada.","status":"review","evidence":""},
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c6004","org":"pm-sp","subject":"13º salário","rule":"Desconto da Caixa Beneficente","provision":"Art. 10","from":"","to":"","impact":"Pendência P-05: base e momento não confirmados. O simulador não desconta e avisa quem contribui para a CBPM.","status":"review","evidence":""}
  ]
}$json$::jsonb,
    revision = revision + 1, updated_at = now()
WHERE document->'applications' @> '[{"id":"d6e65cb7-514a-5eba-a3a3-40531b1b9e2b","status":"review"}]'::jsonb;

-- Decreto nº 70.310/2025: antecipação, compensação e revogação do Decreto nº 42.564/1997.
UPDATE public.normative_acts
SET document = document || $json${
  "notes": "Art. 5º: aplica-se à Polícia Militar no que couber. Art. 7º: revoga o Decreto nº 42.564/1997. A disposição transitória trata do prazo do pedido em 2026.",
  "applications": [
    {"id":"8e920ee9-3c15-5c60-974a-2bcb715f6e8c","org":"pm-sp","subject":"13º salário","rule":"1ª parte de 50% das parcelas permanentes do mês anterior, no aniversário ou no primeiro período de férias, e diferença em dezembro","provision":"Arts. 1º, 2º e 5º","from":"2026-01-01","to":"","impact":"Valor da 1ª parte e acerto do 13º.","status":"implemented","evidence":"src/services/agency/engine/modules/militaryThirteenth.ts; tests/pmSpEntrega4.test.ts"},
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c7001","org":"pm-sp","subject":"13º salário","rule":"Compensação da 1ª parte na saída ou no afastamento","provision":"Art. 4º","from":"2026-01-01","to":"","impact":"O excesso aparece como valor a compensar à parte, sem desconto automático.","status":"implemented","evidence":"src/services/agency/engine/modules/militaryThirteenth.ts; tests/pmSpEntrega4.test.ts"},
    {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c7002","org":"pm-sp","subject":"13º salário","rule":"Descontos legais na diferença de dezembro","provision":"Art. 1º, II","from":"2026-01-01","to":"","impact":"O simulador retém a previdência só no acerto. Falta conferir em holerite se há retenção na 1ª parte.","status":"review","evidence":""}
  ]
}$json$::jsonb || jsonb_build_object('relations', coalesce((
    SELECT jsonb_agg(jsonb_build_object('kind', 'repeals', 'targetId', a.id::text, 'applicationId', '*', 'provision', 'Art. 7º', 'from', '2026-01-01'))
    FROM public.normative_acts a
    WHERE a.document->>'issuer' = 'Estado de São Paulo' AND a.document->>'kind' = 'Decreto'
      AND a.document->>'number' = '42.564' AND a.document->>'year' = '1997'
  ), '[]'::jsonb)),
    revision = revision + 1, updated_at = now()
WHERE document->'applications' @> '[{"id":"8e920ee9-3c15-5c60-974a-2bcb715f6e8c","status":"review"}]'::jsonb;

COMMIT;
