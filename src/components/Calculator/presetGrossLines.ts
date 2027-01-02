import { consignableMarginRateIssue } from '../../services/agency/engine/modules/consignableMarginCalculations';
import { formatNightShiftRule } from '../../utils/nightShiftLabels';
import { formatCurrency } from '../../utils/calculations';
import { unifiedThirteenthLines } from '../../utils/thirteenthPresentation';
import { resolveSecondThirteenthMode } from '../../services/agency/engine/modules/thirteenthModes';
import { getSpecificGratificationShortLabel, isActiveSpecificGratification } from '../../utils/gratificationSelection';
import { CalculatorState, CourtConfig } from '../../types';
import { formatCalendarRanges } from '../../utils/calendarDaySelection';
import { buildOvertimeGrossLines } from './presetGrossLinesOvertime';
import { buildDailiesGrossLines } from './presetGrossLinesDailies';
import { buildHealthPlanGrossLines, buildHousingAllowanceGrossLines } from './presetGrossLinesBenefits';
import {
    buildCardTaxSummary,
    PresetGrossLine,
    PresetInstance,
    roundCurrency
} from './dynamicPayrollForm.helpers';

interface BuildPresetGrossLinesParams {
    instance: PresetInstance;
    state: CalculatorState;
    courtConfig: CourtConfig;
    currentTables: {
        valorVR?: number;
        funcoes: Record<string, number>;
    };
    isNovoAQ: boolean;
    noFunctionCode: string;
    currentFunctionValue: number;
    gratificacaoEspecificaCalculada: number;
}

export const buildPresetGrossLines = ({
    instance,
    state,
    courtConfig,
    currentTables,
    isNovoAQ,
    noFunctionCode,
    currentFunctionValue,
    gratificacaoEspecificaCalculada
}: BuildPresetGrossLinesParams): PresetGrossLine[] => {
    switch (instance.presetId) {
        case 'aq': {
            const tituloLabel = isNovoAQ ? 'AQ Títulos (Lei 15.292)' : 'AQ Títulos';
            const treinoLabel = isNovoAQ ? 'AQ Treinamento (Lei 15.292)' : 'AQ Treinamento';
            const lines = buildCardTaxSummary(
                [
                    { label: tituloLabel, value: state.aqTituloValor || 0 },
                    { label: treinoLabel, value: state.aqTreinoValor || 0 }
                ],
                'Total AQ',
                state.aqIr || 0,
                state.aqPss || 0
            );
            return isNovoAQ
                ? [{ label: 'Valor de referência (VR)', value: roundCurrency(currentTables.valorVR || 0) }, ...lines]
                : lines;
        }
        case 'gratificacao':
            return buildCardTaxSummary(
                [{ label: 'Gratificação específica', value: gratificacaoEspecificaCalculada }],
                'Gratificação específica',
                state.gratIr || 0,
                state.gratPss || 0
            );
        case 'vantagens':
            return buildCardTaxSummary(
                [
                    { label: 'VPNI (Lei)', value: state.vpni_lei || 0 },
                    { label: 'VPNI (Decisão)', value: state.vpni_decisao || 0 },
                    { label: 'ATS', value: state.ats || 0 }
                ],
                'Total vantagens',
                state.vantagensIr || 0,
                state.vantagensPss || 0
            );
        case 'abono':
            return buildCardTaxSummary(
                [{ label: 'Abono de permanência', value: state.abonoPermanencia || 0 }],
                'Abono de permanência',
                state.abonoIr || 0,
                0
            );
        case 'ferias': {
            const gross = roundCurrency(state.ferias1_3 || 0);
            const ir = roundCurrency(state.irFerias || 0);
            const advance = roundCurrency(state.feriasDesc || 0);
            return [
                { label: 'Adicional 1/3 férias Bruto', value: gross, cardAmount: 'gross' },
                { label: 'Desconto IR (Adicional 1/3 férias)', value: ir, isDiscount: true },
                { label: 'Desconto de férias antecipadas', value: advance, isDiscount: true },
                { label: 'Adicional 1/3 férias Liquido', value: roundCurrency(gross - ir - advance), cardAmount: 'net' }
            ];
        }
        case 'decimo': {
            if (state.thirteenthMemory) return unifiedThirteenthLines(state);
            if (state.commissionProfile) {
                const first = roundCurrency((state.adiant13Venc || 0) + (state.adiant13FC || 0));
                const second = roundCurrency((state.segunda13Venc || 0) + (state.segunda13FC || 0) + (state.abonoPerm13 || 0));
                const ir = roundCurrency(state.ir13 || 0);
                const inss = roundCurrency(state.inss13 || 0);
                const pss = roundCurrency(state.pss13 || 0);
                return [
                    { label: '1ª parcela bruta', value: first },
                    { label: '2ª parcela bruta', value: second },
                    { label: 'Desconto IR (Total 13º salário)', value: ir, isDiscount: true },
                    { label: 'Desconto INSS (Total 13º salário)', value: inss, isDiscount: true },
                    { label: 'Desconto PSS (Total 13º salário)', value: pss, isDiscount: true },
                    { label: 'Total 13º salário Bruto 1ª Parcela', value: first },
                    { label: 'Total 13º salário Líquido 1ª Parcela', value: first },
                    { label: 'Total 13º salário Bruto 2ª Parcela', value: second },
                    { label: 'Total 13º salário Líquido 2ª Parcela', value: roundCurrency(second - ir - inss - pss) },
                    { label: 'Total 13º salário Bruto', value: roundCurrency(first + second), cardAmount: 'gross' },
                    { label: 'Total 13º salário Líquido', value: roundCurrency(first + second - ir - inss - pss), cardAmount: 'net' }
                ];
            }
            const primeira13VencBruto = roundCurrency(state.adiant13Venc || 0);
            const primeira13FcBruto = roundCurrency(state.adiant13FC || 0);
            const segunda13VencBruto = roundCurrency(state.segunda13Venc || 0);
            const segunda13FcBruto = roundCurrency(state.segunda13FC || 0);
            const abono13Bruto = roundCurrency(state.abonoPerm13 || 0);
            const ir13 = roundCurrency(Math.max(0, state.ir13 || 0));
            const pss13 = roundCurrency(Math.max(0, state.pss13 || 0));
            const funpresp13 = roundCurrency(Math.max(0, state.valFunpresp13 || 0));
            const totalDescontos13 = roundCurrency(ir13 + pss13 + funpresp13);
            const baseSegundaParcela = roundCurrency(segunda13VencBruto + segunda13FcBruto);
            const incluiVenc = resolveSecondThirteenthMode(state.segunda13ModoVenc, state.segunda13Venc, state.manualAdiant13, state.tipoCalculo === 'nov') !== 'excluir';
            const incluiFC = resolveSecondThirteenthMode(state.segunda13ModoFC, state.segunda13FC, state.manualAdiant13, state.tipoCalculo === 'nov') !== 'excluir';
            const advanceVenc = incluiVenc ? primeira13VencBruto : 0;
            const advanceFC = incluiFC ? primeira13FcBruto : 0;
            const advances = advanceVenc + advanceFC;
            const proporcaoSegundaVenc = baseSegundaParcela > 0 ? segunda13VencBruto / baseSegundaParcela : advances > 0 ? advanceVenc / advances : 0;
            const descontoSegundaVenc = roundCurrency(totalDescontos13 * proporcaoSegundaVenc);
            const descontoSegundaFc = roundCurrency(Math.max(0, totalDescontos13 - descontoSegundaVenc));
            const primeira13VencLiquido = primeira13VencBruto;
            const primeira13FcLiquido = primeira13FcBruto;
            const segunda13VencLiquido = roundCurrency(segunda13VencBruto - descontoSegundaVenc);
            const segunda13FcLiquido = roundCurrency(segunda13FcBruto - descontoSegundaFc);
            const abono13Liquido = abono13Bruto;
            const totalPrimeiraParcelaBruto = roundCurrency(primeira13VencBruto + primeira13FcBruto);
            const totalPrimeiraParcelaLiquido = roundCurrency(primeira13VencLiquido + primeira13FcLiquido);
            const totalSegundaParcelaBruto = roundCurrency(segunda13VencBruto + segunda13FcBruto);
            const totalSegundaParcelaLiquido = roundCurrency(segunda13VencLiquido + segunda13FcLiquido);
            const total13Bruto = roundCurrency(
                primeira13VencBruto + primeira13FcBruto + segunda13VencBruto + segunda13FcBruto + abono13Bruto
            );
            const total13Liquido = roundCurrency(
                primeira13VencLiquido + primeira13FcLiquido + segunda13VencLiquido + segunda13FcLiquido + abono13Liquido
            );

            return [
                { label: '1ª parcela vencimento Bruto', value: primeira13VencBruto },
                { label: '1ª parcela FC/CJ Bruto', value: primeira13FcBruto },
                { label: '2ª parcela vencimento Bruto', value: segunda13VencBruto },
                { label: '2ª parcela FC/CJ Bruto', value: segunda13FcBruto },
                { label: 'Abono 13º Bruto', value: abono13Bruto },
                { label: 'Desconto IR (Total 13º salário)', value: ir13, isDiscount: true },
                { label: 'Desconto PSS (Total 13º salário)', value: pss13, isDiscount: true },
                { label: 'Desconto Funpresp (Total 13º salário)', value: funpresp13, isDiscount: true },
                { label: '1ª parcela vencimento Líquido', value: primeira13VencLiquido },
                { label: '1ª parcela FC/CJ Líquido', value: primeira13FcLiquido },
                { label: '2ª parcela vencimento Líquido', value: segunda13VencLiquido },
                { label: '2ª parcela FC/CJ Líquido', value: segunda13FcLiquido },
                { label: 'Abono 13º Líquido', value: abono13Liquido },
                { label: 'Total 13º salário Bruto', value: total13Bruto, cardAmount: 'gross' },
                { label: 'Total 13º salário Líquido', value: total13Liquido, cardAmount: 'net' },
                { label: 'Total 13º salário Bruto 1ª Parcela', value: totalPrimeiraParcelaBruto },
                { label: 'Total 13º salário Líquido 1ª Parcela', value: totalPrimeiraParcelaLiquido },
                { label: 'Total 13º salário Bruto 2ª Parcela', value: totalSegundaParcelaBruto },
                { label: 'Total 13º salário Líquido 2ª Parcela', value: totalSegundaParcelaLiquido }
            ];
        }
        case 'hora_extra':
            return buildOvertimeGrossLines(instance, state, courtConfig);
        case 'adicional_noturno': {
            const entries = state.nightShiftCalculatedEntries ?? [];
            const entry = instance.nightShiftEntryId ? entries.find(item => item.id === instance.nightShiftEntryId) : entries[0];
            if (!entry) return [];
            const bruto = entry.valorBruto;
            const mensalBase = entries.filter(item => !item.isEA && !item.excluirIR).reduce((sum, item) => sum + item.valorBruto, 0);
            const ir = entry.excluirIR ? 0 : entry.isEA
                ? (state.irEaEntryTax?.[`noturno:${entry.id}`] ?? 0)
                : roundCurrency(mensalBase > 0 ? (state.adicionalNoturnoIrMensal || 0) * bruto / mensalBase : 0);
            const isCurrentYearEa = state.irEaCurrentYearKeys?.includes(`noturno:${entry.id}`);
            const irLabel = entry.isEA
                ? 'Desconto IR-EA (Adicional noturno)'
                : isCurrentYearEa
                    ? 'Desconto IR mensal (mesmo ano da folha — sem RRA)'
                    : 'Desconto IR (Adicional noturno)';
            const rateLabel = `${(entry.aliquota * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
            return [
                ...(entry.valorHoraNormal > 0 ? [
                    { label: `Valor da Hora Normal (divisor ${entry.divisor})`, value: entry.valorHoraNormal },
                    { label: `Adicional Noturno unitário (+${rateLabel})`, value: entry.valorAdicionalHora },
                ] : []),
                {
                    label: `Horas noturnas computadas (${formatNightShiftRule({ ...courtConfig.nightShift!, reducedHourMinutes: entry.minutosHoraNoturna }).hour})`,
                    value: entry.horasComputadas,
                    displayValue: `${entry.horasComputadas.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} h`
                },
                { label: irLabel, value: ir, isDiscount: true },
                { label: 'Desconto PSS (Adicional noturno)', value: 0, isDiscount: true },
                { label: 'Total adicional noturno Bruto', value: bruto, cardAmount: 'gross' },
                { label: 'Total adicional noturno Líquido', value: roundCurrency(Math.max(0, bruto - ir)), cardAmount: 'net' },
            ];
        }
        case 'substituicao': {
            const entries = state.substitutionCalculatedEntries ?? [];
            const entry = instance.substitutionEntryId ? entries.find(item => item.id === instance.substitutionEntryId) : entries[0];
            if (!entry) return [];
            const estimate = state.abateTetoMemory;
            const ceilingDiscount = estimate?.substitutionEstimate?.entryId === entry.id ? estimate.amount : 0;
            const mensalBase = entries.filter(item => !item.isEA && !item.excluirIR).reduce((sum, item) => sum + item.total, 0);
            const pssBase = entries.filter(item => item.pssIsEA).reduce((sum, item) => sum + item.total, 0);
            const ir = entry.excluirIR ? 0 : entry.isEA
                ? (state.irEaEntryTax?.[`subst:${entry.id}`] ?? 0)
                : roundCurrency(mensalBase > 0 ? (state.substIrMensal || 0) * entry.total / mensalBase : 0);
            const pss = roundCurrency(entry.pssIsEA && pssBase > 0 ? (state.substPss || 0) * entry.total / pssBase : 0);
            const isCurrentYearEa = state.irEaCurrentYearKeys?.includes(`subst:${entry.id}`);
            const irLabel = entry.isEA
                ? 'Desconto IR-EA (Substituição)'
                : isCurrentYearEa
                    ? 'Desconto IR mensal (mesmo ano da folha — sem RRA)'
                    : 'Desconto IR (Substituição)';
            const formatDate = (value: string) => value.split('-').reverse().join('/');
            const details = entry.detalhamentoPorFuncao || [];
            const functionLines: PresetGrossLine[] = details.flatMap(detail => {
                const month = detail.competenciaExercicio?.split('-').reverse().join('/');
                const multiple = details.some(other => other !== detail && other.funcao === detail.funcao);
                const splitMonth = multiple && details.some(other => other !== detail && other.funcao === detail.funcao &&
                    other.competenciaExercicio === detail.competenciaExercicio);
                const title = [detail.funcao.toUpperCase(), multiple && month,
                    splitMonth && detail.tabelaRemuneratoria && `Tabela ${detail.tabelaRemuneratoria.periodo}`].filter(Boolean).join(' · ');
                return [
                    ...(detail.periodo ? [{
                        label: `${title} — Período de substituição`, value: 0,
                        displayValue: detail.periodo.dataInicio === detail.periodo.dataFim ? formatDate(detail.periodo.dataInicio)
                            : `${formatDate(detail.periodo.dataInicio)} a ${formatDate(detail.periodo.dataFim)}`
                    }] : []),
                    ...(detail.intervalos ? [{
                        label: `${title} — Datas de substituição`, value: 0,
                        displayValue: detail.intervalos.map(range => range.dataInicio === range.dataFim ? formatDate(range.dataInicio)
                            : `${formatDate(range.dataInicio)} a ${formatDate(range.dataFim)}`).join(', ')
                    }] : []),
                    ...(detail.tabelaRemuneratoria ? [{
                        label: `${title} — Tabela remuneratória`, value: 0,
                        displayValue: [
                            detail.tabelaRemuneratoria.referencia === 'exercicio' ? 'Mês de exercício' : 'Mês do pagamento',
                            detail.tabelaRemuneratoria.rotulo || `Tabela ${detail.tabelaRemuneratoria.periodo}`,
                            detail.tabelaRemuneratoria.vigencia && `Vigência desde ${formatDate(detail.tabelaRemuneratoria.vigencia)}`
                        ].filter(Boolean).join(' · ')
                    }] : []),
                    { label: `${title} — Dias de substituição`, value: 0, displayValue: detail.dias.toLocaleString('pt-BR') },
                    { label: `${title} — Valor da função substituída`, value: detail.valorDestino },
                    {
                        label: entry.gratificacaoAbatida === false && isActiveSpecificGratification(state.gratEspecificaTipo)
                            ? `${title} — Base de abatimento (função atual — sem desconto de ${getSpecificGratificationShortLabel(state.gratEspecificaTipo)})`
                            : `${title} — Base de abatimento (função atual e gratificação específica)`,
                        value: detail.baseAbatimento
                    },
                    { label: `${title} — Diferença mensal`, value: detail.diferencaMensal },
                    { label: `${title} — Divisor aplicado`, value: 0, displayValue: detail.divisor.toLocaleString('pt-BR') },
                    { label: `${title} — Subtotal por dias${entry.origemValor === 'manual' ? ' (referência)' : ''}`, value: detail.subtotal },
                ];
            });
            return [
                ...functionLines,
                ...(entry.origemValor === 'manual' ? [
                    { label: 'Total por dias (referência; não somado ao valor documentado)', value: entry.totalPorDias },
                    { label: 'Valor bruto documentado utilizado', value: entry.total },
                ] : []),
                { label: 'Total substituição Bruto', value: entry.total, cardAmount: 'gross' },
                ...(ceilingDiscount > 0 ? [{ label: 'Abate-teto na substituição (estimado)', value: ceilingDiscount, isDiscount: true }] : []),
                { label: irLabel, value: ir, isDiscount: true },
                { label: 'Desconto PSS (Substituição)', value: pss, isDiscount: true },
                { label: 'Total substituição Líquido', value: roundCurrency(Math.max(0, entry.total - ir - pss - ceilingDiscount)), cardAmount: 'net' },
            ];
        }
        case 'licenca':
            return buildCardTaxSummary(
                [{ label: 'Licença compensatória', value: state.licencaValor || 0 }],
                'Licença compensatória',
                0,
                0
            );
        case 'aux_transporte': {
            const transporteBruto = roundCurrency(state.auxTransporteValor || 0);
            const cotaParte = roundCurrency(state.auxTransporteDesc || 0);
            return [
                { label: 'Auxílio-transporte Bruto', value: transporteBruto },
                { label: 'Cota-parte transporte', value: cotaParte, isDiscount: true },
                { label: 'Desconto IR (Auxílio-transporte)', value: 0, isDiscount: true },
                { label: 'Desconto PSS (Auxílio-transporte)', value: 0, isDiscount: true },
                { label: 'Auxílio-transporte Líquido', value: roundCurrency(Math.max(0, transporteBruto - cotaParte)) }
            ];
        }
        case 'periculosidade':
        case 'penosidade':
        case 'insalubridade': {
            const memory = state.occupationalPayMemories?.find(item => item && 'entryId' in item && item.entryId === instance.occupationalPayEntryId)
                ?? (state.occupationalPayMemory && 'entryId' in state.occupationalPayMemory && state.occupationalPayMemory.entryId === instance.occupationalPayEntryId
                    ? state.occupationalPayMemory : Array.isArray(state.occupationalPayEntries) ? undefined : state.occupationalPayMemory);
            if (memory?.status !== 'ready') return [{ label: 'Apuração pendente', value: 0, displayValue: '—' }];
            const lines: PresetGrossLine[] = memory.months.map(month => ({
                label: `${month.competence.split('-').reverse().join('/')} · ${month.percentage}% sobre ${formatCurrency(month.base)}`,
                value: month.amount,
            }));
            lines.push({ label: 'Total bruto', value: memory.amount, cardAmount: 'gross' });
            if (memory.irMensal) lines.push({ label: 'IR mensal', value: memory.irMensal, isDiscount: true });
            if (memory.irEA) lines.push({ label: 'IR de exercícios anteriores', value: memory.irEA, isDiscount: true });
            if (memory.inss) lines.push({ label: 'INSS atribuído à parcela', value: memory.inss, isDiscount: true });
            if (memory.funprespOption) lines.push({
                label: 'Valor na base compartilhada da Funpresp', value: memory.funprespOption.amount,
            });
            else if (!(memory.link === 'external' && memory.rgpsSource)) lines.push({
                label: 'Total líquido da parcela', value: roundCurrency(memory.amount - (memory.irMensal ?? 0) - (memory.irEA ?? 0) - (memory.inss ?? 0)), cardAmount: 'net',
            });
            return lines;
        }
        case 'gecc': {
            const memory = state.geccMemory;
            if (!memory || memory.status === 'pending') return [{ label: 'Apuração pendente', value: 0, displayValue: '—' }];
            const lines: PresetGrossLine[] = memory.entries.map(entry => ({
                label: `${entry.activityLabel} · ${entry.isEA ? 'RRA' : 'IR mensal'}`,
                value: entry.amount
            }));
            lines.push({ label: 'Total bruto', value: memory.amount, cardAmount: 'gross' });
            if (memory.irMensal) lines.push({ label: 'Desconto IR mensal (GECC)', value: memory.irMensal, isDiscount: true });
            if (memory.irEA) lines.push({ label: 'Desconto IR-EA (GECC)', value: memory.irEA, isDiscount: true });
            if (memory.irMensal !== undefined && memory.irEA !== undefined) {
                lines.push({ label: 'Total líquido da GECC', value: roundCurrency(memory.amount - memory.irMensal - memory.irEA), cardAmount: 'net' });
            }
            return lines;
        }
        case 'indenizacao_transporte': {
            const memory = state.transporteIndenizacaoMemory;
            if (!memory || memory.status === 'unavailable' || memory.status === 'invalid') return [{ label: 'Valor indisponível para esta competência', value: 0, displayValue: '—' }];
            if (memory.months?.length) return [
                ...memory.months.flatMap(month => {
                    const label = (month.serviceCompetence ?? month.competence).split('-').reverse().join('/');
                    return [
                        { label: `${label} — Datas de serviço externo`, value: 0, displayValue: formatCalendarRanges(month.selectedRanges ?? []) },
                        { label: `${label} — Dias informados / computados`, value: 0, displayValue: `${month.days} / ${month.eligibleDays}` },
                        { label: `${label} — Valor integral de referência`, value: month.fullAmount },
                        { label: `${label} — Divisor`, value: 0, displayValue: String(month.divisor) },
                        { label: `${label} — Subtotal`, value: month.amount },
                    ];
                }),
                { label: 'Valor a receber', value: memory.amount, cardAmount: 'net' }
            ];
            const lines: PresetGrossLine[] = [
                { label: 'Valor integral de referência', value: memory.fullAmount }
            ];
            if (memory.serviceCompetence && memory.serviceCompetence !== memory.competence) {
                const parts = memory.serviceCompetence.split('-');
                const display = parts.length === 2 ? `${parts[1]}/${parts[0]}` : memory.serviceCompetence;
                lines.push({ label: 'Mês de execução do serviço', value: 0, displayValue: display });
            }
            if (memory.selectedRanges?.length) {
                lines.push({ label: 'Datas de serviço externo', value: 0, displayValue: formatCalendarRanges(memory.selectedRanges) });
            }
            lines.push(
                { label: memory.dayCount === 'absence' ? 'Dias não trabalhados' : 'Dias informados', value: memory.days, displayValue: String(memory.days) },
                { label: 'Divisor', value: memory.divisor, displayValue: String(memory.divisor) },
                { label: `Cálculo: valor integral × ${memory.eligibleDays} ÷ ${memory.divisor}`, value: memory.amount },
                { label: 'Valor a receber', value: memory.amount, cardAmount: 'net' }
            );
            return lines;
        }
        case 'auxilio_natalidade': {
            const memory = state.birthAllowanceMemory;
            if (!memory || memory.status !== 'ready') return [{ label: 'Apuração pendente', value: 0, displayValue: '—' }];
            const lines: PresetGrossLine[] = [
                { label: 'Menor vencimento básico federal', value: memory.referenceAmount },
            ];
            if (memory.childrenCount > 1) {
                lines.push({
                    label: `Acréscimo parto/adoção múltipla (${memory.additionalChildPercent}% × ${memory.childrenCount - 1})`,
                    value: roundCurrency(memory.amount - memory.referenceAmount),
                });
            }
            lines.push(
                { label: 'Incidências', value: 0, displayValue: 'Isento (IR, PSS, Funpresp e Teto)' },
                { label: 'Valor a receber', value: memory.amount, cardAmount: 'net' }
            );
            return lines;
        }
        case 'plano_saude':
            return buildHealthPlanGrossLines(state);
        case 'auxilio_moradia':
            return buildHousingAllowanceGrossLines(state);
        case 'diarias':
            return buildDailiesGrossLines(state, courtConfig);
        case 'gaacta': {
            return [
                { label: 'Base apurada da GAACTA', value: roundCurrency(state.gaactaBaseCalculo || 0) },
                ...((state.gaactaCorteTeto ?? 0) > 0 ? [{ label: 'Corte pelo teto do funcionalismo', value: roundCurrency(state.gaactaCorteTeto ?? 0), isDiscount: true }] : []),
                { label: 'GAACTA (indenizatória)', value: roundCurrency(state.gaactaValor || 0) }
            ];
        }
        case 'emprestimos': {
            const memory = state.consignableMarginMemory;
            const total = roundCurrency(
                memory && memory.status !== 'inactive'
                    ? memory.loansTotal
                    : (state.emprestimosConsignadosTotal || state.emprestimos || 0)
            );
            const lines: PresetGrossLine[] = [];
            const config = courtConfig.consignableMargin;
            if (memory?.status === 'ready' && (!config || !consignableMarginRateIssue(config, state.margemConsignavelPercentual))) {
                // Contracheques antigos podem não trazer o percentual limitante nem as fatias.
                const rate = memory.limitingRate ?? (memory.limitingFactor === 'global'
                    ? memory.globalCapRate
                    : memory.loansSlice?.rate ?? memory.facultativeRate);
                const limit = (rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
                const available = memory.effectiveAvailable;
                const label = available < 0 ? 'Margem excedida'
                    : available > 0 ? 'Margem disponível' : 'Sem margem disponível';
                lines.push({ label: 'Base de cálculo da margem', value: memory.base });
                lines.push({ label: `${label} (limite ${limit}%)`, value: Math.abs(available) });
            }
            lines.push({
                label: 'Consignados lançados',
                value: total,
                isDiscount: true,
                cardAmount: 'discount',
            });
            return lines;
        }
        case 'pensao': {
            const valorFinal = roundCurrency(state.pensao || 0);
            if (state.pensaoTipo === 'fixo') {
                return [{ label: 'Pensão alimentícia (valor fixo)', value: valorFinal, isDiscount: true, cardAmount: 'discount' }];
            }

            const baseBruta = roundCurrency(state.pensaoBaseBruta || 0);
            const deducoes = roundCurrency(state.pensaoTotalDeducoes || 0);
            const baseLiquida = roundCurrency(state.pensaoBaseCalculo || 0);
            const percentual = state.pensaoPercentual ?? 30;
            const lines: PresetGrossLine[] = [
                { label: 'Base bruta apurada da pensão', value: baseBruta }
            ];
            if (deducoes > 0) {
                lines.push({ label: 'Deduções acordadas da base', value: deducoes, isDiscount: true });
            }
            lines.push(
                { label: 'Base líquida de incidência', value: baseLiquida },
                { label: 'Alíquota da pensão', value: percentual, displayValue: `${percentual.toLocaleString('pt-BR')}%` },
                { label: `Pensão alimentícia (${percentual}%)`, value: valorFinal, isDiscount: true, cardAmount: 'discount' }
            );
            return lines;
        }
        default:
            return [];
    }
};
