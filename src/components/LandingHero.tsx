import { useEffect, useRef, useState, type MouseEventHandler } from 'react';
import type { MachineKind } from '../domain';
import { MODEL_NAMES, MODEL_SHORT } from '../format';
import { References } from './References';
import { coverMeta, setMeta, showLabMeta } from './landingMeta';

const KINDS: MachineKind[] = ['dfa', 'nfa', 'pda', 'tm', 'cfg'];
const GITHUB = 'https://github.com/ThomasSerna/formal-languages';

function Arrow({ angle = 0 }: { angle?: number }) {
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path transform={`rotate(${angle} 12 12)`} d="M2 12h19m-8-8 8 8-8 8" />
    </svg>
  );
}

function Plate({ kind, priority = false }: { kind: MachineKind; priority?: boolean }) {
  const src = './figuras/' + kind;
  return (
    <img width="1520" height="1520" alt="" draggable={false}
      fetchPriority={priority ? 'high' : 'low'} loading={priority ? 'eager' : 'lazy'}
      src={src + '.webp'} srcSet={`${src}-sm.webp 760w, ${src}.webp 1520w`}
      sizes="(max-width: 740px) 83vw, 48vw" />
  );
}

type Props = {
  onEnterLab?: MouseEventHandler<HTMLButtonElement>;
  onSelectModel?: (kind: MachineKind) => void;
};

export default function LandingHero({ onEnterLab, onSelectModel }: Props) {
  const root = useRef<HTMLElement>(null);
  const references = useRef<HTMLDialogElement>(null);
  const models = useRef<HTMLElement>(null);
  const [figure, setFigure] = useState(0);
  const [preview, setPreview] = useState<MachineKind>('dfa');
  const kind = KINDS[figure];

  useEffect(() => {
    setMeta(coverMeta);
    return showLabMeta;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    async function start() {
      const { animateCover } = await import('./landingMotion');
      if (root.current && !controller.signal.aborted) animateCover(root.current, controller.signal);
    }
    if (motion.matches) void start();
    else motion.addEventListener('change', start, { once: true, signal: controller.signal });
    return () => controller.abort();
  }, []);

  function scrollTo(target: HTMLElement | null) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' });
  }

  function turn(step: number) {
    setFigure(index => (index + step + KINDS.length) % KINDS.length);
  }

  return (
    <section ref={root} className="landing-screen" aria-label="Laboratorio de lenguajes formales" tabIndex={-1}>
      <div className="cover grid overflow-clip">
        <header className="landing-header relative flex items-center justify-between">
          <div className="landing-brand flex items-center">
            <img width="52" height="44" src={coverMeta.icon} alt="" />
            Autómata
          </div>
          <nav className="flex items-center" aria-label="Principal">
            <button className="nav-link" onClick={() => scrollTo(models.current)}>Modelos</button>
            <button className="nav-link" aria-haspopup="dialog" onClick={() => references.current?.showModal()}>
              Referencias
            </button>
            <a className="nav-link github" href={GITHUB} target="_blank" rel="noreferrer">
              GitHub <Arrow angle={-45} />
            </a>
          </nav>
        </header>

        <div className="landing-intro grid items-center">
          <div className="landing-copy relative">
            <h1 aria-label="Lenguajes formales">
              <span><span>Lenguajes</span></span>{' '}
              <span><span>formales<span className="stop" aria-hidden="true">.</span></span></span>
            </h1>
            <p>Un laboratorio visual para construir autómatas, probar cadenas y seguir derivaciones paso a paso.</p>
            <button className="landing-enter" onClick={onEnterLab}>
              Abrir laboratorio <Arrow angle={-45} />
            </button>
          </div>

          <div className="plate relative aspect-square select-none justify-self-center" data-sculpture="" aria-hidden="true">
            <div className="plate-tilt">
              <div className="plate-reveal" key={kind}>
                <Plate kind={kind} priority />
              </div>
            </div>
          </div>
        </div>

        <div className="cover-bottom relative flex items-center justify-between">
          <button className="discover" onClick={() => scrollTo(models.current)}>
            <Arrow angle={90} /> Explorar modelos
          </button>
          <div className="figure-controls flex items-center">
            <span className="figure-caption flex items-center" aria-live="polite" aria-atomic="true">
              <span className="micro">Fig. 0{figure + 1}</span>
              <span key={kind}>{MODEL_NAMES[kind]}</span>
            </span>
            <button className="circle-button" aria-label="Figura anterior" onClick={() => turn(-1)}>
              <Arrow angle={180} />
            </button>
            <button className="circle-button" aria-label="Figura siguiente" onClick={() => turn(1)}>
              <Arrow />
            </button>
          </div>
        </div>
      </div>

      <section id="explorar" ref={models} tabIndex={-1} aria-labelledby="models-title">
        <div className="model-layout grid">
          <div>
            <h2 id="models-title">Modelos<sup aria-hidden="true">(0{KINDS.length})</sup></h2>
            <div className="model-art" aria-hidden="true">
              <div key={preview}><Plate kind={preview} /></div>
            </div>
          </div>
          <div className="model-index">
            {KINDS.map((item, i) => (
              <button key={item} className="model-row"
                onPointerMove={() => setPreview(item)} onFocus={() => setPreview(item)}
                onClick={() => onSelectModel?.(item)}>
                <span className="micro">0{i + 1}</span>
                <span className="model-abbreviation">{MODEL_SHORT[item]}</span>
                <span className="model-name">{MODEL_NAMES[item]}</span>
                <Arrow angle={-45} />
              </button>
            ))}
          </div>
        </div>
        <footer className="flex items-center justify-between">
          <a className="nav-link" href={GITHUB} target="_blank" rel="noreferrer">GitHub <Arrow angle={-45} /></a>
          <button className="nav-link" onClick={() => scrollTo(root.current)}>Volver al inicio <Arrow angle={-90} /></button>
        </footer>
      </section>
      <References ref={references} />
    </section>
  );
}
