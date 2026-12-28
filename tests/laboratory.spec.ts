import { test, expect, type Page } from '@playwright/test';
import { MODEL_NAMES, MODEL_SHORT } from '../src/format';

const models = ['dfa', 'nfa', 'pda', 'tm', 'cfg'] as const;

type RecordedWindow = Window & { transitions: { phases: string[]; finished: Promise<void> }[] };

async function recordTransitions(page: Page) {
  await page.addInitScript(() => {
    const log: RecordedWindow['transitions'] = [];
    (window as unknown as RecordedWindow).transitions = log;
    if (!document.startViewTransition) return;
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (...args) => {
      const transition = start(...args);
      const phases: string[] = [];
      log.push({ phases, finished: transition.finished });
      // Record the real pseudo-elements while both layers exist, even on a slow browser.
      transition.ready.then(() => {
        for (const layer of ['old', 'new']) {
          phases.push(getComputedStyle(document.documentElement, `::view-transition-${layer}(root)`).animationName);
        }
      }, () => { /* Navigating back can skip a transition before it is ready. */ });
      return transition;
    };
  });
}

async function expectTransitions(page: Page, count: number) {
  const phases = await page.evaluate(async () => {
    const log = (window as unknown as RecordedWindow).transitions;
    await log.at(-1)?.finished;
    return typeof document.startViewTransition === 'function' ? log.map(entry => entry.phases) : null;
  });
  if (phases !== null) expect(phases).toEqual(Array(count).fill(['cover-page', 'reveal-page']));
}

test('el HTML inicial contiene la portada y se activa sin errores de React', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await page.goto('');
  expect(await response!.text()).toContain('aria-label="Lenguajes formales"');
  const sculpture = page.locator('[data-sculpture] img');
  await expect(sculpture).toHaveAttribute('alt', '');
  await expect.poll(() => sculpture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Referencias' }).click();
  await expect(page.getByRole('dialog', { name: 'Referencias del curso' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('la portada da acceso directo a los cinco modelos y permite consultar referencias', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('');
  const landing = page.locator('.landing-screen');
  await expect(landing.getByRole('heading', { name: 'Lenguajes formales', exact: true })).toBeVisible();
  await expect(landing.locator('.landing-brand')).toHaveText('');
  const logo = await landing.getByRole('img', { name: 'Autómata' }).getAttribute('src');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', logo!);
  const rows = landing.locator('.model-row');
  await expect(rows).toHaveCount(models.length);
  await expect(rows.locator('.open-arrow')).toHaveCount(0);
  for (const [index, kind] of models.entries()) {
    const row = rows.nth(index);
    await expect(row).toBeInViewport({ ratio: 1 });
    await expect(row).toHaveAccessibleName(new RegExp(MODEL_SHORT[kind], 'i'));
    await expect(row).toHaveAccessibleName(new RegExp(MODEL_NAMES[kind], 'i'));
  }

  const refsBtn = landing.getByRole('button', { name: 'Referencias', exact: true });
  await refsBtn.click();
  const refsRegion = landing.getByRole('dialog', { name: 'Referencias del curso', exact: true });
  await expect(refsRegion).toBeVisible();
  await expect(refsRegion.locator('.landing-ref-card')).toHaveCount(3);
  await expect(refsRegion.getByRole('link', { name: 'Página oficial · SI2002-ST0270', exact: true })).toHaveAttribute('href', 'https://sites.google.com/site/sergiosramirezrico/eafit/si2002-st0270');
  await expect(refsRegion.getByRole('link', { name: 'Parciales de semestres anteriores', exact: true })).toHaveAttribute('href', 'https://drive.google.com/drive/folders/1eP4MxLXJWFJvOATiJQVb9D6PoUP3jyC0?usp=sharing');
  await expect(refsRegion).toContainText('Kozen');
  await expect(refsRegion).toContainText('Sipser');
  await expect(refsRegion).toContainText('Linz');
  await page.keyboard.press('Escape');
  await expect(refsRegion).toBeHidden();
  await expect(refsBtn).toBeFocused();

  await rows.first().click();
  await expect(page).toHaveURL('lab');
  await expect(page.locator('.editor-screen')).toBeVisible();
  await expect(page.locator('.app-header, .brand, #nimbus-refract, .react-flow__attribution')).toHaveCount(0);
  await expect(page.locator('.liquid-navbar-shell')).toBeVisible();
  await expect(page.locator('.graph-watermark')).toHaveText('Cantidad par de unos');
  await expect(page.locator('.graph-watermark')).toHaveCSS('font-size', '12px');
  expect(await page.locator('.graph-watermark').evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none');

  const canvasBox = (await page.locator('.graph-canvas').boundingBox())!;
  const controlsBox = (await page.locator('.react-flow__controls').boundingBox())!;
  const toolbarBox = (await page.locator('.graph-toolbar').boundingBox())!;
  const watermarkBox = (await page.locator('.graph-watermark').boundingBox())!;
  expect(controlsBox.x).toBeGreaterThan(canvasBox.width / 2);
  expect(controlsBox.y).toBeLessThan(canvasBox.y + 100);
  expect(toolbarBox.x).toBeGreaterThan(canvasBox.width / 2);
  expect(toolbarBox.y).toBeGreaterThan(canvasBox.y + canvasBox.height - 100);
  expect(watermarkBox.x).toBeLessThan(canvasBox.width / 2);
  expect(watermarkBox.y).toBeGreaterThan(canvasBox.y + canvasBox.height - 80);

  const afnButton = page.locator('.model-nav button').nth(1);
  await afnButton.click();
  await expect(page.locator('.model-nav')).toHaveAttribute('data-model', 'nfa');
  await expect(afnButton.locator('.model-abbr')).toHaveText('AFN');
  await expect(afnButton.locator('.letter-swap__slot')).toHaveCount(0);

  const home = page.getByRole('link', { name: 'Inicio', exact: true });
  await expect(home).toHaveText('');
  await expect(home.locator('svg')).toBeVisible();
  await home.click();
  await expect(page).toHaveURL('./');
  await expect(landing).toBeVisible();

  await landing.getByRole('button', { name: 'Abrir laboratorio' }).click();
  await expect(page).toHaveURL('lab');
  await expect(page.locator('.model-nav')).toHaveAttribute('data-model', 'nfa');
});

test('el relieve de la tecla responde al puntero sin mover la zona pulsable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('');
  const refs = page.getByRole('button', { name: 'Referencias', exact: true });
  await refs.hover();
  expect(await refs.evaluate(el => parseFloat(getComputedStyle(el).borderRadius) >= el.clientHeight / 2)).toBe(true);

  const button = page.locator('.model-row').first();
  const key = button.locator('.model-key');
  await page.evaluate(() => document.fonts.ready);
  const hitArea = await button.boundingBox();
  const keyTop = () => key.evaluate(el => el.getBoundingClientRect().top);
  const rest = await keyTop();
  await button.hover();
  await expect.poll(keyTop).toBeLessThan(rest);
  await page.mouse.down();
  await expect.poll(keyTop).toBeGreaterThan(rest);
  expect(await button.boundingBox()).toEqual(hitArea);
  await page.mouse.move(0, 0);
  await page.mouse.up();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button.hover();
  await expect(key).toHaveCSS('transform', 'none');
});

test('la cortina cubre y revela las vistas en ambos sentidos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await recordTransitions(page);
  await page.goto('?origen=curso');
  await page.getByRole('button', { name: 'Abrir laboratorio' }).click();
  await expect(page).toHaveURL('lab?origen=curso');
  await expectTransitions(page, 1);
  await page.getByRole('link', { name: 'Inicio', exact: true }).click();
  await expect(page).toHaveURL('?origen=curso');
  await expectTransitions(page, 2);
  await expect(page.locator('.landing-screen')).toBeVisible();
});

test('la cortina se mueve sin desplazar el contenido de las dos vistas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('');
  test.skip(!await page.evaluate(() => !!document.startViewTransition));
  const frames = await page.evaluate(async () => {
    const start = document.startViewTransition.bind(document);
    let transition!: ViewTransition;
    document.startViewTransition = (...args) => (transition = start(...args));
    document.querySelector('.model-row')!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    await transition.ready;
    const animations = document.getAnimations().filter(a =>
      a instanceof CSSAnimation && ['cover-page', 'reveal-page'].includes(a.animationName));
    for (const a of animations) a.pause();
    const end = Math.max(...animations.map(a => a.effect!.getComputedTiming().endTime as number));
    const frames = [];
    for (const progress of [.25, .5, .75]) {
      for (const a of animations) a.currentTime = end * progress;
      frames.push(['old', 'new'].map(layer => {
        const style = getComputedStyle(document.documentElement, `::view-transition-${layer}(root)`);
        return { transform: style.transform, clip: style.clipPath };
      }));
    }
    transition.skipTransition();
    return frames;
  });
  for (const layer of frames.flat()) expect(layer.transform).toBe('none');
  expect(frames[0][0].clip).not.toEqual(frames[1][0].clip);
  expect(frames[1][1].clip).not.toEqual(frames[2][1].clip);
  for (const layer of frames[1]) expect(layer.clip).toContain('100%');
});

test.describe('accesos directos en móvil', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

  test('los cinco modelos caben en la primera pantalla y se abren con un toque', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await recordTransitions(page);
    await page.goto('');
    const rows = page.locator('.model-row');
    await expect(rows).toHaveCount(models.length);
    for (const row of await rows.all()) await expect(row).toBeInViewport({ ratio: 1 });
    await rows.filter({ hasText: MODEL_NAMES.nfa }).tap();
    await expect(page.locator('.model-nav')).toHaveAttribute('data-model', 'nfa');
    await expectTransitions(page, 1);
  });
});

test('la navegación con teclado o movimiento reducido omite la transición', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await recordTransitions(page);
  await page.goto('');
  await page.getByRole('button', { name: 'Abrir laboratorio' }).press('Enter');
  await expect(page).toHaveURL('lab');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('link', { name: 'Inicio', exact: true }).click();
  await expect(page).toHaveURL('./');
  await page.locator('.model-row').first().click();
  await expect(page).toHaveURL('lab');
  await expectTransitions(page, 0);
});

test('volver con el navegador durante la transición no deja un cambio pendiente', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await recordTransitions(page);
  await page.goto('');
  await page.locator('.model-row').first().click();
  await expect(page).toHaveURL('lab');
  await page.goBack();
  await page.evaluate(() => (window as unknown as RecordedWindow).transitions.at(-1)?.finished);
  await expect(page).toHaveURL('./');
  await expect(page.locator('.landing-screen')).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL('lab');
  await expect(page.locator('.editor-screen')).toBeVisible();
});

test('el laboratorio admite recarga, navegación del navegador y enlaces anteriores', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('?origen=curso');
  await page.getByRole('button', { name: 'Abrir laboratorio' }).click();
  await expect(page).toHaveURL('lab?origen=curso');
  await page.goBack();
  await expect(page.locator('.landing-screen')).toBeVisible();
  await page.goForward();
  await expect(page.locator('.editor-screen')).toBeVisible();
  await page.reload();
  await expect(page.locator('.editor-screen')).toBeVisible();
  await expect(page).toHaveURL('lab?origen=curso');

  for (const path of ['lab/', 'lab/index.html', '#lab']) {
    await page.goto(path);
    await expect(page.locator('.editor-screen')).toBeVisible();
    await expect(page).toHaveURL('lab');
  }
  expect(errors).toEqual([]);
});

for (const width of [320, 390, 768, 1024]) {
  test(`portada y referencias sin desbordamiento a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('');
    await expect(page.locator('[data-sculpture]')).toBeVisible();
    await expect(page.locator('.model-row').last()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Referencias' }).click();
    const dialog = page.getByRole('dialog', { name: 'Referencias del curso' });
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole('button', { name: 'Cerrar referencias' }).click();
    await expect(dialog).toBeHidden();
  });
}

test('cada acceso abre su modelo por teclado y conserva la consulta de la URL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('?origen=curso');
  for (const kind of models) {
    const row = page.locator('.model-row').filter({ hasText: MODEL_NAMES[kind] });
    await row.press('Enter');
    await expect(page).toHaveURL('lab?origen=curso');
    await expect(page.locator('.model-nav')).toHaveAttribute('data-model', kind);
    await page.getByRole('link', { name: 'Inicio', exact: true }).press('Enter');
    await expect(page).toHaveURL('?origen=curso');
  }
});

test('el ejemplo AFD avanza, retrocede y acepta; la entrada inválida explica el error', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('lab');
  await expect(page.locator('.graph-watermark')).toHaveText('Cantidad par de unos');
  await expect(page.locator('.simulator')).toBeHidden();
  expect((await page.locator('.graph-canvas').boundingBox())!.height).toBeGreaterThan(550);
  await page.locator('#simulation-toggle').click();
  const graph = await page.locator('.graph-canvas').boundingBox();
  expect(graph!.width).toBeGreaterThanOrEqual(1000);
  expect(graph!.height).toBeGreaterThanOrEqual(260);
  expect(graph!.y + graph!.height).toBeLessThanOrEqual(768);
  const simulator = await page.locator('.simulator').boundingBox();
  expect(simulator!.y).toBeGreaterThanOrEqual(graph!.y + graph!.height);
  expect(simulator!.y + simulator!.height).toBeLessThanOrEqual(768);
  await expect(page.getByRole('button', { name: 'Paso siguiente' })).toBeInViewport();
  await expect(page.locator('.configuration-panel')).toBeInViewport();
  await page.getByLabel('Cadena de entrada', { exact: true }).fill('11');
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('.step-count')).toContainText('1 de 2');
  await page.getByRole('button', { name: 'Anterior', exact: true }).click();
  await expect(page.locator('.step-count')).toContainText('0 de 2');
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('.run-status')).toHaveText('Aceptada');
  await page.getByLabel('Cadena de entrada', { exact: true }).fill('2');
  await expect(page.getByRole('alert')).toContainText('no pertenece');
  await expect(page.getByRole('button', { name: 'Paso siguiente' })).toBeDisabled();
});

test('los cuatro modelos ejecutan; Turing restaura la cinta al retroceder una escritura', async ({ page }) => {
  await page.goto('lab');
  await page.locator('#simulation-toggle').click();
  await page.getByRole('button', { name: /^AFN / }).click();
  await expect(page.locator('.state-chips .state-chip')).toHaveCount(2);
  await page.getByLabel('Cadena de entrada', { exact: true }).fill('01');
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('.run-status')).toHaveText('Aceptada');
  await page.getByRole('button', { name: /^Pila / }).click();
  await page.getByLabel('Cadena de entrada', { exact: true }).fill('ab');
  for (let step = 0; step < 3; step++) await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('.run-status')).toHaveText('Aceptada');
  await page.getByRole('button', { name: /^Turing / }).click();
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  const beforeWrite = await page.locator('.tape').textContent();
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('.tape')).toContainText('X');
  await page.getByRole('button', { name: 'Anterior', exact: true }).click();
  await expect(page.locator('.tape')).toHaveText(beforeWrite!);
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('.tape')).toContainText('X');
  await page.getByLabel('Velocidad', { exact: true }).selectOption('300');
  await page.getByRole('button', { name: 'Reproducir', exact: true }).click();
  await expect(page.locator('.run-status')).toHaveText('Aceptada', { timeout: 20000 });
});

test('crear un grafo desde cero, editar roles y conservar el borrador', async ({ page }) => {
  await page.goto('lab');
  await page.locator('.file-menu > summary').click();
  await page.getByRole('button', { name: 'Crear desde cero', exact: true }).click();
  await page.getByRole('button', { name: 'Abrir lienzo vacío' }).click();
  await page.getByRole('button', { name: 'Agregar estado', exact: true }).click();
  await page.getByLabel('Nombre del estado', { exact: true }).fill('par');
  await page.getByRole('button', { name: 'Aceptación', exact: true }).click();
  await page.getByRole('button', { name: 'Agregar transición', exact: true }).click();
  await page.getByLabel('Origen', { exact: true }).selectOption({ label: 'par' });
  await page.getByLabel('Destino', { exact: true }).selectOption({ label: 'par' });
  await page.getByLabel('Lee', { exact: true }).selectOption('0');
  await page.getByRole('button', { name: 'Crear transición', exact: true }).click();
  await page.getByRole('button', { name: 'Agregar transición', exact: true }).click();
  await page.getByLabel('Lee', { exact: true }).selectOption('1');
  await page.getByRole('button', { name: 'Crear transición', exact: true }).click();
  await expect(page.locator('.validation')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.automaton-state__name')).toHaveText('par');
  await expect(page.locator('.automaton-transition__label')).toHaveCount(2);
  await page.locator('#simulation-toggle').click();
  await page.getByRole('button', { name: 'Usar ε' }).click();
  await expect(page.locator('.run-status')).toHaveText('Aceptada');
});

test('un fallo al guardar se mantiene visible al reemplazar el borrador', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Sin espacio', 'QuotaExceededError'); };
  });
  await page.goto('lab');
  await page.locator('.file-menu > summary').click();
  await page.getByRole('button', { name: 'Crear desde cero', exact: true }).click();
  await page.getByRole('button', { name: 'Abrir lienzo vacío' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'almacenamiento del navegador está lleno' })).toBeVisible();
  await page.locator('.file-menu > summary').click();
  await page.getByRole('button', { name: 'Compartir o cargar enlace' }).click();
  await expect(page.getByRole('button', { name: 'Copiar enlace' })).toBeEnabled();
});

test('Compartir y cargar se opera por teclado y cierra al elegir, pulsar Escape o tocar fuera', async ({ page }) => {
  await page.goto('lab');
  const menu = page.locator('.file-menu');
  const summary = menu.locator('summary');
  await expect(summary).toHaveText('Compartir y cargar');
  await summary.focus();
  await summary.press('Enter');
  await expect(menu).toHaveAttribute('open', '');
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('button', { name: 'Compartir o cargar enlace' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(summary).toBeFocused();
  await summary.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(page.getByRole('dialog', { name: 'Compartir por enlace' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(summary).toBeFocused();
  await summary.press('Enter');
  await page.locator('.react-flow__pane').click({ position: { x: 20, y: 120 } });
  await expect(menu).not.toHaveAttribute('open', '');
});

test('los avisos del modelo y las referencias respetan el editor y la barra inferior', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('lab');
  const configure = page.getByRole('button', { name: 'Configurar modelo', exact: true });
  const popup = page.getByRole('dialog', { name: 'Inspector del autómata' });
  await configure.click();
  await popup.getByLabel('Alfabeto de entrada · Σ', { exact: true }).fill('a b');
  await expect(page.locator('.validation-count')).toBeVisible();
  await page.locator('#simulation-toggle').click();
  await expect(page.locator('.validation')).toHaveAttribute('open', '');
  await expect(page.locator('.validation li')).not.toHaveCount(0);
  await popup.getByRole('button', { name: 'Cerrar inspector', exact: true }).click();

  await expect(page.locator('#formal-reference')).toBeHidden();
  for (const panel of ['simulation', 'formal']) {
    if (panel === 'formal') await page.locator('#formal-toggle').click();
    const toolbar = (await page.locator('.graph-toolbar').boundingBox())!;
    const canvas = (await page.locator('.graph-canvas').boundingBox())!;
    const dock = (await page.locator('.simulation-dock').boundingBox())!;
    const header = (await page.locator('.simulation-dock-header').boundingBox())!;
    const content = (await page.locator(`#${panel}-content`).boundingBox())!;
    expect(toolbar.x).toBeGreaterThanOrEqual(canvas.x);
    expect(toolbar.y).toBeGreaterThanOrEqual(canvas.y);
    expect(dock.y).toBeGreaterThanOrEqual(canvas.y + canvas.height);
    expect(content.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(content.y + content.height).toBeLessThanOrEqual(dock.y + dock.height);
    expect(content.height).toBeLessThanOrEqual(720 * .4 + 1);
    expect(dock.y + dock.height).toBeLessThanOrEqual(720);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await expect(page.locator('#formal-reference')).toBeVisible();
  await expect(page.locator('#simulation-content')).toBeHidden();
  await expect(page.locator('#formal-content .formal-definition')).toBeVisible();
  await expect(page.locator('.app-footer, .laboratory-tools')).toHaveCount(0);
  await configure.click();
  await expect(popup.getByLabel('Alfabeto de entrada · Σ', { exact: true })).toHaveValue('a b');
});

test('en móvil abrir el modelo o seleccionar un estado lleva el inspector a la vista', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await page.goto('lab');
  const popup = page.getByRole('dialog', { name: 'Inspector del autómata' });
  await page.getByRole('button', { name: 'Configurar modelo', exact: true }).click();
  await expect(popup.getByRole('heading', { name: 'Modelo', exact: true })).toBeInViewport();
  await expect(popup.getByLabel('Nombre del autómata', { exact: true })).toBeInViewport();
  await expect(popup.getByLabel('Nombre del autómata', { exact: true })).toBeFocused();
  await expect(popup.getByRole('button', { name: 'Cerrar inspector', exact: true })).toBeInViewport();
  await popup.getByRole('button', { name: 'Cerrar inspector', exact: true }).click();

  await page.locator('.react-flow__node[data-id="q0"]').click();
  await expect(popup.getByRole('heading', { name: 'Estado q0', exact: true })).toBeInViewport();
  await expect(popup.getByLabel('Nombre del estado', { exact: true })).toBeInViewport();
  await expect(popup.getByRole('button', { name: 'Cerrar inspector', exact: true })).toBeInViewport();
});

for (const width of [390, 768, 1366]) {
  test(`sin desbordamiento y con operación por teclado a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('lab');
    await page.locator('#simulation-toggle').click();
    for (const model of ['AFD', 'AFN', 'Pila', 'Turing']) {
      await page.getByRole('button', { name: new RegExp(`^${model}(?:\\s|$)`) }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await expect(page.getByRole('button', { name: 'Paso siguiente' })).toBeEnabled();
    }
    await page.getByRole('button', { name: 'Agregar estado', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Nombre del estado', { exact: true })).toBeVisible();
    await page.getByLabel('Nombre del estado', { exact: true }).fill('teclado');
    await expect(page.locator('.automaton-state__name', { hasText: 'teclado' })).toBeVisible();
  });
}
