import React from 'react';
import { ChevronDown, HelpCircle, Mail } from 'lucide-react';
import { CONTACT_EMAIL } from './OrgCatalogCard';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Quais rubricas e eventos posso simular no holerite?',
    answer:
      'Você pode compor o holerite com vencimento ou subsídio, gratificações, adicional de qualificação, VPNI/ATS, auxílios, previdência (PSS e Funpresp), IRRF e abate-teto, além de eventos sazonais e verbas extraordinárias como 13º salário, terço de férias, horas extras, adicional noturno, diárias e substituição de função.',
  },
  {
    question: 'A simulação substitui o contracheque emitido pelo meu órgão?',
    answer:
      'Não. O simulador é uma ferramenta de apoio ao planejamento financeiro e à conferência de rubricas do holerite, construída a partir das normas vigentes cadastradas. O documento oficial é sempre o contracheque emitido pelo setor de pagamento do seu órgão.',
  },
  {
    question: 'Preciso criar conta ou informar dados pessoais para simular?',
    answer:
      'Não. Você pode abrir qualquer simulador disponível, montar seu contracheque detalhado e exportar o holerite em PDF ou Excel gratuitamente e sem cadastro.',
  },
  {
    question: 'Como funciona a Minha Área e o histórico de holerites?',
    answer:
      'A Minha Área permite salvar simulações completas por competência para comparar contracheques de meses diferentes e revisar o histórico depois. Nesta fase, a criação de novas contas opera em beta controlado para validar a experiência com os primeiros grupos de servidores.',
  },
  {
    question: 'Por que o meu órgão ainda aparece como "Em breve"?',
    answer:
      'Cada órgão passa por revisão das tabelas salariais, gratificações, benefícios e normas locais antes de ser liberado. Você pode clicar em "Priorizar" no catálogo para nos avisar qual órgão gostaria de ver liberado primeiro.',
  },
  {
    question: 'O uso é gratuito? Como o projeto se mantém?',
    answer:
      'Sim, o uso do simulador de holerite é gratuito. O projeto é independente e mantido com apoio voluntário de servidores que utilizam a plataforma — quem quiser contribuir pode acessar a página Apoiar.',
  },
];

export const HomeFaqSection: React.FC = () => (
  <section
    id="duvidas"
    className="scroll-mt-20 border-b border-neutral-200 bg-neutral-50 py-16 dark:border-neutral-800 dark:bg-neutral-950 sm:py-20"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <div className="inline-flex items-center gap-2 text-label uppercase tracking-wider text-brand-blue dark:text-brand-sky">
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>Dúvidas frequentes</span>
          </div>
          <h2 className="mt-2 text-h1 font-extrabold tracking-tight text-brand-ink dark:text-white">
            Perguntas sobre o holerite e o simulador
          </h2>
          <p className="mt-3 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
            Respostas diretas sobre rubricas do contracheque, precisão das normas, privacidade, Minha Área e inclusão de novos órgãos.
          </p>

          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Dúvida sobre o Salário do Servidor')}`}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-body font-semibold text-brand-ink shadow-xs transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-brand-sky dark:hover:text-brand-sky"
          >
            <Mail className="h-4 w-4 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
            <span>Falar por e-mail</span>
          </a>
        </div>

        <div className="space-y-3 lg:col-span-8">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.question}
              className="group rounded-2xl border border-neutral-200 bg-white px-5 py-3 shadow-xs transition-colors open:border-brand-blue/40 dark:border-neutral-800 dark:bg-neutral-900 dark:open:border-brand-sky/40 sm:px-6"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-body-lg font-bold text-brand-ink marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:text-white">
                <span>{item.question}</span>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-500 transition-colors group-open:border-brand-blue/30 group-open:bg-brand-blue/10 group-open:text-brand-blue dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400 dark:group-open:border-brand-sky/30 dark:group-open:bg-brand-sky/15 dark:group-open:text-brand-sky">
                  <ChevronDown
                    className="h-4 w-4 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </span>
              </summary>
              <p className="mt-2 border-t border-neutral-200 pt-3 pb-2 pr-4 text-body leading-relaxed text-neutral-600 dark:border-neutral-800 dark:text-neutral-300">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </div>
  </section>
);
