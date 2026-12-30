# Autómata

Laboratorio visual de lenguajes formales en español. Permite construir autómatas, probar cadenas y seguir derivaciones paso a paso. Funciona en el navegador sin cuentas.

![Inicio de Autómata con accesos directos a AFD, AFN, Pila, Turing y GLC](docs/inicio.png)

## Ejecutar

Requiere Node.js 24 y npm.

```sh
npm ci
npm run dev
```

Abre la URL que muestra Vite, normalmente `http://127.0.0.1:5173/formal-languages/`.

```sh
npm test           # Motor matemático, borradores y enlaces
npm run build      # TypeScript y aplicación de producción en dist/
npm run preview    # Revisar el resultado de producción
npm run test:e2e   # Comprobación básica en navegador antes del despliegue
```

Las pruebas de navegador usan Google Chrome instalado (`channel: 'chrome'`). Si prefieres usar Chromium administrado por Playwright, instala el binario con `npx playwright install chromium` y elimina la opción `channel` de `playwright.config.ts`.

## Cómo usarlo

En el inicio, cada botón abre el modelo correspondiente en el laboratorio. **Abrir laboratorio** retoma el último modelo de la sesión. La barra superior permite cambiar de modelo y el icono de la casa vuelve al inicio. **Referencias** reúne el material del curso y la bibliografía.

En los cinco modelos, el icono de libro a la derecha de la barra inferior abre **Entender este modelo**. Puedes leer la explicación en una ventana flotante sin cerrar la herramienta que estés usando ni pausar la reproducción.

### Gramáticas libres de contexto

1. Abre **GLC**. Elige una producción junto al símbolo inicial. Para continuar, selecciona en el árbol la hoja que quieras expandir.
2. En el ejemplo de bloques balanceados, aplica `S → aSb` dos veces y luego `S → ε` para obtener `aabb`. Usa **Deshacer** para probar otra regla o **Historial** para ver los pasos anteriores.
3. Abre **Editar gramática** para agregar tus propias producciones. También puedes abrir **Compartir y cargar → Ejemplos** para probar otras gramáticas o elegir **Compartir y cargar → Crear desde cero** y añadir una regla desde la raíz.
4. **Probar cadena** sustituye la derivación manual en el lienzo principal. La reproducción avanza por la izquierda o por la derecha. **Historial** reúne los pasos con sus producciones y permite saltar a cualquiera de ellos. Si hay varias soluciones, **Comparar árboles** permite verlas juntas. [Ver la derivación de `abba` con el historial abierto](docs/derivacion.png).
5. Al cerrar la bandeja, el árbol queda en el paso visible. Se puede continuar a mano desde una hoja pendiente o deshacer el último paso.

El navegador guarda la gramática. El árbol y su historial duran hasta que sales del modelo o recargas la página.

![Árbol de derivación con la explicación de GLC abierta](docs/gramaticas.png)

### Autómatas

1. Elige **AFD** y abre **Probar cadena** en la barra inferior. Avanza con **Paso siguiente** y observa la entrada, la regla y los estados resaltados.
2. Selecciona un estado para cambiar su nombre o sus roles; selecciona una etiqueta para editar su regla.
3. Agrega estados y transiciones desde la barra. También puedes conectar el punto derecho de un estado con el izquierdo de otro, arrastrando o con dos clics. Para crear un autolazo, arrastra la cuerda desde un punto y suéltala sobre el mismo estado. **Crear transición** cierra el inspector al guardar la regla. Si hay un error, el formulario permanece abierto.
4. La entrada se puede escribir o construir con los botones de Σ. **Borrar último símbolo** retira el último símbolo y **ε** vacía la entrada. **Anterior** y **Siguiente** permiten recorrer el cálculo manualmente. El botón central inicia o pausa la reproducción. Cambiar de modelo o editar la entrada reinicia la ejecución. Mover un estado conserva el cálculo.
5. **Comprobar lenguaje** permite comparar un AFD o AFN con un lenguaje. **Definición formal** permite editar estados o reglas desde su representación textual. Cambiar de panel conserva el cálculo y la comprobación y pausa la reproducción.

![El grafo del AFD y el historial después de leer el primer símbolo](docs/automatas.png)

**Compartir y cargar** permite compartir o cargar un enlace, cargar ejemplos y crear un documento desde cero.

Los estados admiten Tab, Enter/Espacio y las flechas del teclado. El formulario permite crear también autolazos. En pila, inspecciona cada rama por separado: estado, pila y posición de entrada no se comparten entre ramas.

**Historial** muestra cada paso con su explicación y resalta el actual. Seleccionar un paso pausa la reproducción y recupera la configuración de ese momento. Las ejecuciones largas se organizan en grupos de 50 pasos. Puedes mover las ventanas de **Historial** y **Entender este modelo** arrastrando el encabezado o con las flechas del teclado cuando el encabezado tiene el foco. **Esc** cierra la ventana.

En Turing, el historial restaura la cinta y la posición del cabezal. El selector **Grafo | Tabla** alterna entre el diagrama de estados y la tabla de transición `δ(p, a)` sin interrumpir la ejecución.

El inspector aparece junto al estado, la regla o el control seleccionado, dentro del lienzo. La selección y la ejecución comparten el acento azul. Las etiquetas de actividad indican qué estados y reglas intervienen en cada paso. En AFN y pila las reglas del paso se muestran a la vez. Los datos y el foco se actualizan de inmediato. Las preferencias de movimiento reducido del sistema eliminan los efectos y conservan los indicadores estáticos, incluso al cambiar la preferencia con el laboratorio abierto.

## Compartir un autómata o una gramática

1. En **Compartir y cargar → Compartir o cargar enlace**, selecciona **Copiar enlace**. Si el navegador bloquea el portapapeles, se puede copiar la dirección del campo superior.
2. Al abrir la dirección en otro navegador se carga directamente una copia editable del modelo. También se puede pegar en **Cargar desde un enlace** y pulsar **Cargar**.
3. Los cambios de la copia actualizan la dirección de esa pestaña. Para compartir la versión editada, copia el enlace nuevo. El enlace enviado antes sigue abriendo la versión original.

El navegador conserva un borrador local por tipo de modelo. **Compartir y cargar → Guardar como borrador** guarda la copia en este equipo y pide confirmación si ya existe un borrador. **Cerrar copia del enlace** vuelve al modelo local. Los enlaces dañados o incompatibles se descartan sin sustituir el modelo abierto.

El enlace incluye el nombre, los alfabetos, las reglas en su orden original, los identificadores, los roles y las posiciones exactas de los estados, además de los datos de pila, cinta o gramática que correspondan. La cadena de prueba, la ejecución, el árbol de derivación y las comprobaciones de lenguaje quedan fuera del enlace.

El contenido se codifica en binario, se comprime con DEFLATE y se escribe en Base64URL después de `#m1`. El navegador lo reconstruye localmente. Cualquier persona con el enlace puede leer el modelo. La longitud depende de los datos, por lo que conviene conservar la dirección completa.

## Comprobar un lenguaje

El **Constructor** expresa una condición sobre el alfabeto del autómata: cantidad de un símbolo o longitud con determinado resto, o una palabra al principio, al final o en cualquier posición. **Expresión regular** admite unión `+`, concatenación implícita, estrella `*`, paréntesis, `ε` y `∅`; `\` escapa los símbolos reservados y los espacios literales. Un campo vacío queda pendiente.

**Comprobar** compara todas las configuraciones alcanzables de ambos lenguajes. **Coinciden** certifica igualdad; **No coinciden** muestra una cadena mínima que los distingue y sus recorridos; **Sin concluir** indica que el cálculo alcanzó un límite. Probar unas cuantas cadenas no certifica equivalencia.

El trabajo se conserva durante la sesión al cambiar de panel o modelo. Mover o renombrar estados conserva la comprobación; cambiar reglas, alfabeto o roles iniciales y finales la invalida. Esta opción aparece únicamente en AFD y AFN.

## Convenciones matemáticas

Basado en *Automata and Computability*, de Dexter Kozen, y el material público del [curso SI2002/ST0270](https://sites.google.com/site/sergiosramirezrico/eafit/si2002-st0270?authuser=0).

- **AFD:** `M = (Q, Σ, δ, s, F)`. δ es total; los borradores con transiciones faltantes no se ejecutan.
- **AFN:** `N = (Q, Σ, Δ, S, F)`. Admite un conjunto de estados iniciales y la extensión con ε. Calcula la clausura ε inicial y después de cada símbolo; sigue todas las posibilidades.
- **Pila:** `P = (Q, Σ, Γ, δ, s, ⊥, F)`. Cada regla retira un símbolo real del tope y lo reemplaza por una palabra cuyo extremo izquierdo queda arriba. Aceptación por estado final **y entrada consumida**. No se utiliza el criterio alternativo de pila vacía.
- **Turing:** `M = (Q, Σ, Γ, ⊢, ␣, δ, s, t, r)`. Una cinta semiinfinita a la derecha; cabeza inicial en el marcador, movimientos L/R. Al leer el marcador se conserva y se mueve R. Las reglas omitidas son `δ(p,a)=(r,a,R)`. Los estados t/r son absorbentes y la interfaz se detiene al entrar en ellos.

Cada símbolo es un punto de código Unicode. ε se representa internamente como lectura `''` o reemplazo `[]` y queda fuera del alfabeto. Las etiquetas del grafo se derivan de las reglas.

Fuentes: [Kozen, lecciones de autómatas finitos](https://www.cs.cornell.edu/courses/cs6861/2024sp/Handouts/ACLec2-6.pdf), [Kozen, expresiones regulares y equivalencia](https://www.cs.cornell.edu/courses/cs6861/2024sp/Handouts/ACLec7-12.pdf), [pila, material del curso](https://asr.github.io/cursos/st0270-lenguajes-formales-y-compiladores/diapositivas/lenguajes-libres-de-contexto-y-automatas-a-pila.pdf), [Turing, notas de Cornell basadas en Kozen](https://www.cs.cornell.edu/courses/cs4820/2014sp/notes/kozen-computability-sp13.pdf). Para los árboles de derivación, consulta las lecciones 19 y 22 de [Automata and Computability](https://doi.org/10.1007/978-1-4612-1844-9).

## Límites

| Recurso | Máximo |
| --- | --- |
| Documento | 50 estados, 300 reglas |
| Entrada de autómatas | 256 símbolos |
| Gramáticas | 30 no terminales, 120 producciones, 16 símbolos por lado derecho |
| Práctica de gramáticas | 120 pasos manuales, 48 símbolos en la cadena de prueba |
| Modelo del enlace, antes y después de comprimir | 1 MiB |
| Constructor de lenguaje | Módulo de 2 a 10; palabra de 32 símbolos |
| Expresión regular | 256 símbolos, 32 niveles de paréntesis |
| Comparación de lenguajes | 10.000 parejas, 100.000 expansiones pareja–símbolo |
| Pila | 2.000 configuraciones, 10.000 aplicaciones, profundidad 256 |
| Turing | 10.000 pasos, 4.096 posiciones de cinta |

Un límite de cálculo produce **resultado inconcluso**, nunca rechazo ni equivalencia. Una máquina de Turing o de pila puede no terminar; estos límites mantienen el navegador utilizable. La comparación cede periódicamente el control al navegador y puede cancelarse. Sus autómatas internos no están sujetos al límite editorial de 50 estados. El historial de Turing almacena cambios de celda para evitar copiar una cinta completa por cada paso.

## GitHub Pages

La base del sitio es `/formal-languages/`. Vite compila la aplicación React y TypeScript, genera `dist/lab/index.html` y registra los recursos en un manifiesto. Después, Next.js usa ese manifiesto para exportar la portada estática de `landing/` a `dist/index.html`. La misma aplicación React activa el HTML de la portada y conserva la sesión al cambiar de vista. Los enlaces compartidos y los marcadores antiguos con `#lab` abren el laboratorio directamente.

La portada usa utilidades de Tailwind CSS sin reiniciar los estilos del laboratorio. La ilustración WebP tiene dos resoluciones. GSAP se carga bajo demanda para responder al movimiento del puntero en dispositivos de precisión. Al pasar del inicio al laboratorio y al volver, una cortina gris asciende sobre las dos vistas fijas mediante View Transitions. El cambio es inmediato con teclado, con movimiento reducido o si el navegador carece de esa API. Para verificar la exportación estática se usan `npm run build` y `npm run preview`.

En GitHub, selecciona **Settings → Pages → Build and deployment → Source: GitHub Actions**. Al subir la rama `main`, el flujo verifica pruebas, compilación y navegador, y publica `dist/`. Las pull requests solo verifican. También puedes ejecutar el flujo manualmente.

La dirección base de los enlaces publicados es `https://thomasserna.github.io/formal-languages/`.
