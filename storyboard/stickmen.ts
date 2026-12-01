/**
 * Stick-figure cutaways. Same white-on-black line style as the diagrams, used for the story
 * beats the simulation cannot act out. Every time below is in the shot's design time, where
 * the line is read at 2.5 words a second, so word k of the line is spoken at k / 2.5 seconds.
 * The recorder maps that onto the real voice.
 */
import { MONO_FONT } from "../src/render/render-mono";

type Ctx = CanvasRenderingContext2D;
type Draw = (ctx: Ctx, t: number, w: number, h: number) => void;
const WHITE = "#ffffff";
const GREY = "#8a8a8a";
const DIM = "#4a4a4a";
const RED = "#ff3b30";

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
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, h);
  ctx.setLineDash([]);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

function text(
  ctx: Ctx,
  s: string,
  x: number,
  y: number,
  px: number,
  color = WHITE,
  align: CanvasTextAlign = "center",
): void {
  ctx.font = `700 ${px}px ${MONO_FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(s, x, y);
}

function line(
  ctx: Ctx,
  pts: [number, number][],
  width: number,
  color = WHITE,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function arrow(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  width: number,
  color = WHITE,
): void {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const head = width * 4;
  line(
    ctx,
    [
      [x0, y0],
      [x1, y1],
    ],
    width,
    color,
  );
  line(
    ctx,
    [
      [x1 - head * Math.cos(a - 0.5), y1 - head * Math.sin(a - 0.5)],
      [x1, y1],
      [x1 - head * Math.cos(a + 0.5), y1 - head * Math.sin(a + 0.5)],
    ],
    width,
    color,
  );
}

interface Pose {
  /** Arm angles in radians from straight down, positive swings outward. */
  left?: number;
  right?: number;
  /** 0 standing, 1 crouched. */
  crouch?: number;
  color?: string;
  /** A police cap. */
  hat?: boolean;
}

/** A stick figure standing on (x, y), `s` pixels tall. */
function person(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  pose: Pose = {},
): void {
  const color = pose.color ?? WHITE;
  const lw = Math.max(3, s * 0.045);
  const crouch = pose.crouch ?? 0;
  const hip = y - s * lerp(0.42, 0.22, crouch);
  const neck = hip - s * lerp(0.33, 0.26, crouch);
  const head = s * 0.11;
  const knee = s * 0.12 * crouch;
  line(
    ctx,
    [
      [x - s * 0.13, y],
      [x - s * 0.06 - knee, (hip + y) / 2],
      [x, hip],
    ],
    lw,
    color,
  );
  line(
    ctx,
    [
      [x + s * 0.13, y],
      [x + s * 0.06 + knee, (hip + y) / 2],
      [x, hip],
    ],
    lw,
    color,
  );
  line(
    ctx,
    [
      [x, hip],
      [x, neck],
    ],
    lw,
    color,
  );
  const arm = s * 0.28;
  const shoulder = neck + s * 0.04;
  const l = pose.left ?? 0.35;
  const r = pose.right ?? 0.35;
  line(
    ctx,
    [
      [x, shoulder],
      [x - Math.sin(l) * arm, shoulder + Math.cos(l) * arm],
    ],
    lw,
    color,
  );
  line(
    ctx,
    [
      [x, shoulder],
      [x + Math.sin(r) * arm, shoulder + Math.cos(r) * arm],
    ],
    lw,
    color,
  );
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, neck - head, head, 0, Math.PI * 2);
  ctx.stroke();
  if (pose.hat) {
    ctx.fillStyle = color;
    ctx.fillRect(x - head * 1.05, neck - head * 2.25, head * 2.1, head * 0.55);
    ctx.fillRect(x - head * 1.5, neck - head * 1.75, head * 3, head * 0.22);
  }
}

/** A side-on car sitting on (x, y), `s` pixels long, driven by a stick head. */
function car(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  opts: {
    cop?: boolean;
    color?: string;
    flip?: boolean;
    lights?: boolean;
  } = {},
): void {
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
  line(
    ctx,
    [
      [x - dir * s * 0.28, top],
      [x - dir * s * 0.18, top - s * 0.17],
      [x + dir * s * 0.14, top - s * 0.17],
      [x + dir * s * 0.24, top],
    ],
    lw,
    color,
  );
  ctx.beginPath();
  ctx.arc(x - dir * s * 0.02, top - s * 0.07, s * 0.055, 0, Math.PI * 2);
  ctx.stroke();
  for (const dx of [-0.28, 0.28]) {
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.arc(x + dx * s, y - wheel, wheel, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (opts.cop) {
    ctx.fillStyle = opts.lights ? RED : color;
    ctx.fillRect(x - s * 0.06, top - s * 0.17 - s * 0.07, s * 0.12, s * 0.055);
    text(ctx, "POLICE", x, top + s * 0.115, s * 0.1, color);
  }
}

function building(
  ctx: Ctx,
  x: number,
  y: number,
  bw: number,
  bh: number,
  label?: string,
): void {
  ctx.fillStyle = "#000000";
  ctx.fillRect(x - bw / 2, y - bh, bw, bh);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = Math.max(3, bw * 0.015);
  ctx.strokeRect(x - bw / 2, y - bh, bw, bh);
  ctx.strokeStyle = DIM;
  ctx.lineWidth = Math.max(2, bw * 0.008);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const ww = bw * 0.16;
      ctx.strokeRect(
        x - bw / 2 + bw * 0.13 + c * bw * 0.29,
        y - bh + bh * 0.1 + r * bh * 0.28,
        ww,
        bh * 0.16,
      );
    }
  }
  if (label) text(ctx, label, x, y - bh - bw * 0.09, bw * 0.09, GREY);
}

function ground(ctx: Ctx, w: number, y: number): void {
  line(
    ctx,
    [
      [w * 0.04, y],
      [w * 0.96, y],
    ],
    3,
    DIM,
  );
}

function thought(
  ctx: Ctx,
  x: number,
  y: number,
  s: string,
  px: number,
  k: number,
  color = WHITE,
): void {
  if (k <= 0) return;
  ctx.globalAlpha = k;
  ctx.font = `700 ${px}px ${MONO_FONT}`;
  const bw = ctx.measureText(s).width + px * 1.4;
  const bh = px * 2.1;
  ctx.fillStyle = "#000000";
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, px * 0.09);
  ctx.beginPath();
  ctx.roundRect(x - bw / 2, y - bh, bw, bh, bh / 2);
  ctx.fill();
  ctx.stroke();
  for (const [dx, dy, r] of [
    [-0.25, 0.35, 0.16],
    [-0.42, 0.75, 0.1],
  ] as const) {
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
      line(
        ctx,
        [
          [w * 0.04, gy - 150 * u],
          [Math.max(w * 0.04, cop + 110 * u), gy - 150 * u],
        ],
        4 * u,
        RED,
      );
      ctx.setLineDash([]);
    }
    car(ctx, me, gy, 190 * u);
    if (t > 6.4)
      car(ctx, cop, gy, 190 * u, {
        cop: true,
        lights: Math.floor(t * 6) % 2 === 0,
        color: WHITE,
      });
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
    thought(
      ctx,
      spot + 190 * u,
      gy - 330 * u,
      "lost them.",
      44 * u,
      since(t, 3.7) * (1 - since(t, 8.3, 0.3)),
    );
    if (t > 8.6) text(ctx, "!", spot + 170 * u, gy - 330 * u, 120 * u, RED);
    const k = since(t, 9.3, 0.5);
    if (k > 0) {
      ctx.globalAlpha = k;
      text(ctx, "YOU WEREN'T IMAGINING IT.", w / 2, h * 0.9, 50 * u, WHITE);
      ctx.globalAlpha = 1;
    }
    text(
      ctx,
      "EVERY GTA PLAYER, AT SOME POINT",
      w * 0.04,
      h * 0.07,
      28 * u,
      GREY,
      "left",
    );
  };
}

function rocket(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  flame: number,
): void {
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
  line(
    ctx,
    [
      [x - s * 0.22, y - s * 0.25],
      [x - s * 0.42, y + s * 0.08],
      [x - s * 0.22, y],
    ],
    lw,
  );
  line(
    ctx,
    [
      [x + s * 0.22, y - s * 0.25],
      [x + s * 0.42, y + s * 0.08],
      [x + s * 0.22, y],
    ],
    lw,
  );
  if (flame > 0) {
    const f = s * (0.35 + 0.15 * Math.sin(flame * 40));
    line(
      ctx,
      [
        [x - s * 0.12, y + s * 0.05],
        [x, y + f],
        [x + s * 0.12, y + s * 0.05],
      ],
      lw,
      RED,
    );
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
    person(ctx, w / 2, gy, 330 * u, {
      right: t < 1.5 ? wave : 0.35,
      left: 0.35,
    });
    const me = since(t, 0.25, 0.3);
    if (me > 0) {
      ctx.globalAlpha = me;
      text(ctx, "ZACH", w / 2 + 300 * u, gy - 430 * u, 64 * u);
      arrow(
        ctx,
        w / 2 + 215 * u,
        gy - 400 * u,
        w / 2 + 60 * u,
        gy - 330 * u,
        6 * u,
      );
      ctx.globalAlpha = 1;
    }
    const n = since(t, 1.5, 0.3);
    if (n > 0) {
      const lift = Math.max(0, t - 1.9) * 60 * u;
      ctx.globalAlpha = n;
      rocket(ctx, w * 0.24, gy - 30 * u - lift, 210 * u, t > 1.9 ? t : 0);
      text(ctx, "NASA", w * 0.24, gy + 80 * u, 56 * u);
      ctx.globalAlpha = 1;
    }
    const s = since(t, 2.3, 0.3);
    if (s > 0) {
      const drop = (1 - ease((t - 2.3) / 0.35)) * 260 * u;
      ctx.globalAlpha = s;
      bag(ctx, w * 0.76, gy - 20 * u - drop, 190 * u);
      text(ctx, "SHOPIFY", w * 0.76, gy + 80 * u, 56 * u);
      ctx.globalAlpha = 1;
    }
    const e = since(t, 2.75, 0.3);
    if (e > 0) {
      ctx.globalAlpha = e;
      text(ctx, "ex engineer", w / 2, gy + 80 * u, 44 * u, GREY);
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
    text(
      ctx,
      "COUNTING THE CARS NEAR ONE SPOT",
      w * 0.04,
      h * 0.07,
      28 * u,
      GREY,
      "left",
    );
    ground(ctx, w, gy);
    text(ctx, "STREET", w * 0.06, gy + 40 * u, 26 * u, GREY, "left");
    // The overpass: a deck on pillars, with no ramp down to the street.
    const up = since(t, 6.6, 0.6);
    if (up > 0) {
      ctx.globalAlpha = up;
      line(
        ctx,
        [
          [w * 0.04, deck],
          [w * 0.96, deck],
        ],
        6 * u,
      );
      for (const px of [0.14, 0.38, 0.62, 0.86])
        line(
          ctx,
          [
            [w * px, deck],
            [w * px, gy],
          ],
          4 * u,
          DIM,
        );
      text(
        ctx,
        "HIGHWAY OVERPASS",
        w * 0.06,
        deck - 150 * u,
        26 * u,
        GREY,
        "left",
      );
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
        line(
          ctx,
          [
            [cx, gy - 100 * u],
            [cx + R * 0.7, gy - 100 * u - R * 0.7],
          ],
          2 * u,
          DIM,
        );
        text(
          ctx,
          "straight line",
          cx + R * 0.36 + 70 * u,
          gy - 100 * u - R * 0.36,
          26 * u,
          GREY,
          "left",
        );
      }
    }
    // Two cars on the street inside the circle.
    car(ctx, cx - 270 * u, gy, 150 * u);
    car(ctx, cx + 330 * u, gy, 150 * u, { flip: true });
    // The highway car drives onto the deck and stops overhead.
    const hk = ease((t - 7.2) / 2.2);
    const hx = lerp(-w * 0.1, cx + 150 * u, hk);
    const wrong = t > 10.2;
    if (t > 7.2)
      car(ctx, hx, deck - 3 * u, 150 * u, { color: wrong ? RED : WHITE });
    // The clerk and his tally.
    person(ctx, cx, gy, 210 * u, { right: t > 2.6 ? 2.2 : 0.35, left: 0.9 });
    const n = t < 2.8 ? 0 : t < 3.5 ? 1 : wrong ? 3 : 2;
    const tx = cx - 390 * u;
    const ty = gy - 330 * u;
    if (t > 2.6) {
      ctx.strokeStyle = wrong ? RED : WHITE;
      ctx.lineWidth = 4 * u;
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.roundRect(tx - 20 * u, ty - 60 * u, 330 * u, 120 * u, 10 * u);
      ctx.fill();
      ctx.stroke();
      text(
        ctx,
        `NEARBY: ${n}`,
        tx,
        ty - 22 * u,
        40 * u,
        wrong ? RED : WHITE,
        "left",
      );
      text(
        ctx,
        wrong ? "FULL. NO NEW CAR." : "ROOM FOR 3",
        tx,
        ty + 26 * u,
        26 * u,
        wrong ? RED : GREY,
        "left",
      );
    }
    if (wrong) {
      // A ghost of the highway car, dropped onto the street where the count thinks it is.
      const g = since(t, 10.2, 0.6);
      ctx.globalAlpha = 0.55 * g;
      ctx.setLineDash([10 * u, 8 * u]);
      car(ctx, hx, gy, 150 * u, { color: RED });
      line(
        ctx,
        [
          [hx, deck + 10 * u],
          [hx, gy - 110 * u],
        ],
        3 * u,
        RED,
      );
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    const never = since(t, 13.6, 0.5);
    if (never > 0) {
      ctx.globalAlpha = never;
      text(ctx, "NO ROAD JOINS THESE TWO", w / 2, h * 0.945, 44 * u, WHITE);
      ctx.globalAlpha = 1;
    }
    const why = since(t, 4.6, 0.4) * (1 - since(t, 6.6, 0.3));
    if (why > 0) {
      ctx.globalAlpha = why;
      text(ctx, "so far so good", w / 2, h * 0.93, 40 * u, GREY);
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
  const panels: {
    at: number;
    label: string[];
    scene: (
      ctx: Ctx,
      x: number,
      y: number,
      u: number,
      k: number,
      t: number,
    ) => void;
  }[] = [
    {
      at: 3.2,
      label: ["HEAD FOR", "THE HIGHWAY"],
      scene: (ctx, x, y, u, k) => {
        line(
          ctx,
          [
            [x - 150 * u, y - 120 * u],
            [x + 150 * u, y - 120 * u],
          ],
          5 * u,
        );
        for (const dx of [-110, 110])
          line(
            ctx,
            [
              [x + dx * u, y - 120 * u],
              [x + dx * u, y],
            ],
            3 * u,
            DIM,
          );
        car(ctx, x - 90 * u + 180 * u * k, y - 122 * u, 110 * u);
        line(
          ctx,
          [
            [x - 150 * u, y],
            [x + 150 * u, y],
          ],
          3 * u,
          DIM,
        );
      },
    },
    {
      at: 4.8,
      label: ["FLOOR IT IN A", "STRAIGHT LINE"],
      scene: (ctx, x, y, u, k) => {
        line(
          ctx,
          [
            [x - 150 * u, y],
            [x + 150 * u, y],
          ],
          3 * u,
          DIM,
        );
        car(ctx, x - 90 * u + 60 * u * k, y, 110 * u);
        arrow(
          ctx,
          x + 10 * u,
          y - 150 * u,
          x + 10 * u + 130 * u * k,
          y - 150 * u,
          5 * u,
        );
      },
    },
    {
      at: 7.2,
      label: ["BREAK SIGHT,", "KEEP MOVING"],
      scene: (ctx, x, y, u, k) => {
        line(
          ctx,
          [
            [x - 150 * u, y],
            [x + 150 * u, y],
          ],
          3 * u,
          DIM,
        );
        car(ctx, x - 120 * u + 240 * u * k, y, 100 * u);
        building(ctx, x - 20 * u, y, 110 * u, 190 * u);
      },
    },
    {
      at: 10.0,
      label: ["TURN AT EVERY", "JUNCTION"],
      scene: (ctx, x, y, u, k) => {
        const pts: [number, number][] = [
          [-130, 0],
          [-60, 0],
          [-60, -90],
          [20, -90],
          [20, -180],
          [110, -180],
        ];
        const shown = 1 + Math.floor(k * (pts.length - 1) + 1e-6);
        line(
          ctx,
          pts
            .slice(0, shown)
            .map(([px, py]) => [x + px * u, y - 20 * u + py * u]),
          5 * u,
        );
        const [ex, ey] = pts[shown - 1]!;
        ctx.fillStyle = WHITE;
        ctx.beginPath();
        ctx.arc(x + ex * u, y - 20 * u + ey * u, 11 * u, 0, Math.PI * 2);
        ctx.fill();
      },
    },
    {
      at: 11.8,
      label: ["BREAK SIGHT,", "THEN HIDE"],
      scene: (ctx, x, y, u, k, t) => {
        line(
          ctx,
          [
            [x - 150 * u, y],
            [x + 150 * u, y],
          ],
          3 * u,
          DIM,
        );
        person(ctx, x + 60 * u, y, 150 * u, {
          crouch: k,
          left: 0.2,
          right: 0.2,
        });
        building(ctx, x - 30 * u, y, 120 * u, 200 * u);
        if (k >= 1 && Math.floor(t * 2) % 2 === 0)
          text(ctx, "shh", x + 110 * u, y - 170 * u, 30 * u, GREY);
      },
    },
  ];
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    text(
      ctx,
      "FIVE WAYS TO RUN",
      w / 2,
      h * 0.11,
      54 * u,
      since(t, 0.3) > 0 ? WHITE : "#000000",
    );
    const pick = since(t, 14.4, 0.4);
    panels.forEach((p, i) => {
      const k = since(t, p.at, 0.35);
      if (k <= 0) return;
      const x = w * (0.11 + i * 0.195);
      const y = h * 0.62;
      ctx.globalAlpha = k;
      text(ctx, String(i + 1), x, h * 0.25, 64 * u, GREY);
      p.scene(ctx, x, y, u, ease((t - p.at - 0.2) / 1.6), t);
      p.label.forEach((l, j) =>
        text(ctx, l, x, y + (70 + j * 40) * u, 28 * u, WHITE),
      );
      ctx.globalAlpha = 1;
    });
    if (pick > 0) {
      ctx.globalAlpha = pick;
      text(ctx, "PICK ONE.", w / 2, h * 0.92, 60 * u, WHITE);
      ctx.globalAlpha = 1;
    }
  };
}

/** Draws `extra` on top of an existing card without clearing it. */
export function withExtra(base: Draw, extra: Draw): Draw {
  return (ctx, t, w, h) => {
    base(ctx, t, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    extra(ctx, t, w, h);
    ctx.globalAlpha = 1;
  };
}

function fadeIn(ctx: Ctx, k: number, body: () => void): void {
  if (k <= 0) return;
  ctx.globalAlpha = k;
  body();
  ctx.globalAlpha = 1;
}

/** H-02, lower right of the quote card. "the cops were always able to pinpoint" 6.4 to 8.8. */
export function copWithMap(): Draw {
  return (ctx, t, w, h) => {
    const u = h / 1080;
    fadeIn(ctx, since(t, 6.4, 0.4), () => {
      const x = w * 0.85;
      const y = h * 0.95;
      person(ctx, x, y, 300 * u, { hat: true, left: 0.35, right: 1.45 });
      // The map he is holding out, with your position already marked.
      const mx = x + 95 * u;
      const my = y - 250 * u;
      ctx.fillStyle = "#000000";
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = 4 * u;
      ctx.fillRect(mx, my, 150 * u, 105 * u);
      ctx.strokeRect(mx, my, 150 * u, 105 * u);
      line(
        ctx,
        [
          [mx + 15 * u, my + 35 * u],
          [mx + 60 * u, my + 60 * u],
          [mx + 135 * u, my + 30 * u],
        ],
        2 * u,
        DIM,
      );
      if (t > 7.6) {
        line(
          ctx,
          [
            [mx + 85 * u, my + 30 * u],
            [mx + 120 * u, my + 75 * u],
          ],
          7 * u,
          RED,
        );
        line(
          ctx,
          [
            [mx + 120 * u, my + 30 * u],
            [mx + 85 * u, my + 75 * u],
          ],
          7 * u,
          RED,
        );
      }
    });
  };
}

/** H-03, first five seconds. "police that actually have to look for you" 2.0 to 4.8. */
export function copLooking(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const gy = h * 0.74;
    ground(ctx, w, gy);
    // You, crouched on the far side of the building.
    person(ctx, w * 0.7, gy, 220 * u, { crouch: 1, left: 0.2, right: 0.2 });
    building(ctx, w * 0.58, gy, 280 * u, 400 * u);
    // The officer walks in from the left, peering through a magnifying glass, and looks the wrong way.
    const cx = lerp(w * 0.08, w * 0.3, ease((t - 0.2) / 2.2));
    const away = t > 3.2;
    person(ctx, cx, gy, 260 * u, {
      hat: true,
      left: away ? 1.7 : 0.4,
      right: away ? 0.4 : 1.7,
    });
    const gx = cx + (away ? -1 : 1) * 95 * u;
    const gyy = gy - 215 * u;
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 6 * u;
    ctx.beginPath();
    ctx.arc(
      gx + (away ? -1 : 1) * 30 * u,
      gyy - 30 * u,
      34 * u,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    fadeIn(ctx, since(t, 2.0, 0.3), () =>
      text(ctx, "?", cx, gy - 340 * u, 110 * u),
    );
    fadeIn(ctx, since(t, 3.4, 0.4), () =>
      text(ctx, "POLICE THAT HAVE TO LOOK", w / 2, h * 0.9, 46 * u),
    );
  };
}

/** L1-02, middle. "simulate every car on every street, all the time" 3.2 to 6.4, "about seven thousand cars" 9.2 to 10.4. */
export function buriedInCars(): Draw {
  // Fixed scatter so the pile grows the same way on every render.
  const spots: [number, number][] = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) spots.push([rnd(), rnd()]);
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const gy = h * 0.78;
    ground(ctx, w, gy);
    const k = ease((t - 3.2) / 6.4);
    // The desk and the computer.
    line(
      ctx,
      [
        [w * 0.42, gy - 150 * u],
        [w * 0.6, gy - 150 * u],
      ],
      6 * u,
    );
    line(
      ctx,
      [
        [w * 0.44, gy - 150 * u],
        [w * 0.44, gy],
      ],
      5 * u,
    );
    line(
      ctx,
      [
        [w * 0.58, gy - 150 * u],
        [w * 0.58, gy],
      ],
      5 * u,
    );
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 5 * u;
    ctx.strokeRect(w * 0.5, gy - 290 * u, 150 * u, 110 * u);
    line(
      ctx,
      [
        [w * 0.5 + 75 * u, gy - 180 * u],
        [w * 0.5 + 75 * u, gy - 150 * u],
      ],
      5 * u,
    );
    person(ctx, w * 0.4, gy, 280 * u, {
      left: 0.3,
      right: 1.2 + 0.2 * Math.sin(t * 14),
    });
    // Cars pile up from the edges inward until they bury the desk.
    const n = Math.floor(k * spots.length);
    for (let i = 0; i < n; i++) {
      const [a, b] = spots[i]!;
      const side = i % 2 ? 1 : -1;
      const reach = 0.5 - 0.42 * (1 - i / spots.length);
      const x = w * (0.5 + side * (reach + a * 0.06));
      const y = gy - b * Math.min(520, 60 + i * 9) * u;
      car(ctx, x, y, 110 * u, { color: GREY, flip: side > 0 });
    }
    const count = Math.round((k * 7200) / 100) * 100;
    text(
      ctx,
      `CARS BEING SIMULATED: ${count.toLocaleString("en-US")}`,
      w / 2,
      h * 0.1,
      48 * u,
    );
    fadeIn(ctx, since(t, 9.2, 0.4), () =>
      text(
        ctx,
        "for a few hundred you can actually see",
        w / 2,
        h * 0.92,
        36 * u,
        GREY,
      ),
    );
  };
}

/** L1-03, under the patent quote. "cars that fade out of existence as the player approaches" 6.8 to 10.4. */
export function vanishingCar(): Draw {
  return (ctx, t, w, h) => {
    const u = h / 1080;
    const gy = h * 0.93;
    fadeIn(ctx, since(t, 6.6, 0.4), () => {
      line(
        ctx,
        [
          [w * 0.2, gy],
          [w * 0.8, gy],
        ],
        3 * u,
        DIM,
      );
      const walk = ease((t - 7.0) / 3.0);
      const px = lerp(w * 0.26, w * 0.58, walk);
      person(ctx, px, gy, 170 * u, {
        left: 0.5 * Math.sin(t * 8),
        right: -0.5 * Math.sin(t * 8) + 0.2,
      });
      const fade = 1 - clamp01((walk - 0.25) / 0.5);
      if (fade > 0) {
        const keep = ctx.globalAlpha;
        ctx.globalAlpha = keep * fade;
        car(ctx, w * 0.7, gy, 150 * u);
        ctx.globalAlpha = keep;
      } else {
        text(ctx, "?", px + 10 * u, gy - 215 * u, 70 * u);
      }
    });
  };
}

/** L2-02, first four and a half seconds. "pick a random exit at every junction" 2.0 to 4.4. */
export function coinFlip(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const gy = h * 0.74;
    ground(ctx, w, gy);
    car(ctx, w * 0.36, gy, 260 * u);
    // A junction sign with three ways out.
    const sx = w * 0.64;
    line(
      ctx,
      [
        [sx, gy],
        [sx, gy - 250 * u],
      ],
      6 * u,
    );
    const picked = t > 3.6 ? 2 : -1;
    const ways: [number, number, string][] = [
      [-150, -330, "LEFT"],
      [0, -420, "STRAIGHT"],
      [150, -330, "RIGHT"],
    ];
    ways.forEach(([dx, dy, label], i) => {
      const color = picked === -1 ? WHITE : i === picked ? WHITE : DIM;
      arrow(ctx, sx, gy - 250 * u, sx + dx * u, gy + dy * u, 6 * u, color);
      text(ctx, label, sx + dx * 1.25 * u, gy + (dy - 40) * u, 28 * u, color);
    });
    // The coin goes up and comes down.
    const flight = clamp01((t - 1.6) / 1.8);
    if (t > 1.4 && flight < 1) {
      const cy = gy - 330 * u - Math.sin(flight * Math.PI) * 260 * u;
      const squash = Math.abs(Math.cos(t * 18));
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = 5 * u;
      ctx.beginPath();
      ctx.ellipse(
        w * 0.36,
        cy,
        28 * u,
        Math.max(3 * u, 28 * u * squash),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
    text(ctx, t > 3.6 ? "RIGHT IT IS." : "WHICH WAY?", w / 2, h * 0.9, 46 * u);
  };
}

/** L3-01, from the second sentence's end. "where there's no decision to make. You just keep going" 6.8 to 10.4. */
export function keepGoing(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const gy = h * 0.7;
    ground(ctx, w, gy);
    // Dots along a plain stretch of road. None of them is a choice.
    for (let i = 0; i < 9; i++) {
      const x = w * (0.1 + i * 0.1);
      ctx.fillStyle = GREY;
      ctx.beginPath();
      ctx.arc(x, gy + 46 * u, 9 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    const x = lerp(w * 0.14, w * 0.8, clamp01((t - 6.6) / 6));
    car(ctx, x, gy, 220 * u);
    // A sign with nothing to decide.
    line(
      ctx,
      [
        [w * 0.9, gy],
        [w * 0.9, gy - 230 * u],
      ],
      6 * u,
    );
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 5 * u;
    ctx.strokeRect(w * 0.9 - 150 * u, gy - 330 * u, 300 * u, 100 * u);
    text(ctx, "KEEP GOING", w * 0.9, gy - 280 * u, 38 * u);
    fadeIn(ctx, since(t, 8.0, 0.3), () =>
      text(ctx, "...", x, gy - 230 * u, 70 * u, GREY),
    );
    text(ctx, "NINE DOTS. ZERO DECISIONS.", w / 2, h * 0.9, 44 * u);
  };
}

/** L6-05, second sentence. "If the police always know where you are, there's almost no such thing as hiding" 5.6 to 11.2. */
export function seenThroughWalls(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const gy = h * 0.74;
    ground(ctx, w, gy);
    const me = w * 0.68;
    person(ctx, me, gy, 220 * u, { crouch: 1, left: 0.2, right: 0.2 });
    building(ctx, w * 0.52, gy, 300 * u, 420 * u);
    person(ctx, w * 0.24, gy, 270 * u, { hat: true, right: 1.6, left: 0.35 });
    // His line of sight goes straight through the building.
    const k = ease((t - 6.4) / 1.2);
    if (k > 0) {
      ctx.setLineDash([16 * u, 12 * u]);
      const x0 = w * 0.24 + 40 * u;
      line(
        ctx,
        [
          [x0, gy - 215 * u],
          [lerp(x0, me - 20 * u, k), lerp(gy - 215 * u, gy - 130 * u, k)],
        ],
        5 * u,
        RED,
      );
      ctx.setLineDash([]);
    }
    fadeIn(ctx, since(t, 7.8, 0.3), () =>
      text(ctx, "hi.", w * 0.24, gy - 370 * u, 60 * u, RED),
    );
    fadeIn(ctx, since(t, 8.8, 0.4), () =>
      text(
        ctx,
        "IF THEY ALWAYS KNOW, HIDING IS NOT A THING",
        w / 2,
        h * 0.9,
        44 * u,
      ),
    );
  };
}

/** G-04, "park, and switch cars. It takes a few seconds" 3.6 to 7.2. */
export function switchCars(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const gy = h * 0.74;
    ground(ctx, w, gy);
    const a = w * 0.32;
    const b = w * 0.68;
    car(ctx, a, gy, 250 * u, { color: t > 5.4 ? DIM : WHITE });
    car(ctx, b, gy, 250 * u, { color: t > 5.4 ? WHITE : GREY });
    text(ctx, "@", a, gy - 250 * u, 80 * u, t > 5.4 ? DIM : WHITE);
    text(ctx, "&", b, gy - 250 * u, 80 * u, t > 5.4 ? WHITE : DIM);
    // You hop from one to the other.
    const hop = clamp01((t - 4.2) / 1.2);
    if (hop > 0 && hop < 1) {
      const x = lerp(a, b, ease(hop));
      const y = gy - Math.sin(hop * Math.PI) * 170 * u;
      person(ctx, x, y, 200 * u, { left: 2.4, right: 2.4 });
    }
    arrow(
      ctx,
      a + 150 * u,
      gy - 330 * u,
      b - 150 * u,
      gy - 330 * u,
      5 * u,
      GREY,
    );
    text(
      ctx,
      t > 5.4
        ? "THEY ARE LOOKING FOR THE OLD CAR"
        : "SWITCH CARS, OUT OF SIGHT",
      w / 2,
      h * 0.9,
      44 * u,
    );
  };
}

/** C-03, "I also wrote all of this up as a paper..." 4.8 to 13.2. */
export function thePaper(): Draw {
  return (ctx, t, w, h) => {
    clear(ctx, w, h);
    const u = h / 1080;
    const gy = h * 0.76;
    ground(ctx, w, gy);
    person(ctx, w * 0.24, gy, 330 * u, { right: 1.75, left: 0.35 });
    // The paper he is holding up.
    const px = w * 0.24 + 150 * u;
    const py = gy - 470 * u;
    ctx.fillStyle = "#000000";
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 5 * u;
    ctx.fillRect(px, py, 300 * u, 390 * u);
    ctx.strokeRect(px, py, 300 * u, 390 * u);
    text(ctx, "THE PAPER", px + 150 * u, py + 50 * u, 34 * u);
    const items = ["methods", "statistics", "what I cut"];
    const at = [8.8, 10.0, 10.8];
    items.forEach((s, i) =>
      fadeIn(ctx, since(t, at[i]!, 0.3), () =>
        text(
          ctx,
          s,
          px + 30 * u,
          py + (130 + i * 60) * u,
          30 * u,
          WHITE,
          "left",
        ),
      ),
    );
    for (let i = 0; i < 3; i++)
      line(
        ctx,
        [
          [px + 30 * u, py + (310 + i * 22) * u],
          [px + 270 * u, py + (310 + i * 22) * u],
        ],
        3 * u,
        DIM,
      );
    fadeIn(ctx, since(t, 6.0, 0.4), () => {
      text(ctx, "LINKED IN THE DESCRIPTION", w * 0.72, gy - 200 * u, 40 * u);
      arrow(ctx, w * 0.72, gy - 150 * u, w * 0.72, gy - 30 * u, 6 * u);
    });
  };
}
