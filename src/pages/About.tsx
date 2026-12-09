import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Heart,
  Layers,
  Scale,
  ShieldCheck,
  Target,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ABOUT_PAGE_TITLE =
  'Quem Somos — Salário do Servidor | Simulador de Holerites e Contracheques';

interface QuickPillar {
  title: string;
  description: string;
}

interface ValueItem {
  title: string;
  description: string;
  icon: LucideIcon;
  badgeClass: string;
}

const QUICK_PILLARS: QuickPillar[] = [
  {
    title: 'Gratuito e sem cadastro para simular',
    description:
      'Escolha o órgão, preencha os parâmetros da competência e confira o holerite detalhado direto no navegador.',
  },
  {
    title: 'Regras versionadas por competência e órgão',
    description:
      'Tabelas de vencimentos, encargos, benefícios e verbas eventuais organizadas segundo as normas vigentes.',
  },
  {
    title: 'Iniciativa independente',
    description:
      'Projeto mantido de forma autônoma, sem vínculos comerciais, anúncios ou comercialização de dados.',
  },
];

const CORE_VALUES: ValueItem[] = [
  {
    title: 'Transparência',
    description:
      'Cada crédito, desconto, base de cálculo e incidência é apresentado de forma aberta para facilitar a conferência do contracheque.',
    icon: ShieldCheck,
    badgeClass: 'border border-brand-blue/20 bg-brand-blue/10 text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky',
  },
  {
    title: 'Precisão normativa',
    description:
      'Os cálculos acompanham leis, portarias, faixas previdenciárias, imposto de renda e particularidades de cada órgão e competência.',
    icon: Scale,
    badgeClass: 'border border-brand-teal/20 bg-brand-teal/10 text-brand-teal dark:border-brand-teal/30 dark:bg-brand-teal/10 dark:text-brand-teal',
  },
  {
    title: 'Acessibilidade',
    description:
      'Interface direta, gratuita e responsiva para que qualquer servidor público consiga simular e planejar sua remuneração com autonomia.',
    icon: Layers,
    badgeClass: 'border border-brand-green/20 bg-brand-green/10 text-success-700 dark:border-brand-green/30 dark:bg-brand-green/10 dark:text-brand-green',
  },
];

export default function About() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = ABOUT_PAGE_TITLE;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  return (
    <div className="min-h-screen bg-white font-sans text-neutral-900 dark:bg-neutral-900 dark:text-white">
      <section className="bg-brand-ink text-white dark:bg-neutral-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 backdrop-blur-sm dark:border-white/15 dark:bg-neutral-800/50">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-brand-sky to-brand-green"
            />
            <span className="text-caption font-semibold text-neutral-100">
              Sobre o projeto
            </span>
          </div>

          <h1 className="mt-5 max-w-4xl text-h1 font-extrabold tracking-tight text-white md:text-display-lg">
            Transparência para entender cada linha do seu holerite.
          </h1>

          <p className="mt-4 max-w-3xl text-body-xl leading-relaxed text-neutral-300">
            O Salário do Servidor é um projeto independente especializado em holerites e contracheques do serviço público brasileiro, criado para transformar regras complexas em simulações claras, auditáveis e acessíveis.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
        />
      </section>

      <section className="bg-white py-14 dark:bg-neutral-900 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="space-y-5 lg:col-span-7">
              <p className="text-overline tracking-wider text-brand-blue dark:text-brand-sky">
                Nossa história
              </p>
              <h2 className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
                De uma necessidade real no serviço público a um simulador especializado
              </h2>
              <p className="text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
                O <strong>Salário do Servidor</strong> nasceu da vivência prática de quem precisou conferir rubrica por rubrica do próprio contracheque — entre vencimentos, gratificações, adicionais de qualificação, funções comissionadas, previdência e imposto de renda.
              </p>
              <p className="text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
                Desenvolvido por um servidor público que enfrentou as mesmas dúvidas de colegas de carreira, o projeto evoluiu de planilhas pessoais para um motor de cálculo estruturado por competência, capaz de simular não apenas a folha mensal, mas também férias, 13º salário, horas extras, adicional noturno, diárias e substituições.
              </p>
              <p className="text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
                Nosso compromisso é democratizar o acesso à informação remuneratória com rigor técnico, permitindo que cada servidor planeje sua carreira e confira seus pagamentos com segurança.
              </p>
            </div>

            <aside className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 shadow-card dark:border-neutral-800 dark:bg-neutral-950 sm:p-8 lg:col-span-5">
              <blockquote className="rounded-xl border border-neutral-200 border-l-4 border-l-brand-blue bg-white p-5 dark:border-neutral-800 dark:border-l-brand-sky dark:bg-neutral-900">
                <p className="text-body-lg font-medium italic leading-relaxed text-neutral-800 dark:text-neutral-100">
                  &ldquo;Acreditamos que todo servidor tem o direito de entender exatamente como sua remuneração é calculada, linha por linha.&rdquo;
                </p>
              </blockquote>

              <div className="mt-6 space-y-4">
                <p className="text-overline tracking-wider text-neutral-600 dark:text-neutral-400">
                  Pilares do simulador
                </p>
                {QUICK_PILLARS.map((pillar) => (
                  <div key={pillar.title} className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-brand-teal"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-body-lg font-bold text-neutral-900 dark:text-white">
                        {pillar.title}
                      </h3>
                      <p className="mt-0.5 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="bg-neutral-50 py-14 dark:bg-neutral-950 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-overline tracking-wider text-brand-blue dark:text-brand-sky">
              Propósito e princípios
            </p>
            <h2 className="mt-2 text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
              Missão, Visão e Valores
            </h2>
            <p className="mt-3 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
              Cada atualização nas tabelas e no motor de cálculo segue diretrizes claras de fidelidade normativa e clareza para o usuário.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <article className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-card dark:border-neutral-800 dark:bg-neutral-900 sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-blue/20 bg-brand-blue/10 text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky">
                  <Target className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-h4 font-bold text-neutral-900 dark:text-white">
                  Nossa Missão
                </h3>
              </div>
              <p className="mt-4 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
                Facilitar o entendimento das remunerações dos servidores públicos brasileiros, oferecendo simulações detalhadas, atualizadas por competência e fiéis às regras de cada órgão.
              </p>
            </article>

            <article className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-card dark:border-neutral-800 dark:bg-neutral-900 sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-teal/20 bg-brand-teal/10 text-brand-teal">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-h4 font-bold text-neutral-900 dark:text-white">
                  Nossa Visão
                </h3>
              </div>
              <p className="mt-4 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
                Ser a principal referência independente em simulação de holerites e conferência remuneratória para servidores públicos das esferas federal e estadual no Brasil.
              </p>
            </article>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {CORE_VALUES.map((value) => {
              const Icon = value.icon;
              return (
                <article
                  key={value.title}
                  className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-card dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${value.badgeClass}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-h4 font-bold text-neutral-900 dark:text-white">
                    {value.title}
                  </h3>
                  <p className="mt-2 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
                    {value.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-white py-14 dark:bg-neutral-900 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-brand-ink p-8 text-white shadow-floating dark:border-neutral-800 dark:bg-neutral-950 sm:p-10 lg:p-12">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
            />
            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-label uppercase tracking-wider text-brand-sky">
                  Comece agora
                </p>
                <h2 className="mt-2 text-h2 font-extrabold tracking-tight text-white md:text-h1">
                  Pronto para simular seu contracheque?
                </h2>
                <p className="mt-3 text-body-lg leading-relaxed text-neutral-300">
                  Acesse os simuladores disponíveis gratuitamente ou ajude a manter este projeto independente sempre atualizado.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/beta-access#simulators"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-blue px-6 py-3 text-body-lg font-bold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky"
                >
                  <span>Explorar simuladores de holerite</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Link>

                <Link
                  to="/apoiar"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-body font-semibold text-white transition-colors hover:border-error-400/60 hover:bg-error-500/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-error-400/60 dark:hover:bg-error-500/15"
                >
                  <Heart className="h-4 w-4 text-error-400" aria-hidden="true" />
                  <span>Apoiar o projeto</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
