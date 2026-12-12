import React, { useEffect, useState } from 'react';
import AdminPagination from '../components/Admin/AdminPagination';
import type { AdminPage } from '../services/admin/adminPagination';
import ConfigTable from '../components/Admin/ConfigTable';
import JsonEditor from '../components/Admin/JsonEditor';
import { AdminService } from '../services/admin/AdminService';
import { configService } from '../services/config';
import { OrgConfig, OrgConfigSummary } from '../types/admin';
import DeclarativePayrollConfigHelp, { newDeclarativePayrollConfig } from '../components/Admin/DeclarativePayrollConfigHelp';
import { DECLARATIVE_PAYROLL_KEYS, validateDeclarativePayrollConfig } from '../services/admin/remunerationConfigValidation';

export default function AdminOrg() {
  const [configs, setConfigs] = useState<AdminPage<OrgConfigSummary>>({ data: [], page: 1, hasNext: false });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<OrgConfig | null>(null);
  const [editValue, setEditValue] = useState(editing?.configuration || {});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [jsonValid, setJsonValid] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loadingEditor, setLoadingEditor] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    AdminService.listOrgConfigs(page, search).then(result => {
      if (!cancelled) {
        setConfigs(result);
        if (result.page !== page) setPage(result.page);
      }
    }).catch((err: Error) => {
      if (!cancelled) setLoadError(err.message);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [page, search, revision]);

  const openEditor = async (id: string) => {
    if (loadingEditor) return;
    setLoadingEditor(true);
    setEditorError(null);
    try {
      const row = await AdminService.getOrgConfigById(id);
      if (!row) throw new Error('Órgão não encontrado.');
      setEditing(row);
      setEditValue(row.configuration ?? {});
      setJsonValid(true);
      setSaveError(null);
    } catch (err) {
      setEditorError((err as Error).message);
    } finally {
      setLoadingEditor(false);
    }
  };

  const handleSave = async () => {
    if (!editing || !jsonValid) return;
    setSaveError(null);
    try {
      for (const key of DECLARATIVE_PAYROLL_KEYS) {
        if (editValue[key] !== undefined) validateDeclarativePayrollConfig(key, editValue[key]);
      }
    } catch (err) {
      setSaveError((err as Error).message);
      return;
    }
    const confirmed = window.confirm('Essa alteração impacta os cálculos imediatamente. Deseja continuar?');
    if (!confirmed) return;

    setSaving(true);
    try {
      const payload = {
        id: editing.id,
        org_slug: editing.org_slug,
        org_name: editing.org_name,
        power_name: editing.power_name,
        configuration: editValue,
      };
      await AdminService.upsertOrgConfig(payload);
      configService.clearCache();
      setPage(configs.page);
      setRevision(value => value + 1);
      setEditing(null);
    } catch (err) {
      setSaveError((err as Error).message || 'Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-h4 font-bold text-gray-900">Admin - Órgãos</h1>
            <p className="text-body text-gray-500">Edite overrides específicos por órgão.</p>
          </div>
          <div className="w-full md:w-72">
            <input
              className="w-full rounded-md border border-gray-300 p-2 text-body"
              placeholder="Buscar órgão..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        </div>

        {editorError && <p role="alert" className="text-error-600">{editorError}</p>}
        {loadError ? (
          <div role="alert"><p>{loadError}</p>
            <button type="button" onClick={() => setRevision(value => value + 1)}>Tentar novamente</button>
          </div>
        ) : loading || loadingEditor ? (
          <div className="p-8 text-center text-gray-500">Carregando dados...</div>
        ) : (
          <>
            <ConfigTable kind="org" rows={configs.data} onEdit={row => void openEditor(row.id)} />
            <AdminPagination page={configs.page} hasNext={configs.hasNext} onChange={setPage} />
          </>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-h4 font-bold text-gray-900">Editar {editing.org_slug}</h2>
                <p className="text-body-xs text-gray-500">{editing.org_name} ({editing.power_name})</p>
              </div>
              <button onClick={() => setEditing(null)} className="text-gray-500 hover:text-gray-700">Fechar</button>
            </div>

            <DeclarativePayrollConfigHelp overrides={editValue}
              onAdd={jsonValid ? key => setEditValue(current => ({ ...current, [key]: newDeclarativePayrollConfig(key) })) : undefined} />
            <JsonEditor label="JSON da configuração do órgão" value={editValue} onChange={setEditValue} onValidityChange={setJsonValid} />
            {saveError && <p role="alert" className="mt-3 text-error-600">{saveError}</p>}

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setEditing(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-body text-gray-700 bg-white hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !jsonValid}
                className="px-4 py-2 rounded-md text-body text-white bg-secondary-500 hover:bg-secondary-700 disabled:opacity-60"
              >
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
