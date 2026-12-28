import Head from 'next/head';
import manifest from '../../dist/.vite/manifest.json';
import LandingHero from '../../src/components/LandingHero';
import { coverMeta } from '../../src/components/landingMeta';

// Next supplies the static page. The existing React entry hydrates it so the
// lab and the cover share a single history, draft state and transition.
export const config = { runtime: 'nodejs', unstable_runtimeJS: false };

export function getStaticProps() {
  const { file, css, assets } = manifest['index.html'];
  const font = assets.find(path => path.includes('inter-latin-')) ?? null;
  return { props: { file, css, font } };
}

export default function Home({ file, css, font }: ReturnType<typeof getStaticProps>['props']) {
  return (
    <>
      <Head>
        <title>{coverMeta.title}</title>
        <meta name="theme-color" content={coverMeta.color} />
        <meta name="description" content="Laboratorio visual para construir autómatas, probar cadenas y seguir derivaciones paso a paso." />
        <link rel="icon" type="image/svg+xml" href={coverMeta.icon} />
        {font && <link rel="preload" as="font" type="font/woff2" href={`./${font}`} crossOrigin="anonymous" />}
        {css.map(path => <link key={path} rel="stylesheet" href={`./${path}`} />)}
        <script type="module" src={`./${file}`} />
      </Head>
      <main className="app-main" data-input="keyboard">
        <LandingHero />
      </main>
    </>
  );
}
