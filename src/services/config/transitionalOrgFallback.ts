import type { OrgConfig } from './types';

/**
 * Fallback técnico transitório para órgãos federais antes da aplicação das migrations
 * no banco remoto. Segue a estrutura canônica da Resolução CJF Nº 340/2015 e JMU.
 */
export function getTransitionalOrgFallback(orgSlug: string): OrgConfig | null {
  if (orgSlug === 'cjf' || orgSlug.startsWith('trf')) {
    const orgName = orgSlug === 'cjf'
      ? 'Justiça Federal (CJF e TRFs)'
      : `Tribunal Regional Federal da ${orgSlug.replace('trf', '')}ª Região`;

    return {
      org_slug: orgSlug,
      org_name: orgName,
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'active',
      short_name: orgSlug === 'cjf' ? 'CJF / TRFs' : orgSlug.toUpperCase(),
      description: 'Simulador completo para servidores do CJF e TRFs',
      display_order: 20,
      configuration: {
        dailies_rules: {
          rates: {},
          embarkation_additional: {
            completo: 645.46,
            metade: 322.73,
          },
          embarkation_label: 'Adicional de transporte',
          embarkation_description: 'Resolução CJF nº 340/2015 (art. 17): adicional de transporte para cobrir despesas de deslocamento de 80% sobre a diária básica de Analista Judiciário (equivalente a 44% da diária de Ministro do STF) para percurso completo e metade (22%) para apenas ida ou volta.',
          normative_info: {
            general_rule_label: 'Resolução CNJ Nº 73/2009',
            branch_rule_label: 'Resolução CJF Nº 340/2015',
            notes: [
              'Regulamentado pela Resolução CJF Nº 340/2015 e Resolução CNJ Nº 73/2009',
              'Valores unitários vinculados à diária de Ministro do STF',
              'Adicional de transporte de 80% sobre a diária de Analista Judiciário para cobrir despesas de deslocamento (art. 17 da Res. CJF 340/2015)',
              'Equipe de trabalho: diária correspondente ao maior valor da diária entre os membros da equipe (art. 10, § 1º da Res. CJF 340/2015 c/c art. 6º, § 2º da Res. CNJ 73/2009)',
              'Acompanhamento de magistrado em tempo integral e mesma hospedagem: diária a 90% da autoridade assistida (art. 6º, § 5º da Res. CNJ 73/2009)',
            ],
          },
          derived_from_minister: {
            enabled: true,
            minister_per_diem: 1466.95,
            rates_percentages: {
              desembargador: 0.95,
              juiz: 0.9025,
              juiz_titular: 0.9025,
              juiz_substituto: 0.9025,
              cj4: 0.55,
              cj3: 0.55,
              cj2: 0.55,
              cj1: 0.55,
              cj: 0.55,
              analista: 0.55,
              tecnico: 0.45,
              auxiliar: 0.45,
            },
            embarkation_percentage_full: 0.44,
            embarkation_percentage_half: 0.22,
            assistance_percentage: 0.80,
            full_time_accompaniment_percentage: 0.90,
          },
          external_gloss: {
            hospedagem: 0.50,
            alimentacao: 0.25,
            transporte: 0.25,
          },
          ldo_cap: {
            enabled: true,
            per_diem_limit: 1153.37,
          },
          discount_rules: {
            food_divisor: 22,
            transport_divisor: 22,
            exclude_weekends_and_holidays: true,
            holidays: [],
            return_day_half_diem_business_day: true,
            return_day_half_discount_business_day: true,
          },
        },
        payroll_rules: {
          gaj_rate: 1.40,
          specific_gratification_rate: 0.35,
          vr_rate_on_cj1: 0.05,
          month_day_divisor: 30,
          overtime_month_hours: 200,
          transport_workdays: 22,
          transport_discount_rate: 0.06,
          irrf_top_rate: 0.275,
        },
        transport_indemnity: {
          enabled: true,
          competenceMode: 'previous_month',
          divisor: 20,
          versions: [
            {
              validFrom: '2025-01-01',
              validTo: '2025-12-31',
              fullAmount: 2289.21,
              divisor: 20,
              incidences: { ir: false, pss: false, funpresp: false },
              publicationDate: '2025-02-13',
              financialEffectsFrom: '2025-01-01',
              normativeLabel: 'Res. CJF nº 4/2008 • Portaria nº 43/2025',
              reference: 'Portaria CJF nº 43, de 22/01/2025 (DOU 13/02/2025, Seção 1, p. 119), com efeitos financeiros a partir de 01/01/2025',
            },
            {
              validFrom: '2026-01-01',
              validTo: null,
              fullAmount: 2391.30,
              divisor: 20,
              incidences: { ir: false, pss: false, funpresp: false },
              publicationDate: '2026-04-08',
              financialEffectsFrom: '2026-01-01',
              normativeLabel: 'Res. CJF nº 4/2008 • Portaria nº 182/2026',
              reference: 'Portaria CJF nº 182, de 06/04/2026 (DOU 08/04/2026, Seção 1, p. 177), com efeitos financeiros a partir de 01/01/2026',
            },
          ],
          normativeLabel: 'Res. CJF nº 4/2008 • Portaria nº 182/2026',
          info: 'Ressarcimento das despesas com veículo particular utilizado em serviço externo pelo Analista Judiciário, Área Judiciária, especialidade Oficial de Justiça Avaliador Federal. O pagamento é realizado no mês seguinte ao da execução do serviço, integral a partir de 20 dias e proporcional (1/20 por dia) abaixo desse número.',
          notes: [
            'O pagamento é realizado no mês seguinte ao da execução do serviço externo (art. 56 da Resolução CJF nº 4/2008). Os dias informados referem-se ao mês de serviço.',
            'São devidos 20 dias para o valor integral, ou 1/20 por dia de efetiva realização de serviço externo quando inferior a 20 dias (art. 55, caput e § 1º).',
            'Considere apenas dias de efetivo serviço externo, excluindo férias, licenças e demais afastamentos, ainda que considerados em lei como de efetivo exercício (art. 56, parágrafo único).',
            'Não computar os dias que servirem de base para o cálculo de diárias (art. 55, § 2º). A existência de diárias no mês não exclui automaticamente a indenização dos demais dias elegíveis.',
            'É vedada a concessão de suprimento de fundos para tal finalidade, bem como a utilização de veículo oficial (art. 57).',
            'A prestação dos serviços deve ser atestada pelo titular da unidade (art. 56); este cálculo constitui uma simulação.',
            'Valor integral: R$ 2.391,30 (20 dias), fixado pela Portaria CJF nº 182/2026, publicada no DOU em 08/04/2026, com efeitos financeiros desde 01/01/2026. Em 2025, o valor integral era R$ 2.289,21, conforme Portaria CJF nº 43/2025.',
            'Não incidem IR (Decreto nº 9.580/2018, art. 35, I, \'e\'), PSS (Lei nº 10.887/2004, art. 4º, § 1º, III) nem contribuição Funpresp-Jud, nem há desconto sobre auxílio-alimentação.',
          ],
          incidences: { ir: false, pss: false, funpresp: false },
        },
        gaacta_rules: {
          enabled: true,
          versions: [
            {
              validFrom: '2026-06',
              validTo: null,
              percentage: 0.15,
              reference: 'Resolução STM nº 397/2026 / JF (CJ-1 a CJ-4); efeitos a partir de 01/06/2026',
            },
          ],
        },
      },
    };
  }

  if (orgSlug === 'jmu' || orgSlug === 'stm') {
    return {
      org_slug: orgSlug,
      org_name: 'Justiça Militar da União (JMU)',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'active',
      short_name: 'JMU',
      description: 'Simulador completo para servidores da Justiça Militar da União (STM e Auditorias)',
      display_order: 10,
      configuration: {
        gaacta_rules: {
          enabled: true,
          versions: [
            {
              validFrom: '2026-06',
              validTo: null,
              percentage: 0.15,
              reference: 'Resolução STM nº 397/2026; efeitos financeiros a partir de 01/06/2026',
            },
          ],
        },
      },
    };
  }

  return null;
}
