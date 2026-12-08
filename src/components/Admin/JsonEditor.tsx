import React, { useEffect, useRef, useState } from 'react';
import { JsonObject } from '../../types/admin';

interface JsonEditorProps {
  value: JsonObject;
  onChange: (value: JsonObject) => void;
  onValidityChange?: (valid: boolean) => void;
  label?: string;
  className?: string;
}

export default function JsonEditor({ value, onChange, onValidityChange, label, className }: JsonEditorProps) {
  const lastEmitted = useRef<JsonObject>();
  const [text, setText] = useState(() => JSON.stringify(value ?? {}, null, 2));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (value === lastEmitted.current) return;
    setText(JSON.stringify(value ?? {}, null, 2));
    setError(null);
    onValidityChange?.(true);
  }, [value, onValidityChange]);

  const handleChange = (next: string) => {
    setText(next);
    try {
      const parsed = JSON.parse(next);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        setError('JSON deve ser um objeto válido.');
        onValidityChange?.(false);
        return;
      }
      setError(null);
      onValidityChange?.(true);
      lastEmitted.current = parsed as JsonObject;
      onChange(lastEmitted.current);
    } catch (err) {
      setError((err as Error).message);
      onValidityChange?.(false);
    }
  };

  return (
    <div>
      {error && (
        <div className="mb-2 text-body-xs text-error-600 font-bold bg-error-50 px-2 py-1 rounded border border-error-200">
          JSON inválido: {error}
        </div>
      )}
      <textarea
        aria-label={label}
        aria-invalid={Boolean(error)}
        rows={18}
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        className={className || 'font-mono text-body-xs w-full p-4 rounded-md border shadow-sm focus:ring-secondary-500 focus:border-secondary-500 border-gray-300 bg-gray-50'}
      />
    </div>
  );
}
