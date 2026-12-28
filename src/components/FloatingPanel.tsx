import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import './FloatingPanel.css';

interface Props {
  id?: string;
  title: string;
  label?: string;
  closeLabel?: string;
  icon: string;
  iconOnly?: boolean;
  triggerClassName?: string;
  children: ReactNode;
}

const margin = 12;

function move(panel: HTMLElement, x: number, y: number) {
  const { clientWidth, clientHeight } = document.documentElement;
  panel.style.left = `${Math.max(margin, Math.min(x, clientWidth - panel.offsetWidth - margin))}px`;
  panel.style.top = `${Math.max(margin, Math.min(y, clientHeight - panel.offsetHeight - margin))}px`;
}

export default function FloatingPanel({ id, title, label = title, closeLabel, icon, iconOnly, triggerClassName, children }: Props) {
  const generatedId = useId();
  const panelId = id ? `${id}-content` : generatedId;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const moved = useRef(false);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    const surface = panel.current;
    const button = trigger.current;
    if (!surface || !button) return;

    // Leave the controls usable, even as the dock grows to show the tape or stack.
    const dock = button.closest<HTMLElement>('.simulation-dock')!;
    const other = Array.from(dock.querySelectorAll<HTMLElement>('.floating-panel'))
      .find(item => item !== surface && item.offsetWidth);
    const right = other
      ? other.offsetLeft + other.offsetWidth / 2 < window.innerWidth / 2
      : button.getBoundingClientRect().left > window.innerWidth / 2;
    const fit = () => {
      if (!surface.offsetWidth) return;
      const bottom = dock.getBoundingClientRect().top - margin;
      const top = Math.max(margin, Math.min(72, bottom - 260));
      surface.style.setProperty('--panel-space', `${Math.max(180, bottom - top)}px`);
      if (moved.current) {
        move(surface, surface.offsetLeft, surface.offsetTop);
      } else {
        move(surface, right ? window.innerWidth : margin, top);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !surface.offsetWidth) return;
      const focused = dock.querySelector('.floating-panel:focus-within');
      if (focused && focused !== surface) return;
      event.stopImmediatePropagation();
      close();
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(surface);
    observer.observe(dock);
    window.addEventListener('resize', fit);
    dock.addEventListener('keydown', closeOnEscape);
    surface.querySelector<HTMLElement>('.floating-handle')?.focus({ preventScroll: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fit);
      dock.removeEventListener('keydown', closeOnEscape);
      drag.current = null;
      moved.current = false;
    };
  }, [open]);

  const triggerClass = [
    iconOnly ? 'text-button floating-trigger floating-trigger--icon' : 'floating-trigger',
    triggerClassName,
  ].filter(Boolean).join(' ');

  return <>
    <button
      type="button" id={id && `${id}-toggle`} ref={trigger}
      className={triggerClass}
      aria-label={iconOnly ? label : undefined} title={iconOnly ? label : undefined}
      aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? panelId : undefined}
      onClick={() => setOpen(!open)}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={icon} />
      </svg>
      {!iconOnly && label}
    </button>
    {open && (
      <div id={panelId} role="dialog" aria-labelledby={`${panelId}-title`} className="floating-panel" ref={panel}>
        <header>
          <div
            className="floating-handle" role="group" tabIndex={0}
            aria-label="Mover ventana con las flechas del teclado" title="Arrastrar o mover con las flechas del teclado"
            onPointerDown={event => {
              if (event.button !== 0 || drag.current || !panel.current) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { id: event.pointerId, x: event.clientX - panel.current.offsetLeft, y: event.clientY - panel.current.offsetTop };
            }}
            onPointerMove={event => {
              const start = drag.current;
              if (start?.id === event.pointerId && panel.current) {
                moved.current = true;
                move(panel.current, event.clientX - start.x, event.clientY - start.y);
              }
            }}
            onLostPointerCapture={() => { drag.current = null; }}
            onKeyDown={event => {
              const surface = panel.current;
              if (!surface) return;
              const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
              const dy = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
              if (!dx && !dy) return;
              event.preventDefault();
              moved.current = true;
              move(surface, surface.offsetLeft + dx * 20, surface.offsetTop + dy * 20);
            }}
          >
            <svg width="14" height="20" viewBox="0 0 14 20" aria-hidden="true" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M4 4h0m6 0h0M4 10h0m6 0h0M4 16h0m6 0h0" />
            </svg>
            <h2 id={`${panelId}-title`}>{title}</h2>
          </div>
          <button type="button" className="text-button" aria-label={closeLabel ?? `Cerrar ${title.toLowerCase()}`} onClick={close}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="m4 4 12 12M4 16 16 4" />
            </svg>
          </button>
        </header>
        <div className="floating-content">{children}</div>
      </div>
    )}
  </>;
}
