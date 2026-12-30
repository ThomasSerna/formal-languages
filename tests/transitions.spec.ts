import { expect, test } from '@playwright/test';

test('crear una transición cierra el inspector de cada autómata solo si la regla es válida', async ({ page }) => {
  await page.goto('lab');
  const inspector = page.getByRole('dialog', { name: 'Inspector del autómata' });
  const create = inspector.getByRole('button', { name: 'Crear transición' });
  const rules = page.locator('.automaton-transition__label');

  for (const model of ['AFD', 'AFN', 'Pila', 'Turing']) {
    await page.locator('.model-nav').getByRole('button', { name: new RegExp(`^${model}\\b`) }).click();
    await page.getByRole('button', { name: 'Agregar estado' }).click();
    const origin = await inspector.getByLabel('Nombre del estado').inputValue();
    await page.getByRole('button', { name: 'Agregar transición' }).click();
    const before = await rules.count();
    const from = inspector.getByLabel('Origen');
    if (model === 'AFD') {
      await from.selectOption('q0');
      await create.click();
      await expect(inspector.getByRole('alert')).toContainText('ya tiene una regla');
      await expect(rules).toHaveCount(before);
    }
    await from.selectOption({ label: origin });
    await create.click();
    await expect(inspector).toBeHidden();
    await expect(rules).toHaveCount(before + 1);
  }
});

test('crear desde una celda de Turing cierra el inspector y deja la regla editable', async ({ page }) => {
  await page.goto('lab');
  await page.locator('.model-nav').getByRole('button', { name: /^Turing\b/ }).click();
  await page.locator('.tm-view-switch').getByRole('button', { name: 'Tabla' }).click();
  await page.locator('[data-tm-cell="s:0"]').click();
  const inspector = page.getByRole('dialog', { name: 'Inspector del autómata' });
  await inspector.getByRole('button', { name: 'Crear transición' }).click();
  await expect(inspector).toBeHidden();
  await page.getByRole('button', { name: /^δ\(s, 0\) =/ }).click();
  await expect(inspector.getByRole('button', { name: 'Guardar transición' })).toBeVisible();
});
