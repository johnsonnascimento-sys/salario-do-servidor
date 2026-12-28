/** Context and audit memory for one paying agency and one receipt month. */
export interface IrEaDocumentedAdjustment {
    valor: number;
    descricao: string;
    fundamento: string;
}

export interface IrEaContext {
    mesPagamento?: string;
    mesesRraInformados?: number;
    referenciaMeses?: string;
    ajustesBaseDocumentados?: IrEaDocumentedAdjustment[];
    deduzirDependentes?: boolean;
}

export interface IrTableMetadata {
    validFrom: string;
    validTo?: string;
    reference: string;
    payroll?: {
        simplifiedDeduction: number;
        reductionApplicable: boolean;
        reduction?: IrTableMetadata['rra']['reduction'];
    };
    rra: {
        reductionApplicable: boolean;
        deductDependents: boolean;
        deductComplementaryPension: boolean;
        reduction?: {
            status: 'verified' | 'pending';
            mode?: 'total';
            verifiedMonths?: number[];
            exemptIncome: number;
            partialIncome: number;
            maxReduction: number;
            intercept: number;
            slope: number;
            reference: string;
        };
    };
}

export interface IrEaMemory {
    status: 'ready' | 'none';
    mesPagamento: string;
    competencias: string[];
    meses: number;
    tabela: string;
    baseBruta: number;
    deducoes: number;
    baseCalculo: number;
    impostoAntesReducao: number;
    reducao: number;
    imposto: number;
    aliquotaFaixa?: number;
    parcelaDeduzir?: number;
    parcelaDeduzirUnitaria?: number;
    redutorAplicavel?: boolean;
    redutorLimiteSuperior?: number;
    aliquotaEfetiva?: number;
    ajustesBaseDocumentados?: IrEaDocumentedAdjustment[];
    dependentesDeduzidos?: number;
    dependentesValor?: number;
    avisos: string[];
}

export interface OvertimeFunctionDetail {
    funcao: string;
    elegivel: boolean;
    qtd50: number;
    qtd100: number;
    qtd50Noturna?: number;
    qtd100Noturna?: number;
    heVal50: number;
    heVal100: number;
    heVal50Noturna?: number;
    heVal100Noturna?: number;
    heTotal: number;
}

export interface CalculatedOvertimeEntry {
    detalhamentoPorFuncao?: OvertimeFunctionDetail[];
    composicaoBase?: Array<{ key: string; label: string; valor: number; selecionado: boolean }>;
    baseRemuneracao?: number;
    id: string;
    heVal50: number;
    heVal100: number;
    heVal50Noturna?: number;
    heVal100Noturna?: number;
    heTotal: number;
    /** Parte do valor fora do IR pelo ajuste por verba. */
    valorSemIR?: number;
    isEA: boolean;
    excluirIR: boolean;
    divisor?: number;
    valorHoraNormal?: number;
    valorHora50?: number;
    valorHora100?: number;
    valorHora50Noturna?: number;
    valorHora100Noturna?: number;
    horas50NoturnasComputadas?: number;
    horas100NoturnasComputadas?: number;
    noturnoBloqueadoPorFuncao?: boolean;
    funcoesSubstituicaoElegiveis?: string[];
}

export interface SubstitutionFunctionDetail {
    funcao: string;
    elegivel: boolean;
    dias: number;
    periodo?: { dataInicio: string; dataFim: string };
    intervalos?: { dataInicio: string; dataFim: string }[];
    competenciaExercicio?: string;
    tabelaRemuneratoria?: { periodo: number; vigencia?: string; rotulo?: string; referencia: 'exercicio' | 'folha' };
    valorDestino: number;
    baseAbatimento: number;
    diferencaMensal: number;
    divisor: number;
    subtotal: number;
}

export interface CalculatedSubstitutionEntry {
    id: string;
    total: number;
    isEA: boolean;
    excluirIR: boolean;
    pssIsEA: boolean;
    gratificacaoAbatida?: boolean;
    funcoesSubstituicaoElegiveis?: string[];
    detalhamentoPorFuncao?: SubstitutionFunctionDetail[];
    totalPorDias?: number;
    origemValor?: 'dias' | 'manual';
}
