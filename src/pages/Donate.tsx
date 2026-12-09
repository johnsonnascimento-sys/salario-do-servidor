import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getPixKey, getPixQrCode } from '../services/settingsService';
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Globe,
  Heart,
  QrCode,
  Server,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const DONATE_PAGE_TITLE = 'Apoiar o Projeto — Salário do Servidor';

interface CostItem {
  title: string;
  description: string;
  icon: LucideIcon;
}

const MAINTAINED_COSTS: CostItem[] = [
  {
    title: 'Domínio',
    description: 'Registro e renovação contínua do endereço oficial do projeto.',
    icon: Globe,
  },
  {
    title: 'Hospedagem',
    description: 'Infraestrutura web e entrega rápida para manter o simulador disponível a qualquer hora.',
    icon: Server,
  },
  {
    title: 'Banco de dados e segurança',
    description: 'Armazenamento das configurações normativas, autenticação e proteção da Minha Área.',
    icon: ShieldCheck,
  },
  {
    title: 'Horas de estudo normativo',
    description: 'Leitura de leis, portarias e tabelas para manter cada órgão e competência atualizados.',
    icon: BookOpen,
  },
];

export default function Donate() {
  const [copied, setCopied] = useState(false);
  const [pixKey, setPixKey] = useState<string | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrLoadError, setQrLoadError] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = DONATE_PAGE_TITLE;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    async function loadDonationData() {
      try {
        const [key, qrUrl] = await Promise.all([
          getPixKey(),
          getPixQrCode(),
        ]);
        setPixKey(key);
        setQrCodeUrl(qrUrl);
        setQrLoadError(false);
      } catch {
        setPixKey(null);
        setQrCodeUrl(null);
      } finally {
        setLoading(false);
      }
    }
    loadDonationData();
  }, []);

  const handleCopyPix = async () => {
    if (!pixKey) return;
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Erro ao copiar:', err);
    }
  };

  return (
    <div className="min-h-screen bg-white font-sans text-neutral-900 dark:bg-neutral-900 dark:text-white">
      <section className="bg-brand-ink text-white dark:bg-neutral-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 backdrop-blur-sm dark:border-white/15 dark:bg-neutral-800/50">
            <Heart className="h-3.5 w-3.5 text-error-400" aria-hidden="true" />
            <span className="text-caption font-semibold text-neutral-100">
              Projeto independente e gratuito
            </span>
          </div>

          <h1 className="mt-5 max-w-4xl text-h1 font-extrabold tracking-tight text-white md:text-display-lg">
            Ajude a manter o simulador de holerites aberto para todos.
          </h1>

          <p className="mt-4 max-w-3xl text-body-xl leading-relaxed text-neutral-300">
            Sem anúncios, sem assinaturas obrigatórias e sem venda de dados. Se o simulador já te ajudou a conferir seu contracheque ou planejar suas finanças, você pode contribuir via Pix.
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
            <div className="space-y-6 lg:col-span-7">
              <div>
                <p className="text-overline tracking-wider text-brand-blue dark:text-brand-sky">
                  Quem mantém o projeto
                </p>
                <h2 className="mt-2 text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
                  Olá, meu nome é Johnson.
                </h2>
              </div>

              <div className="space-y-4 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
                <p>
                  Sou Técnico Judiciário da <strong>Justiça Militar da União (JMU)</strong> e criei o <strong>Salário do Servidor</strong> com um propósito direto: acabar com a complexidade e a falta de clareza na conferência das nossas remunerações.
                </p>
                <p>
                  Percebi que muitos colegas tinham as mesmas dificuldades para entender descontos, incidências e adicionais no contracheque ou prever o impacto de mudanças na carreira. Assim nasceu esta ferramenta dedicada a calcular cada rubrica com rigor normativo.
                </p>
              </div>

              <blockquote className="rounded-2xl border border-neutral-200 border-l-4 border-l-brand-blue bg-neutral-50 p-6 dark:border-neutral-800 dark:border-l-brand-sky dark:bg-neutral-950">
                <p className="text-body-lg font-medium italic leading-relaxed text-neutral-800 dark:text-neutral-100">
                  &ldquo;Eu sou o único desenvolvedor deste projeto. Do design ao código, da interpretação da legislação à manutenção dos servidores, tudo é feito por mim.&rdquo;
                </p>
              </blockquote>

              <p className="text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
                Minha missão é manter este acesso <strong>aberto e gratuito para todos</strong>. Todo apoio recebido ajuda diretamente a cobrir os custos necessários para manter o projeto ativo e atualizado:
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {MAINTAINED_COSTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-950"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-blue/20 bg-brand-blue/10 text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <h3 className="text-body-lg font-bold text-neutral-900 dark:text-white">
                          {item.title}
                        </h3>
                      </div>
                      <p className="mt-2.5 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <aside className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-brand-ink text-white shadow-floating dark:border-neutral-800 dark:bg-neutral-950 lg:col-span-5">
              <div
                aria-hidden="true"
                className="h-0.5 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
              />

              <div className="p-6 sm:p-8">
                <p className="text-overline tracking-wider text-brand-sky">
                  Contribuição voluntária
                </p>
                <h2 className="mt-2 text-h3 font-extrabold text-white">
                  Faça um Pix e apoie
                </h2>
                <p className="mt-2 text-body leading-relaxed text-neutral-300">
                  Qualquer valor faz diferença e é revertido integralmente para a manutenção e evolução do site.
                </p>

                <div className="mt-6">
                  {loading ? (
                    <div className="rounded-2xl border border-white/15 bg-white/5 p-8 text-center text-body text-neutral-300 dark:border-neutral-800 dark:bg-neutral-900">
                      Carregando dados de apoio...
                    </div>
                  ) : pixKey ? (
                    <div className="flex flex-col items-center gap-5">
                      <div className="flex items-center justify-center rounded-2xl border border-neutral-200 bg-white p-4 shadow-card dark:border-neutral-700 dark:bg-neutral-900">
                        {qrCodeUrl && !qrLoadError ? (
                          <img
                            src={qrCodeUrl}
                            alt="QR Code Pix"
                            className="h-40 w-40 object-contain"
                            onError={() => setQrLoadError(true)}
                          />
                        ) : (
                          <QrCode
                            className="h-24 w-24 text-brand-ink dark:text-neutral-100"
                            aria-label="Ícone de QR Code Pix"
                          />
                        )}
                      </div>

                      <div className="w-full space-y-3">
                        <p className="text-overline tracking-wider text-neutral-300">
                          Chave Pix
                        </p>
                        <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 font-mono text-body text-neutral-100 dark:border-neutral-700 dark:bg-neutral-900">
                          <span className="block break-all text-center">{pixKey}</span>
                        </div>

                        <button
                          type="button"
                          onClick={handleCopyPix}
                          className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-body font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky ${
                            copied
                              ? 'bg-success-600 text-white hover:bg-success-700'
                              : 'bg-brand-blue text-white hover:bg-brand-blue-dark'
                          }`}
                        >
                          {copied ? (
                            <>
                              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>Chave Pix copiada!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>Copiar chave Pix</span>
                            </>
                          )}
                        </button>

                        <p
                          role="status"
                          aria-live="polite"
                          className="min-h-5 text-center text-caption font-semibold text-brand-green"
                        >
                          {copied ? 'Chave Pix copiada para a área de transferência.' : ''}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-white/15 bg-white/5 p-6 text-center dark:border-neutral-800 dark:bg-neutral-900">
                      <p className="text-body leading-relaxed text-neutral-300">
                        As informações de pagamento via Pix estão temporariamente indisponíveis.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="bg-neutral-50 py-12 dark:bg-neutral-950">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <h2 className="text-h4 font-bold text-brand-ink dark:text-white">
              Quer conhecer mais ou voltar às simulações?
            </h2>
            <p className="mt-1 text-body text-neutral-600 dark:text-neutral-300">
              Acesse diretamente o catálogo de órgãos ou veja a história completa do projeto.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/beta-access#simulators"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-blue px-5 py-2.5 text-body font-bold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
            >
              <span>Explorar simuladores</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/quem-somos"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-body font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Quem Somos
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
