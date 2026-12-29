import { expect, test, type Page } from '@playwright/test';

function trackPageErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  return errors;
}

test('portada estática y rutas de GitHub Pages cargan sin errores', async ({ page }) => {
  const errors = trackPageErrors(page);
  const response = await page.goto('');
  expect(response?.ok()).toBe(true);
  expect(await response!.text()).toContain('aria-label="Lenguajes formales"');
  await expect(page.locator('.model-row')).toHaveCount(5);

  await page.getByRole('button', { name: 'Referencias', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Referencias del curso' })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Abrir laboratorio' }).click();
  await expect(page).toHaveURL('lab');
  await expect(page.locator('.editor-screen')).toBeVisible();

  await page.reload();
  await expect(page.locator('.editor-screen')).toBeVisible();

  for (const path of ['lab/', 'lab/index.html', '#lab']) {
    await page.goto(path);
    await expect(page.locator('.editor-screen')).toBeVisible();
    await expect(page).toHaveURL('lab');
  }
  expect(errors).toEqual([]);
});

test('los cuatro autómatas simulan, comprueban lenguaje y alternan la tabla de Turing', async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto('lab');
  await page.locator('#simulation-toggle').click();

  await page.getByLabel('Cadena de entrada', { exact: true }).fill('11');
  await page.getByRole('button', { name: 'Paso siguiente', exact: true }).click();
  await page.getByRole('button', { name: 'Paso siguiente', exact: true }).click();
  await expect(page.locator('.run-status')).toHaveText('Aceptada');

  await page.getByRole('button', { name: 'Comprobar lenguaje', exact: true }).click();
  const proof = page.locator('#proof-content');
  await expect(proof.getByRole('button', { name: 'Ver fundamento' })).toHaveCount(0);
  await expect(proof.locator('.language-notation')).toHaveText('L = {w ∈ Σ* | #1(w) ≡ 0 (mod 2)}');
  await expect(proof.getByText('Cantidad par de «1»')).toHaveCount(0);
  const builderCard = await proof.locator('.language-proof').boundingBox();
  const builderPanel = await proof.locator('.proof-analysis').boundingBox();

  await proof.getByRole('button', { name: 'Expresión regular', exact: true }).click();
  await expect(proof.locator('.regex-help')).toContainText('a+b unión');
  await expect(proof.locator('.regex-help')).toContainText('ε cadena vacía');
  const regexCard = await proof.locator('.language-proof').boundingBox();
  const regexPanel = await proof.locator('.proof-analysis').boundingBox();
  expect(builderCard?.height).toBeCloseTo(regexCard!.height, 1);
  expect(builderPanel?.width).toBeCloseTo(regexPanel!.width, 1);
  expect(builderPanel?.height).toBeCloseTo(regexPanel!.height, 1);

  await proof.getByRole('button', { name: 'Constructor', exact: true }).click();
  await proof.getByRole('button', { name: 'Comprobar', exact: true }).click();
  await expect(proof.getByText('Coinciden', { exact: true })).toBeVisible();

  await page.locator('#simulation-toggle').click();
  for (const model of ['AFN', 'Pila', 'Turing']) {
    await page.locator('.model-nav').getByRole('button', { name: new RegExp(`^${model}\\b`) }).click();
    await page.getByRole('button', { name: 'Paso siguiente', exact: true }).click();
    await expect(page.locator('.step-count strong')).toHaveText('1');
  }

  await page.locator('.tm-view-switch').getByRole('button', { name: 'Tabla' }).click();
  await expect(page.locator('.tm-table')).toBeVisible();
  expect(errors).toEqual([]);
});

test('GLC deriva cadenas en el árbol y prueba pertenencia', async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto('lab');
  await page.evaluate(() => {
    const outOfPlace: Array<{ kind: 'node' | 'rules'; left: number; top: number }> = [];
    let observedNode = false;
    const inspect = () => {
      const canvas = document.querySelector('.cfg-tree-canvas');
      if (!canvas) return;
      const bounds = canvas.getBoundingClientRect();
      const node = canvas.querySelector('.cfg-tree-node-group');
      if (node) {
        observedNode = true;
        const rect = node.getBoundingClientRect();
        if (rect.left < bounds.left + 50 || rect.top < bounds.top + 50) {
          outOfPlace.push({ kind: 'node', left: rect.left, top: rect.top });
        }
      }
      const rules = canvas.querySelector('#cfg-rules');
      if (rules) {
        const rect = rules.getBoundingClientRect();
        if (rect.left < bounds.left + 50) {
          outOfPlace.push({ kind: 'rules', left: rect.left, top: rect.top });
        }
      }
    };
    const observer = new MutationObserver(inspect);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    (window as unknown as { __finishCfgFramingCheck?: () => { observedNode: boolean; outOfPlace: typeof outOfPlace } }).__finishCfgFramingCheck = () => {
      inspect();
      observer.disconnect();
      return { observedNode, outOfPlace };
    };
  });
  await page.locator('.model-nav').getByRole('button', { name: /^GLC\b/ }).click();
  await expect(page.locator('.model-nav')).toHaveAttribute('data-model', 'cfg');
  await expect(page.locator('#cfg-rules')).toBeVisible();
  const framing = await page.evaluate(() =>
    (window as unknown as { __finishCfgFramingCheck: () => { observedNode: boolean; outOfPlace: unknown[] } }).__finishCfgFramingCheck(),
  );
  expect(framing.observedNode).toBe(true);
  expect(framing.outOfPlace).toEqual([]);

  await page.locator('#cfg-rules').getByRole('button', { name: 'S → aSb', exact: true }).click();
  await page.getByRole('button', { name: 'Elegir regla para S', exact: true }).click();
  await page.locator('#cfg-rules').getByRole('button', { name: 'S → ε', exact: true }).click();
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('ab');

  await page.locator('#simulation-toggle').click();
  await expect(page.locator('#simulation-content .run-status')).toHaveText('Pertenece a L(G)');
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('#simulation-content .cfg-guided-word code')).toHaveText('aSb');
  expect(errors).toEqual([]);
});

test('editar un modelo, recargar el borrador y abrir un enlace compartido', async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto('lab');
  await page.getByRole('button', { name: 'Configurar modelo', exact: true }).click();
  await page.getByLabel('Nombre del autómata', { exact: true }).fill('Modelo deploy');
  await page.keyboard.press('Escape');

  await page.reload();
  await expect(page.locator('.graph-watermark')).toHaveText('Modelo deploy');

  await page.locator('.file-menu > summary').click();
  await page.getByRole('button', { name: 'Compartir o cargar enlace', exact: true }).click();
  const field = page.getByLabel('Enlace del modelo', { exact: true });
  await expect(field).toHaveValue(/^https?:\/\/[^/]+\/formal-languages\/#m1[\w-]+$/);
  const link = await field.inputValue();

  await page.evaluate(() => localStorage.clear());
  await page.goto(link);
  await expect(page.locator('.graph-watermark')).toHaveText('Modelo deploy');
  expect(errors).toEqual([]);
});
