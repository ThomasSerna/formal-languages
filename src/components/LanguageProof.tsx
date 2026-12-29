import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { FiniteMachine } from '../domain';
import { LIMITS } from '../domain';
import { compareLanguage, semanticKey } from '../languages';
import type { ComparisonResult, LanguageSpec } from '../languages';
import './LanguageProof.css';

export type ProofActivity = { kind: 'dfa' | 'nfa'; key: string; states: string[]; transitionIds: string[]; step: number };
type Props = { machine: FiniteMachine; active: boolean; visible: boolean; onHighlight: (activity: ProofActivity) => void; onTryWord: (word: string) => void };
const conditionNames = { count: 'Cantidad de un símbolo', length: 'Longitud', prefix: 'Comienza con', suffix: 'Termina en', contains: 'Contiene' };

interface RegexHelpItem {
  id: string;
  syntax: string;
  label: string;
  title: string;
  usage: string;
  example: string;
  meaning: string;
}

const REGEX_HELP_ITEMS: readonly RegexHelpItem[] = [
  {
    id: 'union',
    syntax: 'a+b',
    label: 'unión',
    title: 'Unión',
    usage: 'Separa alternativas con + para aceptar una expresión u otra.',
    example: '0+1',
    meaning: 'Acepta solo las cadenas 0 o 1.',
  },
  {
    id: 'concat',
    syntax: 'ab',
    label: 'concatenación',
    title: 'Concatenación',
    usage: 'Escribe dos expresiones seguidas para exigir una justo después de la otra.',
    example: '01',
    meaning: 'Acepta únicamente un 0 seguido de un 1.',
  },
  {
    id: 'star',
    syntax: 'a*',
    label: '0 o más',
    title: 'Repetición (0 o más)',
    usage: 'Coloca * después de un símbolo o grupo para repetirlo cero o más veces.',
    example: '1*',
    meaning: 'Acepta ε, 1, 11, 111… (cualquier cantidad de 1, incluso ninguno).',
  },
  {
    id: 'group',
    syntax: '()',
    label: 'agrupación',
    title: 'Agrupación',
    usage: 'Encierra una subexpresión entre paréntesis para combinarla o repetirla como unidad.',
    example: '(0+1)*',
    meaning: 'Acepta cualquier cadena formada por 0 y 1, incluida ε.',
  },
  {
    id: 'epsilon',
    syntax: 'ε',
    label: 'cadena vacía',
    title: 'Cadena vacía',
    usage: 'Representa la cadena de longitud cero (sin símbolos). Útil para hacer opcional una parte.',
    example: 'ε+0',
    meaning: 'Acepta la cadena vacía ε o la cadena 0.',
  },
  {
    id: 'empty',
    syntax: '∅',
    label: 'lenguaje vacío',
    title: 'Lenguaje vacío',
    usage: 'Representa el lenguaje sin cadenas: no coincide con ninguna entrada, ni siquiera ε.',
    example: '∅',
    meaning: 'Rechaza todas las cadenas (útil para comprobar un autómata que nunca acepta).',
  },
  {
    id: 'escape',
    syntax: '\\',
    label: 'símbolo literal',
    title: 'Símbolo literal',
    usage: 'Antepón \\ para usar un operador (+, *, (, ), ε, ∅, \\) o un espacio como símbolo de Σ.',
    example: '\\+',
    meaning: 'Interpreta + como un símbolo literal del alfabeto, no como unión.',
  },
];

const TOOLTIP_OPEN_DELAY_MS = 100;
const TOOLTIP_WARM_WINDOW_MS = 400;
const TOOLTIP_MARGIN = 12;
const TOOLTIP_GAP = 10;

type ActiveTooltip = { item: RegexHelpItem; anchor: HTMLElement; instant: boolean };

function RegexHelpTooltip({ active, tooltipId, onDismiss }: { active: ActiveTooltip; tooltipId: string; onDismiss: () => void }) {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<'top' | 'bottom'>('top');

  const position = useCallback(() => {
    const tooltip = tooltipRef.current;
    if (!tooltip || !active.anchor.isConnected) return;
    const anchorRect = active.anchor.getBoundingClientRect();
    const dock = active.anchor.closest<HTMLElement>('.dock-content');
    if (dock) {
      const dockRect = dock.getBoundingClientRect();
      if (anchorRect.bottom < dockRect.top || anchorRect.top > dockRect.bottom) {
        onDismiss();
        return;
      }
    }
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const nextPlacement: 'top' | 'bottom' =
      anchorRect.top >= height + TOOLTIP_GAP + TOOLTIP_MARGIN
        ? 'top'
        : viewportHeight - anchorRect.bottom >= height + TOOLTIP_GAP + TOOLTIP_MARGIN
          ? 'bottom'
          : 'top';
    const anchorCenterX = anchorRect.left + anchorRect.width / 2;
    const left = Math.max(TOOLTIP_MARGIN, Math.min(anchorCenterX - width / 2, viewportWidth - width - TOOLTIP_MARGIN));
    const top = nextPlacement === 'top'
      ? Math.max(TOOLTIP_MARGIN, anchorRect.top - height - TOOLTIP_GAP)
      : Math.min(viewportHeight - height - TOOLTIP_MARGIN, anchorRect.bottom + TOOLTIP_GAP);
    const arrowX = Math.max(18, Math.min(anchorCenterX - left, width - 18));

    setPlacement(nextPlacement);
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.setProperty('--arrow-x', `${arrowX}px`);
    tooltip.style.setProperty('--tooltip-origin', `${arrowX}px ${nextPlacement === 'top' ? '100%' : '0%'}`);
  }, [active.anchor, onDismiss]);

  useLayoutEffect(() => {
    position();
  }, [position, active.item.id]);

  useEffect(() => {
    const update = () => position();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [position]);

  return createPortal(
    <div
      ref={tooltipRef}
      id={tooltipId}
      role="tooltip"
      className="regex-tooltip"
      data-placement={placement}
      data-instant={active.instant || undefined}
    >
      <div className="regex-tooltip__header">
        <code>{active.item.syntax}</code>
        <strong>{active.item.title}</strong>
      </div>
      <p className="regex-tooltip__usage">{active.item.usage}</p>
      <div className="regex-tooltip__example">
        <div className="regex-tooltip__example-row">
          <span>Ejemplo</span>
          <code>{active.item.example}</code>
        </div>
        <p>{active.item.meaning}</p>
      </div>
    </div>,
    document.body,
  );
}

export default function LanguageProof({ machine, active, visible, onHighlight, onTryWord }: Props) {
  const key = semanticKey(machine);
  const latestKey = useRef(key);
  latestKey.current = key;
  const request = useRef<AbortController | null>(null);
  const [mode, setMode] = useState<'builder' | 'regex'>('builder');
  const [condition, setCondition] = useState<keyof typeof conditionNames>('count');
  const [symbol, setSymbol] = useState(machine.alphabet.includes('1') ? '1' : machine.alphabet[0] ?? '');
  const [modulus, setModulus] = useState(2);
  const [remainder, setRemainder] = useState(0);
  const [word, setWord] = useState('');
  const [source, setSource] = useState('');
  const [comparison, setComparison] = useState<{ key: string; result: ComparisonResult } | null>(null);
  const [checking, setChecking] = useState(false);
  const [traceIndex, setTraceIndex] = useState(0);
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltip | null>(null);
  const openTimer = useRef<number | null>(null);
  const warmUntil = useRef(0);
  const tooltipId = useId();
  const resultRef = useRef<HTMLDivElement>(null);
  const result = comparison?.key === key ? comparison.result : null;

  const cancelPendingTooltip = useCallback(() => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
  }, []);

  const dismissTooltip = useCallback(() => {
    cancelPendingTooltip();
    warmUntil.current = 0;
    setActiveTooltip(null);
  }, [cancelPendingTooltip]);

  const scheduleTooltip = useCallback((item: RegexHelpItem, anchor: HTMLElement) => {
    cancelPendingTooltip();
    const isWarm = performance.now() <= warmUntil.current;
    if (isWarm) {
      setActiveTooltip({ item, anchor, instant: true });
      return;
    }
    openTimer.current = window.setTimeout(() => {
      openTimer.current = null;
      setActiveTooltip({ item, anchor, instant: false });
    }, TOOLTIP_OPEN_DELAY_MS);
  }, [cancelPendingTooltip]);

  const openTooltipNow = useCallback((item: RegexHelpItem, anchor: HTMLElement, instant: boolean) => {
    cancelPendingTooltip();
    setActiveTooltip({ item, anchor, instant });
  }, [cancelPendingTooltip]);

  const clearTooltip = useCallback((itemId: string, warm = true) => {
    cancelPendingTooltip();
    setActiveTooltip(current => {
      if (current?.item.id !== itemId) return current;
      if (warm) warmUntil.current = performance.now() + TOOLTIP_WARM_WINDOW_MS;
      return null;
    });
  }, [cancelPendingTooltip]);

  function invalidate() {
    request.current?.abort(); request.current = null;
    setChecking(false); setComparison(null); setTraceIndex(0);
  }
  useEffect(() => { invalidate(); }, [key]); // A certificate belongs to the mathematical definition, not its layout.
  useEffect(() => () => {
    request.current?.abort();
    cancelPendingTooltip();
  }, [cancelPendingTooltip]);
  useEffect(() => {
    if (!active || !visible || mode !== 'regex') dismissTooltip();
  }, [active, visible, mode, dismissTooltip]);
  useEffect(() => {
    if (result && active) resultRef.current?.scrollIntoView({ block: 'nearest' });
  }, [result, active]);

  useEffect(() => {
    if (!active) return;
    let states: string[] = [], transitionIds: string[] = [];
    if (result?.status === 'different') {
      const frame = result.trace[traceIndex];
      if (frame) { states = frame.states; transitionIds = frame.transitionIds; }
    }
    onHighlight({ kind: machine.kind, key, states, transitionIds, step: traceIndex });
  }, [active, key, machine.kind, result, traceIndex, onHighlight]);

  const spec: LanguageSpec = mode === 'regex' ? { kind: 'regex', source }
    : condition === 'count' ? { kind: 'count', symbol, modulus, remainder }
      : condition === 'length' ? { kind: 'length', modulus, remainder }
        : { kind: condition, word };
  const notation = condition === 'count' || condition === 'length'
    ? `L = {w ∈ Σ* | ${condition === 'count' ? `#${symbol || '…'}(w)` : '|w|'} ≡ ${remainder} (mod ${modulus})}`
    : condition === 'prefix' ? `L = {${word || 'u'}}Σ*` : condition === 'suffix' ? `L = Σ*{${word || 'u'}}` : `L = Σ*{${word || 'u'}}Σ*`;

  async function compare() {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    setChecking(true); setComparison(null); setTraceIndex(0);
    const requestedKey = key;
    try {
      const value = await compareLanguage(machine, spec, controller.signal);
      if (request.current === controller && !controller.signal.aborted && latestKey.current === requestedKey) setComparison({ key: requestedKey, result: value });
    } catch {
      if (request.current === controller && !controller.signal.aborted) setComparison({ key: requestedKey, result: { status: 'inconclusive', message: 'No se pudo completar el cálculo. La comprobación puede iniciarse de nuevo.' } });
    } finally {
      if (request.current === controller) { request.current = null; setChecking(false); }
    }
  }
  const stateSet = (ids: string[]) => ids.length ? `{${ids.map(id => machine.states.find(state => state.id === id)?.name ?? id).join(', ')}}` : '∅';
  const errorIndex = result?.status === 'invalid' && result.position !== undefined ? Math.max(0, result.position - 1) : null;

  if (!visible) return null;
  return <section className="language-proof" aria-label={`Comprobación ${machine.kind === 'dfa' ? 'AFD' : 'AFN'}`}>
    <form onSubmit={event => { event.preventDefault(); void compare(); }}>
      <div className="proof-mode" role="group" aria-label="Forma de describir el lenguaje"><button type="button" aria-pressed={mode === 'builder'} onClick={() => { if (mode !== 'builder') { invalidate(); setMode('builder'); } }}>Constructor</button><button type="button" aria-pressed={mode === 'regex'} onClick={() => { if (mode !== 'regex') { invalidate(); setMode('regex'); } }}>Expresión regular</button></div>
      {mode === 'builder' ? <div className="language-fields">
        <label>Condición<select value={condition} onChange={event => { invalidate(); setCondition(event.target.value as keyof typeof conditionNames); }}>{Object.entries(conditionNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        {(condition === 'count' || condition === 'length') ? <>
          {condition === 'count' && <label className="count-symbol">Símbolo contado<select value={symbol} onChange={event => { invalidate(); setSymbol(event.target.value); }}><option value="" disabled>Elegir símbolo</option>{machine.alphabet.map(letter => <option value={letter} key={letter}>{letter}</option>)}</select></label>}
          <label>Módulo<select value={modulus} onChange={event => { invalidate(); const next = Number(event.target.value); setModulus(next); setRemainder(Math.min(remainder, next - 1)); }}>{Array.from({ length: 9 }, (_, i) => i + 2).map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Resto<select value={remainder} onChange={event => { invalidate(); setRemainder(Number(event.target.value)); }}>{Array.from({ length: modulus }, (_, i) => <option key={i}>{i}</option>)}</select></label>
        </> : <div className="language-word"><label htmlFor={`${machine.kind}-language-word`}>Palabra</label><input id={`${machine.kind}-language-word`} value={word} onChange={event => { invalidate(); setWord(event.target.value); }} autoComplete="off" /><span className="proof-symbols">{machine.alphabet.map(letter => <button type="button" key={letter} aria-label={`Añadir ${letter} a la palabra`} disabled={Array.from(word).length >= 32} onClick={() => { invalidate(); setWord(word + letter); }}>{letter}</button>)}</span></div>}
      </div> : <div className="regex-editor"><label className="sr-only" htmlFor={`${machine.kind}-regular-expression`}>Expresión regular</label><input id={`${machine.kind}-regular-expression`} value={source} aria-invalid={result?.status === 'invalid' || undefined} aria-describedby={`${machine.kind}-regex-help${result?.status === 'invalid' ? ` ${machine.kind}-language-error` : ''}`} onChange={event => { invalidate(); setSource(event.target.value); }} autoComplete="off" spellCheck={false} placeholder="(0+1)*01" /><div className="proof-symbols">{[...machine.alphabet.filter(letter => !['+', '*', '(', ')', 'ε', '∅', '\\'].includes(letter)), '+', '*', '(', ')', 'ε', '∅'].map(letter => <button type="button" key={letter} aria-label={`Añadir ${letter} a la expresión`} onClick={() => { invalidate(); setSource(source + (/\s/u.test(letter) ? `\\${letter}` : letter)); }}>{letter}</button>)}</div></div>}
      <div className="proof-actions"><button className="primary" disabled={checking || (mode === 'regex' && !source.trim())} type="submit">{checking ? 'Comprobando…' : 'Comprobar'}</button>{checking && <button type="button" onClick={() => { request.current?.abort(); request.current = null; setChecking(false); setComparison({ key, result: { status: 'inconclusive', message: 'Cálculo cancelado. La comparación sigue pendiente.' } }); }}>Cancelar cálculo</button>}</div>
    </form>
    <div className="proof-analysis">
      {mode === 'regex' ? (
        <p className="regex-help" id={`${machine.kind}-regex-help`}>
          {REGEX_HELP_ITEMS.map((item, index) => (
            <Fragment key={item.id}>
              {index > 0 && ' · '}
              <span
                className="regex-help-item"
                data-active={activeTooltip?.item.id === item.id || undefined}
                tabIndex={0}
                aria-describedby={activeTooltip?.item.id === item.id ? tooltipId : undefined}
                onPointerEnter={event => {
                  if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
                    scheduleTooltip(item, event.currentTarget);
                  }
                }}
                onPointerLeave={event => {
                  if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
                    clearTooltip(item.id);
                  }
                }}
                onFocus={event => {
                  if (event.currentTarget.matches(':focus-visible')) {
                    openTooltipNow(item, event.currentTarget, true);
                  }
                }}
                onBlur={() => clearTooltip(item.id, false)}
                onKeyDown={event => {
                  if (event.key === 'Escape') {
                    clearTooltip(item.id, false);
                  }
                }}
              >
                <code>{item.syntax}</code> {item.label}
              </span>
            </Fragment>
          ))}
        </p>
      ) : (
        <code className="language-notation">{notation}</code>
      )}
      {activeTooltip && <RegexHelpTooltip active={activeTooltip} tooltipId={tooltipId} onDismiss={dismissTooltip} />}
      {result && <div ref={resultRef} className={`comparison-status result-${result.status}`} role={result.status === 'invalid' ? 'alert' : 'status'} id={`${machine.kind}-language-error`}>
        <strong>{result.status === 'equivalent' ? 'Coinciden' : result.status === 'different' ? 'No coinciden' : result.status === 'invalid' ? 'Revisar lenguaje o modelo' : 'Sin concluir'}</strong>
        {(result.status === 'invalid' || result.status === 'inconclusive') && <p>{result.message}</p>}
        {result.status === 'invalid' && errorIndex !== null && mode === 'regex' && <code className="regex-location">{Array.from(source).slice(0, errorIndex).join('')}<mark>{Array.from(source)[errorIndex] ?? ' fin '}</mark>{Array.from(source).slice(errorIndex + 1).join('')}</code>}
        {result.status === 'equivalent' && <span>Equivalencia comprobada · {result.certificate.pairs.length} parejas alcanzables.</span>}
      </div>}
      {result?.status === 'different' && <div className="counterexample">
        <div className="counterexample-word"><span>Contraejemplo mínimo</span><code>{result.word || 'ε'}</code></div>
        <div className="comparison-lanes" role="group" aria-label="Resultado de la cadena completa"><span>Autómata: <strong>{result.trace.at(-1)?.acceptsLeft ? 'acepta' : 'rechaza'}</strong></span><span>Lenguaje: <strong>{result.trace.at(-1)?.acceptsRight ? 'pertenece' : 'no pertenece'}</strong></span></div>
        <div className="proof-trace"><button type="button" disabled={!traceIndex} onClick={() => setTraceIndex(traceIndex - 1)} aria-label="Anterior en el contraejemplo">Anterior</button><span>Paso {traceIndex} de {result.trace.length - 1} · {result.trace[traceIndex]?.symbol ?? 'ε'}<br /><code>{stateSet(result.trace[traceIndex]?.states ?? [])} ↔ {result.trace[traceIndex]?.referenceLabel}</code></span><button type="button" disabled={traceIndex === result.trace.length - 1} onClick={() => setTraceIndex(traceIndex + 1)} aria-label="Siguiente en el contraejemplo">Siguiente</button></div>
        {Array.from(result.word).length <= LIMITS.input ? <button type="button" onClick={() => onTryWord(result.word)}>Probar esta cadena</button> : <p>El recorrido completo está disponible aquí; la cadena supera los {LIMITS.input} símbolos del simulador.</p>}
      </div>}
    </div>
  </section>;
}
