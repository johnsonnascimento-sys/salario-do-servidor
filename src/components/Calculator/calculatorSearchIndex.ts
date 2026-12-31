import type { CourtConfig } from '../../types';
import { CALCULATOR_SECTIONS, CALCULATOR_SHORTCUT_HASHES, CALCULATOR_STEP } from './calculatorSections';
import { PRESET_CATALOG, type PredefinedRubricId } from './dynamicPayrollForm.helpers';
import { isDangerPayEnabled, isHardshipPayEnabled } from '../../services/agency/engine/modules/occupationalPayCalculations';
import { isDailiesEnabled, resolveOrgCapabilities } from '../../services/config/orgCapabilities';

export type CalculatorSearchDestination =
    | { kind: 'step'; step: number }
    | { kind: 'element'; step: number; elementId: string }
    | { kind: 'preset'; step: number; presetId: PredefinedRubricId };

export type PresetSearchDestination = Extract<CalculatorSearchDestination, { kind: 'preset' }>;

export interface SearchEntry {
    id: string;
    label: string;
    aliases: string[];
    destination: CalculatorSearchDestination;
}

const normalizeSearch = (value: string) => value.normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();

const sectionAliases: Record<number, string[]> = {
    [CALCULATOR_STEP.qualification]: ['AQ', 'títulos', 'treinamento', 'AQ títulos', 'AQ treinamento', 'pós-graduação'],
    [CALCULATOR_STEP.incomeTax]: ['IR', 'IRRF'],
    [CALCULATOR_STEP.notes]: ['anotações'],
    [CALCULATOR_STEP.result]: ['contracheque', 'holerite', 'resultado da simulação']
};

export const searchElement = (step: number, elementId: string, label: string, aliases: string[] = []): SearchEntry => ({
    id: elementId, label, aliases, destination: { kind: 'element', step, elementId }
});

const staticEntries = [
    searchElement(CALCULATOR_STEP.competence, 'competencia', 'Mês e ano da folha', ['mês', 'ano', 'referência', 'enquadramento normativo']),
    searchElement(CALCULATOR_STEP.specialCompensation, 'gaacta-card', 'Gratificação por Atuação de Alta Complexidade, Técnica e Administrativa (GAACTA)', ['gratificação de alta complexidade']),
    searchElement(CALCULATOR_STEP.specialCompensation, 'licenca-historica-card', 'Licença compensatória por cumulação de acervo', ['licença histórica', 'Resolução 376']),
    searchElement(CALCULATOR_STEP.specialCompensation, 'licenca-bage-card', 'Licença compensatória de Bagé', ['lotação e residência', 'Resolução 366']),
    searchElement(CALCULATOR_STEP.personalAdvantages, 'vantagem-vpni', 'Vantagem Pessoal Nominalmente Identificada (VPNI)', ['quintos']),
    searchElement(CALCULATOR_STEP.personalAdvantages, 'vantagem-ats', 'Adicional por Tempo de Serviço (ATS)', ['anuênio']),
    searchElement(CALCULATOR_STEP.benefits, 'aux-transporte-fixed', 'Auxílio-transporte'),
    searchElement(CALCULATOR_STEP.benefits, 'pre-escolar-fixed', 'Auxílio pré-escolar', ['creche', 'auxílio creche']),
    searchElement(CALCULATOR_STEP.benefits, 'aux-alimentacao-fixed', 'Auxílio-alimentação', ['alimentação', 'vale alimentação']),
    searchElement(CALCULATOR_STEP.pension, 'regime-previdenciario', 'Regime de previdência', ['regime previdenciário', 'RPPS', 'PSS', 'previdência', 'INSS', 'Instituto Nacional do Seguro Social']),
    searchElement(CALCULATOR_STEP.pension, 'abono-permanencia', 'Abono de permanência', ['abono']),
    searchElement(CALCULATOR_STEP.incomeTax, 'dependentes-ir', 'Dependentes para IR', ['dependentes', 'dedução por dependente']),
    searchElement(CALCULATOR_STEP.discounts, 'add-payroll-discount', 'Adicionar desconto avulso', ['consignado', 'empréstimo consignado', 'sindicato', 'contribuição sindical']),
    searchElement(CALCULATOR_STEP.discounts, 'abate-teto-card', 'Abate-teto constitucional', ['abate teto', 'teto remuneratório', 'personalizar abate-teto'])
];

export interface CalculatorShortcut {
    hash: string;
    entryId: string;
    label: string;
}

export const CALCULATOR_SHORTCUTS: readonly CalculatorShortcut[] = [
    { hash: CALCULATOR_SHORTCUT_HASHES.overtime, entryId: 'hora_extra', label: 'Horas extras' },
    { hash: CALCULATOR_SHORTCUT_HASHES.vacation, entryId: 'ferias', label: 'Férias' },
    { hash: CALCULATOR_SHORTCUT_HASHES.thirteenth, entryId: 'decimo', label: '13º salário' },
    { hash: CALCULATOR_SHORTCUT_HASHES.commissionFunction, entryId: 'campo-funcao', label: 'Função comissionada / cargo em comissão' },
    { hash: CALCULATOR_SHORTCUT_HASHES.qualification, entryId: 'adicional-qualificacao', label: 'Adicional de Qualificação (AQ)' },
    { hash: CALCULATOR_SHORTCUT_HASHES.substitution, entryId: 'substituicao', label: 'Substituição de função' },
    { hash: CALCULATOR_SHORTCUT_HASHES.dailies, entryId: 'diarias', label: 'Diárias' },
    { hash: CALCULATOR_SHORTCUT_HASHES.funpresp, entryId: 'funpresp-settings', label: 'Funpresp' },
] as const;

export const isCalculatorShortcutHash = (hash?: string): boolean => {
    if (!hash) return false;
    const normalized = hash.toLowerCase();
    return CALCULATOR_SHORTCUTS.some(shortcut => shortcut.hash === normalized);
};

export type CalculatorHashResolution =
    | { kind: 'destination'; destination: CalculatorSearchDestination; label: string }
    | { kind: 'unavailable'; label: string; message: string };

const hasConfiguredFunctions = (config: Pick<CourtConfig, 'bases'>): boolean => {
    if (!config.bases) return true;
    if (Object.keys(config.bases.funcoes ?? {}).length > 0) return true;
    return Object.values(config.bases.funcoesByPeriod ?? {}).some(table => Object.keys(table ?? {}).length > 0);
};

export const buildCalculatorSearchIndex = (config: Pick<CourtConfig, 'dailies' | 'capabilities' | 'previdenciaComplementar' | 'transportIndemnity' | 'birthAllowance' | 'healthPlan' | 'housingAllowance' | 'gecc' | 'federalOccupationalPay' | 'dangerPayEnabled' | 'federalDangerPay' | 'hardshipPayEnabled' | 'federalHardshipPay' | 'nightShift'> & Partial<Pick<CourtConfig, 'bases' | 'militaryPayroll' | 'stateCivilPayroll'>>): SearchEntry[] => {
    const sections = CALCULATOR_SECTIONS.map(({ label }, step): SearchEntry => ({
        id: `step-${step}`, label, aliases: sectionAliases[step] ?? [], destination: { kind: 'step', step }
    }));
    const caps = resolveOrgCapabilities(config as CourtConfig);
    const isMpu = caps.career.normativeProfile === 'mpu';
    const fnLabel = caps.career.functionShortLabel;
    const gratLabel = isMpu ? 'GAMPU' : 'GAJ';
    const specificGratCodes = caps.specificGratification.options
        .map(opt => opt.toUpperCase());
    const hasAqOptions = !config.capabilities || caps.aq.titleOptions.length > 0 || caps.aq.vrTitleOptions.length > 0;
    const dynamicEntries: SearchEntry[] = [
        searchElement(CALCULATOR_STEP.basic, 'dados-principais', 'Dados principais', ['cargo', 'classe', 'padrão', fnLabel, 'função', `PSS sobre ${fnLabel}`, 'vencimento básico', gratLabel]),
        ...(hasConfiguredFunctions(config as Pick<CourtConfig, 'bases'>)
            ? [searchElement(CALCULATOR_STEP.basic, 'campo-funcao', caps.career.functionFieldLabel, [fnLabel, 'função', 'função comissionada', 'cargo em comissão'])]
            : []),
        ...(hasAqOptions
            ? [searchElement(CALCULATOR_STEP.qualification, 'adicional-qualificacao', 'Adicional de Qualificação (AQ)', ['AQ', 'qualificação', 'títulos', 'treinamento'])]
            : []),
        searchElement(CALCULATOR_STEP.specialCompensation, 'gratificacao-especifica', specificGratCodes.length ? `Gratificação específica (${specificGratCodes.join(' / ')})` : 'Gratificação específica', specificGratCodes),
        ...(config.previdenciaComplementar?.enabled
            ? [searchElement(CALCULATOR_STEP.pension, 'funpresp-settings', isMpu ? 'Funpresp-Exe' : 'Funpresp-Jud', ['Funpresp', 'previdência complementar'])]
            : []),
    ];
    const dailiesEnabled = isDailiesEnabled(config as CourtConfig);
    const presets = PRESET_CATALOG.filter(item => (item.id !== 'diarias' || dailiesEnabled) && (item.id !== 'indenizacao_transporte' || config.transportIndemnity?.enabled) && (item.id !== 'auxilio_natalidade' || config.birthAllowance?.enabled) && (item.id !== 'plano_saude' || config.healthPlan?.enabled) && (item.id !== 'auxilio_moradia' || config.housingAllowance?.enabled) && (item.id !== 'gecc' || config.gecc?.enabled) &&
        (item.id !== 'insalubridade' || config.federalOccupationalPay?.versions?.length) &&
        (item.id !== 'periculosidade' || isDangerPayEnabled(config)) &&
        (item.id !== 'penosidade' || isHardshipPayEnabled(config)) &&
        (item.id !== 'adicional_noturno' || config.nightShift?.enabled))
        .map(({ id, label, description, tags, category }): SearchEntry => {
            const resolvedLabel = id === 'plano_saude' && caps.healthPlan.planName ? `${label} (${caps.healthPlan.planName})` : label;
            return {
                id, label: resolvedLabel, aliases: [description, ...tags], destination: { kind: 'preset', step: category === 'descontos' ? CALCULATOR_STEP.discounts : CALCULATOR_STEP.credits, presetId: id }
            };
        });
    return [...sections, ...dynamicEntries, ...staticEntries, ...presets];
};

export const searchCalculator = (entries: SearchEntry[], input: string) => {
    const query = normalizeSearch(input);
    if (!query) return [];
    const queryWords = query.split(' ');

    return entries.flatMap(entry => {
        const label = normalizeSearch(entry.label);
        const aliases = entry.aliases.map(normalizeSearch);
        if (label === query || aliases.includes(query)) return [{ entry, rank: 0 }];
        if (label.startsWith(query)) return [{ entry, rank: 1 }];
        const matches = [label, ...aliases].some(text => {
            const words = text.split(' ');
            return queryWords.every(queryWord => words.some(word => word.startsWith(queryWord)));
        });
        return matches ? [{ entry, rank: 2 }] : [];
    }).sort((a, b) => a.rank - b.rank || a.entry.destination.step - b.entry.destination.step)
        .map(({ entry }) => entry);
};

export const resolveCalculatorHashTarget = (hash: string | undefined, config: CourtConfig): CalculatorHashResolution | null => {
    if (!hash) return null;
    const normalized = hash.toLowerCase();
    const shortcut = CALCULATOR_SHORTCUTS.find(item => item.hash === normalized);
    if (!shortcut) return null;
    if (config.militaryPayroll || config.stateCivilPayroll) {
        return {
            kind: 'unavailable',
            label: shortcut.label,
            message: `${shortcut.label} não está disponível para este órgão.`,
        };
    }
    const entry = buildCalculatorSearchIndex(config).find(item => item.id === shortcut.entryId);
    if (!entry) {
        return {
            kind: 'unavailable',
            label: shortcut.label,
            message: `${shortcut.label} não está disponível para este órgão.`,
        };
    }
    return {
        kind: 'destination',
        destination: entry.destination,
        label: shortcut.label,
    };
};
