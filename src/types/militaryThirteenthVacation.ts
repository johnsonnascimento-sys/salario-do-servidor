import type { IncomeTaxCalculationMemory } from './incomeTax';
import type { MilitaryTeachingLevel } from './militaryGratifications';
import type { MilitaryRuleVersion } from './militaryPayroll';

export interface MilitaryThirteenthRuleVersion extends MilitaryRuleVersion {
    advance_rate: number;
    advance_excludes_hazard: boolean;
    advance_excludes_pro_labore: boolean;
    /** A previdência é descontada em cada parcela; ausente ou falso, só no acerto. */
    advance_pension_withheld?: boolean;
    /** A CBPM é descontada do 13º de quem contribui; ausente, só avisa. */
    medical_withheld?: boolean;
    /** A CBPM é descontada em cada parcela; ausente ou falso, só no acerto. */
    advance_medical_withheld?: boolean;
    /** Lei que manda descontar a CBPM do 13º. */
    medical_source?: string;
    /** Ressalva sobre a composição ou a retenção da 1ª parte. */
    advance_pending?: string;
    /** Dias de serviço para o mês contar como inteiro. */
    full_month_min_days?: number;
    /** Lei que rege a base, os avos e o acerto. */
    settlement_source?: string;
    /** Norma que inclui a compensação orgânica como variável. */
    organic_compensation_source?: string;
}

/** 1/3 de férias; até a renda isenta da tabela, o imposto é zero. */
export interface MilitaryVacationRuleVersion extends MilitaryRuleVersion {
    divisor: number;
    zero_tax_up_to_exempt_income: boolean;
    /** A CBPM é descontada do terço de quem contribui; ausente, só avisa. */
    medical_withheld?: boolean;
    /** Se a CBPM do terço começa descontada; ausente, sim. */
    medical_default_included?: boolean;
    /** A ausência de previdência foi conferida em demonstrativo real. */
    pension_checked?: boolean;
    /** Lei que deixa o terço fora da previdência. */
    pension_exclusion_source?: string;
    /** Período de férias que dá direito ao terço inteiro, em dias. */
    full_days?: number;
}

/** Ajustes de "Personalizar cálculo" do 13º e do terço. */
export interface MilitaryExtraCustomization {
    /** Escolha por parcela da composição; ausente, vale o padrão da regra. */
    included?: Record<string, boolean>;
    /** Outras parcelas somadas à base mensal. */
    otherBase?: number;
    /** Inclui ou retira a CBPM desta parcela; ausente, vale a regra. */
    medicalIncluded?: boolean;
    /** Valor bruto do holerite, que prevalece sobre a composição. */
    manualGross?: number;
}

/** Parcela da composição, com o valor apurado e se ela entra no cálculo. */
export interface MilitaryExtraRow {
    key: string;
    label: string;
    amount: number;
    included: boolean;
}

/** Parte do 13º simulada junto com a folha do mês. */
export type MilitaryThirteenthPart = 'adiantamento' | 'acerto';

/** Parcelas variáveis do 13º (LC nº 644/1989, art. 1º, § 2º; LC nº 745/1993, art. 10). */
export type MilitaryThirteenthVariableCode =
    | 'pro_labore'
    | 'insalubridade'
    | 'representacao'
    | 'compensacao_organica'
    | 'aulas'
    | 'substituicao';

/** Quanto a pessoa recebeu de uma parcela variável durante o exercício. */
export interface MilitaryThirteenthVariableHistory {
    id: string;
    code: MilitaryThirteenthVariableCode;
    /** Meses recebidos no ano; em aulas, horas-aula do ano no nível informado. */
    annualQuantity: number;
    /** Nível das aulas (define o valor da hora-aula). */
    level?: MilitaryTeachingLevel;
    /** Valor mensal atualizado, quando a parcela não está na folha do mês de referência. */
    unitValue?: number;
    /** Valor recebido no mês de referência, para título que a folha não calcula (substituição). */
    referenceAmount?: number;
    /** A parcela sofre contribuição previdenciária; ausente segue a regra da folha mensal. */
    pensionIncluded?: boolean;
}

export interface MilitaryUnpaidPeriod {
    id: string;
    start: string;
    end: string;
}

export interface MilitaryThirteenthInput extends MilitaryExtraCustomization {
    part: MilitaryThirteenthPart;
    /** Ingresso no próprio exercício (AAAA-MM-DD). */
    startDate?: string;
    /** Exoneração, dispensa ou falecimento no próprio exercício (AAAA-MM-DD). */
    endDate?: string;
    /** Afastamentos com prejuízo de vencimentos. */
    unpaidPeriods?: MilitaryUnpaidPeriod[];
    variables?: MilitaryThirteenthVariableHistory[];
    /** 1ª parte já recebida no exercício (bruto). Ausente no acerto: estimada. */
    advanceReceived?: number;
    /** Previdência já descontada na 1ª parte. */
    advancePensionWithheld?: number;
    /** CBPM já descontada na 1ª parte. */
    advanceMedicalWithheld?: number;
    /** Remuneração permanente do mês anterior ao pagamento da 1ª parte, do holerite. */
    previousMonthBase?: number;
}

export interface MilitaryVacationInput extends MilitaryExtraCustomization {
    /** Dias de gozo do período (1 a 30). */
    days: number;
    /** Primeiro dia do gozo; ausente, usa a competência da folha. */
    startDate?: string;
    /** A representação não incorporada continua sendo paga nas férias. */
    representationKept?: boolean;
}

/** Contribuição sobre o 13º ou o terço. */
export interface MilitaryExtraContribution {
    base: number;
    rate: number;
    /** Desconto desta folha. */
    amount: number;
    advanceAmount?: number;
    totalAmount?: number;
    source: string;
}

export interface MilitaryExtraPay {
    label: string;
    lines: { label: string; credit?: number; debit?: number }[];
    notes: string[];
    source: string;
    /** Outras normas aplicadas. */
    sources?: { label: string; source: string }[];
    /** Ressalvas que impedem tratar o valor como definitivo. */
    pending?: string[];
    /** Parcelas que a pessoa pode marcar em "Personalizar cálculo". */
    composition?: MilitaryExtraRow[];
    /** O bruto foi informado pela pessoa. */
    manual?: boolean;
    pension?: MilitaryExtraContribution;
    /** CBPM descontada desta parcela. */
    medical?: MilitaryExtraContribution;
    incomeTax?: IncomeTaxCalculationMemory;
}

export interface MilitaryThirteenthVariableMemory {
    code: MilitaryThirteenthVariableCode;
    label: string;
    /** Total de meses ou horas-aula do exercício. */
    quantity: number;
    unit: 'meses' | 'horas-aula';
    /** Um doze avos da quantidade do ano, a valores do mês de referência. */
    average: number;
    /** Recebido no mês de referência sob o mesmo título. */
    referenceAmount: number;
    applied: number;
    criterion: 'media' | 'mes_referencia';
    /** Sem histórico informado: supõe os demais meses iguais ao de referência. */
    estimated: boolean;
}

export interface MilitaryThirteenthMemory extends MilitaryExtraPay {
    /** Pensão alimentícia descontada desta parcela. */
    alimonyAmount?: number;
    part: MilitaryThirteenthPart;
    exerciseYear: number;
    /** Mês cuja remuneração serve de base (AAAA-MM). */
    referenceCompetence: string;
    /** Avos adquiridos; ausente na 1ª parte, que não é proporcional. */
    twelfths?: number;
    countedMonths?: number[];
    permanentBase: number;
    permanentAmount: number;
    variables: MilitaryThirteenthVariableMemory[];
    /** Valor devido antes dos descontos (13º inteiro ou 1ª parte). */
    gross: number;
    advanceAmount?: number;
    advanceEstimated?: boolean;
    /** 1ª parte recebida acima do 13º devido: não vira crédito negativo nem cobrança automática. */
    toCompensate?: number;
    pensionToCompensate?: number;
}

export interface MilitaryVacationMemory extends MilitaryExtraPay {
    /** Pensão alimentícia descontada desta parcela. */
    alimonyAmount?: number;
    /** A pensão sobre o terço reduz o IRRF do mês. */
    alimonyReducesMonthlyTax?: boolean;
    days: number;
    fullDays: number;
    referenceCompetence: string;
    base: number;
    components: { label: string; amount: number }[];
    gross: number;
}

/** Pensão alimentícia: base de partida do percentual e efeito no IRRF. */
export interface MilitaryAlimonyRuleVersion extends MilitaryRuleVersion {
    /** Créditos e abatimentos que começam marcados ou desmarcados. */
    included_default?: Record<string, boolean>;
    /** A parte sobre as férias reduz o IRRF do mês. */
    vacation_reduces_monthly_tax?: boolean;
}

/** Rubricas que o pagador fecha sem arredondar. */
export type MilitaryTruncatedRubric = 'quinquenio' | 'sexta_parte' | 'cbpm' | 'pensao_alimenticia';
export interface MilitaryCentsTruncation { rubrics: MilitaryTruncatedRubric[] }
