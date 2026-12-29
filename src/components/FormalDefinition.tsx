import type { Machine } from '../domain';
import { formatRhs, groupProductionsByLeft } from '../cfg';
import { ruleLabel, stateName, transitionEquations, tuple } from '../format';

interface Props {
  machine: Machine;
  onSelectState?: (id: string) => void;
  onSelectTransition?: (id: string) => void;
  compact?: boolean;
}

const setNotation = (values: string[]) => values.length ? `{${values.join(', ')}}` : '∅';

export default function FormalDefinition({ machine, onSelectState, onSelectTransition, compact = false }: Props) {
  if (machine.kind === 'cfg') {
    const groups = groupProductionsByLeft(machine.nonterminals, machine.productions);
    return <section className={`formal-definition${compact ? ' formal-definition--compact' : ''}`} aria-label="Definición formal de la gramática">
      <p className="formula">{tuple(machine)}</p>
      <dl className="formal-components">
        <div><dt>N</dt><dd><code>{setNotation(machine.nonterminals)}</code></dd></div>
        <div><dt>Σ</dt><dd><code>{setNotation(machine.alphabet)}</code></dd></div>
        <div><dt>S</dt><dd><code>{machine.startSymbol || 'sin definir'}</code></dd></div>
      </dl>
      {!compact && <div className="transition-functions">
        <h3>Conjunto de producciones · P</h3>
        <p className="transition-domain"><code>P ⊆ N × (N ∪ Σ)*</code></p>
        {groups.length ? <ul>{groups.map(group => <li className="transition-function" key={group.left}>
          <code className="transition-function__equation">{`${group.left} → ${group.productions.map(prod => formatRhs(prod.right)).join(' | ')}`}</code>
        </li>)}</ul> : <p className="field-hint">Todavía no hay producciones definidas en P.</p>}
      </div>}
      {compact && <p className="transition-domain"><code>P ⊆ N × (N ∪ Σ)*</code></p>}
    </section>;
  }
  const names = (ids: string[]) => ids.map(id => stateName(machine, id));
  const symbol = machine.kind === 'nfa' ? 'Δ' : 'δ';
  const signature = machine.kind === 'dfa' ? 'δ: Q × Σ → Q'
    : machine.kind === 'nfa' ? 'Δ: Q × (Σ ∪ {ε}) → 2^Q'
      : machine.kind === 'pda' ? 'δ ⊆ (Q × (Σ ∪ {ε}) × Γ) × (Q × Γ*)'
        : 'δ: Q × Γ → Q × Γ × {L, R}';
  return <section className={`formal-definition${compact ? ' formal-definition--compact' : ''}`} aria-label="Definición formal del autómata">
    <p className="formula">{tuple(machine)}</p>
    <dl className="formal-components">
      <div><dt>Q</dt><dd className="formal-states">{machine.states.length ? <>{'{'}{machine.states.map((state, index) => <span key={state.id}>{index > 0 && ', '}{onSelectState ? <button className="text-button" aria-label={`Editar estado ${state.name}`} onClick={() => onSelectState(state.id)}>{state.name || 'sin nombre'}</button> : state.name || 'sin nombre'}</span>)}{'}'}</> : '∅'}</dd></div>
      <div><dt>Σ</dt><dd><code>{setNotation(machine.alphabet)}</code></dd></div>
      <div><dt>{machine.kind === 'nfa' ? 'S' : 's'}</dt><dd><code>{machine.kind === 'nfa' ? setNotation(names(machine.initialStateIds)) : names(machine.initialStateIds).join(', ') || 'sin definir'}</code></dd></div>
      {machine.kind !== 'tm' && <div><dt>F</dt><dd><code>{setNotation(names(machine.acceptingStateIds))}</code></dd></div>}
      {(machine.kind === 'pda' || machine.kind === 'tm') && <div><dt>Γ</dt><dd><code>{setNotation(machine.kind === 'pda' ? machine.stackAlphabet : machine.tapeAlphabet)}</code></dd></div>}
      {machine.kind === 'pda' && <div><dt>⊥</dt><dd><code>{machine.initialStackSymbol || 'sin definir'}</code></dd></div>}
      {machine.kind === 'tm' && <>
        <div><dt>⊢ / ␣</dt><dd><code>{machine.leftMarker} / {machine.blankSymbol}</code></dd></div>
        <div><dt>t</dt><dd><code>{names(machine.acceptingStateIds).join(', ') || 'sin definir'}</code></dd></div>
        <div><dt>r</dt><dd><code>{machine.rejectStateId ? stateName(machine, machine.rejectStateId) : 'sin definir'}</code></dd></div>
      </>}
    </dl>
    {!compact && <div className="transition-functions">
      <h3>Función de transición · {symbol}</h3>
      <p className="transition-domain"><code>{signature}</code></p>
      {machine.kind === 'pda' && <p className="field-hint">Vista funcional equivalente a la relación δ: cada terna devuelve un conjunto finito de pares (estado, reemplazo). El primer símbolo del reemplazo queda en el tope.</p>}
      {machine.transitions.length ? <ul>{transitionEquations(machine).map(equation => <li className="transition-function" key={equation.key}>
        <code className="transition-function__equation">{equation.expression}</code>
        {onSelectTransition && <div className="transition-function__actions">{equation.transitions.map((rule, index) => <button className="text-button" key={rule.id} aria-label={`Editar transición ${stateName(machine, rule.from)} ${ruleLabel(rule)} ${stateName(machine, rule.to)}`} onClick={() => onSelectTransition(rule.id)}>{equation.transitions.length > 1 ? `Editar regla ${index + 1}` : 'Editar'}</button>)}</div>}
      </li>)}</ul> : <p className="field-hint">Todavía no hay transiciones. Agrega una conexión desde el grafo.</p>}
    </div>}
    {compact && <p className="transition-domain"><code>{signature}</code></p>}
  </section>;
}
