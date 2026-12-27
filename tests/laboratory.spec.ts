import { test, expect, type Page } from '@playwright/test';

async function pauseClock(page: Page) {
  await page.clock.install({ time: new Date('2026-10-16T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-10-16T12:01:00Z'));
}

test('la portada da acceso directo a los cinco modelos y permite consultar referencias', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('');
  const landing = page.locator('.landing-screen');
  await expect(landing.getByRole('heading', { name: 'Lenguajes formales', exact: true })).toBeVisible();
  const models = landing.locator('.landing-model-card');
  await expect(models).toHaveCount(5);
  for (const model of await models.all()) await expect(model).toBeVisible();
  const hoverCanvas = landing.locator('canvas.landing-dots-canvas');
  await expect(hoverCanvas).toHaveAttribute('data-hover-active', 'false');
  await landing.locator('.demo-graph').hover();
  await expect(hoverCanvas).toHaveAttribute('data-hover-active', 'true');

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

  await landing.locator('.landing-model-card').first().click();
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

test('la mancha nace en el clic y cubre la pantalla antes de cambiar de vista en ambos sentidos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('?origen=curso');
  await pauseClock(page);
  const splash = page.locator('canvas.paint-splash');
  const coverage = (point: { x: number; y: number }) => splash.evaluate((canvas: HTMLCanvasElement, click) => {
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width - 1, h = canvas.height - 1;
    const x = click.x * canvas.width / canvas.clientWidth;
    const y = click.y * canvas.height / canvas.clientHeight;
    return [[x, y], [w / 2, h / 2], [0, 0], [w, 0], [0, h], [w, h]]
      .map(([px, py]) => ctx.getImageData(px, py, 1, 1).data[3]);
  }, point);

  for (const [trigger, position, from, to] of [
    [page.getByRole('button', { name: 'Abrir laboratorio' }), { x: 18, y: 22 }, '', 'lab'],
    [page.getByRole('link', { name: 'Inicio', exact: true }), { x: 25, y: 18 }, 'lab', ''],
  ] as const) {
    const bounds = (await trigger.boundingBox())!;
    const click = { x: bounds.x + position.x, y: bounds.y + position.y };
    await trigger.click({ position });
    await page.clock.runFor(32);
    await expect(page).toHaveURL(from + '?origen=curso');
    await expect(splash).toHaveAttribute('aria-hidden', 'true');
    expect(await coverage(click)).toEqual([255, 0, 0, 0, 0, 0]);
    await page.clock.runFor(384);
    await expect(page).toHaveURL(to + '?origen=curso');
    expect(await coverage(click)).toEqual([255, 255, 255, 255, 255, 255]);
    await page.clock.runFor(320);
    await expect(splash).toHaveCount(0);
    await expect(page.locator('main')).not.toHaveAttribute('inert');
  }
});

test.describe('mancha en pantalla táctil', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

  test('dos toques en el mismo punto generan contornos distintos', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('');
    await pauseClock(page);
    const outline = async () => {
      await page.getByRole('button', { name: 'Abrir laboratorio' }).tap();
      await page.clock.runFor(144);
      return page.locator('.paint-splash').evaluate((canvas: HTMLCanvasElement) => {
        // Compare only the silhouette, independently of the grain inside it.
        const { width, height } = canvas;
        const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height);
        const depths = new Array(width).fill(0);
        for (let i = 0; i < width * height; i++) {
          if (data[4 * i + 3] === 255) depths[i % width]++;
        }
        return depths;
      });
    };
    const first = await outline();
    await page.clock.runFor(640);
    await page.getByRole('link', { name: 'Inicio', exact: true }).press('Enter');
    expect(await outline()).not.toEqual(first);
  });
});

test('la navegación con teclado o movimiento reducido omite la mancha', async ({ page }) => {
  await page.goto('');
  await pauseClock(page);
  await page.getByRole('button', { name: 'Abrir laboratorio' }).press('Enter');
  await expect(page).toHaveURL('lab');
  await expect(page.locator('.paint-splash')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('link', { name: 'Inicio', exact: true }).click();
  await expect(page).toHaveURL('./');
  await expect(page.locator('.paint-splash')).toHaveCount(0);
});

test('volver con el navegador durante la expansión de la mancha cancela el cambio pendiente', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('');
  await pauseClock(page);
  await page.locator('.landing-model-card').first().click();
  await page.getByRole('link', { name: 'Inicio', exact: true }).click();
  await expect(page.locator('.paint-splash')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.paint-splash')).toHaveCount(0);
  await page.clock.runFor(800);
  await page.goForward();
  await expect(page).toHaveURL('lab');
});

test('el laboratorio admite recarga, navegación del navegador y enlaces anteriores', async ({ page }) => {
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
});

for (const width of [320, 390, 768, 1024]) {
  test(`portada y referencias sin desbordamiento a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('');
    await expect(page.locator('.landing-model-card').last()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Referencias' }).click();
    const dialog = page.getByRole('dialog', { name: 'Referencias del curso' });
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole('button', { name: 'Cerrar referencias' }).click();
    await expect(dialog).toBeHidden();
  });
}

test('el grafo es una ilustración y las teclas de modelo se elevan en diagonal sin mover el área de clic', async ({ page }) => {
  await page.goto('');
  const graph = page.getByRole('img', { name: /Autómata de ejemplo/ });
  await expect(graph).toBeVisible();
  await expect(page.locator('.landing-demo button, .demo-word')).toHaveCount(0);
  const logo = await page.locator('.landing-brand img').getAttribute('src');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', logo!);

  const card = page.locator('.landing-model-card').first();
  await expect(card.locator('svg')).toHaveCount(1);
  const face = card.locator('.model-key');
  const bounds = (await card.boundingBox())!;
  await card.hover();
  await expect.poll(async () => (await face.boundingBox())!.x).toBeGreaterThan(bounds.x + 4);
  await expect.poll(async () => (await face.boundingBox())!.y).toBeLessThan(bounds.y - 4);
  expect(await card.boundingBox()).toEqual(bounds);
  await page.mouse.down();
  await expect.poll(async () => (await face.boundingBox())!.x).toBe(bounds.x);
  await expect.poll(async () => (await face.boundingBox())!.y).toBeGreaterThanOrEqual(bounds.y);
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await card.hover();
  await expect(face).toHaveCSS('transform', 'none');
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

test('exportar e importar JSON y preservar el grafo ante un archivo inválido', async ({ page }) => {
  await page.goto('lab');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('.file-menu > summary').click();
  await page.getByRole('button', { name: 'Exportar JSON', exact: true }).click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).toBeTruthy();
  await page.locator('.file-menu > summary').click();
  const importChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Importar', exact: true }).click();
  await (await importChooser).setFiles(path!);
  await expect(page.getByRole('status').filter({ hasText: 'Archivo importado' })).toBeVisible();
  await page.locator('.file-menu > summary').click();
  const invalidChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Importar', exact: true }).click();
  await (await invalidChooser).setFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"schemaVersion":99}') });
  await expect(page.getByRole('status').filter({ hasText: 'versión' })).toBeVisible();
  await expect(page.locator('.automaton-state')).toHaveCount(2);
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
  await expect(page.getByRole('button', { name: 'Exportar JSON', exact: true })).toBeEnabled();
});

test('Archivo se opera por teclado y cierra al elegir, pulsar Escape o tocar fuera', async ({ page }) => {
  await page.goto('lab');
  const menu = page.locator('.file-menu');
  const summary = menu.locator('summary');
  await summary.focus();
  await summary.press('Enter');
  await expect(menu).toHaveAttribute('open', '');
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('button', { name: 'Importar', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(summary).toBeFocused();
  await summary.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('button', { name: 'Exportar JSON', exact: true })).toBeFocused();
  const downloadPromise = page.waitForEvent('download');
  await page.keyboard.press('Enter');
  expect((await downloadPromise).suggestedFilename()).toMatch(/\.json$/);
  await expect(menu).not.toHaveAttribute('open', '');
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
