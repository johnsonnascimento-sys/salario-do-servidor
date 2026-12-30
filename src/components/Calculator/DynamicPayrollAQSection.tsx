import React from 'react';
import { CourtConfig } from '../../types';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { HelpContentLinks } from './HelpContentLinks';
import { PresetGrossSummary } from './PresetGrossSummary';
import { PresetGrossLine, PresetInstance } from './dynamicPayrollForm.helpers';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';

interface DynamicPayrollAQSectionProps {
    styles: Record<string, string>;
    courtConfig?: CourtConfig;
    renderPreset: (instance: PresetInstance) => React.ReactNode;
    getPresetGrossLines: (instance: PresetInstance) => PresetGrossLine[];
}

const AQ_INSTANCE: PresetInstance = { key: 'aq-fixed', presetId: 'aq' };

export const DynamicPayrollAQSection: React.FC<DynamicPayrollAQSectionProps> = ({
    styles,
    courtConfig,
    renderPreset,
    getPresetGrossLines
}) => {
    const aqCap = resolveOrgCapabilities(courtConfig).aq;
    const isMpu = aqCap.normativeProfile === 'mpu';

    return (
        <div id="adicional-qualificacao" tabIndex={-1} className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}>
            <CalculatorCardHeading help={{
                label: 'Sobre o Adicional de Qualificação',
                content: <>
                    {isMpu ? (
                        <>
                            <p>No MPU, o Adicional de Qualificação incide em percentuais sobre o vencimento básico do cargo efetivo em todas as competências (não se aplica o Valor de Referência da Lei nº 15.292/2025).</p>
                            <p className="mt-2"><strong>Títulos (não cumuláveis entre si):</strong> 5% (graduação, apenas para Técnico antigo — convertido em VPNI após a Lei nº 14.591/2023 / ADI 7710 e absorvido ao obter pós-graduação), 7,5% (especialização), 10% (mestrado) e 12,5% (doutorado). <strong>Ações de treinamento:</strong> 2,5% a cada 120 horas, até o limite de 5% (240h), acumuláveis com os títulos. Os treinamentos anuais obrigatórios de 40h exigidos para a GAS não pontuam para o AQ (arts. 14 e 17; prazo de 12 meses para apresentar cursos custeados pelo servidor).</p>
                            <p className="mt-2"><a href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13316.htm" target="_blank" rel="noopener noreferrer" className="font-medium underline">Lei nº 13.316/2016, arts. 14 e 15</a> · <a href="https://biblioteca.mpf.mp.br/repositorio/bitstreams/d6bd3d69-a893-4bc9-bcad-22da5d42f5fd/download" target="_blank" rel="noopener noreferrer" className="font-medium underline">Portaria PGR/MPU nº 52/2024</a> · <a href="https://biblioteca.mpf.mp.br/repositorio/bitstreams/fe5bf2a3-dca4-4f23-84d1-7fe47b14105c/download" target="_blank" rel="noopener noreferrer" className="font-medium underline">Portaria PGR/MPU nº 64/2026</a></p>
                        </>
                    ) : (
                        <>
                            <p>O AQ reconhece títulos e ações de capacitação em áreas de interesse do órgão. A regra anterior utiliza percentuais do vencimento básico; a Lei nº 15.292/2025 utiliza múltiplos do Valor de Referência (VR).</p>
                            <p className="mt-2">O VR corresponde a 6,5% do valor integral da CJ-1. O reconhecimento e a implementação observam as condições legais e a regulamentação do órgão.</p>
                            <p className="mt-2"><strong>Desde janeiro de 2026:</strong> especialização e graduação valem 1 VR cada, e certificação profissional, 0,5 VR. São aceitas até duas especializações, uma graduação e duas certificações, com soma máxima de 2 VR. A graduação é a segunda do servidor. Para o Técnico nomeado com exigência de nível médio, vale também a primeira. Mestrado e doutorado substituem esses adicionais. A capacitação soma com qualquer um deles.</p>
                            <p className="mt-2"><strong>Graduação, até dezembro de 2025:</strong> a opção vale só para Técnico Judiciário. No cargo de Analista, o curso superior já é requisito. Desde 22/12/2023, a parcela do Técnico é paga como VPNI, com o mesmo percentual, e deixa de ser paga quando ele passa a receber o AQ de pós-graduação. O simulador mostra esse valor como AQ. <a href="https://www2.camara.leg.br/legin/fed/lei/2016/lei-13317-20-julho-2016-783390-publicacaooriginal-150815-pl.html" target="_blank" rel="noopener noreferrer" className="font-medium underline">Lei nº 13.317/2016</a> · <a href="https://www2.camara.leg.br/legin/fed/lei/2023/lei-14687-20-setembro-2023-794727-promulgacaodevetos-170575-pl.html" target="_blank" rel="noopener noreferrer" className="font-medium underline">Lei nº 14.687/2023</a></p>
                            <p className="mt-2"><a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/lei/l11416.htm" target="_blank" rel="noopener noreferrer" className="font-medium underline">Lei nº 11.416/2006, arts. 14 e 15 · Lei nº 15.292/2025</a></p>
                        </>
                    )}
                    <HelpContentLinks
                        guides={isMpu ? undefined : ['como-e-calculado-salario-pju']}
                        tables={isMpu ? ['mpu'] : ['pju']}
                    />
                </>
            }}>
                <span className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">Critérios e valor de referência</span>
            </CalculatorCardHeading>
            {renderPreset(AQ_INSTANCE)}
            <div className="pt-1"><PresetGrossSummary compact lines={getPresetGrossLines(AQ_INSTANCE)} /></div>
        </div>
    );
};
