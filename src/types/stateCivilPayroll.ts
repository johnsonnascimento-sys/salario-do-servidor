/** Folha de servidor civil estadual: `power_config.state_civil_positions` e `state_civil_payroll_rules`. */
import type { StateAlimonyComposition, StateAlimonyInput } from './stateAlimony';
import type { StateCivilCeilingMemory } from './stateCivilCeiling';
import type { StateCivilDifferenceTotals, StateCivilSubstitutionInput, StateCivilSubstitutionSegment } from './stateCivilSubstitution';
import type { StateCivilEventMemory, StateCivilLeaveCashInput, StateCivilLeaveCashKind, StateCivilThirteenthInput, StateCivilVacationInput } from './stateCivilEvents';

export type { StateCivilDifferenceTotals, StateCivilSubstitutionInput, StateCivilSubstitutionSegment } from './stateCivilSubstitution';

/** Versão declarativa (AAAA-MM-DD) com fonte; `valid_to` nulo indica regra em vigor. */
export type StateCivilVersion<T = object> = { valid_from: string; valid_to: string | null; source: string } & T;
export type StateCivilVersioned<T = object> = { versions: StateCivilVersion<T>[] };
/** Padrão adotado enquanto a pendência `pending_id` não é resolvida. */
export type StateCivilDefault<T> = { default: T; pending_id: string };

export type StateCivilPositionKind = 'efetivo' | 'comissao';
export type StateCivilEducation = 'fundamental' | 'medio' | 'superior';
export type StateCivilWorkplaceId = 'geral' | 'gabinete';

export interface StateCivilWorkplace {
    gj_percent: number;
    fixed_percent: number;
    /** Parcela em reais, quando a tabela não a deriva do padrão 1-A. */
    fixed_amount?: number;
    /** Total oficial do grau (ou nível) inicial. Só para conferência: não entra na conta. */
    official_total_a: number;
}

export interface StateCivilPosition {
    id: string;
    label: string;
    kind: StateCivilPositionKind;
    /** Chave de `salary_bases`. */
    reference: string;
    weekly_hours: number;
    /** Nulo quando a lei consultada não descreve a escolaridade do cargo. */
    required_education: StateCivilEducation | null;
    /** Escolaridade de quem ingressou antes da exigência atual, que vale desde `replaced_on` (AAAA-MM-DD). */
    prior_requirement?: { education: StateCivilEducation; replaced_on: string; source: string };
    retej_percent?: number;
    /** Lei que extingue o cargo na vacância. */
    extinction_source?: string;
    workplaces: Partial<Record<StateCivilWorkplaceId, StateCivilWorkplace>>;
}

export type StateCivilPositions = StateCivilVersioned<{ commission_source: string; positions: StateCivilPosition[] }>;

export type StateCivilNature = 'permanente' | 'incorporada' | 'nao_incorporada' | 'indenizatoria';
export type StateCivilBase =
    | 'qualification' | 'service_time' | 'sixth_part' | 'spprev' | 'iamspe' | 'irrf' | 'thirteenth' | 'vacation' | 'ceiling';
/** Bases da folha do mês. As demais só valem em eventos e adicionais. */
export type StateCivilMonthlyBase = Extract<StateCivilBase, 'spprev' | 'iamspe' | 'irrf'>;
/**
 * `option_off`: fora por padrão, com opção de incluir. `average`: entra pela média do ano.
 * `undecided`: sem padrão; a pessoa decide. `pending`: fora da prévia, com aviso.
 */
export type StateCivilIncidence = 'yes' | 'no' | 'option_off' | 'average' | 'undecided' | 'pending';

export interface StateCivilRubric {
    id: string;
    label: string;
    /** Códigos de folha conhecidos; vazio quando ainda a conferir. */
    code: string[];
    nature: StateCivilNature;
    bases: Record<StateCivilBase, StateCivilIncidence>;
    pending?: Partial<Record<StateCivilBase, string>>;
}

export interface StateCivilRates { base: number; senior: number }

export interface StateCivilPayrollRules {
    /** Primeira competência (AAAA-MM) oferecida. */
    first_competence: string;
    /** Padrão usado nos percentuais sobre o "1-A". */
    reference_salary: { reference: string; grade: string };
    pendencies: { id: string; message: string }[];
    rubrics: StateCivilRubric[];
    cents_rounding: { default: 'half_up' | 'truncate'; truncate: string[]; pending_id: string };
    qualification: StateCivilVersioned<{ rates: Record<StateCivilTitle, number> }> & {
        rubrics: { permanente: string; nao_incorporada: string };
        grade_reference: StateCivilDefault<'initial' | 'current'>;
        includes_retej: StateCivilDefault<boolean>;
    };
    service_time: StateCivilVersioned<{
        quinquennium_years: number; quinquennium_percent: number; sixth_part_years: number; sixth_part_divisor: number;
    }> & { reflects_qualification: StateCivilDefault<boolean> };
    gratifications: StateCivilVersioned<{
        items: { id: string; percent: number; eligible_position_ids?: string[]; workplaces?: StateCivilWorkplaceId[] }[];
    }>;
    representation: StateCivilVersioned<{ percent: number; eligible_position_ids: string[] }> & { pending_id: string };
    hazard_pay: StateCivilVersioned<{ degrees: Record<'minimo' | 'medio' | 'maximo', number> }> & { pending_id: string };
    /** UFESP. O cadastro é por poder; um teste exige igualdade com a PMESP. */
    reference_unit: StateCivilVersioned<{ value: number }> & { label: string };
    pension: StateCivilVersioned<{ brackets: { up_to: number | null; rate: number; ufesp_units?: number }[] }> & { rounding: 'total' };
    complementary_pension: StateCivilVersioned<{ max_rate_percent: number }> & { pending_id: string };
    health_contribution: StateCivilVersioned<{
        senior_age: number; member: StateCivilRates; beneficiary: StateCivilRates; aggregate: StateCivilRates;
    }>;
    benefits: {
        food: StateCivilVersioned<{ daily_amount: number }>;
        transport: StateCivilVersioned<{ daily_amount: number }>;
        health: StateCivilVersioned<{ age_bands: { max_age: number | null; amount: number }[] }>;
        childcare: StateCivilVersioned<{ amount: number; disability_amount: number }>;
    };
    /** `complementary_pension`: a SP-PREVCOM incide sobre o 13º. Ausente em cadastro anterior ao evento. */
    thirteenth: StateCivilVersioned<{ advance_percent: number; min_days_per_month: number }> & {
        complementary_pension?: StateCivilDefault<boolean>;
    };
    vacation: StateCivilVersioned<{
        third_divisor: number; max_periods: number; min_period_days: number;
        /** Ausentes no cadastro anterior ao terço: o evento é recusado. */
        month_day_divisor?: number; entitlement_days?: number; reduced_entitlement_days?: number;
    }>;
    substitution: StateCivilVersioned<{ month_day_divisor: number }>;
    permanence_allowance: StateCivilVersioned<{ restricted_position_ids: string[]; contribution_percent?: number }>;
    leave_cash: StateCivilVersioned<{ month_day_divisor: number }> & {
        pending_id?: string;
        /** Parcelas que começam fora da base. Ausente em cadastro anterior ao evento, que é recusado. */
        optional_rubrics?: string[];
    };
    /** Ausente em cadastro anterior à pensão. `included_default` diz, por desconto ou evento, o que começa marcado. */
    alimony?: StateCivilVersioned<{ included_default: Record<string, boolean> }> & { label: string; pending_id?: string };
    warrant_reimbursement: StateCivilVersioned<{
        displacement_units: number; no_displacement_units: number; officer_share: number;
    }> & {
        pending_id: string; eligible_position_ids: string[];
        /** Ausentes no cadastro anterior ao quadro: só o valor informado é aceito. */
        label?: string;
        /** Comunicado de cada mês de cumprimento (AAAA-MM): valor da cota e da antecipação. */
        notices?: { month: string; quota_value: number; advance_amount: number; source: string }[];
    };
}

export interface StateCivilPayrollConfig {
    rules: StateCivilPayrollRules;
    /** Ausente indica cadastro incompleto: o cálculo deve recusar, nunca assumir zero. */
    positions?: StateCivilPositions;
}

/** Situação de quem recebe: decide a previdência (SPPREV ou INSS) e a tabela usada. */
export type StateCivilSituation = 'efetivo' | 'efetivo_em_comissao' | 'so_comissao';

export type StateCivilTitle = 'graduacao' | 'especializacao' | 'mestrado' | 'doutorado';
export type StateCivilHazardDegree = 'minimo' | 'medio' | 'maximo';

/** Título do AQ. As opções só existem para trocar um padrão ainda não confirmado; ausentes, vale o da configuração. */
export interface StateCivilQualificationInput {
    title: StateCivilTitle;
    gradeReference?: 'initial' | 'current';
    includesRetej?: boolean;
    /** Resposta por parcela cuja incidência é `undecided`. Sem ela, o cálculo é recusado. */
    parcels?: Record<string, boolean>;
    /** Decisão judicial que retira o AQ da base da SPPREV. */
    outOfPension?: boolean;
}

/** Quinquênios completos, por quantidade ou pela data de ingresso. */
export type StateCivilServiceTimeInput = (
    | { periods: number }
    /** AAAA-MM-DD, com os dias que não contam. */
    | { admissionDate: string; interruptionDays?: number }
) & { includesQualification?: boolean };

export interface StateCivilHazardInput {
    degree: StateCivilHazardDegree;
    /** Exigido quando a tabela do cargo já traz uma parcela em reais: a pessoa recebe as duas. */
    besidesTableParcel?: boolean;
}

/** Cargo em comissão ocupado por titular de cargo efetivo. */
export interface StateCivilCommissionInput {
    /** `id` de um cargo em comissão em `state_civil_positions`. */
    positionId: string;
    workplace: StateCivilWorkplaceId;
    /** Nível (1 ou 2). */
    step: string;
    /** Opção pelo vencimento do cargo efetivo (LC 1.111/2010, art. 6º). */
    keepsOwnPay?: boolean;
}

/** Dados informados pela pessoa. O único valor em reais é o dos décimos, que não têm tabela. */
export interface StateCivilPayrollInput {
    situation: StateCivilSituation;
    /** `id` em `state_civil_positions`. */
    positionId: string;
    /** Do efetivo em comissão, só vale com a opção pelo cargo efetivo. */
    workplace: StateCivilWorkplaceId;
    /** Grau (A a R) do cargo efetivo ou nível (1 ou 2) do cargo em comissão. */
    step: string;
    /** Só para o efetivo em cargo em comissão. */
    commission?: StateCivilCommissionInput;
    /** Só para titular de cargo efetivo. Quem está só em comissão contribui ao INSS. */
    pension?: StateCivilPensionInput;
    health?: StateCivilHealthInput;
    qualification?: StateCivilQualificationInput;
    serviceTime?: StateCivilServiceTimeInput;
    /** `id` de `gratifications.items`, ou `representacao`. */
    gratifications?: string[];
    hazardPay?: StateCivilHazardInput;
    /** Ingressou no cargo efetivo antes da exigência atual de escolaridade (`prior_requirement`). */
    joinedBeforeRequirement?: boolean;
    /** Décimos já incorporados, em reais por mês. */
    incorporatedAmount?: number;
    /** Parte dos décimos que é de Gratificação Judiciária: não abate da diferença do salário base. */
    incorporatedJudicialAmount?: number;
    /** Representação já incorporada, em reais por mês. */
    incorporatedRepresentation?: number;
    /** Representação do contracheque, em reais. Prevalece sobre o percentual cadastrado. */
    representationAmount?: number;
    substitutions?: StateCivilSubstitutionInput[];
    permanence?: StateCivilPermanenceInput;
    thirteenth?: StateCivilThirteenthInput;
    vacation?: StateCivilVacationInput;
    leaveCash?: StateCivilLeaveCashInputs;
    alimony?: StateAlimonyInput;
    benefits?: StateCivilBenefitsInput;
    warrants?: StateCivilWarrantInput;
}

/** Guia de recolhimento: a data do depósito define a UFESP. */
export interface StateCivilWarrantDeposit {
    id: number;
    /** AAAA-MM-DD. */
    date: string;
    withDisplacement?: number;
    withoutDisplacement?: number;
}

/** Diligências do Oficial de Justiça, fora da folha. */
export interface StateCivilWarrantInput {
    /** Mês de cumprimento dos mandados (AAAA-MM). */
    month?: string;
    /** Valor recebido. Prevalece sobre as quantidades. */
    informedAmount?: number;
    /** Cotas dos mandados da justiça gratuita. */
    freeQuotas?: number;
    /** Recebeu a antecipação do mês. */
    includesAdvance?: boolean;
    deposits?: StateCivilWarrantDeposit[];
}

/** Quadro do ressarcimento: não entra no líquido, nas bases nem nos descontos. */
export interface StateCivilWarrantMemory {
    label: string;
    month?: string;
    lines: { label: string; detail: string; amount: number; source: string }[];
    total: number;
}

/** Auxílios do mês. O que não for informado não entra. */
export interface StateCivilBenefitsInput {
    /** Dias efetivamente trabalhados, presenciais ou remotos. */
    workedDays?: number;
    /** Dias presenciais, dentro dos trabalhados. */
    presentialDays?: number;
    /** Idade do titular na competência, para o auxílio-saúde. */
    healthAge?: number;
    /** Filhos com auxílio creche-escola. */
    childcareChildren?: number;
    /** Filhos com o auxílio a filho com deficiência. */
    disabledChildren?: number;
}

export type StateCivilLeaveCashInputs = Partial<Record<StateCivilLeaveCashKind, StateCivilLeaveCashInput>>;

/** Abono de permanência já concedido. O motor não decide o direito. */
export interface StateCivilPermanenceInput {
    /** Percentual da contribuição, quando difere do cadastrado. */
    percent?: number;
    /** Valor do contracheque. Prevalece sobre o percentual. */
    informedAmount?: number;
    /** Direito por regra de aposentadoria anterior à atual, para os cargos com restrição. */
    earlierRetirementRule?: boolean;
}

export interface StateCivilPensionInput {
    /** Contribuição ao RPPS limitada ao teto do RGPS. Não há padrão: a pessoa informa. */
    limitedToRgpsCeiling: boolean;
    /** Opção de contribuir também sobre as parcelas `option_off`. */
    includeOptionalParcels?: boolean;
    /** Percentual da previdência complementar (7,5 = 7,5%), só para quem está limitado ao teto. */
    complementaryPercent?: number;
}

/** Assistência médica. Idades completas na competência. */
export type StateCivilHealthInput =
    | { contributes: false }
    | { contributes: true; age: number; beneficiaryAges?: number[]; aggregateAges?: number[] };

/** Respostas da tela, guardadas no estado. O que falta responder fica ausente e impede o cálculo. */
export interface StateCivilInputs {
    situation: StateCivilSituation;
    /** Vazio até a pessoa escolher o cargo. */
    positionId: string;
    workplace: StateCivilWorkplaceId;
    step: string;
    /** `positionId` vazio até a pessoa escolher o cargo em comissão. */
    commission?: StateCivilCommissionInput;
    limitedToRgpsCeiling?: boolean;
    includeOptionalParcels?: boolean;
    complementaryPercent?: number;
    healthContributes?: boolean;
    /** Idades: nulo indica campo ainda em branco. */
    age?: number | null;
    beneficiaryAges?: (number | null)[];
    aggregateAges?: (number | null)[];
    qualification?: StateCivilQualificationInput;
    /** Só nos cargos com `prior_requirement`. Ausente enquanto a pessoa não responde. */
    joinedBeforeRequirement?: boolean;
    serviceTime?: {
        mode: 'periods' | 'admission';
        periods?: number | null;
        admissionDate?: string;
        interruptionDays?: number | null;
        includesQualification?: boolean;
    };
    gratifications?: string[];
    hazardPay?: StateCivilHazardInput;
    incorporatedAmount?: number | null;
    incorporatedJudicialAmount?: number | null;
    incorporatedRepresentation?: number | null;
    representationAmount?: number | null;
    substitutions?: StateCivilSubstitutionInput[];
    /** Ausente para quem não recebe o abono. */
    permanence?: StateCivilPermanenceInput;
    /** Ausente quando o 13º não entra nesta folha. */
    thirteenth?: StateCivilThirteenthInput;
    /** Ausente quando o terço de férias não entra nesta folha. */
    vacation?: StateCivilVacationInput;
    /** Só as verbas pagas nesta folha. */
    leaveCash?: StateCivilLeaveCashInputs;
    /** Ausente para quem não paga pensão. */
    alimony?: StateAlimonyInput;
    /** `healthAge` nulo: auxílio-saúde marcado, com a idade em branco. */
    benefits?: Omit<StateCivilBenefitsInput, 'healthAge'> & { healthAge?: number | null };
    /** Ausente para quem não recebe diligências. */
    warrants?: StateCivilWarrantInput;
}

/** Parcela do mês com a natureza e as bases em que entra, copiadas da configuração. */
export interface StateCivilParcel {
    id: string;
    label: string;
    code: string[];
    nature: StateCivilNature;
    bases: Record<StateCivilBase, StateCivilIncidence>;
    amount: number;
    /** Percentual e valor sobre o qual ele incide, quando a parcela não é fixa em reais. */
    percent?: number;
    percentBase?: number;
    /** Parte da base, como o 6 da sexta-parte. */
    divisor?: number;
    /** Totais que formam a diferença do cargo em comissão. */
    difference?: StateCivilDifferenceTotals;
    /** Conta por mês da substituição. */
    segments?: StateCivilSubstitutionSegment[];
    /** Valor por dia ou por filho e a quantidade. */
    units?: { count: number; value: number; unit: 'dia' | 'filho' };
    /** Faixa de idade do auxílio-saúde; `from` e `to` nulos indicam os extremos. */
    ageBand?: { from: number | null; to: number | null };
    /** Etapa que gerou a parcela; ausente nas parcelas da tabela do cargo. */
    origin?: 'gratificacao' | 'incorporada' | 'qualificacao' | 'tempo_servico' | 'substituicao' | 'abono' | 'auxilio';
    /** Vazia quando o valor foi informado pela pessoa. */
    source: string;
}

/** Regra adotada sem confirmação, com o aviso da configuração. */
export interface StateCivilPendency {
    id: string;
    message: string;
    /** Parcelas ou descontos a que o aviso se refere. */
    subjects: string[];
    /** A confirmação pode mudar o líquido. */
    affectsNet: boolean;
}

export type StateCivilDiscountId =
    | 'spprev' | 'inss' | 'previdencia_complementar' | 'iamspe' | 'iamspe_beneficiarios' | 'iamspe_agregados' | 'irrf'
    | 'antecipacao_13' | 'pensao_alimenticia' | 'abate_teto';

/** Desconto do mês com a base usada e a conta. */
export interface StateCivilDiscount {
    id: StateCivilDiscountId;
    label: string;
    base: number;
    /** Percentual único sobre a base; os descontos por faixa trazem `brackets` ou a memória do IRRF. */
    percent?: number;
    brackets?: { upTo: number | null; percent: number; base: number }[];
    /** Parte já descontada: no mês, quando a base do evento soma com a dele, ou na antecipação, no caso da pensão. */
    monthAmount?: number;
    amount: number;
    source: string;
}

/** Pensão alimentícia da folha. Os valores estão nos descontos do mês e de cada evento. */
export interface StateCivilAlimonyMemory {
    mode: 'percentual' | 'fixo';
    percent?: number;
    fixedAmount?: number;
    /** Reduziu a base do Imposto de Renda. */
    deductible: boolean;
    composition?: StateAlimonyComposition;
}

/** Tabela da previdência ou do Imposto de Renda usada na folha, com a vigência dela. */
export interface StateCivilTableUse {
    label: 'SPPREV' | 'INSS' | 'Teto do INSS' | 'Imposto de Renda';
    validFrom: string;
    validTo: string | null;
    /** Mês futuro sem tabela publicada: vale a última. */
    estimated?: boolean;
}

export interface StateCivilPayrollMemory {
    competence: string;
    situation: StateCivilSituation;
    position: { id: string; label: string; reference: string; step: string; workplace: StateCivilWorkplaceId };
    /** Cargo em comissão do servidor efetivo; `position` é o cargo efetivo. */
    commission?: { id: string; label: string; reference: string; step: string; workplace: StateCivilWorkplaceId; keepsOwnPay: boolean };
    parcels: StateCivilParcel[];
    gross: number;
    /** Soma das parcelas de cada base, antes do teto do RGPS e das deduções do IRRF. */
    bases: Record<StateCivilMonthlyBase, number>;
    discounts: StateCivilDiscount[];
    /** Deduções legais, na ordem em que foram somadas, e a que valeu no IRRF. */
    incomeTaxDeductions: { previdencia: number; previdenciaComplementar: number; dependentes: number; pensaoAlimenticia?: number; metodo: 'legal' | 'simplificado' };
    /** Eventos pagos nesta folha, fora do bruto, das bases e dos descontos do mês. */
    events?: StateCivilEventMemory[];
    alimony?: StateCivilAlimonyMemory;
    warrants?: StateCivilWarrantMemory;
    /** Conferência do teto. Ausente sem regra cadastrada e em holerites salvos antes dela. */
    ceiling?: StateCivilCeilingMemory;
    pendencies: StateCivilPendency[];
    /** Ausente em holerites salvos antes dele. */
    tables?: StateCivilTableUse[];
    qualification?: {
        title: StateCivilTitle;
        percent: number;
        /** Grau usado na base das parcelas da tabela. */
        step: string;
        /** Nível da comissão usado na mesma base. */
        commissionStep?: string;
        /** A base usa a diferença de substituição no nível inicial do cargo substituído. */
        substitutionAtInitialStep?: boolean;
    };
    serviceTime?: { periods: number; sixthPart: boolean; admissionDate?: string };
    /** Falso enquanto houver pendência que mude o líquido. */
    definitive: boolean;
}
