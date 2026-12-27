import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LIMITS, nextId, type CfgMachine, type CfgProduction, type Machine } from '../domain';
import {
  createInitialManualState, expandManualStep, formatProduction, formatRhs,
  groupProductionsByLeft, parseBnfRule, validateCfg, type ManualDerivationState,
} from '../cfg';
import { CFG_PRESETS, createBlankMachine } from '../examples';
import { symbolsFromField } from '../format';
import { exportMachine } from '../storage';
import CfgTree from './CfgTree';
import CfgTreeCanvas from './CfgTreeCanvas';
import CfgSimulation from './CfgSimulation';
import './CfgWorkspace.css';

interface CfgWorkspaceProps {
  machine: CfgMachine;
  input: string;
  onInput: (input: string) => void;
  onChangeMachine: (next: Machine) => string | null;
  onImportFile: (file?: File) => Promise<void>;
  notice: string;
  onNotice: (message: string) => void;
  simulationOpen: boolean;
  simulationPanel: HTMLElement | null;
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref} className="cfg-sheet" aria-label={title}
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

function GrammarEditor({ machine, initialRule, onEdit }: {
  machine: CfgMachine;
  initialRule: string;
  onEdit: (next: CfgMachine) => void;
}) {
  const [rule, setRule] = useState(initialRule);
  const [error, setError] = useState('');
  const bnf = useRef<HTMLInputElement>(null);
  const groups = groupProductionsByLeft(machine.nonterminals, machine.productions);
  const issues = validateCfg(machine);

  useLayoutEffect(() => {
    if (!initialRule) return;
    const frame = requestAnimationFrame(() => {
      bnf.current?.focus();
      bnf.current?.setSelectionRange(initialRule.length, initialRule.length);
    });
    return () => cancelAnimationFrame(frame);
  }, [initialRule]);

  const addRule = () => {
    const parsed = parseBnfRule(rule, machine.nonterminals, machine.alphabet);
    if (!parsed.rule) {
      setError(parsed.error ?? 'Regla inválida.');
      return;
    }
    const { left, alternatives } = parsed.rule;
    const productions = [...machine.productions];
    for (const right of alternatives) {
      if (!productions.some(prod => prod.left === left && prod.right.join('') === right.join(''))) {
        productions.push({ id: nextId(productions, 'c'), left, right });
      }
    }
    if (productions.length === machine.productions.length) {
      setError('Esa regla ya existe.');
      return;
    }
    const nonterminals = [...machine.nonterminals, ...parsed.discoveredNonterminals];
    if (nonterminals.length > LIMITS.cfgNonterminals || productions.length > LIMITS.cfgProductions) {
      setError(`La gramática admite hasta ${LIMITS.cfgNonterminals} no terminales y ${LIMITS.cfgProductions} reglas.`);
      return;
    }
    onEdit({
      ...machine, nonterminals, productions,
      alphabet: [...machine.alphabet, ...parsed.discoveredTerminals],
      startSymbol: machine.startSymbol || left,
    });
    setRule('');
    setError('');
    bnf.current?.focus();
  };

  return (
    <div className="cfg-edit">
      <label>Nombre de la gramática
        <input value={machine.name} maxLength={100} onChange={event => onEdit({ ...machine, name: event.target.value })} />
      </label>
      <form onSubmit={event => { event.preventDefault(); addRule(); }}>
        <label htmlFor="cfg-bnf-input">Agregar producción BNF</label>
        <div className="cfg-add-rule">
          <input
            ref={bnf} id="cfg-bnf-input" value={rule} placeholder="S → aSb | ε"
            spellCheck={false} autoComplete="off"
            onChange={event => { setRule(event.target.value); setError(''); }}
          />
          <button type="submit" className="primary">Agregar</button>
        </div>
        {error && <p role="alert" className="form-error">{error}</p>}
        <div className="input-alphabet" role="group" aria-label="Insertar símbolo en la regla">
          {['→', '|', 'ε', ...new Set([...machine.nonterminals, ...machine.alphabet])].map((symbol, i) => (
            <button key={i} type="button" aria-label={`Insertar ${symbol}`} onClick={() => {
              setRule(rule + (i < 2 ? ` ${symbol} ` : symbol));
              setError('');
              bnf.current?.focus();
            }}>{symbol}</button>
          ))}
        </div>
      </form>
      <div className="cfg-bnf-groups" role="group" aria-label="Producciones">
        {groups.map(group => (
          <div key={group.left} className="cfg-bnf-row">
            <code>{group.left} →</code>
            <div>
              {group.productions.map(prod => (
                <button
                  key={prod.id} type="button" aria-label={`Eliminar producción ${formatProduction(prod)}`}
                  onClick={() => onEdit({ ...machine, productions: machine.productions.filter(item => item.id !== prod.id) })}
                >
                  <code>{formatRhs(prod.right)}</code>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <details className="cfg-vocabulary">
        <summary>Vocabulario y símbolo inicial</summary>
        <label>No terminales N
          <input value={machine.nonterminals.join(' ')} onChange={event => {
            const nonterminals = symbolsFromField(event.target.value);
            if (nonterminals.length > LIMITS.cfgNonterminals) return;
            const startSymbol = nonterminals.includes(machine.startSymbol) ? machine.startSymbol : nonterminals[0] ?? '';
            onEdit({ ...machine, nonterminals, startSymbol });
          }} />
        </label>
        <label>Terminales Σ
          <input value={machine.alphabet.join(' ')} onChange={event => onEdit({ ...machine, alphabet: symbolsFromField(event.target.value) })} />
        </label>
        <label>Símbolo inicial
          <select value={machine.startSymbol} onChange={event => onEdit({ ...machine, startSymbol: event.target.value })}>
            {!machine.nonterminals.includes(machine.startSymbol) && <option value="">Elegir</option>}
            {machine.nonterminals.map(symbol => <option key={symbol}>{symbol}</option>)}
          </select>
        </label>
      </details>
      {issues.length > 0 && <ul className="cfg-problems" role="status">{issues.map((issue, i) => <li key={i}>{issue.message}</li>)}</ul>}
    </div>
  );
}

// Renaming, adding alternatives or changing unused symbols leaves every applied rule valid.
function keepsTree(state: ManualDerivationState, next: CfgMachine) {
  if (next.startSymbol !== state.root.symbol) return false;
  if (state.steps.length === 1) return true;
  const rules = new Map(next.productions.map(prod => [prod.id, prod]));
  return state.steps.every(({ production }) => {
    if (!production) return true;
    const rule = rules.get(production.id);
    return rule && rule.left === production.left && rule.right.join('') === production.right.join('');
  }) && Object.values(state.nodeMap).every(node =>
    node.isEpsilon || (node.isTerminal ? next.alphabet : next.nonterminals).includes(node.symbol),
  );
}

type Panel = 'grammar' | 'history';
type PopoverMenu = 'examples' | 'file';
type Confirmation = { message: string; action: string; proceed: () => void };

export default function CfgWorkspace({
  machine, input, onInput, onChangeMachine, onImportFile, notice, onNotice, simulationOpen, simulationPanel,
}: CfgWorkspaceProps) {
  const [history, setHistory] = useState(() => [createInitialManualState(machine)]);
  const [selectedId, setSelectedId] = useState<string | null>(history[0].root.id);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [openMenu, setOpenMenu] = useState<PopoverMenu | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [initialRule, setInitialRule] = useState('');
  const [preview, setPreview] = useState(0);
  const [resetCount, setResetCount] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const examplesMenuRef = useRef<HTMLDivElement>(null);
  const fileMenuRef = useRef<HTMLDivElement>(null);
  const examplesTriggerRef = useRef<HTMLButtonElement>(null);
  const fileTriggerRef = useRef<HTMLButtonElement>(null);

  const state = history[history.length - 1];
  const step = state.steps[state.steps.length - 1];
  const selected = selectedId ? state.nodeMap[selectedId] : undefined;
  const choices = machine.productions.filter(rule => rule.left === selected?.symbol);
  const complete = step.sentential.every(token => token.isTerminal);
  const issues = validateCfg(machine);
  const close = () => setPanel(null);

  const restart = (next: CfgMachine) => {
    const initial = createInitialManualState(next);
    setHistory([initial]);
    setSelectedId(initial.root.id);
    setResetCount(count => count + 1);
  };

  // Imported documents can arrive from the application's shared file handler.
  if (!keepsTree(state, machine)) restart(machine);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (openMenu === 'examples' && !examplesMenuRef.current?.contains(target)) setOpenMenu(null);
      if (openMenu === 'file' && !fileMenuRef.current?.contains(target)) setOpenMenu(null);
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [openMenu]);

  const edit = (next: CfgMachine) => {
    if (step.step && !keepsTree(state, next)) {
      setConfirmation({
        message: 'Este cambio afecta a una regla o un símbolo del árbol. Se reiniciará tu derivación.',
        action: 'Aplicar y reiniciar',
        proceed: () => { restart(next); onChangeMachine(next); },
      });
    } else {
      onChangeMachine(next);
    }
  };

  const replace = (next: CfgMachine, word: string) => {
    const proceed = () => {
      restart(next);
      onNotice(onChangeMachine(next) ?? '');
      onInput(word);
      close();
    };
    const unchangedPreset = CFG_PRESETS.some(preset => JSON.stringify(preset.machine) === JSON.stringify(machine));
    if (step.step || !unchangedPreset) {
      setConfirmation({
        message: 'Se reemplazará la gramática y se reiniciará el árbol. Puedes exportar tu borrador antes de continuar.',
        action: 'Reemplazar', proceed,
      });
    } else {
      proceed();
    }
  };

  const openEditor = (symbol?: string) => {
    setOpenMenu(null);
    setInitialRule(symbol ? `${symbol} → ` : '');
    setPanel('grammar');
  };

  const focusLeaf = (id?: string) => {
    requestAnimationFrame(() => {
      const leaf = canvas.current?.querySelector<HTMLButtonElement>(`button[data-node-id="${id}"]`);
      (leaf ?? undoButton.current)?.focus({ preventScroll: true });
    });
  };

  const apply = (rule: CfgProduction) => {
    if (!selected || step.step >= LIMITS.cfgDerivationSteps || issues.length) return;
    const next = expandManualStep(state, selected.id, rule, machine);
    setHistory([...history, next]);
    setSelectedId(null);
    focusLeaf(next.steps.at(-1)?.nextTargetNodeId);
  };

  const undo = () => {
    if (!step.expandedNodeId) return;
    setHistory(history.slice(0, -1));
    setSelectedId(step.expandedNodeId);
    focusLeaf(step.expandedNodeId);
  };

  const showHistory = (index: number) => {
    setOpenMenu(null);
    setPreview(index);
    setPanel('history');
  };

  return (
    <section className="cfg-workspace" aria-label="Construcción libre" data-testing={simulationOpen}>
      {notice && (
        <div role="status" className="cfg-notice">
          <span>{notice}</span>
          <button type="button" className="text-button" onClick={() => onNotice('')}>Cerrar aviso</button>
        </div>
      )}

      <div className="cfg-canvas" ref={canvas}>
        {machine.startSymbol ? (
          <CfgTreeCanvas
            tree={state.root}
            step={step}
            resetKey={`${resetCount}:${machine.startSymbol}`}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onInspect={id => showHistory(state.steps.findIndex(item => item.expandedNodeId === id))}
          >
            {issues.length && choices.length ? (
              <button type="button" onClick={() => openEditor()}>{issues[0].message}</button>
            ) : !choices.length ? (
              <button type="button" onClick={() => openEditor(selected?.symbol)}>Agregar regla</button>
            ) : step.step >= LIMITS.cfgDerivationSteps ? (
              <span role="status">Límite de {LIMITS.cfgDerivationSteps} pasos. Deshaz un paso para continuar.</span>
            ) : choices.map(rule => (
              <button key={rule.id} type="button" className="cfg-manual-option" onClick={() => apply(rule)}>
                {formatProduction(rule)}
              </button>
            ))}
          </CfgTreeCanvas>
        ) : (
          <div className="cfg-canvas-empty">
            <button type="button" onClick={() => openEditor()}>Elegir símbolo inicial</button>
          </div>
        )}
      </div>

      <div className="cfg-bottom-bar">
        <div className="cfg-bottom-left">
          <h1 className="cfg-watermark" title={machine.name || 'Gramática sin nombre'}>
            {machine.name || 'Gramática sin nombre'}
          </h1>
          <div className={`cfg-yield-bar${complete ? ' is-complete' : ''}`}>
            <div className="cfg-result" aria-live="polite" aria-atomic="true">
              {complete && <span>Cadena generada</span>}
              <code>
                {step.sentential.map(token => (
                  <span key={token.nodeId} className={token.isTerminal ? '' : 'is-pending'}>
                    {token.symbol}
                  </span>
                ))}
              </code>
            </div>
          </div>
        </div>

        <div className="cfg-toolbar" role="toolbar" aria-label="Herramientas de la gramática">
          <div className="cfg-history-group" role="group" aria-label="Controles de la derivación">
            <button type="button" ref={undoButton} onClick={undo} disabled={!step.step} aria-label="Deshacer" title="Deshacer">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4 3 8l4 4M4 8h8a5 5 0 1 1 0 10h-2" /></svg>
              <span>Deshacer</span>
            </button>
            <button type="button" onClick={() => showHistory(step.step)} aria-label="Historial" title="Historial">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 4v5h5M2.2 9a8 8 0 1 1 1 5M10 5v5l3 2" /></svg>
              <span>Historial</span>
            </button>
            <button
              type="button"
              className="cfg-reset"
              disabled={!step.step}
              aria-label="Reiniciar árbol"
              title="Reiniciar árbol"
              onClick={() => {
                setOpenMenu(null);
                setConfirmation({ message: 'Se borrarán todos los pasos de esta derivación.', action: 'Reiniciar árbol', proceed: () => restart(machine) });
              }}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 8a6 6 0 1 1 0 4M4 3v5h5" /></svg>
            </button>
          </div>

          <div className="cfg-grammar-group">
            <button type="button" className="cfg-pill-btn cfg-edit-btn" onClick={() => openEditor()} aria-label="Editar gramática">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3 13 10-10q1.5-1.5 3 0l1 1q1.5 1.5 0 3L7 17l-5 1zM12 4l4 4" /></svg>
              <span className="cfg-label-full">Editar gramática</span>
              <span className="cfg-label-compact" aria-hidden="true">Editar</span>
            </button>

            <div
              ref={examplesMenuRef}
              className="cfg-popover-wrap"
              onKeyDown={event => {
                if (event.key === 'Escape' && openMenu === 'examples') {
                  event.preventDefault();
                  event.stopPropagation();
                  setOpenMenu(null);
                  examplesTriggerRef.current?.focus();
                }
              }}
            >
              <button
                ref={examplesTriggerRef}
                type="button"
                className="cfg-pill-btn"
                aria-expanded={openMenu === 'examples'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu(current => current === 'examples' ? null : 'examples')}
              >
                Ejemplos
                <svg className="cfg-chevron" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="m4 5.5 3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {openMenu === 'examples' && (
                <div className="cfg-popover-menu cfg-examples-menu" role="group" aria-label="Ejemplos">
                  {CFG_PRESETS.map(preset => (
                    <button
                      key={preset.id}
                      type="button"
                      className={machine.name === preset.machine.name ? 'is-current' : undefined}
                      aria-label={preset.label}
                      onClick={() => {
                        setOpenMenu(null);
                        replace(structuredClone(preset.machine), preset.sampleInput);
                      }}
                    >
                      <span>{preset.label}</span>
                      <code>{preset.description}</code>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div
              ref={fileMenuRef}
              className="cfg-popover-wrap"
              onKeyDown={event => {
                if (event.key === 'Escape' && openMenu === 'file') {
                  event.preventDefault();
                  event.stopPropagation();
                  setOpenMenu(null);
                  fileTriggerRef.current?.focus();
                }
              }}
            >
              <button
                ref={fileTriggerRef}
                type="button"
                className="cfg-pill-btn"
                aria-expanded={openMenu === 'file'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu(current => current === 'file' ? null : 'file')}
              >
                Archivo
                <svg className="cfg-chevron" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="m4 5.5 3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {openMenu === 'file' && (
                <div className="cfg-popover-menu cfg-file-menu-actions" role="group" aria-label="Archivo">
                  <button type="button" onClick={() => { setOpenMenu(null); file.current?.click(); }}>Importar</button>
                  <button type="button" onClick={() => { exportMachine(machine); setOpenMenu(null); fileTriggerRef.current?.focus(); }}>Exportar JSON</button>
                  <hr />
                  <button type="button" onClick={() => { setOpenMenu(null); replace(structuredClone(CFG_PRESETS[0].machine), CFG_PRESETS[0].sampleInput); }}>Cargar ejemplo</button>
                  <button type="button" onClick={() => { setOpenMenu(null); replace(createBlankMachine('cfg') as CfgMachine, ''); }}>Crear desde cero</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {panel === 'grammar' && (
        <Sheet title="Editar gramática" onClose={close}>
          <GrammarEditor machine={machine} onEdit={edit} initialRule={initialRule} />
        </Sheet>
      )}
      <input
        hidden ref={file} type="file" accept=".json,application/json" aria-label="Importar gramática JSON"
        onChange={event => {
          const selectedFile = event.target.files?.[0];
          event.target.value = '';
          if (!selectedFile) return;
          const proceed = () => { close(); void onImportFile(selectedFile); };
          if (step.step) setConfirmation({ message: 'Al importar se puede perder tu derivación actual.', action: 'Importar', proceed });
          else proceed();
        }}
      />
      {panel === 'history' && (
        <Sheet title="Historial" onClose={close}>
          <CfgTree tree={state.root} step={state.steps[preview]} label={`Árbol en el paso ${preview}`} />
          <div className="cfg-step-list">
            {state.steps.map(item => (
              <button key={item.step} type="button" aria-current={preview === item.step ? 'step' : undefined} onClick={() => setPreview(item.step)}>
                <small>{item.step}</small>
                <code>{item.formula}</code>
                {item.production && <code>{formatProduction(item.production)}</code>}
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {confirmation && (
        <Sheet title="Confirmar cambio" onClose={() => setConfirmation(null)}>
          <p>{confirmation.message}</p>
          <div className="cfg-confirm">
            {confirmation.action === 'Reemplazar' && <button type="button" onClick={() => exportMachine(machine)}>Exportar borrador</button>}
            <button type="button" onClick={() => setConfirmation(null)}>Cancelar</button>
            <button type="button" className="primary" onClick={() => { confirmation.proceed(); setConfirmation(null); }}>{confirmation.action}</button>
          </div>
        </Sheet>
      )}
      {simulationPanel && createPortal(
        <CfgSimulation machine={machine} input={input} onInput={onInput} open={simulationOpen} />,
        simulationPanel,
      )}
    </section>
  );
}
