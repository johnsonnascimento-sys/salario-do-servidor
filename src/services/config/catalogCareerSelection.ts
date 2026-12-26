import type { CalculatorState, CourtConfig } from '../../types';
import { militaryRankGroups } from '../agency/adapters/militaryStateToParams';

/** Parâmetro do endereço do simulador com o cargo encontrado na busca. */
export const CAREER_PARAM = 'cargo';

type CareerSelection = { cargo: string } | { padrao: string };

// Termos genéricos (Policial Militar, Praça PM, Oficial PM, Policial Judicial) não escolhem cargo.
// Sigla ou nome sem classe abre no primeiro nível: Sargento é o 3º, Tenente é o 2º, Cadete é o 1º ano.
const RANKS: Record<string, string[]> = {
  'Soldado': ['Soldado', 'Sd PM'],
  'Aluno-Soldado': ['Aluno-Soldado', 'Al Sd PM'],
  'Cabo': ['Cabo', 'Cb PM'],
  '3º Sargento': ['3º Sargento', '3º Sgt PM', 'Sargento', 'Sgt PM'],
  '2º Sargento': ['2º Sargento', '2º Sgt PM'],
  '1º Sargento': ['1º Sargento', '1º Sgt PM'],
  'Subtenente': ['Subtenente', 'Subten PM'],
  'Aluno-Oficial 1º ano': ['Aluno-Oficial', 'Al Of PM', 'Cadete', 'Cad PM'],
  'Aspirante a Oficial': ['Aspirante a Oficial', 'Asp Of PM'],
  '2º Tenente': ['2º Tenente', '2º Ten PM', 'Tenente', 'Ten PM'],
  '1º Tenente': ['1º Tenente', '1º Ten PM'],
  'Capitão': ['Capitão', 'Cap PM'],
  'Major': ['Major', 'Maj PM'],
  'Tenente-Coronel': ['Tenente-Coronel', 'Ten Cel PM'],
  'Coronel': ['Coronel', 'Cel PM'],
  'Comandante-Geral': ['Comandante-Geral', 'Cmt G PM'],
};

// Inspetor e Agente de Polícia Judicial seguem a Resolução CNJ nº 344/2020.
const CARGOS: Record<string, string[]> = {
  analista: ['Analista Judiciário', 'Oficial de Justiça', 'Oficial de Justiça Avaliador Federal', 'Inspetor de Polícia Judicial', 'Analista do MPU', 'Perito do MPU'],
  tecnico: ['Técnico Judiciário', 'Agente de Polícia Judicial', 'Técnico do MPU'],
  auxiliar: ['Auxiliar Judiciário'],
};

const SELECTIONS = new Map<string, CareerSelection>([
  ...Object.entries(RANKS).flatMap(([padrao, names]) => names.map(name => [name, { padrao }] as const)),
  ...Object.entries(CARGOS).flatMap(([cargo, names]) => names.map(name => [name, { cargo }] as const)),
]);

/** Primeiro cargo da lista que o simulador sabe selecionar, já no formato do endereço. */
export function careerSearchSuffix(matchedCareers: string[]): string {
  const career = matchedCareers.find(name => SELECTIONS.has(name));
  return career ? `?${CAREER_PARAM}=${encodeURIComponent(career)}` : '';
}

/** Campos do simulador para o cargo pedido; nulo quando a configuração do órgão não o tem. */
export function resolveCareerSelection(
  career: string,
  config: CourtConfig
): Partial<Pick<CalculatorState, 'cargo' | 'padrao'>> | null {
  const selection = SELECTIONS.get(career);
  if (!selection) return null;
  if ('cargo' in selection) {
    return !config.militaryPayroll && config.bases?.salario?.[selection.cargo] ? { cargo: selection.cargo } : null;
  }
  if (!config.militaryPayroll) return null;
  const group = militaryRankGroups(config).find(item => item.padroes.some(([name]) => name === selection.padrao));
  return group ? { cargo: group.cargo, padrao: selection.padrao } : null;
}
