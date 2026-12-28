import { expect, test } from '@playwright/test';
import { LIMITS, type FiniteMachine, type PdaMachine } from '../src/domain';
import { EXAMPLES } from '../src/examples';

test('el teclado de símbolos añade, borra Unicode completo y respeta el límite de entrada', async ({ page }) => {
  const machine = structuredClone(EXAMPLES.dfa) as FiniteMachine;
  machine.alphabet = ['😀', 'a'];
  machine.transitions = machine.transitions.map(edge => ({ ...edge, read: edge.read === '0' ? '😀' : 'a' }));
  await page.addInitScript(machine => localStorage.setItem('formal-languages:v1:dfa', JSON.stringify(machine)), machine);
  await page.goto('lab');
  await page.locator('#simulation-toggle').click();
  const input = page.getByLabel('Cadena de entrada', { exact: true });
  const emoji = page.getByRole('button', { name: 'Añadir 😀', exact: true });
  const letter = page.getByRole('button', { name: 'Añadir a', exact: true });
  const remove = page.getByRole('button', { name: 'Borrar último símbolo', exact: true });
  await page.getByRole('button', { name: 'Usar ε', exact: true }).click();
  await emoji.focus();
  await page.keyboard.press('Enter');
  await letter.click();
  await emoji.click();
  await expect(input).toHaveValue('😀a😀');
  await remove.click();
  await expect(input).toHaveValue('😀a');
  await remove.click();
  await expect(input).toHaveValue('😀');
  await input.fill('😀'.repeat(LIMITS.input));
  await expect(emoji).toBeDisabled();
  await expect(letter).toBeDisabled();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await remove.click();
  await expect(emoji).toBeEnabled();
  await letter.click();
  await expect(input).toHaveValue('😀'.repeat(LIMITS.input - 1) + 'a');
  await expect(letter).toBeDisabled();
  await input.fill('😀'.repeat(LIMITS.input + 1));
  await expect(page.getByRole('alert')).toContainText(`hasta ${LIMITS.input} símbolos`);
  await expect(page.getByRole('button', { name: 'Paso siguiente', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Usar ε', exact: true }).click();
  await expect(input).toHaveValue('');
  await expect(remove).toBeDisabled();
  await expect(page.locator('.run-status')).toHaveText('Aceptada');
});

for (const [width, height] of [[1366, 768], [768, 900], [390, 667], [320, 667]]) {
  test(`cada modelo construye su entrada con Σ y permite probar ε a ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('lab');
    await page.locator('#simulation-toggle').click();
    for (const [model, symbol] of [['AFD', '0'], ['AFN', '0'], ['Pila', 'a'], ['Turing', '0']]) {
      await page.getByRole('button', { name: new RegExp(`^${model}\\b`) }).click();
      const input = page.getByLabel('Cadena de entrada', { exact: true });
      await page.getByRole('button', { name: 'Usar ε', exact: true }).click();
      await expect(input).toHaveValue('');
      await page.getByRole('button', { name: `Añadir ${symbol}`, exact: true }).click();
      await expect(input).toHaveValue(symbol);
      await expect(page.getByRole('button', { name: 'Paso siguiente', exact: true })).toBeEnabled();
      if (model === 'Turing') {
        await expect(page.locator('.input-preview')).toHaveCount(0);
        await expect(page.locator('.tape-cell[aria-label="Celda 1: 0"]')).toBeVisible();
      }
      await page.getByRole('button', { name: 'Paso siguiente', exact: true }).click();
      await expect(page.getByRole('slider')).toHaveCount(0);
      const history = page.getByRole('button', { name: 'Historial', exact: true });
      await expect(history).toBeInViewport();
      await expect(history).toHaveText('');
      await expect(history.locator('svg')).toBeVisible();
      await expect(history).toHaveCSS('border-top-width', '0px');
      await expect(history).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      if (width > 940) {
        await history.hover();
        await expect(history).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await page.mouse.move(0, 0);
      }
      const button = (await history.boundingBox())!;
      const inputArea = (await page.locator('.execution-main').boundingBox())!;
      expect(button.height).toBeLessThan(44);
      if (width > 940) {
        const config = (await page.locator('.configuration-panel').first().boundingBox())!;
        expect(button.x).toBeGreaterThanOrEqual(inputArea.x + inputArea.width);
        expect(button.x + button.width).toBeLessThan(config.x);
      } else {
        const last = (await page.locator('.configuration-panel').last().boundingBox())!;
        expect(button.x + button.width).toBeCloseTo(last.x + last.width, 0);
      }
      await expect(page.locator('.step-control')).toHaveCount(2);
      for (const control of await page.locator('.step-control').all()) {
        await expect(control).toHaveText('');
        await expect(control.locator('svg')).toBeVisible();
        expect((await control.boundingBox())!.width).toBeGreaterThanOrEqual(44);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`${model.toLowerCase()}.png`) });
    }
  });
}

test('el recorrido visita únicamente pasos calculados y conserva la entrada', async ({ page }) => {
  await page.goto('lab');
  await page.locator('#simulation-toggle').click();
  await page.getByLabel('Cadena de entrada', { exact: true }).fill('010');
  const next = page.getByRole('button', { name: 'Paso siguiente', exact: true });
  for (let step = 0; step < 3; step++) await next.click();
  await page.getByRole('button', { name: 'Historial', exact: true }).press('Enter');
  const history = page.getByRole('dialog', { name: 'Historial' });
  const steps = history.locator('li button');
  await expect(steps).toHaveCount(4);
  await steps.first().press('Enter');
  await expect(page.locator('.step-count strong')).toHaveText('0');
  await expect(page.locator('.symbol-cell.consumed')).toHaveCount(0);
  await steps.nth(1).press('Enter');
  await expect(page.locator('.step-count strong')).toHaveText('1');
  await expect(page.locator('.symbol-cell.consumed')).toHaveCount(1);
  await expect(steps.nth(1)).toHaveAttribute('aria-current', 'step');
  await next.click();
  await expect(page.locator('.step-count strong')).toHaveText('2');
  await expect(steps.nth(2)).toHaveAttribute('aria-current', 'step');
  await expect(steps).toHaveCount(4);
  await steps.last().click();
  await expect(page.locator('.step-count strong')).toHaveText('3');
  await expect(page.getByLabel('Cadena de entrada', { exact: true })).toHaveValue('010');
});

test('recorrer la cinta restaura escrituras y pausa la reproducción', async ({ page }) => {
  await page.goto('lab');
  await page.locator('#simulation-toggle').click();
  await page.getByRole('button', { name: /^Turing\b/ }).click();
  await page.getByLabel('Cadena de entrada', { exact: true }).fill('01');
  const next = page.getByRole('button', { name: 'Paso siguiente', exact: true });
  const initialTape = await page.locator('.tape').textContent();
  for (let step = 0; step < 3; step++) await next.click();
  const writtenTape = await page.locator('.tape').textContent();
  expect(writtenTape).toContain('X');
  expect(writtenTape).toContain('Y');
  await page.getByRole('button', { name: 'Historial', exact: true }).click();
  const steps = page.locator('.history button');
  await steps.first().click();
  await expect(page.locator('.tape')).toHaveText(initialTape!);
  await steps.last().click();
  await expect(page.locator('.tape')).toHaveText(writtenTape!);
  await page.clock.install({ time: new Date('2026-10-19T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-10-19T00:01:00Z'));
  await page.getByLabel('Velocidad', { exact: true }).selectOption('300');
  await page.getByRole('button', { name: 'Reproducir', exact: true }).click();
  await steps.first().click();
  await expect(page.getByRole('button', { name: 'Reproducir', exact: true })).toBeVisible();
  await page.clock.runFor(900);
  await expect(page.locator('.step-count strong')).toHaveText('0');
  await expect(page.locator('.tape')).toHaveText(initialTape!);
});

test('el recorrido de la pila distingue pasos ε de símbolos consumidos', async ({ page }) => {
  const machine = structuredClone(EXAMPLES.pda) as PdaMachine;
  machine.transitions = [
    { id: 'epsilon', from: 'p', to: 'q', read: '', pop: '⊥', push: ['A', '⊥'] },
    { id: 'consume', from: 'q', to: 'f', read: 'a', pop: 'A', push: [] },
  ];
  await page.addInitScript(machine => localStorage.setItem('formal-languages:v1:pda', JSON.stringify(machine)), machine);
  await page.goto('lab');
  await page.locator('#simulation-toggle').click();
  await page.getByRole('button', { name: /^Pila\b/ }).click();
  await page.getByLabel('Cadena de entrada', { exact: true }).fill('a');
  const next = page.getByRole('button', { name: 'Paso siguiente', exact: true });
  await next.click();
  await expect(page.locator('.stack-symbol')).toHaveText(['A', '⊥']);
  await expect(page.locator('.symbol-cell.consumed')).toHaveCount(0);
  await next.click();
  await expect(page.locator('.stack-symbol')).toHaveText(['⊥']);
  await expect(page.locator('.run-status')).toHaveText('Aceptada');
  await page.getByRole('button', { name: 'Historial', exact: true }).click();
  const steps = page.locator('.history button');
  await expect(steps).toHaveCount(3);
  await steps.first().click();
  await expect(page.locator('.stack-symbol')).toHaveText(['⊥']);
  await steps.nth(1).click();
  await expect(page.locator('.step-count')).toContainText('0 de 1');
  await expect(page.locator('.stack-symbol')).toHaveText(['A', '⊥']);
  await steps.last().click();
  await expect(page.locator('.step-count')).toContainText('1 de 1');
  await expect(page.locator('.stack-symbol')).toHaveText(['⊥']);
});

test('el historial incluye el detalle desde el paso inicial y conserva el anuncio accesible', async ({ page }) => {
  await page.goto('lab');
  await page.locator('#simulation-toggle').click();
  for (const model of ['AFD', 'AFN', 'Pila', 'Turing']) {
    await page.getByRole('button', { name: new RegExp(`^${model}\\b`) }).click();
    const trigger = page.getByRole('button', { name: 'Historial', exact: true });
    const panel = page.getByRole('dialog', { name: 'Historial' });
    await expect(panel).toBeHidden();
    await expect(page.getByText('Detalle del paso')).toHaveCount(0);
    await trigger.click();
    const current = panel.locator('[aria-current=step]');
    await expect(current.locator('strong')).toHaveText('Paso 0');
    await page.getByRole('button', { name: 'Paso siguiente', exact: true }).click();
    await expect(current.locator('strong')).toHaveText('Paso 1');
    const message = await current.locator('span').innerText();
    await expect(page.locator('.simulator > [aria-live="polite"]')).toContainText(message);
    await panel.getByRole('button', { name: 'Cerrar historial' }).click();
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
  }
});

test('el historial se mueve sin tapar los controles al abrirse y se adapta al cambiar de tamaño', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('lab');
  await page.locator('#simulation-toggle').click();
  const trigger = page.getByRole('button', { name: 'Historial', exact: true });
  const panel = page.getByRole('dialog', { name: 'Historial' });
  const dock = page.locator('.simulation-dock');
  const initialDock = await dock.boundingBox();
  await trigger.press('Enter');
  const handle = panel.locator('.floating-handle');
  await expect(handle).toBeFocused();
  expect(await dock.boundingBox()).toEqual(initialDock);
  const before = (await panel.boundingBox())!;
  expect(before.y + before.height).toBeLessThan(initialDock!.y);
  await handle.press('ArrowLeft');
  const moved = (await panel.boundingBox())!;
  expect(moved.x).toBeLessThan(before.x);
  await page.mouse.move(moved.x + 40, moved.y + 20);
  await page.mouse.down();
  await page.mouse.move(30, 710, { steps: 6 });
  await page.mouse.up();
  const dragged = (await panel.boundingBox())!;
  expect(dragged.x).toBeLessThan(moved.x - 500);
  expect(dragged.y).toBeGreaterThan(moved.y + 200);
  await expect(panel).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(panel).toBeInViewport({ ratio: 1 });
  await handle.press('Escape');
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('el historial permite volver a pasos lejanos y sigue el grupo del paso activo', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('lab');
  await page.locator('#simulation-toggle').click();
  await page.locator('#input-word').fill('0'.repeat(55));
  const next = page.getByRole('button', { name: 'Paso siguiente' });
  for (let i = 0; i < 51; i++) await next.press('Enter');
  await page.getByRole('button', { name: 'Historial', exact: true }).click();
  const group = page.getByRole('combobox', { name: 'Grupo de pasos' });
  await expect(group).toHaveValue('1');
  await expect(page.locator('.history button')).toHaveCount(2);
  await group.selectOption('0');
  await page.locator('.history button').last().click();
  await expect(page.locator('.step-count strong')).toHaveText('49');
  await page.setViewportSize({ width: 390, height: 667 });
  await expect(page.locator('.history [aria-current=step]')).toBeInViewport({ ratio: 1 });
  await next.click();
  await expect(group).toHaveValue('1');
  await expect(page.locator('.history [aria-current=step] strong')).toHaveText('Paso 50');
  await page.getByRole('button', { name: 'Reiniciar' }).click();
  await expect(group).toBeHidden();
  await expect(page.locator('.history button')).toHaveCount(1);
});

test('un límite inconcluso mantiene su motivo visible con el historial cerrado', async ({ page }) => {
  const machine = structuredClone(EXAMPLES.pda) as PdaMachine;
  machine.transitions = [
    { id: 'fill', from: 'p', to: 'p', read: '', pop: '⊥', push: [...Array(LIMITS.pdaStack - 1).fill('A'), '⊥'] },
    { id: 'overflow', from: 'p', to: 'p', read: '', pop: 'A', push: ['A', 'A'] },
  ];
  await page.addInitScript(machine => localStorage.setItem('formal-languages:v1:pda', JSON.stringify(machine)), machine);
  await page.goto('lab');
  await page.locator('#simulation-toggle').click();
  await page.getByRole('button', { name: /^Pila\b/ }).click();
  const next = page.getByRole('button', { name: 'Paso siguiente', exact: true });
  await next.click();
  await next.click();
  await expect(page.locator('.run-status')).toHaveText('Resultado inconcluso');
  await expect(page.locator('.run-notice')).toBeVisible();
  await expect(page.locator('.run-notice')).toContainText(`${LIMITS.pdaStack} símbolos en la pila`);
  await expect(page.locator('.run-notice')).toContainText('Esto no demuestra rechazo');
  await expect(page.getByRole('dialog', { name: 'Historial' })).toBeHidden();
});
