import React from 'react';
import { getGuideBySlug, getTableBySlug } from '../../content/registry';

export type GuideSlug =
  | 'como-e-calculado-salario-pju'
  | 'contribuicao-previdenciaria-pss-funpresp'
  | 'ferias-e-decimo-terceiro-servidor-publico'
  | 'imposto-de-renda-servidor-publico'
  | 'teto-constitucional-abate-teto';

export type TableSlug = 'irrf' | 'pss' | 'pju' | 'mpu';

export interface ContentLinkSelection {
  guides?: GuideSlug[];
  tables?: TableSlug[];
}

export function getPresetContentLinks(
  presetId: string,
  specificGratificationProfile?: string
): ContentLinkSelection {
  switch (presetId) {
    case 'ferias':
      return {
        guides: ['ferias-e-decimo-terceiro-servidor-publico', 'imposto-de-renda-servidor-publico'],
        tables: ['irrf'],
      };
    case 'decimo':
      return {
        guides: ['ferias-e-decimo-terceiro-servidor-publico', 'imposto-de-renda-servidor-publico'],
        tables: ['irrf', 'pss'],
      };
    case 'gratificacao':
      return specificGratificationProfile === 'mpu'
        ? { tables: ['mpu'] }
        : { guides: ['como-e-calculado-salario-pju'], tables: ['pju'] };
    case 'abono':
      return {
        guides: ['contribuicao-previdenciaria-pss-funpresp'],
        tables: ['pss'],
      };
    case 'pensao':
    case 'hora_extra':
    case 'adicional_noturno':
    case 'substituicao':
    case 'gecc':
    case 'insalubridade':
    case 'periculosidade':
    case 'penosidade':
      return {
        guides: ['imposto-de-renda-servidor-publico'],
        tables: ['irrf'],
      };
    case 'diarias':
    case 'indenizacao_transporte':
    case 'auxilio_natalidade':
    case 'auxilio_moradia':
      return {
        guides: ['imposto-de-renda-servidor-publico', 'teto-constitucional-abate-teto'],
      };
    case 'plano_saude':
      return {
        guides: ['imposto-de-renda-servidor-publico'],
      };
    default:
      return {};
  }
}

export function HelpContentLinks({ guides = [], tables = [] }: ContentLinkSelection) {
  const resolvedGuides = guides
    .map((slug) => getGuideBySlug(slug))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  const resolvedTables = tables
    .map((slug) => getTableBySlug(slug))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  if (resolvedGuides.length === 0 && resolvedTables.length === 0) {
    return null;
  }

  return (
    <div className="mt-2.5 border-t border-brand-blue/15 pt-2.5 dark:border-brand-sky/20">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-xs">
        <span className="font-semibold text-brand-ink dark:text-neutral-100">
          Guias e tabelas relacionadas:
        </span>
        {resolvedGuides.map((guide) => (
          <a
            key={guide.slug}
            href={`/guias/${guide.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand-blue underline decoration-brand-blue/40 hover:decoration-brand-blue dark:text-brand-sky dark:decoration-brand-sky/40 dark:hover:decoration-brand-sky"
          >
            Guia: {guide.shortTitle}
          </a>
        ))}
        {resolvedTables.map((table) => (
          <a
            key={table.slug}
            href={`/tabelas/${table.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand-blue underline decoration-brand-blue/40 hover:decoration-brand-blue dark:text-brand-sky dark:decoration-brand-sky/40 dark:hover:decoration-brand-sky"
          >
            Tabela: {table.shortTitle}
          </a>
        ))}
      </p>
    </div>
  );
}
