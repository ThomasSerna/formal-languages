import { expect, test, type Page } from '@playwright/test';
import { EXAMPLES } from '../src/examples';

async function fileAction(page: Page, name: string) {
  await page.locator('.file-menu > summary, .cfg-toolbar button').filter({ hasText: 'Compartir y cargar' }).click();
  await page.getByRole('button', { name, exact: true }).click();
}

async function share(page: Page) {
  await fileAction(page, 'Compartir o cargar enlace');
  const field = page.getByLabel('Enlace del modelo', { exact: true });
  await expect(field).toHaveValue(/^https?:\/\/[^/]+\/formal-languages\/#m1[\w-]+$/);
  return field.inputValue();
}

for (const kind of ['dfa', 'nfa', 'pda', 'tm', 'cfg'] as const) {
  test(`un enlace de ${kind} abre una copia exacta en otro navegador`, async ({ page, browser }) => {
    const model = structuredClone(EXAMPLES[kind]);
    model.name = 'Compartido 🐢 · ' + kind;
    if (model.kind !== 'cfg') {
      model.states[0].name = 'Inicio 🎯';
      model.states[0].x = -230.987654321;
    } else {
      model.productions.push({ id: 'otra regla', left: 'S', right: ['a'] });
    }
    const key = 'formal-languages:v1:' + kind;
    await page.addInitScript(({ key, model }) => localStorage.setItem(key, JSON.stringify(model)), { key, model });
    await page.goto('lab?origen=curso');
    await page.locator('.model-nav button').nth(['dfa', 'nfa', 'pda', 'tm', 'cfg'].indexOf(kind)).click();
    const link = await share(page);
    await expect(page.locator('input[type=file]')).toHaveCount(0);
    const other = await browser.newPage();
    try {
      await other.goto(link);
      await expect(other.locator('.model-nav')).toHaveAttribute('data-model', kind);
      await expect(other.locator('.graph-watermark, .cfg-watermark')).toHaveText(model.name);
      if (kind === 'cfg') await expect(other.getByRole('button', { name: 'S → a', exact: true })).toBeVisible();
      else await expect(other.locator('.automaton-state__name').first()).toHaveText('Inicio 🎯');
      expect(await other.evaluate(key => localStorage.getItem(key), key)).toBeNull();
      await other.reload();
      await expect(other.locator('.graph-watermark, .cfg-watermark')).toHaveText(model.name);
      await fileAction(other, 'Guardar como borrador');
      await expect(other.getByText('Borrador guardado.', { exact: true })).toBeVisible();
      expect(await other.evaluate(key => JSON.parse(localStorage.getItem(key)!), key)).toEqual(model);
    } finally {
      await other.close();
    }
  });
}

test('pegar, editar y recargar una copia conserva el borrador hasta confirmar el reemplazo', async ({ page }) => {
  await page.goto('lab');
  const link = await share(page);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Configurar modelo' }).click();
  await page.getByLabel('Nombre del autómata').fill('Mi borrador');
  await page.keyboard.press('Escape');
  await page.locator('.model-nav button').last().click();
  await share(page);
  const incoming = page.getByLabel('Cargar desde un enlace');
  await incoming.fill(link.slice(0, -3));
  await incoming.press('Enter');
  await expect(page.getByRole('alert')).toContainText('incompleto');
  await expect(page.locator('.model-nav')).toHaveAttribute('data-model', 'cfg');
  await incoming.fill(link);
  await page.getByRole('button', { name: 'Cargar', exact: true }).click();
  await expect(page.locator('.graph-watermark')).toHaveText(EXAMPLES.dfa.name);
  await page.goBack();
  await expect(page.locator('.model-nav')).toHaveAttribute('data-model', 'cfg');
  await page.goForward();
  await expect(page.locator('.graph-watermark')).toHaveText(EXAMPLES.dfa.name);
  await page.getByRole('button', { name: 'Configurar modelo' }).click();
  await page.getByLabel('Nombre del autómata').fill('Copia editada');
  await page.keyboard.press('Escape');
  await expect(page).not.toHaveURL(link);
  await page.reload();
  await expect(page.locator('.graph-watermark')).toHaveText('Copia editada');
  const draft = () => page.evaluate(() => JSON.parse(localStorage.getItem('formal-languages:v1:dfa')!).name);
  expect(await draft()).toBe('Mi borrador');
  await fileAction(page, 'Guardar como borrador');
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  expect(await draft()).toBe('Mi borrador');
  await fileAction(page, 'Guardar como borrador');
  await page.getByRole('button', { name: 'Reemplazar borrador' }).click();
  await expect(page).toHaveURL('lab');
  expect(await draft()).toBe('Copia editada');
});

test('la barra admite otro enlace en la misma pestaña y descarta datos corruptos', async ({ page }) => {
  await page.goto('lab');
  const first = await share(page);
  await page.keyboard.press('Escape');
  await page.locator('.model-nav button').last().click();
  await page.getByRole('button', { name: 'Editar gramática' }).click();
  await page.getByLabel('Nombre de la gramática').fill('Gramática enlazada');
  await page.keyboard.press('Escape');
  const second = await share(page);
  await page.goto(first);
  await expect(page.locator('.graph-watermark')).toHaveText(EXAMPLES.dfa.name);
  await page.goto(second);
  await expect(page.locator('.cfg-watermark')).toHaveText('Gramática enlazada');
  await page.goto(second.slice(0, -4));
  await expect(page.getByText(/El enlace está incompleto/)).toBeVisible();
  await expect(page.locator('.cfg-watermark')).toHaveText('Gramática enlazada');
  await fileAction(page, 'Cerrar copia del enlace');
  await expect(page).toHaveURL('lab');
  await page.goto('#m2incompatible');
  await expect(page.getByText(/El enlace está incompleto/)).toBeVisible();
  await expect(page).toHaveURL('lab');
});

test('copia el enlace o lo selecciona manualmente si el portapapeles está bloqueado', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async (text: string) => {
        if (sessionStorage.getItem('copiado')) throw new Error('bloqueado');
        sessionStorage.setItem('copiado', text);
      },
    } });
  });
  await page.goto('lab');
  await page.locator('.model-nav button').last().click();
  const link = await share(page);
  const button = page.getByRole('button', { name: 'Copiar enlace' });
  await expect(button).toBeInViewport();
  await expect(page.getByLabel('Cargar desde un enlace')).toBeInViewport();
  await button.click();
  await expect(page.getByText('Enlace copiado.')).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('copiado'))).toBe(link);
  await button.click();
  await expect(page.getByText(/copiarlo manualmente/)).toBeVisible();
  const field = page.getByLabel('Enlace del modelo');
  await expect(field).toBeFocused();
  expect(await field.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd])).toEqual([0, link.length]);
  expect(await page.locator('dialog').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Compartir y cargar' })).toBeFocused();
});
