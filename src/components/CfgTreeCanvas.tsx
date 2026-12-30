import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Background,
  BackgroundVariant,
  ControlButton,
  Controls,
  ReactFlow,
  ViewportPortal,
  getViewportForBounds,
  useStore,
  type AriaLabelConfig,
  type Edge,
  type Node,
  type ReactFlowInstance,
  type Viewport,
} from '@xyflow/react';
import type { CfgDerivationStep, CfgParseNode } from '../cfg';
import CanvasRipples, { type CanvasRipple } from './CanvasRipples';
import { layoutTree, treeEdgePath, type TreeLayout } from './CfgTree';

interface CfgTreeCanvasProps {
  tree: CfgParseNode;
  step: CfgDerivationStep;
  resetKey: string;
  label?: string;
  showFuture?: boolean;
  selectedId: string | null;
  onSelect?: (id: string | null) => void;
  onInspect?: (id: string) => void;
  children?: ReactNode;
}

const EMPTY_NODES: Node[] = [];
const EMPTY_EDGES: Edge[] = [];
const NODE_SIZE = 52;
const NODE_RADIUS = NODE_SIZE / 2;
const COLUMN_GAP = 72;
const LEVEL_GAP = 94;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2;

const ariaLabels: Partial<AriaLabelConfig> = {
  'controls.ariaLabel': 'Controles del árbol de derivación',
  'controls.zoomIn.ariaLabel': 'Acercar el árbol',
  'controls.zoomOut.ariaLabel': 'Alejar el árbol',
  'controls.fitView.ariaLabel': 'Ajustar todo el árbol a la vista',
  'controls.interactive.ariaLabel': 'Alternar la interacción con el árbol',
};

function measureSafeInsets(container: HTMLElement | null) {
  if (!container) return { top: 68, bottom: 90, side: 16 };
  const box = container.getBoundingClientRect();
  const workspace = container.closest('.workspace');
  const navbar = workspace?.querySelector<HTMLElement>('.liquid-navbar-shell')?.getBoundingClientRect();
  const yieldBar = workspace?.querySelector<HTMLElement>('.cfg-yield-bar')?.getBoundingClientRect();
  const bottomBar = workspace?.querySelector<HTMLElement>('.cfg-bottom-bar')?.getBoundingClientRect();
  const topObstacleBottom = Math.max(navbar?.bottom ?? 0, yieldBar?.bottom ?? 0);
  const top = topObstacleBottom > 0 ? Math.max(56, Math.ceil(topObstacleBottom - box.top + 12)) : 68;
  const bottom = bottomBar && bottomBar.height > 0
    ? Math.max(72, Math.ceil(box.bottom - bottomBar.top + 14))
    : 90;
  return { top, bottom, side: 16 };
}

function measureBottomClearanceForSpan(container: HTMLElement, spanLeft: number, spanRight: number): number {
  const box = container.getBoundingClientRect();
  const workspace = container.closest('.workspace');
  const obstacles = workspace?.querySelectorAll<HTMLElement>('.cfg-toolbar, .cfg-history-group, .cfg-grammar-group');
  let clearance = 12;
  if (!obstacles) return clearance;
  for (const obstacle of obstacles) {
    const rect = obstacle.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    const relLeft = rect.left - box.left;
    const relRight = rect.right - box.left;
    if (spanRight > relLeft && spanLeft < relRight) {
      clearance = Math.max(clearance, Math.ceil(box.bottom - rect.top + 8));
    }
  }
  return clearance;
}

function computeInitialViewport(container: HTMLElement | null, width: number, height: number, fullTree?: TreeLayout): Viewport {
  const insets = measureSafeInsets(container);
  const usableHeight = Math.max(120, height - insets.top - insets.bottom);
  if (fullTree) {
    // Reserve room for the whole derivation without shrinking deep trees beyond legibility.
    const span = 2 * Math.max(-fullTree.minX, fullTree.maxX);
    const zoom = Math.max(0.7, Math.min(1, (width - 2 * insets.side) / span, (usableHeight - 28) / fullTree.height));
    const headroom = Math.max(12, (usableHeight - fullTree.height * zoom) / 2);
    return { x: width / 2, y: insets.top + headroom + NODE_RADIUS * zoom, zoom };
  }
  const zoom = height < 420 ? 0.9 : 1;
  const rootScreenY = insets.top + Math.max(46, Math.min(140, (usableHeight - 76) * 0.42));
  return {
    x: width / 2,
    y: rootScreenY,
    zoom,
  };
}

function ViewportPortalReady({ onReady }: { onReady: () => void }) {
  const ready = useStore(state => Boolean(state.domNode && state.panZoom));
  useLayoutEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);
  return null;
}

export default function CfgTreeCanvas({
  tree,
  step,
  resetKey,
  label = 'Árbol de derivación',
  showFuture = false,
  selectedId,
  onSelect,
  onInspect,
  children,
}: CfgTreeCanvasProps) {
  const layout = useMemo(
    () => layoutTree(tree, step, showFuture, COLUMN_GAP, LEVEL_GAP, NODE_SIZE),
    [tree, step, showFuture],
  );
  const selected = layout.vertices.find(vertex => vertex.node.id === selectedId);
  const next = layout.vertices.find(vertex => vertex.node.id === step.nextTargetNodeId);
  const currentVertex = layout.vertices.find(vertex => vertex.node.id === step.expandedNodeId);

  const [instance, setInstance] = useState<ReactFlowInstance | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const initialViewportRef = useRef<Viewport | null>(null);
  const viewportRef = useRef<Viewport>({ x: 0, y: 0, zoom: 1 });
  const resetKeyRef = useRef(resetKey);
  resetKeyRef.current = resetKey;
  const previousCanvasRef = useRef<{ width: number; height: number; resetKey: string } | null>(null);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const dragSuppressClickRef = useRef(false);
  const rippleSequence = useRef(0);

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [initialViewport, setInitialViewport] = useState<Viewport | null>(null);
  const [portalReady, setPortalReady] = useState(false);
  const markPortalReady = useCallback(() => setPortalReady(true), []);
  const [ripples, setRipples] = useState<CanvasRipple[]>([]);
  const expireRipples = useCallback(
    (ids: number[]) => setRipples(current => current.filter(ripple => !ids.includes(ripple.id))),
    [],
  );

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clearRipples = () => { if (preference.matches) setRipples([]); };
    preference.addEventListener('change', clearRipples);
    return () => preference.removeEventListener('change', clearRipples);
  }, []);

  useEffect(() => {
    if (!instance) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stopViewportMotion = () => {
      if (preference.matches) void instance.setViewport(instance.getViewport(), { duration: 0 });
    };
    preference.addEventListener('change', stopViewportMotion);
    return () => preference.removeEventListener('change', stopViewportMotion);
  }, [instance]);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = (width: number, height: number) => {
      if (!width || !height) return;
      setCanvasSize(prev => prev.width === width && prev.height === height ? prev : { width, height });
      if (!initialViewportRef.current) {
        const vp = computeInitialViewport(el, width, height);
        initialViewportRef.current = vp;
        viewportRef.current = vp;
        previousCanvasRef.current = { width, height, resetKey: resetKeyRef.current };
        setInitialViewport(vp);
      }
    };
    const rect = el.getBoundingClientRect();
    measure(rect.width, rect.height);
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      measure(width, height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const positionOverlays = useCallback((vp?: Viewport) => {
    const container = containerRef.current;
    if (!container) return;
    const activeViewport = vp ?? instance?.getViewport() ?? viewportRef.current;
    viewportRef.current = activeViewport;
    const box = container.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const insets = measureSafeInsets(container);
    const margin = 12;

    if (menuRef.current && selected) {
      const menuEl = menuRef.current;
      const sx = selected.wx * activeViewport.zoom + activeViewport.x;
      const sy = selected.wy * activeViewport.zoom + activeViewport.y;
      const radiusScreen = NODE_RADIUS * activeViewport.zoom;
      const menuW = menuEl.offsetWidth;
      const menuH = menuEl.offsetHeight;
      const left = Math.max(margin, Math.min(sx - menuW / 2, Math.max(margin, box.width - menuW - margin)));
      const localBottomClearance = measureBottomClearanceForSpan(container, left, left + menuW);
      const belowTop = sy + radiusScreen + 10;
      const aboveTop = sy - radiusScreen - 10 - menuH;
      const maxTop = Math.max(insets.top, box.height - localBottomClearance - menuH);
      let top: number;
      let originY = '0%';
      if (belowTop + menuH <= box.height - localBottomClearance) {
        top = Math.max(insets.top, belowTop);
        originY = '0%';
      } else if (aboveTop >= insets.top) {
        top = Math.min(maxTop, aboveTop);
        originY = '100%';
      } else {
        top = Math.max(insets.top, Math.min(belowTop, maxTop));
        originY = '0%';
      }
      const originX = Math.max(12, Math.min(menuW - 12, sx - left));
      menuEl.style.left = `${left}px`;
      menuEl.style.top = `${top}px`;
      menuEl.style.setProperty('--rules-origin', `${originX}px ${originY}`);
    }

    if (hintRef.current && next && !selected) {
      const hintEl = hintRef.current;
      const sx = next.wx * activeViewport.zoom + activeViewport.x;
      const sy = next.wy * activeViewport.zoom + activeViewport.y;
      const radiusScreen = NODE_RADIUS * activeViewport.zoom;
      const hintW = hintEl.offsetWidth;
      const hintH = hintEl.offsetHeight;
      const left = Math.max(margin, Math.min(sx - hintW / 2, Math.max(margin, box.width - hintW - margin)));
      const maxTop = Math.max(insets.top, box.height - insets.bottom - hintH);
      const top = Math.max(insets.top, Math.min(sy + radiusScreen + 14, maxTop));
      hintEl.style.left = `${left}px`;
      hintEl.style.top = `${top}px`;
    }
  }, [instance, selected, next]);

  const positionOverlaysRef = useRef(positionOverlays);
  positionOverlaysRef.current = positionOverlays;
  const targetRef = useRef<{ selected: typeof selected; next: typeof next; current: typeof currentVertex }>({
    selected,
    next,
    current: currentVertex,
  });
  targetRef.current = { selected, next, current: currentVertex };

  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  // Reframe synchronously on reset and preserve viewport center on resize (e.g. drawer open/close).
  useLayoutEffect(() => {
    if (!instance || !canvasSize.width || !canvasSize.height) return;
    const previous = previousCanvasRef.current;
    if (
      previous &&
      previous.resetKey === resetKey &&
      previous.width === canvasSize.width &&
      previous.height === canvasSize.height
    ) {
      return;
    }
    // Opening the dock can shrink the canvas before ResizeObserver has reported its new size.
    if (previous?.resetKey !== resetKey && containerRef.current) {
      const { width, height } = containerRef.current.getBoundingClientRect();
      if (width && height && (width !== canvasSize.width || height !== canvasSize.height)) {
        setCanvasSize({ width, height });
        return;
      }
    }
    previousCanvasRef.current = { ...canvasSize, resetKey };
    const insets = measureSafeInsets(containerRef.current);
    if (previous && previous.resetKey === resetKey) {
      const vp = instance.getViewport();
      let nextY = vp.y + (canvasSize.height - previous.height) / 2;
      const currentLayout = layoutRef.current;
      const prevTopScreen = currentLayout.minY * vp.zoom + vp.y;
      const nextTopScreen = currentLayout.minY * vp.zoom + nextY;
      if (prevTopScreen >= insets.top - 4 && nextTopScreen < insets.top + 4) {
        const minSafeY = insets.top + 8 - currentLayout.minY * vp.zoom;
        const maxSafeY = canvasSize.height - 20 - currentLayout.maxY * vp.zoom;
        nextY = Math.min(minSafeY, Math.max(nextY, maxSafeY));
      }
      const nextViewport = {
        ...vp,
        x: vp.x + (canvasSize.width - previous.width) / 2,
        y: nextY,
      };
      viewportRef.current = nextViewport;
      void instance.setViewport(nextViewport, { duration: 0 });
      positionOverlaysRef.current(nextViewport);
      return;
    }
    const fullTree = onSelect ? undefined : layoutTree(tree, step, true);
    const nextViewport = computeInitialViewport(containerRef.current, canvasSize.width, canvasSize.height, fullTree);
    viewportRef.current = nextViewport;
    void instance.setViewport(nextViewport, { duration: 0 });
    positionOverlaysRef.current(nextViewport);
  }, [instance, canvasSize, resetKey]);

  // Gently pan ONLY when the focused/selected target falls outside the visible safe frame; never change zoom.
  useEffect(() => {
    const size = canvasSize;
    if (!instance || !size.width || !size.height) return;
    if (!previousCanvasRef.current || previousCanvasRef.current.resetKey !== resetKey) return;
    const { selected: sel, next: nxt, current: cur } = targetRef.current;
    const target = sel ?? nxt ?? cur;
    if (!target) return;
    const frame = requestAnimationFrame(() => {
      const vp = instance.getViewport();
      const insets = measureSafeInsets(containerRef.current);
      const sx = target.wx * vp.zoom + vp.x;
      const sy = target.wy * vp.zoom + vp.y;
      const radiusScreen = NODE_RADIUS * vp.zoom;
      const minX = insets.side + radiusScreen + 16;
      const maxX = size.width - insets.side - radiusScreen - 16;
      const minY = insets.top + radiusScreen + 12;
      const lastExpansion = !onSelect && !nxt && cur;
      const extraBottom = sel ? 76 : lastExpansion ? LEVEL_GAP * vp.zoom + 12 : 16;
      const maxY = size.height - insets.bottom - radiusScreen - extraBottom;

      let dx = 0;
      let dy = 0;
      if (minX <= maxX) {
        if (sx < minX) dx = minX - sx;
        else if (sx > maxX) dx = maxX - sx;
      }
      if (minY <= maxY || lastExpansion) {
        if (sy > maxY) dy = maxY - sy;
        else if (sy < minY && minY <= maxY) dy = minY - sy;
      }
      if (dx !== 0 || dy !== 0) {
        const nextVp = { x: vp.x + dx, y: vp.y + dy, zoom: vp.zoom };
        const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180;
        void instance.setViewport(nextVp, { duration });
        positionOverlaysRef.current(nextVp);
      } else {
        positionOverlaysRef.current(vp);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [instance, resetKey, step.step, selectedId, showFuture, onSelect, canvasSize]);

  useLayoutEffect(() => {
    if (!portalReady) return;
    positionOverlays();
    const observers: ResizeObserver[] = [];
    if (menuRef.current) {
      const observer = new ResizeObserver(() => positionOverlays());
      observer.observe(menuRef.current);
      observers.push(observer);
    }
    if (hintRef.current) {
      const observer = new ResizeObserver(() => positionOverlays());
      observer.observe(hintRef.current);
      observers.push(observer);
    }
    return () => observers.forEach(observer => observer.disconnect());
  }, [portalReady, positionOverlays, selectedId, step, children]);

  const fitAll = useCallback(() => {
    if (!instance || !canvasSize.width || !canvasSize.height) return;
    const insets = measureSafeInsets(containerRef.current);
    const usableWidth = Math.max(120, canvasSize.width - insets.side * 2);
    const usableHeight = Math.max(120, canvasSize.height - insets.top - insets.bottom);
    const pad = 28;
    const bounds = {
      x: layout.minX - pad,
      y: layout.minY - pad,
      width: layout.width + pad * 2,
      height: layout.height + pad * 2,
    };
    const vp = getViewportForBounds(bounds, usableWidth, usableHeight, MIN_ZOOM, 1.15, 0.08);
    const targetVp = { x: vp.x + insets.side, y: vp.y + insets.top, zoom: vp.zoom };
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240;
    void instance.setViewport(targetVp, { duration });
    positionOverlays(targetVp);
  }, [instance, canvasSize, layout, positionOverlays]);

  const svgPad = 24;
  const svgLeft = layout.minX - svgPad;
  const svgTop = layout.minY - svgPad;
  const svgWidth = layout.width + svgPad * 2;
  const svgHeight = layout.height + svgPad * 2;

  return (
    <div
      ref={containerRef}
      className="cfg-tree-canvas"
      role="group"
      aria-label={label}
      onPointerDownCapture={event => {
        if (event.isPrimary && event.button === 0) {
          pointerDownRef.current = { x: event.clientX, y: event.clientY };
          dragSuppressClickRef.current = false;
        }
        if (
          !event.isPrimary ||
          event.button !== 0 ||
          !(event.target instanceof Element) ||
          !event.target.matches('.react-flow__pane') ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const ripple = {
          id: ++rippleSequence.current,
          x: event.clientX - bounds.left,
          y: event.clientY - bounds.top,
          startedAt: performance.now(),
        };
        setRipples(current => [...current.slice(-3), ripple]);
      }}
      onPointerMoveCapture={event => {
        if (!pointerDownRef.current) return;
        if (Math.hypot(event.clientX - pointerDownRef.current.x, event.clientY - pointerDownRef.current.y) > 6) {
          dragSuppressClickRef.current = true;
        }
      }}
      onPointerUpCapture={() => {
        pointerDownRef.current = null;
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && selected) {
          containerRef.current?.querySelector<HTMLButtonElement>('[aria-expanded=true]')?.focus({ preventScroll: true });
          onSelect?.(null);
        }
      }}
    >
      {initialViewport && (
        <ReactFlow
          nodes={EMPTY_NODES}
          edges={EMPTY_EDGES}
          onInit={setInstance}
          onMove={(_, viewport) => positionOverlays(viewport)}
          onMoveEnd={(_, viewport) => positionOverlays(viewport)}
          onPaneClick={() => onSelect?.(null)}
          ariaLabelConfig={ariaLabels}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          connectOnClick={false}
          zoomOnDoubleClick={false}
          deleteKeyCode={null}
          multiSelectionKeyCode={null}
          selectionKeyCode={null}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          defaultViewport={initialViewport}
          proOptions={{ hideAttribution: true }}
        >
          <ViewportPortalReady onReady={markPortalReady} />
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="var(--canvas-dot)" />
          <CanvasRipples ripples={ripples} width={canvasSize.width} height={canvasSize.height} onExpire={expireRipples} />
          <Controls position="top-right" showInteractive={false} showFitView={false}>
            <ControlButton
              onClick={fitAll}
              title="Ajustar todo el árbol a la vista"
              aria-label="Ajustar todo el árbol a la vista"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M6 2H2V6M10 2H14V6M2 10V14H6M14 10V14H10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </ControlButton>
          </Controls>
          <ViewportPortal>
            <div className="cfg-tree-world">
              <svg
                className="cfg-tree-svg"
                style={{ left: svgLeft, top: svgTop, width: svgWidth, height: svgHeight }}
                viewBox={`${svgLeft} ${svgTop} ${svgWidth} ${svgHeight}`}
                aria-hidden="true"
              >
                {layout.edges.map(({ parent, child }) => (
                  <path
                    key={child.node.id}
                    className={child.future ? 'is-future' : parent.node.id === step.expandedNodeId ? 'is-current' : ''}
                    d={treeEdgePath(parent.wx, parent.wy, child.wx, child.wy, NODE_RADIUS)}
                  />
                ))}
              </svg>
              {layout.vertices.map(({ node, wx, wy, future, expanded }) => {
                const leaf = !node.isTerminal && !expanded && !future;
                const expandable = leaf && onSelect;
                const inspectable = !node.isTerminal && !future && !expandable && onInspect;
                const current = node.id === step.expandedNodeId;
                const common = {
                  className: `cfg-tree-node-group ${node.isTerminal ? 'is-terminal' : leaf ? 'is-leaf' : 'is-parent'}${future ? ' is-future' : ''}`,
                  style: { left: wx, top: wy },
                  'data-current': current || undefined,
                  'data-next': node.id === step.nextTargetNodeId || undefined,
                  'data-node-id': node.id,
                };
                return expandable || inspectable ? (
                  <button
                    key={node.id}
                    type="button"
                    {...common}
                    aria-label={expandable ? `Elegir regla para ${node.symbol}` : `Ver paso de ${node.symbol}`}
                    aria-description={expandable ? `Posición ${step.sentential.findIndex(token => token.nodeId === node.id) + 1}` : undefined}
                    aria-expanded={expandable ? node.id === selectedId : undefined}
                    aria-controls={expandable && node.id === selectedId ? 'cfg-rules' : undefined}
                    onClick={event => {
                      if (event.detail !== 0 && dragSuppressClickRef.current) {
                        dragSuppressClickRef.current = false;
                        return;
                      }
                      if (expandable) {
                        const opening = selectedId !== node.id;
                        onSelect(opening ? node.id : null);
                        if (opening && event.detail === 0) {
                          requestAnimationFrame(() => menuRef.current?.querySelector('button')?.focus());
                        }
                      } else {
                        onInspect?.(node.id);
                      }
                    }}
                  >
                    {node.symbol}
                  </button>
                ) : (
                  <span key={node.id} {...common}>{node.symbol}</span>
                );
              })}
            </div>
          </ViewportPortal>
        </ReactFlow>
      )}

      {portalReady && onSelect && !selected && next && step.step <= 1 && (
        <span ref={hintRef} className="cfg-next-hint">
          Selecciona {next.node.symbol} para ver sus reglas.
        </span>
      )}
      {portalReady && selected && children && (
        <div
          ref={menuRef}
          id="cfg-rules"
          className="cfg-rules cfg-rules--anchored"
          role="group"
          aria-label={`Producciones de ${selected.node.symbol}`}
        >
          {children}
        </div>
      )}
    </div>
  );
}
