/**
 * Step-by-step explainer animations for the four ideas the video leans on. These are
 * diagrams, not sim footage: small enough that every step can be followed by eye.
 */
import { MONO_FONT } from '../src/render/render-mono';

type Ctx = CanvasRenderingContext2D;
type Draw = (ctx: Ctx, t: number, w: number, h: number) => void;
const WHITE = '#ffffff';
const GREY = '#8a8a8a';
const DIM = '#4a4a4a';
const RED = '#ff3b30';

function clear(ctx: Ctx, w: number, h: number): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  ctx.setLineDash([]);
}

function text(ctx: Ctx, s: string, x: number, y: number, px: number, color = WHITE, align: CanvasTextAlign = 'left'): void {
  ctx.font = `700 ${px}px ${MONO_FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

const clamp01 = (k: number) => Math.max(0, Math.min(1, k));

/**
 * A route search on a seven-dot map. Each step visits the cheapest dot not yet
 * visited and updates the cost to reach its neighbours. The costs and the order
 * are computed here, not typed in, so the picture cannot disagree with the method.
 */
export function routeSearchExplainer(): Draw {
  const nodes = [
    { id: 'A', x: 0.14, y: 0.55 },
    { id: 'C', x: 0.34, y: 0.3 },
    { id: 'D', x: 0.34, y: 0.8 },
    { id: 'E', x: 0.54, y: 0.52 },
    { id: 'F', x: 0.74, y: 0.27 },
    { id: 'G', x: 0.74, y: 0.8 },
    { id: 'B', x: 0.9, y: 0.52 },
  ];
  const edges: [string, string, number][] = [
    ['A', 'C', 4],
    ['A', 'D', 3],
    ['C', 'E', 3],
    ['D', 'E', 5],
    ['C', 'F', 7],
    ['E', 'F', 3],
    ['E', 'G', 4],
    ['D', 'G', 8],
    ['F', 'B', 3],
    ['G', 'B', 5],
  ];
  // Run the search once and keep a snapshot of the best-known costs after each visit.
  const cost = new Map<string, number>([['A', 0]]);
  const from = new Map<string, string>();
  const done: string[] = [];
  const steps: { visited: string[]; cost: Map<string, number> }[] = [];
  while (done.length < nodes.length) {
    let best: string | null = null;
    for (const [id, c] of cost) if (!done.includes(id) && (best === null || c < cost.get(best)!)) best = id;
    if (best === null) break;
    done.push(best);
    for (const [a, b, len] of edges) {
      const other = a === best ? b : b === best ? a : null;
      if (!other || done.includes(other)) continue;
      const c = cost.get(best)! + len;
      if (c < (cost.get(other) ?? Infinity)) {
        cost.set(other, c);
        from.set(other, best);
      }
    }
    steps.push({ visited: [...done], cost: new Map(cost) });
    if (best === 'B') break;
  }
  const path: string[] = ['B'];
  while (path[0] !== 'A') path.unshift(from.get(path[0]!)!);
  const total = cost.get('B')!;

  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const pos = (id: string) => {
      const n = nodes.find((x) => x.id === id)!;
      return { x: n.x * w, y: n.y * h * 0.92 + h * 0.04 };
    };
    // Timed to the line at 2.5 words a second: "Start at A" lands at 6 s, the visits run through
    // "each step, visit the cheapest dot...", B is reached as "when you reach B" is said, and the
    // route is traced on "trace back". The A-star sentence plays over the finished picture.
    const START = 6;
    const REACHED = 15.2;
    const TRACED = 16.4;
    const STEP = (REACHED - START) / (steps.length - 1);
    const k = Math.min(steps.length, Math.max(0, Math.floor((t - START) / STEP + 1e-6) + 1));
    const state = t < START ? null : steps[k - 1]!;
    const finished = k === steps.length && t > TRACED;
    const onPath = (a: string, b: string) => finished && path.some((p, i) => (p === a && path[i + 1] === b) || (p === b && path[i + 1] === a));

    for (const [a, b, len] of edges) {
      const p = pos(a);
      const q = pos(b);
      const hot = onPath(a, b);
      ctx.strokeStyle = hot ? WHITE : DIM;
      ctx.lineWidth = (hot ? 7 : 2.5) * u;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      const mx = (p.x + q.x) / 2;
      const my = (p.y + q.y) / 2;
      ctx.fillStyle = '#000000';
      ctx.fillRect(mx - 22 * u, my - 20 * u, 44 * u, 40 * u);
      text(ctx, String(len), mx, my, 30 * u, hot ? WHITE : GREY, 'center');
    }
    for (const n of nodes) {
      const p = pos(n.id);
      const visited = state?.visited.includes(n.id) ?? false;
      const current = state?.visited[state.visited.length - 1] === n.id && !finished;
      const known = state?.cost.get(n.id);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 34 * u, 0, Math.PI * 2);
      ctx.fillStyle = visited ? WHITE : '#000000';
      ctx.fill();
      ctx.strokeStyle = known !== undefined ? WHITE : DIM;
      ctx.lineWidth = (current ? 8 : 3) * u;
      ctx.stroke();
      text(ctx, n.id, p.x, p.y + 2 * u, 34 * u, visited ? '#000000' : known !== undefined ? WHITE : GREY, 'center');
      if (known !== undefined) text(ctx, `cost ${known}`, p.x, p.y - 62 * u, 28 * u, visited ? WHITE : GREY, 'center');
    }
    text(ctx, 'FINDING A ROUTE FROM A TO B', w * 0.06, h * 0.07, 30 * u, GREY);
    const line = !state
      ? 'The numbers on the roads are how long each one is.'
      : finished
        ? `Reached B. Shortest route: ${path.join(' > ')}, total ${total}.`
        : `Step ${k}: visit ${state.visited[state.visited.length - 1]}, the cheapest dot not yet visited.`;
    text(ctx, line, w * 0.06, h * 0.955, 32 * u, WHITE);
  };
}

/** A run of plain dots between two forks collapses into one link that is just as long. */
export function forkMapExplainer(): Draw {
  const lengths = [38, 42, 40, 45, 35, 41, 39];
  const total = lengths.reduce((a, b) => a + b, 0);
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const x0 = w * 0.12;
    const x1 = w * 0.88;
    const y = h * 0.5;
    const sum = lengths.reduce((a, b) => a + b, 0);
    const xs = [x0];
    for (const len of lengths) xs.push(xs[xs.length - 1]! + ((x1 - x0) * len) / sum);
    // Timed to the line at 2.5 words a second: the walk runs under "walk along it and add up the
    // length of every piece", the dots fade on "throw away the dots in the middle", and the single
    // link appears on "keep a single link".
    const WALK0 = 4.8;
    const WALK1 = 9.4;
    const walked = clamp01((t - WALK0) / (WALK1 - WALK0)) * lengths.length;
    const fade = clamp01((t - 9.8) / 2.4);
    const merged = t > 12.8;

    // Stubs of the side roads, so the two ends read as forks.
    ctx.strokeStyle = DIM;
    ctx.lineWidth = 3 * u;
    for (const x of [x0, x1]) {
      ctx.beginPath();
      ctx.moveTo(x, y - 170 * u);
      ctx.lineTo(x, y + 170 * u);
      ctx.stroke();
    }
    let running = 0;
    lengths.forEach((len, i) => {
      const a = xs[i]!;
      const b = xs[i + 1]!;
      const covered = clamp01(walked - i);
      ctx.strokeStyle = merged ? WHITE : DIM;
      ctx.lineWidth = (merged ? 8 : 3) * u;
      ctx.beginPath();
      ctx.moveTo(a, y);
      ctx.lineTo(b, y);
      ctx.stroke();
      if (covered > 0 && !merged) {
        ctx.strokeStyle = WHITE;
        ctx.lineWidth = 8 * u;
        ctx.beginPath();
        ctx.moveTo(a, y);
        ctx.lineTo(a + (b - a) * covered, y);
        ctx.stroke();
      }
      if (covered >= 1) running += len;
      if (!merged) text(ctx, `${len} m`, (a + b) / 2, y + 54 * u, 26 * u, covered >= 1 ? WHITE : GREY, 'center');
    });
    xs.forEach((x, i) => {
      const fork = i === 0 || i === xs.length - 1;
      if (fork) {
        text(ctx, '+', x, y, 84 * u, WHITE, 'center');
        text(ctx, 'FORK', x, y - 210 * u, 26 * u, GREY, 'center');
      } else if (fade < 1) {
        ctx.globalAlpha = 1 - fade;
        ctx.beginPath();
        ctx.arc(x, y, 11 * u, 0, Math.PI * 2);
        ctx.fillStyle = WHITE;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    });
    text(ctx, 'BUILDING THE FORK MAP', w * 0.06, h * 0.07, 30 * u, GREY);
    if (merged) {
      text(ctx, `1 link, ${total} m`, w / 2, y - 80 * u, 54 * u, WHITE, 'center');
      text(ctx, 'Six dots gone. The route through here is exactly as long as before.', w * 0.06, h * 0.955, 32 * u);
    } else if (t > WALK0) {
      text(ctx, `length so far: ${running} m`, w / 2, y - 80 * u, 44 * u, WHITE, 'center');
      text(ctx, 'Walk from one fork to the next, adding up every piece of road.', w * 0.06, h * 0.955, 32 * u);
    } else {
      text(ctx, 'One road between two forks: 7 pieces, 6 plain dots.', w * 0.06, h * 0.955, 32 * u);
    }
  };
}

/** A road compares how many cars it has with how many it wants, and spawns the difference. */
export function densityExplainer(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const TARGET = 4;
    // Two cars to start with. Two more arrive, then the road is full.
    const have = t < 7.5 ? 2 : t < 9 ? 3 : 4;
    const phase = t < 3 ? 'ask' : t < 6 ? 'count' : t < 10.5 ? 'spawn' : t < 14 ? 'recount' : 'full';
    const x0 = w * 0.1;
    const x1 = w * 0.9;
    const y = h * 0.5;
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 3 * u;
    for (const dy of [-60, 60]) {
      ctx.beginPath();
      ctx.moveTo(x0, y + dy * u);
      ctx.lineTo(x1, y + dy * u);
      ctx.stroke();
    }
    const slots = [0.2, 0.42, 0.62, 0.82];
    slots.forEach((f, i) => {
      const cx = x0 + (x1 - x0) * f;
      const present = i === 0 || i === 2 || (i === 1 && have >= 3) || (i === 3 && have >= 4);
      const fresh = (i === 1 && t >= 7.5 && t < 10.5) || (i === 3 && t >= 9 && t < 10.5);
      if (present) {
        ctx.fillStyle = WHITE;
        ctx.fillRect(cx - 62 * u, y - 30 * u, 124 * u, 60 * u);
        if (fresh) text(ctx, 'NEW', cx, y - 110 * u, 28 * u, WHITE, 'center');
      } else if (phase !== 'ask') {
        ctx.setLineDash([10 * u, 10 * u]);
        ctx.strokeStyle = GREY;
        ctx.strokeRect(cx - 62 * u, y - 30 * u, 124 * u, 60 * u);
        ctx.setLineDash([]);
      }
    });
    text(ctx, 'SHOULD THIS ROAD GET ANOTHER CAR?', w * 0.06, h * 0.07, 30 * u, GREY);
    text(ctx, `WANTS  ${TARGET}`, w * 0.1, h * 0.24, 54 * u, WHITE);
    if (phase !== 'ask') text(ctx, `HAS  ${have}`, w * 0.4, h * 0.24, 54 * u, WHITE);
    if ((phase === 'count' || phase === 'spawn') && have < TARGET) text(ctx, `SHORT BY  ${TARGET - have}`, w * 0.64, h * 0.24, 54 * u, WHITE);
    if (phase === 'recount' || phase === 'full') text(ctx, 'FULL', w * 0.64, h * 0.24, 54 * u, WHITE);
    const line =
      phase === 'ask'
        ? 'Every road in the bubble has a target for how busy it should be.'
        : phase === 'count'
          ? 'Count the cars already on it.'
          : phase === 'spawn'
            ? 'Short by two, so two cars are added, just out of view.'
            : 'Count again. Wants four, has four. Nothing spawns.';
    text(ctx, line, w * 0.06, h * 0.955, 32 * u);
  };
}

/** The three tests behind a vision cone: close enough, inside the angle, nothing in the way. */
export function lineOfSightExplainer(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const cop = { x: w * 0.2, y: h * 0.55 };
    const range = w * 0.42;
    const half = 0.5;
    const building = { x: w * 0.38, y: h * 0.56, w: w * 0.1, h: h * 0.2 };
    // Four places the car stops, one per case.
    const spots = [
      { x: w * 0.78, y: h * 0.5, far: true, wide: false, blocked: false, label: 'Too far away.' },
      { x: w * 0.36, y: h * 0.2, far: false, wide: true, blocked: false, label: 'Close enough, but outside the angle the officer is facing.' },
      { x: w * 0.56, y: h * 0.68, far: false, wide: false, blocked: true, label: 'Close, and inside the cone, but a building is in the way.' },
      { x: w * 0.5, y: h * 0.44, far: false, wide: false, blocked: false, label: 'Close, inside the cone, nothing in the way. Seen.' },
    ];
    const HOLD = 4.4;
    const START = 1.5;
    const i = Math.min(spots.length - 1, Math.max(0, Math.floor((t - START) / HOLD)));
    const into = clamp01((t - START - i * HOLD) / 0.9);
    const prev = spots[Math.max(0, i - 1)]!;
    const spot = spots[i]!;
    const car = { x: prev.x + (spot.x - prev.x) * into, y: prev.y + (spot.y - prev.y) * into };
    const settled = into >= 1 && t >= START;
    const seen = settled && !spot.far && !spot.wide && !spot.blocked;

    // The cone.
    ctx.beginPath();
    ctx.moveTo(cop.x, cop.y);
    ctx.arc(cop.x, cop.y, range, -half, half);
    ctx.closePath();
    ctx.fillStyle = seen ? 'rgba(255,59,48,0.25)' : 'rgba(255,255,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = seen ? RED : GREY;
    ctx.lineWidth = 2.5 * u;
    ctx.stroke();
    // The building.
    ctx.fillStyle = '#000000';
    ctx.fillRect(building.x, building.y, building.w, building.h);
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 3 * u;
    ctx.strokeRect(building.x, building.y, building.w, building.h);
    text(ctx, 'BUILDING', building.x + building.w / 2, building.y + building.h / 2, 22 * u, GREY, 'center');
    // The straight line between them, cut short where the building stops it.
    if (settled && !spot.far && !spot.wide) {
      let end = car;
      if (spot.blocked) {
        const k = (building.x - cop.x) / (car.x - cop.x);
        end = { x: building.x, y: cop.y + (car.y - cop.y) * k };
      }
      ctx.strokeStyle = spot.blocked ? GREY : RED;
      ctx.lineWidth = 4 * u;
      ctx.setLineDash(spot.blocked ? [12 * u, 10 * u] : []);
      ctx.beginPath();
      ctx.moveTo(cop.x, cop.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      ctx.setLineDash([]);
      if (spot.blocked) text(ctx, 'x', end.x, end.y, 44 * u, WHITE, 'center');
    }
    text(ctx, 'P', cop.x, cop.y, 54 * u, WHITE, 'center');
    text(ctx, '@', car.x, car.y, 60 * u, seen ? RED : WHITE, 'center');

    // The three tests, ticked off for the current spot.
    const bx = w * 0.7;
    const by = h * 0.72;
    const mark = (ok: boolean | null) => (ok === null ? '[ ]' : ok ? '[x]' : '[ ]');
    const close = settled ? !spot.far : null;
    const inAngle = settled && !spot.far ? !spot.wide : null;
    const clearLine = settled && !spot.far && !spot.wide ? !spot.blocked : null;
    text(ctx, `${mark(close)} close enough`, bx, by, 30 * u, close ? WHITE : GREY);
    text(ctx, `${mark(inAngle)} inside the cone`, bx, by + 48 * u, 30 * u, inAngle ? WHITE : GREY);
    text(ctx, `${mark(clearLine)} nothing in the way`, bx, by + 96 * u, 30 * u, clearLine ? WHITE : GREY);

    text(ctx, 'CAN THIS OFFICER SEE THE CAR?', w * 0.06, h * 0.07, 30 * u, GREY);
    text(ctx, settled ? spot.label : 'Three tests, in order.', w * 0.06, h * 0.955, 32 * u, seen ? RED : WHITE);
  };
}
