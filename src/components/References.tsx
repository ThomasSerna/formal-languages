import type { RefObject } from 'react';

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

export function References({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  return (
    <dialog className="reference-dialog" ref={ref} aria-labelledby="references-title">
      <header className="flex items-center justify-between">
        <h2 id="references-title">Referencias del curso</h2>
        <button className="circle-button" aria-label="Cerrar referencias" onClick={() => ref.current?.close()}>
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
  );
}
