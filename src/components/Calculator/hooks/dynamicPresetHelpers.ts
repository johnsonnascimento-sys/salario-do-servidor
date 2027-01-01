import { CalculatorState, NightShiftEntry, OvertimeEntry, SubstitutionEntry } from '../../../types';
import type { OccupationalPayEntry } from '../../../types/occupationalPay';
import {
    DEFAULT_PRESETS,
    PREDEFINED_OPTIONS,
    PredefinedRubricId,
    PresetInstance,
    createUniqueId,
    hasPresetValue
} from '../dynamicPayrollForm.helpers';

export const isCatalogPreset = (id: PredefinedRubricId) =>
    id !== 'gaacta' && id !== 'licenca' && id !== 'pre_escolar' && id !== 'aux_transporte';

export const createOvertimeEntry = (): OvertimeEntry => ({
    id: createUniqueId('he-entry'),
    qtd50: 0,
    qtd100: 0,
    isEA: false,
    excluirIR: false,
    usarSubstituicaoFuncao: false,
    competenciaRef: '',
    emRecesso: false
});

export const createNightShiftEntry = (): NightShiftEntry => ({
    id: createUniqueId('noturno-entry'),
    horasRelogio: 0,
    horasJaConvertidas: false,
    isEA: false,
    excluirIR: false
});

export const createSubstitutionEntry = (): SubstitutionEntry => ({
    id: createUniqueId('subst-entry'),
    dias: {},
    isEA: false,
    excluirIR: false,
    pssIsEA: false
});

export const createOccupationalPayEntry = (): OccupationalPayEntry => ({
    id: createUniqueId('occupational-entry'),
    modality: ''
});

export const getOccupationalEntries = (state: CalculatorState): OccupationalPayEntry[] =>
    Array.isArray(state.occupationalPayEntries)
        ? state.occupationalPayEntries
        : state.occupationalPay ? [{ ...state.occupationalPay, id: 'occupational-legacy' }] : [];

export const buildInitialPresetInstances = (
    state: CalculatorState,
    initialState: CalculatorState
): PresetInstance[] => {
    const instances: PresetInstance[] = [];
    const selectedIds = Array.from(new Set([
        ...DEFAULT_PRESETS,
        ...PREDEFINED_OPTIONS.filter(option => isCatalogPreset(option.id) && hasPresetValue(option.id, initialState)).map(option => option.id)
    ]));

    selectedIds.forEach((presetId) => {
        if (presetId === 'hora_extra' && state.overtimeEntries.length > 0) {
            state.overtimeEntries.forEach((entry) => {
                instances.push({
                    key: createUniqueId(`preset-${presetId}`),
                    presetId,
                    overtimeEntryId: entry.id
                });
            });
            return;
        }
        if (presetId === 'adicional_noturno' && (state.nightShiftEntries?.length || 0) > 0) {
            (state.nightShiftEntries || []).forEach((entry) => {
                instances.push({
                    key: createUniqueId(`preset-${presetId}`),
                    presetId,
                    nightShiftEntryId: entry.id
                });
            });
            return;
        }
        if (presetId === 'substituicao' && state.substitutionEntries.length > 0) {
            state.substitutionEntries.forEach((entry) => {
                instances.push({
                    key: createUniqueId(`preset-${presetId}`),
                    presetId,
                    substitutionEntryId: entry.id
                });
            });
            return;
        }
        if (presetId === 'insalubridade' || presetId === 'periculosidade' || presetId === 'penosidade') {
            getOccupationalEntries(state).filter(entry => {
                if (presetId === 'periculosidade') return entry.modality === 'danger';
                if (presetId === 'penosidade') return entry.modality === 'hardship';
                return entry.modality !== 'danger' && entry.modality !== 'hardship';
            }).forEach(entry => instances.push({
                key: createUniqueId(`preset-${presetId}`), presetId, occupationalPayEntryId: entry.id
            }));
            if (instances.some(instance => instance.presetId === presetId)) return;
        }

        instances.push({
            key: createUniqueId(`preset-${presetId}`),
            presetId
        });
    });

    return instances;
};

export const areOvertimeEntriesEqual = (
    nextEntries: OvertimeEntry[],
    existingEntries: OvertimeEntry[]
): boolean => {
    if (nextEntries.length !== existingEntries.length) return false;
    return nextEntries.every((entry, index) => {
        const current = existingEntries[index];
        const horasPorFuncaoKeys = new Set([
            ...Object.keys(entry.horasPorFuncao || {}),
            ...Object.keys(current?.horasPorFuncao || {})
        ]);
        const horasPorFuncaoEqual = Array.from(horasPorFuncaoKeys).every((key) => (
            Object.prototype.hasOwnProperty.call(entry.horasPorFuncao || {}, key) ===
                Object.prototype.hasOwnProperty.call(current?.horasPorFuncao || {}, key) &&
            (entry.horasPorFuncao?.[key]?.qtd50 || 0) === (current?.horasPorFuncao?.[key]?.qtd50 || 0) &&
            (entry.horasPorFuncao?.[key]?.qtd100 || 0) === (current?.horasPorFuncao?.[key]?.qtd100 || 0)
        ));
        return (
            !!current &&
            current.id === entry.id &&
            current.qtd50 === entry.qtd50 &&
            current.qtd100 === entry.qtd100 &&
            current.isEA === entry.isEA &&
            current.excluirIR === entry.excluirIR &&
            current.usarSubstituicaoFuncao === entry.usarSubstituicaoFuncao &&
            (current.descontarGratEspecifica !== false) === (entry.descontarGratEspecifica !== false) &&
            current.competenciaRef === entry.competenciaRef &&
            horasPorFuncaoEqual
        );
    });
};

export const areSubstitutionEntriesEqual = (
    nextEntries: SubstitutionEntry[],
    existingEntries: SubstitutionEntry[]
): boolean => {
    if (nextEntries.length !== existingEntries.length) return false;
    return nextEntries.every((entry, index) => {
        const current = existingEntries[index];
        const diasKeys = new Set([
            ...Object.keys(entry.dias || {}),
            ...Object.keys(current?.dias || {})
        ]);
        const diasEqual = Array.from(diasKeys).every((key) => (
            Object.prototype.hasOwnProperty.call(entry.dias || {}, key) ===
                Object.prototype.hasOwnProperty.call(current?.dias || {}, key) &&
            (entry.dias?.[key] || 0) === (current?.dias?.[key] || 0)
        ));
        return (
            !!current &&
            current.id === entry.id &&
            current.isEA === entry.isEA &&
            current.excluirIR === entry.excluirIR &&
            current.pssIsEA === entry.pssIsEA &&
            (current.descontarGratEspecifica !== false) === (entry.descontarGratEspecifica !== false) &&
            diasEqual
        );
    });
};

export const clearPresetFields = (
    presetId: PredefinedRubricId,
    update: (field: keyof CalculatorState, value: any) => void,
    gratificationOutsideBases = false,
) => {
    switch (presetId) {
        case 'aq':
            update('aqTituloPerc', 0);
            update('aqTreinoPerc', 0);
            update('aqTituloVR', 0);
            update('aqTreinoVR', 0);
            break;
        case 'gratificacao':
            update('gratEspecificaTipo', '0');
            update('gratEspecificaValor', 0);
            update('gratIncideVencimento', true);
            update('gratIncideGAJ', false);
            update('gratIncideFuncao', false);
            update('gratIncideAQTitulo', false);
            update('gratIncideAQTreino', false);
            update('gratIncideATS', false);
            update('gratIncideVPNI', false);
            update('gratIncideAbono', false);
            update('gratOutrasParcelas', 0);
            update('gratRubricasInclusas', {});
            break;
        case 'vantagens':
            update('vpni_lei', 0);
            update('vpni_decisao', 0);
            update('ats', 0);
            break;
        case 'abono':
            update('recebeAbono', false);
            break;
        case 'ferias':
            update('manualFerias', false);
            update('ferias1_3', 0);
            update('feriasDesc', 0);
            update('feriasDescManual', false);
            update('feriasAntecipadas', false);
            update('feriasIncideVencimento', true);
            update('feriasIncideGAJ', true);
            update('feriasIncideFuncao', true);
            update('feriasIncideAQTitulo', true);
            update('feriasIncideAQTreino', true);
            update('feriasIncideATS', true);
            update('feriasIncideVPNI', true);
            update('feriasIncideAbono', true);
            update('feriasIncideGrat', !gratificationOutsideBases);
            update('feriasOutrasParcelas', 0);
            update('feriasRubricasInclusas', {});
            update('feriasIncidencias', {});
            break;
        case 'decimo':
            update('thirteenthPayroll', undefined);
            update('segunda13ModoVenc', undefined);
            update('segunda13ModoFC', undefined);
            update('manualAdiant13', false);
            update('adiant13Venc', 0);
            update('adiant13FC', 0);
            update('segunda13Venc', 0);
            update('segunda13FC', 0);
            update('decimoIncideAbono', true);
            update('decimoIncidencias', {});
            break;
        case 'hora_extra':
            update('heQtd50', 0);
            update('heQtd100', 0);
            update('heIsEA', false);
            update('hePssIsEA', false);
            update('heExcluirIR', false);
            update('overtimeEntries', []);
            break;
        case 'substituicao':
            update('substIsEA', false);
            update('substPssIsEA', false);
            update('substitutionEntries', []);
            break;
        case 'insalubridade':
        case 'periculosidade':
        case 'penosidade':
            update('occupationalPay', undefined);
            break;
        case 'gecc':
            update('geccEntries', []);
            break;
        case 'indenizacao_transporte':
            update('transporteIndenizacaoAtivo', false);
            update('transporteIndenizacaoDias', 0);
            update('transporteIndenizacaoSelecao', undefined);
            break;
        case 'auxilio_natalidade':
            update('auxilioNatalidadeAtivo', false);
            update('auxilioNatalidadeQtd', 1);
            break;
        case 'auxilio_moradia':
            update('auxilioMoradiaAtivo', false);
            update('auxilioMoradiaInput', undefined);
            break;
        case 'plano_saude':
            update('planoSaudeAtivo', false);
            update('planoSaudeInput', undefined);
            break;
        case 'diarias':
            update('diariasQtd', 0);
            update('diariasEmbarque', 'nenhum');
            update('diariasEmbarqueSentido', undefined);
            update('diariasTrechosTransporte', []);
            update('diariasCidadesDestino', undefined);
            update('diariasModoDesconto', 'manual');
            update('diariasDataInicio', '');
            update('diariasDataFim', '');
            update('diariasFeriados', []);
            update('diariasDiasDescontoAlimentacao', 0);
            update('diariasDiasDescontoTransporte', 0);
            update('diariasDiasDescontoAlimentacaoCalc', 0);
            update('diariasDiasDescontoTransporteCalc', 0);
            update('diariasDescTranspRetorno', 0);
            update('diariasDescontarAlimentacao', true);
            update('diariasDescontarTransporte', true);
            update('diariasCorteLdo', 0);
            update('diariasGlosa', 0);
            update('diariasExtHospedagem', false);
            update('diariasExtAlimentacao', false);
            update('diariasExtTransporte', false);
            update('diariasVeiculoProprioKm', 0);
            update('diariasComparacaoAerea', undefined);
            update('diariasVeiculoProprioKmConsiderado', 0);
            update('diariasVeiculoProprioValor', 0);
            update('diariasExterior', undefined);
            break;
        case 'emprestimos':
            update('emprestimosConsignadosAtivo', false);
            update('emprestimosConsignadosLista', []);
            update('margemConsignavelPercentual', undefined);
            update('margemConsignavelComposicao', undefined);
            update('emprestimos', 0);
            break;
        case 'pensao':
            update('pensaoAlimenticiaAtiva', false);
            update('pensao', 0);
            update('pensaoValorFixo', 0);
            update('pensaoBaseBruta', 0);
            update('pensaoTotalDeducoes', 0);
            update('pensaoBaseCalculo', 0);
            update('pensaoTituloJudicial', undefined);
            update('pensaoParcela13', 0);
            update('pensaoParcelaFerias', 0);
            break;
    }
};
