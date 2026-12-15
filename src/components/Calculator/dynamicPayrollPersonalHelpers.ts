import { CalculatorState, Rubrica } from '../../types';
import { isActiveSpecificGratification } from '../../utils/gratificationSelection';

export const PERSONAL_ADVANTAGES = ['VPNI', 'ATS'] as const;
export type PersonalAdvantageName = typeof PERSONAL_ADVANTAGES[number];

export const getPersonalAdvantage = (rubrica: Rubrica): PersonalAdvantageName | undefined => {
    if (rubrica.tipo !== 'C') return undefined;
    if (rubrica.vantagemPessoal !== undefined) return rubrica.vantagemPessoal ?? undefined;
    const prefix = rubrica.descricao?.trim().match(/^(VPNI|ATS)\b/i)?.[0].toUpperCase();
    return PERSONAL_ADVANTAGES.find(name => name === prefix);
};

export const personalAdvantageDefaults = (name: PersonalAdvantageName): Omit<Rubrica, 'id'> => ({
    vantagemPessoal: name,
    descricao: name,
    valor: 0,
    tipo: 'C',
    incideIR: true,
    incidePSS: true,
    isEA: false,
    pssCompetenciaSeparada: false
});

export const buildPersonalAdvantageRubrics = (rubricasExtras: Rubrica[]) => {
    const fixedTitles = new Map<string, string>();
    const personalRubrics = PERSONAL_ADVANTAGES.flatMap(name => {
        const saved = rubricasExtras.filter(rubrica => getPersonalAdvantage(rubrica) === name);
        const cards = saved.length ? saved : [{
            id: `vantagem-pessoal-${name.toLowerCase()}`,
            ...personalAdvantageDefaults(name)
        }];
        for (const card of name === 'VPNI' ? cards : cards.slice(0, 1)) fixedTitles.set(card.id, name);
        return cards.map(rubrica => ({ ...rubrica, vantagemPessoal: name }));
    });
    const otherRubrics = rubricasExtras.filter(rubrica => !getPersonalAdvantage(rubrica));

    return { personalRubrics, fixedTitles, otherRubrics };
};

export const calculateSpecificGratificationPreview = ({
    state,
    baseVencimento,
    funcaoAtualValor,
    specificGratificationRate
}: {
    state: CalculatorState;
    baseVencimento: number;
    funcaoAtualValor: number;
    specificGratificationRate: number;
}): number => {
    if (!isActiveSpecificGratification(state.gratEspecificaTipo)) {
        return 0;
    }
    let baseGrat = 0;
    if (state.gratIncideVencimento !== false) baseGrat += baseVencimento;
    if (state.gratIncideGAJ) baseGrat += (state.gaj || 0);
    if (state.gratIncideFuncao) baseGrat += funcaoAtualValor;
    if (state.gratIncideAQTitulo) baseGrat += (state.aqTituloValor || 0);
    if (state.gratIncideAQTreino) baseGrat += (state.aqTreinoValor || 0);
    if (state.gratIncideVPNI) baseGrat += ((state.vpni_lei || 0) + (state.vpni_decisao || 0));
    if (state.gratIncideATS) baseGrat += (state.ats || 0);
    if (state.gratIncideAbono && state.recebeAbono) {
        baseGrat += (Number(state.abonoPermanencia) || Number(state.pssMensal) || 0);
    }
    if (state.gratRubricasInclusas && Array.isArray(state.rubricasExtras)) {
        state.rubricasExtras
            .filter(r => r.tipo === 'C' && state.gratRubricasInclusas?.[r.id] === true)
            .forEach(r => {
                baseGrat += (r.valor || 0);
            });
    }
    if (state.gratOutrasParcelas && state.gratOutrasParcelas > 0) {
        baseGrat += state.gratOutrasParcelas;
    }
    return Math.round(baseGrat * specificGratificationRate * 100) / 100;
};
