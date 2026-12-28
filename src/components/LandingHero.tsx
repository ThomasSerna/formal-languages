import { useEffect, useRef, type MouseEvent } from 'react';
import type { MachineKind } from '../domain';
import { MODEL_NAMES, MODEL_SHORT } from '../format';
import { References } from './References';
import { coverMeta } from './landingMeta';

const KINDS: MachineKind[] = ['dfa', 'nfa', 'pda', 'tm', 'cfg'];

function Arrow() {
  return (
    <svg className="open-arrow" aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.65">
      <path d="M4 18 18 4M4.5 4H18v13.5" />
    </svg>
  );
}

const glyphs = {
  dfa: <>
    <circle cx="9" cy="17" r="7" />
    <path d="M16 17h17m-5-5 5 5-5 5" />
    <circle cx="44" cy="17" r="10" />
    <circle cx="44" cy="17" r="6" fill="var(--paper)" />
  </>,
  nfa: <>
    <circle cx="9" cy="17" r="7" />
    <path d="M16 16Q25 8 36 8m-4-4 4 4-4 4M16 18q9 8 20 8m-4-4 4 4-4 4" />
    <circle cx="46" cy="8" r="6" /><circle cx="46" cy="26" r="6" />
  </>,
  pda: <>
    <path d="M3 7v25h30V7M43 4v22m-4-4 4 4 4-4M53 26V4m-4 4 4-4 3 4" />
    {[2, 11, 20].map(y => <rect key={y} x="8" y={y} width="20" height="6" rx="1" />)}
  </>,
  tm: <>
    <path d="M1 10h54M1 30h54M4 10v20m16-20v20m16-20v20m16-20v20M24 2l4 4 4-4zM27 17l2-1v8" />
    <rect x="10" y="16" width="4.5" height="8" rx="2.25" fill="none" />
    <rect x="42" y="16" width="4.5" height="8" rx="2.25" fill="none" />
  </>,
  cfg: <>
    <path d="M28 12v10M23 10 8 22m25-12 15 12" />
    <circle cx="28" cy="7" r="5" /><circle cx="28" cy="27" r="5" />
    <rect x="3" y="22" width="10" height="10" rx="1" /><rect x="43" y="22" width="10" height="10" rx="1" />
  </>,
};

function StateLoop() {
  const loop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const surface = loop.current!;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)');
    const controller = new AbortController();
    async function start() {
      const { animateLoop } = await import('./landingMotion');
      if (!controller.signal.aborted) animateLoop(surface, controller.signal);
    }
    if (motion.matches) void start();
    else motion.addEventListener('change', start, { once: true, signal: controller.signal });
    return () => controller.abort();
  }, []);

  return (
    <div ref={loop} className="state-loop relative select-none justify-self-center" data-sculpture="" aria-hidden="true">
      <div className="loop-reveal">
        <img width="1760" height="1188" alt="" draggable={false} fetchPriority="high"
          src="./figuras/estados.webp"
          srcSet="./figuras/estados-sm.webp 880w, ./figuras/estados.webp 1760w"
          sizes="(max-width: 680px) 70vw, 45vw" />
        <svg className="absolute" viewBox="0 0 720 486" fill="currentColor">
          <text x="193" y="292">q<tspan dy="9" fontSize="26">0</tspan></text>
          <text x="520" y="229">q<tspan dy="9" fontSize="26">1</tspan></text>
        </svg>
      </div>
    </div>
  );
}

type Props = {
  onEnterLab?: (event: MouseEvent<HTMLButtonElement>, model?: MachineKind) => void;
};

export default function LandingHero({ onEnterLab }: Props) {
  const references = useRef<HTMLDialogElement>(null);
  return (
    <section className="landing-screen grid" aria-label="Laboratorio de lenguajes formales">
      <header className="landing-header flex items-center justify-between">
        <div className="landing-brand">
          <img width="64" height="64" src={coverMeta.icon} alt="Autómata" />
        </div>
        <nav className="flex items-center" aria-label="Principal">
          <button className="references-open" aria-label="Referencias" aria-haspopup="dialog" onClick={() => references.current?.showModal()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14" />
            </svg>
            <span>Referencias</span>
          </button>
          <button className="landing-enter" onClick={event => onEnterLab?.(event)}>
            Abrir laboratorio <Arrow />
          </button>
        </nav>
      </header>

      <div className="landing-intro grid items-center">
        <div className="landing-copy">
          <h1 aria-label="Lenguajes formales">
            <span><span>Lenguajes</span></span>{' '}
            <span><span>formales<span className="stop" aria-hidden="true">.</span></span></span>
          </h1>
          <p>Un laboratorio para construir autómatas, probar cadenas y seguir derivaciones paso a paso.</p>
        </div>
        <StateLoop />
      </div>

      <section className="model-picker" aria-labelledby="models-title">
        <h2 id="models-title" className="flex items-center">Modelos del laboratorio</h2>
        <div className="model-index grid">
          {KINDS.map(item => (
            <button key={item} className="model-row" onClick={event => onEnterLab?.(event, item)}>
              <span className="model-key">
                <svg className="model-icon" aria-hidden="true" viewBox="0 0 56 34" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  {glyphs[item]}
                </svg>
                <span className="model-abbreviation">{MODEL_SHORT[item]}</span>
                <span className="model-name">{MODEL_NAMES[item]}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
      <References ref={references} />
    </section>
  );
}
