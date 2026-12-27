import { expect, test, type Page } from '@playwright/test';

async function openGrammar(page: Page) {
  await page.goto('lab');
  await page.getByRole('button', { name: /^GLC\b/ }).click();
}

const rule = (page: Page, name: string) => page.locator('#cfg-rules').getByRole('button', { name, exact: true });
const leaf = (page: Page, symbol: string) => page.getByRole('button', { name: `Elegir regla para ${symbol}`, exact: true });

test('abre el árbol desde la portada y permite generar ε, ab y aabb sin una cadena objetivo', async ({ page }) => {
  await page.goto('');
  const cfgCard = page.locator('.landing-model-card', { hasText: 'GLC' });
  await expect(cfgCard).toBeVisible();
  await cfgCard.click();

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
  await expect(panel.locator('.step-control')).toHaveText(['Anterior', 'Siguiente']);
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
  await page.getByRole('button', { name: 'Archivo' }).click();
  const create = page.getByRole('button', { name: 'Crear desde cero' });
  await create.click();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  const word = page.locator('.cfg-yield-bar code');
  await expect(word).toHaveText('aSb');
  await create.click();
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

test.describe('GLC en pantalla táctil', () => {
  test.use({ hasTouch: true, reducedMotion: 'reduce' });

  for (const [width, height] of [[1366, 768], [768, 900], [390, 667]]) {
    test(`muestra el árbol y la primera acción sin desplazar la página a ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openGrammar(page);
      await expect(leaf(page, 'S')).toBeInViewport({ ratio: 1 });
      const firstRule = rule(page, 'S → aSb');
      await expect(firstRule).toBeInViewport({ ratio: 1 });
      await firstRule.tap();
      await expect(leaf(page, 'S')).toBeInViewport({ ratio: 1 });
      await leaf(page, 'S').tap();
      await rule(page, 'S → ε').tap();
      await expect(page.locator('.cfg-yield-bar code')).toHaveText('ab');
      await page.locator('#simulation-toggle').tap();
      await page.getByRole('button', { name: 'Paso siguiente' }).tap();
      await expect(page.locator('.cfg-workspace .cfg-tree-svg')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  }
});
