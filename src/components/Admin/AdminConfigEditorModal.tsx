import React, { useState } from 'react';
import JsonEditor from './JsonEditor';
import { JsonObject } from '../../types/admin';
import { COMMON_POWER_KEYS, EditorState, Scope, today } from '../../pages/Admin/useAdminControlPanel';

interface AdminConfigEditorModalProps {
  editor: EditorState;
  setEditor: React.Dispatch<React.SetStateAction<EditorState>>;
  powerNames: string[];
  saving: boolean;
  onClose: () => void;
  onSave: () => void;
}

export default function AdminConfigEditorModal({
  editor,
  setEditor,
  powerNames,
  saving,
  onClose,
  onSave,
}: AdminConfigEditorModalProps) {
  const [benefitType, setBenefitType] = useState<'auxilio_alimentacao' | 'auxilio_preescolar'>('auxilio_alimentacao');
  const [benefitPeriod, setBenefitPeriod] = useState('');
  const [benefitValue, setBenefitValue] = useState('');

  const [adjPeriod, setAdjPeriod] = useState('');
  const [adjDate, setAdjDate] = useState(today());
  const [adjPct, setAdjPct] = useState('');
  const [adjLabel, setAdjLabel] = useState('');

  const addBenefitEntry = () => {
    const period = benefitPeriod.trim();
    const value = Number(benefitValue.replace(',', '.'));
    if (!period || !Number.isFinite(value) || value <= 0) return;

    const current = (editor.config_value || {}) as JsonObject;
    const nextType = { ...((current[benefitType] as JsonObject) || {}) };
    nextType[period] = value;
    setEditor((prev) => ({
      ...prev,
      config_value: { ...prev.config_value, [benefitType]: nextType },
    }));
    setBenefitPeriod('');
    setBenefitValue('');
  };

  const addAdjustmentEntry = () => {
    const period = adjPeriod.trim();
    const pct = Number(adjPct.replace(',', '.'));
    if (!period || !adjDate || !Number.isFinite(pct)) return;

    setEditor((prev) => ({
      ...prev,
      config_value: {
        ...prev.config_value,
        [period]: {
          date: adjDate,
          percentage: pct,
          label: adjLabel.trim(),
        },
      },
    }));
    setAdjPeriod('');
    setAdjPct('');
    setAdjLabel('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-5xl max-h-[92vh] overflow-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-h4 font-bold text-gray-900">
              {editor.mode === 'edit' ? 'Editar Registro' : editor.mode === 'version' ? 'Nova Versão de Configuração' : 'Novo Registro'}
            </h2>
            <p className="text-body text-gray-500">
              {editor.mode === 'version' ? 'Ao salvar, a versão atual será encerrada automaticamente.' : 'As mudanças passam a valer imediatamente após salvar.'}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">Fechar</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
          <select
            className="rounded-md border border-gray-300 p-2 text-body"
            value={editor.scope}
            onChange={(e) => setEditor((prev) => ({ ...prev, scope: e.target.value as Scope }))}
            disabled={editor.mode !== 'create'}
          >
            <option value="power">Power</option>
            <option value="global">Global</option>
            <option value="org">Org</option>
          </select>

          {editor.scope === 'power' && (
            <select
              className="rounded-md border border-gray-300 p-2 text-body"
              value={editor.power_name}
              onChange={(e) => setEditor((prev) => ({ ...prev, power_name: e.target.value }))}
            >
              {powerNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          )}

          {editor.scope !== 'org' && (
            <input
              className="rounded-md border border-gray-300 p-2 text-body"
              placeholder="config_key"
              value={editor.config_key}
              onChange={(e) => setEditor((prev) => ({ ...prev, config_key: e.target.value }))}
              list={editor.scope === 'power' ? 'power-key-options' : undefined}
            />
          )}
          <datalist id="power-key-options">
            {COMMON_POWER_KEYS.map((key) => (
              <option key={key} value={key} />
            ))}
          </datalist>

          {editor.scope === 'org' && (
            <>
              <input
                className="rounded-md border border-gray-300 p-2 text-body"
                placeholder="org_slug"
                value={editor.org_slug}
                onChange={(e) => setEditor((prev) => ({ ...prev, org_slug: e.target.value }))}
              />
              <input
                className="rounded-md border border-gray-300 p-2 text-body"
                placeholder="org_name"
                value={editor.org_name}
                onChange={(e) => setEditor((prev) => ({ ...prev, org_name: e.target.value }))}
              />
              <input
                className="rounded-md border border-gray-300 p-2 text-body"
                placeholder="power_name"
                value={editor.power_name}
                onChange={(e) => setEditor((prev) => ({ ...prev, power_name: e.target.value }))}
              />
            </>
          )}

          {editor.scope !== 'org' && (
            <>
              <input
                type="date"
                className="rounded-md border border-gray-300 p-2 text-body"
                value={editor.valid_from}
                onChange={(e) => setEditor((prev) => ({ ...prev, valid_from: e.target.value }))}
              />
              <input
                type="date"
                className="rounded-md border border-gray-300 p-2 text-body"
                value={editor.valid_to || ''}
                onChange={(e) => setEditor((prev) => ({ ...prev, valid_to: e.target.value || null }))}
              />
            </>
          )}
        </div>

        {editor.scope === 'power' && editor.config_key === 'benefits' && (
          <div className="mt-4 p-4 rounded-lg border border-secondary-200 bg-secondary-50">
            <p className="text-body font-bold text-secondary-800 mb-3">Atalho: adicionar benefício sem editar JSON manual</p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <select className="rounded-md border border-gray-300 p-2 text-body" value={benefitType} onChange={(e) => setBenefitType(e.target.value as any)}>
                <option value="auxilio_alimentacao">auxilio_alimentacao</option>
                <option value="auxilio_preescolar">auxilio_preescolar</option>
              </select>
              <input
                className="rounded-md border border-gray-300 p-2 text-body"
                placeholder="periodo (ex: 2026_02)"
                value={benefitPeriod}
                onChange={(e) => setBenefitPeriod(e.target.value)}
              />
              <input
                className="rounded-md border border-gray-300 p-2 text-body"
                placeholder="valor"
                value={benefitValue}
                onChange={(e) => setBenefitValue(e.target.value)}
              />
              <button onClick={addBenefitEntry} className="rounded-md bg-secondary-600 text-white px-3 py-2 text-body-xs font-bold hover:bg-secondary-700">
                Adicionar/Atualizar
              </button>
            </div>
          </div>
        )}

        {editor.scope === 'power' && editor.config_key === 'adjustment_schedule' && (
          <div className="mt-4 p-4 rounded-lg border border-warning-200 bg-warning-50">
            <p className="text-body font-bold text-warning-900 mb-3">Atalho: adicionar período de referência/reajuste</p>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
              <input className="rounded-md border border-gray-300 p-2 text-body" placeholder="period (ex: 5)" value={adjPeriod} onChange={(e) => setAdjPeriod(e.target.value)} />
              <input type="date" className="rounded-md border border-gray-300 p-2 text-body" value={adjDate} onChange={(e) => setAdjDate(e.target.value)} />
              <input className="rounded-md border border-gray-300 p-2 text-body" placeholder="percentual (ex: 0.08)" value={adjPct} onChange={(e) => setAdjPct(e.target.value)} />
              <input className="rounded-md border border-gray-300 p-2 text-body" placeholder="label" value={adjLabel} onChange={(e) => setAdjLabel(e.target.value)} />
              <button onClick={addAdjustmentEntry} className="rounded-md bg-warning-700 text-white px-3 py-2 text-body-xs font-bold hover:bg-warning-800">
                Adicionar
              </button>
            </div>
          </div>
        )}

        <div className="mt-4">
          <JsonEditor
            value={editor.scope === 'org' ? editor.configuration : editor.config_value}
            onChange={(value) => {
              if (editor.scope === 'org') {
                setEditor((prev) => ({ ...prev, configuration: value }));
              } else {
                setEditor((prev) => ({ ...prev, config_value: value }));
              }
            }}
          />
        </div>

        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-md text-body text-gray-700 bg-white hover:bg-gray-50">
            Cancelar
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="px-4 py-2 rounded-md text-body text-white bg-secondary-500 hover:bg-secondary-700 disabled:opacity-60"
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  );
}
