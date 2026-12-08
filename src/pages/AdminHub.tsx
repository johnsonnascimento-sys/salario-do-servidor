import React from 'react';
import { Link } from 'react-router-dom';
import { Database, Layers, Building2, Users, BookOpen, Scale } from 'lucide-react';
import AdminMfaCard from '../components/Admin/AdminMfaCard';
import { useUserAuth } from '../hooks/user/useUserAuth';

const cards = [
  {
    title: 'Regras Globais',
    description: 'IR, PSS, deduções e tabelas universais.',
    to: '/admin/global',
    icon: Database,
  },
  {
    title: 'Regras por Poder',
    description: 'Bases salariais e regras por carreira/poder.',
    to: '/admin/power',
    icon: Layers,
  },
  {
    title: 'Órgãos',
    description: 'Overrides específicos por órgão.',
    to: '/admin/org',
    icon: Building2,
  },
  {
    title: 'Normas e vigências',
    description: 'Atos, dispositivos e efeitos por órgão e assunto.',
    to: '/admin/normas',
    icon: Scale,
  },
  {
    title: 'Usuários',
    description: 'CRUD de usuários, allowlist beta e reset de senha.',
    to: '/admin/users',
    icon: Users,
  },
  {
    title: 'Manual',
    description: 'Guia de uso do painel administrativo.',
    to: '/admin/manual',
    icon: BookOpen,
  },
];

export default function AdminHub() {
  const {
    currentAal,
    hasVerifiedTotp,
    verifiedTotpFactors,
    allMfaFactors,
    refreshAdminAccess,
  } = useUserAuth();

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="mb-8">
          <h1 className="text-h4 font-bold text-gray-900">Painel Administrativo</h1>
          <p className="text-body text-gray-500">Escolha a área que deseja administrar.</p>
        </div>

        <AdminMfaCard
          mode="manage"
          currentAal={currentAal}
          hasVerifiedTotp={hasVerifiedTotp}
          verifiedFactors={verifiedTotpFactors}
          allFactors={allMfaFactors}
          onVerifiedOrUpdated={refreshAdminAccess}
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="group bg-white dark:bg-neutral-900 border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-full bg-secondary-50 text-secondary-600 flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-body-xl font-bold text-gray-900 group-hover:text-secondary-600 transition">
                    {card.title}
                  </h2>
                </div>
                <p className="text-body text-gray-500">{card.description}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
