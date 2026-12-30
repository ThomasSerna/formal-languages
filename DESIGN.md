---
name: Autómata
description: Laboratorio para construir autómatas y árboles de derivación, probar cadenas y seguir cada paso.
colors:
  accent: "#233afe"
  accent-hover: "#1829bf"
  accent-wash: "#eef0ff"
  accent-border: "#acb5fb"
  activity: "#233afe"
  activity-ink: "#1829bf"
  activity-wash: "#e4e8ff"
  activity-hover: "#d4daff"
  shell: "#131416"
  ink: "#131416"
  muted: "#565961"
  border: "#dedfe3"
  control-border: "#93969f"
  paper: "#ffffff"
  ground: "#f8f8f5"
  canvas-dot: "#d4d5d9"
  floating-surface: "#fffffff0"
  floating-border: "#c9cbd2"
  accepted: "#1829bf"
  rejected: "#b12c40"
  inconclusive: "#805310"
  nav-surface: "#fffffff0"
  nav-text: "#565961"
  nav-selected: "#1829bf"
typography:
  headline:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.01em"
  title:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 650
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.3
  notation:
    fontFamily: "'IBM Plex Mono', Consolas, 'Liberation Mono', monospace"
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

La portada usa una ilustración WebP en dos resoluciones. El grafo interactivo y los pictogramas se construyen con SVG y HTML. `public/fonts/README.md` documenta las fuentes y licencias.

**Key Characteristics:**

- Superficies neutras, bordes discretos y navegación flotante.
- Azul ultramar para las acciones, la selección y la actividad del modelo.
- Inter en la interfaz, IBM Plex Mono en datos y STIX Two Text en cursiva matemática.
- Burbujas contextuales junto a estados y reglas, dentro del lienzo en todos los tamaños.
- Lienzo prioritario y herramientas en una bandeja inferior plegable, sin pie adicional.

## Colors

La portada y el laboratorio comparten fondo neutro (`#f8f8f5`), papel blanco, tinta (`#131416`) y un único acento azul ultramar (`#233afe`).

- El azul identifica acciones principales, enlaces, foco y selección. La navegación flota sobre blanco translúcido y destaca el modelo actual con texto azul oscuro sobre azul claro.
- El relleno azul claro señala la actividad del modelo. Un anillo exterior de 4px distingue los estados que están activos y seleccionados a la vez.
- Cada resultado incluye texto. La aceptación usa azul oscuro, el rechazo usa rojo y los resultados inconclusos usan ocre. El rojo también identifica errores y acciones de eliminación.
- La tinta secundaria distingue ayudas y metadatos. Los bordes son tenues entre zonas y más firmes en campos y botones.

## Typography

- Inter variable (100–900) se usa para la marca, los títulos, los controles y el cuerpo de texto. El título «Lenguajes formales» ocupa dos líneas de interlineado compacto.
- IBM Plex Mono (500) distingue cadenas, reglas, fórmulas y datos de ejecución. Las alternativas son Consolas y Liberation Mono.
- STIX Two Text en cursiva (400–700) se reserva para los nombres de estados y los símbolos matemáticos. Georgia y Cambria Math sirven de respaldo.

### Hierarchy

- El nombre del autómata aparece en el borde inferior izquierdo del lienzo, en 12px y truncado a una línea cuando falta espacio.
- **Title:** secciones de lectura. El inspector usa (18px); la simulación se identifica desde la barra inferior sin repetir un título.
- **Body:** texto general. Ayudas y metadatos usan (12–14px); la explicación del paso usa (15px), interlineado (1.4) y máximo (75ch).
- **Label:** botones y campos. Los botones usan el interlineado del token; las etiquetas de formulario heredan (1.5).
- **Notation:** reglas del grafo. La entrada usa (16px), los símbolos (17px), la cinta (18px) y el estado actual (19px).
- **State:** cursiva matemática en nodos; los sufijos numéricos bajan a subíndices de (0.65em).

La procedencia y cobertura de las fuentes se detallan en `public/fonts/README.md`. Los operadores ausentes en las fuentes locales requieren los respaldos del sistema.

## Layout

La cabecera muestra solo el símbolo de Autómata en azul, compartido con el favicon. «Abrir laboratorio» ofrece el acceso general y «Referencias» abre los materiales del curso y la bibliografía en un diálogo. Ambos botones llevan un contorno ovalado.

La portada combina el título con una figura abstracta azul que enlaza dos estados. El espacio que libera la cabecera compacta se reparte por igual encima y debajo de la introducción.

Cada modelo tiene una tecla plana con pictograma, abreviatura y nombre. Al pasar el puntero, la cara de la tecla se desplaza 5 px hacia arriba y 5 px hacia la derecha para revelar un relieve azul. Al pulsar se hunde ligeramente. El área de interacción permanece fija. Con el teclado o la preferencia de movimiento reducido, la tecla se resalta sin desplazarse. En pantallas estrechas las teclas se apilan en una columna.

La escena de edición ocupa todo el ancho y `100dvh`, con un mínimo de 480px para ventanas muy bajas. La navegación flota sobre el lienzo junto con los controles de zoom y ajuste arriba a la derecha. Los controles de edición y «Compartir y cargar» se agrupan abajo a la derecha en todos los modelos; en gramáticas, el título permanece abajo a la izquierda y la cadena derivada flota arriba a la izquierda.

El lienzo flexible ocupa el espacio restante sin una columna lateral. Las propiedades flotan en burbujas no modales de (280px) para estados y (320px) para transiciones y configuración, limitadas al ancho del lienzo menos (24px). Se separan (12px) del objeto y de los bordes, cambian de lado cuando falta espacio y se reposicionan al desplazar, ampliar o mover objetos. En pantallas estrechas pueden situarse arriba o abajo del objeto; su cuerpo se desplaza si falta altura.

La bandeja inferior comienza cerrada. Sus botones miden al menos 44px de alto. «Probar cadena», «Comprobar lenguaje» y «Definición formal» abren un panel a la vez. «Probar cadena» muestra el número de detalles de validación si los hay. «Comprobar lenguaje» aparece solo en AFD y AFN. En los cinco modelos, el icono de libro abre «Entender este modelo» en una ventana independiente y conserva su nombre accesible. En GLC, los botones se agrupan a la derecha.

El contenido tiene desplazamiento propio y mantiene una altura uniforme entre todos los paneles inferiores («Probar cadena», «Comprobar lenguaje» y «Definición formal») y todos los modelos (autómatas y gramáticas), tomando como base la altura de «Comprobar lenguaje»: `min(40dvh, 200px)` en escritorio, `min(40dvh, 298px)` hasta 1080px y `min(40dvh, 348px)` hasta 730px. Cambiar de panel conserva el centro y el zoom del grafo, la entrada, el cálculo, el historial, la rama seleccionada y la comprobación del lenguaje. Salir de la simulación pausa la reproducción. El enlace de salto abre la simulación y enfoca la entrada.

- Hasta 1070px, la bandeja abrevia las etiquetas a «Probar», «Comprobar» y «Definición» y conserva los nombres accesibles completos. Hasta 850px, la leyenda del grafo queda sobre los botones.
- Hasta 600px, los controles de edición del grafo comparten una fila y el libro es el único icono de la bandeja.
- La entrada, el teclado de símbolos y la cinta tienen desplazamiento horizontal local. El selector de ramas está limitado a 260px. Hasta 940px, la cadena ocupa una fila y las ramas y la pila comparten la siguiente. La pila muestra el tope arriba y admite desplazamiento vertical hasta 184px. El resaltado de entrada sigue la rama seleccionada. Turing muestra la cinta sin duplicar la entrada inicial.

## Elevation & Depth

El lienzo y la bandeja permanecen planos. La navegación, los controles flotantes y las burbujas usan sombras suaves para separarse de la superficie de trabajo.

### Shadow Vocabulary

- El menú Compartir y cargar usa `0 8px 26px #1314162b`.
- La burbuja contextual usa `0 6px 28px #13141626`, con contorno tenue de 1px y radio de 12px.

**The Continuous Surface Rule.** El lienzo conserva todo su ancho; la elevación se reserva para los controles flotantes.

## Shapes

Los controles generales tienen esquinas de 9px y las burbujas del grafo, de 12px. La navegación y los controles flotantes de edición tienen extremos redondos.

Los estados son círculos de (60px) con borde de (2px). La aceptación añade un segundo círculo interior; una flecha exterior indica inicio. Las transiciones conservan dirección, curvas recíprocas y autolazos. Estas formas expresan propiedades del modelo.

## Components

### Buttons

Controles con texto explícito y jerarquía contenida.

- Las acciones principales como «Reproducir» y «Comprobar» usan blanco sobre azul. Los controles flotantes del lienzo tienen fondo blanco translúcido.
- **Neutral:** papel, tinta y borde de control; altura mínima general de (40px).
- **Text:** fondo y borde transparentes para acciones auxiliares. El peligro se comunica en rojo (con texto o con el símbolo de borrado y nombre accesible) y revela un fondo y borde rosados suaves al pasar el puntero.
- El foco visible general usa un contorno de 3px y una separación de 3px. Los controles inactivos cambian texto, fondo, borde y cursor.
- **Motion:** fondo y borde cambian en (140ms). La preferencia de movimiento reducido elimina la transición.

### Inputs / Fields

- Los campos miden al menos 42px y usan cursor y borde de foco azules. Los errores tienen borde rojo, mensaje asociado y `aria-invalid`.
- La cadena combina un campo monoespaciado, «Borrar último símbolo» y «Usar ε» dentro de un mismo contorno.
- Los formularios ofrecen una alternativa a mover o conectar objetos directamente en el grafo.

### Navigation

- La barra flotante reúne el enlace «Inicio» y los cinco modelos. El enlace muestra solo el ícono de una casa y conserva su nombre accesible. AFD, AFN, Pila, Turing y GLC tienen una descripción adicional para lectores de pantalla.
- Entre la portada y el laboratorio, una cortina gris asciende y cubre la vista actual en 440 ms. Tras 40 ms de cobertura completa, sigue subiendo durante otros 440 ms para descubrir la nueva vista. Ambas páginas se mantienen fijas. La navegación con teclado, la preferencia de movimiento reducido y los navegadores sin View Transitions permiten el cambio inmediato.
- La selección usa `aria-current` y un fondo azul claro que se desplaza entre las cinco columnas en 200ms. La preferencia de movimiento reducido elimina la transición.
- Compartir y cargar agrupa «Compartir o cargar enlace», «Ejemplos» y «Crear desde cero». En una copia compartida también permite guardarla como borrador o cerrarla. Las acciones tienen una altura mínima de 44px. Escape cierra el menú o la ventana y devuelve el foco al control de origen.

### Chips / symbols

Unidades estables de notación.

- Los estados de ejecución tienen fondo azul claro, texto azul oscuro y borde azul.
- El símbolo actual lleva borde azul y una línea inferior más gruesa. Los símbolos ya leídos pierden el borde y pasan a tinta secundaria.
- Las celdas de cinta conservan índices; el cabezal añade una etiqueta textual.
- La pila muestra un bloque por símbolo, del tope al fondo, con una marca «Tope» además del borde de actividad. Sigue la rama y el paso inspeccionados; al cambiar de configuración vuelve al tope. Las pilas vacías y la ausencia de configuración tienen mensajes distintos.
- Los bloques nuevos de la pila aparecen desde arriba durante (220ms); la marca del tope acompaña cada paso. La preferencia de movimiento reducido elimina ambas animaciones.
- Los cambios de celda usan (160ms); los valores de configuración aparecen en (220ms), sin retrasar la actualización de datos.

### Cards / Containers

Referencias claras, con borde y sin sombra.

- La demostración, la definición formal y la explicación del modelo usan la misma barra de apertura que la simulación, con regiones etiquetadas y contenido oculto conservado en el DOM.
- Avisos y validación mantienen texto y acciones explícitos; los avisos flotantes conservan separación bajo la barra superior y los controles de vista en todos los anchos, y los errores del modelo están en la bandeja de simulación.
- El inspector preserva campos estables al escribir y redimensionar, sin ayudas ni definición repetidas. Los roles del estado usan botones con icono, etiqueta y `aria-pressed`; al editar una transición, «Guardar transición», «Cancelar» y el botón de borrado comparten un mismo renglón.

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
- El botón compacto de «Historial» en los autómatas muestra solo el icono sin borde sobre la franja de ejecución, revela un fondo azul claro al pasar el puntero y va después de la entrada o la cinta, antes del separador de estado o de ramas. Hasta 940px se sitúa a la derecha del resumen del paso.
- «Historial» y «Entender este modelo» abren ventanas sin bloquear el lienzo ni el reproductor. El encabezado permite arrastrarlas o moverlas con las flechas. El contenido se desplaza por separado. Esc devuelve el foco al botón de apertura.
- El ajuste manual de vista dura (240ms); recentrar un estado activo es inmediato. El movimiento reducido interrumpe también un ajuste ya iniciado.
- El inspector entra en (220ms), con escala (0.94 → 1.01 → 1), y sale en (140ms), con escala final (0.97), desde el borde orientado al objeto o botón que lo abre. El cierre retira la interacción y la exposición accesible inmediatamente; el teclado y el movimiento reducido evitan la animación.
- Cambiar el objeto inspeccionado acompaña el contenido con una aparición de (160ms); escribir conserva los campos. Avisos y validación usan (160ms) y un desplazamiento de (3px).
- Pulsar el fondo vacío, incluso al comenzar a arrastrar, produce una onda de puntos azules de 3px en una cuadrícula de 8px durante 1800ms. Un único canvas transparente queda sobre la retícula y debajo de nodos, reglas y controles. Conserva hasta cuatro ondas en coordenadas de pantalla, sin interceptar eventos ni reaccionar a objetos o controles. La cuadrícula de puntos se rasteriza una vez y cada fotograma actualiza una máscara pequeña de opacidad. Solo se dibuja mientras hay ondas y la resolución se limita a 2×. El movimiento reducido omite y cancela las ondas.
- La reproducción mantiene intervalos de (1400ms), (800ms) o (300ms). El movimiento reducido conserva datos, etiquetas y estados, sin pulsos ni transiciones.

### Gramáticas libres de contexto

La construcción libre empieza en el símbolo inicial sobre un lienzo continuo con retícula, paneo libre, zoom y ajuste a la vista, sin cadena objetivo. Los círculos representan no terminales y los rectángulos redondeados, terminales; el árbol permanece estático y adapta su amplitud conforme avanza la derivación mientras la cámara se desplaza por él. Al elegir una hoja pendiente se muestran sus producciones junto al nodo. Si faltan reglas, «Agregar regla» abre el editor.

Abajo a la izquierda se muestra el nombre de la gramática y arriba a la izquierda flota la forma sentencial actual, que anuncia «Cadena generada» al terminar. En la construcción libre, abajo a la derecha se agrupan «Deshacer», «Historial», «Reiniciar árbol», «Editar gramática» y «Compartir y cargar» (con acceso interno a «Ejemplos»).

«Probar cadena» reemplaza la derivación manual en el lienzo principal. La bandeja comparte con los autómatas la entrada, los botones de símbolos, la reproducción y la franja de resultados. Allí se elige el orden de derivación y se puede mostrar el árbol completo. «Historial» reúne las formas sentenciales y las producciones. Elegir un paso pausa la reproducción y actualiza el lienzo. Si hay varias soluciones, se puede elegir otro árbol o abrir la comparación. Al cerrar la bandeja se conserva el paso visible para continuar la construcción libre.

### Language proof

La comprobación es directa y mantiene una altura uniforme entre modos.

- «Constructor» ofrece una sola condición y muestra directamente la notación formal del lenguaje. «Expresión regular» permite escribir o usar el teclado de símbolos, acompaña una leyenda breve de los operadores y señala los errores junto al fragmento.
- Al situar el puntero o el foco de teclado sobre cada operador de la leyenda se abre un mensaje emergente breve con su uso, un ejemplo y su significado, que desaparece al retirar el puntero o el foco.
- «Constructor» y «Expresión regular» comparten la misma altura de tarjeta y el mismo tamaño en el panel lateral de análisis (junto a los controles en escritorio, con ancho contenido de hasta 440px, y debajo en pantallas de hasta 1080px). «Coinciden», «No coinciden» y «Sin concluir» mantienen etiquetas explícitas.
- Un contraejemplo muestra la cadena mínima, la aceptación de cada lado y recorridos sincronizados.
- El trabajo permanece durante la sesión sin alterar los enlaces ni los borradores. Mover o renombrar estados lo conserva. Editar el significado matemático lo invalida. La opción solo aparece en AFD y AFN.

## Do's and Don'ts

### Do:

- **Do** distinguir la actividad con relleno azul claro y la selección simultánea con un anillo.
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
