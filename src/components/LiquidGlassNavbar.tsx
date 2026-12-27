import type { MouseEventHandler } from 'react';
import type { MachineKind } from '../domain';
import { MODEL_SHORT } from '../format';

const KINDS: MachineKind[] = ['dfa', 'nfa', 'pda', 'tm', 'cfg'];
const MODEL_DESCRIPTIONS: Record<MachineKind, string> = {
  dfa: 'Un símbolo, un camino.',
  nfa: 'Varios caminos, una posibilidad.',
  pda: 'Una memoria en forma de pila.',
  tm: 'Lee, escribe y vuelve atrás.',
  cfg: 'Reglas de producción y árboles de derivación.',
};

export default function LiquidGlassNavbar({
  kind,
  onSelectModel,
  onGoHome,
}: {
  kind: MachineKind;
  onSelectModel: (kind: MachineKind) => void;
  onGoHome: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <div className="liquid-navbar-shell" role="banner">
      <div className="nimbus-glass" aria-hidden="true" />

      <a
        className="liquid-home-btn"
        href={import.meta.env.BASE_URL}
        aria-label="Inicio"
        onClick={(event) => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onGoHome(event);
        }}
      >
        <svg className="liquid-nav-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </a>

      <span className="liquid-nav-divider" aria-hidden="true" />

      <nav
        className="model-nav nimbus-nav"
        data-model={kind}
        data-tone="light"
        aria-label="Tipo de modelo"
      >
        {KINDS.map((item) => {
          const isActive = item === kind;
          return (
            <button
              key={item}
              type="button"
              className={`nimbus-item${isActive ? ' active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectModel(item)}
            >
              <span className="model-abbr">{MODEL_SHORT[item]}</span>
              <span className="sr-only model-description"> {MODEL_DESCRIPTIONS[item]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
