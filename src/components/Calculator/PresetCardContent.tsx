import React from 'react';
import { CalculatorState, CourtConfig, NightShiftEntry, OvertimeEntry, SubstitutionEntry } from '../../types';
import { VacationCard } from './cards/VacationCard';
import { GratificationCard } from './cards/GratificationCard';
import { ThirteenthCard } from './cards/ThirteenthCard';
import { OvertimeCard } from './cards/OvertimeCard';
import { NightShiftCard } from './cards/NightShiftCard';
import { SubstitutionCard } from './cards/SubstitutionCard';
import { TransportIndemnityCard } from './cards/TransportIndemnityCard';
import { OccupationalPayCard } from './cards/OccupationalPayCard';
import { DangerPayCard } from './cards/DangerPayCard';
import { HardshipPayCard } from './cards/HardshipPayCard';
import { GeccCard } from './cards/GeccCard';
import { BirthAllowanceCard } from './cards/BirthAllowanceCard';
import { HealthPlanCard } from './cards/HealthPlanCard';
import { HousingAllowanceCard } from './cards/HousingAllowanceCard';
import { DailiesCard } from './cards/DailiesCard';
import { PensaoAlimenticiaCard } from './cards/PensaoAlimenticiaCard';
import { ConsignableLoansCard } from './cards/ConsignableLoansCard';
import { SimplePresetFields } from './SimplePresetFields';
import { resolveOvertimeEntry, resolveSubstitutionEntry } from './presetEntryResolvers';
import { UnlinkedPresetEntryNotice } from './UnlinkedPresetEntryNotice';
import { PresetInstance } from './dynamicPayrollForm.helpers';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';

interface PresetCardContentProps {
    instance: PresetInstance;
    state: CalculatorState;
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
    calculationReady?: boolean;
    calculationPending?: boolean;
    inputState?: CalculatorState;
    onVacationEditingChange?: (editing: boolean) => void;
    onThirteenthEditingChange?: (editing: boolean) => void;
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
    updateNightShiftEntry,
    updateSubstitutionEntry,
    courtConfig,
    careerBasicSalary,
    calculationReady = false,
    calculationPending = false,
    inputState,
    onVacationEditingChange,
    onThirteenthEditingChange,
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
                courtConfig={courtConfig}
            />
        );
    }

    if (presetId === 'gratificacao') {
        return <GratificationCard state={state} update={update} styles={styles} courtConfig={courtConfig} competenciaReferencia={competenciaReferencia} />;
    }

    if (presetId === 'periculosidade' && instance.occupationalPayEntryId) {
        return <DangerPayCard state={state} update={update} entryId={instance.occupationalPayEntryId}
            styles={styles} courtConfig={courtConfig} careerBasicSalary={careerBasicSalary} />;
    }

    if (presetId === 'penosidade' && instance.occupationalPayEntryId) {
        return <HardshipPayCard state={state} update={update} entryId={instance.occupationalPayEntryId}
            styles={styles} courtConfig={courtConfig} careerBasicSalary={careerBasicSalary} />;
    }

    if (presetId === 'insalubridade') {
        return <OccupationalPayCard state={state} inputState={inputState} update={update} entryId={instance.occupationalPayEntryId ?? 'occupational-legacy'} styles={styles} courtConfig={courtConfig} competenciaReferencia={competenciaReferencia} careerBasicSalary={careerBasicSalary} />;
    }

    if (presetId === 'gecc') {
        return <GeccCard state={state} update={update} styles={styles} courtConfig={courtConfig} competenciaReferencia={competenciaReferencia} />;
    }

    if (presetId === 'indenizacao_transporte') {
        return <TransportIndemnityCard state={state} update={update} styles={styles} competenciaReferencia={competenciaReferencia} courtConfig={courtConfig} />;
    }

    if (presetId === 'auxilio_natalidade') {
        return <BirthAllowanceCard state={state} update={update} styles={styles} courtConfig={courtConfig} competenciaReferencia={competenciaReferencia} />;
    }

    if (presetId === 'plano_saude') {
        return <HealthPlanCard state={state} update={update} styles={styles} courtConfig={courtConfig} competenciaReferencia={competenciaReferencia} calculationReady={calculationReady} />;
    }

    if (presetId === 'auxilio_moradia') {
        return <HousingAllowanceCard state={state} update={update} styles={styles} courtConfig={courtConfig} competenciaReferencia={competenciaReferencia} />;
    }

    if (presetId === 'ferias') {
        return <VacationCard overview={vacationOverview} inputState={inputState} onEditingChange={onVacationEditingChange} calculationReady={calculationReady} state={state} update={update} competenciaReferencia={competenciaReferencia} styles={styles} courtConfig={courtConfig} />;
    }

    if (presetId === 'decimo') {
        return <ThirteenthCard calculationReady={calculationReady} inputState={inputState} onEditingChange={onThirteenthEditingChange} overview={thirteenthOverview} state={state} update={update} competenciaReferencia={competenciaReferencia} styles={styles} courtConfig={courtConfig} />;
    }

    if (presetId === 'hora_extra') {
        const overtimeEntry = resolveOvertimeEntry(instance, state);

        if (!overtimeEntry) {
            return <UnlinkedPresetEntryNotice />;
        }

        const calculatedOvertime = state.overtimeCalculatedEntries?.find(item => item.id === overtimeEntry.id);
        return (
            <OvertimeCard
                entry={overtimeEntry}
                updateEntry={updateOvertimeEntry}
                calculationReady={calculationReady}
                grossTotal={calculatedOvertime?.heTotal ?? 0}
                functionDetails={calculatedOvertime?.detalhamentoPorFuncao}
                functionKeys={functionKeys}
                eligibleFunctionKeys={calculatedOvertime?.funcoesSubstituicaoElegiveis ?? []}
                baseItems={calculatedOvertime?.composicaoBase}
                baseTotal={calculatedOvertime?.baseRemuneracao}
                noturnoBloqueadoPorFuncao={calculatedOvertime?.noturnoBloqueadoPorFuncao}
                horas50NoturnasComputadas={calculatedOvertime?.horas50NoturnasComputadas}
                horas100NoturnasComputadas={calculatedOvertime?.horas100NoturnasComputadas}
                competenciaReferencia={competenciaReferencia}
                styles={styles}
                courtConfig={courtConfig}
                gratEspecificaTipo={state.gratEspecificaTipo}
                gaactaAtivo={Boolean(state.gaactaAtivo)}
                gaactaRecesso={Boolean(state.gaactaRecesso)}
                commissionProfile={(inputState ?? state).commissionProfile}
                funcao={(inputState ?? state).funcao}
                updateCommissionProfile={profile => update('commissionProfile', profile)}
            />
        );
    }

    if (presetId === 'adicional_noturno') {
        const nightShiftEntry = instance.nightShiftEntryId
            ? state.nightShiftEntries?.find(e => e.id === instance.nightShiftEntryId)
            : state.nightShiftEntries?.[0];

        if (!nightShiftEntry || !updateNightShiftEntry) {
            return <UnlinkedPresetEntryNotice />;
        }

        const calculatedNightShift = state.nightShiftCalculatedEntries?.find(item => item.id === nightShiftEntry.id);
        return (
            <NightShiftCard
                entry={nightShiftEntry}
                calculated={calculatedNightShift}
                updateEntry={updateNightShiftEntry}
                calculationReady={calculationReady}
                competenciaReferencia={competenciaReferencia}
                styles={styles}
                courtConfig={courtConfig}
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
                gratEspecificaTipo={state.gratEspecificaTipo}
                competenciaReferencia={competenciaReferencia}
                notice={resolveOrgCapabilities(courtConfig).substitution.notice}
                styles={styles}
            />
        );
    }

    if (presetId === 'diarias') {
        return (
            <DailiesCard
                inputState={inputState}
                calculationReady={calculationReady}
                calculationPending={calculationPending}
                state={state}
                update={update}
                styles={styles}
                courtConfig={courtConfig}
                competenciaReferencia={competenciaReferencia}
            />
        );
    }

    if (presetId === 'emprestimos') {
        return (
            <ConsignableLoansCard
                state={state}
                update={update}
                courtConfig={courtConfig}
                calculationReady={calculationReady}
                styles={styles}
            />
        );
    }

    if (presetId === 'pensao') {
        return (
            <PensaoAlimenticiaCard
                state={state}
                calculationReady={calculationReady}
                update={update}
                courtConfig={courtConfig}
                competenciaReferencia={competenciaReferencia}
            />
        );
    }

    return null;
};
