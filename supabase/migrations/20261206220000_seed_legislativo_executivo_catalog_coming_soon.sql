-- Onda 5: Seed idempotente do catálogo Legislativo Federal (3) e lote inicial Executivo Federal (30) — 33 órgãos coming_soon.
-- Gerado a partir das fichas em supabase/catalogs/legislativo/ e supabase/catalogs/executivo/.
-- Não toca em registros active ou beta já existentes (como jmu e cjf).

INSERT INTO public.org_config (
  org_slug,
  org_name,
  short_name,
  power_name,
  sphere,
  branch,
  status,
  description,
  display_order,
  configuration
)
VALUES
  ('camara', 'Câmara dos Deputados', 'Câmara', 'LEGISLATIVO', 'federal', 'legislativo', 'coming_soon', 'Poder Legislativo Federal — carreiras da Câmara dos Deputados em preparação', 601, '{}'::jsonb),
  ('senado', 'Senado Federal', 'Senado', 'LEGISLATIVO', 'federal', 'legislativo', 'coming_soon', 'Poder Legislativo Federal — carreiras do Senado Federal em preparação', 602, '{}'::jsonb),
  ('tcu', 'Tribunal de Contas da União', 'TCU', 'LEGISLATIVO', 'federal', 'legislativo', 'coming_soon', 'Controle Externo da União — carreiras e auditoria em preparação', 603, '{}'::jsonb),
  ('agu', 'Advocacia-Geral da União', 'AGU', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreiras jurídicas da União e representação judicial/consultiva — em preparação', 701, '{}'::jsonb),
  ('cgu', 'Controladoria-Geral da União', 'CGU', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Controle interno, auditoria federal e correição — em preparação', 702, '{}'::jsonb),
  ('fazenda', 'Ministério da Fazenda', 'Fazenda', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Administração Fazendária e carreiras de finanças públicas — em preparação', 703, '{}'::jsonb),
  ('mgi', 'Ministério da Gestão e da Inovação em Serviços Públicos', 'MGI', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Gestão pública, carreiras transversais e SIPEC — em preparação', 704, '{}'::jsonb),
  ('mjsp', 'Ministério da Justiça e Segurança Pública', 'MJSP', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Justiça e segurança pública no Executivo Federal — em preparação', 705, '{}'::jsonb),
  ('mec', 'Ministério da Educação', 'MEC', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Política educacional e carreiras vinculadas ao MEC — em preparação', 706, '{}'::jsonb),
  ('ms', 'Ministério da Saúde', 'MS', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Política nacional de saúde e carreiras federais de saúde — em preparação', 707, '{}'::jsonb),
  ('mre', 'Ministério das Relações Exteriores', 'MRE / Itamaraty', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Serviço Exterior Brasileiro e carreiras diplomáticas — em preparação', 708, '{}'::jsonb),
  ('md', 'Ministério da Defesa', 'MD', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Administração central de defesa e carreiras civis — em preparação', 709, '{}'::jsonb),
  ('mte', 'Ministério do Trabalho e Emprego', 'MTE', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Inspeção do trabalho e políticas de emprego — em preparação', 710, '{}'::jsonb),
  ('mpo', 'Ministério do Planejamento e Orçamento', 'MPO', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Planejamento, orçamento federal e carreira de APO — em preparação', 711, '{}'::jsonb),
  ('mma', 'Ministério do Meio Ambiente e Mudança do Clima', 'MMA', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Política ambiental federal — em preparação', 712, '{}'::jsonb),
  ('mcti', 'Ministério da Ciência, Tecnologia e Inovação', 'MCTI', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Ciência, tecnologia e carreiras de C&T — em preparação', 713, '{}'::jsonb),
  ('mapa', 'Ministério da Agricultura e Pecuária', 'MAPA', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Defesa agropecuária e carreira de AFFA — em preparação', 714, '{}'::jsonb),
  ('mme', 'Ministério de Minas e Energia', 'MME', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Política energética e mineral da União — em preparação', 715, '{}'::jsonb),
  ('rfb', 'Receita Federal do Brasil', 'RFB', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Administração tributária e aduaneira federal — em preparação', 716, '{}'::jsonb),
  ('pf', 'Polícia Federal', 'PF', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreiras policiais e administrativas da Polícia Federal — em preparação', 717, '{}'::jsonb),
  ('prf', 'Polícia Rodoviária Federal', 'PRF', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreira de Policial Rodoviário Federal — em preparação', 718, '{}'::jsonb),
  ('bcb', 'Banco Central do Brasil', 'BCB', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreiras de especialista e técnico do Banco Central — em preparação', 719, '{}'::jsonb),
  ('inss', 'Instituto Nacional do Seguro Social', 'INSS', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreira do Seguro Social e perícia médica — em preparação', 720, '{}'::jsonb),
  ('ibge', 'Instituto Brasileiro de Geografia e Estatística', 'IBGE', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreiras de pesquisa e informação geográfica/estatística — em preparação', 721, '{}'::jsonb),
  ('ipea', 'Instituto de Pesquisa Econômica Aplicada', 'IPEA', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreira de Planejamento e Pesquisa — em preparação', 722, '{}'::jsonb),
  ('ibama', 'Instituto Brasileiro do Meio Ambiente e dos Recursos Naturais Renováveis', 'IBAMA', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreira de Especialista em Meio Ambiente — em preparação', 723, '{}'::jsonb),
  ('icmbio', 'Instituto Chico Mendes de Conservação da Biodiversidade', 'ICMBio', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Gestão de unidades de conservação federais — em preparação', 724, '{}'::jsonb),
  ('anvisa', 'Agência Nacional de Vigilância Sanitária', 'ANVISA', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreiras das agências reguladoras federais — vigilância sanitária em preparação', 725, '{}'::jsonb),
  ('anatel', 'Agência Nacional de Telecomunicações', 'ANATEL', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreiras das agências reguladoras federais — telecomunicações em preparação', 726, '{}'::jsonb),
  ('aneel', 'Agência Nacional de Energia Elétrica', 'ANEEL', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreiras das agências reguladoras federais — energia elétrica em preparação', 727, '{}'::jsonb),
  ('anac', 'Agência Nacional de Aviação Civil', 'ANAC', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Carreiras das agências reguladoras federais — aviação civil em preparação', 728, '{}'::jsonb),
  ('cvm', 'Comissão de Valores Mobiliários', 'CVM', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Regulação do mercado de capitais — em preparação', 729, '{}'::jsonb),
  ('dnit', 'Departamento Nacional de Infraestrutura de Transportes', 'DNIT', 'EXECUTIVO', 'federal', 'executivo', 'coming_soon', 'Infraestrutura de transportes federais — em preparação', 730, '{}'::jsonb)
ON CONFLICT (org_slug) DO UPDATE SET
  org_name = EXCLUDED.org_name,
  short_name = EXCLUDED.short_name,
  power_name = EXCLUDED.power_name,
  sphere = EXCLUDED.sphere,
  branch = EXCLUDED.branch,
  description = EXCLUDED.description,
  display_order = EXCLUDED.display_order
WHERE public.org_config.status = 'coming_soon';
