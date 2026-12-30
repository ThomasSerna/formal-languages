import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Machine } from '../domain';
import { LIMITS } from '../domain';
import type { Run } from '../engine';
import { stateName } from '../format';
import PlaybackControls, { type PlaybackProps } from './PlaybackControls';
import { RunStatus, SimulationInput } from './SimulationControls';
import FloatingPanel from './FloatingPanel';
import './Simulator.css';

interface Props extends PlaybackProps {
  machine: Machine; input: string; onInput: (input: string) => void;
  run: Run | null; error: string | null;
  trace: { run: Run }[]; cursor: number; onSeek: (index: number) => void;
}

const STATUS_LABEL = { running: 'En curso', accepted: 'Aceptada', rejected: 'Rechazada', inconclusive: 'Resultado inconcluso' };

const PAGE_SIZE = 50;

function StepHistory({ trace, cursor, onSeek }: Pick<Props, 'trace' | 'cursor' | 'onSeek'>) {
  const [page, setPage] = useState(Math.floor(cursor / PAGE_SIZE));
  const list = useRef<HTMLOListElement>(null);
  const start = page * PAGE_SIZE;

  useLayoutEffect(() => setPage(Math.floor(cursor / PAGE_SIZE)), [cursor, trace.length]);
  useEffect(() => {
    const steps = list.current;
    if (!steps) return;
    const current = steps.querySelector('[aria-current="step"]');
    if (!current) {
      steps.scrollTop = 0;
      return;
    }
    const reveal = () => current.scrollIntoView({ block: 'nearest' });
    const observer = new ResizeObserver(reveal);
    observer.observe(steps);
    return () => observer.disconnect();
  }, [cursor, page]);

  return <>
    {trace.length > PAGE_SIZE && (
      <select aria-label="Grupo de pasos" value={page} onChange={event => setPage(Number(event.target.value))}>
        {Array.from({ length: Math.ceil(trace.length / PAGE_SIZE) }, (_, i) => (
          <option key={i} value={i}>
            Pasos {trace[i * PAGE_SIZE].run.step}–{trace[Math.min((i + 1) * PAGE_SIZE, trace.length) - 1].run.step}
          </option>
        ))}
      </select>
    )}
    <ol className="history" ref={list} start={start}>
      {trace.slice(start, start + PAGE_SIZE).map(({ run }, offset) => {
        const index = start + offset;
        return (
          <li key={index}>
            <button type="button" aria-current={index === cursor ? 'step' : undefined} onClick={() => onSeek(index)}>
              <strong>Paso {run.step}</strong>
              <span>{run.message}</span>
            </button>
          </li>
        );
      })}
    </ol>
  </>;
}

export default function Simulator(props: Props) {
  const { machine, run, input, error } = props;
  const [branch, setBranch] = useState(0);
  useEffect(() => setBranch(0), [run?.step, machine.kind]);
  const config = run?.configurations[branch] ?? run?.configurations[0];
  const stackRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (stackRef.current) stackRef.current.scrollTop = 0; }, [config?.stack, run?.step]);
  const symbols = Array.from(input);
  const inputIndex = config?.inputIndex ?? (machine.kind === 'dfa' || machine.kind === 'nfa' ? Math.min(run?.step ?? 0, symbols.length) : 0);
  const executionRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const current = executionRef.current?.querySelector<HTMLElement>('.current-symbol, .head-cell, .word-end');
    const strip = current?.parentElement;
    if (!strip || !current || !strip.clientWidth) return;
    const left = current.offsetLeft - strip.scrollLeft;
    if (left < 0 || left + current.offsetWidth > strip.clientWidth) {
      strip.scrollLeft = current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
    }
  }, [inputIndex, config?.head, machine.kind, input]);
  const canAdvance = !!run && !error && (run.status === 'running' || props.cursor < props.trace.length - 1);
  const status = !run ? 'Sin ejecutar' : run.step === 0 && run.status === 'running' ? 'Lista para empezar' : STATUS_LABEL[run.status];
  const motionKey = `${machine.kind}:${run?.step ?? 0}:${branch}`;
  return <section className={`simulator simulator-${machine.kind}`} aria-label="Simulación de la cadena">
    <div className="simulation-top">
      <SimulationInput alphabet={machine.alphabet} input={input} onInput={props.onInput} limit={LIMITS.input} error={error} />
      <PlaybackControls
        {...props}
        canRewind={props.cursor > 0}
        canAdvance={canAdvance}
        canReset={props.trace.length > 1 || props.playing}
      />
    </div>
    {error && <p className="form-error" id="input-error" role="alert">{error}</p>}
    <div className="execution-layout">
      <div className="run-info">
        <RunStatus status={run?.status ?? 'idle'}>{status}</RunStatus>
        <span className="step-count">Paso <strong>{run?.step ?? 0}</strong>{machine.kind !== 'tm' && <> · {inputIndex} de {symbols.length} símbolos</>}</span>
      </div>
      <div className="execution-main" ref={executionRef}>
        {machine.kind !== 'tm' && <div className="input-preview"><div className="symbol-strip" aria-label="Posición en la entrada">{symbols.length ? symbols.map((symbol, index) => <span key={index} className={`symbol-cell ${index < inputIndex ? 'consumed' : index === inputIndex ? 'current-symbol' : ''}`} aria-current={index === inputIndex ? 'step' : undefined}><small>{index + 1}</small>{symbol}</span>) : <span className="empty-symbol">ε <small>cadena vacía</small></span>}<span className="word-end" title="Fin de la entrada">fin</span></div></div>}
        {machine.kind === 'tm' && config && <div className="tape-area"><div className="configuration-heading"><strong>Cinta de trabajo</strong><span>Cabezal en {config.head ?? 0}</span></div><div className="tape" aria-label="Cinta y posición del cabezal">{Array.from({ length: 12 }, (_, offset) => Math.max(0, (config.head ?? 0) - 4) + offset).map(index => { const value = config.tape?.[index] ?? (index === 0 ? machine.leftMarker : machine.blankSymbol); return <div key={index} className={`tape-cell ${index === config.head ? 'head-cell' : ''}`} aria-label={`Celda ${index}: ${value}${index === config.head ? ', cabezal' : ''}`}><small>{index}</small><span key={value} className="configuration-value">{value}</span>{index === config.head && <b key={motionKey} className="head-label">cabezal</b>}</div>; })}<span className="tape-continuation" aria-label="La cinta continúa a la derecha">···</span></div></div>}
      </div>
      {run && (
        <FloatingPanel key={machine.kind} title="Historial" iconOnly icon="M3 12a9 9 0 1 1 2.6 6.4M3 5v7h6m3-5v5l3 2">
          <StepHistory trace={props.trace} cursor={props.cursor} onSeek={props.onSeek} />
        </FloatingPanel>
      )}
      <div className={`configuration-panel${machine.kind === 'pda' ? ' branch-panel' : ''}`}><div className="configuration-heading"><strong>{machine.kind === 'nfa' ? 'Estados activos' : machine.kind === 'pda' ? 'Ramas' : 'Estado actual'}</strong>{machine.kind === 'pda' && <span>{run?.configurations.length ?? 0} activas</span>}</div>
        {machine.kind === 'nfa' ? <div className="state-chips">{run?.configurations.length ? run.configurations.map(item => <span className="state-chip" key={item.stateId}><span key={motionKey} className="configuration-value">{stateName(machine, item.stateId)}</span></span>) : <code>∅</code>}</div> : machine.kind === 'pda' ? <>
          {!!run?.configurations.length && <label className="branch-label"><span className="sr-only">Rama a inspeccionar</span><select value={branch} onChange={event => setBranch(Number(event.target.value))}>{run.configurations.map((item, index) => <option value={index} key={index}>{index + 1}. {stateName(machine, item.stateId)} · posición {item.inputIndex}</option>)}</select></label>}
        </> : <span className="state-chip large"><span key={motionKey} className="configuration-value">{config ? stateName(machine, config.stateId) : '—'}</span></span>}
      </div>
      {machine.kind === 'pda' && <section className="configuration-panel stack-panel" aria-labelledby="stack-heading">
        <div className="configuration-heading"><strong id="stack-heading">Pila</strong></div>
        <div className="stack-scroll" ref={stackRef} role="region" aria-label="Pila de la rama seleccionada" tabIndex={0}>
          {config?.stack?.length ? <ol className="stack-cells" role="list" aria-label="Símbolos de la pila, del tope al fondo">
            {config.stack.map((symbol, index, stack) => <li key={`${stack.length - index}:${symbol}`} className={`stack-cell${index === 0 ? ' stack-top' : ''}`} aria-label={`${symbol}${index === 0 ? ', tope' : ''}`}>
              <span className="stack-symbol">{symbol}</span>{index === 0 && <small className="stack-top-label" key={motionKey}>Tope</small>}
            </li>)}
          </ol> : <p className="stack-empty">{config ? 'Pila vacía' : 'Sin configuración'}</p>}
        </div>
      </section>}
    </div>
    <p className="sr-only" aria-live="polite" aria-atomic="true">{status}{run && `. ${run.message}`}</p>
    {run?.status === 'inconclusive' && <p className="run-notice">{run.message}</p>}
  </section>;
}
