import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { nextId, type CfgMachine, type Machine, type MachineKind, type State, type TmMachine } from './domain';
import { createRun, stepRun, validateInput, validateMachine } from './engine';
import type { Run } from './engine';
import { createBlankMachine, EXAMPLES, EXAMPLE_INPUTS } from './examples';
import { loadDraft, saveDraft } from './storage';
import { createModelLink, INVALID_LINK, isModelHash, readModelLink } from './share';
import { MODEL_SHORT } from './format';
import GraphEditor, { type SavedGraphViewport } from './components/GraphEditor';
import type { PopupAnchor } from './components/AnchoredPopup';
import TmTableEditor from './components/TmTableEditor';
import TmViewSwitch, { type TmViewMode } from './components/TmViewSwitch';
import CfgWorkspace from './components/CfgWorkspace';
import ModelLinks, { LinkActions, type LinkAction } from './components/ModelLinks';
import Sheet from './components/Sheet';
import Inspector from './components/Inspector';
import Simulator from './components/Simulator';
import FormalDefinition from './components/FormalDefinition';
import ModelTheory from './components/ModelTheory';
import LanguageProof from './components/LanguageProof';
import type { ProofActivity } from './components/LanguageProof';
import LandingHero from './components/LandingHero';
import LiquidGlassNavbar from './components/LiquidGlassNavbar';
import './pageTransition.css';
import { semanticKey } from './languages';

const KINDS: MachineKind[] = ['dfa', 'nfa', 'pda', 'tm', 'cfg'];
const HOME_PATH = import.meta.env.BASE_URL;
const LAB_PATH = `${HOME_PATH}lab`;

function viewFromLocation() {
  const { pathname, hash } = window.location;
  return pathname === LAB_PATH || pathname === `${LAB_PATH}/` || pathname === `${LAB_PATH}/index.html` || hash === '#lab' || isModelHash(hash)
    ? 'lab' : 'landing';
}

function linkFromLocation() {
  return isModelHash(window.location.hash) ? window.location.href : null;
}

function clearModelLink() {
  window.history.replaceState(null, '', LAB_PATH + window.location.search);
}

type TapeChange = { index: number; before: string | undefined; after: string | undefined };
type Entry = { run: Run; change?: TapeChange };
type Simulation = { current: Run; entries: Entry[]; cursor: number };
type Panel = 'simulation' | 'proof' | 'formal';
const PANELS: { id: Panel; label: string; compact: string; icon: string }[] = [
  { id: 'simulation', label: 'Probar cadena', compact: 'Probar', icon: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM10 8l6 4-6 4Z' },
  { id: 'proof', label: 'Comprobar lenguaje', compact: 'Comprobar', icon: 'M4 5h16M4 10h10M4 15h6m3 2 3 3 5-6' },
  { id: 'formal', label: 'Definición formal', compact: 'Definición', icon: 'M9 3C3 3 9 12 3 12c6 0 0 9 6 9M15 3c6 0 0 9 6 9-6 0 0 9-6 9' },
];

// Keep tape edits, not a complete copy of a growing tape for every history entry.
function historyRun(run: Run): Run {
  return { ...run, configurations: run.configurations.map(({ tape: _tape, ...config }) => config) };
}
function tapeChange(before: Run, after: Run): TapeChange | undefined {
  const index = before.configurations[0]?.head;
  if (index === undefined) return undefined;
  const previous = before.configurations[0]?.tape?.[index];
  const next = after.configurations[0]?.tape?.[index];
  return previous === next ? undefined : { index, before: previous, after: next };
}
function seekSimulation(sim: Simulation, target: number): Simulation {
  if (target === sim.cursor) return sim;
  const tape = sim.current.configurations[0]?.tape;
  if (!tape) return { ...sim, cursor: target, current: sim.entries[target].run };
  const restored = { ...tape };
  const direction = target > sim.cursor ? 1 : -1;
  for (let cursor = sim.cursor; cursor !== target; cursor += direction) {
    const change = sim.entries[direction > 0 ? cursor + 1 : cursor].change;
    if (change) {
      const value = direction > 0 ? change.after : change.before;
      if (value === undefined) delete restored[change.index]; else restored[change.index] = value;
    }
  }
  const current = sim.entries[target].run;
  return { ...sim, cursor: target, current: { ...current, configurations: current.configurations.map(config => ({ ...config, tape: restored })) } };
}
function nextStatePosition(states: State[]): { x: number; y: number } {
  for (let slot = states.length; ; slot++) {
    const x = 100 + (slot % 4) * 150;
    const y = 100 + Math.floor(slot / 4) * 130;
    if (states.every(state => Math.hypot(state.x - x, state.y - y) >= 85)) return { x, y };
  }
}

export default function App() {
  const [view, setView] = useState(viewFromLocation);
  const pageTransition = useRef<ViewTransition | null>(null);
  const [machines, setMachines] = useState<Record<MachineKind, Machine>>(() => Object.fromEntries(KINDS.map(kind => [kind, loadDraft(kind) ?? structuredClone(EXAMPLES[kind])])) as Record<MachineKind, Machine>);
  const [pendingLink, setPendingLink] = useState(linkFromLocation);
  const [copy, setCopy] = useState<Machine | null>(null);
  const [documentVersion, setDocumentVersion] = useState(0);
  const [linkDialog, setLinkDialog] = useState<'share' | 'save' | null>(null);
  const [kind, setKind] = useState<MachineKind>('dfa');
  const [inputs, setInputs] = useState({ ...EXAMPLE_INPUTS });
  const [selectedStateId, setSelectedStateId] = useState<string | null>(null);
  const [selectedTransitionId, setSelectedTransitionId] = useState<string | null>(null);
  const [addingTransition, setAddingTransition] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<Panel | null>(null);
  const [simulationPanel, setSimulationPanel] = useState<HTMLDivElement | null>(null);
  const [proofActivity, setProofActivity] = useState<ProofActivity | null>(null);
  const [popupAnchor, setPopupAnchor] = useState<PopupAnchor | null>(null);
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(800);
  const [notice, setNotice] = useState('');
  const [confirmReplace, setConfirmReplace] = useState<'blank' | 'example' | null>(null);
  const [newConnection, setNewConnection] = useState<{ from: string; to?: string; read?: string } | null>(null);
  const [tmView, setTmView] = useState<TmViewMode>('graph');
  const tmViewportRef = useRef<SavedGraphViewport | null>(null);
  const fileMenuRef = useRef<HTMLDetailsElement>(null);
  const editorRef = useRef<HTMLElement>(null);
  const inspectorTrigger = useRef<HTMLElement | null>(null);
  const focusInspector = useRef(false);
  const inspectorSession = useRef(0);
  const shared = copy?.kind === kind;
  const machine = shared ? copy : machines[kind];
  const isTmTable = kind === 'tm' && tmView === 'table';
  const input = inputs[kind];
  const issues = useMemo(() => validateMachine(machine), [machine]);
  const inputError = useMemo(() => validateInput(machine, input), [machine, input]);
  const initialRun = useMemo(() => kind === 'cfg' || issues.length || inputError ? null : createRun(machine, input), [kind, machine, input, issues.length, inputError]);
  const run = simulation?.current ?? initialRun;
  const proofKey = useMemo(() => machine.kind === 'dfa' || machine.kind === 'nfa' ? semanticKey(machine) : '', [machine]);
  const hasProof = kind === 'dfa' || kind === 'nfa';
  const visiblePanels = hasProof ? PANELS : PANELS.filter(panel => panel.id !== 'proof');
  const proofHighlight = activePanel === 'proof' && proofActivity?.kind === kind && proofActivity.key === proofKey ? proofActivity : null;
  const reset = useCallback(() => { setPlaying(false); setSimulation(null); }, []);

  function changeMachine(next: Machine, layoutOnly = false) {
    if (!layoutOnly) reset();
    if (shared) {
      setCopy(next);
      return null;
    }
    setMachines(current => ({ ...current, [next.kind]: next }));
    const error = saveDraft(next);
    if (error) setNotice(error);
    return error;
  }
  function openInspector(anchor: PopupAnchor, graphSelector?: string) {
    if (!inspectorOpen) inspectorSession.current++;
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (graphSelector) inspectorTrigger.current = editorRef.current?.querySelector<HTMLElement>(graphSelector) ?? null;
    else if (!active?.closest('.graph-popup')) inspectorTrigger.current = active;
    focusInspector.current = (!graphSelector || document.querySelector('.app-main')?.getAttribute('data-input') === 'keyboard') && !active?.closest('.graph-popup');
    setPopupAnchor(anchor);
    if (editorRef.current && editorRef.current.getBoundingClientRect().top < 0) editorRef.current.scrollIntoView({ block: 'start' });
    setInspectorOpen(true);
  }
  const closeInspector = useCallback((restoreFocus = false) => {
    setInspectorOpen(false); setSelectedStateId(null); setSelectedTransitionId(null); setAddingTransition(false); setNewConnection(null);
    // React Flow finishes its Escape handling before focus returns to the graph.
    if (restoreFocus) requestAnimationFrame(() => {
      const trigger = inspectorTrigger.current;
      (trigger?.isConnected ? trigger : editorRef.current?.querySelector<HTMLElement>('.graph-toolbar button'))?.focus({ preventScroll: true });
    });
  }, []);
  function selectState(id: string | null, fromEditor = false) {
    setSelectedStateId(id); setSelectedTransitionId(null); setAddingTransition(false); setNewConnection(null);
    if (id) {
      const selector = isTmTable ? `[data-state-id="${CSS.escape(id)}"]` : `.react-flow__node[data-id="${CSS.escape(id)}"]`;
      openInspector({ kind: 'state', id }, fromEditor ? selector : undefined);
    } else setInspectorOpen(false);
  }
  function selectTransition(id: string | null, fromEditor = false) {
    setSelectedTransitionId(id); setSelectedStateId(null); setAddingTransition(false); setNewConnection(null);
    if (id) openInspector({ kind: 'transition', id }, fromEditor ? `[data-transition-id="${CSS.escape(id)}"]` : undefined); else setInspectorOpen(false);
  }
  function createCellTransition(stateId: string, symbol: string) {
    setSelectedStateId(stateId);
    setSelectedTransitionId(null);
    setNewConnection({ from: stateId, read: symbol });
    setAddingTransition(true);
    openInspector({ kind: 'cell', stateId, symbol }, `[data-tm-cell="${CSS.escape(`${stateId}:${symbol}`)}"]`);
  }
  function showModel() {
    setSelectedStateId(null); setSelectedTransitionId(null); setAddingTransition(false); setNewConnection(null); openInspector({ kind: 'toolbar', element: editorRef.current?.querySelector<HTMLButtonElement>('[data-configure-model]') ?? null });
    focusInspector.current = true;
  }
  function togglePanel(panel: Panel, focusInput = false) {
    const next = focusInput || activePanel !== panel ? panel : null;
    setActivePanel(next);
    if (next !== 'simulation') setPlaying(false);
    if (focusInput) requestAnimationFrame(() => document.getElementById('input-word')?.focus());
  }
  function selectModel(next: MachineKind) {
    if (shared && next !== kind && view === 'lab') clearModelLink();
    reset(); closeInspector(); setKind(next); setConfirmReplace(null); setNotice('');
    if (next !== 'dfa' && next !== 'nfa' && activePanel === 'proof') setActivePanel(null);
    if (next === 'cfg' && kind !== 'cfg') setActivePanel(null);
  }
  function replaceMachine(action: 'blank' | 'example') {
    if (kind === 'tm') tmViewportRef.current = null;
    const next = action === 'blank' ? createBlankMachine(kind) : structuredClone(EXAMPLES[kind]);
    const saveError = changeMachine(next); closeInspector(); setConfirmReplace(null);
    if (action === 'example') setInputs(current => ({ ...current, [kind]: EXAMPLE_INPUTS[kind] }));
    setNotice(saveError ?? (action === 'blank' ? 'Lienzo nuevo. Agrega un estado para comenzar.' : 'Ejemplo restaurado. Puedes editarlo libremente.'));
  }
  function addState() {
    if (machine.states.length >= 50) return setNotice('El documento permite hasta 50 estados.');
    let number = machine.states.length;
    while (machine.states.some(state => state.name === `q${number}`)) number++;
    const id = nextId(machine.states, 'q');
    const position = nextStatePosition(machine.states);
    changeMachine({ ...machine, states: [...machine.states, { id, name: `q${number}`, ...position }], initialStateIds: machine.states.length === 0 ? [id] : machine.initialStateIds });
    selectState(id);
  }
  const nextStep = useCallback(() => {
    setSimulation(previous => {
      const base = previous ?? (initialRun ? { current: initialRun, entries: [{ run: kind === 'tm' ? historyRun(initialRun) : initialRun }], cursor: 0 } : null);
      if (!base) return null;
      if (base.cursor < base.entries.length - 1) return seekSimulation(base, base.cursor + 1);
      if (base.current.status !== 'running') return base;
      const next = stepRun(machine, base.current);
      return { current: next, cursor: base.cursor + 1, entries: [...base.entries, { run: kind === 'tm' ? historyRun(next) : next, change: tapeChange(base.current, next) }] };
    });
  }, [initialRun, kind, machine]);
  useEffect(() => {
    if (!playing) return;
    if (!run || (run.status !== 'running' && (!simulation || simulation.cursor === simulation.entries.length - 1))) { setPlaying(false); return; }
    const timer = window.setTimeout(nextStep, speed);
    return () => window.clearTimeout(timer);
  }, [playing, run, nextStep, simulation, speed]);
  useEffect(() => {
    const stopWhenHidden = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => document.removeEventListener('visibilitychange', stopWhenHidden);
  }, []);
  useEffect(() => {
    if (!inspectorOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeInspector(true);
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [inspectorOpen, closeInspector]);
  useEffect(() => {
    if (!inspectorOpen) return;
    if (!focusInspector.current) return;
    focusInspector.current = false;
    const field = editorRef.current?.querySelector<HTMLElement>('.inspector-body input, .inspector-body select');
    (field ?? editorRef.current?.querySelector<HTMLElement>('.close-inspector'))?.focus({ preventScroll: true });
  }, [inspectorOpen, selectedStateId, selectedTransitionId, addingTransition]);

  const showCopy = useCallback((next: Machine | null) => {
    reset();
    closeInspector();
    setActivePanel(null);
    setLinkDialog(null);
    setConfirmReplace(null);
    setNotice('');
    setCopy(next);
    setDocumentVersion(version => version + 1);
    if (next) setKind(next.kind);
    tmViewportRef.current = null;
  }, [reset, closeInspector]);

  const syncLocation = useCallback(() => {
    const next = viewFromLocation();
    const link = linkFromLocation();
    setPendingLink(link);
    if (next === 'landing') {
      reset();
      closeInspector();
    } else if (!link && (window.location.pathname !== LAB_PATH || window.location.hash === '#lab')) {
      // Normalize old bookmarks and the directory URL served by GitHub Pages.
      clearModelLink();
    }
    setView(next);
  }, [reset, closeInspector]);

  useEffect(syncLocation, [syncLocation]);

  const hasCopy = copy !== null;
  useEffect(() => {
    const onPopState = (event: PopStateEvent | HashChangeEvent) => {
      // A fragment navigation may emit hashchange after popstate has already
      // rejected the link and restored a different address.
      if ('newURL' in event && event.newURL !== window.location.href) return;
      pageTransition.current?.skipTransition();
      pageTransition.current = null;
      if (hasCopy && !linkFromLocation() && viewFromLocation() === 'lab') showCopy(null);
      if ('state' in event && KINDS.includes(event.state?.modelKind)) setKind(event.state.modelKind);
      syncLocation();
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, [syncLocation, hasCopy, showCopy]);

  function navigate(event: MouseEvent, path: string, model?: MachineKind) {
    function changePage() {
      if (model) selectModel(model);
      window.history.pushState(null, '', path + window.location.search);
      window.scrollTo(0, 0);
      syncLocation();
    }
    pageTransition.current?.skipTransition();
    pageTransition.current = null;
    if (!document.startViewTransition || !event.detail || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return changePage();
    }
    const transition = document.startViewTransition(() => {
      // A history navigation can supersede the click before the snapshot finishes.
      if (pageTransition.current === transition) flushSync(changePage);
    });
    pageTransition.current = transition;
    transition.finished.then(() => {
      if (pageTransition.current === transition) pageTransition.current = null;
    });
  }

  useEffect(() => {
    if (!pendingLink) return;
    let active = true;
    readModelLink(pendingLink).then(
      model => {
        if (!active || pendingLink !== window.location.href) return;
        showCopy(model);
        setPendingLink(null);
      },
      () => {
        if (!active || pendingLink !== window.location.href) return;
        clearModelLink();
        setNotice(INVALID_LINK);
        setPendingLink(null);
      },
    );
    return () => { active = false; };
  }, [pendingLink, showCopy]);

  // Edits to a link live in the URL until the recipient explicitly saves a draft.
  useEffect(() => {
    if (!shared || pendingLink || view !== 'lab') return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const url = await createModelLink(machine);
        if (active && url !== window.location.href) window.history.replaceState(null, '', url);
      } catch {
        if (active) setNotice('No se pudo actualizar el enlace con los últimos cambios.');
      }
    }, 150);
    return () => { active = false; window.clearTimeout(timer); };
  }, [machine, shared, pendingLink, view]);

  function saveCopy() {
    setLinkDialog(null);
    const error = saveDraft(machine);
    if (error) return setNotice(error);
    setMachines(current => ({ ...current, [kind]: machine }));
    setCopy(null);
    clearModelLink();
    setNotice('Borrador guardado.');
  }

  function handleLinkAction(action: LinkAction) {
    if (action === 'close') {
      showCopy(null);
      clearModelLink();
    } else if (action === 'save' && !loadDraft(kind)) {
      saveCopy();
    } else {
      setLinkDialog(action);
    }
  }

  if (view === 'landing') {
    return (
      <main className="app-main" data-input="keyboard" onPointerDownCapture={event => { event.currentTarget.dataset.input = 'pointer'; }} onKeyDownCapture={event => { event.currentTarget.dataset.input = 'keyboard'; }}>
        <LandingHero onEnterLab={(event, model) => navigate(event, LAB_PATH, model)} />
      </main>
    );
  }

  const activeStateIds = activePanel === 'proof' ? proofHighlight?.states ?? [] : run?.configurations.map(config => config.stateId) ?? [];
  const activeTransitionIds = activePanel === 'proof' ? proofHighlight?.transitionIds ?? [] : run?.transitionIds ?? [];
  const inspectorNode = inspectorOpen && (
    <Inspector
      key={`${kind}-${inspectorSession.current}`}
      machine={machine}
      selectedStateId={selectedStateId}
      selectedTransitionId={selectedTransitionId}
      addingTransition={addingTransition}
      onChange={changeMachine}
      onSelectState={selectState}
      onSelectTransition={selectTransition}
      onCancelTransition={() => { setAddingTransition(false); setNewConnection(null); }}
      connection={newConnection}
      onClose={() => closeInspector(true)}
    />
  );

  return <>
    <a className="skip-link" href="#input-word" onClick={event => { event.preventDefault(); togglePanel('simulation', true); }}>Ir a la simulación</a>
    <main className="app-main" data-input="keyboard" onPointerDownCapture={event => { event.currentTarget.dataset.input = 'pointer'; if (fileMenuRef.current && !fileMenuRef.current.contains(event.target as Node)) fileMenuRef.current.open = false; }} onKeyDownCapture={event => { event.currentTarget.dataset.input = 'keyboard'; }}>
      <section ref={editorRef} className="editor-screen" aria-label="Laboratorio de autómatas" aria-busy={!!pendingLink}>
        {linkDialog === 'share' && (
          <ModelLinks machine={machine} onClose={() => setLinkDialog(null)} onLoad={(model, hash) => {
            window.history.replaceState({ modelKind: kind }, '');
            window.history.pushState(null, '', HOME_PATH + hash);
            showCopy(model);
          }} />
        )}
        {linkDialog === 'save' && (
          <Sheet title="Guardar como borrador" onClose={() => setLinkDialog(null)}>
            <p>Se reemplazará el borrador de {MODEL_SHORT[kind]} de este navegador.</p>
            <div className="button-row">
              <button type="button" onClick={() => setLinkDialog(null)}>Cancelar</button>
              <button type="button" className="primary" onClick={saveCopy}>Reemplazar borrador</button>
            </div>
          </Sheet>
        )}
        <section className={`workspace workspace-${kind}`} aria-label={kind === 'cfg' ? 'Editor de gramática libre de contexto' : 'Editor del autómata'}>
          <LiquidGlassNavbar kind={kind} onSelectModel={selectModel} onGoHome={event => navigate(event, HOME_PATH)} />
          {kind === 'cfg' ? (
            <CfgWorkspace
              key={documentVersion}
              machine={machine as CfgMachine}
              simulationOpen={activePanel === 'simulation'}
              simulationPanel={simulationPanel}
              input={input}
              onInput={value => { setInputs(current => ({ ...current, cfg: value })); }}
              onChangeMachine={next => changeMachine(next)}
              shared={shared}
              onLinkAction={handleLinkAction}
              notice={notice}
              onNotice={setNotice}
            />
          ) : (
            <>
              {kind === 'tm' && <TmViewSwitch view={tmView} onChange={setTmView} />}
              <div className="graph-toolbar" role="toolbar" aria-label="Herramientas del grafo">
                <div className="button-row">
                  <button onClick={addState}>Agregar estado</button>
                  <button disabled={!machine.states.length} onClick={event => { setSelectedTransitionId(null); setAddingTransition(true); setNewConnection(null); openInspector({ kind: 'toolbar', element: event.currentTarget }); }}>Agregar transición</button>
                  <button data-configure-model onClick={showModel}>Configurar modelo</button>
                  <details ref={fileMenuRef} className="file-menu" onKeyDown={event => { if (event.key === 'Escape' && event.currentTarget.open) { event.preventDefault(); event.stopPropagation(); event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }} onClickCapture={event => { if ((event.target as HTMLElement).closest('button')) { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }}>
                    <summary>Compartir y cargar<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="m4 5.5 3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></summary>
                    <div className="file-menu-actions">
                      <LinkActions shared={shared} onAction={handleLinkAction} />
                      <button onClick={() => { setNotice(''); setConfirmReplace('example'); }}>Cargar ejemplo</button>
                      <button onClick={() => { setNotice(''); setConfirmReplace('blank'); }}>Crear desde cero</button>
                    </div>
                  </details>
                </div>
              </div>
              {notice && <div className="notice" role="status"><span>{notice}</span><button className="text-button" onClick={() => setNotice('')}>Cerrar aviso</button></div>}
              {confirmReplace && <div className="replace-confirm" role="group" aria-label="Confirmar reemplazo"><p>Se reemplazará {shared ? 'la copia' : 'el borrador'} de {MODEL_SHORT[kind]}.</p><div className="button-row"><button onClick={() => setLinkDialog('share')}>Compartir enlace</button><button className="primary" onClick={() => replaceMachine(confirmReplace)}>{confirmReplace === 'blank' ? 'Abrir lienzo vacío' : 'Restaurar ejemplo'}</button><button onClick={() => setConfirmReplace(null)}>Cancelar</button></div></div>}
              {isTmTable ? (
                <TmTableEditor
                  machine={machine as TmMachine}
                  issues={issues}
                  selectedStateId={selectedStateId}
                  selectedTransitionId={selectedTransitionId}
                  activeStateIds={activeStateIds}
                  activeTransitionIds={activeTransitionIds}
                  onSelectState={id => selectState(id, true)}
                  onSelectTransition={id => selectTransition(id, true)}
                  onCreateCellTransition={createCellTransition}
                  popupAnchor={popupAnchor}
                  compactPopup={Boolean(selectedStateId) && !addingTransition}
                  popup={inspectorNode}
                />
              ) : (
                <GraphEditor
                  key={documentVersion}
                  step={activePanel === 'proof' ? proofHighlight?.step ?? 0 : run?.step ?? 0}
                  machine={machine}
                  selectedStateId={selectedStateId}
                  selectedTransitionId={selectedTransitionId}
                  activeStateIds={activeStateIds}
                  activeTransitionIds={activeTransitionIds}
                  onSelectState={id => selectState(id, true)}
                  onSelectTransition={id => selectTransition(id, true)}
                  onMoveState={(id, x, y) => changeMachine({ ...machine, states: machine.states.map(state => state.id === id ? { ...state, x, y } : state) }, true)}
                  onConnect={(from, to) => { setSelectedStateId(from); setSelectedTransitionId(null); setNewConnection({ from, to }); setAddingTransition(true); openInspector({ kind: 'state', id: to }); }}
                  popupAnchor={popupAnchor}
                  compactPopup={Boolean(selectedStateId) && !addingTransition}
                  savedViewport={kind === 'tm' ? tmViewportRef.current : null}
                  onViewportChange={kind === 'tm' ? (saved => { tmViewportRef.current = saved; }) : undefined}
                  popup={inspectorNode}
                />
              )}
            </>
          )}
        </section>
        <div className="simulation-dock">
        <div className="simulation-dock-header">
          {kind !== 'cfg' && (
            <div className="graph-legend">
              <span><i className="legend-initial" />Inicial</span>
              <span><i className="legend-final" />Aceptación</span>
              <span><i className="legend-active" />Activo</span>
            </div>
          )}
          <div className="dock-controls">
            {visiblePanels.map(panel => {
              const showIssues = panel.id === 'simulation' && issues.length > 0;
              return (
                <button key={panel.id} id={`${panel.id}-toggle`} className="text-button"
                  aria-label={panel.label}
                  aria-describedby={showIssues ? 'simulation-validation-count' : undefined}
                  aria-expanded={activePanel === panel.id} aria-controls={`${panel.id}-content`} onClick={() => togglePanel(panel.id)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                    <path d={panel.icon} />
                  </svg>
                  <span className="dock-label-full">{panel.label}</span>
                  <span className="dock-label-compact" aria-hidden="true">{panel.compact}</span>
                  {showIssues && <span id="simulation-validation-count" className="validation-count">{issues.length} {issues.length === 1 ? 'detalle' : 'detalles'}</span>}
                </button>
              );
            })}
            <ModelTheory kind={kind} />
          </div>
        </div>
        {kind === 'cfg' ? (
          <div id="simulation-content" ref={setSimulationPanel} className="dock-content cfg-simulation-panel" role="region" aria-labelledby="simulation-toggle" hidden={activePanel !== 'simulation'} />
        ) : <div id="simulation-content" className="dock-content" role="region" aria-labelledby="simulation-toggle" hidden={activePanel !== 'simulation'}>
        {issues.length > 0 && <details className="validation" open><summary>Completa el modelo antes de ejecutar · {issues.length} {issues.length === 1 ? 'detalle' : 'detalles'}</summary><ul>{issues.slice(0, 12).map((issue, index) => <li key={index}><button onClick={() => { if (issue.transitionId) selectTransition(issue.transitionId); else if (issue.stateId) selectState(issue.stateId); else showModel(); }}>{issue.message}</button></li>)}</ul>{issues.length > 12 && <p>Hay {issues.length - 12} detalles adicionales. Completa los primeros para continuar.</p>}</details>}
        <Simulator machine={machine} input={input} onInput={value => { reset(); setInputs(current => ({ ...current, [kind]: value })); }} run={run} error={inputError || (issues.length ? 'Completa los detalles del modelo que aparecen arriba.' : null)} playing={playing} speed={speed} onSpeed={setSpeed} onNext={() => { setPlaying(false); nextStep(); }} onPrevious={() => { setPlaying(false); setSimulation(previous => previous && previous.cursor > 0 ? seekSimulation(previous, previous.cursor - 1) : previous); }} onReset={reset} onTogglePlay={() => setPlaying(value => !value)} trace={simulation?.entries ?? (run ? [{ run }] : [])} cursor={simulation?.cursor ?? 0} onSeek={index => { setPlaying(false); setSimulation(previous => previous ? seekSimulation(previous, index) : null); }} />
        </div>}
        <div id="proof-content" className="dock-content" role="region" aria-labelledby="proof-toggle" hidden={!hasProof || activePanel !== 'proof'}>
          {(['dfa', 'nfa'] as const).map(model => {
            const finite = copy?.kind === model ? copy : machines[model];
            return (finite.kind === 'dfa' || finite.kind === 'nfa') && <div key={model} hidden={kind !== model}><LanguageProof machine={finite} visible={kind === model} active={activePanel === 'proof' && kind === model} onHighlight={setProofActivity} onTryWord={word => { reset(); setInputs(current => ({ ...current, [model]: word })); setActivePanel('simulation'); requestAnimationFrame(() => document.getElementById('input-word')?.focus()); }} /></div>;
          })}

        </div>
        <div id="formal-content" className="dock-content reference-content" role="region" aria-labelledby="formal-toggle" hidden={activePanel !== 'formal'}>
          <div id="formal-reference"><FormalDefinition machine={machine} onSelectState={selectState} onSelectTransition={selectTransition} /></div>
        </div>
        </div>
      </section>
    </main>
  </>;
}
