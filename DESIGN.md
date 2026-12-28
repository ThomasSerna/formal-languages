---
name: Autómata
description: Laboratorio para construir autómatas y árboles de derivación, probar cadenas y seguir cada paso.
colors:
  accent: "#aa482b"
  accent-hover: "#84341d"
  accent-wash: "#f9e6d9"
  activity: "#326554"
  activity-ink: "#1c5141"
  activity-wash: "#deede1"
  shell: "#213b34"
  ink: "#213b34"
  muted: "#59695f"
  border: "#dfded2"
  control-border: "#b1b8a9"
  paper: "#fffdf7"
  ground: "#f8f6ef"
  accepted: "#167249"
  rejected: "#b12c40"
  inconclusive: "#8a5b18"
  nav-surface: "#fffdf7ed"
  nav-text: "#59695f"
  nav-selected: "#84341d"
typography:
  headline:
    fontFamily: "'Source Sans 3', 'Segoe UI', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.01em"
  title:
    fontFamily: "'Source Sans 3', 'Segoe UI', system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 650
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "'Source Sans 3', 'Segoe UI', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Source Sans 3', 'Segoe UI', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.3
  notation:
    fontFamily: "'SFMono-Regular', Consolas, 'Liberation Mono', monospace"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.5
  state:
    fontFamily: "'STIX Two Text', Georgia, serif"
    fontSize: "23px"
    fontWeight: 400
    lineHeight: 1.2
rounded:
  compact: "4px"
  control: "9px"
  support: "8px"
  pill: "999px"
  circle: "50%"
spacing:
  compact: "4px"
  tight: "6px"
  control: "8px"
  group: "12px"
  panel: "16px"
  inset: "20px"
  section: "24px"
  large: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-neutral:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "8px 9px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 11px"
  model-navigation:
    backgroundColor: "{colors.nav-surface}"
    textColor: "{colors.nav-text}"
    rounded: "{rounded.pill}"
    padding: "5px"
  state-chip:
    backgroundColor: "{colors.activity-wash}"
    textColor: "{colors.activity-ink}"
    rounded: "{rounded.control}"
    padding: "3px 9px"
  reference-panel:
    backgroundColor: "{colors.paper}"
    padding: "16px 24px"
  graph-state:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.state}"
    rounded: "{rounded.circle}"
    size: "60px"
  transition-label:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.notation}"
    rounded: "{rounded.compact}"
    padding: "5px 9px"
  input-symbol:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.support}"
    padding: "3px 5px"
    width: "38px"
---

# Design System: Autómata

## Overview

El estudiante construye un autómata o un árbol de derivación directamente en el lienzo. Las acciones de edición aparecen junto al objeto elegido. Para probar una cadena o consultar la definición, se abre una herramienta en la bandeja inferior y se conserva el trabajo en curso.

La aplicación no distribuye imágenes raster: la geometría operativa del grafo y los iconos se construyen con SVG y HTML. Las capturas y propuestas locales son artefactos de revisión; la procedencia y las licencias de las fuentes locales están registradas en `public/fonts/README.md`.

**Key Characteristics:**

- Superficies marfil, bordes discretos y navegación flotante.
- Terracota para la selección y verde salvia para la actividad del modelo.
- Source Sans 3 en la interfaz, STIX Two Text en nombres matemáticos y monoespaciada en datos.
- Burbujas contextuales junto a estados y reglas, dentro del lienzo en todos los tamaños.
- Lienzo prioritario y herramientas en una bandeja inferior plegable, sin pie adicional.

## Colors

La paleta combina fondos marfil, tinta verde oscura y acentos cálidos.

### Primary

- El **terracota** destaca las acciones principales, el foco, los enlaces y la selección de estados, reglas y nodos. Se usa el tono claro en fondos seleccionados y el oscuro al pasar el puntero sobre la acción principal.

### Secondary

- El **verde salvia** identifica estados y reglas en uso, el símbolo actual, la cinta, la pila y los nodos expandidos del árbol. El texto verde oscuro mantiene el contraste sobre los fondos claros.

### Tertiary

- **Aceptación / rechazo / inconclusión:** verde, rojo y ocre para los resultados explícitos. El rojo también identifica errores de campo y eliminación.

### Neutral

- La navegación tiene un fondo marfil translúcido. El modelo actual lleva texto terracota oscuro sobre un fondo melocotón.
- **Tinta / tinta secundaria:** texto principal y explicaciones o metadatos.
- **Borde / borde de control:** separación tenue entre zonas y contorno más firme en campos y botones.
- El papel claro distingue las herramientas y los campos del fondo marfil del lienzo.

### Named Rules

**The Separate Signals Rule.** Un estado seleccionado y activo conserva el borde terracota y el interior verde.

**The Explicit Result Rule.** Aceptación, rechazo e inconclusión conservan una etiqueta textual; el color acompaña el resultado.

## Typography

**Display / Body Font:** Source Sans 3, con Segoe UI, system-ui y sans-serif como alternativas. La fuente variable se autoaloja con pesos (200–900).

**Mathematical Font:** STIX Two Text en cursiva, autoalojada con pesos (400–700), para nombres de estados y símbolos de la definición. Georgia es la alternativa de los nodos; la definición añade Cambria Math.

**Label/Mono Font:** SFMono-Regular, Consolas y Liberation Mono para reglas, fórmulas y datos; algunos conjuntos formales recurren directamente a Consolas.

La portada usa Inter para la marca, los títulos y el texto. «Lenguajes formales» ocupa dos líneas de interlineado compacto. IBM Plex Mono distingue los números de figura y las entradas del índice. Las dos familias se sirven localmente desde Fontsource.

### Hierarchy

- El nombre del autómata aparece en el borde inferior izquierdo del lienzo, en 12px y truncado a una línea cuando falta espacio.
- **Title:** secciones de lectura. El inspector usa (18px); la simulación se identifica desde la barra inferior sin repetir un título.
- **Body:** texto general. Ayudas y metadatos usan (12–14px); la explicación del paso usa (15px), interlineado (1.4) y máximo (75ch).
- **Label:** botones y campos. Los botones usan el interlineado del token; las etiquetas de formulario heredan (1.5).
- **Notation:** reglas del grafo. La entrada usa (16px), los símbolos (17px), la cinta (18px) y el estado actual (19px).
- **State:** cursiva matemática en nodos; los sufijos numéricos bajan a subíndices de (0.65em).

Los archivos de fuente y su cobertura están registrados en `public/fonts/README.md`. Los operadores ausentes en las fuentes locales requieren los respaldos del sistema.

## Layout

La portada combina papel claro (`#f8f8f5`), tinta (`#131416`) y azul ultramar (`#233afe`). La primera pantalla equilibra el título y el acceso al laboratorio con una escultura de láminas. Las flechas cambian la figura y su pie sin cambiar el modelo de trabajo. Las esculturas son ilustraciones abstractas. En pantallas verticales, la figura pasa debajo del título.

El índice de fondo azul reúne cinco filas que abren los modelos. En escritorio, al recorrerlas con el puntero o el teclado se muestra la figura correspondiente. El desplazamiento es nativo. Con movimiento reducido se omiten entradas, giros y revelados. «Referencias» conserva los materiales del curso y la bibliografía en un diálogo.

La escena de edición ocupa todo el ancho y `100dvh`, con un mínimo de 480px para ventanas muy bajas. La navegación flota sobre el lienzo junto con los controles de zoom y ajuste arriba a la derecha. Los controles de edición y «Compartir y cargar» se agrupan abajo a la derecha en todos los modelos; en gramáticas, el título permanece abajo a la izquierda y la cadena derivada flota arriba a la izquierda.

El lienzo flexible ocupa el espacio restante sin una columna lateral. Las propiedades flotan en burbujas no modales de (280px) para estados y (320px) para transiciones y configuración, limitadas al ancho del lienzo menos (24px). Se separan (12px) del objeto y de los bordes, cambian de lado cuando falta espacio y se reposicionan al desplazar, ampliar o mover objetos. En pantallas estrechas pueden situarse arriba o abajo del objeto; su cuerpo se desplaza si falta altura.

La bandeja inferior comienza cerrada. Sus botones miden al menos 44px de alto. «Probar cadena», «Comprobar lenguaje» y «Definición formal» abren un panel a la vez. «Probar cadena» muestra el número de detalles de validación si los hay. «Comprobar lenguaje» aparece solo en AFD y AFN. En los cinco modelos, el icono de libro abre «Entender este modelo» en una ventana independiente y conserva su nombre accesible. En GLC, los botones se agrupan a la derecha.

El contenido tiene desplazamiento propio y una altura máxima de `min(40dvh, 340px)`, salvo la prueba de gramáticas, que admite `min(45dvh, 420px)`. Cambiar de panel conserva el centro y el zoom del grafo, la entrada, el cálculo, el historial, la rama seleccionada y la comprobación del lenguaje. Salir de la simulación pausa la reproducción. El enlace de salto abre la simulación y enfoca la entrada.

- Hasta 1070px, la bandeja abrevia las etiquetas a «Probar», «Comprobar» y «Definición» y conserva los nombres accesibles completos. Hasta 850px, la leyenda del grafo queda sobre los botones.
- Hasta 600px, los controles de edición del grafo comparten una fila y el libro es el único icono de la bandeja.
- La entrada, el teclado de símbolos y la cinta tienen desplazamiento horizontal local. El selector de ramas está limitado a 260px. Hasta 940px, la cadena ocupa una fila y las ramas y la pila comparten la siguiente. La pila muestra el tope arriba y admite desplazamiento vertical hasta 184px. El resaltado de entrada sigue la rama seleccionada. Turing muestra la cinta sin duplicar la entrada inicial.

## Elevation & Depth

El lienzo y la bandeja permanecen planos. La navegación, los controles flotantes y las burbujas usan sombras suaves para separarse de la superficie de trabajo.

### Shadow Vocabulary

- El menú Compartir y cargar usa `0 8px 26px #273a2d2b`.
- La burbuja contextual usa `0 6px 28px #273a2d26`, con contorno tenue de 1px y radio de 12px.

**The Continuous Surface Rule.** El lienzo conserva todo su ancho; la elevación se reserva para los controles flotantes.

## Shapes

Los controles generales tienen esquinas de 9px y las burbujas del grafo, de 12px. La navegación y los controles flotantes de edición tienen extremos redondos.

Los estados son círculos de (60px) con borde de (2px). La aceptación añade un segundo círculo interior; una flecha exterior indica inicio. Las transiciones conservan dirección, curvas recíprocas y autolazos. Estas formas expresan propiedades del modelo.

## Components

### Buttons

Controles con texto explícito y jerarquía contenida.

- Las acciones principales como «Reproducir» y «Comprobar» usan blanco sobre terracota; los controles flotantes del lienzo comparten pastillas marfil translúcidas.
- **Neutral:** papel, tinta y borde de control; altura mínima general de (40px).
- **Text:** fondo y borde transparentes para acciones auxiliares. El peligro se comunica mediante rojo y texto.
- El foco visible general usa un contorno de 3px y una separación de 3px. Los controles inactivos cambian texto, fondo, borde y cursor.
- **Motion:** fondo y borde cambian en (140ms). La preferencia de movimiento reducido elimina la transición.

### Inputs / Fields

- Los campos miden al menos 42px y usan cursor y borde de foco terracota. Los errores tienen borde rojo, mensaje asociado y `aria-invalid`.
- La cadena combina un campo monoespaciado, «Borrar último símbolo» y «Usar ε» dentro de un mismo contorno.
- Los formularios ofrecen una alternativa a mover o conectar objetos directamente en el grafo.

### Navigation

- La barra flotante reúne el enlace «Inicio» y los cinco modelos. El enlace muestra solo el ícono de una casa y conserva su nombre accesible. AFD, AFN, Pila, Turing y GLC tienen una descripción adicional para lectores de pantalla.
- Al pulsar «Abrir laboratorio» o la casa, una mancha verde salvia se extiende desde el punto de contacto. El borde irregular varía en cada pulsación. La mancha cubre la pantalla en 410 ms y descubre la nueva vista en 260 ms. Las tarjetas de modelo, la navegación con teclado y la preferencia de movimiento reducido permiten el acceso inmediato.
- La selección usa `aria-current` y un fondo melocotón que se desplaza entre las cinco columnas en 200ms. La preferencia de movimiento reducido elimina la transición.
- Compartir y cargar agrupa «Compartir o cargar enlace», «Cargar ejemplo» (o «Ejemplos» en gramáticas) y «Crear desde cero». En una copia compartida también permite guardarla como borrador o cerrarla. Las acciones tienen una altura mínima de 44px. Escape cierra el menú o la ventana y devuelve el foco al control de origen.

### Chips / symbols

Unidades estables de notación.

- Los estados de ejecución tienen fondo salvia claro, texto verde oscuro y borde verde.
- El símbolo actual lleva borde verde y una línea inferior más gruesa. Los símbolos ya leídos pierden el borde y pasan a tinta secundaria.
- Las celdas de cinta conservan índices; el cabezal añade una etiqueta textual.
- La pila muestra un bloque por símbolo, del tope al fondo, con una marca «Tope» además del borde de actividad. Sigue la rama y el paso inspeccionados; al cambiar de configuración vuelve al tope. Las pilas vacías y la ausencia de configuración tienen mensajes distintos.
- Los bloques nuevos de la pila aparecen desde arriba durante (220ms); la marca del tope acompaña cada paso. La preferencia de movimiento reducido elimina ambas animaciones.
- Los cambios de celda usan (160ms); los valores de configuración aparecen en (220ms), sin retrasar la actualización de datos.

### Cards / Containers

Referencias claras, con borde y sin sombra.

- La demostración, la definición formal y la explicación del modelo usan la misma barra de apertura que la simulación, con regiones etiquetadas y contenido oculto conservado en el DOM.
- Avisos y validación mantienen texto y acciones explícitos; los errores del modelo están en la bandeja de simulación.
- El inspector preserva campos estables al escribir y redimensionar, sin ayudas ni definición repetidas. Los roles del estado usan botones con icono, etiqueta y `aria-pressed`.

### Graph and simulation

El diagrama es operativo y conserva representación textual equivalente.

- La primera fila agrupa la cadena, el teclado de símbolos y la reproducción. La franja inferior reúne el resultado, el paso, los símbolos y la configuración. En pantallas estrechas la reproducción ocupa una segunda fila y el símbolo actual permanece visible al avanzar en cadenas largas.
- Los nodos muestran inicio, aceptación, actividad y selección. Las etiquetas de reglas son botones; las conexiones con el mismo origen y destino agrupan sus etiquetas.
- Las reglas activas incluyen «en uso» y los nodos activos muestran su estado textual. La selección utiliza borde además de color.
- Zoom y «Ajustar todos los estados» permiten recorrer o abarcar el modelo. Los controles miden (44px); las reglas tienen objetivos mínimos de (44px), que aumentan a (48px) en pantallas pequeñas.
- Cuando el grafo completo no cabe a escala legible, abre alrededor del estado inicial con zoom (0.95), en cualquier ancho de pantalla. La vista permite desplazamiento y recentra un estado activo fuera del área visible. «Ajustar todos los estados» ofrece la vista general explícita, con escala entre (0.25) y (1.15); la vista inicial no promete mostrar todo el grafo a la vez.
- Cada paso produce un pulso de llegada y un trazo sobre las reglas utilizadas durante (220ms). Todas las reglas no deterministas aplicadas se resaltan simultáneamente.
- El mensaje de paso usa una región `aria-live="polite"`. Los pulsos decorativos están ocultos al árbol accesible y no reciben eventos.
- La entrada admite escritura o botones de Σ de (44px). El borrado retira un punto de código Unicode completo y ε vacía la entrada; el teclado respeta el límite existente sin truncar el pegado manual.
- Los cinco modelos comparten los controles de reproducción. «Anterior» y «Siguiente» flanquean el botón central de reproducción y pausa como controles compactos solo de icono que conservan su nombre accesible y descripción emergente.
- «Historial» reúne las explicaciones de todos los pasos calculados en grupos de 50. El paso actual se resalta con `aria-current="step"`. Elegir otro paso pausa la reproducción y restaura la configuración. El resultado, la validación y el motivo de inconclusión permanecen visibles.
- El botón compacto de «Historial» en los autómatas muestra solo el icono sin borde sobre la franja de ejecución, revela un fondo salvia suave al pasar el puntero y va después de la entrada o la cinta, antes del separador de estado o de ramas. Hasta 940px se sitúa a la derecha del resumen del paso.
- «Historial», «Ver fundamento» y «Entender este modelo» abren ventanas sin bloquear el lienzo ni el reproductor. El encabezado permite arrastrarlas o moverlas con las flechas. El contenido se desplaza por separado. Esc devuelve el foco al botón de apertura.
- El ajuste manual de vista dura (240ms); recentrar un estado activo es inmediato. El movimiento reducido interrumpe también un ajuste ya iniciado.
- El inspector entra en (220ms), con escala (0.94 → 1.01 → 1), y sale en (140ms), con escala final (0.97), desde el borde orientado al objeto o botón que lo abre. El cierre retira la interacción y la exposición accesible inmediatamente; el teclado y el movimiento reducido evitan la animación.
- Cambiar el objeto inspeccionado acompaña el contenido con una aparición de (160ms); escribir conserva los campos. Avisos y validación usan (160ms) y un desplazamiento de (3px).
- Pulsar el fondo vacío, incluso al comenzar a arrastrar, produce una onda de puntos terracota de 3px en una cuadrícula de 8px durante 1800ms. Un único canvas transparente queda sobre la retícula y debajo de nodos, reglas y controles. Conserva hasta cuatro ondas en coordenadas de pantalla, sin interceptar eventos ni reaccionar a objetos o controles. La cuadrícula de puntos se rasteriza una vez y cada fotograma actualiza una máscara pequeña de opacidad. Solo se dibuja mientras hay ondas y la resolución se limita a 2×. El movimiento reducido omite y cancela las ondas.
- La reproducción mantiene intervalos de (1400ms), (800ms) o (300ms). El movimiento reducido conserva datos, etiquetas y estados, sin pulsos ni transiciones.

### Gramáticas libres de contexto

La construcción libre empieza en el símbolo inicial sobre un lienzo continuo con retícula, paneo libre, zoom y ajuste a la vista, sin cadena objetivo. Los círculos representan no terminales y los rectángulos redondeados, terminales; el árbol permanece estático y adapta su amplitud conforme avanza la derivación mientras la cámara se desplaza por él. Al elegir una hoja pendiente se muestran sus producciones junto al nodo. Si faltan reglas, «Agregar regla» abre el editor.

Abajo a la izquierda se muestra el nombre de la gramática y arriba a la izquierda flota la forma sentencial actual, que anuncia «Cadena generada» al terminar. Abajo a la derecha se agrupan «Deshacer», «Historial», «Reiniciar árbol», «Editar gramática» y «Compartir y cargar» (con acceso interno a «Ejemplos»). «Probar cadena» abre una prueba independiente con derivaciones por izquierda o derecha y comparación de árboles cuando existen varias soluciones. El árbol manual se conserva al cerrar la prueba.

### Language proof

La comprobación es directa y el fundamento permanece bajo demanda.

- «Constructor» ofrece una sola condición y actualiza la descripción del lenguaje. «Expresión regular» permite escribir o usar el teclado de símbolos y señala los errores junto al fragmento.
- El resultado se muestra junto a los controles en escritorio y debajo en pantallas de hasta 1080px. «Coinciden», «No coinciden» y «Sin concluir» mantienen etiquetas explícitas. «Ver fundamento» reúne la justificación y, al comprobar la equivalencia, la tabla de parejas alcanzables.
- Un contraejemplo muestra la cadena mínima, la aceptación de cada lado y recorridos sincronizados.
- Las configuraciones generales usan identificadores estables y una tabla consultable.
- El trabajo permanece durante la sesión sin alterar los enlaces ni los borradores. Mover o renombrar estados lo conserva. Editar el significado matemático lo invalida. La opción solo aparece en AFD y AFN.

## Do's and Don'ts

### Do:

- **Do** mantener terracota para edición y verde salvia para ejecución.
- **Do** conservar etiquetas, contornos y formas que explican cada estado además de su color.
- **Do** permitir comparar grafo, entrada y configuración con posiciones estables.
- **Do** mantener formularios, definición formal, foco visible y controles táctiles accesibles.
- **Do** adaptar el flujo a una columna y conservar el desplazamiento local de los datos en pantallas pequeñas.
- **Do** respetar movimiento reducido y cancelar las animaciones en curso al cambiar la preferencia.

### Don't:

- **Don't** usar solo color para distinguir selección, actividad o resultados.
- **Don't** sustituir el lienzo funcional por una imagen del grafo.
- **Don't** añadir sombras al lienzo o a la bandeja de simulación.
- **Don't** reducir la notación para encajar todo el contenido en una pantalla.
