import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import {
  ViewportPortal,
  type ConnectionLineComponentProps,
  type Node,
} from '@xyflow/react';
import {
  createDragRope,
  dragRopeMaxSpeed,
  fallingOpacity,
  ropePointsToPath,
  stepDragRope,
  stepFallingRope,
  stepTensionRope,
  syncDragRopeEndpoints,
  targetRopeLength,
  tensionVisuals,
  type DragRopeState,
  type FallingRopeState,
  type Point,
  type TensionRopeState,
} from '../ropePhysics';

export type LiveRopeSnapshot = {
  rope: DragRopeState;
  fromNodeId: string;
  fromHandleId: string | null;
  from: Point;
  to: Point;
  snapped: boolean;
};

export type RopeEffect =
  | { id: number; kind: 'tension'; state: TensionRopeState; latchPoint: Point }
  | { id: number; kind: 'fall'; state: FallingRopeState };

export const LiveRopeContext = createContext<MutableRefObject<LiveRopeSnapshot | null> | null>(null);

const SETTLED_SPEED_PX_PER_SEC = 0.8;
const SETTLED_LENGTH_EPSILON = 0.25;
const SETTLED_FRAMES_REQUIRED = 3;

function readReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function RopeConnectionLine<NodeType extends Node = Node>({
  fromX,
  fromY,
  toX,
  toY,
  fromNode,
  fromHandle,
  toHandle,
  connectionStatus,
}: ConnectionLineComponentProps<NodeType>) {
  const liveRopeRef = useContext(LiveRopeContext);
  const pathRef = useRef<SVGPathElement>(null);
  const tipRef = useRef<SVGCircleElement>(null);
  const [reducedMotion, setReducedMotion] = useState(readReducedMotion);

  const snapped = connectionStatus === 'valid' && Boolean(toHandle);
  const fromNodeId = fromNode.id;
  const fromHandleId = fromHandle.id ?? null;

  const ropeRef = useRef<DragRopeState | null>(null);
  const originKeyRef = useRef<string>('');
  const originKey = `${fromNodeId}:${fromHandleId ?? ''}`;

  if (ropeRef.current === null || originKeyRef.current !== originKey) {
    originKeyRef.current = originKey;
    ropeRef.current = createDragRope({ x: fromX, y: fromY }, { x: toX, y: toY }, { snapped, initialSagRatio: 0.35 });
  } else if (!reducedMotion) {
    syncDragRopeEndpoints(ropeRef.current, { x: fromX, y: fromY }, { x: toX, y: toY }, snapped);
  }

  const latestRef = useRef({ fromX, fromY, toX, toY, snapped, fromNodeId, fromHandleId });
  latestRef.current = { fromX, fromY, toX, toY, snapped, fromNodeId, fromHandleId };

  const frameRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const settledFramesRef = useRef(0);
  const runningRef = useRef(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setReducedMotion(preference.matches);
    preference.addEventListener('change', syncPreference);
    return () => preference.removeEventListener('change', syncPreference);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      if (liveRopeRef) liveRopeRef.current = null;
      cancelAnimationFrame(frameRef.current);
      runningRef.current = false;
      lastTimeRef.current = null;
      return;
    }

    const rope = ropeRef.current;
    if (!rope) return;

    const writeSvg = (state: DragRopeState, end: Point) => {
      pathRef.current?.setAttribute('d', ropePointsToPath(state.nodes));
      if (tipRef.current) {
        tipRef.current.setAttribute('cx', end.x.toFixed(2));
        tipRef.current.setAttribute('cy', end.y.toFixed(2));
      }
    };

    const syncSnapshot = () => {
      if (!liveRopeRef || !ropeRef.current) return;
      const latest = latestRef.current;
      liveRopeRef.current = {
        rope: ropeRef.current,
        fromNodeId: latest.fromNodeId,
        fromHandleId: latest.fromHandleId,
        from: { x: latest.fromX, y: latest.fromY },
        to: { x: latest.toX, y: latest.toY },
        snapped: latest.snapped,
      };
    };

    settledFramesRef.current = 0;

    // Immediately keep endpoints crisp on pointer movement before the next rAF tick.
    const latest = latestRef.current;
    const from = { x: latest.fromX, y: latest.fromY };
    const to = { x: latest.toX, y: latest.toY };
    syncDragRopeEndpoints(rope, from, to, latest.snapped);
    writeSvg(rope, to);
    syncSnapshot();

    if (runningRef.current) return;
    runningRef.current = true;
    lastTimeRef.current = null;

    const tick = (now: number) => {
      const currentRope = ropeRef.current;
      if (!currentRope) {
        runningRef.current = false;
        return;
      }
      const dt = lastTimeRef.current === null ? 1 / 60 : Math.max(0, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      const target = latestRef.current;
      const startPoint = { x: target.fromX, y: target.fromY };
      const endPoint = { x: target.toX, y: target.toY };
      stepDragRope(currentRope, startPoint, endPoint, dt, target.snapped);
      writeSvg(currentRope, endPoint);
      syncSnapshot();

      const desiredLen = targetRopeLength(startPoint, endPoint, target.snapped);
      const speed = dragRopeMaxSpeed(currentRope);
      if (speed < SETTLED_SPEED_PX_PER_SEC && Math.abs(currentRope.restLength - desiredLen) < SETTLED_LENGTH_EPSILON) {
        settledFramesRef.current += 1;
      } else {
        settledFramesRef.current = 0;
      }

      if (settledFramesRef.current >= SETTLED_FRAMES_REQUIRED) {
        runningRef.current = false;
        lastTimeRef.current = null;
        return;
      }

      frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
  }, [fromX, fromY, toX, toY, snapped, reducedMotion, liveRopeRef]);

  useEffect(() => () => {
    cancelAnimationFrame(frameRef.current);
    runningRef.current = false;
  }, []);

  const initialPath = reducedMotion
    ? `M ${fromX.toFixed(2)} ${fromY.toFixed(2)} L ${toX.toFixed(2)} ${toY.toFixed(2)}`
    : ropePointsToPath(ropeRef.current.nodes);

  return (
    <g
      className={`connection-rope${snapped ? ' is-snapped' : ''}${reducedMotion ? ' is-reduced' : ''}`}
      data-snapped={snapped ? 'true' : 'false'}
      data-reduced={reducedMotion ? 'true' : 'false'}
    >
      <path ref={pathRef} className="connection-rope__path" d={initialPath} />
      <circle ref={tipRef} className="connection-rope__tip" cx={toX} cy={toY} r={snapped ? 3 : 2.5} />
    </g>
  );
}

export function ConnectionRopeEffects({
  effects,
  onExpire,
}: {
  effects: RopeEffect[];
  onExpire: (ids: number[]) => void;
}) {
  const effectsRef = useRef(effects);
  effectsRef.current = effects;
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const pathNodesRef = useRef(new Map<number, SVGPathElement>());
  const latchNodesRef = useRef(new Map<number, SVGCircleElement>());

  useEffect(() => {
    if (!effects.length) return;
    let frame = 0;
    let lastTime: number | null = null;
    let cancelled = false;

    const applyVisuals = (effect: RopeEffect) => {
      const pathEl = pathNodesRef.current.get(effect.id);
      if (effect.kind === 'tension') {
        const { opacity, strokeWidth, latchProgress } = tensionVisuals(effect.state.elapsedMs, effect.state.durationMs);
        if (pathEl) {
          pathEl.setAttribute('d', ropePointsToPath(effect.state.nodes));
          pathEl.style.opacity = opacity.toFixed(3);
          pathEl.style.strokeWidth = strokeWidth.toFixed(2);
        }
        const latchEl = latchNodesRef.current.get(effect.id);
        if (latchEl) {
          const eased = 1 - Math.pow(1 - latchProgress, 3);
          const radius = 4 + 8 * eased;
          const ringOpacity = latchProgress >= 1 ? 0 : 0.45 * (1 - latchProgress);
          latchEl.setAttribute('r', radius.toFixed(2));
          latchEl.style.opacity = ringOpacity.toFixed(3);
        }
      } else {
        const opacity = fallingOpacity(effect.state.elapsedMs, effect.state.durationMs);
        if (pathEl) {
          pathEl.setAttribute('d', ropePointsToPath(effect.state.nodes));
          pathEl.style.opacity = opacity.toFixed(3);
        }
      }
    };

    for (const effect of effectsRef.current) applyVisuals(effect);

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = lastTime === null ? 1 / 60 : Math.max(0, (now - lastTime) / 1000);
      lastTime = now;

      const expired: number[] = [];
      for (const effect of effectsRef.current) {
        const done = effect.kind === 'tension'
          ? stepTensionRope(effect.state, dt)
          : stepFallingRope(effect.state, dt);
        applyVisuals(effect);
        if (done) expired.push(effect.id);
      }

      if (expired.length) onExpireRef.current(expired);
      if (effectsRef.current.some((effect) => !expired.includes(effect.id))) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [effects]);

  return (
    <ViewportPortal>
      <svg className="connection-rope-effects" data-effects={effects.length} aria-hidden="true">
        {effects.map((effect) => (
          <g
            key={effect.id}
            className={`connection-rope-effect is-${effect.kind}`}
            data-effect-kind={effect.kind}
          >
            <path
              ref={(node) => {
                if (node) pathNodesRef.current.set(effect.id, node);
                else pathNodesRef.current.delete(effect.id);
              }}
              className="connection-rope-effect__path"
              d={ropePointsToPath(effect.state.nodes)}
            />
            {effect.kind === 'tension' && (
              <circle
                ref={(node) => {
                  if (node) latchNodesRef.current.set(effect.id, node);
                  else latchNodesRef.current.delete(effect.id);
                }}
                className="connection-rope-effect__latch"
                cx={effect.latchPoint.x}
                cy={effect.latchPoint.y}
                r={4}
              />
            )}
          </g>
        ))}
      </svg>
    </ViewportPortal>
  );
}
