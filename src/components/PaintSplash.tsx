import { useEffectEvent, useLayoutEffect, useRef } from 'react';

const COVER_MS = 410;
const REVEAL_MS = 260;
const MAX_PIXELS = 1_100_000;

// Quadratic control points around the impact, in hundredths of the pool radius.
const rim = [
  [112, 0], [139, -1], [155, 17], [148, 45], [112, 36], [86, 43],
  [102, 65], [156, 90], [160, 112], [135, 115], [119, 88], [81, 70],
  [54, 82], [63, 118], [40, 142], [9, 130], [13, 98], [-8, 86],
  [-33, 118], [-34, 166], [-57, 174], [-69, 152], [-45, 120], [-46, 88],
  [-77, 84], [-96, 109], [-114, 103], [-103, 88], [-75, 69], [-87, 53],
  [-145, 64], [-195, 100], [-220, 82], [-200, 55], [-157, 56], [-108, 32],
  [-98, 4], [-132, -11], [-148, -39], [-120, -66], [-92, -43], [-68, -49],
  [-83, -80], [-148, -119], [-138, -144], [-112, -138], [-102, -106], [-65, -80],
  [-33, -88], [-54, -135], [-36, -139], [-32, -105], [-13, -83], [11, -106],
  [17, -164], [44, -178], [60, -150], [33, -117], [34, -82], [73, -90],
  [125, -129], [144, -163], [176, -159], [172, -128], [128, -117], [77, -70],
  [83, -47], [114, -55], [139, -73], [151, -57], [135, -46], [94, -37], [87, -13],
];

// Angle, flight distance and size of the detached droplets.
const drops = [
  [12, 2.05, .085], [30, 2.6, .045], [35, 2.36, .14], [59, 1.77, .04],
  [74, 2.06, .095], [109, 2.35, .07], [128, 1.84, .05], [156, 3.05, .12],
  [160, 2.66, .05], [174, 1.85, .04], [206, 2.1, .075], [223, 2.56, .125],
  [231, 2.35, .045], [253, 1.84, .05], [284, 2.27, .1], [305, 2.28, .05],
  [316, 3.04, .08], [322, 2.78, .045], [350, 2.12, .06],
];

function paintOutline(radius: number, stretch: number) {
  // Surface tension draws the irregular edge back towards a circle.
  const points = rim.map(([x, y], i) => {
    const angle = i * 2 * Math.PI / rim.length;
    return [
      radius * (stretch * x / 100 + (1 - stretch) * Math.cos(angle)),
      radius * (stretch * y / 100 + (1 - stretch) * Math.sin(angle)),
    ];
  });
  const path = new Path2D();
  const [lastX, lastY] = points[points.length - 1];
  path.moveTo((lastX + points[0][0]) / 2, (lastY + points[0][1]) / 2);
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    const [nextX, nextY] = points[(i + 1) % points.length];
    path.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  }
  path.closePath();
  return path;
}

function drawDrops(ctx: CanvasRenderingContext2D, color: string, flight: number, size: number) {
  for (const [degrees, distance, scale] of drops) {
    const angle = degrees * Math.PI / 180;
    const x = Math.cos(angle) * distance * flight;
    const y = Math.sin(angle) * distance * flight;
    const r = scale * size;
    const bead = ctx.createRadialGradient(x - r * .35, y - r * .4, 0, x, y, r * 1.25);
    bead.addColorStop(0, '#c5e4d2');
    bead.addColorStop(.24, '#538d76');
    bead.addColorStop(.53, color);
    bead.addColorStop(1, '#1c5141');
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.28, r, angle, 0, Math.PI * 2);
    ctx.fillStyle = bead;
    ctx.fill();
  }
}

function draw(ctx: CanvasRenderingContext2D, color: string, progress: number, revealing: boolean) {
  const { width, height } = ctx.canvas;
  // Extend just past the farthest corner, including the raised edge.
  const reach = Math.hypot(width, height) * .515;
  const splash = Math.min(width, height) * .085;
  const impact = 1 - (1 - Math.min(1, progress * 3)) ** 3;
  const spread = Math.max(0, (progress - .22) / .78);
  const flow = revealing ? 1 - (1 - progress) ** 2 : spread ** 2 * (3 - 2 * spread);
  const radius = splash * (.12 + .88 * impact) * (1 - flow) + reach * flow;
  const stretch = (revealing ? .6 : impact) * (1 - flow);
  const outline = paintOutline(radius, stretch);

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  if (revealing) {
    // Cut a growing opening in the same coat of paint.
    outline.rect(-reach, -reach, 2 * reach, 2 * reach);
  } else {
    drawDrops(ctx, color, splash * impact + reach * flow * .55, splash * impact + radius * .21);
  }

  // Keep the light fixed across the page change.
  const light = revealing ? reach : radius;
  const paint = ctx.createRadialGradient(-light * .55, -light * .7, 0, 0, 0, light * 2);
  paint.addColorStop(0, '#568974');
  paint.addColorStop(.42, color);
  paint.addColorStop(1, '#1c5141');
  const depth = Math.min(radius * .1, splash * .18);
  ctx.translate(0, depth * .5);
  ctx.fillStyle = '#13392f55';
  ctx.fill(outline, 'evenodd');
  ctx.translate(0, -depth * .5);
  ctx.fillStyle = paint;
  ctx.fill(outline, 'evenodd');
  ctx.clip(outline, 'evenodd');
  const edge = ctx.createLinearGradient(0, -radius, 0, radius);
  edge.addColorStop(0, '#dcffea4a');
  edge.addColorStop(.48, '#deede108');
  edge.addColorStop(1, '#0f362c80');
  ctx.strokeStyle = edge;
  ctx.lineWidth = depth;
  ctx.stroke(outline);
  ctx.translate(.35 * depth, .65 * depth);
  ctx.lineWidth = depth * .28;
  ctx.strokeStyle = '#e6fff449';
  ctx.stroke(outline);
  ctx.restore();
}

export default function PaintSplash({ onCovered, onFinish }: {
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
    const color = getComputedStyle(surface).color;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let previous = performance.now();
    let elapsed = 0;
    let revealing = false;
    let frame: number;

    const tick = (now: number) => {
      if (!ctx || motion.matches) {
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
      draw(ctx, color, progress, revealing);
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
  }, []);

  return <canvas ref={canvas} className="paint-splash" aria-hidden="true" />;
}
