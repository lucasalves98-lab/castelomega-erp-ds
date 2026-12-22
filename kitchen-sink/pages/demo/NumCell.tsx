import { useRef, useState } from 'react';
import { formatNumber, Input } from '@ds';
import { parseEs } from './quoteEngine';

interface NumCellProps {
  label: string;
  value: number;
  decimals?: number;
  min?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/**
 * Celda numérica editable. Mientras se escribe manda el texto tal cual (no se
 * pierde ninguna tecla) y cada valor válido recalcula al momento; al salir se
 * formatea en es-ES. La selección al entrar es síncrona: diferirla a otro
 * frame borraría lo tecleado entretanto. Un texto no válido se descarta y vuelve el último valor.
 */
export function NumCell({ label, value, decimals = 2, min = 0, disabled = false, onChange }: NumCellProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const fresh = useRef(false);
  const read = (text: string): number | null => {
    const n = parseEs(text);
    if (n === null) return null;
    const rounded = Number(n.toFixed(decimals));
    return rounded >= min ? rounded : null;
  };
  return (
    <Input
      aria-label={label}
      size="sm"
      mono
      inputMode="decimal"
      autoComplete="off"
      disabled={disabled}
      className="co-demo-num"
      fieldClassName={draft !== null && read(draft) === null ? 'co-field--invalid' : undefined}
      value={draft ?? formatNumber(value, decimals)}
      onFocus={(e) => {
        setDraft(formatNumber(value, decimals));
        e.currentTarget.select();
        fresh.current = true;
      }}
      onMouseUp={(e) => {
        // El clic coloca el cursor después del foco: se repone la selección una vez.
        if (fresh.current && e.currentTarget.selectionStart === e.currentTarget.selectionEnd) e.currentTarget.select();
        fresh.current = false;
      }}
      onChange={(e) => {
        fresh.current = false;
        setDraft(e.target.value);
        const n = read(e.target.value);
        if (n !== null && n !== value) onChange(n);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
    />
  );
}
