import React, { useCallback, useState } from 'react';
import { ArrowRightLeft, Award, BookOpen, Building2, CalendarCheck, Clock, FileSpreadsheet, Gift, Globe, Handshake, Landmark, Plane, Plus, Scale, Shield, ShieldCheck, Sun, Truck, Users } from 'lucide-react';
import { militaryCompetence } from '../../services/agency/adapters/militaryStateToParams';
import {
    changeMilitaryThirteenth,
    changeMilitaryVacation,
    FULL_VACATION_DAYS,
    restoreMilitaryExtra,
} from '../../services/agency/engine/modules/militaryExtraInputs';
import { inactiveStatusOf, isKeptRepresentation } from '../../services/agency/engine/modules/militaryInactive';
import { ACTIVE_CREDIT_CODE } from '../../services/agency/engine/modules/militaryActiveCredits';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { CalculatorState } from '../../types';
import type { MilitaryActiveCreditsMemory, MilitaryInputs, MilitaryManualRubric, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { militaryCeilingOf } from '../../utils/militaryCeilingMemory';
import { militaryExtraPays } from '../../utils/militaryPayslip';
import { calculatorTargetClass, useCalculatorTargetFocus } from './hooks/useCalculatorTargetFocus';
import { alimonySummaryLines } from './alimony/militaryAlimonySummary';
import { MilitaryCatalogDialog } from './MilitaryCatalogDialog';
import { MilitaryCeilingCard } from './MilitaryCeilingCard';
import { MilitaryEventRow } from './MilitaryEventRow';
import { MilitaryManualRubricRow } from './MilitaryManualRubricRow';
import { militaryEventElementId, militaryEvents, type MilitaryEvent, type MilitaryEventId } from './militarySections';

export interface MilitaryRemovedNotice {
    name: string;
    cardId: string;
    /** Mudança que devolve o lançamento às escolhas atuais, sem apagar o que foi editado depois. */
    restore: (current: MilitaryInputs) => Partial<MilitaryInputs>;
}

interface Props {
    type: 'C' | 'D';
    rules: MilitaryPayrollRules;
    state: CalculatorState;
    calculationReady: boolean;
    ceiling?: { amount: number; subcapLabel?: string };
    aboveCeiling?: boolean;
    onChange: (change: Partial<MilitaryInputs>) => void;
    onRemoved?: (notice: MilitaryRemovedNotice) => void;
}

const ICONS: Record<MilitaryEventId, typeof Clock> = {
    decimo: Gift,
    ferias: Sun,
    jornada: Clock,
    delegada: Handshake,
    representacao: Building2,
    aulas_pm: BookOpen,
    bancas_pm: Users,
    comissoes_pm: Users,
    br: Award,
    diaria_viagem: Plane,
    substituicao: ArrowRightLeft,
    ajuda_custo: Truck,
    licenca_premio: CalendarCheck,
    jeton: Landmark,
    abono_permanencia: ShieldCheck,
    viagem_internacional: Globe,
    reserva_designada: Shield,
    pensao: Scale,
    outros: FileSpreadsheet,
};

const HELP: Record<MilitaryEventId, string> = {
    decimo: '1ª parte: metade das parcelas permanentes do mês anterior. Acerto: 13º inteiro do ano, menos a 1ª parte, com previdência e imposto próprios.',
    ferias: 'Um terço da remuneração do mês em que as férias começam, proporcional aos dias. O imposto é calculado à parte.',
    jornada: 'Informe os turnos extras (8 h). Sem SPPREV e sem CBPM; tributada no IRRF mensal ordinário (PUIL 022/TJSP), já integrado sem segundo desconto.',
    delegada: 'Informe o valor por município/convênio ou selecione a tabela exclusiva da Capital paulista. Ausência de retenção não presume isenção.',
    representacao: 'Separa função atual, diferença e décimos incorporados (GRI até nov/2019). Sempre excluída da CBPM. MPSP pela tabela desde 08/2026; outros órgãos do Estado, por valor informado. A GAM da Prefeitura não é calculada desde 11/2026, porque falta a tabela (P-03).',
    aulas_pm: 'Base PM 13 (Capitão), limite de 10 h/a por semana (sem teto mensal de 40 h/a). Sem RETP, ATS ou sexta-parte.',
    bancas_pm: 'Exige designação pelo Comandante-Geral e limite de 10 h/a por designação. Entra no IRRF do mês (Lei nº 7.713/1988, art. 3º, § 4º), sem quinquênio nem sexta-parte (Decreto nº 38.542/1994, art. 4º). As demais incidências estão a confirmar (P-04).',
    comissoes_pm: 'Exige designação pelo Comandante-Geral e impede duplicação das mesmas horas com bancas. Entra no IRRF do mês (Lei nº 7.713/1988, art. 3º, § 4º), sem quinquênio nem sexta-parte (Decreto nº 38.542/1994, art. 4º). As demais incidências estão a confirmar (P-04).',
    br: 'Exercício 2025 no Decreto nº 70.482/2026. Cotas de 20/30 UBVs (teto anual 120/180 UBVs). Tributável no IRRF (PUIL 015/TJSP), sem SPPREV.',
    diaria_viagem: 'Decreto nº 48.292/2003: 9/7 UFESPs, faixas de destino, frações de pernoite/regresso, teto de 50% (autorização) e 100% (absoluto).',
    substituicao: 'Decreto nº 39.169/1994: diferença de padrão, RETP e tempo de serviço, por dia, quando o substituído é Capitão ou superior. Se a função puder ser de mais de um posto, vale o menor (art. 6º). Entra no IRRF e na CBPM.',
    ajuda_custo: 'Decreto nº 39.168/1994: 100% do padrão acima de 150 km, 75% de 50 a 150 km e 50% abaixo de 50 km. Praça em estância por mais de 30 dias: 25%. Oficial recebe só uma por ano. Sem previdência e CBPM.',
    licenca_premio: 'Decreto nº 52.031/2007: uma parcela de 30 dias por ano, igual à remuneração do mês do aniversário, se o Comando deferir. É indenização, sem IRRF (Súmula 136 do STJ), previdência e CBPM.',
    jeton: 'Decreto-Lei nº 162/1969, art. 2º, e LC nº 1.080/2008, art. 43: UBV × coeficiente do grupo, por sessão, até 9 por mês. O ato do órgão diz o grupo. Entra no IRRF do mês; as demais incidências estão a confirmar.',
    abono_permanencia: 'A lei estadual (LC nº 1.354/2020, art. 28) não cita o militar, e o Estado costuma negar o pedido. Por isso, o valor só entra com decisão judicial ou ato de concessão. Entra no IRRF e, pelo entendimento do TJSP, na base do 13º, do terço e da licença-prêmio em dinheiro.',
    viagem_internacional: 'Não há tabela pública para o exterior. Informe o valor recebido em reais. É tratado como indenização, sem IRRF, previdência e CBPM.',
    reserva_designada: 'Decreto nº 69.059/2024, art. 7º: diária de 4,0 UBV para oficiais e 2,5 UBV para praças, por dia de 8 horas. Entra no IRRF do mês, sem previdência, CBPM e 13º. Depois de 12 meses, há férias com 1/3 sobre 20 diárias.',
    pensao: 'Percentual sobre a base escolhida em “Personalizar cálculo”, ou valor fixo. Lei nº 9.250/1995, art. 4º, II: reduz a base do IRRF mensal quando há decisão judicial, acordo homologado ou escritura pública. Se o desconto simplificado for mais vantajoso, ele é o aplicado.',
    outros: 'Desconto consolidado vindo de holerite salvo anteriormente. Ele não reduz o Imposto de Renda.',
};

/** Verbas da ativa: lançamento da tela e parcela da memória de cálculo. */
const ACTIVE_CREDIT_KEY: Partial<Record<MilitaryEventId, keyof MilitaryActiveCreditsMemory>> = Object.fromEntries(
    Object.entries(ACTIVE_CREDIT_CODE).map(([key, id]) => [id, key]));

const ADDED: Record<MilitaryEventId, Partial<MilitaryInputs>> = {
    decimo: { thirteenth: { part: 'adiantamento' } },
    ferias: { vacation: { days: FULL_VACATION_DAYS } },
    jornada: { dutyShifts: 0 },
    delegada: { delegatedActivity: 0 },
    representacao: { representations: [{ id: 'rep-1', organ: 'executivo', kind: 'funcao_atual', act: '', periodStart: '', mode: 'automatic', executiveGroup: 'III' }] },
    aulas_pm: { teachingClasses: [{ id: 'aula-1', date: '', courseName: '', level: 'csp', hours: 1, designationAct: '' }] },
    bancas_pm: { examBoards: [{ id: 'banca-1', date: '', examName: '', designationId: '', commanderGeneralDesignation: '', level: 'csp', hours: 1 }] },
    comissoes_pm: { examCommissions: [{ id: 'comissao-1', date: '', examName: '', designationId: '', commanderGeneralDesignation: '', activity: 'elaboracao', level: 'csp', hours: 1 }] },
    br: { resultsBonuses: [{ id: 'br-1', evaluatedYear: 2025, bimester: 1, mode: 'ubvs', informedUbvs: 20, effectiveDaysRatio: 1 }] },
    diaria_viagem: { travelDailies: [{ id: 'viagem-1', destination: '', destinationTier: 'df_manaus', overnights: 1 }] },
    substituicao: { substitutions: [{ id: 'substituicao-1', replacedPadrao: '', days: 0 }] },
    ajuda_custo: { relocations: [{ id: 'ajuda-1', reason: '' }] },
    licenca_premio: { leaveCash: {} },
    jeton: { sessionFees: [{ id: 'jeton-1', group: '', sessions: 0 }] },
    abono_permanencia: { permanence: {} },
    viagem_internacional: { internationalTravels: [{ id: 'exterior-1', destination: '' }] },
    reserva_designada: { reserveDesignation: {} },
    pensao: { alimony: { amount: 0, mode: 'percentual', percent: 30 } },
    outros: { otherDiscounts: 0 },
};

const REMOVED: Record<Exclude<MilitaryEventId, 'decimo' | 'ferias'>, Partial<MilitaryInputs>> = {
    jornada: { dutyShifts: undefined },
    delegada: { delegatedActivity: undefined, delegatedAgreements: undefined, delegatedMunicipality: undefined, delegatedSourcePayer: undefined },
    representacao: { representations: undefined },
    aulas_pm: { teachingClasses: undefined },
    bancas_pm: { examBoards: undefined },
    comissoes_pm: { examCommissions: undefined },
    br: { resultsBonuses: undefined },
    diaria_viagem: { travelDailies: undefined },
    substituicao: { substitutions: undefined },
    ajuda_custo: { relocations: undefined },
    licenca_premio: { leaveCash: undefined },
    jeton: { sessionFees: undefined },
    abono_permanencia: { permanence: undefined },
    viagem_internacional: { internationalTravels: undefined },
    reserva_designada: { reserveDesignation: undefined },
    pensao: { alimony: undefined },
    outros: { otherDiscounts: undefined },
};

const CREDIT_SUGGESTIONS = ['Acerto Retroativo', 'Diferença Salarial', 'Ressarcimento', 'Representação não incorporada'];
const DISCOUNT_SUGGESTIONS = ['Empréstimo Consignado', 'Associação / Sindicato', 'Seguro de Vida'];

const SHORTCUT_CLASS = 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-body-xs font-semibold text-brand-ink shadow-xs transition-all disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100';
const SHORTCUT_CREDIT_CLASS = 'hover:border-brand-blue/50 hover:bg-brand-blue/5 hover:text-brand-blue dark:hover:border-brand-sky/50 dark:hover:bg-brand-sky/10 dark:hover:text-brand-sky';
const SHORTCUT_DISCOUNT_CLASS = 'hover:border-error-400/60 hover:bg-error-50 hover:text-error-700 dark:hover:border-error-700 dark:hover:bg-error-900/20 dark:hover:text-error-300';

const createManualId = () =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `mil-${crypto.randomUUID()}`
        : `mil-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Créditos eventuais ou descontos: catálogo modal, atalhos no estado vazio, rubricas avulsas e card de abate-teto. */
export const MilitaryEventsSection: React.FC<Props> = ({
    type,
    rules,
    state,
    calculationReady,
    ceiling,
    aboveCeiling = false,
    onChange,
    onRemoved,
}) => {
    const [editing, setEditing] = useState<string | null>(null);
    const [catalogOpen, setCatalogOpen] = useState(false);
    const focusCard = useCalculatorTargetFocus();
    const closeEditor = useCallback(() => setEditing(null), []);
    const credit = type === 'C';
    const inputs = state.military!;
    const memory = state.militaryMemory;
    const competence = militaryCompetence(state);
    const dutyRule = rules.duty_shift
        ? resolveMonth<NonNullable<MilitaryPayrollRules['duty_shift']>['versions'][number]>(rules.duty_shift.versions, competence)
        : undefined;
    const events = militaryEvents(rules, state).filter(event => event.type === type);
    const addedEvents = events.filter(event => event.added);
    const manualAll = inputs.manualRubrics ?? [];
    const manualItems = manualAll.filter(item => item.tipo === type);
    const totalAdded = addedEvents.length + manualItems.length;
    const addLabel = credit ? 'Adicionar crédito' : 'Adicionar desconto';

    const updateManual = (id: string, patch: Partial<MilitaryManualRubric>) => {
        onChange({ manualRubrics: manualAll.map(item => item.id === id ? { ...item, ...patch } : item) });
    };

    const addManual = (presetDescription = '') => {
        const entry: MilitaryManualRubric = {
            id: createManualId(),
            tipo: type,
            descricao: presetDescription,
            valor: 0,
            ...(credit && presetDescription === 'Representação não incorporada' ? { categoria: 'representacao_nao_incorporada' as const } : {}),
            incideIR: credit,
            incidePrevidencia: false,
            incideAssistenciaMedica: false,
        };
        onChange({ manualRubrics: [...manualAll, entry] });
        setCatalogOpen(false);
        setEditing(`manual-${entry.id}`);
    };

    const removeManual = (entry: MilitaryManualRubric) => {
        const index = manualAll.findIndex(item => item.id === entry.id);
        onChange({ manualRubrics: manualAll.filter(item => item.id !== entry.id) });
        if (editing === `manual-${entry.id}`) setEditing(null);
        onRemoved?.({
            name: entry.descricao.trim() || (credit ? 'Crédito avulso' : 'Desconto avulso'),
            cardId: `manual-rubrica-${entry.id}`,
            restore: current => {
                const next = [...(current.manualRubrics ?? [])];
                next.splice(Math.max(0, index), 0, entry);
                return { manualRubrics: next };
            },
        });
    };

    const removeEvent = (event: MilitaryEvent) => {
        if (editing === event.id) setEditing(null);
        const notice = { name: event.label, cardId: militaryEventElementId(event.id) };
        if (event.id === 'decimo' || event.id === 'ferias') {
            onChange(event.id === 'decimo' ? changeMilitaryThirteenth(inputs, undefined) : changeMilitaryVacation(inputs, undefined));
            onRemoved?.({ ...notice, restore: current => restoreMilitaryExtra(current, inputs, event.id === 'decimo' ? 'thirteenth' : 'vacation') });
            return;
        }
        // Desfazer devolve exatamente os campos que a remoção vai limpar.
        const removed: Partial<MilitaryInputs> = event.id === 'representacao' && inactiveStatusOf(rules, inputs)
            ? { representations: inputs.representations?.filter(item => !isKeptRepresentation(item)) } : REMOVED[event.id];
        const previous = Object.fromEntries(
            Object.keys(removed).map(key => [key, inputs[key as keyof MilitaryInputs]]),
        ) as Partial<MilitaryInputs>;
        onChange(removed);
        onRemoved?.({ ...notice, restore: () => previous });
    };

    const addEvent = (event: MilitaryEvent) => {
        // Fora da ativa, a representação que se inclui é a incorporada; as demais continuam guardadas.
        onChange(event.id === 'representacao' && inactiveStatusOf(rules, inputs)
            ? { representations: [...(inputs.representations ?? []), ...ADDED.representacao.representations!.map(item => ({ ...item, id: 'rep-gri', kind: 'decimos_incorporados' as const }))] }
            : ADDED[event.id]);
        setCatalogOpen(false);
        setEditing(event.id);
    };

    const viewEvent = (event: MilitaryEvent) => {
        setCatalogOpen(false);
        window.requestAnimationFrame(() => focusCard(document.getElementById(militaryEventElementId(event.id))));
    };

    const extras = militaryExtraPays(memory);
    const extraLines = (id: MilitaryEventId) => (id === 'decimo' ? extras.thirteenth : extras.vacation)?.lines ?? [];

    const activeCredit = (id: MilitaryEventId) => {
        const key = ACTIVE_CREDIT_KEY[id];
        return key && memory?.activeCredits?.[key];
    };

    const eventAmounts = (id: MilitaryEventId): { amount?: { value: number; kind: 'gross' | 'discount' }; net?: number } => {
        if (!calculationReady) return {};
        if (id === 'pensao') return { amount: { value: memory?.alimony?.amount ?? 0, kind: 'discount' } };
        if (id === 'outros') return { amount: { value: inputs.otherDiscounts ?? 0, kind: 'discount' } };
        if (id === 'delegada') return { amount: { value: memory?.duty?.delegatedSummary?.totalCredit ?? inputs.delegatedActivity ?? 0, kind: 'gross' } };
        if (id === 'jornada') {
            const label = rules.duty_shift?.label ?? '';
            const val = memory?.duty?.lines.find(line => line.label.startsWith(label))?.credit ?? 0;
            return { amount: { value: val, kind: 'gross' } };
        }
        if (id === 'representacao') return { amount: { value: memory?.entrega3?.representation?.totalAmount ?? 0, kind: 'gross' } };
        if (id === 'aulas_pm') return { amount: { value: memory?.entrega3?.teachingAndExams?.classes.totalAmount ?? 0, kind: 'gross' } };
        if (id === 'bancas_pm') return { amount: { value: memory?.entrega3?.teachingAndExams?.boards.totalAmount ?? 0, kind: 'gross' } };
        if (id === 'comissoes_pm') return { amount: { value: memory?.entrega3?.teachingAndExams?.commissions.totalAmount ?? 0, kind: 'gross' } };
        if (id === 'br') return { amount: { value: memory?.entrega3?.resultsBonus?.totalAmount ?? 0, kind: 'gross' } };
        if (id === 'diaria_viagem') return { amount: { value: memory?.entrega3?.travelDailies?.totalAmount ?? 0, kind: 'gross' } };
        const active = activeCredit(id);
        if (active) return { amount: { value: active.amount, kind: 'gross' } };
        const lines = extraLines(id);
        const credits = lines.reduce((total, line) => total + (line.credit ?? 0), 0);
        const debits = lines.reduce((total, line) => total + (line.debit ?? 0), 0);
        return { amount: { value: credits, kind: 'gross' }, net: lines.length ? Math.round((credits - debits) * 100) / 100 : undefined };
    };

    const eventSummaryLines = (id: MilitaryEventId) => {
        if (!calculationReady) return [];
        const active = activeCredit(id);
        const activeLines = active?.items.map(item => ({ label: item.label, value: item.amount, isDiscount: false })) ?? [];
        if (id === 'decimo' || id === 'ferias' || id === 'reserva_designada') {
            const lines = extraLines(id).map(line => ({
                label: line.label,
                value: line.credit ?? line.debit ?? 0,
                isDiscount: line.debit !== undefined,
            }));
            const net = extraLines(id).reduce((t, l) => t + (l.credit ?? 0) - (l.debit ?? 0), 0);
            if (id === 'reserva_designada') return [...activeLines, ...lines];
            return lines.length ? [...lines, { label: 'Líquido da parcela nesta folha', value: Math.round(net * 100) / 100, isDiscount: false }] : [];
        }
        if (id === 'jornada') {
            const label = rules.duty_shift?.label ?? '';
            const line = memory?.duty?.lines.find(item => item.label.startsWith(label));
            const impact = memory?.duty?.dejemTaxImpact;
            if (!line) return [];
            return [
                { label: line.label, value: line.credit, isDiscount: false },
                ...(impact && !impact.judicialExemption && impact.deltaIrrf > 0
                    ? [{ label: 'Acréscimo de IRRF (já integrado ao IRRF mensal)', value: impact.deltaIrrf, isDiscount: true }]
                    : []),
                ...(impact
                    ? [{ label: 'Ganho líquido incremental', value: impact.deltaNet, isDiscount: false }]
                    : []),
            ];
        }
        if (id === 'delegada') {
            const total = memory?.duty?.delegatedSummary?.totalCredit ?? inputs.delegatedActivity ?? 0;
            return total > 0
                ? [{ label: rules.delegated_activity?.label ?? 'Atividade Delegada', value: total, isDiscount: false }]
                : [];
        }
        if (active) return activeLines;
        if (id === 'pensao') {
            return memory?.alimony ? alimonySummaryLines(memory.alimony) : [];
        }
        return (inputs.otherDiscounts ?? 0) > 0
            ? [{ label: 'Outros descontos em folha', value: inputs.otherDiscounts ?? 0, isDiscount: true }]
            : [];
    };

    const source = (id: MilitaryEventId) => id === 'decimo' ? resolveMonth(rules.thirteenth?.versions, competence)?.source
        : id === 'ferias' ? resolveMonth(rules.vacation?.versions, competence)?.source
            : id === 'jornada' ? dutyRule?.source
                : id === 'pensao' ? resolveMonth(rules.alimony?.versions, competence)?.source : activeCredit(id)?.sources[0]?.source;

    const monthCeiling = militaryCeilingOf(memory);
    const showCeilingCard = !credit && (aboveCeiling || Boolean(monthCeiling && (monthCeiling.amountWithPending ?? monthCeiling.amount) > 0));

    return (
        <div id={credit ? 'creditos-eventuais' : 'descontos'} tabIndex={-1} className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">
                    {credit ? 'Créditos adicionados' : 'Descontos adicionados'} ({totalAdded})
                </h3>
                <button
                    type="button"
                    onClick={() => setCatalogOpen(true)}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-body-sm font-semibold text-white shadow-sm transition-colors ${credit
                        ? 'bg-brand-ink hover:bg-brand-blue dark:bg-brand-blue dark:hover:bg-brand-sky dark:hover:text-brand-ink'
                        : 'bg-brand-ink hover:bg-error-700 dark:bg-error-700 dark:hover:bg-error-600'}`}
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{addLabel}</span>
                </button>
            </div>

            {showCeilingCard && <MilitaryCeilingCard memory={monthCeiling} ceiling={ceiling} />}

            {totalAdded === 0 && (
                <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/80 p-5 dark:border-neutral-700 dark:bg-neutral-900/50">
                    <p className="text-body font-bold text-brand-ink dark:text-white">Nenhum lançamento adicionado.</p>
                    <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-300">
                        {credit ? 'Use um atalho rápido abaixo para incluir uma verba comum ou abra o catálogo completo.' : 'Use um atalho rápido abaixo ou abra o catálogo para incluir um desconto.'}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={credit ? 'Atalhos rápidos de créditos' : 'Atalhos rápidos de descontos'}>
                        {events.map(event => {
                            const Icon = ICONS[event.id];
                            return (
                                <button key={event.id} id={militaryEventElementId(event.id)} type="button" disabled={Boolean(event.blocked)} onClick={() => addEvent(event)}
                                    className={`${SHORTCUT_CLASS} ${credit ? SHORTCUT_CREDIT_CLASS : SHORTCUT_DISCOUNT_CLASS}`}>
                                    <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                                    <span>{event.label}</span>
                                    <Plus className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                                </button>
                            );
                        })}
                        {!credit && DISCOUNT_SUGGESTIONS.map(label => (
                            <button key={label} type="button" onClick={() => addManual(label)} className={`${SHORTCUT_CLASS} ${SHORTCUT_DISCOUNT_CLASS}`}>
                                <FileSpreadsheet className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                                <span>{label}</span>
                                <Plus className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                            </button>
                        ))}
                        <button type="button" onClick={() => addManual('')}
                            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-brand-blue/40 bg-brand-blue/5 px-3.5 py-2 text-body-xs font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:bg-brand-sky/10 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink">
                            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{addLabel} avulso</span>
                        </button>
                    </div>
                </div>
            )}

            {totalAdded > 0 && (
                <div className="border-t border-neutral-200 dark:border-neutral-700">
                    {addedEvents.map(event => {
                        const { amount, net } = eventAmounts(event.id);
                        return (
                            <MilitaryEventRow
                                key={event.id}
                                event={event}
                                icon={ICONS[event.id]}
                                credit={credit}
                                helpText={HELP[event.id]}
                                source={source(event.id)}
                                editing={editing === event.id}
                                inputs={inputs}
                                rules={rules}
                                rank={{ cargo: state.cargo, padrao: state.padrao }}
                                competence={competence}
                                activeCredit={calculationReady ? activeCredit(event.id) : undefined}
                                year={state.anoRef}
                                dutyRule={dutyRule}
                                dejemImpact={memory?.duty?.dejemTaxImpact}
                                alimony={memory?.alimony}
                                thirteenth={memory?.thirteenth}
                                vacation={memory?.vacation}
                                calculationReady={calculationReady}
                                amount={amount}
                                net={net}
                                summaryLines={eventSummaryLines(event.id)}
                                onEdit={() => setEditing(event.id)}
                                onClose={closeEditor}
                                onRemove={() => removeEvent(event)}
                                onChange={onChange}
                            />
                        );
                    })}

                    {manualItems.map((entry, idx) => (
                        <MilitaryManualRubricRow
                            key={entry.id}
                            entry={entry}
                            index={idx}
                            credit={credit}
                            rules={rules}
                            suggestions={credit ? CREDIT_SUGGESTIONS : DISCOUNT_SUGGESTIONS}
                            editing={editing === `manual-${entry.id}`}
                            onEdit={() => setEditing(`manual-${entry.id}`)}
                            onClose={closeEditor}
                            onRemove={() => removeManual(entry)}
                            onUpdate={patch => updateManual(entry.id, patch)}
                        />
                    ))}
                </div>
            )}

            <MilitaryCatalogDialog
                open={catalogOpen}
                type={type}
                events={events}
                icons={ICONS}
                onClose={() => setCatalogOpen(false)}
                onAddEvent={addEvent}
                onViewEvent={viewEvent}
                onAddManual={() => addManual('')}
            />
        </div>
    );
};
