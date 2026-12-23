import React from 'react';
import type { CalculatorState, CourtConfig } from '../../types';
import { formatCurrency } from '../../utils/calculations';
import { getBenefitNormativeReferences, getMpuBenefitNormativeReferences } from '../../utils/benefitNormativeReferences';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import { toReferenceMonthIndex } from './referenceDateUtils';
import { HelpContentLinks } from './HelpContentLinks';

export type BenefitHelpKind = 'transport' | 'preschool' | 'food';

interface BenefitHelpProps {
    kind: BenefitHelpKind;
    courtConfig?: CourtConfig;
    state: Pick<CalculatorState, 'mesRef' | 'anoRef' | 'auxAlimentacao' | 'auxAlimentacaoValor' | 'auxAlimentacaoRotulo' | 'auxPreEscolarQtd' | 'auxPreEscolarValor'>;
    calculationReady: boolean;
}

const CJF_RESOLUTION = 'https://www.cjf.jus.br/publico/biblioteca/Res%20004-2008.pdf';
const STM_TRANSPORT = 'https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_extranet/link_detalhar/34963';
const STM_PREVIOUS_TRANSPORT = 'https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/25857-ATN-000309_26-12-2018_STM_1.pdf';
const STM_PRESCHOOL = 'https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/9295-ATN-000292_06-08-2008_STM_0.pdf';
const MPU_TRANSPORT = 'https://biblioteca.mpf.mp.br/server/api/core/bitstreams/96121978-2b52-44fb-8e61-8a562436db58/content';
const MPU_TRANSPORT_REPEALS = 'https://biblioteca.mpf.mp.br/repositorio/bitstreams/50ba78d6-42cb-456b-b5c7-b333b23d9e65/download';
const MPU_PRESCHOOL_RULE = 'https://biblioteca.mpf.mp.br/repositorio/bitstreams/02e13e04-f963-4d2a-a3c5-0366a2474dac/download';
const MPU_PRESCHOOL_2026 = 'https://biblioteca.mpf.mp.br/repositorio/bitstreams/11568c67-3ca5-4c59-935a-0d9ed81c2499/download';
const CNMP_TRANSPORT = 'https://www.cnmp.mp.br/portal/images/Portarias_Presidencia_nova_versao/2013/2013.Portaria-CNMP-PRESI-197.pdf';
const STM_TRANSPORT_CHANGE_MONTH = '2025-03';

const Source = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a className="underline" href={href} target="_blank" rel="noreferrer">{children}</a>
);

export function BenefitHelp({ kind, courtConfig, state, calculationReady }: BenefitHelpProps) {
    const month = toReferenceMonthIndex(state.mesRef);
    const competence = month && Number.isFinite(state.anoRef)
        ? `${state.anoRef}-${String(month).padStart(2, '0')}`
        : '';
    const benefitsCap = resolveOrgCapabilities(courtConfig).benefits;
    const usesStmNorm = benefitsCap.normativeProfile === 'stm';
    const usesCjfNorm = benefitsCap.normativeProfile === 'cjf';
    const usesMpuNorm = benefitsCap.normativeProfile === 'mpu';
    const references = kind !== 'transport' && benefitsCap.showPjuJointOrdinances
        ? getBenefitNormativeReferences(kind, competence)
        : kind !== 'transport' && usesMpuNorm
            ? getMpuBenefitNormativeReferences(kind, competence)
            : [];

    return (
        <div className="space-y-2" aria-live="polite">
            {kind === 'transport' && <>
                <p>O auxílio-transporte cobre parte das despesas do trajeto entre a residência e o trabalho. Informe o gasto mensal com os deslocamentos. O valor do auxílio depende da despesa e da cota-parte aplicável.</p>
                {usesStmNorm && competence && <p>
                    Na JMU, {competence < STM_TRANSPORT_CHANGE_MONTH
                        ? <>a referência para esta competência é o <Source href={STM_PREVIOUS_TRANSPORT}>Ato Normativo STM nº 309/2018</Source>.</>
                        : <>o <Source href={STM_TRANSPORT}>Ato Normativo STM nº 824/2025</Source> regulamenta o benefício desde 07/03/2025.</>}
                    {competence === STM_TRANSPORT_CHANGE_MONTH && <> Até a mudança, aplicava-se o <Source href={STM_PREVIOUS_TRANSPORT}>Ato Normativo STM nº 309/2018</Source>.</>}
                </p>}
                {usesCjfNorm && <p>No CJF e na Justiça Federal de 1º e 2º graus, a concessão segue a <Source href={CJF_RESOLUTION}>Resolução CJF nº 4/2008, arts. 2º a 16</Source>. A <Source href="https://www.cjf.jus.br/publico/biblioteca/Res%20605-2019%20publ.pdf">Resolução CJF nº 605/2019</Source> atualizou a regra sobre os meios de transporte.</p>}
                {usesMpuNorm && <>
                    <p><strong>Como calcular:</strong> informe o gasto mensal elegível de ida e volta. O auxílio é a despesa menos a cota-parte; se a diferença for zero ou negativa, não há pagamento.</p>
                    <p>Para servidor efetivo, a cota-parte é <strong>6% do vencimento básico proporcional a 22 dias</strong> (vencimento mensal ÷ 30 × 22 × 6%), sem incluir a GAMPU. Para ocupante exclusivamente de cargo em comissão (sem vínculo efetivo), incide sobre a retribuição do cargo em comissão proporcional a 22 dias.</p>
                    <p><strong>Exemplo (Técnico A1, julho de 2026):</strong> com vencimento de R$ 4.073,63 e gasto de R$ 300,00, a cota-parte é R$ 179,24 e o auxílio, <strong>R$ 120,76</strong>. Não use a média de um relatório como gasto individual.</p>
                    <p>No MPU, em trabalho híbrido ou plantão, o pagamento é proporcional aos dias de trabalho presencial. Quando disponível, use a opção por dias presenciais e informe o gasto diário de ida e volta e os dias de deslocamento com direito ao auxílio. A disciplina específica vigente consta da <Source href={MPU_TRANSPORT}>Portaria PGR/MPU nº 350/2010 (alterada pela Portaria PGR/MPU nº 151/2024)</Source> (a <Source href={MPU_TRANSPORT_REPEALS}>Portaria PGR/MPU nº 93/2022</Source> revogou apenas atos anteriores). Para o CNMP, consulte a <Source href={CNMP_TRANSPORT}>Portaria CNMP-PRESI nº 197/2013, art. 2º</Source>.</p>
                </>}
                {(usesStmNorm || usesCjfNorm) && <p>Para servidor efetivo, a cota-parte incide sobre o vencimento básico proporcional aos dias de referência do benefício. Se o gasto for igual ou inferior à cota-parte, o auxílio fica zerado. Nas diárias de viagem, o desconto proporcional usa o auxílio após a cota-parte.</p>}
            </>}
            {kind === 'preschool' && <>
                <p>O auxílio pré-escolar é pago por dependente elegível. Informe a quantidade de dependentes e confira a cota por dependente na competência da folha.</p>
                {usesStmNorm && <p>
                    Na JMU, o programa é regulamentado pelo <Source href={STM_PRESCHOOL}>Ato Normativo STM nº 292/2008</Source>.
                    {competence >= '2024-02' && <> Veja também a alteração pelo <Source href="https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/33157-ATN-000709_12-01-2024_STM_0.pdf">Ato Normativo STM nº 709/2024</Source>.</>}
                </p>}
                {usesCjfNorm && <p>
                    No CJF e na Justiça Federal de 1º e 2º graus, a concessão segue a <Source href={CJF_RESOLUTION}>Resolução CJF nº 4/2008, arts. 75 a 95</Source>.
                    {competence >= '2023-06' && <> Veja a atualização pela <Source href="https://www.cjf.jus.br/publico/biblioteca/Res%20832-2023.pdf">Resolução CJF nº 832/2023</Source></>}
                    {competence >= '2024-08' && <> e pela <Source href="https://www.cjf.jus.br/publico/biblioteca/Res_904-2024_publ_DOU.pdf">Resolução CJF nº 905/2024</Source></>}
                    {competence >= '2023-06' && '.'}
                </p>}
                {usesMpuNorm && <p>
                    No MPU, a <Source href={MPU_PRESCHOOL_RULE}>Portaria PGR/MPU nº 629/2011 consolidada</Source> garante o pagamento até o mês do 6º aniversário do dependente (ou até 31 de dezembro quando completar 6 anos após 31 de março), sem as antigas cotas de custeio por categoria do art. 3º (revogadas).
                </p>}
                <p>Referências gerais do programa de assistência pré-escolar: <Source href="https://www.planalto.gov.br/ccivil_03/decreto/antigos/d0977.htm">Decreto nº 977/1993</Source> e <Source href="https://www.planalto.gov.br/ccivil_03/leis/l8069.htm#art54">ECA, art. 54, IV</Source>.</p>
            </>}
            {kind === 'food' && <>
                <p>O auxílio-alimentação ajuda a custear as refeições do servidor. A calculadora preenche o valor conforme a competência da folha.</p>
                {usesCjfNorm && <p>No CJF e na Justiça Federal de 1º e 2º graus, a concessão segue a <Source href={CJF_RESOLUTION}>Resolução CJF nº 4/2008, arts. 17 a 30</Source>.</p>}
            </>}
            {kind !== 'transport' && (benefitsCap.showPjuJointOrdinances || usesMpuNorm) && <>
                {references.length ? (
                    <ul className="list-disc space-y-1 pl-5">
                        {references.map(reference => (
                            <li key={reference.effectiveFrom}>
                                <strong>{formatCurrency(reference.amount)}</strong>{kind === 'preschool' ? ' por dependente' : ' mensais'}
                                {' desde '}{reference.effectiveFrom.split('-').reverse().join('/')}{' · '}
                                <Source href={reference.href}>{reference.label}</Source>
                            </li>
                        ))}
                    </ul>
                ) : <p>Não há referência de portarias cadastrada para esta competência.</p>}
                {references.length > 0 && usesMpuNorm && competence >= '2026-02' && <p>
                    Em 2026, a Portaria PGR/MPU nº 32/2026 (alimentação) e a <Source href={MPU_PRESCHOOL_2026}>Portaria PGR/MPU nº 33/2026</Source> (pré-escolar) substituíram as Portarias nº 30 e nº 31/2026 especificamente para os servidores (vigência formal em 01/05/2026, com reconhecimento administrativo das diferenças de 06/02 a 30/04/2026).
                </p>}
                {references.length > 0 && benefitsCap.showPjuJointOrdinances && <p>
                    A <Source href="https://atos.cnj.jus.br/atos/detalhar/atos-normativos?documento=903">Portaria Conjunta nº 5/2011</Source> estabeleceu a política de valores do PJU.
                    {' '}A implantação de cada reajuste depende da disponibilidade orçamentária do órgão.
                </p>}
            </>}
            {calculationReady && kind === 'food' && <p>
                <strong>{state.auxAlimentacaoRotulo ? 'Valor proporcional na simulação' : 'Valor usado na simulação'}:</strong>{' '}
                {formatCurrency(state.auxAlimentacaoValor ?? state.auxAlimentacao)}.
            </p>}
            {calculationReady && kind === 'preschool' && state.auxPreEscolarQtd > 0 && <p>
                <strong>Total na simulação:</strong> {formatCurrency(state.auxPreEscolarValor)}.
            </p>}
            <HelpContentLinks
                guides={kind === 'food'
                    ? (usesMpuNorm ? ['imposto-de-renda-servidor-publico'] : ['como-e-calculado-salario-pju', 'imposto-de-renda-servidor-publico'])
                    : (usesMpuNorm ? undefined : ['como-e-calculado-salario-pju'])}
                tables={usesMpuNorm ? ['mpu'] : ['pju']}
            />
        </div>
    );
}
