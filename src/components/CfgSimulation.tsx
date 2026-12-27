import { useEffect, useMemo, useState } from 'react';
import { LIMITS, type CfgMachine } from '../domain';
import { buildDerivationSteps, deriveCfgString, formatProduction, validateCfg, validateCfgInput, type DerivationStrategy } from '../cfg';
import CfgTree from './CfgTree';
import PlaybackControls from './PlaybackControls';
import './Simulator.css';

interface Props {
  machine: CfgMachine;
  input: string;
  onInput: (word: string) => void;
  open: boolean;
}

export default function CfgSimulation({ machine, input, onInput, open }: Props) {
  const [strategy, setStrategy] = useState<DerivationStrategy>('leftmost');
  const [treeIndex, setTreeIndex] = useState(0);
  const [compare, setCompare] = useState(false);
  const [showFuture, setShowFuture] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(800);

  const result = useMemo(() => open ? deriveCfgString(machine, input) : null, [open, machine, input]);
  const tree = result?.trees[treeIndex] ?? result?.trees[0];
  const steps = useMemo(() => tree ? buildDerivationSteps(tree, strategy, machine) : [], [tree, strategy, machine]);
  const step = steps[cursor] ?? steps[0];
  const end = steps.length - 1;

  useEffect(() => {
    setTreeIndex(0);
    setCompare(false);
    setPlaying(false);
    setCursor(0);
  }, [machine, input]);

  useEffect(() => {
    if (!open || !playing || cursor >= end) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setCursor(cursor + 1), speed);
    const pause = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', pause);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', pause);
    };
  }, [open, playing, cursor, speed, end]);

  if (!result) return null;
  const symbols = Array.from(input);
  const inputError = validateCfg(machine)[0]?.message ?? validateCfgInput(machine, input);
  const seek = (index: number) => { setPlaying(false); setCursor(index); };

  return (
    <section className="cfg-test" aria-label="Prueba de una cadena">
      <div className="cfg-test-input">
        <label className="sr-only" htmlFor="input-word">Cadena de entrada</label>
        <div className="input-with-action">
          <input
            id="input-word" value={input} onChange={event => onInput(event.target.value)}
            placeholder="ε" spellCheck={false} autoComplete="off" aria-invalid={!!inputError}
            aria-describedby={inputError ? 'cfg-input-error' : undefined}
          />
          <button disabled={!symbols.length} onClick={() => onInput(symbols.slice(0, -1).join(''))} aria-label="Borrar último símbolo">⌫</button>
          <button onClick={() => onInput('')} aria-label="Usar ε" title="Probar la cadena vacía">ε</button>
        </div>
        <div className="input-alphabet" role="group" aria-label="Añadir símbolos">
          <span aria-hidden="true">Σ</span>
          {machine.alphabet.map(sym => (
            <button key={sym} disabled={symbols.length >= LIMITS.cfgInput} onClick={() => onInput(input + sym)} aria-label={`Añadir ${sym}`}>{sym}</button>
          ))}
        </div>
        {inputError ? (
          <p className="form-error" id="cfg-input-error" role="alert">{inputError}</p>
        ) : (
          <span className={`run-status ${result.accepted ? 'accepted' : 'rejected'}`} role="status">
            <span className="status-dot" aria-hidden="true" />
            {result.accepted ? 'Pertenece a L(G)' : 'No pertenece a L(G)'}
          </span>
        )}
        {result.ambiguous && (
          <div className="cfg-ambiguity-banner">
            <span>Al menos {result.trees.length} árboles distintos</span>
            <div className="cfg-switch" role="group" aria-label="Elegir árbol">
              {result.trees.map((_, index) => (
                <button key={index} aria-pressed={!compare && index === treeIndex} onClick={() => { setCompare(false); setTreeIndex(index); seek(0); }}>Árbol {index + 1}</button>
              ))}
            </div>
            <button className="text-button" aria-pressed={compare} onClick={() => { setPlaying(false); setCompare(!compare); }}>
              {compare ? 'Volver a la derivación' : 'Comparar árboles'}
            </button>
          </div>
        )}
      </div>

      {compare && result.ambiguous ? (
        <div className="cfg-tree-compare-grid">
          {result.trees.slice(0, 2).map((candidate, index) => (
            <figure key={candidate.id + index}>
              <figcaption>Árbol {index + 1}</figcaption>
              <CfgTree tree={candidate} step={buildDerivationSteps(candidate, strategy, machine).at(-1)!} label={`Árbol de derivación ${index + 1}`} />
            </figure>
          ))}
        </div>
      ) : step && tree && (
        <>
          <div className="cfg-guided">
            <div className="cfg-guided-word" aria-live="polite" aria-atomic="true">
              <code>{step.formula}</code>
              <span className="step-count">Paso <strong>{step.step}</strong> de {end}</span>
            </div>
            <PlaybackControls
              playing={playing}
              speed={speed}
              onSpeed={setSpeed}
              canRewind={cursor > 0}
              canAdvance={cursor < end}
              canReset={cursor > 0 || playing}
              onPrevious={() => seek(cursor - 1)}
              onNext={() => seek(cursor + 1)}
              onTogglePlay={() => setPlaying(!playing)}
              onReset={() => seek(0)}
            />
            <div className="cfg-switch" role="group" aria-label="Orden de derivación">
              <button aria-pressed={strategy === 'leftmost'} onClick={() => { setStrategy('leftmost'); seek(0); }}>Izquierda</button>
              <button aria-pressed={strategy === 'rightmost'} onClick={() => { setStrategy('rightmost'); seek(0); }}>Derecha</button>
            </div>
            <details className="cfg-step-list">
              <summary>Secuencia de derivación</summary>
              {result.nullable.length > 0 && <p>Anulables <code>{`{${result.nullable.join(', ')}}`}</code></p>}
              {steps.map(item => (
                <button key={item.step} aria-current={item === step ? 'step' : undefined} onClick={() => seek(item.step)}>
                  <code>{item.step === 0 ? item.formula : `${item.arrow} ${item.formula}`}</code>
                  {item.production && <code>{formatProduction(item.production)}</code>}
                </button>
              ))}
            </details>
          </div>
          <figure className="cfg-guided-tree">
            <CfgTree
              tree={tree} step={step} showFuture={showFuture} label={`Árbol de derivación en el paso ${step.step}`}
              onInspect={id => {
                const target = steps.find(item => item.expandedNodeId === id);
                if (target) seek(target.step);
              }}
            />
            <figcaption>
              <label><input type="checkbox" checked={showFuture} onChange={event => setShowFuture(event.target.checked)} />Mostrar árbol completo</label>
              {step.production && <code>{formatProduction(step.production)}</code>}
            </figcaption>
          </figure>
        </>
      )}
    </section>
  );
}
