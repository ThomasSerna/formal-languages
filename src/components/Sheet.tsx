import { useLayoutEffect, useRef, type ReactNode } from 'react';
import './Sheet.css';

export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref} className="sheet" aria-label={title}
      onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation(); }}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.currentTarget === event.target) onClose(); }}
    >
      <div>
        <header>
          <h2>{title}</h2>
          <button type="button" className="text-button" aria-label="Cerrar" onClick={onClose}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16" /></svg>
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
