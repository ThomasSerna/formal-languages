import { useEffect, useState } from 'react';
import { createRun, stepRun } from '../engine';
import { EXAMPLES, EXAMPLE_INPUTS } from '../examples';
import HoverDotsBackground from './HoverDotsBackground';

const machine = EXAMPLES.dfa;
const start = createRun(machine, EXAMPLE_INPUTS.dfa);

// The two states and their four edges follow the default editable DFA.
const edges = [
  { id: 'd0', d: 'M104 111 C45 36 170 14 140 98', x: 95, y: 34, symbol: '0' },
  { id: 'd1', d: 'M179 117 Q270 42 357 114', x: 270, y: 64, symbol: '1' },
  { id: 'd2', d: 'M402 102 C370 14 496 36 438 108', x: 445, y: 34, symbol: '0' },
  { id: 'd3', d: 'M361 183 Q270 258 183 186', x: 270, y: 250, symbol: '1' },
];

export default function LandingDemo() {
  const [run, setRun] = useState(start);
  const [playing, setPlaying] = useState(false);
  const done = run.status === 'accepted';
  const current = run.configurations[0].stateId;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      const next = stepRun(machine, run);
      setRun(next);
      if (next.status !== 'running') setPlaying(false);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [playing, run]);

  return (
    <div className="landing-demo" role="group" aria-label={machine.name}>
      <HoverDotsBackground />
      <svg className="demo-graph" viewBox="0 0 540 268" role="img" aria-label="Autómata de ejemplo. Cada 1 cambia el estado y cada 0 lo mantiene. El estado inicial y de aceptación es q0.">
        <defs>
          <marker id="demo-arrow" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M1 1 11 6 1 11Z" fill="currentColor" />
          </marker>
          <pattern id="demo-lines" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <path d="M0 0V5" stroke="currentColor" strokeWidth="2.5" />
          </pattern>
        </defs>
        <path className="demo-edge" d="M21 150H79" markerEnd="url(#demo-arrow)" />
        {edges.map(edge => (
          <g key={edge.id}>
            <path className="demo-edge" d={edge.d} markerEnd="url(#demo-arrow)" />
            {run.transitionIds.includes(edge.id) && <path className="demo-trace" d={edge.d} pathLength="1" />}
            <text x={edge.x} y={edge.y} textAnchor="middle">{edge.symbol}</text>
          </g>
        ))}
        {machine.states.map((state, i) => (
          <g key={state.id} transform={`translate(${i === 0 ? 136 : 404} 150)`} className={current === state.id ? 'demo-current' : ''}>
            <circle cx="7" cy="7" r="53" fill="url(#demo-lines)" />
            <circle className="demo-node" r="53" />
            {machine.acceptingStateIds.includes(state.id) && <circle r="45" fill="none" stroke="currentColor" strokeWidth="1.8" />}
            <text className="demo-label" x="-2" y="11" textAnchor="middle">q<tspan dy="6" fontSize="27">{i}</tspan></text>
          </g>
        ))}
      </svg>
      <div className="demo-controls">
        <button type="button" aria-label={playing ? 'Pausar ejemplo' : done ? 'Repetir ejemplo' : 'Reproducir ejemplo'} onClick={() => {
          if (done) setRun(start);
          setPlaying(!playing);
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            {done ? <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              : <path d={playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4.7Q7 3 8.6 4L21 12 8.6 20Q7 21 7 19.3Z'} />}
          </svg>
        </button>
        <div className="demo-word" role="group" aria-label={`Cadena ${EXAMPLE_INPUTS.dfa}`}>
          {run.input.map((symbol, i) => <span key={i} className={i < run.step ? 'read' : ''} aria-current={i === run.step ? 'step' : undefined}>{symbol}</span>)}
        </div>
        <span role="status" className={done ? 'demo-result' : 'sr-only'}>{done ? 'Aceptada' : `Paso ${run.step}, estado ${current}`}</span>
      </div>
    </div>
  );
}
