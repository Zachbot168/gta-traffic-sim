/**
 * Stick-figure cutaways. Same white-on-black line style as the diagrams, used for the story
 * beats the simulation cannot act out. Every time below is in the shot's design time, where
 * the line is read at 2.5 words a second, so word k of the line is spoken at k / 2.5 seconds.
 * The recorder maps that onto the real voice.
 */
import { MONO_FONT } from '../src/render/render-mono';

type Ctx = CanvasRenderingContext2D;
type Draw = (ctx: Ctx, t: number, w: number, h: number) => void;
const WHITE = '#ffffff';
const GREY = '#8a8a8a';
const DIM = '#4a4a4a';
const RED = '#ff3b30';

const clamp01 = (k: number) => Math.max(0, Math.min(1, k));
const ease = (k: number) => {
  const c = clamp01(k);
  return c * c * (3 - 2 * c);
};
/** 0 before `at`, rising to 1 over `over` seconds. */
const since = (t: number, at: number, over = 0.4) => ease((t - at) / over);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

function clear(ctx: Ctx, w: number, h: number): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  ctx.setLineDash([]);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

function text(ctx: Ctx, s: string, x: number, y: number, px: number, color = WHITE, align: CanvasTextAlign = 'center'): void {
  ctx.font = `700 ${px}px ${MONO_FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function line(ctx: Ctx, pts: [number, number][], width: number, color = WHITE): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function arrow(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, width: number, color = WHITE): void {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const head = width * 4;
  line(ctx, [[x0, y0], [x1, y1]], width, color);
  line(ctx, [[x1 - head * Math.cos(a - 0.5), y1 - head * Math.sin(a - 0.5)], [x1, y1], [x1 - head * Math.cos(a + 0.5), y1 - head * Math.sin(a + 0.5)]], width, color);
}

interface Pose {
  /** Arm angles in radians from straight down, positive swings outward. */
  left?: number;
  right?: number;
  /** 0 standing, 1 crouched. */
  crouch?: number;
  color?: string;
}

/** A stick figure standing on (x, y), `s` pixels tall. */
function person(ctx: Ctx, x: number, y: number, s: number, pose: Pose = {}): void {
  const color = pose.color ?? WHITE;
  const lw = Math.max(3, s * 0.045);
  const crouch = pose.crouch ?? 0;
  const hip = y - s * lerp(0.42, 0.22, crouch);
  const neck = hip - s * lerp(0.33, 0.26, crouch);
  const head = s * 0.11;
  const knee = s * 0.12 * crouch;
  line(ctx, [[x - s * 0.13, y], [x - s * 0.06 - knee, (hip + y) / 2], [x, hip]], lw, color);
  line(ctx, [[x + s * 0.13, y], [x + s * 0.06 + knee, (hip + y) / 2], [x, hip]], lw, color);
  line(ctx, [[x, hip], [x, neck]], lw, color);
  const arm = s * 0.28;
  const shoulder = neck + s * 0.04;
  const l = pose.left ?? 0.35;
  const r = pose.right ?? 0.35;
  line(ctx, [[x, shoulder], [x - Math.sin(l) * arm, shoulder + Math.cos(l) * arm]], lw, color);
  line(ctx, [[x, shoulder], [x + Math.sin(r) * arm, shoulder + Math.cos(r) * arm]], lw, color);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, neck - head, head, 0, Math.PI * 2);
  ctx.stroke();
}

/** A side-on car sitting on (x, y), `s` pixels long, driven by a stick head. */
function car(ctx: Ctx, x: number, y: number, s: number, opts: { cop?: boolean; color?: string; flip?: boolean; lights?: boolean } = {}): void {
  const color = opts.color ?? WHITE;
  const lw = Math.max(3, s * 0.035);
  const dir = opts.flip ? -1 : 1;
  const wheel = s * 0.11;
  const top = y - wheel - s * 0.22;
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.roundRect(x - s / 2, top, s, s * 0.22, s * 0.05);
  ctx.stroke();
  // Cabin, with the driver's head in the window.
  line(ctx, [[x - dir * s * 0.28, top], [x - dir * s * 0.18, top - s * 0.17], [x + dir * s * 0.14, top - s * 0.17], [x + dir * s * 0.24, top]], lw, color);
  ctx.beginPath();
  ctx.arc(x - dir * s * 0.02, top - s * 0.07, s * 0.055, 0, Math.PI * 2);
  ctx.stroke();
  for (const dx of [-0.28, 0.28]) {
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(x + dx * s, y - wheel, wheel, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (opts.cop) {
    ctx.fillStyle = opts.lights ? RED : color;
    ctx.fillRect(x - s * 0.06, top - s * 0.17 - s * 0.07, s * 0.12, s * 0.055);
    text(ctx, 'POLICE', x, top + s * 0.115, s * 0.1, color);
  }
}

function building(ctx: Ctx, x: number, y: number, bw: number, bh: number, label?: string): void {
  ctx.fillStyle = '#000000';
  ctx.fillRect(x - bw / 2, y - bh, bw, bh);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = Math.max(3, bw * 0.015);
  ctx.strokeRect(x - bw / 2, y - bh, bw, bh);
  ctx.strokeStyle = DIM;
  ctx.lineWidth = Math.max(2, bw * 0.008);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const ww = bw * 0.16;
      ctx.strokeRect(x - bw / 2 + bw * 0.13 + c * bw * 0.29, y - bh + bh * 0.1 + r * bh * 0.28, ww, bh * 0.16);
    }
  }
  if (label) text(ctx, label, x, y - bh - bw * 0.09, bw * 0.09, GREY);
}

function ground(ctx: Ctx, w: number, y: number): void {
  line(ctx, [[w * 0.04, y], [w * 0.96, y]], 3, DIM);
}

function thought(ctx: Ctx, x: number, y: number, s: string, px: number, k: number, color = WHITE): void {
  if (k <= 0) return;
  ctx.globalAlpha = k;
  ctx.font = `700 ${px}px ${MONO_FONT}`;
  const bw = ctx.measureText(s).width + px * 1.4;
  const bh = px * 2.1;
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, px * 0.09);
  ctx.beginPath();
  ctx.roundRect(x - bw / 2, y - bh, bw, bh, bh / 2);
  ctx.fill();
  ctx.stroke();
  for (const [dx, dy, r] of [[-0.25, 0.35, 0.16], [-0.42, 0.75, 0.1]] as const) {
    ctx.beginPath();
    ctx.arc(x + dx * px * 2, y + dy * px, r * px, 0, Math.PI * 2);
    ctx.stroke();
  }
  text(ctx, s, x, y - bh / 2, px, color);
  ctx.globalAlpha = 1;
}

/**
 * H-01. You park behind a building, sure you have lost them, and the police drive straight to you.
 *   "parked behind a building" 1.2 to 2.6   "sure the cops had lost you" 3.6 to 5.8
 *   "watched them drive straight to you anyway" 6.4 to 9.0   "you weren't imagining it" 9.2 on
 */
export function parkedAndFound(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const gy = h * 0.74;
    ground(ctx, w, gy);
    const bx = w * 0.5;
    const spot = w * 0.76;
    // Your car comes in from the left, passes behind the building and stops on the far side of it.
    const inK = ease((t - 0.1) / 2.3);
    const me = lerp(-w * 0.1, spot, inK);
    const copK = ease((t - 6.4) / 2.4);
    const cop = lerp(-w * 0.15, spot - 215 * u, copK);
    // The straight line they drive along, drawn as they come.
    if (t > 6.4) {
      ctx.setLineDash([18 * u, 14 * u]);
      line(ctx, [[w * 0.04, gy - 150 * u], [Math.max(w * 0.04, cop + 110 * u), gy - 150 * u]], 4 * u, RED);
      ctx.setLineDash([]);
    }
    car(ctx, me, gy, 190 * u);
    if (t > 6.4) car(ctx, cop, gy, 190 * u, { cop: true, lights: Math.floor(t * 6) % 2 === 0, color: WHITE });
    // The building stands in front of both, so it hides whatever is behind it.
    building(ctx, bx, gy, 300 * u, 420 * u);
    // Once parked the car is drawn again in front, to the right of the building, where you can see it.
    if (inK >= 1) car(ctx, spot, gy, 190 * u);
    // You get out. Relief, then not.
    if (t > 2.7) {
      const relief = since(t, 3.7, 0.3) * (1 - since(t, 8.3, 0.2));
      const shock = since(t, 8.5, 0.15);
      const arms = shock > 0 ? 1.9 : lerp(0.35, 2.8, relief);
      person(ctx, spot + 170 * u, gy, 230 * u, { left: arms, right: arms });
    }
    thought(ctx, spot + 190 * u, gy - 330 * u, 'lost them.', 44 * u, since(t, 3.7) * (1 - since(t, 8.3, 0.3)));
    if (t > 8.6) text(ctx, '!', spot + 170 * u, gy - 330 * u, 120 * u, RED);
    const k = since(t, 9.3, 0.5);
    if (k > 0) {
      ctx.globalAlpha = k;
      text(ctx, "YOU WEREN'T IMAGINING IT.", w / 2, h * 0.9, 50 * u, WHITE);
      ctx.globalAlpha = 1;
    }
    text(ctx, 'EVERY GTA PLAYER, AT SOME POINT', w * 0.04, h * 0.07, 28 * u, GREY, 'left');
  };
}

function rocket(ctx: Ctx, x: number, y: number, s: number, flame: number): void {
  const lw = Math.max(3, s * 0.05);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.3, y - s * 0.6, x + s * 0.22, y);
  ctx.lineTo(x - s * 0.22, y);
  ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.6, x, y - s);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - s * 0.55, s * 0.09, 0, Math.PI * 2);
  ctx.stroke();
  line(ctx, [[x - s * 0.22, y - s * 0.25], [x - s * 0.42, y + s * 0.08], [x - s * 0.22, y]], lw);
  line(ctx, [[x + s * 0.22, y - s * 0.25], [x + s * 0.42, y + s * 0.08], [x + s * 0.22, y]], lw);
  if (flame > 0) {
    const f = s * (0.35 + 0.15 * Math.sin(flame * 40));
    line(ctx, [[x - s * 0.12, y + s * 0.05], [x, y + f], [x + s * 0.12, y + s * 0.05]], lw, RED);
  }
}

function bag(ctx: Ctx, x: number, y: number, s: number): void {
  const lw = Math.max(3, s * 0.05);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.36, y - s * 0.72);
  ctx.lineTo(x + s * 0.36, y - s * 0.72);
  ctx.lineTo(x + s * 0.44, y);
  ctx.lineTo(x - s * 0.44, y);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - s * 0.72, s * 0.19, Math.PI, 0);
  ctx.stroke();
}

/**
 * H-05, first three seconds. "I'm Zach" 0 to 0.8, "NASA" at 1.6, "Shopify" at 2.4.
 * A plain rocket and a plain shopping bag with the names as text, not either company's logo.
 */
export function meetZach(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const gy = h * 0.72;
    ground(ctx, w, gy);
    const wave = 2.5 + 0.45 * Math.sin(t * 9);
    person(ctx, w / 2, gy, 330 * u, { right: t < 1.5 ? wave : 0.35, left: 0.35 });
    const me = since(t, 0.25, 0.3);
    if (me > 0) {
      ctx.globalAlpha = me;
      text(ctx, 'ZACH', w / 2 + 300 * u, gy - 430 * u, 64 * u);
      arrow(ctx, w / 2 + 215 * u, gy - 400 * u, w / 2 + 60 * u, gy - 330 * u, 6 * u);
      ctx.globalAlpha = 1;
    }
    const n = since(t, 1.5, 0.3);
    if (n > 0) {
      const lift = Math.max(0, t - 1.9) * 60 * u;
      ctx.globalAlpha = n;
      rocket(ctx, w * 0.24, gy - 30 * u - lift, 210 * u, t > 1.9 ? t : 0);
      text(ctx, 'NASA', w * 0.24, gy + 80 * u, 56 * u);
      ctx.globalAlpha = 1;
    }
    const s = since(t, 2.3, 0.3);
    if (s > 0) {
      const drop = (1 - ease((t - 2.3) / 0.35)) * 260 * u;
      ctx.globalAlpha = s;
      bag(ctx, w * 0.76, gy - 20 * u - drop, 190 * u);
      text(ctx, 'SHOPIFY', w * 0.76, gy + 80 * u, 56 * u);
      ctx.globalAlpha = 1;
    }
    const e = since(t, 2.75, 0.3);
    if (e > 0) {
      ctx.globalAlpha = e;
      text(ctx, 'ex engineer', w / 2, gy + 80 * u, 44 * u, GREY);
      ctx.globalAlpha = 1;
    }
  };
}

/**
 * L4-02. A clerk on the street counts the cars near him by straight-line distance.
 *   "count nearby is a straight line distance" 1.6 to 4.4   "the patent shows why that breaks" 4.4 to 6.8
 *   "a car up on a highway overpass" 6.8 to 9.6   "gets counted as if it were on the street underneath" 9.6 to 13.6
 *   "even though the two roads never connect" 13.6 on
 */
export function overpassClerk(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const gy = h * 0.8;
    const deck = h * 0.36;
    const cx = w * 0.5;
    const R = 430 * u;
    text(ctx, 'COUNTING THE CARS NEAR ONE SPOT', w * 0.04, h * 0.07, 28 * u, GREY, 'left');
    ground(ctx, w, gy);
    text(ctx, 'STREET', w * 0.06, gy + 40 * u, 26 * u, GREY, 'left');
    // The overpass: a deck on pillars, with no ramp down to the street.
    const up = since(t, 6.6, 0.6);
    if (up > 0) {
      ctx.globalAlpha = up;
      line(ctx, [[w * 0.04, deck], [w * 0.96, deck]], 6 * u);
      for (const px of [0.14, 0.38, 0.62, 0.86]) line(ctx, [[w * px, deck], [w * px, gy]], 4 * u, DIM);
      text(ctx, 'HIGHWAY OVERPASS', w * 0.06, deck - 150 * u, 26 * u, GREY, 'left');
      ctx.globalAlpha = 1;
    }
    // The counting circle.
    const ring = since(t, 1.8, 0.8);
    if (ring > 0) {
      ctx.setLineDash([14 * u, 12 * u]);
      ctx.strokeStyle = GREY;
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.arc(cx, gy - 100 * u, R * ring, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (ring >= 1) {
        line(ctx, [[cx, gy - 100 * u], [cx + R * 0.7, gy - 100 * u - R * 0.7]], 2 * u, DIM);
        text(ctx, 'straight line', cx + R * 0.36 + 70 * u, gy - 100 * u - R * 0.36, 26 * u, GREY, 'left');
      }
    }
    // Two cars on the street inside the circle.
    car(ctx, cx - 270 * u, gy, 150 * u);
    car(ctx, cx + 330 * u, gy, 150 * u, { flip: true });
    // The highway car drives onto the deck and stops overhead.
    const hk = ease((t - 7.2) / 2.2);
    const hx = lerp(-w * 0.1, cx + 150 * u, hk);
    const wrong = t > 10.2;
    if (t > 7.2) car(ctx, hx, deck - 3 * u, 150 * u, { color: wrong ? RED : WHITE });
    // The clerk and his tally.
    person(ctx, cx, gy, 210 * u, { right: t > 2.6 ? 2.2 : 0.35, left: 0.9 });
    const n = t < 2.8 ? 0 : t < 3.5 ? 1 : wrong ? 3 : 2;
    const tx = cx - 390 * u;
    const ty = gy - 330 * u;
    if (t > 2.6) {
      ctx.strokeStyle = wrong ? RED : WHITE;
      ctx.lineWidth = 4 * u;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.roundRect(tx - 20 * u, ty - 60 * u, 330 * u, 120 * u, 10 * u);
      ctx.fill();
      ctx.stroke();
      text(ctx, `NEARBY: ${n}`, tx, ty - 22 * u, 40 * u, wrong ? RED : WHITE, 'left');
      text(ctx, wrong ? 'FULL. NO NEW CAR.' : 'ROOM FOR 3', tx, ty + 26 * u, 26 * u, wrong ? RED : GREY, 'left');
    }
    if (wrong) {
      // A ghost of the highway car, dropped onto the street where the count thinks it is.
      const g = since(t, 10.2, 0.6);
      ctx.globalAlpha = 0.55 * g;
      ctx.setLineDash([10 * u, 8 * u]);
      car(ctx, hx, gy, 150 * u, { color: RED });
      line(ctx, [[hx, deck + 10 * u], [hx, gy - 110 * u]], 3 * u, RED);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    const never = since(t, 13.6, 0.5);
    if (never > 0) {
      ctx.globalAlpha = never;
      text(ctx, 'NO ROAD JOINS THESE TWO', w / 2, h * 0.945, 44 * u, WHITE);
      ctx.globalAlpha = 1;
    }
    const why = since(t, 4.6, 0.4) * (1 - since(t, 6.6, 0.3));
    if (why > 0) {
      ctx.globalAlpha = why;
      text(ctx, 'so far so good', w / 2, h * 0.93, 40 * u, GREY);
      ctx.globalAlpha = 1;
    }
  };
}

/**
 * L5-07. The five escape plans, one small scene each.
 *   highway 3.2   straight line 4.8   break sight and keep moving 7.2   turn at every junction 10.0
 *   break sight and hide 11.8   "pick one now" 14.4
 */
export function fivePlans(): Draw {
  const panels: { at: number; label: string[]; scene: (ctx: Ctx, x: number, y: number, u: number, k: number, t: number) => void }[] = [
    {
      at: 3.2,
      label: ['HEAD FOR', 'THE HIGHWAY'],
      scene: (ctx, x, y, u, k) => {
        line(ctx, [[x - 150 * u, y - 120 * u], [x + 150 * u, y - 120 * u]], 5 * u);
        for (const dx of [-110, 110]) line(ctx, [[x + dx * u, y - 120 * u], [x + dx * u, y]], 3 * u, DIM);
        car(ctx, x - 90 * u + 180 * u * k, y - 122 * u, 110 * u);
        line(ctx, [[x - 150 * u, y], [x + 150 * u, y]], 3 * u, DIM);
      },
    },
    {
      at: 4.8,
      label: ['FLOOR IT IN A', 'STRAIGHT LINE'],
      scene: (ctx, x, y, u, k) => {
        line(ctx, [[x - 150 * u, y], [x + 150 * u, y]], 3 * u, DIM);
        car(ctx, x - 90 * u + 60 * u * k, y, 110 * u);
        arrow(ctx, x + 10 * u, y - 150 * u, x + 10 * u + 130 * u * k, y - 150 * u, 5 * u);
      },
    },
    {
      at: 7.2,
      label: ['BREAK SIGHT,', 'KEEP MOVING'],
      scene: (ctx, x, y, u, k) => {
        line(ctx, [[x - 150 * u, y], [x + 150 * u, y]], 3 * u, DIM);
        car(ctx, x - 120 * u + 240 * u * k, y, 100 * u);
        building(ctx, x - 20 * u, y, 110 * u, 190 * u);
      },
    },
    {
      at: 10.0,
      label: ['TURN AT EVERY', 'JUNCTION'],
      scene: (ctx, x, y, u, k) => {
        const pts: [number, number][] = [[-130, 0], [-60, 0], [-60, -90], [20, -90], [20, -180], [110, -180]];
        const shown = 1 + Math.floor(k * (pts.length - 1) + 1e-6);
        line(ctx, pts.slice(0, shown).map(([px, py]) => [x + px * u, y - 20 * u + py * u]), 5 * u);
        const [ex, ey] = pts[shown - 1]!;
        ctx.fillStyle = WHITE;
        ctx.beginPath();
        ctx.arc(x + ex * u, y - 20 * u + ey * u, 11 * u, 0, Math.PI * 2);
        ctx.fill();
      },
    },
    {
      at: 11.8,
      label: ['BREAK SIGHT,', 'THEN HIDE'],
      scene: (ctx, x, y, u, k, t) => {
        line(ctx, [[x - 150 * u, y], [x + 150 * u, y]], 3 * u, DIM);
        person(ctx, x + 60 * u, y, 150 * u, { crouch: k, left: 0.2, right: 0.2 });
        building(ctx, x - 30 * u, y, 120 * u, 200 * u);
        if (k >= 1 && Math.floor(t * 2) % 2 === 0) text(ctx, 'shh', x + 110 * u, y - 170 * u, 30 * u, GREY);
      },
    },
  ];
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    text(ctx, 'FIVE WAYS TO RUN', w / 2, h * 0.11, 54 * u, since(t, 0.3) > 0 ? WHITE : '#000000');
    const pick = since(t, 14.4, 0.4);
    panels.forEach((p, i) => {
      const k = since(t, p.at, 0.35);
      if (k <= 0) return;
      const x = w * (0.11 + i * 0.195);
      const y = h * 0.62;
      ctx.globalAlpha = k;
      text(ctx, String(i + 1), x, h * 0.25, 64 * u, GREY);
      p.scene(ctx, x, y, u, ease((t - p.at - 0.2) / 1.6), t);
      p.label.forEach((l, j) => text(ctx, l, x, y + (70 + j * 40) * u, 28 * u, WHITE));
      ctx.globalAlpha = 1;
    });
    if (pick > 0) {
      ctx.globalAlpha = pick;
      text(ctx, 'PICK ONE.', w / 2, h * 0.92, 60 * u, WHITE);
      ctx.globalAlpha = 1;
    }
  };
}
