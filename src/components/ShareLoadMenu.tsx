import { useEffect, useRef, useState } from 'react';
import type { Machine } from '../domain';
import type { MachinePreset } from '../examples';
import { LinkActions, type LinkAction } from './ModelLinks';
import './ShareLoadMenu.css';

type MenuView = 'main' | 'examples';

interface ShareLoadMenuProps<M extends Machine> {
  presets: readonly MachinePreset<M>[];
  currentName: string;
  shared: boolean;
  onLinkAction: (action: LinkAction) => void;
  onSelectPreset: (preset: MachinePreset<M>) => void;
  onCreateBlank: () => void;
  resetKey?: string;
}

export default function ShareLoadMenu<M extends Machine>({
  presets,
  currentName,
  shared,
  onLinkAction,
  onSelectPreset,
  onCreateBlank,
  resetKey,
}: ShareLoadMenuProps<M>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuView, setMenuView] = useState<MenuView>('main');
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const examplesTriggerRef = useRef<HTMLButtonElement>(null);
  const examplesBackRef = useRef<HTMLButtonElement>(null);

  const closeMenu = () => {
    setMenuOpen(false);
    setMenuView('main');
  };

  useEffect(() => {
    closeMenu();
  }, [resetKey]);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) closeMenu();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      closeMenu();
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [menuOpen]);

  return (
    <div ref={wrapRef} className="share-load-wrap">
      <button
        ref={triggerRef}
        type="button"
        className="share-load-trigger"
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        onClick={() => {
          if (menuOpen) closeMenu();
          else {
            setMenuView('main');
            setMenuOpen(true);
          }
        }}
      >
        Compartir y cargar
        <svg className="share-load-chevron" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="m4 5.5 3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {menuOpen && menuView === 'main' && (
        <div className="share-load-popover share-load-main" role="group" aria-label="Compartir y cargar">
          <LinkActions
            shared={shared}
            onAction={action => {
              closeMenu();
              triggerRef.current?.focus();
              onLinkAction(action);
            }}
          />
          <button
            ref={examplesTriggerRef}
            type="button"
            className="share-load-submenu-trigger"
            onClick={event => {
              setMenuView('examples');
              if (event.detail === 0) requestAnimationFrame(() => examplesBackRef.current?.focus());
            }}
          >
            <span>Ejemplos</span>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="m5.5 4 3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => {
              closeMenu();
              onCreateBlank();
            }}
          >
            Crear desde cero
          </button>
        </div>
      )}

      {menuOpen && menuView === 'examples' && (
        <div className="share-load-popover share-load-examples" role="group" aria-label="Ejemplos">
          <div className="share-load-submenu-header">
            <button
              ref={examplesBackRef}
              type="button"
              className="share-load-submenu-back"
              onClick={event => {
                setMenuView('main');
                if (event.detail === 0) requestAnimationFrame(() => examplesTriggerRef.current?.focus());
              }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="m8.5 4-3 3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Volver</span>
            </button>
          </div>
          <hr />
          {presets.map(preset => (
            <button
              key={preset.id}
              type="button"
              className={`share-load-example-item${currentName === preset.machine.name ? ' is-current' : ''}`}
              aria-label={preset.label}
              onClick={() => {
                closeMenu();
                onSelectPreset(preset);
              }}
            >
              <span>{preset.label}</span>
              <code>{preset.description}</code>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
