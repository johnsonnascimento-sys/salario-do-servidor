import React from 'react';
import { KeyRound, Save, Trash2, Users } from 'lucide-react';
import type { AdminUserRow } from '../../services/admin/UserAdminService';
import { formatDateTime, maskCpf, type UserFormState } from './adminUserForm';

interface AdminUserAccountsProps {
  loading: boolean;
  sortedUsers: AdminUserRow[];
  userForms: Record<string, UserFormState>;
  actionLoadingId: string | null;
  updateUserForm: (userId: string, patch: Partial<UserFormState>) => void;
  handleSaveUser: (userId: string) => Promise<void>;
  handleResetPassword: (email: string) => Promise<void>;
  handleDeleteUser: (userId: string, email: string) => Promise<void>;
}

export function AdminUserAccounts({
  loading, sortedUsers, userForms, actionLoadingId, updateUserForm,
  handleSaveUser, handleResetPassword, handleDeleteUser,
}: AdminUserAccountsProps) {
  return (
    <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
      <h2 className="text-body-xl font-bold text-gray-900 mb-4 inline-flex items-center gap-2">
        <Users size={18} />
        Contas cadastradas
      </h2>
      {loading ? (
        <div className="text-body text-gray-500">Carregando...</div>
      ) : (
        <div className="space-y-4">
          {sortedUsers.map((user) => {
            const form = userForms[user.user_id];
            if (!form) return null;

            return (
              <div key={user.user_id} className="border border-gray-200 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    value={form.fullName}
                    onChange={(e) => updateUserForm(user.user_id, { fullName: e.target.value })}
                    className="rounded-lg border border-gray-300 px-3 py-2"
                    placeholder="Nome"
                  />
                  <input
                    value={form.email}
                    onChange={(e) => updateUserForm(user.user_id, { email: e.target.value })}
                    className="rounded-lg border border-gray-300 px-3 py-2"
                    placeholder="Email"
                  />
                  <input
                    value={form.cpf}
                    onChange={(e) => updateUserForm(user.user_id, { cpf: maskCpf(e.target.value) })}
                    className="rounded-lg border border-gray-300 px-3 py-2"
                    placeholder="CPF"
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-4 text-body-sm text-gray-600">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.isBetaEnabled}
                      onChange={(e) => updateUserForm(user.user_id, { isBetaEnabled: e.target.checked })}
                    />
                    Beta habilitado
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.allowlistEnabled}
                      onChange={(e) => updateUserForm(user.user_id, { allowlistEnabled: e.target.checked })}
                    />
                    Allowlist de cadastro habilitada
                  </label>
                  <span>Criado em: {formatDateTime(user.created_at)}</span>
                  <span>Último login: {formatDateTime(user.last_sign_in_at)}</span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => void handleSaveUser(user.user_id)}
                    disabled={actionLoadingId === `save-${user.user_id}`}
                    className="px-3 py-2 rounded-md bg-secondary-600 hover:bg-secondary-500 text-white inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    <Save size={16} />
                    Salvar
                  </button>
                  <button
                    onClick={() => void handleResetPassword(form.email)}
                    disabled={actionLoadingId === `reset-${form.email}`}
                    className="px-3 py-2 rounded-md border border-gray-300 hover:bg-gray-50 text-gray-700 inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    <KeyRound size={16} />
                    Resetar senha
                  </button>
                  <button
                    onClick={() => void handleDeleteUser(user.user_id, form.email)}
                    disabled={actionLoadingId === `delete-${user.user_id}`}
                    className="px-3 py-2 rounded-md border border-error-300 text-error-700 hover:bg-error-50 inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    <Trash2 size={16} />
                    Excluir conta
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
