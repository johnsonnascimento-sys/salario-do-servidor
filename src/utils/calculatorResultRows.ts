import type { CalculatorState, CourtConfig } from '../types';
import type { PayslipResultRow } from '../types/user';
import type { OccupationalPayMemory } from '../types/occupationalPay';
import { mapStateToAgencyParams } from '../services/agency/adapters/stateToParams';
import { isVrAqPeriod, resolveOrgCapabilities } from '../services/config/orgCapabilities';
import { getSpecificGratificationPayslipLabel } from './gratificationSelection';
import { buildMilitaryPayslipRows } from './militaryPayslip';
import { buildStateCivilPayslipRows } from './stateCivilPayslip';
import { buildBasicPayRows } from './remunerationPresentation';
import { resolveDailiesEmbarkationAdditional } from './dailiesRules';
import { formatUsd, isDailiesAbroad } from './dailiesAbroad';
import { thirteenthPaymentRows } from './thirteenthPresentation';
import { toCurrencyCents } from './calculations';
import { resolveCommissionGasSelection } from '../services/agency/engine/modules/commissionGas';

export function buildCalculatorResultRows(effectiveState: CalculatorState, courtConfig: CourtConfig, orgSlug?: string) {
    if (courtConfig.militaryPayroll && effectiveState.militaryMemory) {
        return { resultRows: buildMilitaryPayslipRows(effectiveState, courtConfig.militaryPayroll), dailiesResultRows: [] };
    }
    if (courtConfig.stateCivilPayroll) {
        const memory = effectiveState.stateCivilMemory;
        return { resultRows: memory ? buildStateCivilPayslipRows(memory) : [], dailiesResultRows: [] };
    }
    const rows = buildBasicPayRows(effectiveState);
    const isNovoAQ = isVrAqPeriod(effectiveState.periodo, courtConfig);

    if (effectiveState.gratEspecificaValor > 0) {
        const commissionGas = resolveCommissionGasSelection(courtConfig, effectiveState.commissionProfile, effectiveState.funcao);
        const label = getSpecificGratificationPayslipLabel(commissionGas ?? effectiveState.gratEspecificaTipo);
        rows.push({ label, value: effectiveState.gratEspecificaValor, type: 'C' });
    }

    if (effectiveState.aqTituloValor > 0) {
        const label = isNovoAQ ? 'AQ TÍTULOS (LEI 15.292)' : 'ADICIONAL QUALIFICAÇÃO (TÍTULO)';
        rows.push({ label, value: effectiveState.aqTituloValor, type: 'C' });
    }
    if (effectiveState.aqTreinoValor > 0) {
        const label = isNovoAQ ? 'AQ TREINAMENTO (LEI 15.292)' : 'ADICIONAL QUALIFICAÇÃO (TREINAMENTO)';
        rows.push({ label, value: effectiveState.aqTreinoValor, type: 'C' });
    }

    const isMpu = resolveOrgCapabilities(courtConfig).career.normativeProfile === 'mpu';

    if ((effectiveState.originRemuneration ?? 0) > 0) {
        rows.push({ label: isMpu ? 'REMUNERAÇÃO DE ORIGEM PAGA PELO MPU' : 'REMUNERAÇÃO DE ORIGEM PAGA PELO JUDICIÁRIO', value: effectiveState.originRemuneration!, type: 'C' });
    }
    if ((effectiveState.funcaoValor ?? 0) > 0) {
        const option = effectiveState.commissionMemory?.option;
        const funcaoLower = effectiveState.funcao.toLowerCase();
        const isCne = funcaoLower === 'cne';
        const label = option === 'full'
            ? (isCne ? 'CARGO DE NATUREZA ESPECIAL INTEGRAL' : 'CARGO EM COMISSÃO INTEGRAL')
            : option === 'effective_plus_65'
                ? (isCne ? 'CARGO DE NATUREZA ESPECIAL (OPÇÃO PELA REMUNERAÇÃO DE ORIGEM)' : 'CARGO EM COMISSÃO (OPÇÃO PELA REMUNERAÇÃO DE ORIGEM)')
                : isCne ? 'CARGO DE NATUREZA ESPECIAL'
                    : (funcaoLower.startsWith('cj') || funcaoLower.startsWith('cc')) ? 'CARGO EM COMISSÃO' : 'FUNÇÃO COMISSIONADA';
        rows.push({ label: `${label} - ${effectiveState.funcao.toUpperCase()}`, value: effectiveState.funcaoValor!, type: 'C' });
    }

    for (const entry of effectiveState.substitutionCalculatedEntries ?? []) {
        if (entry.total <= 0) continue;
        const label = entry.excluirIR ? 'EXCLUÍDO IR' : entry.isEA ? 'IR EA' : 'IR MENSAL';
        rows.push({ label: `SUBSTITUIÇÃO DE FUNÇÃO (${label})`, value: entry.total, type: 'C' });
    }
    for (const entry of effectiveState.overtimeCalculatedEntries ?? []) {
        if (entry.heTotal <= 0) continue;
        const label = entry.excluirIR ? 'EXCLUÍDO IR' : entry.isEA ? 'IR EA' : 'IR MENSAL';
        rows.push({ label: `SERVIÇO EXTRAORDINÁRIO (${label})`, value: entry.heTotal, type: 'C' });
    }
    for (const entry of effectiveState.nightShiftCalculatedEntries ?? []) {
        if (entry.valorBruto <= 0) continue;
        const label = entry.excluirIR ? 'EXCLUÍDO IR' : entry.isEA ? 'IR EA' : 'IR MENSAL';
        rows.push({ label: `ADICIONAL NOTURNO (${label})`, value: entry.valorBruto, type: 'C' });
    }

    if (!effectiveState.commissionProfile) {
        if (effectiveState.vpni_lei > 0) rows.push({ label: 'VPNI - LEI 9.527/97', value: effectiveState.vpni_lei, type: 'C' });
        if (effectiveState.vpni_decisao > 0) rows.push({ label: 'VPNI - DECISÃO JUDICIAL', value: effectiveState.vpni_decisao, type: 'C' });
        if (effectiveState.ats > 0) rows.push({ label: 'ADICIONAL TEMPO DE SERVIÇO', value: effectiveState.ats, type: 'C' });
    }

    const foodAllowance = effectiveState.auxAlimentacaoValor ??
        (effectiveState.commissionProfile ? effectiveState.commissionFoodAllowance ?? 0 : effectiveState.auxAlimentacao);
    if (foodAllowance > 0) {
        rows.push({
            label: (effectiveState.auxAlimentacaoValor !== undefined ? effectiveState.auxAlimentacaoRotulo
                : effectiveState.auxAlimentacaoProporcional ? effectiveState.auxAlimentacaoDetalhe : undefined) || 'AUXILIO-ALIMENTACAO',
            value: foodAllowance,
            type: 'C'
        });
    }

    if (effectiveState.auxPreEscolarValor > 0) rows.push({ label: 'AUXÍLIO PRÉ-ESCOLAR', value: effectiveState.auxPreEscolarValor, type: 'C' });
    if (effectiveState.auxTransporteValor > 0) rows.push({ label: 'AUXÍLIO-TRANSPORTE', value: effectiveState.auxTransporteValor, type: 'C' });
    const occupationalPays = (Array.isArray(effectiveState.occupationalPayMemories)
        ? effectiveState.occupationalPayMemories
        : effectiveState.occupationalPayMemory ? [effectiveState.occupationalPayMemory] : [])
        .filter((memory): memory is Extract<OccupationalPayMemory, { status: 'ready' }> => memory.status === 'ready');
    const occupationalIrMensalCents = occupationalPays.reduce(
        (sum, pay) => sum + toCurrencyCents(pay.irMensal ?? 0), 0,
    );
    occupationalPays.forEach((pay, index) => {
        const instanceSuffix = occupationalPays.length > 1 ? ` — INSTÂNCIA ${index + 1}` : '';
        const occupationalLabel = pay.label.toUpperCase();
        rows.push({
            label: occupationalLabel + instanceSuffix + (pay.tax === 'rra' ? ' (RRA)' : ''), value: pay.amount, type: 'C',
        });
    });
    const geccMonthly = effectiveState.geccMemory?.mensalAmount ?? effectiveState.geccValor ?? 0;
    const geccRra = effectiveState.geccMemory?.eaAmount ?? 0;
    if (geccMonthly > 0) rows.push({ label: 'GRATIFICAÇÃO POR ENCARGO DE CURSO OU CONCURSO', value: geccMonthly, type: 'C' });
    if (geccRra > 0) rows.push({ label: 'GRATIFICAÇÃO POR ENCARGO DE CURSO OU CONCURSO (RRA)', value: geccRra, type: 'C' });
    if (effectiveState.transporteIndenizacaoValor > 0) rows.push({ label: 'INDENIZAÇÃO DE TRANSPORTE', value: effectiveState.transporteIndenizacaoValor, type: 'C' });
    if (effectiveState.auxilioNatalidade > 0) rows.push({ label: 'AUXÍLIO-NATALIDADE', value: effectiveState.auxilioNatalidade, type: 'C' });
    if (effectiveState.auxilioMoradia > 0) rows.push({ label: 'AUXÍLIO-MORADIA', value: effectiveState.auxilioMoradia, type: 'C' });
    if (effectiveState.licencaValor > 0) rows.push({ label: 'INDENIZAÇÃO LICENÇA COMPENSATÓRIA — CUMULAÇÃO DE ACERVO', value: effectiveState.licencaValor, type: 'C' });
    if ((effectiveState.licencaBageValor ?? 0) > 0) rows.push({ label: 'INDENIZAÇÃO LICENÇA COMPENSATÓRIA — BAGÉ (RES. 366/2025)', value: effectiveState.licencaBageValor!, type: 'C' });
    if (effectiveState.gaactaValor > 0) rows.push({ label: 'INDENIZAÇÃO- GRAT AT ALTA COMPLEX TEC ADM (GAACTA) - EC', value: effectiveState.gaactaValor, type: 'C' });
    if (effectiveState.abonoPermanencia > 0) rows.push({ label: 'ABONO DE PERMANÊNCIA', value: effectiveState.abonoPermanencia, type: 'C' });
    if (effectiveState.ferias1_3 > 0) rows.push({ label: 'ADICIONAL 1/3 FÉRIAS', value: effectiveState.ferias1_3, type: 'C' });

    if (effectiveState.thirteenthMemory) rows.push(...thirteenthPaymentRows(effectiveState));
    else {
        if (effectiveState.adiant13Venc > 0) rows.push({ label: 'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA ATIVO EC', value: effectiveState.adiant13Venc, type: 'C', displayGroup: 'thirteenth-credit' });
        if (effectiveState.adiant13FC > 0) rows.push({ label: 'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA FC/CJ ATIVO EC', value: effectiveState.adiant13FC, type: 'C', displayGroup: 'thirteenth-credit' });
        if (effectiveState.segunda13Venc > 0) rows.push({ label: 'GRATIFICACAO NATALINA-2a PARCELA ATIVO EC', value: effectiveState.segunda13Venc, type: 'C', displayGroup: 'thirteenth-credit' });
        if (effectiveState.segunda13FC > 0) rows.push({ label: 'GRATIFICACAO NATALINA-2a PARCELA FC/CJ ATIVO EC', value: effectiveState.segunda13FC, type: 'C', displayGroup: 'thirteenth-credit' });
    }
    if (effectiveState.abonoPerm13 && effectiveState.abonoPerm13 > 0) {
        rows.push({ label: 'ABONO DE PERMANENCIA-GN (13o) EC 41/2003 ATIVO EC', value: effectiveState.abonoPerm13, type: 'C' });
    }

    if (effectiveState.pssMensal > 0) rows.push({ label: 'CONTRIBUIÇÃO RPPS (PSS)', value: effectiveState.pssMensal, type: 'D' });
    if ((effectiveState.inssMensal ?? 0) > 0) rows.push({ label: 'CONTRIBUIÇÃO RGPS (INSS)', value: effectiveState.inssMensal!, type: 'D' });
    if (effectiveState.pssEA > 0) rows.push({ label: 'CONTRIBUIÇÃO RPPS-EA', value: effectiveState.pssEA, type: 'D' });
    if (effectiveState.valFunprespNormal > 0) rows.push({ label: effectiveState.funprespParticipacao === 'vinculado' ? 'FUNPRESP-JUD CONTRIBUIÇÃO VINCULADA' : 'FUNPRESP-JUD CONTRIBUIÇÃO NORMAL', value: effectiveState.valFunprespNormal, type: 'D' });
    if (effectiveState.valFunprespFacultativa > 0) rows.push({ label: 'FUNPRESP-JUD CONTRIBUIÇÃO FACULTATIVA / APORTE EM FOLHA', value: effectiveState.valFunprespFacultativa, type: 'D' });
    if (effectiveState.valFunpresp > 0 && !effectiveState.valFunprespNormal && !effectiveState.valFunprespFacultativa) rows.push({ label: 'FUNPRESP-JUD', value: effectiveState.valFunpresp, type: 'D' });
    if (effectiveState.valFunprespEA > 0) rows.push({ label: 'FUNPRESP-JUD RETROATIVOS', value: effectiveState.valFunprespEA, type: 'D' });
    if (effectiveState.valFunpresp13 > 0) rows.push({ label: 'FUNPRESP-JUD GRATIFICAÇÃO NATALINA (13º)', value: effectiveState.valFunpresp13, type: 'D' });
    const heIrEA = Math.max(0, effectiveState.heIrEA || 0);
    const substIrEA = Math.max(0, effectiveState.substIrEA || 0);
    const nightShiftIrEA = effectiveState.adicionalNoturnoIrEA ?? 0;
    const geccIrMensal = effectiveState.geccMemory?.irMensal ?? 0;
    const geccIrEA = effectiveState.geccMemory?.irEA ?? 0;
    // Os efeitos marginais de HE e substituição podem se sobrepor. Só as parcelas
    // já alocadas pelo motor (GECC e adicionais ocupacionais) reduzem este saldo.
    const irMensalOutrasRubricas = Math.max(0,
        toCurrencyCents(effectiveState.irMensal) - toCurrencyCents(geccIrMensal) - occupationalIrMensalCents,
    ) / 100;
    if (irMensalOutrasRubricas > 0) rows.push({ label: 'IMPOSTO DE RENDA-EC (DEMAIS RUBRICAS)', value: irMensalOutrasRubricas, type: 'D' });
    occupationalPays.forEach((pay, index) => {
        const instanceSuffix = occupationalPays.length > 1 ? ` — INSTÂNCIA ${index + 1}` : '';
        const occupationalLabel = pay.label.toUpperCase();
        if (pay.irMensal) rows.push({ label: `IMPOSTO DE RENDA (${occupationalLabel}${instanceSuffix})`, value: pay.irMensal, type: 'D' });
        if (pay.irEA) rows.push({ label: `IMPOSTO DE RENDA-EA (${occupationalLabel}${instanceSuffix})`, value: pay.irEA, type: 'D' });
    });
    if (geccIrMensal > 0) rows.push({ label: 'IMPOSTO DE RENDA-EC (GECC)', value: geccIrMensal, type: 'D' });
    if (heIrEA > 0) rows.push({ label: 'IMPOSTO DE RENDA-EA (HORA EXTRA)', value: heIrEA, type: 'D' });
    if (substIrEA > 0) rows.push({ label: 'IMPOSTO DE RENDA-EA (SUBSTITUIÇÃO)', value: substIrEA, type: 'D' });
    if (nightShiftIrEA > 0) rows.push({ label: 'IMPOSTO DE RENDA-EA (ADICIONAL NOTURNO)', value: nightShiftIrEA, type: 'D' });
    if (geccIrEA > 0) rows.push({ label: 'IMPOSTO DE RENDA-EA (GECC)', value: geccIrEA, type: 'D' });

    effectiveState.rubricasExtras.filter(r => r.tipo === 'C' && r.isEA && !effectiveState.irEaCurrentYearKeys?.includes(`rubrica:${r.id}`)).forEach((rubrica, index) => {
        const value = effectiveState.irEaEntryTax?.[`rubrica:${rubrica.id}`] ?? 0;
        if (value > 0) rows.push({ label: `IMPOSTO DE RENDA-EA (${(rubrica.descricao.trim() || `RUBRICA MANUAL ${index + 1}`).toUpperCase()})`, value, type: 'D' });
    });

    if (effectiveState.irFerias > 0) rows.push({ label: 'IMPOSTO DE RENDA (FÉRIAS)', value: effectiveState.irFerias, type: 'D' });
    if ((effectiveState.commissionVacationWithholding ?? 0) > 0) {
        const regime = effectiveState.commissionMemory?.regime === 'rgps' ? 'RGPS (INSS)' : 'RPPS (PSS)';
        rows.push({ label: `CONTRIBUIÇÃO ${regime} — FÉRIAS`, value: effectiveState.commissionVacationWithholding!, type: 'D' });
    }
    if (effectiveState.feriasDesc && effectiveState.feriasDesc > 0) rows.push({ label: 'ADICIONAL 1/3 DE FÉRIAS (ANTECIPADO)', value: effectiveState.feriasDesc, type: 'D' });
    if (effectiveState.pss13 && effectiveState.pss13 > 0) rows.push({ label: 'CONTRIBUIÇÃO RPPS-GN(13º) ATIVO EC', value: effectiveState.pss13, type: 'D' });
    if ((effectiveState.inss13 ?? 0) > 0) rows.push({ label: 'CONTRIBUIÇÃO RGPS (INSS) — 13º', value: effectiveState.inss13!, type: 'D' });
    if (effectiveState.ir13 && effectiveState.ir13 > 0) rows.push({ label: 'IMPOSTO DE RENDA-GN(13º) EC', value: effectiveState.ir13, type: 'D' });
    if (!effectiveState.thirteenthMemory && effectiveState.debitoPrimeiraParcela13 > 0) rows.push({ label: 'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA (ABATIMENTO)', value: effectiveState.debitoPrimeiraParcela13, type: 'D', displayGroup: 'thirteenth-advance' });
    if (effectiveState.abateTetoMemory?.status === 'ready' && effectiveState.abateTetoMemory.amount > 0) {
        const label = effectiveState.abateTetoMemory.substitutionEstimate
            ? 'Abate-teto constitucional (estimado)' : 'Abate-teto constitucional';
        rows.push({ label, type: 'D', value: effectiveState.abateTetoMemory.amount });
    }
    if (effectiveState.auxTransporteDesc > 0) rows.push({ label: 'COTA-PARTE AUXÍLIO-TRANSPORTE', value: effectiveState.auxTransporteDesc, type: 'D' });
    if (effectiveState.consignableMarginMemory?.status === 'ready') {
        effectiveState.consignableMarginMemory.loans.forEach((loan, index) => {
            if (loan.valor <= 0) return;
            const label = loan.descricao.trim()
                ? `EMPRÉSTIMO CONSIGNADO — ${loan.descricao.trim().toUpperCase()}`
                : `EMPRÉSTIMO CONSIGNADO #${index + 1}`;
            rows.push({ label, value: loan.valor, type: 'D' });
        });
    } else if (
        (effectiveState.emprestimosConsignadosAtivo || (effectiveState.emprestimosConsignadosLista?.length ?? 0) > 0) &&
        Array.isArray(effectiveState.emprestimosConsignadosLista)
    ) {
        effectiveState.emprestimosConsignadosLista.forEach((loan, index) => {
            if (loan.valor <= 0) return;
            const label = loan.descricao.trim()
                ? `EMPRÉSTIMO CONSIGNADO — ${loan.descricao.trim().toUpperCase()}`
                : `EMPRÉSTIMO CONSIGNADO #${index + 1}`;
            rows.push({ label, value: loan.valor, type: 'D' });
        });
    } else if (effectiveState.emprestimos > 0) {
        rows.push({ label: 'CONSIGNAÇÕES / EMPRÉSTIMOS', value: effectiveState.emprestimos, type: 'D' });
    }
    if (effectiveState.planoSaudeValor > 0) {
        rows.push({
            label: (effectiveState.healthPlanMemory?.planName || 'PLANO DE SAÚDE').toUpperCase(),
            value: effectiveState.planoSaudeValor,
            type: 'D',
            displayGroup: 'health-plan',
        });
    } else if (effectiveState.planoSaude > 0) {
        rows.push({ label: 'PLANO DE SAÚDE', value: effectiveState.planoSaude, type: 'D' });
    }
    if (effectiveState.pensao > 0) rows.push({ label: 'PENSÃO ALIMENTÍCIA', value: effectiveState.pensao, type: 'D' });

    // Marca a origem das linhas de diárias sem confundi-las com rubricas manuais de mesmo nome.
    const dailiesStart = rows.length;
    const embarkationLabel = (courtConfig?.dailies?.embarkationLabel?.trim() || 'Adicional de embarque');
    const embarkationLabelUpper = embarkationLabel.toUpperCase();
    const dailiesParams = mapStateToAgencyParams(effectiveState, orgSlug || courtConfig.orgSlug || '', courtConfig);
    const exterior = isDailiesAbroad(effectiveState.diariasExterior, courtConfig?.dailies) ? effectiveState.diariasExteriorMemory : undefined;
    const diariasAdicionalEmbarque = exterior ? exterior.embarqueBrl : resolveDailiesEmbarkationAdditional({
        dailiesConfig: courtConfig?.dailies,
        embarkationType: dailiesParams.diariasEmbarque,
        trechosTransporte: dailiesParams.diariasTrechosTransporte,
        cidades: dailiesParams.diariasCidadesDestino,
        reducoes: dailiesParams.diariasReducoes
    });
    const veiculoProprioValor = effectiveState.diariasVeiculoProprioValor || 0;
    const diariasSemAdicionalEmbarque = Math.max(0, effectiveState.diariasBruto - diariasAdicionalEmbarque - veiculoProprioValor - (exterior?.diariasBrl ?? 0));

    if (diariasSemAdicionalEmbarque > 0) {
        rows.push({ label: `DIÁRIAS (SEM ${embarkationLabelUpper})`, value: diariasSemAdicionalEmbarque, type: 'C' });
    }
    if (exterior && exterior.diariasBrl > 0) {
        rows.push({ label: `DIÁRIAS NO EXTERIOR (${formatUsd(exterior.diariasUsd)})`, value: exterior.diariasBrl, type: 'C' });
    }
    if (diariasAdicionalEmbarque > 0) {
        rows.push({ label: `${embarkationLabelUpper} (DIÁRIAS)`, value: diariasAdicionalEmbarque, type: 'C' });
    }
    if (veiculoProprioValor > 0) {
        rows.push({ label: 'INDENIZAÇÃO VEÍCULO PRÓPRIO (DIÁRIAS)', value: veiculoProprioValor, type: 'C' });
    }
    if (effectiveState.diariasBruto > 0 && diariasSemAdicionalEmbarque <= 0 && diariasAdicionalEmbarque <= 0 && veiculoProprioValor <= 0 && !exterior) {
        rows.push({ label: 'DIÁRIAS', value: effectiveState.diariasBruto, type: 'C' });
    }
    if (effectiveState.diariasCorteLdo > 0) rows.push({ label: 'CORTE TETO LDO (DIÁRIAS)', value: effectiveState.diariasCorteLdo, type: 'D' });
    if (effectiveState.diariasGlosa > 0) rows.push({ label: 'ABATIMENTO BENEF. EXTERNO (ART. 4º)', value: effectiveState.diariasGlosa, type: 'D' });
    if (effectiveState.diariasDescAlim > 0) rows.push({ label: 'RESTITUIÇÃO AUX. ALIM. (DIÁRIAS)', value: effectiveState.diariasDescAlim, type: 'D' });
    if (effectiveState.diariasDescTransp > 0) rows.push({ label: 'RESTITUIÇÃO AUX. TRANSP. (DIÁRIAS)', value: effectiveState.diariasDescTransp, type: 'D' });

    const dailiesEnd = rows.length;

    effectiveState.rubricasExtras.forEach((r, index) => {
        if (r.valor <= 0) {
            return;
        }

        const descricaoBase = r.descricao.trim() || `${r.tipo === 'C' ? 'CREDITO' : 'DESCONTO'} MANUAL ${index + 1}`;
        const bases: string[] = [];
        if (r.incideIR) bases.push('BASE IR');
        if (r.isEA) bases.push(effectiveState.irEaCurrentYearKeys?.includes(`rubrica:${r.id}`) ? 'BASE IR' : 'BASE IR (EA)');
        if (effectiveState.commissionProfile?.kind === 'exclusive_cj' && r.incideINSS) bases.push('BASE INSS');
        if (!effectiveState.commissionProfile) {
            if (r.incidePSS) bases.push('BASE PSS');
            if (r.pssCompetenciaSeparada) bases.push('BASE PSS (EA)');
            if (r.incideFunpresp) bases.push('BASE FUNPRESP');
            if (r.funprespCompetenciaSeparada) bases.push('FUNPRESP POR COMPETÊNCIA');
        }
        const sufixoBase = bases.length > 0 ? ` (${bases.join(' | ')})` : '';

        rows.push({
            label: `${descricaoBase}${sufixoBase}`.toUpperCase(),
            value: r.valor,
            type: r.tipo
        });
    });

    const postedRows = rows.map((row, index): PayslipResultRow => ({
        ...row,
        value: toCurrencyCents(row.value) / 100,
        ...(index >= dailiesStart && index < dailiesEnd ? { paymentGroup: 'dailies' } : {}),
    })).filter(row => row.value > 0);
    const dailiesResultRows = postedRows.filter(row => row.paymentGroup === 'dailies');
    const creditRows = postedRows.filter(row => row.type === 'C');
    const debitRows = postedRows.filter(row => row.type === 'D');
    return { resultRows: [...creditRows, ...debitRows], dailiesResultRows };
}
