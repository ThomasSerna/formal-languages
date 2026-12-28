import { expect, test, type Page } from '@playwright/test';

async function openGrammar(page: Page) {
  await page.goto('lab');
  await page.getByRole('button', { name: /^GLC\b/ }).click();
}

const rule = (page: Page, name: string) => page.locator('#cfg-rules').getByRole('button', { name, exact: true });
const leaf = (page: Page, symbol: string) => page.getByRole('button', { name: `Elegir regla para ${symbol}`, exact: true });

for (const width of [1280, 390]) {
  test(`GLC alinea la bandeja a la derecha y abre la ayuda sin alterar el árbol a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await openGrammar(page);
    await rule(page, 'S → aSb').click();
    const controls = page.locator('.dock-controls');
    const trigger = controls.getByRole('button', { name: 'Entender este modelo', exact: true });
    await expect(trigger).toHaveText('');
    await expect(trigger.locator('svg')).toBeVisible();
    const bounds = (await controls.boundingBox())!;
    expect(bounds.x).toBeGreaterThan(width - bounds.x - bounds.width);
    const popup = page.getByRole('dialog', { name: 'Entender este modelo' });
    await trigger.click();
    await expect(popup).toBeInViewport({ ratio: 1 });
    await expect(popup.locator('strong')).toHaveText('Gramática libre de contexto.');
    await expect(page.locator('.dock-content:visible')).toHaveCount(0);
    await popup.getByText(/ε es la cadena vacía/).scrollIntoViewIfNeeded();
    await expect(popup.getByText(/ε es la cadena vacía/)).toBeInViewport();
    await popup.getByRole('button', { name: 'Cerrar ayuda', exact: true }).click();
    await expect(trigger).toBeFocused();
    await expect(page.locator('.cfg-yield-bar code')).toHaveText('aSb');
  });
}

test('abre el árbol desde la portada y permite generar ε, ab y aabb sin una cadena objetivo', async ({ page }) => {
  await page.goto('');
  const cfgRow = page.locator('.model-row', { hasText: 'GLC' });
  await expect(cfgRow).toBeVisible();
  await cfgRow.click();

  await expect(page.locator('.model-nav')).toHaveAttribute('data-model', 'cfg');
  const workspace = page.locator('.cfg-workspace');
  const word = workspace.locator('.cfg-yield-bar code');
  const undo = page.getByRole('button', { name: 'Deshacer' });
  await expect(page.locator('#simulation-toggle')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#input-word')).toBeHidden();
  await expect(workspace).not.toContainText(/cadena objetivo|pista|cadena distinta/i);
  await expect(workspace.locator('.cfg-tree-node-group')).toHaveCount(1);
  await expect(word).toHaveText('S');
  await expect(undo).toBeDisabled();

  await rule(page, 'S → ε').click();
  await expect(word).toHaveText('ε');
  await expect(workspace).toContainText('Cadena generada');
  await undo.click();
  await expect(word).toHaveText('S');
  await rule(page, 'S → aSb').click();
  await expect(workspace.locator('.cfg-tree-node-group')).toHaveCount(4);
  await expect(word).toHaveText('aSb');
  await leaf(page, 'S').click();
  await rule(page, 'S → ε').click();
  await expect(word).toHaveText('ab');
  await expect(workspace).toContainText('Cadena generada');

  await undo.click();
  await expect(word).toHaveText('aSb');
  await rule(page, 'S → aSb').click();
  await expect(word).toHaveText('aaSbb');
  await leaf(page, 'S').click();
  await rule(page, 'S → ε').click();
  await expect(word).toHaveText('aabb');
  await expect(workspace).toContainText('Cadena generada');
});

test('prueba una cadena paso a paso sin alterar la construcción manual', async ({ page }) => {
  await openGrammar(page);
  await rule(page, 'S → aSb').click();
  const word = page.locator('.cfg-yield-bar code');
  const panel = page.locator('#simulation-content');
  await page.locator('.skip-link').press('Enter');
  const input = page.getByLabel('Cadena de entrada', { exact: true });
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('aabb');

  await input.fill('aab');
  await expect(panel.locator('.run-status')).toHaveText('No pertenece a L(G)');
  await input.fill('ax');
  await expect(panel.locator('#cfg-input-error')).toContainText('no pertenece al alfabeto terminal Σ');
  await input.fill('aabb');
  await expect(panel.locator('.run-status')).toHaveText('Pertenece a L(G)');
  const guidedWord = panel.locator('.cfg-guided-word code');
  const next = panel.getByRole('button', { name: 'Paso siguiente' });
  await expect(panel.getByRole('slider')).toHaveCount(0);
  await expect(panel.locator('.step-control')).toHaveText(['', '']);
  await expect(panel.locator('.step-control svg')).toHaveCount(2);
  await expect(guidedWord).toHaveText('S');
  await expect(panel.locator('.cfg-tree-node-group')).toHaveCount(1);
  await next.click();
  await expect(panel.locator('.step-count')).toContainText('Paso 1 de 3');
  await expect(guidedWord).toHaveText('aSb');
  await expect(panel.locator('.cfg-tree-node-group')).toHaveCount(4);
  await expect(panel.locator('.cfg-guided-tree figcaption')).toContainText('S → aSb');
  await next.click();
  await next.click();
  await expect(guidedWord).toHaveText('aabb');
  await panel.getByRole('button', { name: 'Anterior' }).click();
  await expect(guidedWord).toHaveText('aaSbb');
  await expect(word).toHaveText('aSb');

  await page.locator('#formal-toggle').click();
  await expect(panel).toBeHidden();
  await expect(page.locator('#formal-content .formula')).toHaveText('G = (N, Σ, P, S)');
  await expect(page.locator('#formal-content')).toContainText('S → aSb | ε');
  await expect(word).toHaveText('aSb');
});

test('cierra la bandeja durante la reproducción y retoma la prueba en el mismo paso', async ({ page }) => {
  await openGrammar(page);
  const toggle = page.locator('#simulation-toggle');
  const panel = page.locator('#simulation-content');
  await toggle.click();
  await panel.locator('#input-word').fill('aaabbb');
  await panel.getByLabel('Velocidad').selectOption('300');
  await page.clock.install({ time: new Date('2026-10-19T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-10-19T00:01:00Z'));
  const play = panel.getByRole('button', { name: 'Reproducir' });
  await play.click();
  await page.clock.runFor(300);
  await expect(panel.locator('.cfg-guided-word code')).toHaveText('aSb');
  await toggle.click();
  await page.clock.runFor(1500);
  await toggle.click();
  await expect(play).toBeVisible();
  await expect(panel.locator('#input-word')).toHaveValue('aaabbb');
  await expect(panel.locator('.cfg-guided-word code')).toHaveText('aSb');
});

test('mantiene la hoja elegida entre dos símbolos iguales al comparar árboles', async ({ page }) => {
  await openGrammar(page);
  await page.getByRole('button', { name: 'Compartir y cargar' }).click();
  await page.getByRole('button', { name: 'Ejemplos' }).click();
  await page.getByRole('button', { name: 'Ambigüedad a+a*a', exact: true }).click();
  await rule(page, 'E → E+E').click();
  const word = page.locator('.cfg-yield-bar code');
  const leaves = leaf(page, 'E');
  await expect(word).toHaveText('E+E');
  await expect(leaves).toHaveCount(2);
  await leaves.nth(1).press('Enter');
  await expect(rule(page, 'E → E+E')).toBeFocused();

  const toggle = page.locator('#simulation-toggle');
  const panel = page.locator('#simulation-content');
  await toggle.click();
  await expect(panel.locator('#input-word')).toHaveValue('a+a*a');
  const secondTree = panel.getByRole('button', { name: 'Árbol 2' });
  await secondTree.click();
  await expect(secondTree).toHaveAttribute('aria-pressed', 'true');
  const next = panel.getByRole('button', { name: 'Paso siguiente' });
  const guidedWord = panel.locator('.cfg-guided-word code');
  for (const [order, expected] of [['Izquierda', 'a+E*E'], ['Derecha', 'E+E*a']]) {
    const strategy = panel.getByRole('button', { name: order });
    await strategy.click();
    await expect(strategy).toHaveAttribute('aria-pressed', 'true');
    for (let step = 0; step < 3; step++) await next.click();
    await expect(guidedWord).toHaveText(expected);
  }
  await panel.getByRole('button', { name: 'Comparar árboles' }).click();
  await expect(panel.locator('.cfg-tree-compare-grid .cfg-tree-svg')).toHaveCount(2);
  await toggle.click();

  await expect(word).toHaveText('E+E');
  await rule(page, 'E → a').press('Space');
  await expect(word).toHaveText('E+a');
  await leaves.press('Enter');
  await rule(page, 'E → a').press('Enter');
  await expect(word).toHaveText('a+a');
});

test('añade una regla BNF compatible y la usa sin perder el árbol', async ({ page }) => {
  await openGrammar(page);
  await rule(page, 'S → aSb').click();
  await leaf(page, 'S').click();
  await page.getByRole('button', { name: 'Editar gramática' }).click();
  await page.getByLabel('Nombre de la gramática').fill('Mi gramática');
  await page.locator('#cfg-bnf-input').fill('S -> c');
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();
  await expect(page.locator('.cfg-bnf-groups')).toContainText('c');
  await page.keyboard.press('Escape');
  const word = page.locator('.cfg-yield-bar code');
  await expect(word).toHaveText('aSb');
  await rule(page, 'S → c').click();
  await expect(word).toHaveText('acb');

  await page.locator('#simulation-toggle').click();
  await page.locator('#input-word').fill('c');
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('.cfg-guided-word code')).toHaveText('c');
  await expect(word).toHaveText('acb');
});

test('protege el árbol al reemplazar la gramática y permite definir la primera regla desde la raíz', async ({ page }) => {
  await openGrammar(page);
  await rule(page, 'S → aSb').click();
  await page.getByRole('button', { name: 'Compartir y cargar' }).click();
  await page.getByRole('button', { name: 'Crear desde cero' }).click();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  const word = page.locator('.cfg-yield-bar code');
  await expect(word).toHaveText('aSb');
  await page.getByRole('button', { name: 'Compartir y cargar' }).click();
  await page.getByRole('button', { name: 'Crear desde cero' }).click();
  await page.getByRole('button', { name: 'Reemplazar', exact: true }).click();
  await expect(word).toHaveText('S');

  const toggle = page.locator('#simulation-toggle');
  await toggle.click();
  await expect(page.locator('#cfg-input-error')).toContainText('Agrega al menos una producción');
  await expect(page.locator('#simulation-content .run-status')).toBeHidden();
  await toggle.click();

  await page.getByRole('button', { name: 'Agregar regla' }).click();
  const input = page.locator('#cfg-bnf-input');
  await expect(input).toHaveValue(/^S →\s*$/);
  await expect(input).toBeFocused();
  await input.pressSequentially('a');
  await expect(input).toHaveValue('S → a');
  await input.press('Enter');
  await expect(page.locator('.cfg-bnf-groups')).toContainText('a');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await rule(page, 'S → a').click();
  await expect(word).toHaveText('a');
});

test('reubica los controles en la parte inferior y permite moverse, hacer zoom y ajustar un árbol grande estático', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGrammar(page);

  // Parte superior limpia como en autómatas: lienzo completo + controles de zoom arriba a la derecha, controles abajo.
  await expect(page.locator('.cfg-heading')).toHaveCount(0);
  const canvas = page.locator('.cfg-canvas');
  const canvasBox = (await canvas.boundingBox())!;
  const navbarBox = (await page.locator('.liquid-navbar-shell').boundingBox())!;
  const controlsBox = (await canvas.locator('.react-flow__controls').boundingBox())!;
  const bottomBarBox = (await page.locator('.cfg-bottom-bar').boundingBox())!;
  const toolbarBox = (await page.locator('.cfg-toolbar').boundingBox())!;
  const watermarkBox = (await page.locator('.cfg-watermark').boundingBox())!;
  const yieldBox = (await page.locator('.cfg-yield-bar').boundingBox())!;

  expect(canvasBox.y).toBeLessThanOrEqual(2);
  expect(canvasBox.height).toBeGreaterThan(650);
  expect(controlsBox.x).toBeGreaterThan(canvasBox.width / 2);
  expect(controlsBox.y).toBeLessThan(canvasBox.y + 100);
  expect(bottomBarBox.y).toBeGreaterThan(canvasBox.y + canvasBox.height - 120);
  expect(toolbarBox.x).toBeGreaterThan(canvasBox.width / 2);
  expect(watermarkBox.x).toBeLessThan(canvasBox.width / 2);
  expect(watermarkBox.y).toBeGreaterThan(canvasBox.y + canvasBox.height - 80);
  expect(yieldBox.x).toBeLessThan(canvasBox.width / 2);
  expect(yieldBox.y).toBeLessThan(canvasBox.y + 100);
  expect(yieldBox.x + yieldBox.width).toBeLessThanOrEqual(navbarBox.x);

  // El menú Compartir y cargar agrupa Ejemplos y se cierra con Escape restaurando el foco.
  await expect(page.locator('.cfg-toolbar').getByRole('button', { name: 'Ejemplos' })).toHaveCount(0);
  const menuBtn = page.getByRole('button', { name: 'Compartir y cargar' });
  await menuBtn.click();
  await expect(page.locator('.cfg-file-menu-actions')).toBeVisible();
  await page.getByRole('button', { name: 'Ejemplos' }).click();
  await expect(page.locator('.cfg-examples-menu')).toBeVisible();
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.locator('.cfg-file-menu-actions')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.cfg-file-menu-actions')).toHaveCount(0);
  await expect(menuBtn).toBeFocused();

  // Cambiar a Expresiones ambiguas desde Compartir y cargar → Ejemplos y hacer crecer un árbol grande y ancho.
  await menuBtn.click();
  await page.getByRole('button', { name: 'Ejemplos' }).click();
  await page.getByRole('button', { name: 'Ambigüedad a+a*a', exact: true }).click();
  await rule(page, 'E → E+E').click();
  for (let i = 0; i < 4; i++) {
    await leaf(page, 'E').first().click();
    await rule(page, i % 2 === 0 ? 'E → (E)' : 'E → E*E').click();
  }
  await leaf(page, 'E').last().click();
  await rule(page, 'E → E+E').click();

  const nodes = canvas.locator('.cfg-tree-node-group');
  expect(await nodes.count()).toBeGreaterThan(15);

  // El árbol es estático: arrastrar el lienzo mueve el viewport (la cámara), no la distancia relativa entre nodos.
  const readViewport = () => canvas.locator('.react-flow__viewport').evaluate(el => {
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return { x: m.e, y: m.f, zoom: m.a };
  });
  const rootBefore = (await nodes.first().boundingBox())!;
  const secondBefore = (await nodes.nth(1).boundingBox())!;
  const relBefore = { dx: secondBefore.x - rootBefore.x, dy: secondBefore.y - rootBefore.y };
  const vpBeforePan = await readViewport();

  await page.mouse.move(canvasBox.x + 120, canvasBox.y + 180);
  await page.mouse.down();
  await page.mouse.move(canvasBox.x + 240, canvasBox.y + 250, { steps: 6 });
  await page.mouse.up();

  const vpAfterPan = await readViewport();
  expect(vpAfterPan.x - vpBeforePan.x).toBeCloseTo(120, -1);
  expect(vpAfterPan.y - vpBeforePan.y).toBeCloseTo(70, -1);

  const rootAfterPan = (await nodes.first().boundingBox())!;
  const secondAfterPan = (await nodes.nth(1).boundingBox())!;
  expect(secondAfterPan.x - rootAfterPan.x).toBeCloseTo(relBefore.dx, 0);
  expect(secondAfterPan.y - rootAfterPan.y).toBeCloseTo(relBefore.dy, 0);

  // Zoom alejar / acercar y Ajustar todo el árbol a la vista.
  await canvas.getByRole('button', { name: 'Alejar el árbol', exact: true }).click();
  const vpZoomOut = await readViewport();
  expect(vpZoomOut.zoom).toBeLessThan(vpAfterPan.zoom);

  await canvas.getByRole('button', { name: 'Acercar el árbol', exact: true }).click();
  const vpZoomIn = await readViewport();
  expect(vpZoomIn.zoom).toBeGreaterThan(vpZoomOut.zoom);

  await canvas.getByRole('button', { name: 'Ajustar todo el árbol a la vista', exact: true }).click();
  await expect.poll(async () => {
    const navbar = (await page.locator('.liquid-navbar-shell').boundingBox())!;
    const bottom = (await page.locator('.cfg-bottom-bar').boundingBox())!;
    return nodes.evaluateAll((els, bounds) => els.every(el => {
      const r = el.getBoundingClientRect();
      return r.left >= bounds.left && r.right <= bounds.right && r.top >= bounds.top && r.bottom <= bounds.bottom;
    }), { left: canvasBox.x - 1, right: canvasBox.x + canvasBox.width + 1, top: navbar.y + navbar.height - 1, bottom: bottom.y + 1 });
  }).toBe(true);

  // Historial y Reiniciar árbol siguen funcionando desde la barra inferior.
  await page.getByRole('button', { name: 'Historial', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Historial' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Historial' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Reiniciar árbol', exact: true }).click();
  await page.getByRole('dialog', { name: 'Confirmar cambio' }).getByRole('button', { name: 'Reiniciar árbol', exact: true }).click();
  await expect(nodes).toHaveCount(1);
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('E');
});

test.describe('GLC en pantalla táctil', () => {
  test.use({ hasTouch: true, reducedMotion: 'reduce' });

  for (const [width, height] of [[1366, 768], [768, 900], [390, 667]]) {
    test(`muestra el árbol y la primera acción sin desplazar la página a ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openGrammar(page);
      // Chrome can report 51.999985 px for a fully visible 52 px transformed node.
      const fullNodeRatio = 0.999999;
      await expect(leaf(page, 'S')).toBeInViewport({ ratio: fullNodeRatio });
      const firstRule = rule(page, 'S → aSb');
      await expect(firstRule).toBeInViewport({ ratio: 1 });
      await firstRule.tap();
      await expect(leaf(page, 'S')).toBeInViewport({ ratio: fullNodeRatio });
      await leaf(page, 'S').tap();
      await rule(page, 'S → ε').tap();
      await expect(page.locator('.cfg-yield-bar code')).toHaveText('ab');
      const overlap = await page.evaluate(() => {
        const yieldRect = document.querySelector('.cfg-yield-bar')!.getBoundingClientRect();
        const obstacles = ['.liquid-navbar-shell', '.cfg-tree-canvas .react-flow__controls'];
        return obstacles.some(selector => {
          const rect = document.querySelector(selector)?.getBoundingClientRect();
          if (!rect) return false;
          return yieldRect.left < rect.right - 1 && yieldRect.right > rect.left + 1 && yieldRect.top < rect.bottom - 1 && yieldRect.bottom > rect.top + 1;
        });
      });
      expect(overlap).toBe(false);
      await page.locator('#simulation-toggle').tap();
      await page.getByRole('button', { name: 'Paso siguiente' }).tap();
      await expect(page.locator('.cfg-workspace .cfg-tree-svg')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  }
});
