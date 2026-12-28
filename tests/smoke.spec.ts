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
  await page.locator('#proof-content').getByRole('button', { name: 'Comprobar', exact: true }).click();
  await expect(page.locator('#proof-content').getByText('Coinciden', { exact: true })).toBeVisible();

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
  await page.locator('.model-nav').getByRole('button', { name: /^GLC\b/ }).click();
  await expect(page.locator('.model-nav')).toHaveAttribute('data-model', 'cfg');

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
