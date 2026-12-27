// The reddifox logo's fox, drawn with shapes. standingFox() and walkingFox() put him on a card, foxFace() is his logo.

const ORANGE = '#FF4D0A', SHADE = '#D93400', FAR = '#A02703', WHITE = '#FFFFFF', GREY = '#DCDDE0', INK = '#101114';
const TAU = Math.PI * 2;

// Body from the side: paws at y = 0, looking right. FACE to EYE are the right half of the face from the front.
const BODY = new Path2D('M80-134C60-124 44-112 14-110C-20-108-46-118-70-110C-90-102-94-84-82-70C-60-62-30-70 0-64C24-58 50-54 70-58C92-64 104-82 116-104Z');
const BIB = new Path2D('M118-106C116-84 104-66 80-55C76-62 77-66 79-71C70-66 64-64 56-64C64-76 78-92 92-112Z');
const BELLY = new Path2D('M-78-66C-50-60-26-68 0-62C24-57 48-54 70-58L72-68C40-66 0-78-78-74Z');
const FACE = new Path2D('M0 -72C10 -73 20 -76 28 -82C38 -106 54 -126 76 -138C84 -112 84 -86 78 -62C86 -46 92 -28 104 -12C98 -12 94 -12 90 -13C94 -3 96 5 101 13C94 12 89 10 84 8C85 17 85 24 88 32C80 29 74 26 69 22C56 34 40 44 27 58C18 68 9 73 0 74Z');
const CHEEK = new Path2D('M0 50C12 46 18 34 26 22C36 8 50 -2 66 -4C64 2 63 5 60 9C70 4 80 -4 90 -13C94 -3 96 5 101 13C94 12 89 10 84 8C85 17 85 24 88 32C80 29 74 26 69 22C56 34 40 44 27 58C18 68 9 73 0 74Z');
const JAW = new Path2D('M0 74C9 73 18 68 27 58C40 44 56 34 69 22C74 26 80 29 88 32C85 24 85 17 84 8C74 16 60 22 46 32C32 42 20 58 0 62Z');
const EAR = new Path2D('M42 -76C46 -94 56 -108 69 -119C72 -100 71 -84 66 -68C58 -74 50 -77 42 -76Z');
const EYE = new Path2D('M21 -7C28 -21 46 -26 60 -14C52 -3 34 0 21 -7Z');
const NOSE = new Path2D('M-13 46C-6 42 6 42 13 46C11 54 5 59 0 61C-5 59-11 54-13 46Z');

// A leg: circles [x, y, radius] joined into one tapered shape.
function limb(ctx, points, colour) {
  ctx.fillStyle = colour;
  points.forEach(([x, y, r], i) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    if (!i) return;
    const [a, b, q] = points[i - 1];
    const n = Math.atan2(y - b, x - a) + Math.PI / 2, cx = Math.cos(n), cy = Math.sin(n);
    ctx.beginPath();
    ctx.moveTo(a + cx * q, b + cy * q);
    ctx.lineTo(x + cx * r, y + cy * r);
    ctx.lineTo(x - cx * r, y - cy * r);
    ctx.lineTo(a - cx * q, b - cy * q);
    ctx.fill();
  });
}
const hind = (x) => [[x, -90, 21], [x + 11, -69, 17], [x + 17, -52, 11.5], [x - 2, -39, 6.8], [x - 13, -31, 5.6], [x - 4, -5, 5], [x + 7, -4, 4.2]];
const fore = (x) => [[x, -86, 16], [x - 5, -56, 9], [x - 1, -38, 6.6], [x, -24, 5.4], [x + 1, -5, 5], [x + 10, -4, 4.2]];

function tail(ctx) {
  const shape = new Path2D('M-70 -110C-92 -112 -106 -98 -124 -86C-150 -70 -176 -84 -194 -116C-212 -92 -210 -56 -184 -42C-150 -26 -112 -44 -76 -78Z');
  ctx.fillStyle = ORANGE;
  ctx.fill(shape);
  ctx.save();
  ctx.clip(shape);
  ctx.fillStyle = SHADE;
  ctx.fill(new Path2D('M-72 -88C-104 -70 -128 -56 -156 -58L-150 0H-60Z'));
  ctx.fillStyle = WHITE;
  ctx.fill(new Path2D('M-160 -90C-158 -80 -159 -74 -164 -67C-158 -67 -154 -68 -149 -71C-150 -62 -153 -56 -158 -50C-153 -50 -149 -51 -145 -53C-146 -44 -149 -38 -154 -32L-154 0H-230V-130H-160Z'));
  ctx.fillStyle = GREY;
  ctx.fill(new Path2D('M-158 -50C-153 -50 -149 -51 -145 -53C-146 -44 -149 -38 -154 -32L-154 0H-230L-204 -76C-192 -58 -176 -50 -158 -50Z'));
  ctx.restore();
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke(shape);
}

// His face, 212 units high, with the middle of the forehead near 0,0.
function face(ctx) {
  const both = (fn) => {
    for (const side of [1, -1]) {
      ctx.save();
      ctx.scale(side, 1);
      fn();
      ctx.restore();
    }
  };
  const fill = (colour, path) => {
    ctx.fillStyle = colour;
    ctx.fill(path);
  };
  both(() => fill(ORANGE, FACE));
  ctx.fillStyle = ORANGE;
  ctx.fillRect(-3, -71, 6, 116);
  both(() => {
    fill(WHITE, CHEEK);
    fill(GREY, JAW);
    fill(INK, EAR);
    fill(WHITE, EYE);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(41, -12.5, 7.6, 0, TAU);
    ctx.fill();
  });
  ctx.fillStyle = WHITE;
  ctx.fillRect(-1, 50, 2, 12);
  ctx.fillStyle = GREY;
  ctx.fillRect(-1, 62, 2, 11);
  fill(INK, NOSE);
}

// Stands with his paws on y = edgeY and turns his face to the viewer.
export function standingFox(ctx, x, edgeY, scale) {
  ctx.save();
  ctx.translate(x, edgeY + 2);
  ctx.scale(scale, scale);
  limb(ctx, fore(70), FAR);
  limb(ctx, hind(-44), FAR);
  tail(ctx);
  ctx.fillStyle = ORANGE;
  ctx.fill(BODY);
  ctx.save();
  ctx.clip(BODY);
  ctx.fillStyle = SHADE;
  ctx.fill(BELLY);
  ctx.restore();
  limb(ctx, hind(-64), ORANGE);
  limb(ctx, fore(52), ORANGE);
  ctx.fillStyle = WHITE;
  ctx.fill(BIB);
  ctx.translate(104, -138);
  ctx.rotate(0.05);
  ctx.scale(0.6, 0.6);
  face(ctx);
  ctx.restore();
}

// The logo in a circle, like a community picture.
export function foxFace(ctx, x, y, size, background) {
  const r = size / 2;
  ctx.fillStyle = background;
  ctx.beginPath();
  ctx.arc(x + r, y + r, r, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(x + r, y + r * 1.23);
  ctx.scale(size / 270, size / 270);
  face(ctx);
  ctx.restore();
}

// ---------- walking, from the side ----------

const SIDE_EAR = new Path2D('M10-28C8-44 12-58 22-68C32-56 34-44 32-30Z');
const SIDE_HEAD = new Path2D('M-26 14C-24-10-16-26-6-34C-8-50-4-64 4-74C18-64 26-52 28-37C38-32 45-25 50-16C60-13 72-8 82-3C85 0 84 5 80 7C64 13 48 16 36 22C32 27 27 31 20 35C20 30 19 27 17 24C12 31 5 36-4 39C-3 33-4 29-6 25C-13 30-20 32-28 32C-26 26-26 20-26 14Z');
const SIDE_CHEEK = new Path2D('M80 7C64 13 48 16 36 22C32 27 27 31 20 35C20 30 19 27 17 24C12 31 5 36-4 39C-3 33-4 29-6 25C-2 20 0 14 2 7C6 10 9 11 13 11C14 5 18 0 24-2C40 2 58 4 82 2Z');
const SIDE_JAW = new Path2D('M80 7C64 13 48 16 36 22C32 27 27 31 20 35C20 30 19 27 17 24C12 31 5 36-4 39C-3 33-4 29-6 25C10 22 18 16 34 13C50 9 66 8 80 7Z');
const SIDE_EAR_IN = new Path2D('M1-37C0-48 2-57 6-64C14-56 18-47 19-38C13-41 7-41 1-37Z');
const SIDE_EYE = new Path2D('M-10-1C-5-9 5-9 11 3C3 6-6 5-10-1Z');

const STANCE = 0.62, STRIDE = 130, REACH = (STRIDE * STANCE) / 2; // share of a step on the ground, units per step
const UP = -Math.PI / 2;
const mod = (a, b) => ((a % b) + b) % b;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Smooth curve through [phase, value] keys that repeats every step.
function key(keys, p) {
  p = mod(p, 1);
  const n = keys.length;
  let i = n - 1;
  while (i >= 0 && keys[i][0] > p) i--;
  const at = (j) => [keys[mod(j, n)][0] + Math.floor(j / n), keys[mod(j, n)][1]];
  const a = at(i), b = at(i + 1), z = at(i - 1), y = at(i + 2);
  const h = b[0] - a[0], t = (p - a[0]) / h, t2 = t * t, t3 = t2 * t;
  const m0 = ((b[1] - z[1]) / (b[0] - z[0])) * h, m1 = ((y[1] - a[1]) / (y[0] - a[0])) * h;
  return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * m1;
}
// Where the knee or elbow goes between two points.
function joint(ax, ay, bx, by, l1, l2, dir) {
  const dx = bx - ax, dy = by - ay, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.2);
  const a = Math.atan2(dy, dx) + dir * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + Math.cos(a) * l1, ay + Math.sin(a) * l1];
}
function pawX(p) {
  p = mod(p, 1);
  if (p < STANCE) return REACH - STRIDE * p;
  const h = 1 - STANCE, t = (p - STANCE) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * -REACH + (t3 - 2 * t2 + t) * -STRIDE * h + (3 * t2 - 2 * t3) * REACH + (t3 - t2) * -STRIDE * h;
}
function pawY(p, height) {
  p = mod(p, 1);
  return p < STANCE ? 0 : -height * Math.sin(Math.PI * ((p - STANCE) / (1 - STANCE)) ** 0.8) ** 1.25;
}
const HIND_ANGLE = [[0, -0.5], [0.3, -0.38], [0.5, -0.12], [0.62, 0.35], [0.72, 0.62], [0.84, 0.12], [0.94, -0.42]];
const HIND_TOES = [[0, 0], [0.3, 0], [0.55, 0.05], [0.66, 0.9], [0.78, 0.8], [0.9, 0]];
const FORE_ANGLE = [[0, -0.3], [0.3, 0], [0.52, 0.3], [0.62, 0.62], [0.74, 1.35], [0.86, 0.45], [0.95, -0.28]];
const FORE_TOES = [[0, -0.05], [0.3, 0], [0.55, 0.05], [0.66, 1.1], [0.78, 1.5], [0.9, 0.25]];

function hindStep(ctx, p, x, rise, colour) {
  const f = pawX(p), fx = x + 4 + f, fy = -5 + pawY(p, 13), an = UP + key(HIND_ANGLE, p), toes = key(HIND_TOES, p);
  const hx = fx + Math.cos(an) * 31, hy = fy + Math.sin(an) * 31, ax = x + f * 0.05, ay = -90 + rise;
  const [kx, ky] = joint(ax, ay, hx, hy, 39, 38, -1);
  limb(ctx, [[ax, ay, 21], [mix(ax, kx, 0.55), mix(ay, ky, 0.55), 17], [kx, ky, 11.5], [mix(kx, hx, 0.6), mix(ky, hy, 0.6), 6.8], [hx, hy, 5.4], [fx, fy, 4.6], [fx + Math.cos(toes) * 9, fy + 1 + Math.sin(toes) * 9, 3.8]], colour);
}
function foreStep(ctx, p, x, rise, colour) {
  const f = pawX(p), fx = x - 4 + f, fy = -5 + pawY(p, 17), an = UP + key(FORE_ANGLE, p), toes = key(FORE_TOES, p);
  const wx = fx + Math.cos(an) * 20, wy = fy + Math.sin(an) * 20, ax = x - f * 0.12, ay = -86 + rise;
  const [ex, ey] = joint(ax, ay, wx, wy, 32, 36, 1);
  limb(ctx, [[ax, ay, 16], [ex, ey, 9], [mix(ex, wx, 0.5), mix(ey, wy, 0.5), 6.4], [wx, wy, 5.2], [fx, fy, 4.6], [fx + Math.cos(toes) * 8, fy + 1 + Math.sin(toes) * 8, 3.8]], colour);
}

// The tail hangs behind him: a bent spine with fur around it.
const FUR = [[0, 8], [0.2, 13], [0.5, 22], [0.72, 23], [0.88, 15], [1, 1]];
function walkingTail(ctx, phase) {
  const N = 40, spine = [];
  let x = -72, y = -97;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const a = Math.PI - (0.62 - 0.95 * s) + s * (0.13 * Math.sin(TAU * (phase - s * 0.55)) + 0.07 * Math.sin(TAU * (2 * phase - s * 0.8)));
    spine.push([x, y, a]);
    x += (Math.cos(a) * 132) / N;
    y += (Math.sin(a) * 132) / N;
  }
  const width = (s) => {
    let i = 0;
    while (i < FUR.length - 2 && FUR[i + 1][0] < s) i++;
    const [a, b] = [FUR[i], FUR[i + 1]], t = clamp((s - a[0]) / (b[0] - a[0]));
    return mix(a[1], b[1], t * t * (3 - 2 * t));
  };
  const shape = (points) => {
    ctx.beginPath();
    for (const [s, u] of points) {
      const f = clamp(s) * N, i = Math.min(N - 1, Math.floor(f)), t = f - i, a = spine[i], b = spine[i + 1];
      const angle = mix(a[2], b[2], t), w = width(s) * u;
      ctx.lineTo(mix(a[0], b[0], t) - Math.sin(angle) * w, mix(a[1], b[1], t) + Math.cos(angle) * w);
    }
    ctx.closePath();
  };
  const fill = (colour, points) => {
    shape(points);
    ctx.fillStyle = colour;
    ctx.fill();
  };
  const run = (a, b, u) => Array.from({ length: 25 }, (_, i) => [mix(a, b, i / 24), u]);
  const all = [...run(0, 1, 1), ...run(1, 0, -1)];
  fill(ORANGE, all);
  ctx.save();
  ctx.clip();
  fill(SHADE, [...run(0.12, 1, -0.15), ...run(1, 0.12, -1.4)]);
  fill(WHITE, [[0.7, 1.3], [0.62, 0.55], [0.71, 0.5], [0.61, -0.05], [0.7, -0.12], [0.6, -0.62], [0.7, -1.3], ...run(0.75, 1.05, -1.5), ...run(1.05, 0.75, 1.5)]);
  fill(GREY, [[0.7, -0.12], [0.6, -0.62], [0.7, -1.4], ...run(0.75, 1, -1.5), ...run(1, 0.72, -0.3)]);
  ctx.restore();
  shape(all);
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// Walks to the right along y = edgeY. phase 0 to 1 is the moment in his step.
export function walkingFox(ctx, x, edgeY, scale, phase) {
  const hip = -2.2 * Math.cos(2 * TAU * (phase - 0.31)), shoulder = -2.6 * Math.cos(2 * TAU * (phase - 0.01));
  const fill = (colour, path) => {
    ctx.fillStyle = colour;
    ctx.fill(path);
  };
  const torso = (fn) => {
    ctx.save();
    ctx.translate(-62, -90 + hip);
    ctx.rotate((shoulder - hip) / 125);
    ctx.translate(62, 90);
    fn();
    ctx.restore();
  };
  ctx.save();
  ctx.translate(x, edgeY + 3);
  ctx.scale(scale, scale);
  foreStep(ctx, phase + 0.3, 60, shoulder, FAR);
  hindStep(ctx, phase + 0.5, -60, hip, FAR);
  torso(() => {
    walkingTail(ctx, phase);
    fill(ORANGE, BODY);
    ctx.clip(BODY);
    fill(SHADE, BELLY);
  });
  hindStep(ctx, phase, -60, hip, ORANGE);
  foreStep(ctx, phase - 0.2, 60, shoulder, ORANGE);
  torso(() => fill(WHITE, BIB));

  ctx.translate(101 + 1.6 * Math.sin(2 * TAU * (phase - 0.12)), -124 + shoulder * 0.45 + 1.6 * Math.sin(2 * TAU * (phase - 0.2)));
  ctx.rotate(0.07 + 0.022 * Math.sin(2 * TAU * (phase - 0.26)));
  fill(SHADE, SIDE_EAR);
  fill(ORANGE, SIDE_HEAD);
  fill(WHITE, SIDE_CHEEK);
  fill(GREY, SIDE_JAW);
  fill(INK, SIDE_EAR_IN);
  ctx.beginPath();
  ctx.ellipse(80, 0, 5.5, 4.8, 0.2, 0, TAU);
  ctx.fill();
  ctx.translate(33, -13);
  fill(WHITE, SIDE_EYE);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(2.6, -1.2, 3.9, 0, TAU);
  ctx.fill();
  ctx.restore();
}
