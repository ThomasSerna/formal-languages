import { useEffectEvent, useLayoutEffect, useRef } from 'react';

const COVER_MS = 410;
const REVEAL_MS = 260;
const MAX_PIXELS = 1_100_000;

type Point = { x: number; y: number };

const smoothstep = (t: number) => t * t * (3 - 2 * t);

// Interpolate around a closed ring. Each finer layer adds a smaller ripple.
function randomEdge() {
  const layers = [7, 16, 37, 83, 181].map(count =>
    Array.from({ length: count }, () => Math.random() * 2 - 1)
  );
  return (turn: number) => {
    let value = 0;
    for (const [index, layer] of layers.entries()) {
      const position = layer.length * turn;
      const i = Math.floor(position);
      const blend = smoothstep(position - i);
      value += (layer[i] * (1 - blend) + layer[(i + 1) % layer.length] * blend) * .45 ** index;
    }
    return Math.tanh(value);
  };
}

function createStain(ctx: CanvasRenderingContext2D) {
  const color = getComputedStyle(ctx.canvas).color;
  const start = randomEdge(), end = randomEdge(), bleed = randomEdge();
  const count = 576;
  const rim = Array.from({ length: count }, (_, i) => {
    const turn = i / count;
    const angle = turn * 2 * Math.PI;
    const inner = start(turn);
    return {
      x: Math.cos(angle), y: Math.sin(angle),
      inner, outer: .33 * inner + .67 * end(turn), bleed: Math.abs(bleed(turn)),
    };
  });
  return { rim, color, ink: inkTexture(ctx, color) };
}

// Keep a fine, matte grain stationary as the ink spreads across the page.
function inkTexture(ctx: CanvasRenderingContext2D, color: string) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const paper = tile.getContext('2d', { willReadFrequently: true });
  if (!paper) return color;
  paper.fillStyle = color;
  paper.fillRect(0, 0, tile.width, tile.height);
  const pixels = paper.getImageData(0, 0, tile.width, tile.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (Math.random() - .5) * 14;
    pixels.data[i] += grain;
    pixels.data[i + 1] += grain;
    pixels.data[i + 2] += grain;
  }
  paper.putImageData(pixels, 0, 0);
  return ctx.createPattern(tile, 'repeat') ?? color;
}

function draw(
  ctx: CanvasRenderingContext2D, origin: Point, stain: ReturnType<typeof createStain>,
  progress: number, revealing: boolean,
) {
  const { width, height } = ctx.canvas;
  const x = width * origin.x, y = height * origin.y;
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const flow = revealing ? 1 - (1 - progress) ** 2 : smoothstep(progress);
  // Let even the deepest indentation clear the farthest corner at the end.
  const radius = 3 + reach * flow;
  const variation = radius * (1 - flow);

  ctx.clearRect(0, 0, width, height);
  // The same edge spreads out from the click, then uncovers the destination.
  for (const opacity of [.22, .5, 1]) {
    const path = new Path2D();
    const fringe = (revealing ? -1 : 1) * (1 - opacity) * .17;
    for (const point of stain.rim) {
      const offset = point.inner * (1 - flow) + point.outer * flow;
      const distance = radius + variation * (.85 * offset + point.bleed * fringe);
      path.lineTo(x + distance * point.x, y + distance * point.y);
    }
    path.closePath();
    if (revealing) path.rect(0, 0, width, height);
    ctx.fillStyle = opacity === 1 ? stain.ink : stain.color;
    ctx.globalAlpha = opacity;
    ctx.fill(path, 'evenodd');
  }
}

export default function PaintSplash({ origin, onCovered, onFinish }: {
  origin: Point;
  onCovered: () => void;
  onFinish: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cover = useEffectEvent(onCovered);
  const finish = useEffectEvent(onFinish);

  useLayoutEffect(() => {
    const surface = canvas.current!;
    // Prefer software rasterization to avoid shader compilation on the first click.
    const ctx = surface.getContext('2d', { willReadFrequently: true });
    const stain = ctx && createStain(ctx);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let previous = performance.now();
    let elapsed = 0;
    let revealing = false;
    let frame: number;

    const tick = (now: number) => {
      if (!ctx || !stain || motion.matches) {
        if (!revealing) cover();
        finish();
        return;
      }
      const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(MAX_PIXELS / (innerWidth * innerHeight)));
      const width = Math.round(innerWidth * ratio), height = Math.round(innerHeight * ratio);
      if (width !== surface.width || height !== surface.height) {
        surface.width = width;
        surface.height = height;
      }
      // A slow first paint of the editor should not skip the reveal.
      elapsed += Math.min(40, Math.max(0, now - previous));
      previous = now;
      const duration = revealing ? REVEAL_MS : COVER_MS;
      const progress = Math.min(1, elapsed / duration);
      draw(ctx, origin, stain, progress, revealing);
      if (progress === 1) {
        if (revealing) return finish();
        cover();
        revealing = true;
        elapsed = 0;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [origin]);

  return <canvas ref={canvas} className="paint-splash" aria-hidden="true" />;
}
