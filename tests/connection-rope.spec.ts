import { expect, test, type Locator, type Page } from '@playwright/test';

async function pauseClock(page: Page) {
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.clock.install({ time: new Date('2026-10-16T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-10-16T12:00:01Z'));
}

async function pathGeometry(path: Locator) {
  return path.evaluate((element: SVGPathElement) => {
    const length = element.getTotalLength();
    const start = element.getPointAtLength(0);
    const mid = element.getPointAtLength(length / 2);
    const end = element.getPointAtLength(length);
    const chordMidY = (start.y + end.y) / 2;
    return {
      d: element.getAttribute('d') ?? '',
      length,
      start: { x: start.x, y: start.y },
      mid: { x: mid.x, y: mid.y },
      end: { x: end.x, y: end.y },
      sag: mid.y - chordMidY,
    };
  });
}

test('arrastrar una conexión simula la caída de una cuerda y al conectar se tensiona brevemente', async ({ page }) => {
  await page.goto('lab');
  await page.locator('.model-nav button').nth(1).click();
  await pauseClock(page);

  const graph = page.locator('.graph-editor');
  const effects = graph.locator('svg.connection-rope-effects');
  await expect(effects).toHaveAttribute('data-effects', '0');
  await expect(effects).toHaveCSS('pointer-events', 'none');
  await expect(effects).toHaveAttribute('aria-hidden', 'true');

  const source = graph.locator('.react-flow__node[data-id="s"] .react-flow__handle[data-handleid="out"]');
  const target = graph.locator('.react-flow__node[data-id="q2"] .react-flow__handle[data-handleid="in"]');
  const sourceBox = (await source.boundingBox())!;
  const targetBox = (await target.boundingBox())!;

  const sx = sourceBox.x + sourceBox.width / 2;
  const sy = sourceBox.y + sourceBox.height / 2;
  const tx = targetBox.x + targetBox.width / 2;
  const ty = targetBox.y + targetBox.height / 2;
  const midDragX = (sx + tx) / 2;
  const midDragY = sy;

  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(midDragX, midDragY, { steps: 6 });

  const rope = graph.locator('.connection-rope');
  const ropePath = graph.locator('.connection-rope__path');
  await expect(rope).toBeVisible();
  await expect(rope).toHaveAttribute('data-snapped', 'false');

  await page.clock.runFor(240);
  const draped = await pathGeometry(ropePath);
  expect(draped.d).toContain(' C ');
  expect(draped.d).not.toContain('NaN');
  expect(draped.sag).toBeGreaterThan(6);
  expect(draped.sag).toBeLessThan(46);

  await page.mouse.move(tx, ty, { steps: 5 });
  await expect(rope).toHaveAttribute('data-snapped', 'true');
  await page.clock.runFor(160);
  const snappedGeo = await pathGeometry(ropePath);
  expect(snappedGeo.sag).toBeGreaterThan(4);

  await page.mouse.up();
  await expect(rope).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Nueva transición', exact: true })).toBeVisible();

  const tensionGroup = effects.locator('.connection-rope-effect[data-effect-kind="tension"]');
  await expect(tensionGroup).toHaveCount(1);
  const tensionPath = tensionGroup.locator('.connection-rope-effect__path');
  const tensionStart = await pathGeometry(tensionPath);
  expect(tensionStart.sag).toBeGreaterThan(4);

  await page.clock.runFor(220);
  const tensionSettled = await pathGeometry(tensionPath);
  expect(Math.abs(tensionSettled.sag)).toBeLessThan(Math.abs(tensionStart.sag) * 0.45);

  await page.clock.runFor(200);
  await expect(effects).toHaveAttribute('data-effects', '0');
  await expect(tensionGroup).toHaveCount(0);
});

test('arrastrar entre los puntos del mismo estado permite guardar un autolazo', async ({ page }) => {
  await page.goto('lab');
  await page.locator('.model-nav button').nth(1).click();
  const state = page.locator('.react-flow__node[data-id="q1"]');
  await state.locator('[data-handleid="out"]').dragTo(state.locator('[data-handleid="in"]'));

  await expect(page.getByRole('heading', { name: 'Nueva transición' })).toBeVisible();
  await expect(page.getByLabel('Origen', { exact: true })).toHaveValue('q1');
  await expect(page.getByLabel('Destino', { exact: true })).toHaveValue('q1');
  await page.getByRole('button', { name: 'Crear transición', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Regla 0, de q1 a q1', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar inspector' }).click();
  await state.click();
  await expect(page.getByRole('heading', { name: 'Estado q1', exact: true })).toBeVisible();
});

test('soltar la cuerda sobre el círculo de origen permite crear un autolazo con movimiento reducido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('lab');
  const state = page.locator('.react-flow__node[data-id="q1"]');
  await state.hover();
  const box = (await state.boundingBox())!;
  await state.locator('[data-handleid="in"]').hover();
  await page.mouse.down();
  await page.mouse.move(box.x - 45, box.y - 35, { steps: 4 });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 8, { steps: 4 });
  await page.mouse.up();

  await expect(page.getByRole('heading', { name: 'Nueva transición' })).toBeVisible();
  await expect(page.getByLabel('Origen', { exact: true })).toHaveValue('q1');
  await expect(page.getByLabel('Destino', { exact: true })).toHaveValue('q1');
  await expect(page.locator('.connection-rope-effect')).toHaveCount(0);
});

test('soltar una cuerda en el vacío aplica una caída breve y desaparece sin abrir el inspector', async ({ page }) => {
  await page.goto('lab');
  await pauseClock(page);

  const graph = page.locator('.graph-editor');
  const effects = graph.locator('svg.connection-rope-effects');
  const source = graph.locator('.react-flow__node[data-id="q0"] .react-flow__handle[data-handleid="out"]');
  const sourceBox = (await source.boundingBox())!;
  const sx = sourceBox.x + sourceBox.width / 2;
  const sy = sourceBox.y + sourceBox.height / 2;

  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + 150, sy - 60, { steps: 5 });
  await expect(graph.locator('.connection-rope')).toBeVisible();
  await page.clock.runFor(120);
  await page.mouse.up();

  await expect(page.locator('.graph-popup')).toHaveCount(0);
  const fallGroup = effects.locator('.connection-rope-effect[data-effect-kind="fall"]');
  await expect(fallGroup).toHaveCount(1);
  const fallPath = fallGroup.locator('.connection-rope-effect__path');
  const atRelease = await pathGeometry(fallPath);

  await page.clock.runFor(130);
  const midFall = await pathGeometry(fallPath);
  expect(midFall.end.y).toBeGreaterThan(atRelease.end.y + 4);
  expect(midFall.start.x).toBeCloseTo(atRelease.start.x, 1);
  expect(midFall.start.y).toBeCloseTo(atRelease.start.y, 1);

  await page.clock.runFor(160);
  await expect(effects).toHaveAttribute('data-effects', '0');
});

test('conectar con dos clics activa la tensión breve y el movimiento reducido omite y cancela los efectos', async ({ page }) => {
  await page.goto('lab');
  await page.locator('.model-nav button').nth(1).click();
  await pauseClock(page);

  const graph = page.locator('.graph-editor');
  const effects = graph.locator('svg.connection-rope-effects');
  const source = graph.locator('.react-flow__node[data-id="s"] .react-flow__handle[data-handleid="out"]');
  const target = graph.locator('.react-flow__node[data-id="q2"] .react-flow__handle[data-handleid="in"]');

  await source.click();
  await target.click();
  await expect(effects).toHaveAttribute('data-effects', '1');
  await expect(effects.locator('[data-effect-kind="tension"]')).toHaveCount(1);

  // Switching reduced motion ON while tension is running cancels it immediately.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(effects).toHaveAttribute('data-effects', '0');

  await page.getByRole('button', { name: 'Cerrar inspector', exact: true }).click();
  await expect(page.locator('.graph-popup')).toHaveCount(0);

  // Under reduced motion, dragging renders a static straight line and releasing spawns no transient effect.
  const sourceBox = (await source.boundingBox())!;
  const targetBox = (await target.boundingBox())!;
  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 4 });
  const rope = graph.locator('.connection-rope');
  await expect(rope).toHaveAttribute('data-reduced', 'true');
  const reducedGeo = await pathGeometry(graph.locator('.connection-rope__path'));
  expect(Math.abs(reducedGeo.sag)).toBeLessThan(1);
  await page.mouse.up();
  await expect(effects).toHaveAttribute('data-effects', '0');
});
