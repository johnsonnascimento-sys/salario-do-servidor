import React, { useState } from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { PresetGrossSummary } from './PresetGrossSummary';
import { VacationOverview } from './VacationOverview';
import { ThirteenthOverview } from './ThirteenthOverview';
import { DailiesCalculationNotes } from './DailiesCalculationNotes';
import { getDailiesPresentation } from './dailiesPresentation';
import { SharedPensionSummary } from './SharedPensionSummary';
import { PresetCardContent } from './PresetCardContent';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { RubricCardHeading } from './RubricCardHeading';
import { RubricEditorDialog, type RubricEditorControls } from './RubricEditorDialog';
import { isDiscountPreset, PresetGrossLine, PresetInstance, MULTI_INSTANCE_PRESETS, roundCurrency } from './dynamicPayrollForm.helpers';
import { buildPresetHelpContent, getPresetHeaderInfo } from './presetInstanceHelp';
import { CalculatorState, CourtConfig, NightShiftEntry, OvertimeEntry, SubstitutionEntry } from '../../types';
import { usesCjfOccupationalRule } from '../../services/agency/engine/modules/occupationalPayCalculations';
import { resolveMonth } from '../../services/config/monthlyRule';
import { toReferenceMonthIndex } from './referenceDateUtils';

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
    const alimony = isDiscountPreset(instance.presetId);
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
    const help = buildPresetHelpContent(instance.presetId, headerInfo, courtConfig, state);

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

            {!thirteenthEditing && !vacationEditing && !dailiesEditing && instance.presetId !== 'auxilio_natalidade' && instance.presetId !== 'plano_saude' && instance.presetId !== 'auxilio_moradia' && <PresetGrossSummary compact={Boolean(editor) || occupational || ['hora_extra', 'indenizacao_transporte', 'decimo', 'substituicao', 'ferias', 'diarias'].includes(instance.presetId)} lines={summaryLines}>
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
            className={`${editor ? styles.statementRow : `${styles.card} space-y-4`} transition-shadow ${draggingPreset === instance.key ? 'ring-2 ring-brand-blue/40 border-brand-blue/60 shadow-lg dark:ring-brand-sky/40 dark:border-brand-sky/60' : ''} ${reorderMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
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
                <h3 className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">{instanceTitle}</h3>
            </CalculatorCardHeading>}
            {reorderMode && movePreset && <div className="mt-2 flex justify-end gap-1.5">
                <button type="button" disabled={!canMoveUp} onClick={() => movePreset(instance.key, -1)} aria-label={`Mover ${headerInfo.title}, posição ${position + 1}, para cima`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 transition-colors hover:border-brand-blue/40 hover:bg-brand-blue/5 hover:text-brand-blue disabled:opacity-30 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:border-brand-sky/40 dark:hover:text-brand-sky"><ArrowUp className="h-5 w-5" /></button>
                <button type="button" disabled={!canMoveDown} onClick={() => movePreset(instance.key, 1)} aria-label={`Mover ${headerInfo.title}, posição ${position + 1}, para baixo`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 transition-colors hover:border-brand-blue/40 hover:bg-brand-blue/5 hover:text-brand-blue disabled:opacity-30 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:border-brand-sky/40 dark:hover:text-brand-sky"><ArrowDown className="h-5 w-5" /></button>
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
