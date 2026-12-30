import { useLayoutEffect, useRef } from 'react';
import { LIMITS, type CfgMachine } from '../domain';
import {
  formatProduction, validateCfg, validateCfgInput,
  type CfgDerivationResult, type CfgDerivationStep, type DerivationStrategy,
} from '../cfg';
import FloatingPanel from './FloatingPanel';
import PlaybackControls, { type PlaybackProps } from './PlaybackControls';
import { RunStatus, SimulationInput } from './SimulationControls';
import './Simulator.css';

interface HistoryProps {
  steps: CfgDerivationStep[];
  cursor: number;
  onSeek: (index: number) => void;
}

export function CfgHistory({ steps, cursor, onSeek }: HistoryProps) {
  const current = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => current.current?.scrollIntoView({ block: 'nearest' }));
    return () => cancelAnimationFrame(frame);
  }, [cursor]);

  return (
    <ol className="history cfg-step-list" start={0}>
      {steps.map(item => (
        <li key={item.step}>
          <button
            type="button" ref={cursor === item.step ? current : null}
            aria-current={cursor === item.step ? 'step' : undefined}
            onClick={() => onSeek(item.step)}
          >
            <strong>Paso {item.step}</strong>
            <code>
              {item.step > 0 && <span className="cfg-step-arrow">→<sub>{item.arrow.split('_')[1]}</sub> </span>}
              {item.formula}
            </code>
            {item.production && <code>{formatProduction(item.production)}</code>}
          </button>
        </li>
      ))}
    </ol>
  );
}

interface Props extends HistoryProps, Pick<PlaybackProps, 'playing' | 'speed' | 'onSpeed' | 'onTogglePlay'> {
  machine: CfgMachine;
  input: string;
  onInput: (word: string) => void;
  result: CfgDerivationResult;
  strategy: DerivationStrategy;
  onStrategy: (value: DerivationStrategy) => void;
  treeIndex: number;
  onTree: (index: number) => void;
  showFuture: boolean;
  onShowFuture: (show: boolean) => void;
  onCompare: () => void;
}

export default function CfgSimulation({
  machine, input, onInput, result, steps, cursor, onSeek, playing, speed, onSpeed, onTogglePlay,
  strategy, onStrategy, treeIndex, onTree, showFuture, onShowFuture, onCompare,
}: Props) {
  const error = validateCfg(machine)[0]?.message ?? validateCfgInput(machine, input);
  const step = steps[cursor];
  const end = steps.length - 1;

  return (
    <section className="simulator simulator-cfg" aria-label="Prueba de una cadena">
      <div className="simulation-top">
        <SimulationInput alphabet={machine.alphabet} input={input} onInput={onInput} limit={LIMITS.cfgInput} error={error} />
        <PlaybackControls
          playing={playing} speed={speed} onSpeed={onSpeed} onTogglePlay={onTogglePlay}
          canRewind={cursor > 0} canAdvance={cursor < end} canReset={cursor > 0 || playing}
          onPrevious={() => onSeek(cursor - 1)} onNext={() => onSeek(cursor + 1)} onReset={() => onSeek(0)}
        />
      </div>
      {error ? (
        <p className="form-error" id="input-error" role="alert">{error}</p>
      ) : (
        <div className="execution-layout">
          <div className="run-info" role="status">
            <RunStatus status={result.accepted ? 'accepted' : 'rejected'}>
              {result.accepted ? 'Pertenece a L(G)' : 'No pertenece a L(G)'}
            </RunStatus>
            {step && <span className="step-count">Paso <strong>{cursor}</strong> de {end}</span>}
          </div>
          {step && (
            <>
              <div className="execution-main cfg-options">
                <div className="cfg-switch" role="group" aria-label="Orden de derivación">
                  <button type="button" aria-pressed={strategy === 'leftmost'} onClick={() => onStrategy('leftmost')}>Izquierda</button>
                  <button type="button" aria-pressed={strategy === 'rightmost'} onClick={() => onStrategy('rightmost')}>Derecha</button>
                </div>
                <label>
                  <input type="checkbox" checked={showFuture} onChange={event => onShowFuture(event.target.checked)} />
                  <span><span className="cfg-show-label">Mostrar </span>árbol completo</span>
                </label>
                {result.ambiguous && (
                  <div className="cfg-alternatives">
                    <select
                      aria-label="Elegir árbol" title={`Al menos ${result.trees.length} árboles distintos`}
                      value={treeIndex} onChange={event => onTree(Number(event.target.value))}
                    >
                      {result.trees.map((_, index) => (
                        <option key={index} value={index}>Árbol {index + 1} de {result.trees.length}</option>
                      ))}
                    </select>
                    <button type="button" className="text-button" onClick={onCompare}>Comparar árboles</button>
                  </div>
                )}
              </div>
              <FloatingPanel title="Historial" iconOnly icon="M3 12a9 9 0 1 1 2.6 6.4M3 5v7h6m3-5v5l3 2">
                {result.nullable.length > 0 && <p className="cfg-nullable">Anulables <code>{`{${result.nullable.join(', ')}}`}</code></p>}
                <CfgHistory steps={steps} cursor={cursor} onSeek={onSeek} />
              </FloatingPanel>
              <div className="configuration-panel" aria-live="polite" aria-atomic="true">
                <div className="configuration-heading"><strong>{step.production ? 'Producción aplicada' : 'Símbolo inicial'}</strong></div>
                <code className="state-chip">{step.production ? formatProduction(step.production) : machine.startSymbol}</code>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
