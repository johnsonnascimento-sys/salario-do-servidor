import { getRemunerationLabels } from '../../../utils/remunerationPresentation';
import { resolveOrgCapabilities } from '../../../services/config/orgCapabilities';
import { getSpecificGratificationGroupLabel } from '../../../utils/gratificationSelection';
import React, { useMemo, useEffect } from 'react';
import { CalculatorState, CourtConfig } from '../../../types';
import { AlimonyCompositionEditor, type AlimonyCompositionChanges, type AlimonyRow } from '../alimony/AlimonyCompositionEditor';
import { AlimonyModeFields } from '../alimony/AlimonyModeFields';
import { AlimonyTitleField } from '../alimony/AlimonyTitleField';
import { hint } from '../alimony/alimonyStyles';
import { useAlimonyEditor } from '../alimony/useAlimonyEditor';

interface PensaoAlimenticiaCardProps {
    state: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    courtConfig?: CourtConfig;
    competenciaReferencia?: string;
    calculationReady: boolean;
}

const roundCurrency = (value: number) => Math.round(value * 100) / 100;
const pensionCompositionFields = [
    'pensaoIncideVencimento', 'pensaoIncideGAJ', 'pensaoIncideFuncao', 'pensaoIncideAQTitulo',
    'pensaoIncideAQTreino', 'pensaoIncideGrat', 'pensaoIncideGAACTA', 'pensaoGAACTAEscolhaExplicita',
    'pensaoIncideVPNI', 'pensaoIncideATS', 'pensaoIncideAbono', 'pensaoIncide13', 'pensaoIncideFerias',
    'pensaoIncideHoraExtra', 'pensaoIncideSubstituicao', 'pensaoRubricasCreditoInclusas',
    'pensaoOutrasParcelas', 'pensaoDeduzirIRRF', 'pensaoDeduzirPSS', 'pensaoDeduzirFunpresp',
    'pensaoRubricasDescontoInclusas', 'pensaoOutrosDescontosDedutiveis'
] as const satisfies readonly (keyof CalculatorState)[];
type CompositionField = typeof pensionCompositionFields[number];
type ManualSelection = 'pensaoRubricasCreditoInclusas' | 'pensaoRubricasDescontoInclusas';
type ManualAmount = 'pensaoOutrasParcelas' | 'pensaoOutrosDescontosDedutiveis';
type IncidenceField = Exclude<CompositionField, ManualSelection | ManualAmount>;

export const PensaoAlimenticiaCard: React.FC<PensaoAlimenticiaCardProps> = ({
    state,
    update: saveField,
    courtConfig,
    calculationReady
}) => {
    const editor = useAlimonyEditor();
    const orgCaps = resolveOrgCapabilities(courtConfig);
    const noFunctionCode = courtConfig?.careerCatalog?.noFunctionCode;
    const funcaoValorBruta = useMemo(() => {
        if (!state.funcao || state.funcao === noFunctionCode || !courtConfig?.bases?.funcoes) {
            return 0;
        }
        return courtConfig.bases.funcoes[state.funcao] || 0;
    }, [state.funcao, noFunctionCode, courtConfig]);

    const temAbonoAtivo = Boolean(state.recebeAbono);
    const valorAbono = temAbonoAtivo
        ? (Number(state.abonoPermanencia) || Number(state.pssMensal) || 0)
        : 0;

    const valor13 = Math.max(
        0,
        Number(state.gratNatalinaTotal) ||
            (Number(state.adiant13Venc || 0) +
                Number(state.adiant13FC || 0) +
                Number(state.segunda13Venc || 0) +
                Number(state.segunda13FC || 0))
    );
    const valorFerias = Math.max(0, Number(state.ferias1_3) || 0);
    const valorHoraExtra = Math.max(0, Number(state.heTotal) || 0);
    const valorSubstituicao = Math.max(0, Number(state.substTotal) || 0);
    const valorGAACTA = state.gaactaAtivo ? Math.max(0, Number(state.gaactaValor) || 0) : 0;

    const creditRubricas = useMemo(() => {
        return (state.rubricasExtras || []).filter(r => r.tipo === 'C');
    }, [state.rubricasExtras]);

    const debitRubricas = useMemo(() => {
        return (state.rubricasExtras || []).filter(r => r.tipo === 'D');
    }, [state.rubricasExtras]);

    // Deduções oficiais da folha
    const valorIRRF = Number(state.irMensal) || 0;
    const valorPSS = Number(state.pssMensal) || 0;
    const valorFunpresp = Number(state.valFunpresp) || 0;

    const tipo = state.pensaoTipo || 'percentual';
    const percentual = state.pensaoPercentual ?? 30;

    // Incidências de Crédito (default true)
    const labels = getRemunerationLabels(state.remunerationModel);
    const incideVenc = state.pensaoIncideVencimento !== false;
    const incideGAJ = state.pensaoIncideGAJ !== false;
    const incideFuncao = state.pensaoIncideFuncao !== false;
    const incideAQTitulo = state.pensaoIncideAQTitulo !== false;
    const incideAQTreino = state.pensaoIncideAQTreino !== false;
    const incideGrat = state.pensaoIncideGrat !== false;
    const incideGAACTA = state.pensaoGAACTAEscolhaExplicita === true && state.pensaoIncideGAACTA === true;
    const incideVPNI = state.pensaoIncideVPNI !== false;
    const incideATS = state.pensaoIncideATS !== false;
    const incideAbono = state.pensaoIncideAbono !== false;
    const incide13 = state.pensaoIncide13 !== false;
    const incideFerias = state.pensaoIncideFerias !== false;
    const incideHoraExtra = state.pensaoIncideHoraExtra !== false;
    const incideSubstituicao = state.pensaoIncideSubstituicao !== false;

    // Deduções da Base (default true para IR e PSS)
    const deduzirIRRF = state.pensaoDeduzirIRRF !== false;
    const deduzirPSS = state.pensaoDeduzirPSS !== false;
    const deduzirFunpresp = Boolean(state.pensaoDeduzirFunpresp);

    // Cálculo da Base Bruta
    const totalBaseBruta = useMemo(() => {
        let total = 0;
        if (incideVenc) total += (state.vencimento || 0);
        if (incideGAJ) total += (state.gaj || 0);
        if (incideFuncao) total += funcaoValorBruta;
        if (incideAQTitulo) total += (state.aqTituloValor || 0);
        if (incideAQTreino) total += (state.aqTreinoValor || 0);
        if (incideGrat) total += (state.gratEspecificaValor || 0);
        if (incideGAACTA && valorGAACTA > 0) total += valorGAACTA;
        if (incideVPNI) total += (state.vpni_lei || 0) + (state.vpni_decisao || 0);
        if (incideATS) total += (state.ats || 0);
        if (incideAbono && temAbonoAtivo) total += valorAbono;
        if (incide13 && valor13 > 0) total += valor13;
        if (incideFerias && valorFerias > 0) total += valorFerias;
        if (incideHoraExtra && valorHoraExtra > 0) total += valorHoraExtra;
        if (incideSubstituicao && valorSubstituicao > 0) total += valorSubstituicao;

        if (state.pensaoRubricasCreditoInclusas && Array.isArray(state.rubricasExtras)) {
            state.rubricasExtras
                .filter(r => r.tipo === 'C' && state.pensaoRubricasCreditoInclusas?.[r.id] === true)
                .forEach(r => {
                    total += (r.valor || 0);
                });
        }

        if (state.pensaoOutrasParcelas && state.pensaoOutrasParcelas > 0) {
            total += state.pensaoOutrasParcelas;
        }

        return roundCurrency(total);
    }, [
        incideVenc, incideGAJ, incideFuncao, funcaoValorBruta, incideAQTitulo, incideAQTreino,
        incideGrat, incideGAACTA, valorGAACTA, incideVPNI, incideATS, incideAbono, temAbonoAtivo,
        valorAbono, incide13, valor13, incideFerias, valorFerias, incideHoraExtra, valorHoraExtra,
        incideSubstituicao, valorSubstituicao, state.vencimento, state.gaj, state.aqTituloValor,
        state.aqTreinoValor, state.gratEspecificaValor, state.vpni_lei, state.vpni_decisao,
        state.ats, state.pensaoRubricasCreditoInclusas, state.rubricasExtras, state.pensaoOutrasParcelas
    ]);

    // Cálculo das Deduções da Base (Abatimentos da base para cálculo sobre o valor líquido)
    const totalDeducoes = useMemo(() => {
        let total = 0;
        if (deduzirIRRF) total += valorIRRF;
        if (deduzirPSS) total += valorPSS;
        if (deduzirFunpresp) total += valorFunpresp;

        if (state.pensaoRubricasDescontoInclusas && Array.isArray(state.rubricasExtras)) {
            state.rubricasExtras
                .filter(r => r.tipo === 'D' && state.pensaoRubricasDescontoInclusas?.[r.id] === true)
                .forEach(r => {
                    total += (r.valor || 0);
                });
        }

        if (state.pensaoOutrosDescontosDedutiveis && state.pensaoOutrosDescontosDedutiveis > 0) {
            total += state.pensaoOutrosDescontosDedutiveis;
        }

        return roundCurrency(total);
    }, [
        deduzirIRRF, valorIRRF, deduzirPSS, valorPSS, deduzirFunpresp, valorFunpresp,
        state.pensaoRubricasDescontoInclusas, state.rubricasExtras, state.pensaoOutrosDescontosDedutiveis
    ]);

    const baseLiquida = Math.max(0, roundCurrency(totalBaseBruta - totalDeducoes));

    const valorCalculado = useMemo(() => {
        if (tipo === 'fixo') {
            return Math.max(0, Number(state.pensaoValorFixo) || 0);
        }
        return roundCurrency(baseLiquida * (percentual / 100));
    }, [tipo, state.pensaoValorFixo, baseLiquida, percentual]);

    // Parcela da pensão que sai do 13º e das férias: cada uma é deduzida no IRRF da própria apuração.
    const porPercentual = tipo === 'percentual';
    const parcela13 = porPercentual && incide13
        ? Math.min(valorCalculado, roundCurrency(valor13 * (percentual / 100))) : 0;
    const parcelaFerias = porPercentual && incideFerias
        ? Math.min(roundCurrency(valorCalculado - parcela13), roundCurrency(valorFerias * (percentual / 100))) : 0;

    // Sincroniza os totais e o valor de pensão no estado da calculadora
    useEffect(() => {
        if (!calculationReady) return;
        if (state.pensao !== valorCalculado) {
            saveField('pensao', valorCalculado);
        }
        if ((state.pensaoParcela13 ?? 0) !== parcela13) {
            saveField('pensaoParcela13', parcela13);
        }
        if ((state.pensaoParcelaFerias ?? 0) !== parcelaFerias) {
            saveField('pensaoParcelaFerias', parcelaFerias);
        }
        if (state.pensaoBaseBruta !== totalBaseBruta) {
            saveField('pensaoBaseBruta', totalBaseBruta);
        }
        if (state.pensaoTotalDeducoes !== totalDeducoes) {
            saveField('pensaoTotalDeducoes', totalDeducoes);
        }
        if (state.pensaoBaseCalculo !== baseLiquida) {
            saveField('pensaoBaseCalculo', baseLiquida);
        }
    }, [calculationReady, valorCalculado, totalBaseBruta, totalDeducoes, baseLiquida, state.pensao, state.pensaoBaseBruta, state.pensaoTotalDeducoes, state.pensaoBaseCalculo,
        parcela13, parcelaFerias, state.pensaoParcela13, state.pensaoParcelaFerias, saveField]);

    const row = (field: IncidenceField, label: string, value: number, checked: boolean): AlimonyRow =>
        ({ id: field, label, value, checked });
    const manualRows = (rubricas: typeof creditRubricas, field: ManualSelection, fallbackLabel: string): AlimonyRow[] =>
        rubricas.map((rubrica, index) => ({
            id: `${field}:${rubrica.id}`,
            label: rubrica.descricao.trim() || `${fallbackLabel} #${index + 1}`,
            value: rubrica.valor || 0,
            checked: Boolean(state[field]?.[rubrica.id]),
        }));

    const credits: AlimonyRow[] = [
        row('pensaoIncideVencimento', labels.base, state.vencimento, incideVenc),
        ...(labels.hasGratification ? [row('pensaoIncideGAJ', labels.gratification === 'GAJ' ? 'GAJ (Grat. Atividade Judiciária)' : labels.gratification, state.gaj, incideGAJ)] : []),
        ...(funcaoValorBruta > 0 ? [row('pensaoIncideFuncao', orgCaps.career.functionFieldLabel, funcaoValorBruta, incideFuncao)] : []),
        ...(state.aqTituloValor > 0 ? [row('pensaoIncideAQTitulo', 'AQ Título', state.aqTituloValor, incideAQTitulo)] : []),
        ...(state.aqTreinoValor > 0 ? [row('pensaoIncideAQTreino', 'AQ Treinamento', state.aqTreinoValor, incideAQTreino)] : []),
        ...(state.gratEspecificaValor > 0 ? [row('pensaoIncideGrat', getSpecificGratificationGroupLabel(orgCaps), state.gratEspecificaValor, incideGrat)] : []),
        ...(valorGAACTA > 0 ? [row('pensaoIncideGAACTA', 'GAACTA (Alta Complexidade)', valorGAACTA, incideGAACTA)] : []),
        ...(state.vpni_lei > 0 || state.vpni_decisao > 0 ? [row('pensaoIncideVPNI', 'VPNI (Quintos/Incorporação)', (state.vpni_lei || 0) + (state.vpni_decisao || 0), incideVPNI)] : []),
        ...(state.ats > 0 ? [row('pensaoIncideATS', 'ATS (Anuênios)', state.ats, incideATS)] : []),
        ...(temAbonoAtivo ? [row('pensaoIncideAbono', 'Abono de Permanência', valorAbono, incideAbono)] : []),
        ...(valorHoraExtra > 0 ? [row('pensaoIncideHoraExtra', 'Horas Extras', valorHoraExtra, incideHoraExtra)] : []),
        ...(valorSubstituicao > 0 ? [row('pensaoIncideSubstituicao', 'Substituição de Função', valorSubstituicao, incideSubstituicao)] : []),
        ...manualRows(creditRubricas, 'pensaoRubricasCreditoInclusas', 'Crédito avulso'),
    ];
    const extraPays: AlimonyRow[] = [
        ...(valor13 > 0 ? [row('pensaoIncide13', 'Gratificação Natalina (13º)', valor13, incide13)] : []),
        ...(valorFerias > 0 ? [row('pensaoIncideFerias', 'Férias (1/3 constitucional)', valorFerias, incideFerias)] : []),
    ];
    const deductions: AlimonyRow[] = [
        row('pensaoDeduzirIRRF', 'Imposto de Renda (IRRF Mensal)', valorIRRF, deduzirIRRF),
        row('pensaoDeduzirPSS', 'Previdência Oficial (PSS Mensal)', valorPSS, deduzirPSS),
        ...(valorFunpresp > 0 ? [row('pensaoDeduzirFunpresp', 'Previdência Complementar (Funpresp)', valorFunpresp, deduzirFunpresp)] : []),
        ...manualRows(debitRubricas, 'pensaoRubricasDescontoInclusas', 'Desconto avulso'),
    ];

    const applyChanges = ({ rows, otherBase, otherDeductions }: AlimonyCompositionChanges) => {
        const draft: Partial<Pick<CalculatorState, CompositionField>> = {};
        Object.entries(rows).forEach(([id, checked]) => {
            const [field, rubricaId] = id.split(/:(.*)/s) as [CompositionField, string | undefined];
            if (rubricaId !== undefined) {
                const selection = field as ManualSelection;
                draft[selection] = { ...(draft[selection] ?? state[selection]), [rubricaId]: checked };
                return;
            }
            if (field === 'pensaoIncideGAACTA') draft.pensaoGAACTAEscolhaExplicita = true;
            (draft as Record<string, boolean>)[field] = checked;
        });
        if (otherBase !== undefined) draft.pensaoOutrasParcelas = otherBase;
        if (otherDeductions !== undefined) draft.pensaoOutrosDescontosDedutiveis = otherDeductions;
        pensionCompositionFields.forEach(field => {
            if (draft[field] !== undefined && draft[field] !== state[field]) saveField(field, draft[field]);
        });
        editor.close();
    };

    return (
        <div className="space-y-4">
            {!calculationReady && <p role="status" className={hint}>Atualizando…</p>}
            {editor.isEditing ? (
                <AlimonyCompositionEditor
                    credits={credits}
                    extraPays={extraPays}
                    deductions={deductions}
                    otherBase={state.pensaoOutrasParcelas || 0}
                    otherDeductions={state.pensaoOutrosDescontosDedutiveis || 0}
                    ready={calculationReady}
                    deductionsHint="Descontos avulsos adicionados na etapa Descontos, como Plano de Saúde, aparecem aqui. Marque os que devem ser abatidos da base da pensão."
                    onCancel={editor.close}
                    onApply={applyChanges}
                />
            ) : (
                <>
                    <AlimonyModeFields
                        mode={tipo}
                        percent={percentual}
                        fixedAmount={state.pensaoValorFixo || 0}
                        onModeChange={mode => saveField('pensaoTipo', mode)}
                        onPercentChange={value => saveField('pensaoPercentual', value)}
                        onFixedAmountChange={value => saveField('pensaoValorFixo', value)}
                        onCustomize={editor.open}
                        customizeRef={editor.customizeRef}
                    />
                    <AlimonyTitleField value={state.pensaoTituloJudicial} percentage={tipo === 'percentual'} onChange={value => saveField('pensaoTituloJudicial', value)} />
                </>
            )}
        </div>
    );
};
