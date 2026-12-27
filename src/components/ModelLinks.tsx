import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Machine } from '../domain';
import { MODEL_SHORT } from '../format';
import { createModelLink, INVALID_LINK, readModelLink } from '../share';
import Sheet from './Sheet';
import './ModelLinks.css';

export type LinkAction = 'share' | 'save' | 'close';

export function LinkActions({ shared, onAction }: { shared: boolean; onAction: (action: LinkAction) => void }) {
  return <>
    <button type="button" onClick={() => onAction('share')}>Compartir o cargar enlace</button>
    {shared && <>
      <button type="button" onClick={() => onAction('save')}>Guardar como borrador</button>
      <button type="button" onClick={() => onAction('close')}>Cerrar copia del enlace</button>
    </>}
    <hr />
  </>;
}

export default function ModelLinks({ machine, onLoad, onClose }: {
  machine: Machine;
  onLoad: (machine: Machine, hash: string) => void;
  onClose: () => void;
}) {
  const [link, setLink] = useState('');
  const [incoming, setIncoming] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let active = true;
    createModelLink(machine).then(
      url => { if (active) setLink(url); },
      () => { if (active) setFeedback('No se pudo generar el enlace de este modelo.'); },
    );
    return () => { active = false; };
  }, [machine]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setFeedback('Enlace copiado.');
    } catch {
      field.current?.select();
      setFeedback('El navegador bloqueó la copia. El enlace está seleccionado para copiarlo manualmente.');
    }
  }

  async function load(event: FormEvent) {
    event.preventDefault();
    if (loading || !incoming.trim()) return;
    setLoading(true);
    try {
      const model = await readModelLink(incoming);
      if (dialog.current) onLoad(model, new URL(incoming).hash);
    } catch {
      setError(INVALID_LINK);
      setLoading(false);
    }
  }

  return (
    <Sheet title="Compartir por enlace" onClose={onClose}>
      <div className="model-links">
        <label htmlFor="model-link">
          <span>{MODEL_SHORT[machine.kind]}</span>
          {machine.name || 'Modelo sin nombre'}
        </label>
        <div className="link-row">
          <input id="model-link" ref={field} aria-label="Enlace del modelo" readOnly value={link} onFocus={event => event.target.select()} />
          <button type="button" className="primary" disabled={!link} onClick={copy}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M13 4V3a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v8a1 1 0 0 0 1 1h1"/></svg>
            Copiar enlace
          </button>
        </div>
        <p role="status">{feedback}</p>
        <form ref={dialog} onSubmit={load}>
          <label htmlFor="incoming-link">Cargar desde un enlace</label>
          <div className="link-row">
            <input id="incoming-link" value={incoming} placeholder="Pegar enlace" autoComplete="off" spellCheck={false}
              inputMode="url" aria-invalid={!!error} disabled={loading}
              onChange={event => { setError(''); setIncoming(event.target.value); }} />
            <button type="submit" disabled={loading || !incoming.trim()}>Cargar</button>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      </div>
    </Sheet>
  );
}
