import { describe, expect, it } from 'vitest';
import {
  FALL_DURATION_MS,
  ROPE_NODE_COUNT,
  TENSION_DURATION_MS,
  createDragRope,
  createFallingRope,
  createTensionRope,
  dragRopeMaxSpeed,
  fallingOpacity,
  ropePointsToPath,
  stepDragRope,
  stepFallingRope,
  stepTensionRope,
  syncDragRopeEndpoints,
  targetDragSag,
  tensionMaxDeviation,
  tensionVisuals,
} from './ropePhysics';

describe('ropePhysics', () => {
  it('drapes under gravity during drag with restrained, symmetric sag and pinned endpoints', () => {
    const from = { x: 100, y: 200 };
    const to = { x: 280, y: 200 };
    const rope = createDragRope(from, to, { initialSagRatio: 0 });

    for (let frame = 0; frame < 60; frame++) {
      stepDragRope(rope, from, to, 1 / 60, false);
    }

    const mid = rope.nodes[Math.floor(ROPE_NODE_COUNT / 2)];
    const sag = mid.y - from.y;
    expect(rope.nodes[0]).toMatchObject({ x: from.x, y: from.y });
    expect(rope.nodes[rope.nodes.length - 1]).toMatchObject({ x: to.x, y: to.y });
    expect(sag).toBeGreaterThan(12);
    expect(sag).toBeLessThan(34);
    expect(Math.abs(mid.x - (from.x + to.x) / 2)).toBeLessThan(2);
    expect(dragRopeMaxSpeed(rope)).toBeLessThan(20);
  });

  it('caps sag on long drags and tightens slightly when snapped to a target handle', () => {
    const unsnappedShort = targetDragSag({ x: 0, y: 0 }, { x: 180, y: 0 }, false);
    const snappedShort = targetDragSag({ x: 0, y: 0 }, { x: 180, y: 0 }, true);
    const veryLong = targetDragSag({ x: 0, y: 0 }, { x: 1500, y: 0 }, false);
    const vertical = targetDragSag({ x: 0, y: 0 }, { x: 0, y: 220 }, false);

    expect(snappedShort).toBeLessThan(unsnappedShort);
    expect(snappedShort).toBeGreaterThan(unsnappedShort * 0.6);
    expect(veryLong).toBeLessThanOrEqual(38);
    expect(vertical).toBeLessThan(unsnappedShort * 0.6);
  });

  it('pulls taut cleanly on connection with a brief, restrained micro-rebound and settles quickly', () => {
    const from = { x: 100, y: 200 };
    const to = { x: 280, y: 200 };
    const live = createDragRope(from, to, { initialSagRatio: 1 });
    for (let frame = 0; frame < 30; frame++) {
      stepDragRope(live, from, to, 1 / 60, true);
    }
    const midIndex = Math.floor(live.nodes.length / 2);
    const initialSag = live.nodes[midIndex].y - from.y;
    expect(initialSag).toBeGreaterThan(10);

    const tension = createTensionRope({ from, to, liveRope: live });
    let minMidOffset = initialSag;
    let done = false;

    for (let frame = 0; frame < 24; frame++) {
      done = stepTensionRope(tension, 1 / 60);
      const offset = tension.nodes[midIndex].y - from.y;
      if (offset < minMidOffset) minMidOffset = offset;
      if (done) break;
    }

    expect(done).toBe(true);
    expect(tension.elapsedMs).toBeGreaterThanOrEqual(TENSION_DURATION_MS);
    // Slight taut rebound above the straight chord, restrained under 25% of initial sag.
    expect(minMidOffset).toBeLessThan(-0.5);
    expect(Math.abs(minMidOffset)).toBeLessThan(initialSag * 0.25);
    expect(tensionMaxDeviation(tension)).toBeLessThan(1.5);
    expect(tension.nodes[0]).toMatchObject({ x: from.x, y: from.y });
    expect(tension.nodes[tension.nodes.length - 1]).toMatchObject({ x: to.x, y: to.y });
  });

  it('clamps extreme flick velocities when transitioning into tensioning', () => {
    const from = { x: 0, y: 0 };
    const to = { x: 200, y: 0 };
    const live = createDragRope(from, to, { initialSagRatio: 0.8 });
    for (let i = 1; i < live.nodes.length - 1; i++) {
      live.nodes[i].prevY = live.nodes[i].y - 500;
    }
    const tension = createTensionRope({ from, to, liveRope: live });
    let maxDisplacement = 0;
    for (let frame = 0; frame < 24; frame++) {
      stepTensionRope(tension, 1 / 60);
      maxDisplacement = Math.max(maxDisplacement, tensionMaxDeviation(tension));
    }
    expect(Number.isFinite(maxDisplacement)).toBe(true);
    expect(maxDisplacement).toBeLessThan(45);
    expect(tensionMaxDeviation(tension)).toBeLessThan(2);
  });

  it('tensions self-loops along an external arch instead of slicing through the node center', () => {
    const from = { x: 160, y: 130 };
    const to = { x: 100, y: 130 };
    const tension = createTensionRope({ from, to, liveRope: null, selfLoop: true });
    const midIndex = Math.floor(tension.nodes.length / 2);

    for (let frame = 0; frame < 24; frame++) {
      stepTensionRope(tension, 1 / 60);
    }

    expect(Math.abs(tension.nodes[midIndex].y - from.y)).toBeGreaterThan(40);
    expect(tensionMaxDeviation(tension)).toBeLessThan(2);
  });

  it('lets an unconnected rope fall gently under gravity while anchored at its source handle', () => {
    const from = { x: 100, y: 160 };
    const to = { x: 260, y: 160 };
    const live = createDragRope(from, to, { initialSagRatio: 0.8 });
    const falling = createFallingRope(live);
    const tipIndex = falling.nodes.length - 1;
    const startTipY = falling.nodes[tipIndex].y;

    let done = false;
    for (let frame = 0; frame < 20; frame++) {
      done = stepFallingRope(falling, 1 / 60);
      if (done) break;
    }

    expect(done).toBe(true);
    expect(falling.elapsedMs).toBeGreaterThanOrEqual(FALL_DURATION_MS);
    expect(falling.nodes[0]).toMatchObject({ x: from.x, y: from.y });
    expect(falling.nodes[tipIndex].y).toBeGreaterThan(startTipY + 8);
    expect(falling.nodes[tipIndex].y).toBeLessThan(startTipY + 60);
    expect(fallingOpacity(0)).toBeGreaterThan(0.7);
    expect(fallingOpacity(FALL_DURATION_MS)).toBe(0);
  });

  it('handles extreme or invalid delta times and builds smooth NaN-free SVG paths', () => {
    const from = { x: 20, y: 40 };
    const to = { x: 220, y: 90 };
    const rope = createDragRope(from, to);

    syncDragRopeEndpoints(rope, from, { x: 420, y: 110 }, false);
    stepDragRope(rope, from, { x: 420, y: 110 }, 5, false);
    stepDragRope(rope, from, { x: 420, y: 110 }, Number.NaN, false);
    stepDragRope(rope, from, { x: 420, y: 110 }, -1, false);

    const path = ropePointsToPath(rope.nodes);
    expect(path.startsWith('M 20.00 40.00 C ')).toBe(true);
    expect(path.endsWith('420.00 110.00')).toBe(true);
    expect(path.includes('NaN')).toBe(false);

    const startVisuals = tensionVisuals(0);
    const midVisuals = tensionVisuals(105);
    const endVisuals = tensionVisuals(TENSION_DURATION_MS);
    expect(midVisuals.strokeWidth).toBeGreaterThan(startVisuals.strokeWidth);
    expect(endVisuals.opacity).toBe(0);
    expect(endVisuals.latchProgress).toBe(1);
  });
});
