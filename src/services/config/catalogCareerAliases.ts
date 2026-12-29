import type { PublicOrgCatalogItem } from '../../types';

export const BRANCH_CAREER_ALIASES: Record<string, string[]> = {
  pju: [
    'Analista Judiciário',
    'Técnico Judiciário',
    'Auxiliar Judiciário',
    'Oficial de Justiça',
    'Oficial de Justiça Avaliador Federal',
    'Agente de Polícia Judicial',
    'Policial Judicial',
    'Inspetor de Polícia Judicial',
  ],
  mpu: [
    'Analista do MPU',
    'Técnico do MPU',
    'Policial Institucional',
    'Agente de Polícia Institucional',
    'Perito do MPU',
  ],
  legislativo: [
    'Analista Legislativo',
    'Técnico Legislativo',
    'Consultor Legislativo',
    'Policial Legislativo',
  ],
};

export const ORG_CAREER_ALIASES: Record<string, string[]> = {
  pmesp: [
    'Soldado',
    'Aluno-Soldado',
    'Cabo',
    'Sargento',
    '1º Sargento',
    '2º Sargento',
    '3º Sargento',
    'Subtenente',
    'Aluno-Oficial',
    'Cadete',
    'Aspirante a Oficial',
    'Tenente',
    '1º Tenente',
    '2º Tenente',
    'Capitão',
    'Major',
    'Tenente-Coronel',
    'Coronel',
    'Comandante-Geral',
    'Oficial PM',
    'Praça PM',
    'Policial Militar',
    // Siglas usadas na corporação
    'Sd PM',
    'Al Sd PM',
    'Cb PM',
    'Sgt PM',
    '1º Sgt PM',
    '2º Sgt PM',
    '3º Sgt PM',
    'Subten PM',
    'Al Of PM',
    'Cad PM',
    'Asp Of PM',
    'Ten PM',
    '1º Ten PM',
    '2º Ten PM',
    'Cap PM',
    'Maj PM',
    'Ten Cel PM',
    'Cel PM',
    'Cmt G PM',
  ],
  tjsp: [
    // Nomes curtos de uso comum
    'Escrevente',
    'Oficial de Justiça',
    'Assistente Social',
    // Cargos efetivos e em comissão da tabela
    'Administrador Judiciário', 'Advogado Judiciário', 'Analista de Sistemas Judiciário',
    'Analista em Comunicação e Processamento de Dados Judiciário', 'Arquiteto Judiciário', 'Assistente Social Judiciário',
    'Auxiliar de Administração Pública Judiciário', 'Bibliotecário Judiciário', 'Cirurgião Dentista Judiciário',
    'Contador Judiciário', 'Enfermeiro Judiciário', 'Engenheiro Judiciário', 'Estatístico Judiciário',
    'Executivo Público Judiciário', 'Médico Judiciário', 'Psicólogo Judiciário', 'Agente de Fiscalização Judiciário',
    'Auxiliar de Saúde Judiciário', 'Escrevente Técnico Judiciário', 'Técnico em Comunicação e Processamento de Dados Judiciário',
    'Técnico em Informática Judiciário', 'Agente Administrativo Judiciário', 'Agente de Segurança Judiciário',
    'Agente de Serviços Judiciário', 'Agente Operacional Judiciário', 'Auxiliar Judiciário Encarregado',
    'Auxiliar Judiciário Chefe', 'Auxiliar Judiciário Encarregado Técnico', 'Assistente Judiciário',
    'Auxiliar de Gabinete Judiciário', 'Oficial de Gabinete Judiciário', 'Analista Técnico Judiciário',
    'Chefe de Seção Judiciário', 'Chefe de Seção Técnica Judiciário', 'Supervisor de Serviço',
    'Assistente Técnico de Gabinete Judiciário', 'Assistente Jurídico', 'Coordenador', 'Assistente Técnico Judiciário', 'Diretor',
    'Assessor Técnico de Gabinete Judiciário', 'Secretário', 'Chefe de Gabinete Judiciário',
  ],
  camara: [
    'Analista Legislativo',
    'Técnico Legislativo',
    'Consultor Legislativo',
    'Policial Legislativo',
  ],
  senado: [
    'Analista Legislativo',
    'Técnico Legislativo',
    'Consultor Legislativo',
    'Policial Legislativo',
    'Advogado do Senado',
  ],
  tcu: [
    'Auditor Federal de Controle Externo',
    'Auditor',
    'Técnico Federal de Controle Externo',
    'Técnico',
    'Procurador do MPTCU',
  ],
  rfb: [
    'Auditor-Fiscal da Receita Federal',
    'Auditor Fiscal',
    'Analista-Tributário da Receita Federal',
    'Analista Tributário',
  ],
  cgu: [
    'Auditor Federal de Finanças e Controle',
    'Auditor',
    'Técnico Federal de Finanças e Controle',
    'Técnico',
  ],
  bcb: [
    'Auditor do Banco Central',
    'Analista do Banco Central',
    'Especialista do Banco Central',
    'Técnico do Banco Central',
    'Procurador do Banco Central',
  ],
  inss: [
    'Técnico do Seguro Social',
    'Analista do Seguro Social',
    'Perito Médico Federal',
  ],
  pf: [
    'Policial Federal',
    'Delegado de Polícia Federal',
    'Agente de Polícia Federal',
    'Escrivão de Polícia Federal',
    'Papiloscopista',
    'Perito Criminal Federal',
    'Agente Administrativo',
  ],
  prf: [
    'Policial Rodoviário Federal',
    'Agente Administrativo',
  ],
  agu: [
    'Advogado da União',
    'Procurador Federal',
    'Procurador da Fazenda Nacional',
    'Procurador do Banco Central',
    'Apoio Técnico-Administrativo',
    'Analista',
    'Técnico',
  ],
  cvm: [
    'Analista da CVM',
    'Inspetor da CVM',
    'Agente Executivo',
  ],
  anac: [
    'Especialista em Regulação de Aviação Civil',
    'Técnico em Regulação de Aviação Civil',
    'Analista Administrativo',
    'Técnico Administrativo',
  ],
  anatel: [
    'Especialista em Regulação de Serviços Públicos de Telecomunicações',
    'Técnico em Regulação de Serviços Públicos de Telecomunicações',
    'Analista Administrativo',
    'Técnico Administrativo',
  ],
  aneel: [
    'Especialista em Regulação de Serviços Públicos de Energia',
    'Técnico em Regulação de Serviços Públicos de Energia',
    'Analista Administrativo',
    'Técnico Administrativo',
  ],
  anvisa: [
    'Especialista em Regulação e Vigilância Sanitária',
    'Técnico em Regulação e Vigilância Sanitária',
    'Analista Administrativo',
    'Técnico Administrativo',
  ],
  ibama: [
    'Analista Ambiental',
    'Analista Administrativo',
    'Técnico Ambiental',
    'Técnico Administrativo',
  ],
  icmbio: [
    'Analista Ambiental',
    'Analista Administrativo',
    'Técnico Ambiental',
    'Técnico Administrativo',
  ],
  ibge: [
    'Analista de Planejamento, Gestão e Infraestrutura',
    'Pesquisador em Informações Geográficas e Estatísticas',
    'Tecnologista',
    'Técnico em Informações Geográficas e Estatísticas',
  ],
  ipea: [
    'Técnico de Planejamento e Pesquisa',
    'Pesquisador',
    'Analista',
  ],
  dnit: [
    'Analista em Infraestrutura de Transportes',
    'Analista Administrativo',
    'Técnico de Suporte em Infraestrutura de Transportes',
    'Técnico Administrativo',
  ],
  fazenda: [
    'Auditor Federal de Finanças e Controle',
    'Auditor-Fiscal',
    'Analista Técnico-Administrativo',
    'Procurador da Fazenda Nacional',
  ],
  mpo: [
    'Analista de Planejamento e Orçamento',
    'Técnico de Planejamento e Orçamento',
    'APO',
  ],
  mgi: [
    'Especialista em Políticas Públicas e Gestão Governamental',
    'EPPGG',
    'Analista de Tecnologia da Informação',
    'ATI',
    'Analista Técnico de Políticas Sociais',
    'Analista Técnico-Administrativo',
  ],
  mte: [
    'Auditor-Fiscal do Trabalho',
    'AFT',
    'Agente Administrativo',
  ],
  mapa: [
    'Auditor Fiscal Federal Agropecuário',
    'AFFA',
    'Agente de Inspeção Sanitária',
    'Técnico de Laboratório',
  ],
  mre: [
    'Diplomata',
    'Oficial de Chancelaria',
    'Assistente de Chancelaria',
  ],
  mcti: [
    'Pesquisador',
    'Tecnologista',
    'Analista em Ciência e Tecnologia',
    'Técnico',
  ],
  ms: [
    'Médico',
    'Enfermeiro',
    'Analista Técnico de Políticas Sociais',
    'Agente Administrativo',
  ],
  mec: [
    'Técnico em Assuntos Educacionais',
    'Analista Técnico de Políticas Sociais',
    'Agente Administrativo',
  ],
  md: [
    'Analista de Tecnologia Militar',
    'Tecnologista',
    'Agente Administrativo',
  ],
  mjsp: [
    'Agente Administrativo',
    'Analista Técnico-Administrativo',
    'Analista',
  ],
  mma: [
    'Analista Ambiental',
    'Analista Administrativo',
    'Técnico Administrativo',
  ],
  mme: [
    'Especialista em Políticas Públicas e Gestão Governamental',
    'Analista Técnico-Administrativo',
    'Engenheiro',
  ],
};

export const STOP_WORDS = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'e',
  'em',
  'para',
  'no',
  'na',
  'nos',
  'nas',
]);

export const normalizeCatalogSearchText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function getCareerSearchAliases(
  item: Pick<PublicOrgCatalogItem, 'org_slug' | 'branch' | 'career_aliases'>
): string[] {
  const aliases = [
    ...(BRANCH_CAREER_ALIASES[item.branch] ?? []),
    ...(ORG_CAREER_ALIASES[item.org_slug] ?? []),
    ...(item.career_aliases ?? []),
  ];
  return [...new Set(aliases.filter(Boolean))];
}

function getTokenVariants(token: string): string[] {
  const variants = new Set<string>([token]);

  if (token.length > 3 && token.endsWith('es')) {
    variants.add(token.slice(0, -2));
    variants.add(token.slice(0, -1));
  }
  if (token.length > 3 && token.endsWith('ais')) {
    variants.add(`${token.slice(0, -3)}al`);
  }
  if (token.length > 3 && token.endsWith('eis')) {
    variants.add(`${token.slice(0, -3)}el`);
  }
  if (token.length > 3 && token.endsWith('ois')) {
    variants.add(`${token.slice(0, -3)}ol`);
  }
  if (token.length > 3 && token.endsWith('is') && !token.endsWith('ais') && !token.endsWith('eis') && !token.endsWith('ois')) {
    variants.add(`${token.slice(0, -2)}il`);
  }
  if (token.length > 3 && token.endsWith('ns')) {
    variants.add(`${token.slice(0, -2)}m`);
  }
  if (token.length > 2 && token.endsWith('s') && !token.endsWith('ss')) {
    variants.add(token.slice(0, -1));
  }

  return [...variants];
}

const WORD_SEPARATORS = /[\s/.,;:()–—-]+/;

/** Compara com o início de cada palavra: "PF" não encontra "MPF". */
const startsAnyWord = (words: string[], token: string) =>
  getTokenVariants(token).some((variant) => words.some((word) => word.startsWith(variant)));

export function matchesCatalogSearch(haystack: string, rawQuery: string): boolean {
  const normalizedQuery = normalizeCatalogSearchText(rawQuery);
  if (!normalizedQuery) return true;

  const words = normalizeCatalogSearchText(haystack).split(WORD_SEPARATORS);
  const rawTokens = normalizedQuery.split(WORD_SEPARATORS).filter(Boolean);
  if (rawTokens.length === 0) return true;

  const meaningfulTokens = rawTokens.filter((token) => !STOP_WORDS.has(token));
  const tokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;

  return tokens.every((token) => startsAnyWord(words, token));
}

function getMeaningfulTokens(rawQuery: string): string[] {
  const normalizedQuery = normalizeCatalogSearchText(rawQuery);
  if (!normalizedQuery) return [];
  const rawTokens = normalizedQuery.split(WORD_SEPARATORS).filter(Boolean);
  const meaningful = rawTokens.filter((token) => !STOP_WORDS.has(token));
  return meaningful.length > 0 ? meaningful : rawTokens;
}

function matchesToken(normalizedText: string, token: string): boolean {
  return startsAnyWord(normalizedText.split(WORD_SEPARATORS), token);
}

export function getMatchedCareerAliases(
  item: Pick<PublicOrgCatalogItem, 'org_slug' | 'org_name' | 'short_name' | 'branch' | 'career_aliases'>,
  rawQuery: string,
  max = 3
): string[] {
  const tokens = getMeaningfulTokens(rawQuery);
  if (tokens.length === 0) return [];

  const identityText = normalizeCatalogSearchText(`${item.short_name} ${item.org_slug} ${item.org_name}`);
  const nonIdentityTokens = tokens.filter((token) => !matchesToken(identityText, token));
  if (nonIdentityTokens.length === 0) return [];

  const aliases = getCareerSearchAliases(item);
  if (aliases.length === 0) return [];

  let matched = aliases.filter((alias) => matchesCatalogSearch(alias, rawQuery));
  if (matched.length === 0) {
    const careerTokens = nonIdentityTokens.filter((token) =>
      aliases.some((alias) => matchesToken(normalizeCatalogSearchText(alias), token))
    );
    if (careerTokens.length === 0) return [];
    matched = aliases.filter((alias) => {
      const normalizedAlias = normalizeCatalogSearchText(alias);
      return careerTokens.every((token) => matchesToken(normalizedAlias, token));
    });
  }

  const normalizedQuery = normalizeCatalogSearchText(rawQuery);
  const sorted = [...matched].sort((a, b) => {
    const normA = normalizeCatalogSearchText(a);
    const normB = normalizeCatalogSearchText(b);
    const aStarts = normA.startsWith(normalizedQuery) ? 0 : 1;
    const bStarts = normB.startsWith(normalizedQuery) ? 0 : 1;
    if (aStarts !== bStarts) return aStarts - bStarts;
    return a.length - b.length;
  });

  return sorted.slice(0, max);
}
