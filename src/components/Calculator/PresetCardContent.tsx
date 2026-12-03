import React from 'react';
import { CalculatorState, CourtConfig, OvertimeEntry, SubstitutionEntry } from '../../types';
import { VacationCard } from './cards/VacationCard';
import { GratificationCard } from './cards/GratificationCard';
import { ThirteenthCard } from './cards/ThirteenthCard';
import { OvertimeCard } from './cards/OvertimeCard';
import { SubstitutionCard } from './cards/SubstitutionCard';
import { TransportIndemnityCard } from './cards/TransportIndemnityCard';
import { OccupationalPayCard } from './cards/OccupationalPayCard';
import { DangerPayCard } from './cards/DangerPayCard';
import { GeccCard } from './cards/GeccCard';
import { DailiesCard } from './cards/DailiesCard';
import { PensaoAlimenticiaCard } from './cards/PensaoAlimenticiaCard';
import { SimplePresetFields } from './SimplePresetFields';
import { resolveOvertimeEntry, resolveSubstitutionEntry } from './presetEntryResolvers';
import { UnlinkedPresetEntryNotice } from './UnlinkedPresetEntryNotice';
import { PresetInstance } from './dynamicPayrollForm.helpers';

interface PresetCardContentProps {
    instance: PresetInstance;
    state: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    styles: any;
    isNovoAQ: boolean;
    competenciaReferencia: string;
    functionKeys: string[];
    updateOvertimeEntry: (id: string, patch: Partial<OvertimeEntry>) => void;
    updateSubstitutionEntry: (id: string, patch: Partial<SubstitutionEntry>) => void;
    courtConfig: CourtConfig;
    careerBasicSalary?: number;
    calculationReady?: boolean;
    calculationPending?: boolean;
    inputState?: CalculatorState;
    onVacationEditingChange?: (editing: boolean) => void;
    onThirteenthEditingChange?: (editing: boolean) => void;
    onDailiesEditingChange?: (editing: boolean) => void;
    vacationOverview?: React.ReactNode;
    thirteenthOverview?: React.ReactNode;
}

export const PresetCardContent: React.FC<PresetCardContentProps> = ({
    instance,
    state,
    update,
    styles,
    isNovoAQ,
    competenciaReferencia,
    functionKeys,
    updateOvertimeEntry,
    updateSubstitutionEntry,
    courtConfig,
    careerBasicSalary,
    calculationReady = false,
    calculationPending = false,
    inputState,
    onVacationEditingChange,
    onThirteenthEditingChange,
    onDailiesEditingChange,
    vacationOverview,
    thirteenthOverview
}) => {
    const presetId = instance.presetId;

    if (
        presetId === 'aq' ||
        presetId === 'vantagens' ||
        presetId === 'abono' ||
        presetId === 'aux_transporte'
    ) {
        return (
            <SimplePresetFields
                presetId={presetId}
                state={state}
                update={update}
                styles={styles}
                isNovoAQ={isNovoAQ}
            />
        );
    }

    if (presetId === 'gratificacao') {
        return <GratificationCard state={state} update={update} styles={styles} courtConfig={courtConfig} competenciaReferencia={competenciaReferencia} />;
    }

    if (presetId === 'periculosidade' && instance.occupationalPayEntryId) {
        return <DangerPayCard state={state} update={update} entryId={instance.occupationalPayEntryId}
            styles={styles} careerBasicSalary={careerBasicSalary} />;
    }

    if (presetId === 'insalubridade') {
        return <OccupationalPayCard state={state} update={update} entryId={instance.occupationalPayEntryId ?? 'occupational-legacy'} styles={styles} courtConfig={courtConfig} competenciaReferencia={competenciaReferencia} careerBasicSalary={careerBasicSalary} />;
    }

    if (presetId === 'gecc') {
        return <GeccCard state={state} update={update} styles={styles} courtConfig={courtConfig} competenciaReferencia={competenciaReferencia} />;
    }

    if (presetId === 'indenizacao_transporte') {
        return <TransportIndemnityCard state={state} update={update} styles={styles} competenciaReferencia={competenciaReferencia} courtConfig={courtConfig} />;
    }

    if (presetId === 'ferias') {
        return <VacationCard overview={vacationOverview} inputState={inputState} onEditingChange={onVacationEditingChange} calculationReady={calculationReady} state={state} update={update} competenciaReferencia={competenciaReferencia} styles={styles} courtConfig={courtConfig} />;
    }

    if (presetId === 'decimo') {
        return <ThirteenthCard inputState={inputState} onEditingChange={onThirteenthEditingChange} overview={thirteenthOverview} state={state} update={update} competenciaReferencia={competenciaReferencia} styles={styles} courtConfig={courtConfig} />;
    }

    if (presetId === 'hora_extra') {
        const overtimeEntry = resolveOvertimeEntry(instance, state);

        if (!overtimeEntry) {
            return <UnlinkedPresetEntryNotice />;
        }

        return (
            <OvertimeCard
                entry={overtimeEntry}
                updateEntry={updateOvertimeEntry}
                calculationReady={calculationReady}
                grossTotal={state.overtimeCalculatedEntries?.find(item => item.id === overtimeEntry.id)?.heTotal ?? 0}
                functionDetails={state.overtimeCalculatedEntries?.find(item => item.id === overtimeEntry.id)?.detalhamentoPorFuncao}
                functionKeys={functionKeys}
                eligibleFunctionKeys={state.overtimeCalculatedEntries?.find(item => item.id === overtimeEntry.id)?.funcoesSubstituicaoElegiveis ?? []}
                baseItems={state.overtimeCalculatedEntries?.find(item => item.id === overtimeEntry.id)?.composicaoBase}
                baseTotal={state.overtimeCalculatedEntries?.find(item => item.id === overtimeEntry.id)?.baseRemuneracao}
                competenciaReferencia={competenciaReferencia}
                styles={styles}
                courtConfig={courtConfig}
                gaactaAtivo={Boolean(state.gaactaAtivo)}
                gaactaRecesso={Boolean(state.gaactaRecesso)}
            />
        );
    }

    if (presetId === 'substituicao') {
        const substitutionEntry = resolveSubstitutionEntry(instance, state);

        if (!substitutionEntry) {
            return <UnlinkedPresetEntryNotice />;
        }

        return (
            <SubstitutionCard
                entry={substitutionEntry}
                updateEntry={updateSubstitutionEntry}
                calculationReady={calculationReady}
                calculationPending={calculationPending}
                eligibleFunctionKeys={state.substitutionCalculatedEntries?.find(item => item.id === substitutionEntry.id)?.funcoesSubstituicaoElegiveis}
                functionDetails={state.substitutionCalculatedEntries?.find(item => item.id === substitutionEntry.id)?.detalhamentoPorFuncao}
                functionKeys={functionKeys}
                competenciaReferencia={competenciaReferencia}
                styles={styles}
            />
        );
    }

    if (presetId === 'diarias') {
        return (
            <DailiesCard
                inputState={inputState}
                calculationReady={calculationReady}
                onEditingChange={onDailiesEditingChange}
                state={state}
                update={update}
                styles={styles}
                courtConfig={courtConfig}
                competenciaReferencia={competenciaReferencia}
            />
        );
    }

    if (presetId === 'pensao') {
        return (
            <PensaoAlimenticiaCard
                state={state}
                calculationReady={calculationReady}
                update={update}
                styles={styles}
                courtConfig={courtConfig}
                competenciaReferencia={competenciaReferencia}
            />
        );
    }

    return null;
};
