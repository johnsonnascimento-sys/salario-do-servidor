/**
 * Estados atendidos por cada região do Judiciário, usados na busca da página inicial.
 *
 * Fontes: Justiça Militar, Lei nº 8.457/1992, arts. 2º e 102 (a Lei nº 8.719/1993 levou Rondônia à 12ª CJM);
 * Justiça Federal, mapa do CJF e Lei nº 14.226/2021 (TRF-6); Justiça do Trabalho, CLT, art. 674, e site do TRT-10
 * (Tocantins). A Justiça Eleitoral tem um tribunal por estado.
 */
import { normalizeCatalogSearchText, STOP_WORDS } from './catalogCareerAliases';

/** Sigla, nome e cidades reconhecidas: a capital e as demais sedes de TRT ou de auditoria militar. */
const STATES: Array<[uf: string, name: string, cities: string[]]> = [
  ['AC', 'Acre', ['Rio Branco']],
  ['AL', 'Alagoas', ['Maceió']],
  ['AM', 'Amazonas', ['Manaus']],
  ['AP', 'Amapá', ['Macapá']],
  ['BA', 'Bahia', ['Salvador']],
  ['CE', 'Ceará', ['Fortaleza']],
  ['DF', 'Distrito Federal', ['Brasília']],
  ['ES', 'Espírito Santo', ['Vitória']],
  ['GO', 'Goiás', ['Goiânia']],
  ['MA', 'Maranhão', ['São Luís']],
  ['MG', 'Minas Gerais', ['Belo Horizonte', 'Juiz de Fora']],
  ['MS', 'Mato Grosso do Sul', ['Campo Grande']],
  ['MT', 'Mato Grosso', ['Cuiabá']],
  ['PA', 'Pará', ['Belém']],
  ['PB', 'Paraíba', ['João Pessoa']],
  ['PE', 'Pernambuco', ['Recife']],
  ['PI', 'Piauí', ['Teresina']],
  ['PR', 'Paraná', ['Curitiba']],
  ['RJ', 'Rio de Janeiro', []],
  ['RN', 'Rio Grande do Norte', ['Natal']],
  ['RO', 'Rondônia', ['Porto Velho']],
  ['RR', 'Roraima', ['Boa Vista']],
  ['RS', 'Rio Grande do Sul', ['Porto Alegre', 'Bagé', 'Santa Maria']],
  ['SC', 'Santa Catarina', ['Florianópolis']],
  ['SE', 'Sergipe', ['Aracaju']],
  ['SP', 'São Paulo', ['Campinas']],
  ['TO', 'Tocantins', ['Palmas']],
];

/** A posição na lista é o número da região. */
const CJM = ['RJ ES', 'SP', 'RS', 'MG', 'PR SC', 'BA SE', 'PE RN PB AL', 'PA AP MA', 'MS MT', 'CE PI', 'DF GO TO', 'AM AC RR RO'];
const TRF = ['AC AM AP BA DF GO MA MT PA PI RO RR TO', 'ES RJ', 'MS SP', 'PR RS SC', 'AL CE PB PE RN SE', 'MG'];
const TRT = ['RJ', 'SP', 'MG', 'RS', 'BA', 'PE', 'CE', 'PA AP', 'PR', 'DF TO', 'AM RR', 'SC', 'PB', 'RO AC', 'SP', 'MA', 'ES', 'GO', 'AL', 'SE', 'RN', 'PI', 'MT', 'MS'];

const cjmName = (number: number) => `${number}ª Circunscrição Judiciária Militar (CJM)`;

const REGIONAL: Record<string, { regions: string[]; label: (number: number) => string }> = {
  'justica-militar': { regions: CJM, label: cjmName },
  'justica-federal': { regions: TRF, label: (number) => `TRF-${number}` },
  'justica-do-trabalho': { regions: TRT, label: (number) => `TRT-${number}` },
};

/** Linhas com unidades em todos os estados. As demais ficam só em Brasília. */
const NATIONWIDE = new Set([...Object.keys(REGIONAL), 'justica-eleitoral', 'mpu']);

/** Nomes que levam à Justiça Militar mesmo sem estado: "2ª CJM", "Auditoria da 4ª CJM". */
export const CJM_SEARCH_TERMS = CJM.map((_, index) => `${cjmName(index + 1)} Auditoria`);

export interface SearchPlace {
  states: string[];
  city?: string;
  /** O nome ainda está sendo digitado e pode ser outra coisa. */
  partial?: boolean;
  /** O que sobra da busca sem o lugar, como o órgão ou o cargo. */
  rest: string;
}

const toWords = (value: string) => normalizeCatalogSearchText(value).split(/[\s/.,;:()–—-]+/).filter(Boolean).join(' ');

/** Palavras que contam na busca, sem "de", "do" e semelhantes. */
export const toKeywords = (value: string) => toWords(value).split(' ').filter((word) => word && !STOP_WORDS.has(word)).join(' ');

const PLACES = STATES.flatMap(([uf, name, cities]) => [
  { uf, text: toWords(name), city: undefined as string | undefined },
  ...cities.map((city) => ({ uf, text: toWords(city), city: city as string | undefined })),
]).sort((a, b) => b.text.length - a.text.length);

/** "2a CJM" e "2º CJM" valem como "2ª CJM". */
export const normalizeOrdinals = (query: string) => query.replace(/(\d+)[aoªº°](?=[\s/.,;:()-]|$)/gi, '$1ª');

export function findSearchPlace(query: string): SearchPlace | undefined {
  const text = toWords(query);
  // Sem acento, "para" no meio da frase é preposição, não o estado.
  const mentionsPara = text === 'para' || /pará(?!\p{L})/iu.test(query.normalize('NFC')) || / (?:do|no) para$/.test(text);
  const place = PLACES.find((item) => ` ${text} `.includes(` ${item.text} `) && (item.text !== 'para' || mentionsPara));
  const words = text.split(' ');
  const lastUf = STATES.find(([uf]) => uf.toLowerCase() === words[words.length - 1])?.[0];

  if (place || lastUf) {
    const uf = place?.uf ?? lastUf!;
    const remaining = (place ? ` ${text} `.replace(` ${place.text} `, ' ') : text).trim().split(' ');
    if (remaining[remaining.length - 1] === uf.toLowerCase()) remaining.pop();
    return { states: [uf], city: place?.city, rest: toKeywords(remaining.join(' ')) };
  }

  // Nome ainda incompleto, como "minas" ou "são pau".
  const started = text.length >= 4 ? PLACES.filter((item) => item.text.startsWith(text)) : [];
  return started.length > 0 ? { states: [...new Set(started.map((item) => item.uf))], rest: '', partial: true } : undefined;
}

export const servesPlace = (workplaceId: string, place: SearchPlace) =>
  NATIONWIDE.has(workplaceId) || place.states.includes('DF');

/** Região do ramo que atende o lugar ou a circunscrição buscada, para mostrar na opção. */
export function describeRegion(workplaceId: string, query: string, place?: SearchPlace): string | undefined {
  if (workplaceId === 'justica-militar') {
    const code = toWords(normalizeOrdinals(query)).match(/(\d+)ª? (?:cjm|circunscric)|cjm (\d+)/);
    const number = Number(code?.[1] ?? code?.[2]);
    if (CJM[number - 1]) {
      const names = CJM[number - 1].split(' ').map((uf) => STATES.find(([item]) => item === uf)![1]);
      return `${cjmName(number)}: ${names.join(', ').replace(/, ([^,]*)$/, ' e $1')}`;
    }
  }
  if (place?.states.length !== 1) return undefined;
  const [uf] = place.states;
  if (workplaceId === 'justica-eleitoral') return `TRE-${uf}`;
  const regional = REGIONAL[workplaceId];
  if (!regional) return undefined;
  // São Paulo tem dois TRTs, e Campinas é a sede do 15º.
  if (workplaceId === 'justica-do-trabalho' && place.city === 'Campinas') return regional.label(15);
  return regional.regions.flatMap((states, index) => (states.split(' ').includes(uf) ? [regional.label(index + 1)] : [])).join(' e ');
}
