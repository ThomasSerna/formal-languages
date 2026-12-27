export type Point = {
  x: number;
  y: number;
};

export type RopeNode = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
};

export type DragRopeState = {
  nodes: RopeNode[];
  restLength: number;
  lastDt: number;
};

export type TensionRopeNode = {
  x: number;
  y: number;
  vx: number;
  vy: number;
};

export type TensionRopeState = {
  nodes: TensionRopeNode[];
  targets: Point[];
  elapsedMs: number;
  durationMs: number;
};

export type FallingRopeState = {
  nodes: RopeNode[];
  anchor: Point;
  segmentLength: number;
  elapsedMs: number;
  durationMs: number;
};

export const ROPE_NODE_COUNT = 13;
export const TENSION_DURATION_MS = 340;
export const FALL_DURATION_MS = 220;
export const LATCH_DURATION_MS = 180;
export const MIN_FALL_DISTANCE = 10;

const MAX_DT = 1 / 30;
const DRAG_SUBSTEPS = 2;
const DRAG_CONSTRAINT_ITERATIONS = 18;
const DRAG_GRAVITY = 1750;
const DRAG_DAMPING = 9.5;
const REEL_TIME_CONSTANT = 0.065;
const MAX_SAG_PX = 38;
const SAG_LENGTH_SCALE = 220;
const SNAP_SAG_FACTOR = 0.85;

const TENSION_SUBSTEPS = 4;
const TENSION_OMEGA = 28;
const TENSION_ZETA = 0.56;
const TENSION_STIFFNESS = TENSION_OMEGA * TENSION_OMEGA;
const TENSION_DAMPING = 2 * TENSION_ZETA * TENSION_OMEGA;
const TENSION_NEIGHBOR_COUPLING = 420;
const TENSION_INHERITED_VELOCITY_SCALE = 0.22;
const TENSION_MAX_INITIAL_SPEED = 220;

const FALL_SUBSTEPS = 2;
const FALL_CONSTRAINT_ITERATIONS = 12;
const FALL_GRAVITY = 1250;
const FALL_DAMPING = 4.5;
const FALL_MAX_INITIAL_SPEED = 260;

function clampDt(dtSeconds: number): number {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return 0;
  return Math.min(dtSeconds, MAX_DT);
}

function clampVector(vx: number, vy: number, maxSpeed: number): Point {
  const speed = Math.hypot(vx, vy);
  if (!Number.isFinite(speed) || speed <= maxSpeed || speed === 0) {
    return { x: Number.isFinite(vx) ? vx : 0, y: Number.isFinite(vy) ? vy : 0 };
  }
  const scale = maxSpeed / speed;
  return { x: vx * scale, y: vy * scale };
}

/**
 * Target midpoint sag for a hanging cord spanning `from` to `to`.
 * Scales smoothly with distance, stays restrained on long spans,
 * drapes less on vertical spans, and pre-tightens gently when snapped to a target handle.
 */
export function targetDragSag(from: Point, to: Point, snapped: boolean): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 4) return 0;
  const baseSag = MAX_SAG_PX * (1 - Math.exp(-distance / SAG_LENGTH_SCALE));
  const horizontalRatio = (dx * dx) / (distance * distance);
  const horizontalFactor = Math.sqrt(0.14 + 0.86 * horizontalRatio);
  const snapFactor = snapped ? SNAP_SAG_FACTOR : 1;
  return baseSag * horizontalFactor * snapFactor;
}

/**
 * Target arc length corresponding to a parabolic/catenary sag between two points.
 */
export function targetRopeLength(from: Point, to: Point, snapped: boolean): number {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  if (distance < 4) return distance;
  const sag = targetDragSag(from, to, snapped);
  return distance + (8 * sag * sag) / (3 * distance);
}

/**
 * Creates a Verlet rope initialized between `from` and `to` with an optional gentle drape.
 */
export function createDragRope(
  from: Point,
  to: Point,
  options?: { snapped?: boolean; initialSagRatio?: number; nodeCount?: number },
): DragRopeState {
  const count = Math.max(3, options?.nodeCount ?? ROPE_NODE_COUNT);
  const snapped = options?.snapped ?? false;
  const sagRatio = options?.initialSagRatio ?? 0.35;
  const sag = targetDragSag(from, to, snapped) * sagRatio;
  const nodes: RopeNode[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const parabola = 4 * t * (1 - t);
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t + sag * parabola;
    nodes.push({ x, y, prevX: x, prevY: y });
  }
  return {
    nodes,
    restLength: targetRopeLength(from, to, snapped),
    lastDt: 1 / 60,
  };
}

export function cloneDragRope(state: DragRopeState): DragRopeState {
  return {
    nodes: state.nodes.map((node) => ({ ...node })),
    restLength: state.restLength,
    lastDt: state.lastDt,
  };
}

/**
 * Keeps the drag rope's endpoints locked to `from`/`to` on pointer updates without
 * stretching the tip segment or injecting artificial velocity on rapid jumps.
 */
export function syncDragRopeEndpoints(
  state: DragRopeState,
  from: Point,
  to: Point,
  snapped: boolean,
): void {
  const { nodes } = state;
  const lastIndex = nodes.length - 1;
  if (lastIndex < 2) return;

  nodes[0].x = from.x;
  nodes[0].y = from.y;
  nodes[0].prevX = from.x;
  nodes[0].prevY = from.y;
  nodes[lastIndex].x = to.x;
  nodes[lastIndex].y = to.y;
  nodes[lastIndex].prevX = to.x;
  nodes[lastIndex].prevY = to.y;

  const desiredLength = targetRopeLength(from, to, snapped);
  if (desiredLength > state.restLength) {
    state.restLength = desiredLength;
  }

  const segmentLength = Math.max(0.001, state.restLength / lastIndex);
  const prevTransfer = 0.88;

  for (let iter = 0; iter < 12; iter++) {
    nodes[0].x = from.x;
    nodes[0].y = from.y;
    nodes[lastIndex].x = to.x;
    nodes[lastIndex].y = to.y;

    const forward = (iter & 1) === 0;
    const start = forward ? 0 : lastIndex - 1;
    const end = forward ? lastIndex : -1;
    const step = forward ? 1 : -1;

    for (let i = start; i !== end; i += step) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0) continue;
      const diff = (dist - segmentLength) / dist;
      const pinA = i === 0;
      const pinB = i + 1 === lastIndex;
      if (pinA && pinB) continue;
      if (pinA) {
        const cx = -dx * diff;
        const cy = -dy * diff;
        b.x += cx;
        b.y += cy;
        b.prevX += cx * prevTransfer;
        b.prevY += cy * prevTransfer;
      } else if (pinB) {
        const cx = dx * diff;
        const cy = dy * diff;
        a.x += cx;
        a.y += cy;
        a.prevX += cx * prevTransfer;
        a.prevY += cy * prevTransfer;
      } else {
        const cx = dx * diff * 0.5;
        const cy = dy * diff * 0.5;
        a.x += cx;
        a.y += cy;
        a.prevX += cx * prevTransfer;
        a.prevY += cy * prevTransfer;
        b.x -= cx;
        b.y -= cy;
        b.prevX -= cx * prevTransfer;
        b.prevY -= cy * prevTransfer;
      }
    }
  }

  nodes[0].x = from.x;
  nodes[0].y = from.y;
  nodes[lastIndex].x = to.x;
  nodes[lastIndex].y = to.y;
}

/**
 * Advances the live dragging rope one frame using Verlet integration and
 * inextensible cord distance constraints (slack compresses freely, never stretches).
 */
export function stepDragRope(
  state: DragRopeState,
  from: Point,
  to: Point,
  dtSeconds: number,
  snapped: boolean,
): void {
  const dt = clampDt(dtSeconds);
  const { nodes } = state;
  const lastIndex = nodes.length - 1;
  if (lastIndex < 2) return;

  nodes[0].x = from.x;
  nodes[0].y = from.y;
  nodes[0].prevX = from.x;
  nodes[0].prevY = from.y;
  nodes[lastIndex].x = to.x;
  nodes[lastIndex].y = to.y;
  nodes[lastIndex].prevX = to.x;
  nodes[lastIndex].prevY = to.y;

  if (dt === 0) return;

  const desiredLength = targetRopeLength(from, to, snapped);
  if (desiredLength >= state.restLength) {
    state.restLength = desiredLength;
  } else {
    const reel = 1 - Math.exp(-dt / REEL_TIME_CONSTANT);
    state.restLength += (desiredLength - state.restLength) * reel;
  }

  const segmentLength = Math.max(0.001, state.restLength / lastIndex);
  const subDt = dt / DRAG_SUBSTEPS;
  const damping = Math.exp(-DRAG_DAMPING * subDt);
  const gravityStep = DRAG_GRAVITY * subDt * subDt;

  for (let substep = 0; substep < DRAG_SUBSTEPS; substep++) {
    for (let i = 1; i < lastIndex; i++) {
      const node = nodes[i];
      const vx = (node.x - node.prevX) * damping;
      const vy = (node.y - node.prevY) * damping;
      node.prevX = node.x;
      node.prevY = node.y;
      node.x += vx;
      node.y += vy + gravityStep;
    }

    for (let iter = 0; iter < DRAG_CONSTRAINT_ITERATIONS; iter++) {
      nodes[0].x = from.x;
      nodes[0].y = from.y;
      nodes[lastIndex].x = to.x;
      nodes[lastIndex].y = to.y;

      const forward = (iter & 1) === 0;
      const start = forward ? 0 : lastIndex - 1;
      const end = forward ? lastIndex : -1;
      const step = forward ? 1 : -1;

      for (let i = start; i !== end; i += step) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist === 0) continue;
        const diff = (dist - segmentLength) / dist;
        const pinA = i === 0;
        const pinB = i + 1 === lastIndex;
        if (pinA && pinB) continue;
        if (pinA) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else if (pinB) {
          a.x += dx * diff;
          a.y += dy * diff;
        } else {
          const halfX = dx * diff * 0.5;
          const halfY = dy * diff * 0.5;
          a.x += halfX;
          a.y += halfY;
          b.x -= halfX;
          b.y -= halfY;
        }
      }
    }
  }

  nodes[0].x = from.x;
  nodes[0].y = from.y;
  nodes[0].prevX = from.x;
  nodes[0].prevY = from.y;
  nodes[lastIndex].x = to.x;
  nodes[lastIndex].y = to.y;
  nodes[lastIndex].prevX = to.x;
  nodes[lastIndex].prevY = to.y;
  state.lastDt = subDt;
}

/**
 * Returns the maximum point speed (px/s) of a drag rope so the animation loop can sleep when settled.
 */
export function dragRopeMaxSpeed(state: DragRopeState): number {
  const dt = Math.max(state.lastDt, 1 / 240);
  let maxSpeed = 0;
  for (let i = 1; i < state.nodes.length - 1; i++) {
    const node = state.nodes[i];
    const speed = Math.hypot(node.x - node.prevX, node.y - node.prevY) / dt;
    if (speed > maxSpeed) maxSpeed = speed;
  }
  return maxSpeed;
}

function cubicBezierPoint(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  return {
    x: uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x,
    y: uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y,
  };
}

/**
 * Computes taut target points along either a straight chord (distinct nodes)
 * or a compact loop arch (self-loop, avoiding the state label).
 */
export function buildTensionTargets(
  from: Point,
  to: Point,
  count: number,
  options?: { selfLoop?: boolean; archSide?: -1 | 1 },
): Point[] {
  const targets: Point[] = [];
  if (options?.selfLoop) {
    const side = options.archSide ?? -1;
    const dx = to.x - from.x;
    const outDir = dx >= 0 ? -1 : 1;
    const c1: Point = { x: from.x + outDir * 28, y: from.y + side * 72 };
    const c2: Point = { x: to.x - outDir * 28, y: to.y + side * 72 };
    for (let i = 0; i < count; i++) {
      targets.push(cubicBezierPoint(from, c1, c2, to, i / (count - 1)));
    }
    return targets;
  }

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    targets.push({
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
    });
  }
  return targets;
}

/**
 * Creates a tensioning cord from either an existing live drag rope or a freshly draped span (click-connect).
 */
export function createTensionRope(params: {
  from: Point;
  to: Point;
  liveRope?: DragRopeState | null;
  selfLoop?: boolean;
  durationMs?: number;
}): TensionRopeState {
  const { from, to, liveRope, selfLoop = false, durationMs = TENSION_DURATION_MS } = params;
  const sourceRope = liveRope
    ? cloneDragRope(liveRope)
    : createDragRope(from, to, { snapped: false, initialSagRatio: selfLoop ? 0 : 0.72 });

  const count = sourceRope.nodes.length;
  let archSide: -1 | 1 = -1;
  if (selfLoop && liveRope && count > 2) {
    let sumY = 0;
    for (let i = 1; i < count - 1; i++) sumY += sourceRope.nodes[i].y;
    const avgY = sumY / (count - 2);
    archSide = avgY > from.y + 4 ? 1 : -1;
  }

  const targets = buildTensionTargets(from, to, count, { selfLoop, archSide });
  const invDt = 1 / Math.max(sourceRope.lastDt, 1 / 240);

  const nodes: TensionRopeNode[] = sourceRope.nodes.map((node, i) => {
    if (i === 0) return { x: from.x, y: from.y, vx: 0, vy: 0 };
    if (i === count - 1) return { x: to.x, y: to.y, vx: 0, vy: 0 };

    // For click-connect self-loops without a drag trail, start slightly below the final arch so it pulls taut.
    if (selfLoop && !liveRope) {
      const target = targets[i];
      const t = i / (count - 1);
      const bump = 4 * t * (1 - t);
      return {
        x: target.x,
        y: target.y - archSide * 18 * bump,
        vx: 0,
        vy: 0,
      };
    }

    const rawVx = (node.x - node.prevX) * invDt * TENSION_INHERITED_VELOCITY_SCALE;
    const rawVy = (node.y - node.prevY) * invDt * TENSION_INHERITED_VELOCITY_SCALE;
    const clamped = clampVector(rawVx, rawVy, TENSION_MAX_INITIAL_SPEED);
    return { x: node.x, y: node.y, vx: clamped.x, vy: clamped.y };
  });

  return {
    nodes,
    targets,
    elapsedMs: 0,
    durationMs,
  };
}

/**
 * Advances the tensioning rope using a lightly underdamped coupled string-wave model:
 * pulls taut quickly (~95ms), exhibits a single brief micro-rebound (~12%), and settles cleanly.
 */
export function stepTensionRope(state: TensionRopeState, dtSeconds: number): boolean {
  const dt = clampDt(dtSeconds);
  state.elapsedMs += dt * 1000;
  const { nodes, targets } = state;
  const lastIndex = nodes.length - 1;

  if (dt > 0 && lastIndex >= 2) {
    const subDt = dt / TENSION_SUBSTEPS;
    const dispX = new Array<number>(nodes.length);
    const dispY = new Array<number>(nodes.length);

    for (let substep = 0; substep < TENSION_SUBSTEPS; substep++) {
      dispX[0] = 0;
      dispY[0] = 0;
      dispX[lastIndex] = 0;
      dispY[lastIndex] = 0;
      for (let i = 1; i < lastIndex; i++) {
        dispX[i] = nodes[i].x - targets[i].x;
        dispY[i] = nodes[i].y - targets[i].y;
      }

      for (let i = 1; i < lastIndex; i++) {
        const node = nodes[i];
        const lapX = dispX[i - 1] + dispX[i + 1] - 2 * dispX[i];
        const lapY = dispY[i - 1] + dispY[i + 1] - 2 * dispY[i];
        const ax = -TENSION_STIFFNESS * dispX[i] - TENSION_DAMPING * node.vx + TENSION_NEIGHBOR_COUPLING * lapX;
        const ay = -TENSION_STIFFNESS * dispY[i] - TENSION_DAMPING * node.vy + TENSION_NEIGHBOR_COUPLING * lapY;
        node.vx += ax * subDt;
        node.vy += ay * subDt;
        node.x += node.vx * subDt;
        node.y += node.vy * subDt;
      }

      nodes[0].x = targets[0].x;
      nodes[0].y = targets[0].y;
      nodes[lastIndex].x = targets[lastIndex].x;
      nodes[lastIndex].y = targets[lastIndex].y;
    }
  }

  return state.elapsedMs >= state.durationMs;
}

/**
 * Returns the maximum Euclidean displacement of interior tension nodes from their taut targets.
 */
export function tensionMaxDeviation(state: TensionRopeState): number {
  let maxDist = 0;
  for (let i = 1; i < state.nodes.length - 1; i++) {
    const dist = Math.hypot(state.nodes[i].x - state.targets[i].x, state.nodes[i].y - state.targets[i].y);
    if (dist > maxDist) maxDist = dist;
  }
  return maxDist;
}

/**
 * Visual opacity & stroke width envelope for the brief tensioning animation.
 */
export function tensionVisuals(elapsedMs: number, durationMs = TENSION_DURATION_MS): {
  opacity: number;
  strokeWidth: number;
  latchProgress: number;
} {
  const clamped = Math.max(0, Math.min(elapsedMs, durationMs));
  const fadeStart = durationMs * 0.62;
  let opacity = 0.94;
  if (clamped > fadeStart) {
    const u = (clamped - fadeStart) / Math.max(1, durationMs - fadeStart);
    opacity = 0.94 * (1 - u) * (1 - u);
  }
  // Subtle tautness pulse around ~100ms (+0.35px peak) before settling back to 1.8px.
  const tautPeak = Math.exp(-(((clamped - 105) / 55) ** 2));
  const strokeWidth = 1.8 + 0.35 * tautPeak;
  const latchProgress = Math.max(0, Math.min(1, clamped / LATCH_DURATION_MS));
  return { opacity, strokeWidth, latchProgress };
}

/**
 * Creates a brief falling-cord state when a manual drag is released without connecting.
 * The source end remains anchored while the released free end drops gently under gravity.
 */
export function createFallingRope(liveRope: DragRopeState, durationMs = FALL_DURATION_MS): FallingRopeState {
  const source = cloneDragRope(liveRope);
  const invDt = 1 / Math.max(source.lastDt, 1 / 240);
  const subDt = 1 / (60 * FALL_SUBSTEPS);
  const nodes = source.nodes.map((node, index) => {
    if (index === 0) return { ...node, prevX: node.x, prevY: node.y };
    const clamped = clampVector((node.x - node.prevX) * invDt * 0.35, (node.y - node.prevY) * invDt * 0.35, FALL_MAX_INITIAL_SPEED);
    return {
      x: node.x,
      y: node.y,
      prevX: node.x - clamped.x * subDt,
      prevY: node.y - clamped.y * subDt,
    };
  });
  const anchor = { x: nodes[0].x, y: nodes[0].y };
  const segmentLength = Math.max(0.001, source.restLength / Math.max(1, nodes.length - 1));
  return {
    nodes,
    anchor,
    segmentLength,
    elapsedMs: 0,
    durationMs,
  };
}

/**
 * Advances the released unconnected cord under gravity with its source end pinned.
 */
export function stepFallingRope(state: FallingRopeState, dtSeconds: number): boolean {
  const dt = clampDt(dtSeconds);
  state.elapsedMs += dt * 1000;
  const { nodes, anchor, segmentLength } = state;
  const lastIndex = nodes.length - 1;

  if (dt > 0 && lastIndex >= 1) {
    const subDt = dt / FALL_SUBSTEPS;
    const damping = Math.exp(-FALL_DAMPING * subDt);
    const gravityStep = FALL_GRAVITY * subDt * subDt;

    for (let substep = 0; substep < FALL_SUBSTEPS; substep++) {
      for (let i = 1; i <= lastIndex; i++) {
        const node = nodes[i];
        const vx = (node.x - node.prevX) * damping;
        const vy = (node.y - node.prevY) * damping;
        node.prevX = node.x;
        node.prevY = node.y;
        node.x += vx;
        node.y += vy + gravityStep;
      }

      for (let iter = 0; iter < FALL_CONSTRAINT_ITERATIONS; iter++) {
        nodes[0].x = anchor.x;
        nodes[0].y = anchor.y;
        const forward = (iter & 1) === 0;
        const start = forward ? 0 : lastIndex - 1;
        const end = forward ? lastIndex : -1;
        const step = forward ? 1 : -1;
        for (let i = start; i !== end; i += step) {
          const a = nodes[i];
          const b = nodes[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist === 0) continue;
          const diff = (dist - segmentLength) / dist;
          if (i === 0) {
            b.x -= dx * diff;
            b.y -= dy * diff;
          } else {
            const halfX = dx * diff * 0.5;
            const halfY = dy * diff * 0.5;
            a.x += halfX;
            a.y += halfY;
            b.x -= halfX;
            b.y -= halfY;
          }
        }
      }
    }

    nodes[0].x = anchor.x;
    nodes[0].y = anchor.y;
  }

  return state.elapsedMs >= state.durationMs;
}

/**
 * Visual opacity envelope for the brief unconnected drop-and-fade release.
 */
export function fallingOpacity(elapsedMs: number, durationMs = FALL_DURATION_MS): number {
  const u = Math.max(0, Math.min(1, elapsedMs / Math.max(1, durationMs)));
  return 0.8 * Math.pow(1 - u, 1.6);
}

function roundCoord(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : '0';
}

/**
 * Converts ordered rope points into a C1-smooth SVG cubic Bézier path via Catmull-Rom tangents.
 */
export function ropePointsToPath(points: readonly Point[]): string {
  const n = points.length;
  if (n === 0) return '';
  if (n === 1) return `M ${roundCoord(points[0].x)} ${roundCoord(points[0].y)}`;
  if (n === 2) {
    return `M ${roundCoord(points[0].x)} ${roundCoord(points[0].y)} L ${roundCoord(points[1].x)} ${roundCoord(points[1].y)}`;
  }

  let d = `M ${roundCoord(points[0].x)} ${roundCoord(points[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = i > 0 ? points[i - 1] : points[0];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = i + 2 < n ? points[i + 2] : points[n - 1];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${roundCoord(c1x)} ${roundCoord(c1y)}, ${roundCoord(c2x)} ${roundCoord(c2y)}, ${roundCoord(p2.x)} ${roundCoord(p2.y)}`;
  }
  return d;
}
