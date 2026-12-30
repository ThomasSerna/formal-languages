import type { ReactNode } from 'react';
import type { Run } from '../engine';

interface SimulationInputProps {
  alphabet: string[];
  input: string;
  onInput: (word: string) => void;
  limit: number;
  error: string | null;
}

export function SimulationInput({ alphabet, input, onInput, limit, error }: SimulationInputProps) {
  const symbols = Array.from(input);
  return (
    <div className="simulation-input">
      <label htmlFor="input-word">Cadena<span className="sr-only"> de entrada</span></label>
      <div className="input-with-action">
        <input
          id="input-word" value={input} onChange={event => onInput(event.target.value)}
          placeholder="ε" spellCheck={false} autoComplete="off"
          aria-invalid={!!error} aria-describedby={error ? 'input-error' : 'input-help'}
        />
        <button
          type="button" disabled={!symbols.length} onClick={() => onInput(symbols.slice(0, -1).join(''))}
          aria-label="Borrar último símbolo" title="Borrar último símbolo"
        >
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M7 4h10v12H7l-5-6 5-6ZM9 7l5 6m0-6-5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button type="button" onClick={() => onInput('')} aria-label="Usar ε" title="Probar la cadena vacía">ε</button>
      </div>
      <div className="input-alphabet" role="group" aria-label="Añadir símbolos">
        <span aria-hidden="true">Σ</span>
        {alphabet.map(symbol => (
          <button
            key={symbol} type="button" disabled={symbols.length >= limit} onClick={() => onInput(input + symbol)}
            aria-label={`Añadir ${symbol}`} title={`Añadir ${symbol}`}
          >{symbol}</button>
        ))}
      </div>
      <p className="sr-only" id="input-help">Entrada vacía: ε. Hasta {limit} símbolos.</p>
    </div>
  );
}

export function RunStatus({ status, children }: { status: Run['status'] | 'idle'; children: ReactNode }) {
  return (
    <span className={`run-status ${status}`}>
      <svg key={status} className="status-dot" width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.5" />
        {status === 'accepted' || status === 'rejected'
          ? <path d={status === 'accepted' ? 'm6 10 3 3 5-6' : 'm7 7 6 6m0-6-6 6'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          : <circle cx="10" cy="10" r="3" fill="currentColor" />}
      </svg>
      {children}
    </span>
  );
}
