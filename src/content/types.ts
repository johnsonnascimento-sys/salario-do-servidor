import type { CalculatorState } from '../types/calculatorState';

export type ContentCategory =
  | 'impostos'
  | 'previdencia'
  | 'carreiras'
  | 'remuneracao'
  | 'beneficios';

export const CONTENT_CATEGORY_LABELS: Record<ContentCategory, string> = {
  impostos: 'Impostos',
  previdencia: 'Previdência',
  carreiras: 'Carreiras',
  remuneracao: 'Remuneração',
  beneficios: 'Benefícios',
};

export interface LegalReference {
  act: string;
  provision?: string;
  summary: string;
  url?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface LiveExampleScenario {
  title: string;
  subtitle: string;
  orgSlug: string;
  stateOverrides: Partial<CalculatorState>;
  ctaLabel?: string;
  ctaTo?: string;
}

export type ContentBlock =
  | { type: 'heading'; level: 2 | 3; id: string; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'callout'; tone: 'info' | 'warning' | 'tip'; title: string; text: string }
  | { type: 'live_tax_table'; table: 'irrf' | 'pss'; title?: string; caption?: string }
  | { type: 'live_career_table'; powerName: string; title?: string; caption?: string; defaultCargo?: string }
  | { type: 'live_calculated_example'; scenario: LiveExampleScenario }
  | { type: 'legal_basis'; title?: string }
  | { type: 'faq'; title?: string }
  | { type: 'simulator_cta'; title: string; description: string; orgSlug?: string; buttonLabel: string; shortcutsLabel?: string; shortcuts?: Array<{ label: string; to: string }> };

export interface BaseContentEntry {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  category: ContentCategory;
  readingTimeMinutes: number;
  updatedAt: string;
  configKeys: string[];
  legalBasis: LegalReference[];
  faq: FaqItem[];
  relatedGuides?: string[];
  relatedTables?: string[];
  blocks: ContentBlock[];
}

export interface GuideEntry extends BaseContentEntry {
  kind: 'guide';
}

export interface TableEntry extends BaseContentEntry {
  kind: 'table';
}
