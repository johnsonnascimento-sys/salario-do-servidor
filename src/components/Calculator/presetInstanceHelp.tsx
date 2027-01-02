import React from 'react';
import { formatSpecificGratificationRate } from '../../utils/gratificationSelection';
import { DailiesHelp } from './DailiesCalculationNotes';
import { PredefinedRubricId, PresetInstance } from './dynamicPayrollForm.helpers';
import { CalculatorState, CourtConfig } from '../../types';
import { usesCjfOccupationalRule } from '../../services/agency/engine/modules/occupationalPayCalculations';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import { formatCurrency } from '../../utils/calculations';
import { getPresetContentLinks, HelpContentLinks } from './HelpContentLinks';

const formatBrDate = (iso: string) => iso.split('-').reverse().join('/');

const labelFederalMinSalarySource = (source: string) => {
  if (source.includes('2.100')) return 'Portaria SGPRT/MGI nº 2.100/2023';
  if (source.includes('3.887')) return 'Portaria SGP/MGI nº 3.887/2026';
  return 'Fonte oficial';
};

const renderBirthAllowanceReferences = (courtConfig: CourtConfig) => {
  const versions = courtConfig.federalMinBasicSalaryReference?.versions ?? [];
  if (!versions.length) return null;
  return (
    <span className="mt-2 block">
      Referência do menor vencimento básico federal:{' '}
      {versions.map((version, index) => {
        const period = version.valid_to
          ? `de ${formatBrDate(version.valid_from)} a ${formatBrDate(version.valid_to)}`
          : `a partir de ${formatBrDate(version.valid_from)}`;
        return (
          <React.Fragment key={`${version.valid_from}-${index}`}>
            {index > 0 ? '; ' : ''}
            {formatCurrency(version.amount)} ({period} —{' '}
            <a className="underline" href={version.source} target="_blank" rel="noreferrer">
              {labelFederalMinSalarySource(version.source)}
            </a>
            )
          </React.Fragment>
        );
      })}
      .
    </span>
  );
};

export const getPresetHeaderInfo = (
  presetId: PredefinedRubricId,
  courtConfig: CourtConfig,
  fallbackLabel: string,
  instance?: PresetInstance,
  state?: CalculatorState
): { title: string; normBadge?: string } => {
  const caps = resolveOrgCapabilities(courtConfig);
  const defaultDivisor = caps.overtime.defaultDivisor;

  switch (presetId) {
    case 'hora_extra': {
      const entry = instance?.overtimeEntryId
        ? state?.overtimeEntries?.find((e) => e.id === instance.overtimeEntryId)
        : state?.overtimeEntries?.[0];
      const divisor = entry?.divisor && entry.divisor > 0 ? entry.divisor : defaultDivisor;
      return {
        title: 'Serviço Extraordinário (HE)',
        normBadge: `${caps.overtime.normBadgePrefix} • Divisor ${divisor || 'não cadastrado'}`,
      };
    }
    case 'adicional_noturno': {
      const entry = instance?.nightShiftEntryId
        ? state?.nightShiftEntries?.find((e) => e.id === instance.nightShiftEntryId)
        : state?.nightShiftEntries?.[0];
      const divisor = entry?.divisor && entry.divisor > 0 ? entry.divisor : defaultDivisor;
      return {
        title: 'Adicional Noturno',
        normBadge: `${courtConfig?.nightShift?.normReference ?? 'Res. CJF Nº 4/2008, arts. 51 e 52'} • Divisor ${divisor || 'não cadastrado'}`,
      };
    }
    case 'ferias':
      return {
        title: 'Férias (1/3 Constitucional)',
        normBadge: 'CF/88, art. 7º, XVII',
      };
    case 'decimo':
      return {
        title: 'Gratificação Natalina (13º Salário)',
        normBadge: 'Lei 8.112/90',
      };
    case 'substituicao':
      return {
        title: 'Substituição de Função',
        normBadge: caps.career.normativeProfile === 'mpu'
          ? 'Portaria PGR/MPU nº 32/2019, arts. 12 e 13'
          : 'Lei 8.112/90, art. 38',
      };
    case 'periculosidade':
      return { title: fallbackLabel, normBadge: 'Lei nº 8.270/1991, art. 12, II' };
    case 'penosidade':
      return { title: fallbackLabel, normBadge: 'Resoluções CJF nº 953 e nº 954/2025' };
    case 'insalubridade':
      return { title: fallbackLabel, normBadge: caps.occupationalPay.insalubridadeNormBadge };
    case 'gecc':
      return {
        title: 'Gratificação por Encargo de Curso ou Concurso',
        normBadge: caps.gecc.normBadge,
      };
    case 'auxilio_natalidade':
      return {
        title: 'Auxílio-Natalidade',
        normBadge: caps.birthAllowance.normBadge,
      };
    case 'plano_saude':
      return {
        title: caps.healthPlan.planName,
        normBadge: caps.healthPlan.normBadge,
      };
    case 'auxilio_moradia':
      return {
        title: 'Auxílio-Moradia',
        normBadge: caps.housingAllowance.normBadge,
      };
    case 'indenizacao_transporte':
      return {
        title: 'Indenização de Transporte',
        normBadge:
          state?.transporteIndenizacaoMemory?.normativeLabel ||
          (state?.transporteIndenizacaoMemory?.status === 'unavailable'
            ? undefined
            : courtConfig.transportIndemnity?.normativeLabel),
      };
    case 'diarias': {
      const normInfo = courtConfig?.dailies?.normativeInfo;
      const normBadge = normInfo?.localRuleLabel || normInfo?.branchRuleLabel || normInfo?.generalRuleLabel || 'Regulamentação de diárias';
      return {
        title: 'Diárias de Viagem',
        normBadge,
      };
    }
    case 'gratificacao':
      return resolveOrgCapabilities(courtConfig).specificGratification.normativeProfile === 'mpu'
        ? {
            title: 'Gratificação Específica (GAS / Perícia / Projeto)',
            normBadge: 'Lei 13.316/16, arts. 16 e 17',
          }
        : {
            title: 'Gratificação Específica (GAE / GAS)',
            normBadge: 'Lei 11.416/06, arts. 16 e 17',
          };
    case 'vantagens':
      return {
        title: 'Vantagens Pessoais',
      };
    case 'abono':
      return {
        title: 'Abono de Permanência',
        normBadge: 'EC 41/2003',
      };
    case 'emprestimos':
      return {
        title: 'Empréstimos',
        normBadge: 'Lei nº 14.509/2022',
      };
    case 'pensao':
      return {
        title: 'Pensão Alimentícia',
        normBadge: 'Decisão Judicial / Acordo',
      };
    default:
      return { title: fallbackLabel };
  }
};

const marginPercent = (rate: number) => `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

/** Os percentuais vêm da configuração; sem ela, a ajuda explica a regra sem números. */
const ConsignableMarginHelp: React.FC<{ config: CourtConfig['consignableMargin'] }> = ({ config }) => {
  const slices = config?.slices;
  const cap = config ? marginPercent(config.global_cap_rate) : undefined;
  return (
    <>
      <span className="mt-2 block"><strong>Quanto cabe:</strong> os descontos facultativos podem somar até {config ? `${marginPercent(config.facultative_rate)} da base` : 'um percentual da base'}.{slices && ` Desse total, ${marginPercent(slices.credit_card)} são só para cartão de crédito consignado e ${marginPercent(slices.benefit_card)} só para cartão consignado de benefício. Restam ${marginPercent(config.facultative_rate - slices.credit_card - slices.benefit_card)} para empréstimos e demais facultativos.`}</span>
      {slices && <span className="mt-2 block"><strong>Cartão consignado de benefício:</strong> é parecido com o cartão de crédito consignado, mas costuma incluir vantagens como desconto em farmácia e seguro.</span>}
      <span className="mt-2 block"><strong>Trava global{cap && ` de ${cap}`}:</strong> descontos obrigatórios e facultativos, somados, têm um limite próprio. Ao atingir esse limite, não cabem novas consignações.</span>
      <span className="mt-2 block"><strong>O que entra na base:</strong> vencimento, gratificação de atividade, função, adicional de qualificação e vantagens pessoais. Ficam fora, por padrão, 13º, férias, hora extra, substituição, auxílios e diárias.</span>
      <span className="mt-2 block"><strong>Plano de saúde, Funpresp e pensão:</strong> nesta estimativa, {config?.default_health_plan_mode === 'both' ? 'o plano conta na margem facultativa e na trava global' : config?.default_health_plan_mode === 'none' ? 'o plano não entra na conta' : 'o plano conta só na trava global'}. A contribuição normal da Funpresp é desconto obrigatório; a parte facultativa reduz a margem de empréstimo. Pensão judicial é desconto obrigatório; a voluntária também reduz a margem.</span>
      <span className="mt-2 block"><strong>Como usar:</strong> lance cada parcela com o tipo certo. Em “Personalizar Cálculo”, ajuste a base e classifique os descontos avulsos.</span>
      <span className="mt-2 block"><strong>Atenção:</strong> é uma estimativa. Cada órgão pode ter regra própria; confirme a margem no setor de pagamento. Passar do limite não apaga a dívida.</span>
      <span className="mt-2 block">Veja os arts. 2º e 5º da <a className="underline" href="https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14509.htm" target="_blank" rel="noreferrer">Lei nº 14.509/2022</a>.</span>
    </>
  );
};

export const buildPresetHelpContent = (
  presetId: PredefinedRubricId,
  headerInfo: { title: string; normBadge?: string },
  courtConfig: CourtConfig,
  state: CalculatorState
) => {
  const caps = resolveOrgCapabilities(courtConfig);
  const transport = presetId === 'indenizacao_transporte';
  const hasHelp = Boolean(headerInfo.normBadge) || transport;
  if (!hasHelp) return undefined;

  return {
    label: transport ? 'Informações sobre indenização de transporte' : `Informações sobre ${headerInfo.title}`,
    content: (
      <>
        <p className="font-semibold">{headerInfo.title}</p>
        {!transport && presetId !== 'diarias' && <p>{headerInfo.normBadge}</p>}
        {presetId === 'diarias' ? <DailiesHelp config={courtConfig} /> : presetId === 'decimo' ? (
          <>
            <span className="mt-2 block">A 1ª parcela é o adiantamento, sem IR e PSS. Na 2ª parcela, as retenções consideram a remuneração integral e o abatimento do adiantamento, sem PSS sobre FC/CJ.</span>
            <span className="mt-2 block">Use Personalizar cálculo para escolher a composição da remuneração ou informar os valores recebidos.</span>
          </>
        ) : presetId === 'gecc' && caps.gecc.normativeProfile === 'cjf' ? (
          <>
            <p>A GECC remunera a atuação eventual em atividades de curso ou concurso previstas na resolução. O pagamento depende de autorização e da apuração do órgão responsável.</p>
            <p>Adicione um lançamento por atividade e informe a formação e as horas remuneráveis apuradas pelo órgão. Em cursos híbridos, lance separadamente as partes síncrona e assíncrona. Para conteudoria e revisão, confira os limites de carga horária e a conversão por laudas indicados no campo.</p>
            <p>O valor da hora é o maior vencimento básico federal multiplicado pelo percentual do Anexo para a atividade e a formação. O resultado é multiplicado pelas horas remuneráveis. Em instrutoria simultânea, selecione o ajuste do valor da hora, salvo se o órgão tiver autorizado pagamento integral ou apurado as horas proporcionais.</p>
            <p>A estimativa usa o valor da hora da competência da folha selecionada. Para o pagamento, o órgão usa o valor vigente no mês de realização da atividade, conforme o art. 16, § 3º.</p>
            <p>Use Ajustar tributação em cada lançamento de anos anteriores para informar as competências para o RRA. Considere também as horas realizadas em outros órgãos para o limite anual. A GECC entra na base do imposto de renda e fica fora da base previdenciária e do teto remuneratório.</p>
            <p>Veja os arts. 16 a 18 e 25 e o Anexo na <a className="underline" href="https://www.cjf.jus.br/publico/biblioteca/Res%20835-2023.pdf" target="_blank" rel="noreferrer">Resolução CJF nº 835/2023</a>.</p>
          </>
        ) : presetId === 'gecc' && caps.gecc.normativeProfile === 'stm' ? (
          <>
            <span className="mt-2 block">A GECC retribui servidor que atua como instrutor ou em outras atividades de curso e concurso previstas na regulamentação. O pagamento depende de atividade elegível, designação, comprovação das horas e autorização da Administração.</span>
            <span className="mt-2 block">Na simulação, adicione um lançamento para cada atividade. Selecione a atividade e a formação, informe as horas realizadas e, quando a atividade permitir e houver atribuição, o percentual de planejamento. Você pode incluir vários lançamentos.</span>
            <span className="mt-2 block">O cálculo aplica o percentual por hora cadastrado para a combinação de atividade e formação ao maior vencimento básico da União configurado para a competência da folha; depois multiplica pelas horas remuneráveis. A hora-aula corresponde a 60 minutos. A competência da folha seleciona os parâmetros da simulação; o mês de realização não é solicitado e deve ser controlado pelo servidor.</span>
            <span className="mt-2 block">Use Ajustar tributação em cada lançamento de anos anteriores para informar as competências para o RRA. Considere também as horas de outros órgãos para o limite anual. A GECC integra a base do imposto de renda e fica fora da base previdenciária e do teto remuneratório.</span>
            <span className="mt-2 block">Fundamento: arts. 10, 11, 13 e 18 e anexos I e II do ATN STM nº 31/2011, com redação do ATN STM nº 37/2013. Consulte os <a className="underline" href="https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/7020-ATN-000031_29-12-2011_STM_1.pdf" target="_blank" rel="noreferrer">anexos e o texto consolidado</a> e o <a className="underline" href="https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/5712-ATN-000037_22-08-2013_STM.pdf" target="_blank" rel="noreferrer">ATN STM nº 37/2013</a>.</span>
          </>
        ) : presetId === 'gecc' && caps.gecc.normativeProfile === 'mpu' ? (
          <>
            <span className="mt-2 block">No MPU, a GECC retribui atividades eventuais de capacitação, seleção de estagiários e aplicação de TAF sobre o maior vencimento básico da Administração Pública Federal vigente na competência da folha (art. 20, § 4º, da Portaria PGR/MPU nº 652/2012 consolidada).</span>
            <span className="mt-2 block">Anexo III: instrutoria presencial e conteudoria a distância de 0,68% (ensino médio/técnico) a 1,54% (pós-doutorado) por hora; tutoria/material didático/desenho instrucional de 0,34% a 0,77% por hora. Instrutoria presencial admite até 30% de preparação/correção mediante autorização (art. 21, § 1º).</span>
            <span className="mt-2 block">Anexo IV (Portaria PGR/MPU nº 170/2024): inclui atividades de processo seletivo de estagiários com limites por certame (até 40 questões objetivas a 0,40% e 2 discursivas a 1,10%, equivalendo cada questão a 30 minutos no limite anual de 120h ordinárias e +120h excepcionais).</span>
            <span className="mt-2 block">Integra a base do IR (mensal ou RRA) e não se incorpora nem compõe base de PSS/INSS, Funpresp ou teto (art. 24). Consulte a <a className="underline" href="https://biblioteca.mpf.mp.br/server/api/core/bitstreams/63a8d424-0034-461e-ae4b-08923b62dd2c/content" target="_blank" rel="noreferrer">Portaria PGR/MPU nº 652/2012 consolidada</a> e a <a className="underline" href="https://biblioteca.mpf.mp.br/server/api/core/bitstreams/f96f1f02-9d73-4edf-b742-7290e6c562b9/content" target="_blank" rel="noreferrer">Portaria PGR/MPU nº 170/2024</a>.</span>
          </>
        ) : presetId === 'gecc' ? (
          <p className="mt-2">A GECC remunera atividades eventuais de curso ou concurso conforme o regulamento vigente para o órgão, integrando a base do IR sem incidência previdenciária.</p>
        ) : presetId === 'emprestimos' ? (
          <ConsignableMarginHelp config={courtConfig.consignableMargin} />
        ) : presetId === 'plano_saude' ? (
          caps.healthPlan.normativeProfile === 'mpu' ? (
            <>
              <span className="mt-2 block">Mensalidades por faixa etária vigentes a partir de 01/04/2026 conforme as Normas Complementares nº 47 e nº 49/2026 (<a className="underline" href="https://transparencia.mpf.mp.br/conteudo/diarios-e-boletins/boletim-de-servico-do-mpu-extras/2026/boletim-de-servico-do-mpu-extras_2026_04_1s.pdf/at_download/file" target="_blank" rel="noreferrer">Boletim de Serviço MPU de 08/04/2026</a>), acrescidas do Fundo Garantidor de Cobertura de R$ 9,00 mensais por titular.</span>
              <span className="mt-2 block">A consignação mensal limita a coparticipação pelo valor da remuneração líquida do titular, conforme o <a className="underline" href="https://planassiste.mpu.mp.br/o-plan-assiste/normas/normas-cpmplementares/Norma_Complementar_34_Compliada2026.pdf" target="_blank" rel="noreferrer">art. 8º da Norma Complementar nº 34/2023</a>. O limite bimestral é individual e segue o mês do atendimento. A tabela de contribuições e o Fundo Garantidor são cobrados separadamente.</span>
              <span className="mt-2 block">O desconto do plano reduz o líquido a receber e não deduz da base mensal de IRRF, PSS, INSS nem Funpresp.</span>
            </>
          ) : caps.healthPlan.normativeProfile === 'stm' ? (
            <>
              <span className="mt-2 block">Contribuição mensal per capita do PLAS/JMU nas modalidades Plano Básico e Plano Superior (adesão individual ao Plano Superior), conforme a Resolução STM nº 334/2023 e os Atos Deliberativos nº 153/2026 (vigência 05/2026) e nº 159/2026 (vigência 10/2026, dependentes especiais), disponíveis em <a className="underline" href="https://plasjmu.com.br/regulamentos/" target="_blank" rel="noreferrer">plasjmu.com.br/regulamentos</a>.</span>
              <span className="mt-2 block">Soma-se a Reserva Financeira de R$ 27,77 mensais por beneficiário inscrito (Ato Deliberativo nº 151/2026). A coparticipação ambulatorial (20%, com isenções específicas) é consignada em parcelas limitadas a 10% da remuneração líquida do titular (Ato Deliberativo nº 142/2026).</span>
              <span className="mt-2 block">O desconto do plano reduz o líquido a receber e não deduz da base mensal de IRRF, PSS, INSS nem Funpresp.</span>
            </>
          ) : (
            <p className="mt-2">Apuração mensal por faixa etária, dependentes, beneficiários especiais, fundo garantidor e teto em folha conforme regulamento vigente do órgão.</p>
          )
        ) : presetId === 'auxilio_moradia' ? (
          caps.housingAllowance.normativeProfile === 'mpu' ? (
            <>
              <span className="mt-2 block">Ressarcimento de despesas comprovadas com aluguel ou hospedagem para ocupante de cargo em comissão elegível (CC-4 a CC-7 e CNE) deslocado da localidade de domicílio, até o limite mensal de 25% do valor integral do cargo (arts. 60-A a 60-E da Lei nº 8.112/1990 e Portaria PGR/MPU nº 653/2013).</span>
              <span className="mt-2 block">No regime híbrido (<a className="underline" href="https://basedeconhecimento.cgu.gov.br/bitstreams/af94fdb5-2a24-4426-abab-78135f985574/download" target="_blank" rel="noreferrer">Portaria PGR/MPU nº 7/2025, Anexo I</a>), o teto é proporcional: dias presenciais × (25% do valor integral do cargo) ÷ dias úteis no mês, sempre limitado ao valor da nota fiscal de hospedagem ou recibo.</span>
              <span className="mt-2 block">Verba indenizatória isenta de IR, sem contribuição previdenciária (PSS/INSS/Funpresp) e excluída do teto remuneratório constitucional.</span>
            </>
          ) : (
            <p className="mt-2">Ressarcimento de despesa comprovada de moradia nos termos dos arts. 60-A a 60-E da Lei nº 8.112/1990 e regulamento do órgão.</p>
          )
        ) : presetId === 'auxilio_natalidade' ? (
          caps.birthAllowance.normativeProfile === 'cjf' ? (
            <>
              <span className="mt-2 block">O auxílio-natalidade é devido ao(à) servidor(a) ativo(a) ou inativo(a) por motivo de nascimento ou de adoção de filho, em quantia equivalente ao menor vencimento do serviço público, inclusive no caso de natimorto (art. 5º da Resolução CJF nº 2, de 20 de fevereiro de 2008, com redação dada pela Resolução CJF nº 542, de 2 de maio de 2019).</span>
              <span className="mt-2 block">No caso de parto múltiplo ou de adoção de mais de uma criança, o valor é acrescido de 50% por filho excedente (100% pelo 1º e +50% para cada adicional — art. 5º, § 1º). O valor oficial segue a vigência na data do evento; esta simulação utiliza a competência selecionada na folha.</span>
              <span className="mt-2 block">Verba isenta de Imposto de Renda, sem contribuição previdenciária (PSS/Funpresp) e excluída do teto remuneratório constitucional.</span>
              {renderBirthAllowanceReferences(courtConfig)}
              {state.commissionProfile && (
                <span className="mt-2 block">Cargo em comissão sem vínculo efetivo: o art. 185 da Lei nº 8.112/1990 e a regulamentação aplicável restringem o direito a titular de cargo efetivo; cálculo mantido apenas para simulação.</span>
              )}
            </>
          ) : caps.birthAllowance.normativeProfile === 'stm' ? (
            <>
              <span className="mt-2 block">O auxílio-natalidade é devido à servidora ativa titular de cargo efetivo ou à servidora aposentada em cargo efetivo por motivo de nascimento de filho(a), inclusive natimorto, ou adoção, em quantia equivalente ao menor vencimento do serviço público (art. 17 do Ato Normativo STM nº 613/2023).</span>
              <span className="mt-2 block">No caso de parto ou adoção múltipla, o valor é acrescido de 50% por nascituro excedente (100% pelo 1º e +50% para cada adicional). O valor oficial é o vigente na data de nascimento ou adoção (§ 1º); esta simulação utiliza a competência selecionada na folha.</span>
              <span className="mt-2 block">Caso a parturiente ou adotante não seja servidora pública federal, distrital, estadual ou municipal, o auxílio será pago ao genitor ou adotante titular de cargo efetivo ou aposentado em cargo efetivo (§ 3º). No caso de adoção monoparental, é devido ao adotante (§ 4º).</span>
              <span className="mt-2 block">Documentos imprescindíveis (art. 18): certidão de nascimento, termo de guarda ou sentença de adoção, declaração de que a parturiente não é servidora pública (quando aplicável) e atestado médico no caso de natimorto.</span>
              <span className="mt-2 block">Verba isenta de Imposto de Renda, sem contribuição previdenciária (PSS/Funpresp) e excluída do teto remuneratório constitucional.</span>
              {renderBirthAllowanceReferences(courtConfig)}
              {state.commissionProfile && (
                <span className="mt-2 block">Cargo em comissão sem vínculo efetivo: o art. 17 do Ato Normativo STM nº 613/2023 (e art. 185 da Lei nº 8.112/1990) restringe o direito a titular de cargo efetivo; cálculo mantido apenas para simulação.</span>
              )}
            </>
          ) : (
            <>
              <p className="mt-2">O auxílio-natalidade corresponde ao menor vencimento do serviço público, com acréscimo de 50% por nascituro excedente em parto ou adoção múltipla, isento de IR, sem PSS/Funpresp e fora do teto (art. 196 da Lei nº 8.112/1990).</p>
              <p className="mt-2">O valor oficial segue a data de nascimento ou adoção; esta simulação utiliza a competência selecionada na folha.</p>
              {renderBirthAllowanceReferences(courtConfig)}
              {state.commissionProfile && (
                <p className="mt-2">Cargo em comissão sem vínculo efetivo: o benefício legalmente é devido a titular de cargo efetivo; cálculo mantido apenas para simulação.</p>
              )}
            </>
          )
        ) : presetId === 'ferias' ? (
          <>
            <span className="mt-2 block">O adicional de 1/3 de férias corresponde a um terço da remuneração de referência do servidor no período de usufruto (art. 7º, XVII, da CF/88 c/c art. 76 da Lei nº 8.112/1990).</span>
            <span className="mt-2 block">Use Personalizar cálculo para escolher a composição, informar um valor manual ou ajustar o desconto por recebimento anterior.</span>
          </>
        ) : presetId === 'gratificacao' ? (
          caps.specificGratification.normativeProfile === 'mpu' ? (
            <>
              <span className="mt-2 block">A GAS de segurança institucional, a Gratificação de Perícia e a Gratificação de Projeto correspondem a {formatSpecificGratificationRate('gas', courtConfig)} do vencimento básico (arts. 16 e 17, § 1º, da Lei nº 13.316/2016).</span>
              {caps.specificGratification.options.includes('gas_pesquisa') && (
                <span className="mt-2 block"><strong>GAS – Pesquisa e análise:</strong> {formatSpecificGratificationRate('gas_pesquisa', courtConfig)} do vencimento básico para quem tem designação formal para atuar em unidade de pesquisa e análise de informações (art. 17, § 2º). No CNMP, confira o enquadramento no ato de concessão.</span>
              )}
              <span className="mt-2 block"><strong>Requisitos e limites:</strong> a GAS de segurança exige 40h anuais de capacitação (sem cômputo para o AQ; Portarias PGR/MPU nº 61/2016 e nº 64/2026); a Gratificação de Projeto observa o teto de 365 dias corridos por servidor, inclusive na modalidade mensal de TI (Portarias PGR/MPU nº 346/2025, art. 12, § 1º, e nº 47/2026, art. 12-A, § 4º).</span>
              <span className="mt-2 block"><strong>Vedação legal (art. 16, § 3º):</strong> Perícia e Projeto não são cumuláveis entre si nem com horas extras.</span>
              <span className="mt-2 block">Use Personalizar cálculo para conferir a composição da base e os ajustes aplicados.</span>
            </>
          ) : (
            <>
              <span className="mt-2 block">A GAE e a GAS correspondem a {formatSpecificGratificationRate('gas', courtConfig)} do vencimento básico, conforme os arts. 16, § 1º, e 17, § 1º, da Lei nº 11.416/2006.</span>
              <span className="mt-2 block"><strong>Vedação legal (Lei nº 11.416/2006, art. 16, § 2º):</strong> é vedada a percepção da GAE pelo servidor designado para o exercício de função comissionada (FC) ou nomeado para cargo em comissão (CJ).</span>
              <span className="mt-2 block"><strong>Vedação legal (Lei nº 11.416/2006, art. 17, § 2º — Lei nº 15.285/2025):</strong> é vedada a percepção da GAS pelo servidor designado para o exercício de função comissionada (FC) ou nomeado para cargo em comissão (CJ), salvo aqueles que estejam exercendo atribuições de segurança institucional e com lotação nas unidades de segurança do Poder Judiciário.</span>
              <span className="mt-2 block">Use Personalizar cálculo para conferir a composição da base e os ajustes aplicados.</span>
            </>
          )
        ) : presetId === 'hora_extra' ? (
          <>
            <p className="mt-2">O serviço extraordinário é remunerado com acréscimo de 50% em relação à hora normal de trabalho, ou de 100% quando prestado em domingos, feriados e dias não úteis, apurado pelo divisor correspondente à jornada semanal (art. 73 da Lei nº 8.112/1990; {caps.overtime.helpNormReference}).</p>
            {courtConfig?.nightShift?.enabled && courtConfig.nightShift.applyToOvertime && (
              <>
                <p className="mt-2">Para horas extras prestadas em horário noturno (22h às 5h), cada hora é computada como 52 minutos e 30 segundos (consideradas as frações) e o acréscimo noturno de 25% incide sobre o valor da hora extraordinária de 50% ou 100% (art. 75, caput e parágrafo único, da Lei nº 8.112/1990{caps.overtime.nightOvertimeNormReference === 'art. 75 da Lei nº 8.112/1990' ? '' : `; ${caps.overtime.nightOvertimeNormReference}`}).</p>
                {courtConfig.nightShift.blockForCommissioned && (
                  <p className="mt-2">Não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada, mantendo-se apenas as horas extras diurnas.</p>
                )}
              </>
            )}
            <p className="mt-2">Use Personalizar cálculo para ajustar a jornada, o divisor mensal e a composição da base remuneratória. A parcela integra a base do Imposto de Renda e não sofre incidência de PSS.</p>
          </>
        ) : presetId === 'substituicao' ? (
          <>
            <span className="mt-2 block">Para cada função, informe a quantidade, adicione períodos ou marque dias avulsos no calendário. Períodos podem atravessar meses e incluem o primeiro e o último dia. Consulte Ver detalhamento do cálculo para conferir os dias e a tabela aplicada a cada mês.</span>
            {caps.career.normativeProfile === 'mpu' && (
              <span className="mt-2 block">No MPU (Portaria PGR/MPU nº 32/2019, arts. 12 e 13), durante os primeiros 30 dias ininterruptos o substituto acumula as atribuições e recebe a retribuição mais vantajosa proporcional aos dias; após 30 dias, passa ao exercício exclusivo da função substituída.</span>
            )}
          </>
        ) : presetId === 'adicional_noturno' ? (
          caps.nightShiftHelp.normProfile === 'cjf' ? (
            <>
              <p className="mt-2">O serviço noturno, prestado em horário compreendido entre 22 horas de um dia e 5 horas do dia seguinte, terá o valor-hora acrescido de 25%, computando-se cada hora como 52 minutos e 30 segundos, consideradas as frações de hora (art. 75 da Lei nº 8.112/1990 e art. 51, caput e § 1º, da Resolução CJF nº 4/2008).</p>
              <p className="mt-2">Os servidores que trabalham em sistema de revezamento também têm direito ao adicional (art. 51, § 3º). Em se tratando de serviço extraordinário noturno, o acréscimo de 25% incide sobre a hora extra de 50% ou 100% diretamente no card de Horas Extras (art. 51, § 2º, e art. 75, parágrafo único, da Lei nº 8.112/1990).</p>
              <p className="mt-2">Não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada (art. 52 da Resolução CJF nº 4/2008).</p>
              <p className="mt-2">Use Personalizar cálculo para ajustar o divisor mensal e a composição da base remuneratória. A parcela integra a base do Imposto de Renda e não sofre incidência de PSS.</p>
            </>
          ) : caps.nightShiftHelp.normProfile === 'stm' ? (
            <>
              <p className="mt-2">O trabalho exercido durante o período da noite (22 horas de um dia às 5 horas do dia seguinte) será remunerado pelo adicional noturno de 25% sobre o valor-hora, computando-se cada hora como 52 minutos e 30 segundos, consideradas as frações de hora (art. 75 da Lei nº 8.112/1990 e art. 10 do Ato Normativo STM nº 683/2023, com redação dada pelo Ato Normativo nº 737/2024).</p>
              <p className="mt-2">Em se tratando de serviço extraordinário noturno, o acréscimo de 25% incide sobre a hora extra de 50% ou 100% diretamente no card de Horas Extras (art. 75, parágrafo único, da Lei nº 8.112/1990). Na JMU não há vedação expressa ao pagamento para ocupantes de FC ou CJ.</p>
              <p className="mt-2">Use Personalizar cálculo para ajustar o divisor mensal e a composição da base remuneratória. A parcela integra a base do Imposto de Renda e não sofre incidência de PSS.</p>
            </>
          ) : caps.nightShiftHelp.normProfile === 'mpu' ? (
            <>
              <p className="mt-2">O serviço noturno, prestado entre 22 horas de um dia e 5 horas do dia seguinte, tem o valor-hora acrescido de 25%, computando-se cada hora como 52 minutos e 30 segundos, consideradas as frações de hora (art. 75 da Lei nº 8.112/1990). Em serviço extraordinário noturno, o acréscimo de 25% incide sobre a hora extra de 50% ou 100% no card de Horas Extras (art. 75, parágrafo único).</p>
              <p className="mt-2">O divisor mensal segue a jornada da Portaria PGR/MPU nº 78/2019: 200h (40h semanais, regra geral), 150h (30h semanais, demais carreiras da saúde) ou 100h (20h semanais, médicos).</p>
              <p className="mt-2">Ocupantes de cargo em comissão (CC/CNE) ou função de confiança (FC) submetem-se ao regime de integral dedicação ao serviço (art. 19, § 1º, da Lei nº 8.112/1990); confira o cabimento administrativo na unidade.</p>
              <p className="mt-2">Use Personalizar cálculo para ajustar o divisor mensal e a composição da base remuneratória. A parcela integra a base do Imposto de Renda e não sofre incidência de PSS.</p>
            </>
          ) : (
            <p className="mt-2">O serviço noturno entre 22h e 5h é remunerado com acréscimo de 25% e hora reduzida de 52m30s (art. 75 da Lei nº 8.112/1990), integrando a base do Imposto de Renda sem incidência de PSS.</p>
          )
        ) : null}
        {presetId === 'penosidade' && (
          <>
            <p>O Adicional de Atividade Penosa corresponde a 20% sobre o vencimento básico mensal, devido aos servidores em exercício em zonas de fronteira ou em localidades de difícil provimento reconhecidas pelo CJF (arts. 61, IV, e 71 da Lei nº 8.112/1990; Resolução CNJ nº 557, de 30/04/2024; Resoluções CJF nº 953 e nº 954, de 20 de maio de 2025).</p>
            <p>Para servidor efetivo, a base é o vencimento básico do cargo efetivo em Dados básicos. Por analogia à regra de insalubridade prevista no art. 37, § 2º, da Resolução CJF nº 4/2008 (que referencia o vencimento básico da classe &quot;C&quot;, padrão 15, do cargo de Analista Judiciário — correspondendo atualmente ao padrão C13), aplica-se essa referência C13 aos comissionados sem vínculo efetivo e como teto da base de origem aos requisitados de fora do PJU.</p>
            <p>Nos termos do art. 4º da Resolução CJF nº 954/2025, o adicional não se incorpora aos proventos de aposentadoria ou disponibilidade e não serve de base de cálculo para a contribuição previdenciária (PSS). Integra a base mensal do Imposto de Renda e permite inclusão opcional na Funpresp.</p>
            {usesCjfOccupationalRule(courtConfig) && state.commissionProfile?.kind === 'exclusive_cj' && (
              <p>O INSS é apurado na base mensal do cargo em comissão.</p>
            )}
          </>
        )}
        {presetId === 'periculosidade' && (
          <>
            {caps.occupationalPay.dangerPayNormativeProfile === 'cjf' ? (
              <>
                <p>O adicional corresponde a 10% sobre o vencimento básico do cargo efetivo em Dados básicos (art. 12, II e § 3º, da Lei nº 8.270/1991).</p>
                <p>Na CJF, a concessão depende do exercício e de laudo pericial e ato pertinentes, cessando ou podendo ser revista quando mudarem os riscos ou as condições de trabalho (Resolução CJF nº 4/2008).</p>
                <p>Insalubridade e periculosidade não podem ser acumuladas na mesma competência: se houver direito a ambas, lance somente o adicional escolhido (art. 68, §§ 1º e 2º, da Lei nº 8.112/1990). O adicional não se incorpora aos proventos de aposentadoria.</p>
              </>
            ) : caps.occupationalPay.dangerPayNormativeProfile === 'mpu' ? (
              <>
                <p>O adicional é calculado sobre o vencimento básico do cargo efetivo (art. 12, II e § 3º, da Lei nº 8.270/1991), mediante laudo técnico pericial e ato de concessão.</p>
                <p>Se houver direito a insalubridade e periculosidade, escolha uma delas (art. 68, § 1º, da Lei nº 8.112/1990). Outras combinações na mesma competência exigem conferência do ato de concessão. O adicional entra na apuração do teto remuneratório (Resolução CNMP nº 10/2006, art. 4º).</p>
              </>
            ) : (
              <>
                <p>Se houver direito a Insalubridade e Periculosidade na mesma competência, lance somente o adicional escolhido (art. 68, §§ 1º e 2º, da Lei nº 8.112/1990).</p>
                <p>A base é o vencimento do cargo efetivo em Dados básicos (10%, art. 12, II e § 3º, da Lei nº 8.270/1991).</p>
              </>
            )}
            {caps.specificGratification.options.some(option => option === 'gae' || option === 'gas') && (
              <p>{caps.occupationalPay.gasCumulationUnsettledOrgan ? `Com a GAS, a soma pode ser negada: o CJF já a vedou, mas não encontramos norma do ${caps.occupationalPay.gasCumulationUnsettledOrgan}. Com a GAE, também pode ser negada.` : caps.specificGratification.options.includes('gae') ? 'Quem recebe GAS não acumula a periculosidade, segundo decisões do CJF e norma do STJ. Com a GAE, a soma pode ser negada.' : 'Com a GAS, a soma pode ser negada.'} O card avisa e não bloqueia o cálculo.</p>
            )}
            <p>A apuração usa IR mensal e fica fora do PSS na ausência de opção de inclusão.</p>
          </>
        )}
        {presetId === 'insalubridade' && (
          <>
            {usesCjfOccupationalRule(courtConfig) ? (
              <>
                <p>Informe o grau ou a modalidade de Raios X/substâncias radioativas reconhecida em laudo e ato de concessão. Os percentuais são 5%, 10% ou 20% para os graus mínimo, médio ou máximo; para Raios X ou substâncias radioativas, 10%.</p>
                <p>A base é o vencimento básico do cargo efetivo, mesmo durante FC/CJ. Para requisitado, considera-se o vencimento básico do cargo ou emprego de origem{caps.occupationalPay.externalBaseWithoutLimit ? ', sem limite' : ', limitado ao vencimento básico de referência do Analista Judiciário C13'}; para ocupante exclusivamente de cargo em comissão, usa-se {caps.occupationalPay.externalBaseWithoutLimit ? 'o vencimento básico do Analista Judiciário C13' : 'essa referência C13'}.</p>
                <p>A concessão depende do exercício e de laudo pericial e ato pertinentes. A parcela cessa ou pode ser revista quando mudarem os riscos ou as condições de trabalho. Insalubridade e periculosidade não podem ser acumuladas: se houver direito a ambas, escolha uma. A insalubridade não se incorpora aos proventos de aposentadoria.</p>
              </>
            ) : caps.occupationalPay.ionizingRadiationEnabled ? (
              <>
                <p>Informe a modalidade reconhecida em laudo técnico e ato de concessão. O cálculo usa o percentual da competência sobre o vencimento básico do cargo efetivo (art. 12 da Lei nº 8.270/1991 e Decreto nº 877/1993).</p>
                <p>Se houver direito a insalubridade e periculosidade, escolha uma delas (art. 68, § 1º, da Lei nº 8.112/1990). Combinações com irradiação ionizante ou raios X exigem conferência do ato de concessão. A parcela entra na apuração do teto remuneratório (Resolução CNMP nº 10/2006, art. 4º).</p>
              </>
            ) : (
              <p>Se também tiver direito à periculosidade, lance só o adicional escolhido.</p>
            )}
            <p>A parcela fica fora do PSS.</p>
            {usesCjfOccupationalRule(courtConfig) && state.commissionProfile?.kind === 'exclusive_cj' && (
              <p>O INSS é apurado na base mensal do cargo em comissão.</p>
            )}
          </>
        )}
        {transport && (
          <>
            <span className="mt-2 block">{headerInfo.normBadge || 'Não há norma cadastrada e vigente para esta competência.'}</span>
            <span className="mt-2 block">{courtConfig.transportIndemnity?.info}</span>
            <span className="mt-2 block">{caps.transportIndemnity.eligibilityHelpText}</span>
            <span className="mt-2 block">O pagamento depende de comprovação e atestação; este valor é uma simulação.</span>
          </>
        )}
        <HelpContentLinks {...getPresetContentLinks(presetId, caps.specificGratification.normativeProfile)} />
      </>
    ),
  };
};
