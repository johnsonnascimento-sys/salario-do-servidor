import React, { useEffect, useMemo, useState } from 'react';
import ConfigTable from '../components/Admin/ConfigTable';
import JsonEditor from '../components/Admin/JsonEditor';
import { AdminService } from '../services/admin/AdminService';
import { configService } from '../services/config';
import { PowerConfig, UpsertPowerConfigDTO } from '../types/admin';
import ConfigVersionDateField from '../components/Admin/ConfigVersionDateField';
import { configurationToday, validateConfigStartDate, validateConfigVersionDate } from '../services/admin/configVersionValidation';
import DeclarativePayrollConfigHelp, { declarativePayrollKeyLabel, newDeclarativePayrollConfig } from '../components/Admin/DeclarativePayrollConfigHelp';
import { DECLARATIVE_PAYROLL_KEYS, isDeclarativePayrollKey, validateDeclarativePayrollConfig } from '../services/admin/remunerationConfigValidation';

export default function AdminPower() {
  const [configs, setConfigs] = useState<PowerConfig[]>([]);
  const [orgPowers, setOrgPowers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<UpsertPowerConfigDTO | null>(null);
  const [editValue, setEditValue] = useState<PowerConfig['config_value']>({});
  const [jsonValid, setJsonValid] = useState(true);
  const [saving, setSaving] = useState(false);
  const [versionDate, setVersionDate] = useState(configurationToday);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [selectedPower, setSelectedPower] = useState('');

  const loadConfigs = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [data, orgs] = await Promise.all([AdminService.listPowerConfigs(), AdminService.listOrgConfigSummaries()]);
      setConfigs(data);
      setOrgPowers(orgs.map(org => org.power_name).filter(Boolean));
    } catch (err) {
      setLoadError((err as Error).message || 'Erro ao carregar as configurações.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfigs();
  }, []);

  const openEditor = (row: UpsertPowerConfigDTO) => {
    setEditing(row);
    setEditValue(row.config_value);
    setVersionDate(configurationToday());
    setJsonValid(true);
    setSaveError(null);
  };

  const powers = useMemo(() => {
    const unique = new Set([...configs.map((item) => item.power_name), ...orgPowers]);
    return Array.from(unique).sort();
  }, [configs, orgPowers]);

  const filtered = useMemo(() => {
    if (!selectedPower) return configs;
    return configs.filter((item) => item.power_name === selectedPower);
  }, [configs, selectedPower]);

  const dateError = editing?.id
    ? validateConfigVersionDate(editing, versionDate)
    : validateConfigStartDate(versionDate);
  const missingKeys = selectedPower
    ? DECLARATIVE_PAYROLL_KEYS.filter(key => !filtered.some(row => row.config_key === key && row.valid_to === null))
    : [];
  const declarativeKey = editing && isDeclarativePayrollKey(editing.config_key) ? editing.config_key : undefined;

  const handleSave = async () => {
    if (!editing || !jsonValid) return;
    if (dateError) { setSaveError(dateError); return; }
    try {
      validateDeclarativePayrollConfig(editing.config_key, editValue);
    } catch (err) {
      setSaveError((err as Error).message);
      return;
    }
    const confirmed = window.confirm('Essa alteracao impacta os calculos imediatamente. Deseja continuar?');
    if (!confirmed) return;

    setSaving(true);
    setSaveError(null);
    try {
      const payload = {
        power_name: editing.power_name,
        config_key: editing.config_key,
        config_value: editValue,
        valid_from: versionDate,
        valid_to: null,
      };
      if (editing.id) await AdminService.versionPowerConfig({ ...payload, previous_id: editing.id });
      else await AdminService.upsertPowerConfig(payload);
      configService.clearCache();
      await loadConfigs();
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
            <h1 className="text-h4 font-bold text-gray-900">Admin - Regras por Poder</h1>
            <p className="text-body text-gray-500">Filtre por poder e edite configuracoes.</p>
          </div>
          <div className="w-full md:w-72">
            <select
              aria-label="Filtrar por poder"
              className="w-full rounded-md border border-gray-300 p-2 text-body"
              value={selectedPower}
              onChange={(e) => setSelectedPower(e.target.value)}
            >
              <option value="">Todos os poderes</option>
              {powers.map((power) => (
                <option key={power} value={power}>{power}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">Carregando dados...</div>
        ) : loadError ? (
          <p role="alert" className="p-4 text-error-600">{loadError}</p>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              {!selectedPower && <p className="text-body-xs text-gray-600">Selecione um poder para cadastrar perfil remuneratório ou subteto constitucional.</p>}
              {missingKeys.map(key => (
                <button key={key} type="button" onClick={() => openEditor({
                  power_name: selectedPower, config_key: key, config_value: newDeclarativePayrollConfig(key),
                  valid_from: configurationToday(), valid_to: null,
                })} className="rounded-md border border-secondary-600 px-3 py-2 text-body-xs font-semibold text-secondary-700">
                  Cadastrar {declarativePayrollKeyLabel[key].toLowerCase()}
                </button>
              ))}
            </div>
            <ConfigTable kind="power" rows={filtered} onEdit={row => openEditor(row as PowerConfig)} />
          </>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-h4 font-bold text-gray-900">{editing.id ? 'Editar' : 'Cadastrar'} {editing.power_name} / {editing.config_key}</h2>
                {editing.id && <p className="text-body-xs text-gray-500">Validade: {editing.valid_from}{' -> '}{editing.valid_to || 'Atual'}</p>}
              </div>
              <button onClick={() => setEditing(null)} className="text-gray-500 hover:text-gray-700">Fechar</button>
            </div>

            {editing.id ? <ConfigVersionDateField previous={editing} value={versionDate} onChange={setVersionDate} /> : (
              <label className="mb-4 block text-body font-medium">
                Início da vigência
                <input type="date" max={configurationToday()} value={versionDate}
                  aria-invalid={Boolean(dateError)} onChange={event => setVersionDate(event.target.value)}
                  className="mt-1 block rounded-md border border-gray-300 p-2" />
                {dateError && <span role="alert" className="text-body-xs text-error-600">{dateError}</span>}
              </label>
            )}
            {declarativeKey && <DeclarativePayrollConfigHelp configKey={declarativeKey} />}
            <JsonEditor label="JSON da configuração do poder" value={editValue} onChange={setEditValue} onValidityChange={setJsonValid} />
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
                disabled={saving || !jsonValid || Boolean(dateError)}
                className="px-4 py-2 rounded-md text-body text-white bg-secondary-500 hover:bg-secondary-700 disabled:opacity-60"
              >
                {saving ? 'Salvando...' : editing.id ? 'Criar nova versão' : 'Cadastrar configuração'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
