import { useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import type { CfgParseNode, CfgDerivationStep } from '../cfg';

interface Props {
  tree: CfgParseNode;
  step: CfgDerivationStep;
  label?: string;
  showFuture?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onInspect?: (id: string) => void;
  children?: ReactNode;
}

interface Vertex {
  node: CfgParseNode;
  x: number;
  y: number;
  future: boolean;
  expanded: boolean;
}

// A leaf takes one column. Parents sit midway between their outermost children.
function layoutTree(root: CfgParseNode, step: CfgDerivationStep, showFuture: boolean) {
  const expanded = new Set(step.expandedNodeIds);
  const vertices: Vertex[] = [];
  const edges: { parent: Vertex; child: Vertex }[] = [];
  let columns = 0;
  let rows = 1;
  function visit(node: CfgParseNode, depth: number, future: boolean): Vertex {
    const vertex = { node, x: 0, y: depth + .5, future, expanded: expanded.has(node.id) };
    vertices.push(vertex);
    rows = Math.max(rows, depth + 1);
    if (node.children.length && (vertex.expanded || showFuture)) {
      const children = node.children.map(child => visit(child, depth + 1, future || !vertex.expanded));
      vertex.x = (children[0].x + children[children.length - 1].x) / 2;
      for (const child of children) edges.push({ parent: vertex, child });
    } else {
      vertex.x = columns++ + .5;
    }
    return vertex;
  }
  visit(root, 0, false);
  return { vertices, edges, columns, rows };
}

export default function CfgTree({ tree, step, label = 'Árbol de derivación', showFuture = false, selectedId, onSelect, onInspect, children }: Props) {
  const { vertices, edges, columns, rows } = useMemo(() => layoutTree(tree, step, showFuture), [tree, step, showFuture]);
  const selected = vertices.find(vertex => vertex.node.id === selectedId);
  const next = vertices.find(vertex => vertex.node.id === step.nextTargetNodeId);
  const frame = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    // Keep scroll local to this tree. The surrounding drawer can contain taller controls.
    const container = frame.current!;
    const reveal = () => {
      if (menu.current) menu.current.style.setProperty('--half-width', `${menu.current.offsetWidth / 2}px`);
      const node = menu.current ?? container.querySelector('[data-next]') ?? container.querySelector('[data-current]');
      if (!node) return;
      const box = container.getBoundingClientRect();
      const target = node.getBoundingClientRect();
      const left = target.left < box.left ? target.left - box.left : Math.max(0, target.right - box.right);
      const top = target.top < box.top ? target.top - box.top : Math.max(0, target.bottom - box.bottom);
      container.scrollBy(left, top);
    };
    const observer = new ResizeObserver(reveal);
    observer.observe(container);
    if (menu.current) observer.observe(menu.current);
    reveal();
    return () => observer.disconnect();
  }, [selectedId, step]);

  return (
    <div
      className="cfg-tree-frame"
      ref={frame}
      role="group"
      aria-label={label}
      onClick={event => {
        if (!(event.target as Element).closest('button, .cfg-rules')) onSelect?.(null);
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && selected && onSelect) {
          frame.current?.querySelector<HTMLButtonElement>('[aria-expanded=true]')?.focus();
          onSelect(null);
        }
      }}
    >
      <div className="cfg-tree-extent" style={{ '--columns': columns, '--rows': rows } as CSSProperties}>
        <div className="cfg-tree-map">
          <svg className="cfg-tree-svg" viewBox={`0 0 ${columns} ${rows}`} preserveAspectRatio="none" aria-hidden="true">
            {edges.map(({ parent, child }) => (
              <line
                key={child.node.id}
                className={child.future ? 'is-future' : parent.node.id === step.expandedNodeId ? 'is-current' : ''}
                x1={parent.x} y1={parent.y} x2={child.x} y2={child.y}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {vertices.map(({ node, x, y, future, expanded }) => {
            const leaf = !node.isTerminal && !expanded && !future;
            const expandable = leaf && onSelect;
            const inspectable = !node.isTerminal && !future && onInspect && !expandable;
            const current = node.id === step.expandedNodeId;
            const common = {
              className: `cfg-tree-node-group ${node.isTerminal ? 'is-terminal' : leaf ? 'is-leaf' : 'is-parent'}${future ? ' is-future' : ''}`,
              style: { left: `${100 * x / columns}%`, top: `${100 * y / rows}%` },
              'data-current': current || undefined,
              'data-next': node.id === step.nextTargetNodeId || undefined,
              'data-node-id': node.id,
            };
            return expandable || inspectable ? (
              <button
                key={node.id}
                {...common}
                aria-label={expandable ? `Elegir regla para ${node.symbol}` : `Ver paso de ${node.symbol}`}
                aria-description={expandable ? `Posición ${step.sentential.findIndex(token => token.nodeId === node.id) + 1}` : undefined}
                aria-expanded={expandable ? node.id === selectedId : undefined}
                aria-controls={expandable && node.id === selectedId ? 'cfg-rules' : undefined}
                onClick={event => {
                  if (expandable) {
                    const opening = selectedId !== node.id;
                    onSelect(opening ? node.id : null);
                    if (opening && event.detail === 0) requestAnimationFrame(() => menu.current?.querySelector('button')?.focus());
                  } else onInspect?.(node.id);
                }}
              >{node.symbol}</button>
            ) : <span key={node.id} {...common}>{node.symbol}</span>;
          })}
        </div>
        {onSelect && !selected && next && step.step <= 1 && (
          <span className="cfg-next-hint">Selecciona {next.node.symbol} para ver sus reglas.</span>
        )}
        {selected && children && (
          <div
            ref={menu} id="cfg-rules" className="cfg-rules"
            role="group" aria-label={`Producciones de ${selected.node.symbol}`}
            style={{ '--dx': selected.x - columns / 2, '--dy': selected.y - rows / 2 } as CSSProperties}
          >
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
