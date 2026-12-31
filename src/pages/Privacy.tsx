import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Database,
  FileText,
  Info,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const PRIVACY_PAGE_TITLE = 'Privacidade e Termos — Salário do Servidor';

interface SummaryCard {
  title: string;
  description: string;
  icon: LucideIcon;
  badgeClass: string;
}

const SUMMARY_CARDS: SummaryCard[] = [
  {
    title: 'Sem cadastro para simular',
    description:
      'Você escolhe o órgão e realiza suas simulações diretamente no navegador, sem precisar informar CPF, nome ou e-mail.',
    icon: ShieldCheck,
    badgeClass: 'border border-brand-blue/20 bg-brand-blue/10 text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky',
  },
  {
    title: 'Salvamento opcional na Minha Área',
    description:
      'Caso opte por entrar na Minha Área para guardar histórico de contracheques, seus registros ficam isolados por usuário autenticado.',
    icon: UserCheck,
    badgeClass: 'border border-brand-teal/20 bg-brand-teal/10 text-brand-teal',
  },
  {
    title: 'Caráter informativo',
    description:
      'Os resultados funcionam como apoio de conferência e planejamento, não substituindo o contracheque oficial emitido pelo órgão.',
    icon: Info,
    badgeClass: 'border border-warning-200 bg-warning-50 text-warning-700 dark:border-warning-800 dark:bg-warning-900/30 dark:text-warning-300',
  },
];

const ANCHOR_LINKS = [
  { href: '#privacidade', label: 'Privacidade' },
  { href: '#termos', label: 'Termos de Uso' },
  { href: '#armazenamento', label: 'Armazenamento' },
  { href: '#contato', label: 'Contato' },
] as const;

export default function Privacy() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = PRIVACY_PAGE_TITLE;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  return (
    <div className="min-h-screen bg-white font-sans text-neutral-900 dark:bg-neutral-900 dark:text-white">
      <section className="bg-brand-ink text-white dark:bg-neutral-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 backdrop-blur-sm dark:border-white/15 dark:bg-neutral-800/50">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-brand-sky to-brand-green"
              />
              <span className="text-caption font-semibold text-neutral-100">
                Privacidade, segurança e transparência
              </span>
            </div>

            <span className="inline-flex items-center rounded-full border border-brand-sky/30 bg-brand-sky/10 px-3.5 py-1.5 text-caption font-semibold text-brand-sky">
              Última atualização: Dezembro de 2026
            </span>
          </div>

          <h1 className="mt-5 text-h1 font-extrabold tracking-tight text-white md:text-display-lg">
            Privacidade e Termos de Uso
          </h1>

          <p className="mt-4 max-w-3xl text-body-xl leading-relaxed text-neutral-300">
            Explicamos de maneira clara como funcionam as simulações livres no navegador, o armazenamento opcional na Minha Área e os limites informativos das estimativas exibidas.
          </p>

          <nav aria-label="Navegação da página" className="mt-8 flex flex-wrap gap-2.5">
            {ANCHOR_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex min-h-11 items-center rounded-full border border-white/20 bg-white/5 px-4 py-2 text-body font-semibold text-neutral-100 transition-colors hover:border-brand-sky hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-brand-sky"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
        />
      </section>

      <section className="bg-neutral-50 py-12 dark:bg-neutral-950 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {SUMMARY_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.title}
                  className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-card dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${card.badgeClass}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-h4 font-bold text-neutral-900 dark:text-white">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
                    {card.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="privacidade"
        className="scroll-mt-24 bg-white py-14 dark:bg-neutral-900 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-blue/20 bg-brand-blue/10 text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
                Política de Privacidade
              </h2>
            </div>

            <p className="text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
              O <strong>Salário do Servidor</strong> respeita a sua privacidade e adota coleta mínima de informações, distinguindo claramente o uso livre do simulador do salvamento opcional em conta autenticada.
            </p>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-950">
                <h3 className="text-h4 font-bold text-neutral-900 dark:text-white">
                  Simulação livre no navegador
                </h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
                  <li>Não exigimos cadastro, login, nome ou CPF para simular sua remuneração.</li>
                  <li>Os parâmetros preenchidos são processados localmente no navegador para gerar o demonstrativo.</li>
                  <li>O rascunho da simulação fica só na aba aberta do seu navegador e não é enviado a nós. <a href="#rascunho" className="font-semibold text-brand-blue underline-offset-4 hover:underline dark:text-brand-sky">Veja o que ele guarda</a>.</li>
                  <li>Não coletamos dados pessoais identificáveis durante simulações anônimas.</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-950">
                <h3 className="text-h4 font-bold text-neutral-900 dark:text-white">
                  Minha Área (opcional)
                </h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
                  <li>Quando você acessa a Minha Área e salva um contracheque, os dados ficam vinculados apenas ao seu usuário autenticado.</li>
                  <li>O acesso aos registros salvos é isolado por políticas de segurança por usuário.</li>
                  <li>Nenhum dado pessoal ou simulação salva é vendido ou compartilhado com terceiros.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="termos"
        className="scroll-mt-24 bg-neutral-50 py-14 dark:bg-neutral-950 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-teal/20 bg-brand-teal/10 text-brand-teal">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
                Termos de Uso
              </h2>
            </div>

            <div className="rounded-2xl border border-warning-200 border-l-4 border-l-warning-500 bg-warning-50 p-6 dark:border-warning-800 dark:border-l-warning-500 dark:bg-warning-900/20">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-warning-600 dark:text-warning-400"
                  aria-hidden="true"
                />
                <p className="text-body-lg leading-relaxed text-warning-900 dark:text-warning-100">
                  <strong>Aviso importante:</strong> As simulações apresentadas têm caráter exclusivamente informativo e de apoio ao planejamento pessoal, e <strong>não substituem o contracheque oficial emitido pelo órgão</strong>.
                </p>
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
              <div>
                <h3 className="text-h4 font-bold text-neutral-900 dark:text-white">
                  Uso permitido e limitações
                </h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
                  <li>O acesso aos simuladores públicos é gratuito para fins pessoais e de conferência individual.</li>
                  <li>Embora os cálculos sigam a legislação vigente e tabelas parametrizadas por competência, particularidades individuais de folha podem gerar diferenças em relação ao pagamento oficial.</li>
                  <li>O usuário permanece responsável por conferir documentos oficiais junto à área de gestão de pessoas do seu órgão antes de tomar decisões financeiras ou administrativas.</li>
                </ul>
              </div>

              <div className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
                <h3 className="text-h4 font-bold text-neutral-900 dark:text-white">
                  Limitação de responsabilidade
                </h3>
                <p className="mt-2 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
                  O Salário do Servidor não se responsabiliza por decisões financeiras, judiciais ou administrativas tomadas exclusivamente com base nas estimativas geradas pela ferramenta.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="armazenamento"
        className="scroll-mt-24 bg-white py-14 dark:bg-neutral-900 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-blue/20 bg-brand-blue/10 text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky">
                <Database className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
                Cookies e Armazenamento no Navegador
              </h2>
            </div>

            <div className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-body-lg leading-relaxed text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
              <p>
                Não utilizamos cookies de publicidade ou rastreamento comportamental entre sites.
              </p>
              <p>
                Medimos os acessos às páginas públicas com o Vercel Web Analytics, que não usa cookies. São registrados dados agregados, como página visitada, site de origem, país, navegador e tipo de aparelho. Não enviamos os valores da simulação, e a Minha Área fica fora da medição.
              </p>
              <p>
                No simulador, contamos também quando alguém abre a etapa Resultado e quando baixa o PDF ou o Excel. Vai só o nome do simulador e a ação, sem valores, respostas ou o conteúdo do arquivo.
              </p>
              <p>
                O armazenamento local do navegador (<code>localStorage</code>) é empregado exclusivamente de forma funcional para preservar sua preferência de tema (claro ou escuro) e manter sua sessão autenticada caso você acesse a Minha Área.
              </p>
              <h3 id="rascunho" className="scroll-mt-24 pt-2 text-h4 font-bold text-neutral-900 dark:text-white">Rascunho da simulação</h3>
              <p>
                Para você não perder o preenchimento ao recarregar a página, usar “voltar” ou “avançar” no navegador ou entrar na conta, os simuladores guardam um rascunho no armazenamento da aba (<code>sessionStorage</code>). Ele não é enviado a nós.
              </p>
              <ul className="list-disc space-y-2 pl-5">
                <li><strong>Guarda na simulação avançada:</strong> órgão, etapa, valores e opções preenchidos, inclusive o nome das rubricas que você cria.</li>
                <li><strong>Guarda na simulação rápida:</strong> órgão, mês e ano, cargo, padrão, função, gratificação de atividade e a escolha de previdência sobre ela, qualificação, dependentes, regime previdenciário e confirmação, além do vínculo com o rascunho da simulação avançada do mesmo órgão (sem duplicar os lançamentos exclusivos do avançado).</li>
                <li><strong>Atalhos diretos abertos nesta aba:</strong> guarda também uma marca técnica (<code>sds_calculator_shortcut_handled_v1</code>) dizendo apenas quais atalhos por <code>#</code> já foram abertos, para não repetir a abertura do catálogo ao recarregar ou voltar. Não contém valores nem dados pessoais.</li>
                <li><strong>Com a conta aberta:</strong> guarda também um código curto, que só diz se o rascunho é da mesma conta.</li>
                <li><strong>Não guarda:</strong> nome, observações, dados bancários, justificativas, números de processo ou documento e resultados do cálculo.</li>
                <li><strong>É apagado:</strong> ao fechar a aba, ao usar “Apagar rascunho” ou “Limpar”, ao sair da conta, quando a sessão expira e quando a conta muda (inclusive a marca técnica dos atalhos, sem reabrir o catálogo sozinho). Na simulação rápida, abrir a página por um link do site fora da troca de modo também limpa o rascunho anterior dela. Se o navegador reabrir uma aba fechada, o rascunho pode voltar com ela.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section
        id="contato"
        className="scroll-mt-24 bg-neutral-50 py-14 dark:bg-neutral-950 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-card dark:border-neutral-800 dark:bg-neutral-900 sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-blue/20 bg-brand-blue/10 text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-h3 font-bold text-brand-ink dark:text-white">
                    Dúvidas ou solicitações?
                  </h2>
                </div>
                <p className="mt-3 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
                  Para dúvidas sobre privacidade, correções de regras ou exclusão de conta na Minha Área, entre em contato pelo e-mail{' '}
                  <a
                    href="mailto:contato@salariodoservidor.com.br"
                    className="font-semibold text-brand-blue underline-offset-4 hover:underline dark:text-brand-sky"
                  >
                    contato@salariodoservidor.com.br
                  </a>
                  .
                </p>
              </div>

              <Link
                to="/"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-blue px-6 py-3 text-body font-bold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
              >
                <span>Voltar para a página inicial</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
