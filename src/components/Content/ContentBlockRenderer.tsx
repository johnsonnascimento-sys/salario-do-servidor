import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Calculator, HelpCircle, Info, Lightbulb, Scale } from 'lucide-react';
import type { ContentBlock, FaqItem, LegalReference } from '../../content/types';
import { LiveTaxTableBlock } from './LiveTaxTableBlock';
import { LiveCareerTableBlock } from './LiveCareerTableBlock';
import { LiveCalculatedExampleBlock } from './LiveCalculatedExampleBlock';

interface ContentBlockRendererProps {
  blocks: ContentBlock[];
  legalBasis: LegalReference[];
  faq: FaqItem[];
}

const CALLOUT_STYLES = {
  info: {
    container: 'border-info-200 bg-info-50 text-info-900 dark:border-info-800/60 dark:bg-info-950/30 dark:text-info-100',
    icon: Info,
    iconColor: 'text-info-600 dark:text-info-400',
  },
  warning: {
    container: 'border-warning-200 bg-warning-50 text-warning-900 dark:border-warning-800/60 dark:bg-warning-950/30 dark:text-warning-100',
    icon: AlertTriangle,
    iconColor: 'text-warning-600 dark:text-warning-400',
  },
  tip: {
    container: 'border-primary-200 bg-primary-50 text-primary-900 dark:border-primary-800/60 dark:bg-primary-950/30 dark:text-primary-100',
    icon: Lightbulb,
    iconColor: 'text-primary-600 dark:text-primary-400',
  },
} as const;

export const ContentBlockRenderer: React.FC<ContentBlockRendererProps> = ({
  blocks,
  legalBasis,
  faq,
}) => {
  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading':
            if (block.level === 2) {
              return (
                <h2
                  key={`${block.type}-${index}`}
                  id={block.id}
                  className="scroll-mt-24 pt-6 text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white"
                >
                  {block.text}
                </h2>
              );
            }
            return (
              <h3
                key={`${block.type}-${index}`}
                id={block.id}
                className="scroll-mt-24 pt-4 text-h3 font-bold tracking-tight text-brand-ink dark:text-white"
              >
                {block.text}
              </h3>
            );

          case 'paragraph':
            return (
              <p
                key={`${block.type}-${index}`}
                className="text-body-lg leading-relaxed text-neutral-700 dark:text-neutral-300"
              >
                {block.text}
              </p>
            );

          case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul';
            return (
              <ListTag
                key={`${block.type}-${index}`}
                className={`space-y-2 pl-6 text-body-lg leading-relaxed text-neutral-700 dark:text-neutral-300 ${
                  block.ordered ? 'list-decimal' : 'list-disc'
                }`}
              >
                {block.items.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ListTag>
            );
          }

          case 'callout': {
            const style = CALLOUT_STYLES[block.tone];
            const Icon = style.icon;
            return (
              <aside
                key={`${block.type}-${index}`}
                className={`my-5 flex items-start gap-3.5 rounded-2xl border p-5 ${style.container}`}
              >
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} aria-hidden="true" />
                <div>
                  <h4 className="text-body font-extrabold">{block.title}</h4>
                  <p className="mt-1 text-body leading-relaxed opacity-90">{block.text}</p>
                </div>
              </aside>
            );
          }

          case 'live_tax_table':
            return (
              <LiveTaxTableBlock
                key={`${block.type}-${index}`}
                table={block.table}
                title={block.title}
                caption={block.caption}
              />
            );

          case 'live_career_table':
            return (
              <LiveCareerTableBlock
                key={`${block.type}-${index}`}
                powerName={block.powerName}
                title={block.title}
                caption={block.caption}
                defaultCargo={block.defaultCargo}
              />
            );

          case 'live_calculated_example':
            return (
              <LiveCalculatedExampleBlock
                key={`${block.type}-${index}`}
                scenario={block.scenario}
              />
            );

          case 'legal_basis':
            if (legalBasis.length === 0) return null;
            return (
              <section
                key={`${block.type}-${index}`}
                className="mt-8 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <h2 className="flex items-center gap-2 text-h4 font-extrabold text-brand-ink dark:text-white">
                  <Scale className="h-5 w-5 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                  <span>{block.title ?? 'Base legal de referência'}</span>
                </h2>
                <ul className="mt-4 space-y-3">
                  {legalBasis.map((ref, idx) => (
                    <li key={idx} className="rounded-xl bg-neutral-50 p-4 dark:bg-neutral-950/60">
                      <p className="text-body font-bold text-brand-ink dark:text-white">
                        {ref.url && /^https:\/\//i.test(ref.url) ? (
                          <a
                            href={ref.url}
                            className="text-brand-blue underline underline-offset-2 dark:text-brand-sky"
                          >
                            {ref.act}
                          </a>
                        ) : ref.act}
                        {ref.provision ? (
                          <span className="font-semibold text-neutral-500 dark:text-neutral-400">
                            {' '}
                            — {ref.provision}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-1 text-body-sm text-neutral-600 dark:text-neutral-400">{ref.summary}</p>
                    </li>
                  ))}
                </ul>
              </section>
            );

          case 'faq':
            if (faq.length === 0) return null;
            return (
              <section
                key={`${block.type}-${index}`}
                className="mt-8 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <h2 className="flex items-center gap-2 text-h4 font-extrabold text-brand-ink dark:text-white">
                  <HelpCircle className="h-5 w-5 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                  <span>{block.title ?? 'Perguntas frequentes'}</span>
                </h2>
                <div className="mt-4 divide-y divide-neutral-200 dark:divide-neutral-800">
                  {faq.map((item, idx) => (
                    <details key={idx} className="group py-3.5" open={idx === 0}>
                      <summary className="cursor-pointer list-none text-body font-bold text-brand-ink hover:text-brand-blue dark:text-white dark:hover:text-brand-sky">
                        {item.question}
                      </summary>
                      <p className="mt-2 text-body leading-relaxed text-neutral-600 dark:text-neutral-400">
                        {item.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            );

          case 'simulator_cta': {
            const target = block.orgSlug ? `/simulador/${block.orgSlug}` : '/#simulators';
            return (
              <section
                key={`${block.type}-${index}`}
                className="mt-8 rounded-2xl bg-brand-ink p-6 text-white sm:p-8 dark:border dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="max-w-xl">
                    <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-caption font-semibold text-primary-300">
                      Acesso Beta
                    </span>
                    <h2 className="mt-2 text-h3 font-extrabold">{block.title}</h2>
                    <p className="mt-1.5 text-body text-neutral-300">{block.description}</p>
                  </div>
                  <Link
                    to={target}
                    className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-primary-400 px-6 py-3 text-body font-extrabold text-neutral-950 transition-colors hover:bg-primary-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300"
                  >
                    <Calculator className="h-4 w-4" aria-hidden="true" />
                    <span>{block.buttonLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
                {block.shortcuts && block.shortcuts.length > 0 && (
                  <div className="mt-5 border-t border-white/15 pt-4">
                    <p className="text-caption font-semibold text-neutral-300">{block.shortcutsLabel ?? 'Ir direto ao campo:'}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {block.shortcuts.map((shortcut) => (
                        <Link
                          key={shortcut.to}
                          to={shortcut.to}
                          className="inline-flex min-h-9 items-center rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-caption font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300"
                        >
                          {shortcut.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          }

          default:
            return null;
        }
      })}
    </div>
  );
};
