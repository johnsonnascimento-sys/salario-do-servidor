/** Nomes por extenso das siglas que vêm da configuração, para quem não conhece a carreira. */
const TERMS: Array<[RegExp, string]> = [
  [/^GAJ$/, 'Gratificação de Atividade Judiciária (GAJ)'],
  [/^GAMPU$/, 'Gratificação de Atividade do Ministério Público da União (GAMPU)'],
  [/^RETP$/, 'Regime Especial de Trabalho Policial (RETP)'],
  [/^PSS$/, 'Plano de Seguridade Social (PSS)'],
  [/^SPPREV$/, 'São Paulo Previdência (SPPREV)'],
  [/^INSS$/, 'Instituto Nacional do Seguro Social (INSS)'],
  [/^IAMSPE$/, 'Instituto de Assistência Médica ao Servidor Público Estadual (IAMSPE)'],
  [/^Contribuição CBPM$/, 'Contribuição à Caixa Beneficente da Polícia Militar (CBPM)'],
  [/\bMPU\b/, 'Ministério Público da União'],
  [/^(Praça|Oficial) PM$/, '$1 da Polícia Militar'],
  [/^Cadete (\d)º CFO$/, 'Cadete do $1º ano do Curso de Formação de Oficiais'],
  [/Assistência PM\b/, 'Assistência Policial Militar'],
  [/\(CPM, CPI, CCB\)/, '(Policiamento Metropolitano, Policiamento do Interior ou Corpo de Bombeiros)'],
  [/Subchefe do EM\b/, 'Subchefe do Estado-Maior'],
  [/Comandante de CPA\b/, 'Comandante de Policiamento de Área'],
];

/** Troca siglas conhecidas; o que não está na lista fica como veio da configuração. */
export const spellOut = (label: string): string =>
  TERMS.reduce((text, [pattern, name]) => text.replace(pattern, name), label);

const FUNCTION_KINDS: Record<string, string> = {
  fc: 'Função comissionada',
  cj: 'Cargo em comissão',
  cc: 'Cargo em comissão',
};

/** `fc5` vira “Função comissionada 5 (FC5)”. */
export function functionLabel(code: string): string {
  const [, kind, level] = code.match(/^(fc|cj|cc)(\d+)$/i) ?? [];
  if (kind) return `${FUNCTION_KINDS[kind.toLowerCase()]} ${level} (${code.toUpperCase()})`;
  return code.toLowerCase() === 'cne' ? 'Cargo de natureza especial (CNE)' : code.toUpperCase();
}

/** `Mestrado (3,5x VR)` vira “Mestrado”; `120h (1%)`, “120 horas de cursos”. O valor aparece ao lado. */
export const qualificationLabel = (label: string): string =>
  label.replace(/\s*\([^)]*\)$/, '').replace(/^(\d+)h$/, '$1 horas de cursos');

/** `C13` vira “Classe C, padrão 13”. */
export const standardLabel = (code: string): string => code.replace(/^([A-Z])(\d+)$/, 'Classe $1, padrão $2');

/**
 * Cargo, padrão, função e órgão em poucas letras, para o cabeçalho preso no celular:
 * “Classe C, padrão 13” vira “C13” e a função fica só com a sigla.
 */
export const shortColumnLines = (cargo?: string, padrao?: string, funcao?: string, orgao?: string): string[] => [
  cargo?.replace(/ do Ministério Público da União$/, ''),
  padrao?.replace(/^Classe ([A-Z]), padrão (\d+)$/, '$1$2'),
  funcao?.match(/\(([^()]+)\)$/)?.[1] ?? funcao,
  orgao,
].filter((line): line is string => Boolean(line));
