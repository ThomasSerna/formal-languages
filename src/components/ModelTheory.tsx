import type { MachineKind } from '../domain';
import { MODEL_NAMES } from '../format';
import FloatingPanel from './FloatingPanel';

const explanations: Record<MachineKind, string[]> = {
  dfa: [
    'Tiene exactamente una transición por cada par estado–símbolo. Un estado final solo acepta cuando ya no queda entrada.',
    'Se puede guardar un borrador incompleto. Para ejecutarlo, δ debe estar definida en todo Q × Σ.',
  ],
  nfa: [
    'Mantiene un conjunto de estados posibles, comenzando por S. Cada símbolo actualiza ese conjunto.',
    'La clausura ε añade todos los estados alcanzables sin consumir entrada, incluso al inicio y al final. Se acepta si algún estado activo pertenece a F al terminar la cadena.',
  ],
  pda: [
    'La configuración incluye estado, entrada pendiente y contenido de la pila. Una transición retira el tope A y lo reemplaza por una palabra γ de Γ*. El extremo izquierdo de γ queda arriba.',
    'ε permite no leer entrada o retirar sin reemplazar. En ambos casos se comprueba el tope. Se acepta por estado final con la entrada consumida, aunque la pila no esté vacía.',
  ],
  tm: [
    'Tiene una cinta infinita hacia la derecha. La configuración inicial pone el cabezal sobre el marcador ⊢ y la entrada a su derecha. Las otras celdas contienen blanco ␣.',
    'Una regla lee, escribe, mueve L o R y cambia de estado. El marcador nunca se sobrescribe ni se cruza. Alcanzar t acepta y alcanzar r rechaza. Una ejecución puede no terminar.',
  ],
  cfg: [
    'En G = (N, Σ, P, S), los no terminales N y los terminales Σ forman conjuntos finitos disjuntos. S ∈ N es el símbolo inicial y P ⊆ N × (N ∪ Σ)* es el conjunto finito de producciones.',
    'La regla A → α permite el paso β A γ → β α γ. El lenguaje generado es L(G) = {x ∈ Σ* | S →* x}.',
    'La derivación por la izquierda (→_L) expande el primer no terminal. Por la derecha (→_R) expande el último.',
    'Las hojas terminales, de izquierda a derecha, forman la frontera del árbol. La gramática es ambigua si una cadena tiene dos o más árboles de derivación distintos.',
  ],
};

export default function ModelTheory({ kind }: { kind: MachineKind }) {
  const [intro, ...details] = explanations[kind];
  return (
    <FloatingPanel
      id="theory" title="Entender este modelo" closeLabel="Cerrar ayuda"
      iconOnly triggerClassName="dock-icon-only"
      icon="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"
    >
      <div className="theory" key={kind}>
        <p><strong>{MODEL_NAMES[kind]}.</strong> {intro}</p>
        {details.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        <p>ε es la cadena vacía y ∅ es un conjunto sin elementos.{kind !== 'cfg' && ' Un resultado inconcluso indica que la simulación alcanzó un límite de recursos, y no demuestra rechazo.'}</p>
      </div>
    </FloatingPanel>
  );
}
