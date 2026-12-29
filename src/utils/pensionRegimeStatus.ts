import type { CalculatorState } from '../types';

export type PensionRegimeGroup = 'antigo' | 'rpc';
export type PensionRegimeAnswer = PensionRegimeGroup | 'nao_sei';

/** Só os campos que dizem o regime: servem ao estado da calculadora, ao holerite salvo e ao resumo da lista. */
export type PensionRegimeSource = Partial<Pick<CalculatorState,
    'regimePrev' | 'regimePrevConfirmacao' | 'funprespParticipacao' | 'commissionProfile' | 'commissionMemory' |
    'military' | 'stateCivil' | 'stateCivilMemory'>>;

export interface PensionRegimeStatus {
    /** Nome usado na tela. */
    label: string;
    /** Nome curto, para a lista de holerites e a barra do celular. */
    shortLabel: string;
    /** Nome usado no PDF e no Excel. */
    formalLabel: string;
    /** `nao_se_aplica`: o vínculo já define o regime, sem o que confirmar. */
    confirmation: 'confirmado' | 'nao_confirmado' | 'nao_se_aplica';
    /** A pessoa respondeu "Não sei". */
    unknown: boolean;
    /** Contribuição limitada ao teto do INSS e sem desconto da Funpresp. */
    funprespExcluded: boolean;
}

export const PENSION_REGIME_LABEL: Record<PensionRegimeGroup, string> = {
    antigo: 'sem limite do teto do INSS',
    rpc: 'limitado ao teto do INSS',
};

const SHORT_LABEL: Record<PensionRegimeGroup, string> = {
    antigo: 'Sem teto do INSS',
    rpc: 'Com teto do INSS',
};

const FORMAL_LABEL: Record<PensionRegimeGroup, string> = {
    antigo: 'RPPS sem teto do RGPS',
    rpc: 'RPPS limitado ao teto do RGPS',
};

/** Os códigos antigos continuam gravados; na tela há só dois regimes. */
export const pensionRegimeGroup = (regime: CalculatorState['regimePrev'] | undefined): PensionRegimeGroup =>
    regime === 'migrado' || regime === 'rpc' ? 'rpc' : 'antigo';

/** Qualquer valor desconhecido vale como não respondido: nunca confirma um regime sozinho. */
export const readRegimeConfirmation = (value: unknown): CalculatorState['regimePrevConfirmacao'] =>
    value === 'confirmado' || value === 'nao_sei' ? value : undefined;

const fixed = (label: string, formalLabel: string): PensionRegimeStatus =>
    ({ label, shortLabel: label, formalLabel, confirmation: 'nao_se_aplica', unknown: false, funprespExcluded: false });

/** Regime usado no cálculo e se foi confirmado. Devolve `null` nas folhas estaduais, que têm previdência própria. */
export const describePensionRegime = (source: PensionRegimeSource): PensionRegimeStatus | null => {
    if (source.military || source.stateCivil || source.stateCivilMemory) return null;
    const profile = source.commissionProfile;
    const memoryRegime = source.commissionMemory?.regime;
    if (profile?.kind === 'exclusive_cj' || memoryRegime === 'rgps' || (profile?.kind === 'external' && profile.pensionRegime === 'rgps')) {
        return fixed('INSS (RGPS)', 'RGPS (INSS)');
    }
    if (profile?.kind === 'external' && (profile.pensionRegime === 'rpps' || memoryRegime === 'rpps')) {
        return fixed('RPPS do órgão de origem', 'RPPS');
    }
    const group = pensionRegimeGroup(source.regimePrev);
    const confirmation = readRegimeConfirmation(source.regimePrevConfirmacao);
    return {
        label: PENSION_REGIME_LABEL[group],
        shortLabel: SHORT_LABEL[group],
        formalLabel: FORMAL_LABEL[group],
        confirmation: confirmation === 'confirmado' ? 'confirmado' : 'nao_confirmado',
        unknown: confirmation === 'nao_sei',
        funprespExcluded: group === 'rpc' && (source.funprespParticipacao ?? 'nao') === 'nao',
    };
};

const CONFIRMATION_TEXT = { confirmado: 'confirmado', nao_confirmado: 'não confirmado' } as const;

const withConfirmation = (label: string, status: PensionRegimeStatus) =>
    status.confirmation === 'nao_se_aplica' ? label : `${label} (${CONFIRMATION_TEXT[status.confirmation]})`;

export const FUNPRESP_EXCLUDED_TEXT = 'Funpresp não incluída';

/** Uma linha para a tela: "Regime: limitado ao teto do INSS (não confirmado). Funpresp não incluída." */
export const pensionRegimeText = (status: PensionRegimeStatus): string =>
    `Regime: ${withConfirmation(status.label, status)}${status.funprespExcluded ? `. ${FUNPRESP_EXCLUDED_TEXT}.` : ''}`;

/** Cabe em uma linha do celular: "Sem teto do INSS (não confirmado)". */
export const pensionRegimeShortText = (status: PensionRegimeStatus): string => withConfirmation(status.shortLabel, status);

/** Regime de um exemplo ou de uma comparação, em que a escolha é da simulação, e não da pessoa. */
export const pensionRegimeAssumption = (source: PensionRegimeSource): string => {
    const status = describePensionRegime(source);
    return status ? `Regime: ${status.label}.${status.funprespExcluded ? ` ${FUNPRESP_EXCLUDED_TEXT}.` : ''}` : '';
};

export const pensionRegimeFormalText = (status: PensionRegimeStatus): string => withConfirmation(status.formalLabel, status);
