import React from 'react';
import { Link } from 'react-router-dom';
import AdminConfigEditorModal from '../components/Admin/AdminConfigEditorModal';
import AdminControlConfigTable from '../components/Admin/AdminControlConfigTable';
import DonationSettingsCard from '../components/Admin/DonationSettingsCard';
import { useAdminControlPanel } from './Admin/useAdminControlPanel';

export default function AdminControlPanel() {
  const {
    scope,
    setScope,
    loading,
    loadingOrgId,
    error,
    powerFilter,
    setPowerFilter,
    keyFilter,
    setKeyFilter,
    orgFilter,
    setOrgFilter,
    powerNames,
    filteredRows,
    editorOpen,
    setEditorOpen,
    editor,
    setEditor,
    saving,
    openCreate,
    openEdit,
    openVersionFromActive,
    save,
  } = useAdminControlPanel();

  return (
    <div className="min-h-screen bg-gray-100 p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-h4 font-bold text-gray-900">Painel de Controle de Configurações</h1>
              <p className="text-body text-gray-500">
                Atualize regras e valores no banco em tempo real. Não precisa commit/push/deploy para ajustes de tabela.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/admin/hub" className="px-3 py-2 rounded-md border border-gray-300 text-body text-gray-600 hover:bg-gray-50">
                Diagnostico
              </Link>
              <button
                onClick={openCreate}
                className="px-4 py-2 rounded-md text-body text-white bg-secondary-500 hover:bg-secondary-700"
              >
                Novo Registro
              </button>
            </div>
          </div>
        </div>

        <DonationSettingsCard />

        <AdminControlConfigTable
          scope={scope}
          setScope={setScope}
          powerFilter={powerFilter}
          setPowerFilter={setPowerFilter}
          keyFilter={keyFilter}
          setKeyFilter={setKeyFilter}
          orgFilter={orgFilter}
          setOrgFilter={setOrgFilter}
          powerNames={powerNames}
          filteredRows={filteredRows}
          loading={loading}
          loadingOrgId={loadingOrgId}
          error={error}
          onEdit={openEdit}
          onVersion={openVersionFromActive}
        />
      </div>

      {editorOpen && (
        <AdminConfigEditorModal
          editor={editor}
          setEditor={setEditor}
          powerNames={powerNames}
          saving={saving}
          onClose={() => setEditorOpen(false)}
          onSave={save}
        />
      )}
    </div>
  );
}
