import { useMemo } from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import { getTablesForPeriod } from '../../../utils/calculations';
import { specificCreditAmountsFromState, specificCreditParts, specificCreditReferenceId } from '../../../utils/specificCredits';

const roundCurrency = (value: number) => Math.round(value * 100) / 100;

// Values displayed by the composition editor. The official preview comes from useVacationPreview.
export function useVacationComposition(state: CalculatorState, courtConfig?: CourtConfig) {
    const noFunctionCode = courtConfig?.careerCatalog?.noFunctionCode;
    const origemNasFerias = state.commissionProfile?.kind === 'external' && state.commissionProfile.vacationPaysOriginRemuneration
        ? state.originRemuneration || 0 : 0;
    const funcaoValorBruta = useMemo(() => {
        if (state.commissionProfile) return state.funcaoValor || 0;
        if (!state.funcao || state.funcao === noFunctionCode || !courtConfig?.bases?.funcoes) {
            return 0;
        }
        return getTablesForPeriod(state.periodo, courtConfig).funcoes[state.funcao] || 0;
    }, [state.commissionProfile, state.funcaoValor, state.funcao, state.periodo, noFunctionCode, courtConfig]);

    const temAbonoAtivo = !state.commissionProfile && Boolean(state.recebeAbono);
    const valorAbono = temAbonoAtivo
        ? (Number(state.abonoPermanencia) || Number(state.pssMensal) || 0)
        : 0;

    const creditRubricas = useMemo(() => {
        return (state.rubricasExtras || []).filter(r => r.tipo === 'C');
    }, [state.rubricasExtras]);

    const specificCredits = useMemo(() => specificCreditParts(specificCreditAmountsFromState(state), courtConfig).map(part => ({
        id: specificCreditReferenceId(part.key), credit: part.key, descricao: part.label, valor: part.valor,
    })), [state.gaactaAtivo, state.gaactaValor, state.licencaDias, state.licencaValor, state.licencaBage, state.licencaBageValor, courtConfig]);

    // Incidências das parcelas padrão e dinâmicas
    const incideVenc = state.feriasIncideVencimento !== false;
    const incideGAJ = state.feriasIncideGAJ !== false;
    const incideFuncao = state.feriasIncideFuncao !== false;
    const incideAQTitulo = state.feriasIncideAQTitulo !== false;
    const incideAQTreino = state.feriasIncideAQTreino !== false;
    const incideVPNI = state.feriasIncideVPNI !== false;
    const incideATS = state.feriasIncideATS !== false;
    const incideGrat = state.feriasIncideGrat !== false;
    const incideAbono = state.feriasIncideAbono !== false;

    // Base apurada da remuneração de férias com as seleções dinâmicas
    const totalBaseApurada = useMemo(() => {
        let total = 0;
        if (incideVenc) total += state.commissionProfile ? origemNasFerias : (state.vencimento || 0);
        if (!state.commissionProfile && incideGAJ) total += (state.gaj || 0);
        if (incideFuncao) total += funcaoValorBruta;
        if (!state.commissionProfile && incideAQTitulo) total += (state.aqTituloValor || 0);
        if (!state.commissionProfile && incideAQTreino) total += (state.aqTreinoValor || 0);
        if (!state.commissionProfile && incideGrat) total += (state.gratEspecificaValor || 0);
        if (!state.commissionProfile && incideVPNI) total += (state.vpni_lei || 0) + (state.vpni_decisao || 0);
        if (!state.commissionProfile && incideATS) total += (state.ats || 0);
        if (incideAbono && temAbonoAtivo) total += valorAbono;

        if (state.feriasRubricasInclusas && Array.isArray(state.rubricasExtras)) {
            state.rubricasExtras
                .filter(r => r.tipo === 'C' && state.feriasRubricasInclusas?.[r.id] === true)
                .forEach(r => {
                    total += (r.valor || 0);
                });
        }

        total += specificCredits.reduce((sum, part) => sum + (state.feriasRubricasInclusas?.[part.id] ? part.valor : 0), 0);

        if (state.feriasOutrasParcelas && state.feriasOutrasParcelas > 0) {
            total += state.feriasOutrasParcelas;
        }

        return roundCurrency(total);
    }, [
        incideVenc,
        incideGAJ,
        incideFuncao,
        funcaoValorBruta,
        incideAQTitulo,
        incideAQTreino,
        incideGrat,
        incideVPNI,
        incideATS,
        incideAbono,
        temAbonoAtivo,
        valorAbono,
        state.vencimento,
        state.commissionProfile,
        origemNasFerias,
        state.gaj,
        state.aqTituloValor,
        state.aqTreinoValor,
        state.gratEspecificaValor,
        state.vpni_lei,
        state.vpni_decisao,
        state.ats,
        state.feriasRubricasInclusas,
        specificCredits,
        state.rubricasExtras,
        state.feriasOutrasParcelas
    ]);

    const tercoCalculado = useMemo(() => {
        return roundCurrency(totalBaseApurada / 3);
    }, [totalBaseApurada]);

    return { origemNasFerias, funcaoValorBruta, temAbonoAtivo, valorAbono, creditRubricas, specificCredits, totalBaseApurada, tercoCalculado };
}
