import React from 'react';
import { GlobalConfig, OrgConfigSummary, PowerConfig } from '../../types/admin';
import type { Scope } from '../../pages/Admin/useAdminControlPanel';

interface AdminControlConfigTableProps {
  scope: Scope;
  setScope: (scope: Scope) => void;
  powerFilter: string;
  setPowerFilter: (value: string) => void;
  keyFilter: string;
  setKeyFilter: (value: string) => void;
  orgFilter: string;
  setOrgFilter: (value: string) => void;
  powerNames: string[];
  filteredRows: Array<GlobalConfig | PowerConfig | OrgConfigSummary>;
  loading: boolean;
  loadingOrgId: string | null;
  error: string | null;
  onEdit: (row: GlobalConfig | PowerConfig | OrgConfigSummary) => void;
  onVersion: (row: GlobalConfig | PowerConfig) => void;
}

export default function AdminControlConfigTable({
  scope,
  setScope,
  powerFilter,
  setPowerFilter,
  keyFilter,
  setKeyFilter,
  orgFilter,
  setOrgFilter,
  powerNames,
  filteredRows,
  loading,
  loadingOrgId,
  error,
  onEdit,
  onVersion,
}: AdminControlConfigTableProps) {
  return (
    <>
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            className="rounded-md border border-gray-300 p-2 text-body"
            value={scope}
            onChange={(e) => setScope(e.target.value as Scope)}
          >
            <option value="power">Power Config</option>
            <option value="global">Global Config</option>
            <option value="org">Org Config</option>
          </select>

          {scope === 'power' && (
            <select
              className="rounded-md border border-gray-300 p-2 text-body"
              value={powerFilter}
              onChange={(e) => setPowerFilter(e.target.value)}
            >
              <option value="">Todos os poderes</option>
              {powerNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          )}

          {(scope === 'power' || scope === 'global') && (
            <input
              className="rounded-md border border-gray-300 p-2 text-body"
              placeholder="Filtrar por chave..."
              value={keyFilter}
              onChange={(e) => setKeyFilter(e.target.value)}
            />
          )}

          {scope === 'org' && (
            <input
              className="rounded-md border border-gray-300 p-2 text-body"
              placeholder="Filtrar órgão..."
              value={orgFilter}
              onChange={(e) => setOrgFilter(e.target.value)}
            />
          )}
        </div>
      </div>

      {error && (
        <div className="bg-error-50 border border-error-200 text-error-700 rounded-md p-3">{error}</div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-body-xs font-bold text-gray-500 uppercase">Escopo</th>
                <th className="px-4 py-3 text-left text-body-xs font-bold text-gray-500 uppercase">Entidade</th>
                <th className="px-4 py-3 text-left text-body-xs font-bold text-gray-500 uppercase">Chave</th>
                <th className="px-4 py-3 text-left text-body-xs font-bold text-gray-500 uppercase">Validade</th>
                <th className="px-4 py-3 text-right text-body-xs font-bold text-gray-500 uppercase">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">Carregando...</td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">Nenhum registro.</td>
                </tr>
              ) : (
                filteredRows.map((row: any) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-body text-gray-600">{scope.toUpperCase()}</td>
                    <td className="px-4 py-3 text-body font-bold text-gray-900">
                      {scope === 'power' ? row.power_name : scope === 'org' ? row.org_slug : 'GLOBAL'}
                    </td>
                    <td className="px-4 py-3 text-body text-gray-700">{scope === 'org' ? '-' : row.config_key}</td>
                    <td className="px-4 py-3 text-body text-gray-600">
                      {scope === 'org' ? '-' : `${row.valid_from} -> ${row.valid_to || 'Atual'}`}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => onEdit(row)}
                        disabled={loadingOrgId === row.id}
                        className="text-secondary-600 hover:text-secondary-800 text-body-xs font-bold disabled:opacity-50"
                      >
                        {loadingOrgId === row.id ? 'Carregando...' : 'Editar'}
                      </button>
                      {scope !== 'org' && (
                        <button onClick={() => onVersion(row)} className="text-success-700 hover:text-success-900 text-body-xs font-bold">
                          Nova versão
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
