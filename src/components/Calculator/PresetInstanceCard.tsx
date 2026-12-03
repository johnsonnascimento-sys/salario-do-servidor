import React, { useState } from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { PresetGrossSummary } from './PresetGrossSummary';
import { VacationOverview } from './VacationOverview';
import { ThirteenthOverview } from './ThirteenthOverview';
import { DailiesCalculationNotes, DailiesHelp } from './DailiesCalculationNotes';
import { getDailiesPresentation } from './dailiesPresentation';
import { SharedPensionSummary } from './SharedPensionSummary';
import { PresetCardContent } from './PresetCardContent';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { RubricCardHeading } from './RubricCardHeading';
import { RubricEditorDialog, type RubricEditorControls } from './RubricEditorDialog';
import { PresetGrossLine, PresetInstance, PredefinedRubricId, MULTI_INSTANCE_PRESETS, roundCurrency } from './dynamicPayrollForm.helpers';
import { CalculatorState, CourtConfig, NightShiftEntry, OvertimeEntry, SubstitutionEntry } from '../../types';
import { usesCjfOccupationalRule } from '../../services/agency/engine/modules/occupationalPayCalculations';
import { resolveMonth } from '../../services/config/monthlyRule';
import { toReferenceMonthIndex } from './referenceDateUtils';

const isFederalJustice = (config: CourtConfig) => /^(cjf|trf[1-6])$/i.test(config.orgSlug ?? '');

function occupationalSalaryDetails(state: CalculatorState, config: CourtConfig, careerBasicSalary?: number, instance?: PresetInstance): PresetGrossLine[] {
    const salaryLine = (label: string, value: number | undefined, unavailable: string): PresetGrossLine =>
        value !== undefined && Number.isFinite(value) && value > 0
            ? { label, value }
            : { label, value: 0, displayValue: unavailable };

    const profile = state.commissionProfile;
    if (!profile) {
        const input = state.occupationalPayEntries?.find(entry => entry.id === instance?.occupationalPayEntryId)
            ?? (instance?.occupationalPayEntryId === 'occupational-legacy' ? state.occupationalPay : undefined)
            ?? state.occupationalPay;
        const salary = careerBasicSalary && careerBasicSalary > 0 ? careerBasicSalary : input?.basicSalary;
        return [salaryLine('Vencimento básico do cargo efetivo', salary,
            'Indisponível nos Dados Básicos')];
    }
    if (!usesCjfOccupationalRule(config)) return [];

    const month = String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0');
    const reference = resolveMonth(config.analystC13Salary?.versions, `${state.anoRef}-${month}`);
    const referenceLabel = profile.kind === 'external' ? 'Limite do Analista Judiciário C13' : 'Vencimento básico do Analista Judiciário C13';
    const referenceLine = salaryLine(`${referenceLabel} · ${month}/${state.anoRef}`, reference?.amount, 'Indisponível nesta competência');
    if (profile.kind !== 'external') return [referenceLine];

    return [salaryLine('Vencimento básico do cargo ou emprego de origem', profile.originBasicSalary,
        'Preencha o vencimento de origem do vínculo'), referenceLine];
}

interface PresetInstanceCardProps {
    instance: PresetInstance;
    presetLabel: string;
    position?: number;
    instanceNumber?: number;
    canMoveUp?: boolean;
    canMoveDown?: boolean;
    movePreset?: (key: string, direction: -1 | 1) => void;
    reorderMode: boolean;
    draggingPreset: string | null;
    handlePresetDragStart: (key: string) => void;
    handlePresetDragOver: (event: React.DragEvent<HTMLElement>) => void;
    handlePresetDrop: (targetKey: string) => void;
    handlePresetDragEnd: () => void;
    removePreset: (instance: PresetInstance) => void;
    state: CalculatorState;
    inputState?: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    styles: any;
    isNovoAQ: boolean;
    competenciaReferencia: string;
    functionKeys: string[];
    updateOvertimeEntry: (id: string, patch: Partial<OvertimeEntry>) => void;
    updateNightShiftEntry?: (id: string, patch: Partial<NightShiftEntry>) => void;
    updateSubstitutionEntry: (id: string, patch: Partial<SubstitutionEntry>) => void;
    courtConfig: CourtConfig;
    careerBasicSalary?: number;
    lines: PresetGrossLine[];
    calculationReady?: boolean;
    calculationPending?: boolean;
    editor?: RubricEditorControls;
}

const getPresetHeaderInfo = (
    presetId: PredefinedRubricId,
    courtConfig: CourtConfig,
    fallbackLabel: string,
    instance?: PresetInstance,
    state?: CalculatorState
): { title: string; normBadge?: string } => {
    const orgSlug = (courtConfig?.orgSlug || '').toLowerCase();
    const isJMU = orgSlug === 'jmu' || orgSlug === 'stm';
    const defaultDivisor = courtConfig?.payrollRules?.overtimeMonthHours || (isJMU ? 175 : 200);

    switch (presetId) {
        case 'hora_extra': {
            const entry = instance?.overtimeEntryId
                ? state?.overtimeEntries?.find(e => e.id === instance.overtimeEntryId)
                : state?.overtimeEntries?.[0];
            const divisor = entry?.divisor && entry.divisor > 0 ? entry.divisor : defaultDivisor;
            return {
                title: 'Serviço Extraordinário (HE)',
                normBadge: isJMU ? `Res. STM Nº 374/2025 • Divisor ${divisor}` : `Res. CJF Nº 4/2008 • Divisor ${divisor}`
            };
        }
        case 'adicional_noturno': {
            const entry = instance?.nightShiftEntryId
                ? state?.nightShiftEntries?.find(e => e.id === instance.nightShiftEntryId)
                : state?.nightShiftEntries?.[0];
            const divisor = entry?.divisor && entry.divisor > 0 ? entry.divisor : defaultDivisor;
            return {
                title: 'Adicional Noturno',
                normBadge: `${courtConfig?.nightShift?.normReference ?? 'Res. CJF Nº 4/2008, arts. 51 e 52'} • Divisor ${divisor}`
            };
        }
        case 'ferias':
            return {
                title: 'Férias (1/3 Constitucional)',
                normBadge: 'CF/88, art. 7º, XVII'
            };
        case 'decimo':
            return {
                title: 'Gratificação Natalina (13º Salário)',
                normBadge: 'Lei 8.112/90'
            };
        case 'substituicao':
            return {
                title: 'Substituição de Função',
                normBadge: 'Lei 8.112/90, art. 38'
            };
        case 'periculosidade':
            return { title: fallbackLabel, normBadge: 'Lei nº 8.270/1991, art. 12, II' };
        case 'penosidade':
            return { title: fallbackLabel, normBadge: 'Resoluções CJF nº 953 e nº 954/2025' };
        case 'insalubridade':
            return { title: fallbackLabel, normBadge: isFederalJustice(courtConfig)
                ? 'Resolução CJF nº 4/2008, art. 37' : 'Lei nº 8.270/1991, art. 12' };
        case 'gecc':
            return {
                title: 'Gratificação por Encargo de Curso ou Concurso',
                normBadge: isFederalJustice(courtConfig)
                    ? 'Resolução CJF nº 835/2023'
                    : 'ATN STM nº 31/2011, alterado pelo ATN STM nº 37/2013'
            };
        case 'indenizacao_transporte':
            return { title: 'Indenização de Transporte', normBadge: state?.transporteIndenizacaoMemory?.normativeLabel || (state?.transporteIndenizacaoMemory?.status === 'unavailable' ? undefined : courtConfig.transportIndemnity?.normativeLabel) };
        case 'diarias': {
            const normInfo = courtConfig?.dailies?.normativeInfo;
            const normBadge = normInfo?.localRuleLabel || normInfo?.branchRuleLabel || normInfo?.generalRuleLabel || 'Regulamentação PJU';
            return {
                title: 'Diárias de Viagem',
                normBadge
            };
        }
        case 'gratificacao':
            return {
                title: 'Gratificação Específica (GAE / GAS)',
                normBadge: 'Lei 11.416/06, arts. 16 e 17'
            };
        case 'vantagens':
            return {
                title: 'Vantagens Pessoais'
            };
        case 'abono':
            return {
                title: 'Abono de Permanência',
                normBadge: 'EC 41/2003'
            };
        case 'pensao':
            return {
                title: 'Pensão Alimentícia',
                normBadge: 'Decisão Judicial / Acordo'
            };
        default:
            return { title: fallbackLabel };
    }
};

export const PresetInstanceCard: React.FC<PresetInstanceCardProps> = ({
    instance,
    presetLabel,
    position = 0,
    instanceNumber = 1,
    canMoveUp = false,
    canMoveDown = false,
    movePreset,
    reorderMode,
    draggingPreset,
    handlePresetDragStart,
    handlePresetDragOver,
    handlePresetDrop,
    handlePresetDragEnd,
    removePreset,
    state,
    inputState,
    update,
    styles,
    isNovoAQ,
    competenciaReferencia,
    functionKeys,
    updateOvertimeEntry,
    updateNightShiftEntry,
    updateSubstitutionEntry,
    courtConfig,
    careerBasicSalary,
    lines,
    calculationReady = false,
    calculationPending = false,
    editor
}) => {
    const headerInfo = getPresetHeaderInfo(instance.presetId, courtConfig, presetLabel, instance, state);

    const [vacationEditing, setVacationEditing] = useState(false);
    const [thirteenthEditing, setThirteenthEditing] = useState(false);
    const [dailiesEditing, setDailiesEditing] = useState(false);
    const dailiesPeriodReady = instance.presetId !== 'diarias' || (inputState ?? state).diariasModoDesconto !== 'periodo'
        || Boolean(getDailiesPresentation(inputState ?? state, courtConfig).period);
    const panelId = `preset-editor-${instance.key}`;
    const cardLines = calculationReady && dailiesPeriodReady ? lines : [];
    const cardAmount = cardLines.find(line => line.cardAmount && line.cardAmount !== 'net')
        ?? cardLines.find(line => line.cardAmount === 'net');
    const net = cardLines.find(line => line.cardAmount === 'net')?.value;
    const alimony = instance.presetId === 'pensao';
    const detailLines = alimony && editor ? cardLines.filter(line => line !== cardAmount) : lines;
    const occupational = instance.presetId === 'insalubridade' || instance.presetId === 'periculosidade' || instance.presetId === 'penosidade';
    const calculatedDetailLines = ((editor || ['decimo', 'substituicao', 'ferias', 'diarias'].includes(instance.presetId))
        && !calculationReady) || !dailiesPeriodReady ? [] : detailLines;
    const summaryLines = occupational
        ? [...occupationalSalaryDetails(state, courtConfig, careerBasicSalary, instance), ...calculatedDetailLines]
        : calculatedDetailLines;
    // Os totais do 13º incluem o adiantamento. O cabeçalho mostra o saldo desta folha.
    const advanceDebit = instance.presetId === 'decimo' ? state.debitoPrimeiraParcela13 ?? 0 : 0;
    const amountForPayroll = (value: number) => advanceDebit ? roundCurrency(value - advanceDebit) : value;
    const repeatable = MULTI_INSTANCE_PRESETS.has(instance.presetId);
    const instanceTitle = repeatable ? `${headerInfo.title} · Instância ${instanceNumber}` : headerInfo.title;
    const listTitle = repeatable ? `${presetLabel} · Instância ${instanceNumber}` : presetLabel;
    const remove = {
        label: `Remover ${headerInfo.title}${repeatable ? `, instância ${instanceNumber}` : ''}`,
        onClick: () => removePreset(instance)
    };
    const transport = instance.presetId === 'indenizacao_transporte';
    const hasHelp = Boolean(headerInfo.normBadge) || transport;
    const help = hasHelp ? {
        label: transport ? 'Informações sobre indenização de transporte' : `Informações sobre ${headerInfo.title}`,
        content: <>
            <p className="font-semibold">{headerInfo.title}</p>
            {!transport && instance.presetId !== 'diarias' && <p>{headerInfo.normBadge}</p>}
            {instance.presetId === 'diarias' ? <DailiesHelp config={courtConfig} /> : instance.presetId === 'decimo' ? <>
                <span className="mt-2 block">A 1ª parcela é o adiantamento, sem IR e PSS. Na 2ª parcela, as retenções consideram a remuneração integral e o abatimento do adiantamento, sem PSS sobre FC/CJ.</span>
                <span className="mt-2 block">Use Personalizar cálculo para escolher a composição da remuneração ou informar os valores recebidos.</span>
            </> : instance.presetId === 'gecc' && isFederalJustice(courtConfig) ? <>
                <p>A GECC remunera a atuação eventual em atividades de curso ou concurso previstas na resolução. O pagamento depende de autorização e da apuração do órgão responsável.</p>
                <p>Adicione um lançamento por atividade e informe a formação e as horas remuneráveis apuradas pelo órgão. Em cursos híbridos, lance separadamente as partes síncrona e assíncrona. Para conteudoria e revisão, confira os limites de carga horária e a conversão por laudas indicados no campo.</p>
                <p>O valor da hora é o maior vencimento básico federal multiplicado pelo percentual do Anexo para a atividade e a formação. O resultado é multiplicado pelas horas remuneráveis. Em instrutoria simultânea, selecione o ajuste do valor da hora, salvo se o órgão tiver autorizado pagamento integral ou apurado as horas proporcionais.</p>
                <p>A estimativa usa o valor da hora da competência da folha selecionada. Para o pagamento, o órgão usa o valor vigente no mês de realização da atividade, conforme o art. 16, § 3º.</p>
                <p>Use Ajustar tributação em cada lançamento de anos anteriores para informar as competências para o RRA. Considere também as horas realizadas em outros órgãos para o limite anual. A GECC entra na base do imposto de renda e fica fora da base previdenciária e do teto remuneratório.</p>
                <p>Veja os arts. 16 a 18 e 25 e o Anexo na <a className="underline" href="https://www.cjf.jus.br/publico/biblioteca/Res%20835-2023.pdf" target="_blank" rel="noreferrer">Resolução CJF nº 835/2023</a>.</p>
            </> : instance.presetId === 'gecc' ? <>
                <span className="mt-2 block">A GECC retribui servidor que atua como instrutor ou em outras atividades de curso e concurso previstas na regulamentação. O pagamento depende de atividade elegível, designação, comprovação das horas e autorização da Administração.</span>
                <span className="mt-2 block">Na simulação, adicione um lançamento para cada atividade. Selecione a atividade e a formação, informe as horas realizadas e, quando a atividade permitir e houver atribuição, o percentual de planejamento. Você pode incluir vários lançamentos.</span>
                <span className="mt-2 block">O cálculo aplica o percentual por hora cadastrado para a combinação de atividade e formação ao maior vencimento básico da União configurado para a competência da folha; depois multiplica pelas horas remuneráveis. A hora-aula corresponde a 60 minutos. A competência da folha seleciona os parâmetros da simulação; o mês de realização não é solicitado e deve ser controlado pelo servidor.</span>
                <span className="mt-2 block">Use Ajustar tributação em cada lançamento de anos anteriores para informar as competências para o RRA. Considere também as horas de outros órgãos para o limite anual. A GECC integra a base do imposto de renda e fica fora da base previdenciária e do teto remuneratório.</span>
                <span className="mt-2 block">Fundamento: arts. 10, 11, 13 e 18 e anexos I e II do ATN STM nº 31/2011, com redação do ATN STM nº 37/2013. Consulte os <a className="underline" href="https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/7020-ATN-000031_29-12-2011_STM_1.pdf" target="_blank" rel="noreferrer">anexos e o texto consolidado</a> e o <a className="underline" href="https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/5712-ATN-000037_22-08-2013_STM.pdf" target="_blank" rel="noreferrer">ATN STM nº 37/2013</a>.</span>
            </> : instance.presetId === 'ferias' ? <>
                <span className="mt-2 block">O adicional de 1/3 de férias corresponde a um terço da remuneração de referência do servidor no período de usufruto (art. 7º, XVII, da CF/88 c/c art. 76 da Lei nº 8.112/1990).</span>
                <span className="mt-2 block">Use Personalizar cálculo para escolher a composição, informar um valor manual ou ajustar o desconto por recebimento anterior.</span>
            </> : instance.presetId === 'gratificacao' ? <>
                <span className="mt-2 block">A GAE e a GAS correspondem a 35% do vencimento básico, conforme os arts. 16, § 1º, e 17, § 1º, da Lei nº 11.416/2006.</span>
                <span className="mt-2 block">Use Personalizar cálculo para conferir a composição da base e os ajustes aplicados.</span>
            </> : instance.presetId === 'hora_extra' ? <>
                <p className="mt-2">O serviço extraordinário é remunerado com acréscimo de 50% em relação à hora normal de trabalho, ou de 100% quando prestado em domingos, feriados e dias não úteis, apurado pelo divisor correspondente à jornada semanal (art. 73 da Lei nº 8.112/1990; {isFederalJustice(courtConfig) ? 'art. 46 da Resolução CJF nº 4/2008' : 'art. 7º da Resolução STM nº 374/2025'}).</p>
                {courtConfig?.nightShift?.enabled && courtConfig.nightShift.applyToOvertime && (
                    <>
                        <p className="mt-2">Para horas extras prestadas em horário noturno (22h às 5h), cada hora é computada como 52 minutos e 30 segundos (consideradas as frações) e o acréscimo noturno de 25% incide sobre o valor da hora extraordinária de 50% ou 100% (art. 75, caput e parágrafo único, da Lei nº 8.112/1990; {isFederalJustice(courtConfig) ? 'art. 51, caput, §§ 1º e 2º, da Resolução CJF nº 4/2008' : 'art. 10 do Ato Normativo STM nº 683/2023, com redação dada pelo Ato Normativo nº 737/2024'}).</p>
                        {courtConfig.nightShift.blockForCommissioned && (
                            <p className="mt-2">Não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada (art. 52 da Resolução CJF nº 4/2008), mantendo-se apenas as horas extras diurnas.</p>
                        )}
                    </>
                )}
                <p className="mt-2">Use Personalizar cálculo para ajustar a jornada, o divisor mensal e a composição da base remuneratória. A parcela integra a base do Imposto de Renda e não sofre incidência de PSS.</p>
            </> : instance.presetId === 'substituicao' ? <span className="mt-2 block">Para cada função, informe a quantidade, adicione períodos ou marque dias avulsos no calendário. Períodos podem atravessar meses e incluem o primeiro e o último dia. Consulte Ver detalhamento do cálculo para conferir os dias e a tabela aplicada a cada mês.</span> : instance.presetId === 'adicional_noturno' ? (
                isFederalJustice(courtConfig) ? <>
                    <p className="mt-2">O serviço noturno, prestado em horário compreendido entre 22 horas de um dia e 5 horas do dia seguinte, terá o valor-hora acrescido de 25%, computando-se cada hora como 52 minutos e 30 segundos, consideradas as frações de hora (art. 75 da Lei nº 8.112/1990 e art. 51, caput e § 1º, da Resolução CJF nº 4/2008).</p>
                    <p className="mt-2">Os servidores que trabalham em sistema de revezamento também têm direito ao adicional (art. 51, § 3º). Em se tratando de serviço extraordinário noturno, o acréscimo de 25% incide sobre a hora extra de 50% ou 100% diretamente no card de Horas Extras (art. 51, § 2º, e art. 75, parágrafo único, da Lei nº 8.112/1990).</p>
                    <p className="mt-2">Não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada (art. 52 da Resolução CJF nº 4/2008).</p>
                    <p className="mt-2">Use Personalizar cálculo para ajustar o divisor mensal e a composição da base remuneratória. A parcela integra a base do Imposto de Renda e não sofre incidência de PSS.</p>
                </> : <>
                    <p className="mt-2">O trabalho exercido durante o período da noite (22 horas de um dia às 5 horas do dia seguinte) será remunerado pelo adicional noturno de 25% sobre o valor-hora, computando-se cada hora como 52 minutos e 30 segundos, consideradas as frações de hora (art. 75 da Lei nº 8.112/1990 e art. 10 do Ato Normativo STM nº 683/2023, com redação dada pelo Ato Normativo nº 737/2024).</p>
                    <p className="mt-2">Em se tratando de serviço extraordinário noturno, o acréscimo de 25% incide sobre a hora extra de 50% ou 100% diretamente no card de Horas Extras (art. 75, parágrafo único, da Lei nº 8.112/1990). Na JMU não há vedação expressa ao pagamento para ocupantes de FC ou CJ.</p>
                    <p className="mt-2">Use Personalizar cálculo para ajustar o divisor mensal e a composição da base remuneratória. A parcela integra a base do Imposto de Renda e não sofre incidência de PSS.</p>
                </>
            ) : null}
            {instance.presetId === 'penosidade' && <>
                <p>O Adicional de Atividade Penosa corresponde a 20% sobre o vencimento básico mensal, devido aos servidores em exercício em zonas de fronteira ou em localidades de difícil provimento reconhecidas pelo CJF (arts. 61, IV, e 71 da Lei nº 8.112/1990; Resolução CNJ nº 557, de 30/04/2024; Resoluções CJF nº 953 e nº 954, de 20 de maio de 2025).</p>
                <p>Para servidor efetivo, a base é o vencimento básico do cargo efetivo em Dados básicos. Por analogia à regra de insalubridade prevista no art. 37, § 2º, da Resolução CJF nº 4/2008 (que referencia o vencimento básico da classe &quot;C&quot;, padrão 15, do cargo de Analista Judiciário — correspondendo atualmente ao padrão C13), aplica-se essa referência C13 aos comissionados sem vínculo efetivo e como teto da base de origem aos requisitados de fora do PJU.</p>
                <p>Nos termos do art. 4º da Resolução CJF nº 954/2025, o adicional não se incorpora aos proventos de aposentadoria ou disponibilidade e não serve de base de cálculo para a contribuição previdenciária (PSS). Integra a base mensal do Imposto de Renda e permite inclusão opcional na Funpresp.</p>
                {usesCjfOccupationalRule(courtConfig) && state.commissionProfile?.kind === 'exclusive_cj' &&
                    <p>O INSS é apurado na base mensal do cargo em comissão.</p>}
            </>}
            {instance.presetId === 'periculosidade' && <>
                {usesCjfOccupationalRule(courtConfig) ? <>
                    <p>O adicional corresponde a 10% sobre o vencimento básico do cargo efetivo em Dados básicos (art. 12, II e § 3º, da Lei nº 8.270/1991).</p>
                    <p>Na CJF, a concessão depende do exercício e de laudo pericial e ato pertinentes, cessando ou podendo ser revista quando mudarem os riscos ou as condições de trabalho (Resolução CJF nº 4/2008).</p>
                    <p>Insalubridade e periculosidade não podem ser acumuladas na mesma competência: se houver direito a ambas, lance somente o adicional escolhido (art. 68, §§ 1º e 2º, da Lei nº 8.112/1990). O adicional não se incorpora aos proventos de aposentadoria.</p>
                </> : <>
                    <p>Se houver direito a Insalubridade e Periculosidade na mesma competência, lance somente o adicional escolhido (art. 68, §§ 1º e 2º, da Lei nº 8.112/1990).</p>
                    <p>A base é o vencimento do cargo efetivo em Dados básicos (10%, art. 12, II e § 3º, da Lei nº 8.270/1991).</p>
                </>}
                <p>A apuração usa IR mensal e fica fora do PSS na ausência de opção de inclusão.</p>
            </>}
            {instance.presetId === 'insalubridade' && <>
                {usesCjfOccupationalRule(courtConfig) ? <>
                    <p>Informe o grau ou a modalidade de Raios X/substâncias radioativas reconhecida em laudo e ato de concessão. Os percentuais são 5%, 10% ou 20% para os graus mínimo, médio ou máximo; para Raios X ou substâncias radioativas, 10%.</p>
                    <p>A base é o vencimento básico do cargo efetivo, mesmo durante FC/CJ. Para requisitado, considera-se o vencimento básico do cargo ou emprego de origem, limitado ao vencimento básico de referência do Analista Judiciário C13; para ocupante exclusivamente de cargo em comissão, usa-se essa referência C13.</p>
                    <p>A concessão depende do exercício e de laudo pericial e ato pertinentes. A parcela cessa ou pode ser revista quando mudarem os riscos ou as condições de trabalho. Insalubridade e periculosidade não podem ser acumuladas: se houver direito a ambas, escolha uma. A insalubridade não se incorpora aos proventos de aposentadoria.</p>
                </> : <p>Se também tiver direito à periculosidade, lance só o adicional escolhido.</p>}
                <p>A parcela fica fora do PSS.</p>
                {usesCjfOccupationalRule(courtConfig) && state.commissionProfile?.kind === 'exclusive_cj' &&
                    <p>O INSS é apurado na base mensal do cargo em comissão.</p>}
            </>}
            {transport && <>
                <span className="mt-2 block">{headerInfo.normBadge || 'Não há norma cadastrada e vigente para esta competência.'}</span>
                <span className="mt-2 block">{courtConfig.transportIndemnity?.info}</span>
                <span className="mt-2 block">{['cjf', 'trf'].some(slug => (courtConfig.orgSlug || '').toLowerCase().startsWith(slug)) ? 'Destinada ao Analista Judiciário, Área Judiciária, especialidade Oficial de Justiça Avaliador Federal. Exclua férias, licenças, afastamentos e dias usados no cálculo de diárias. É vedado o uso de veículo oficial ou suprimento de fundos para a finalidade.' : 'Destinada ao Oficial de Justiça Avaliador Federal ou servidor designado ad hoc. Exclua afastamentos e demais impedimentos, inclusive dias incompatíveis com diárias.'}</span>
                <span className="mt-2 block">O pagamento depende de comprovação e atestação; este valor é uma simulação.</span>
            </>}
        </>
    } : undefined;

    const editorContent = (
        <div className="space-y-4">
            <PresetCardContent
                instance={instance}
                calculationReady={calculationReady}
                calculationPending={calculationPending}
                inputState={inputState}
                onVacationEditingChange={setVacationEditing}
                onThirteenthEditingChange={setThirteenthEditing}
                onDailiesEditingChange={setDailiesEditing}
                vacationOverview={instance.presetId === 'ferias' ? <VacationOverview lines={lines} calculationReady={calculationReady} /> : undefined}
                thirteenthOverview={instance.presetId === 'decimo' ? <ThirteenthOverview lines={lines} calculationReady={calculationReady} /> : undefined}
                state={state}
                update={update}
                styles={styles}
                isNovoAQ={isNovoAQ}
                competenciaReferencia={competenciaReferencia}
                functionKeys={functionKeys}
                updateOvertimeEntry={updateOvertimeEntry}
                updateNightShiftEntry={updateNightShiftEntry}
                updateSubstitutionEntry={updateSubstitutionEntry}
                courtConfig={courtConfig}
                careerBasicSalary={careerBasicSalary}
            />

            {!thirteenthEditing && !vacationEditing && !dailiesEditing && <PresetGrossSummary compact={Boolean(editor) || occupational || ['hora_extra', 'indenizacao_transporte', 'decimo', 'substituicao', 'ferias', 'diarias'].includes(instance.presetId)} lines={summaryLines}>
                {calculationReady && dailiesPeriodReady && instance.presetId === 'diarias' && <DailiesCalculationNotes state={state} config={courtConfig} />}
                {calculationReady && instance.presetId === 'decimo' && state.pensionMemory?.thirteenth && <SharedPensionSummary memory={state.pensionMemory} rubricas={state.rubricasExtras} scope="thirteenth" embedded />}
            </PresetGrossSummary>}
        </div>
    );

    return (
        <div
            key={instance.key}
            draggable={reorderMode && !editor?.open}
            onDragStart={() => handlePresetDragStart(instance.key)}
            onDragOver={handlePresetDragOver}
            onDrop={() => handlePresetDrop(instance.key)}
            onDragEnd={handlePresetDragEnd}
            className={`${editor ? styles.statementRow : `${styles.card} space-y-4`} transition-shadow ${draggingPreset === instance.key ? 'border-secondary/60 shadow-lg' : ''} ${reorderMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
        >
            {editor && <RubricCardHeading
                title={listTitle}
                presetId={instance.presetId}
                discount={alimony}
                amount={cardAmount?.cardAmount ? { kind: cardAmount.cardAmount, value: amountForPayroll(cardAmount.value) } : undefined}
                net={net === undefined ? undefined : amountForPayroll(net)}
                notice={instance.presetId === 'indenizacao_transporte' && state.transporteIndenizacaoMemory?.status === 'unavailable'
                    ? 'Valor indisponível nesta competência' : undefined}
                help={help} remove={remove}
                panelId={panelId} onEdit={editor.onOpen}
            />}
            {!editor && <CalculatorCardHeading help={help} remove={remove}>
                <h3 className="text-h5 font-semibold text-neutral-900 dark:text-neutral-100">{instanceTitle}</h3>
            </CalculatorCardHeading>}
            {reorderMode && movePreset && <div className="flex justify-end gap-1">
                <button type="button" disabled={!canMoveUp} onClick={() => movePreset(instance.key, -1)} aria-label={`Mover ${headerInfo.title}, posição ${position + 1}, para cima`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 dark:text-neutral-300 dark:hover:bg-neutral-700"><ArrowUp className="h-5 w-5" /></button>
                <button type="button" disabled={!canMoveDown} onClick={() => movePreset(instance.key, 1)} aria-label={`Mover ${headerInfo.title}, posição ${position + 1}, para baixo`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 dark:text-neutral-300 dark:hover:bg-neutral-700"><ArrowDown className="h-5 w-5" /></button>
            </div>}
            {editor ? (
                <RubricEditorDialog id={panelId} cardId={`preset-card-${instance.key}`} title={listTitle}
                    discount={alimony} help={help} open={editor.open} onClose={editor.onClose}>
                    {editorContent}
                </RubricEditorDialog>
            ) : editorContent}
        </div>
    );
};
