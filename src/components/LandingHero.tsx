import { useRef, type MouseEventHandler } from 'react';
import type { MachineKind } from '../domain';
import { MODEL_NAMES, MODEL_SHORT } from '../format';
import LandingDemo from './LandingDemo';
import './LandingHero.css';

const KINDS: MachineKind[] = ['dfa', 'nfa', 'pda', 'tm', 'cfg'];
const PROFESSOR_PAGE_URL =
  'https://sites.google.com/site/sergiosramirezrico/eafit/si2002-st0270';

interface ReferenceLink {
  label: string;
  href: string;
}

interface ReferenceEntry {
  title: string;
  href?: string;
  meta?: string;
  links?: ReferenceLink[];
}

interface ReferenceGroup {
  badge: string;
  title: string;
  entries: ReferenceEntry[];
}

const REFERENCE_GROUPS: ReferenceGroup[] = [
  {
    badge: 'Curso',
    title: 'Material y evaluaciones',
    entries: [
      {
        title: 'Página oficial · SI2002-ST0270',
        href: PROFESSOR_PAGE_URL,
        meta: 'Prof. Sergio S. Ramírez Rico',
      },
      {
        title: 'Parciales de semestres anteriores',
        href: 'https://drive.google.com/drive/folders/1eP4MxLXJWFJvOATiJQVb9D6PoUP3jyC0?usp=sharing',
        meta: 'Exámenes pasados en Google Drive',
      },
      {
        title: 'Plan de trabajo semanal',
        href: 'https://drive.google.com/file/d/1ZuR5P3d47WzvKp0YGa5CibmYbcUmERHg/view?usp=sharing',
        meta: 'Cronograma y ejercicios sugeridos',
      },
      {
        title: 'Programas oficiales (cuenta EAFIT)',
        links: [
          {
            label: 'Programa SI2002',
            href: 'https://eafit-my.sharepoint.com/:b:/g/personal/ssramirezr_eafit_edu_co/EQRHvPB_X0FPjQx_n58rD7QBZAddGxuZaBgNnsiBSqU27Q?e=Klflbj',
          },
          {
            label: 'Programa ST0270',
            href: 'https://eafit-my.sharepoint.com/:b:/g/personal/ssramirezr_eafit_edu_co/IQAz0VAWZiXTQa_TjRwaXYgpAdHtuBVuv8vlJdygFVPQHlc?e=adgdAs',
          },
        ],
      },
    ],
  },
  {
    badge: 'Clase',
    title: 'Diapositivas y apuntes',
    entries: [
      {
        title: 'Diapositivas · Sergio Ramírez Rico',
        href: 'https://drive.google.com/drive/folders/1tN8Fr1BdVpLTwbIQwl_qaLFRnDAB-Zyo?usp=drive_link',
        meta: 'Presentaciones del curso en Google Drive',
      },
      {
        title: 'Curso ST0270 · Andrés Sicard Ramírez',
        href: 'https://asr.github.io/cursos/st0270-lenguajes-formales-y-compiladores/index.html',
        meta: 'Diapositivas por tema y JFLAP',
      },
      {
        title: 'Apuntes de Kozen (Cornell)',
        links: [
          {
            label: 'Autómatas finitos',
            href: 'https://www.cs.cornell.edu/courses/cs6861/2024sp/Handouts/ACLec2-6.pdf',
          },
          {
            label: 'Expresiones regulares',
            href: 'https://www.cs.cornell.edu/courses/cs6861/2024sp/Handouts/ACLec7-12.pdf',
          },
          {
            label: 'Máquinas de Turing',
            href: 'https://www.cs.cornell.edu/courses/cs4820/2014sp/notes/kozen-computability-sp13.pdf',
          },
        ],
      },
    ],
  },
  {
    badge: 'Libros',
    title: 'Bibliografía del curso',
    entries: [
      {
        title: 'Kozen (1997 / 2012) · Automata and Computability',
        meta: 'Libro guía principal',
        links: [
          {
            label: 'Springer',
            href: 'https://doi.org/10.1007/978-1-4612-1844-9',
          },
          {
            label: 'Biblioteca EAFIT',
            href: 'https://ebookcentral-proquest-com.ezproxy.eafit.edu.co/lib/eafit/detail.action?docID=3076071',
          },
        ],
      },
      {
        title: 'Aho, Lam, Sethi y Ullman (2007)',
        meta: 'Compilers: Principles, Techniques, & Tools (2.ª ed.)',
        links: [
          {
            label: 'Material suplementario',
            href: 'https://suif.stanford.edu/dragonbook/',
          },
        ],
      },
      {
        title: 'Linz (2016)',
        meta: 'An Introduction to Formal Languages and Automata (6.ª ed.)',
      },
      {
        title: 'Sipser (2012)',
        meta: 'Introduction to the Theory of Computation (3.ª ed.)',
      },
    ],
  },
];

function ModelIcon({ kind }: { kind: MachineKind }) {
  return (
    <svg className="model-sketch" viewBox="0 0 72 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === 'dfa' && <>
        <circle cx="13" cy="24" r="10" fill="#dce9d7" />
        <path d="M23 24h20m-5-5 5 5-5 5" />
        <circle cx="56" cy="24" r="12" fill="#dce9d7" />
        <circle cx="56" cy="24" r="8" />
      </>}
      {kind === 'nfa' && <>
        <path d="M19 22Q31 10 45 10m-5-4 5 4-5 5M19 26q12 12 26 12m-5 4 5-4-5-5" />
        <circle cx="12" cy="24" r="9" fill="#f6ded0" />
        <circle cx="57" cy="10" r="8" fill="#f6ded0" />
        <circle cx="57" cy="38" r="8" fill="#f6ded0" />
      </>}
      {kind === 'pda' && <>
        <path d="M6 10v33h39V10" />
        {[30, 18, 6].map(y => <rect key={y} x="11" y={y} width="29" height="9" rx="2" fill="#f5dfb1" />)}
        <path d="M54 6v21m-4-5 4 5 4-5M65 27V6m-4 5 4-5 4 5" />
      </>}
      {kind === 'tm' && <>
        <path d="M2 15h68M2 37h68M8 15v22m56-22v22" />
        <rect x="26" y="15" width="20" height="22" fill="#dce9d7" />
        <path d="m31 5 5 5 5-5ZM35 22h2v8" fill="currentColor" />
        <rect x="14" y="22" width="6" height="8" rx="3" />
        <rect x="52" y="22" width="6" height="8" rx="3" />
      </>}
      {kind === 'cfg' && <>
        <path d="M36 14v17M12 31l21-19m27 19L39 12" />
        <circle cx="36" cy="10" r="8" fill="#f6ded0" />
        <circle cx="36" cy="37" r="8" fill="#f6ded0" />
        <rect x="5" y="30" width="14" height="14" rx="3" />
        <rect x="53" y="30" width="14" height="14" rx="3" />
      </>}
    </svg>
  );
}

function Arrow() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 16 16 4M5 4h11v11" />
    </svg>
  );
}

export default function LandingHero({ onEnterLab, onSelectModel }: {
  onEnterLab: MouseEventHandler<HTMLButtonElement>;
  onSelectModel: (kind: MachineKind) => void;
}) {
  const references = useRef<HTMLDialogElement>(null);

  return (
    <section className="landing-screen" aria-label="Laboratorio de lenguajes formales">
      <header className="landing-header">
        <div className="landing-brand">
          <img width="44" height="44" src={`${import.meta.env.BASE_URL}automata.svg`} alt="" />
          Autómata
        </div>
        <button className="text-button" aria-haspopup="dialog" onClick={() => references.current?.showModal()}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14" />
          </svg>
          Referencias
        </button>
        <button className="landing-enter" aria-label="Abrir laboratorio" onClick={onEnterLab}>
          <span><span className="enter-verb">Abrir </span>laboratorio</span><Arrow />
        </button>
      </header>

      <div className="landing-intro">
        <div className="landing-copy">
          <h1>Lenguajes <em>formales</em></h1>
          <p>Construye autómatas y árboles de derivación. Prueba cadenas y sigue cada paso en el lienzo.</p>
        </div>
        <LandingDemo />
      </div>

      <section className="landing-choices" aria-labelledby="models-title">
        <h2 id="models-title">Elige un modelo</h2>
        <div className="landing-models">
          {KINDS.map(item => (
            <button key={item} className="landing-model-card" onClick={() => onSelectModel(item)}>
              <span className="model-key">
                <ModelIcon kind={item} />
                <span className="card-title">{MODEL_SHORT[item]}</span>
                <span className="card-description">{MODEL_NAMES[item]}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <dialog className="reference-dialog" ref={references} aria-labelledby="references-title">
        <header>
          <h2 id="references-title">Referencias del curso</h2>
          <button className="text-button" aria-label="Cerrar referencias" onClick={() => references.current?.close()}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
              <path d="M4 4l12 12M4 16 16 4" />
            </svg>
          </button>
        </header>
        <div className="landing-references">
          {REFERENCE_GROUPS.map((group) => (
            <section key={group.badge} className="landing-ref-card" aria-label={group.title}>
              <div className="landing-ref-card__header">
                <span className="ref-badge">{group.badge}</span>
                <h3>{group.title}</h3>
              </div>
              <ul className="landing-ref-list">
                {group.entries.map((entry) => (
                  <li key={entry.title} className="landing-ref-item">
                    {entry.href ? (
                      <a href={entry.href} target="_blank" rel="noreferrer">
                        {entry.title}
                      </a>
                    ) : (
                      <strong className="landing-ref-item__title">{entry.title}</strong>
                    )}
                    {entry.meta && <span className="landing-ref-item__meta">{entry.meta}</span>}
                    {entry.links && (
                      <div className="landing-ref-links">
                        {entry.links.map((link) => (
                          <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                            {link.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </dialog>
    </section>
  );
}
