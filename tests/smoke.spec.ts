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
  expect(regexPanel!.width).toBeLessThanOrEqual(445);

  const unionHelp = proof.locator('.regex-help-item', { hasText: 'a+b unión' });
  await unionHelp.hover();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText('0+1');
  await expect(tooltip).toContainText('Acepta solo las cadenas 0 o 1.');
  const tooltipBox = await tooltip.boundingBox();
  expect(tooltipBox!.y).toBeGreaterThanOrEqual(0);

  await proof.locator('.regex-help-item', { hasText: 'ε cadena vacía' }).hover();
  await expect(tooltip).toContainText('ε+0');
  await expect(tooltip).toContainText('Acepta la cadena vacía ε o la cadena 0.');

  await proof.getByPlaceholder('(0+1)*01').hover();
  await expect(tooltip).toHaveCount(0);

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
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('S');
  await expect(page.locator('.cfg-tree-canvas .cfg-tree-node-group')).toHaveCount(1);
  await expect(page.locator('#simulation-content .cfg-tree-frame')).toHaveCount(0);
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('aSb');
  await expect(page.locator('.cfg-tree-canvas .cfg-tree-node-group')).toHaveCount(4);
  await page.getByRole('button', { name: 'Historial', exact: true }).click();
  const history = page.getByRole('dialog', { name: 'Historial' });
  await expect(history.locator('[aria-current=step]')).toContainText('aSb');
  await history.getByRole('button', { name: /Paso 2/ }).click();
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('aaSbb');
  await expect(page.locator('.step-count strong')).toHaveText('2');
  await page.keyboard.press('Escape');

  // La construcción libre se retoma en el paso visible, sin recuperar el árbol de «ab».
  await page.locator('#simulation-toggle').click();
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('aaSbb');
  await page.getByRole('button', { name: 'Elegir regla para S', exact: true }).click();
  await page.locator('#cfg-rules').getByRole('button', { name: 'S → ε', exact: true }).click();
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('aabb');
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('aaSbb');
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('aSb');
  expect(errors).toEqual([]);
});

test('GLC recorre árboles alternativos y limpia la derivación al cambiar la cadena', async ({ page }) => {
  const errors = trackPageErrors(page);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const word = page.getByLabel('Cadena de entrada', { exact: true });
  const formula = page.locator('.cfg-yield-bar code');
  const nodes = page.locator('.cfg-tree-canvas .cfg-tree-node-group');
  await page.goto('lab');
  await page.locator('.model-nav').getByRole('button', { name: /^GLC\b/ }).click();
  await page.locator('#simulation-toggle').click();
  await button('Usar ε').click();
  await button('Ver paso de S').click();
  await expect(formula).toHaveText('ε');
  await expect(nodes).toHaveCount(2);
  await word.fill('aba');
  await expect(page.locator('.run-status')).toHaveText('No pertenece a L(G)');
  await expect(nodes).toHaveCount(1);
  await expect(button('Reproducir')).toBeDisabled();
  await word.fill('x');
  await expect(word).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#input-error')).toContainText('alfabeto');
  await expect(formula).toHaveText('S');

  await button('Compartir y cargar').click();
  await button('Ejemplos').click();
  await button('Ambigüedad a+a*a').click();
  const fullTree = page.getByRole('checkbox', { name: 'Mostrar árbol completo' });
  await fullTree.check();
  await expect(nodes).toHaveCount(10);
  await expect(page.locator('.cfg-tree-canvas .is-future.cfg-tree-node-group')).toHaveCount(9);
  await fullTree.uncheck();
  await button('Paso siguiente').click();
  const firstTree = await formula.textContent();
  await page.getByLabel('Elegir árbol').selectOption('1');
  await expect(formula).toHaveText('E');
  await button('Paso siguiente').click();
  await expect(formula).not.toHaveText(firstTree!);
  await button('Paso siguiente').click();
  const left = await formula.textContent();
  await button('Derecha').click();
  await expect(formula).toHaveText('E');
  await button('Paso siguiente').click();
  await button('Paso siguiente').click();
  await expect(formula).not.toHaveText(left!);
  await button('Comparar árboles').click();
  await expect(page.getByRole('dialog', { name: 'Comparar árboles' }).locator('figure')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await page.getByLabel('Velocidad').selectOption('300');
  await button('Reproducir').click();
  await expect(formula).toHaveText('a+a*a');
  await expect(button('Reproducir')).toBeDisabled();
  await page.locator('#formal-toggle').click();
  await expect(formula).toHaveText('a+a*a');
  await page.locator('#simulation-toggle').click();
  await expect(page.locator('.step-count strong')).toHaveText('5');
  expect(errors).toEqual([]);
});

test('GLC mantiene el árbol entre la navegación y las herramientas en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('lab');
  await page.locator('.model-nav').getByRole('button', { name: /^GLC\b/ }).click();
  await page.locator('#cfg-rules').getByRole('button', { name: 'S → aSb' }).click();
  await page.locator('#simulation-toggle').click();
  await page.getByLabel('Velocidad').selectOption('300');
  await page.getByRole('button', { name: 'Reproducir', exact: true }).click();
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('aabb');
  const nodes = page.locator('.cfg-tree-canvas .cfg-tree-node-group');
  await expect(nodes).toHaveCount(8);
  const top = (await page.locator('.cfg-yield-bar').boundingBox())!;
  const bottom = (await page.locator('.cfg-grammar-group').boundingBox())!;
  await expect.poll(async () => nodes.evaluateAll((elements, bounds) =>
    elements.every(element => {
      const rect = element.getBoundingClientRect();
      return rect.top >= bounds.top && rect.bottom <= bounds.bottom;
    }), { top: top.y + top.height, bottom: bottom.y },
  )).toBe(true);
});

test('editar un modelo, recargar el borrador y abrir un enlace compartido', async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto('lab');
  await page.getByRole('button', { name: 'Configurar modelo', exact: true }).click();
  await page.getByLabel('Nombre del autómata', { exact: true }).fill('Modelo deploy');
  await page.keyboard.press('Escape');

  await page.reload();
  await expect(page.locator('.graph-watermark')).toHaveText('Modelo deploy');

  await page.getByRole('button', { name: 'Compartir y cargar', exact: true }).click();
  await page.getByRole('button', { name: 'Compartir o cargar enlace', exact: true }).click();
  const field = page.getByLabel('Enlace del modelo', { exact: true });
  await expect(field).toHaveValue(/^https?:\/\/[^/]+\/formal-languages\/#m1[\w-]+$/);
  const link = await field.inputValue();

  await page.evaluate(() => localStorage.clear());
  await page.goto(link);
  await expect(page.locator('.graph-watermark')).toHaveText('Modelo deploy');
  expect(errors).toEqual([]);
});

test('avisos separados de la barra superior y acciones de eliminación en el inspector', async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto('lab');
  await page.locator('.model-nav').getByRole('button', { name: /^Pila\b/ }).click();

  await page.getByRole('button', { name: 'Configurar modelo', exact: true }).click();
  await page.getByLabel('Nombre del autómata', { exact: true }).fill('Pila editada');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Compartir y cargar', exact: true }).click();
  await page.getByRole('button', { name: 'Ejemplos', exact: true }).click();
  await page.locator('.share-load-examples').getByRole('button', { name: 'Paréntesis balanceados', exact: true }).click();
  const banner = page.locator('.replace-confirm');
  await expect(banner).toBeVisible();
  const clearance = await page.evaluate(() => {
    const nav = document.querySelector('.liquid-navbar-shell')!.getBoundingClientRect();
    const zoom = document.querySelector('.react-flow__controls')!.getBoundingClientRect();
    const confirm = document.querySelector('.replace-confirm')!.getBoundingClientRect();
    return { fromNav: confirm.top - nav.bottom, fromZoom: confirm.top - zoom.bottom };
  });
  expect(clearance.fromNav).toBeGreaterThanOrEqual(8);
  expect(clearance.fromZoom).toBeGreaterThanOrEqual(8);
  await banner.getByRole('button', { name: 'Cancelar', exact: true }).click();

  const transitionsBefore = await page.locator('.automaton-transition__label').count();
  await page.locator('.automaton-transition__label').first().click();
  const row = page.locator('.inspector-transition-actions');
  await expect(row).toBeVisible();
  const rowLayout = await row.evaluate(el => {
    const buttons = Array.from(el.querySelectorAll('button')).map(button => {
      const rect = button.getBoundingClientRect();
      return { y: rect.y, height: rect.height, width: rect.width };
    });
    return {
      count: buttons.length,
      sameRow: buttons.length === 3 && buttons.every(b => Math.abs(b.y - buttons[0].y) <= 2),
      overflows: el.scrollWidth > el.clientWidth + 1,
    };
  });
  expect(rowLayout).toEqual({ count: 3, sameRow: true, overflows: false });

  await row.getByRole('button', { name: 'Eliminar transición', exact: true }).click();
  await expect(page.locator('.automaton-transition__label')).toHaveCount(transitionsBefore - 1);

  const statesBefore = await page.locator('.react-flow__node-state').count();
  await page.locator('.react-flow__node-state').first().click();
  const deleteState = page.getByRole('button', { name: 'Eliminar estado y sus conexiones', exact: true });
  await expect(deleteState).toBeVisible();
  await deleteState.click();
  await expect(page.locator('.react-flow__node-state')).toHaveCount(statesBefore - 1);
  expect(errors).toEqual([]);
});

test('todos los autómatas y GLC ofrecen 4 ejemplos sin título repetido en el submenú', async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto('lab');

  const cases = [
    { nav: /^AFD\b/, example: 'Múltiplos de 3', watermark: 'Múltiplos de 3 en binario', watermarkSelector: '.graph-watermark' },
    { nav: /^AFN\b/, example: 'Termina en aa o bb', watermark: 'Termina en aa o bb · dos iniciales', watermarkSelector: '.graph-watermark' },
    { nav: /^Pila\b/, example: 'Palíndromos pares', watermark: 'Palíndromos pares · ww^R', watermarkSelector: '.graph-watermark' },
    { nav: /^Turing\b/, example: 'aⁿbⁿcⁿ', watermark: 'aⁿbⁿcⁿ · tres bloques iguales', watermarkSelector: '.graph-watermark' },
    { nav: /^GLC\b/, example: 'Palíndromos', watermark: 'Palíndromos sobre {a, b}', watermarkSelector: '.cfg-watermark' },
  ];

  for (const item of cases) {
    await page.locator('.model-nav').getByRole('button', { name: item.nav }).click();
    await page.getByRole('button', { name: 'Compartir y cargar', exact: true }).click();
    await page.getByRole('button', { name: 'Ejemplos', exact: true }).click();

    const submenu = page.locator('.share-load-examples');
    await expect(submenu).toBeVisible();
    await expect(submenu.locator('.share-load-example-item')).toHaveCount(4);
    await expect(submenu.locator('.share-load-submenu-header')).toHaveText('Volver');

    await submenu.getByRole('button', { name: item.example, exact: true }).click();
    await expect(submenu).toBeHidden();
    await expect(page.locator(item.watermarkSelector)).toHaveText(item.watermark);
  }

  // Verificar confirmación cuando el borrador fue modificado antes de cargar otro ejemplo.
  await page.locator('.model-nav').getByRole('button', { name: /^AFD\b/ }).click();
  await page.getByRole('button', { name: 'Agregar estado', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Compartir y cargar', exact: true }).click();
  await page.getByRole('button', { name: 'Ejemplos', exact: true }).click();
  await page.locator('.share-load-examples').getByRole('button', { name: 'Contiene 101', exact: true }).click();
  await expect(page.locator('.replace-confirm')).toBeVisible();
  await page.locator('.replace-confirm').getByRole('button', { name: 'Cargar ejemplo', exact: true }).click();
  await expect(page.locator('.graph-watermark')).toHaveText('Cadenas que contienen 101');
  expect(errors).toEqual([]);
});

test('los paneles inferiores mantienen una altura uniforme en todos los modelos', async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto('lab');

  await page.locator('#proof-toggle').click();
  const referenceHeight = (await page.locator('#proof-content').boundingBox())!.height;
  expect(referenceHeight).toBeGreaterThan(0);

  const models: Array<{ label: RegExp; panels: Array<'simulation' | 'proof' | 'formal'> }> = [
    { label: /^AFD\b/, panels: ['proof', 'simulation', 'formal'] },
    { label: /^AFN\b/, panels: ['proof', 'simulation', 'formal'] },
    { label: /^Pila\b/, panels: ['simulation', 'formal'] },
    { label: /^Turing\b/, panels: ['simulation', 'formal'] },
    { label: /^GLC\b/, panels: ['simulation', 'formal'] },
  ];

  for (const model of models) {
    await page.locator('.model-nav').getByRole('button', { name: model.label }).click();
    for (const panel of model.panels) {
      const toggle = page.locator(`#${panel}-toggle`);
      if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
        await toggle.click();
      }
      const box = await page.locator(`#${panel}-content`).boundingBox();
      expect(box?.height).toBeCloseTo(referenceHeight, 1);
    }
  }

  // El panel de GLC tampoco cambia de altura si la cadena no pertenece al lenguaje.
  await page.locator('#simulation-toggle').click();
  await page.getByLabel('Cadena de entrada', { exact: true }).fill('aba');
  await expect(page.locator('#simulation-content .run-status')).toHaveText('No pertenece a L(G)');
  const rejectedCfgHeight = (await page.locator('#simulation-content').boundingBox())!.height;
  expect(rejectedCfgHeight).toBeCloseTo(referenceHeight, 1);

  expect(errors).toEqual([]);
});

test('los paneles compatibles permanecen abiertos al cambiar entre autómatas y GLC', async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto('lab');

  const nav = (model: RegExp) => page.locator('.model-nav').getByRole('button', { name: model });

  // Probar cadena permanece abierto al recorrer todos los modelos, incluido GLC, y al volver.
  await page.locator('#simulation-toggle').click();
  await expect(page.locator('#simulation-toggle')).toHaveAttribute('aria-expanded', 'true');

  for (const model of [/^AFN\b/, /^Pila\b/, /^Turing\b/]) {
    await nav(model).click();
    await expect(page.locator('#simulation-toggle')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#simulation-content')).toBeVisible();
  }

  await nav(/^GLC\b/).click();
  await expect(page.locator('.model-nav')).toHaveAttribute('data-model', 'cfg');
  await expect(page.locator('#simulation-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#simulation-content')).toBeVisible();
  await expect(page.locator('#simulation-content .run-status')).toHaveText('Pertenece a L(G)');
  await expect(page.locator('#cfg-rules')).toBeHidden();
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('.cfg-yield-bar code')).toHaveText('aSb');

  // Volver de GLC a un autómata y regresar a GLC mantiene el panel abierto y operativo.
  await nav(/^AFD\b/).click();
  await expect(page.locator('#simulation-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#simulation-content .simulator-dfa')).toBeVisible();
  await page.getByRole('button', { name: 'Paso siguiente', exact: true }).click();
  await expect(page.locator('.step-count strong')).toHaveText('1');

  await nav(/^GLC\b/).click();
  await expect(page.locator('#simulation-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#simulation-content .simulator-cfg')).toBeVisible();

  // Definición formal también permanece abierto entre autómatas y GLC.
  await nav(/^AFN\b/).click();
  await page.locator('#formal-toggle').click();
  await expect(page.locator('#formal-content')).toBeVisible();

  await nav(/^GLC\b/).click();
  await expect(page.locator('#formal-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#formal-content')).toBeVisible();
  await expect(page.locator('#formal-content .formula')).toHaveText('G = (N, Σ, P, S)');

  await nav(/^AFD\b/).click();
  await expect(page.locator('#formal-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#formal-content')).toBeVisible();
  await expect(page.locator('#formal-content .formula')).toContainText('M = (Q, Σ, δ');

  // Comprobar lenguaje se conserva entre AFD y AFN, pero se cierra al pasar a GLC.
  await page.locator('#proof-toggle').click();
  await nav(/^AFN\b/).click();
  await expect(page.locator('#proof-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#proof-content')).toBeVisible();

  await nav(/^GLC\b/).click();
  await expect(page.locator('#proof-toggle')).toHaveCount(0);
  await expect(page.locator('#proof-content')).toBeHidden();
  await expect(page.locator('#simulation-toggle')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#formal-toggle')).toHaveAttribute('aria-expanded', 'false');

  await nav(/^AFD\b/).click();
  await expect(page.locator('#proof-toggle')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#proof-content')).toBeHidden();

  expect(errors).toEqual([]);
});
