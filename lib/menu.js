// The topic menu's Liquid Glass motion, rebuilt from a 60 fps screen recording of an iOS menu (mirrored: ours hangs
// from the top left corner). The button lets go as a drop, swells into the menu and settles. On closing the menu
// shrinks, a neck grows back to the button and the last drop is pulled in.
// The outline is two shapes melted together: the body (drop / menu) and the head (what is left of the button).

const PAD = 16;       // room around the menu for the overshoot
const BTN = 40;       // button size; its middle is at 20,20
const RADIUS = 30;

// Measured keyframes. Every row: time in ms, then the columns below.
// near: gap to the screen side edge. w: width, 0 = button, 1 = menu. top: px below the resting top.
// bottom: 0 = bottom of the button, 1 = bottom of the menu. r: corner radius. headTop, headR: the head.
// headX: its middle. neck: thickness of the neck where it runs into the body. melt: how softly the shapes join. scale, blur, show: the menu's text. dots: the button's symbol.
const COLS = ['near', 'w', 'top', 'bottom', 'r', 'headTop', 'headR', 'headX', 'neck', 'melt', 'scale', 'blur', 'show', 'dots'];
const OPEN = [
  [0, 0, 0, 0, 0, 20, 0, 20, 20, 20, 0, .5, 6, 0, .5],
  [33, 4, .2, 26, .2, 60, 12, 15, 27, 17, 16, .58, 6, 0, 0],
  [67, 8, .44, 72, .54, 90, 51, 7, 58, 30, 24, .7, 5, .4, 0],
  [83, 6, .58, 76, .69, 100, 60, 8, 64, 36, 26, .84, 4, .6, 0],
  [100, 5, .69, 72, .81, 100, 63, 9, 68, 36, 26, .92, 3, .75, 0],
  [125, 3, .83, 60, .93, 96, 58, 9, 70, 30, 18, 1.03, 2, .88, 0],
  [150, 2, .89, 47, .99, 86, 60, 0, 70, 20, 0, 1.08, 1, .96, 0],
  [167, 0, .97, 31, 1.035, 76, 60, 0, 70, 20, 0, 1.09, .4, 1, 0],
  [183, 0, 1, 22, 1.05, 64, 60, 0, 70, 20, 0, 1.08, 0, 1, 0],
  [217, 0, 1.024, 10, 1.05, 48, 60, 0, 70, 20, 0, 1.06, 0, 1, 0],
  [250, 0, 1.028, 2, 1.04, 38, 60, 0, 70, 20, 0, 1.045, 0, 1, 0],
  [300, 0, 1.024, -1, 1.024, 33, 60, 0, 70, 20, 0, 1.028, 0, 1, 0],
  [367, 0, 1.01, 0, 1.012, 31, 60, 0, 70, 20, 0, 1.012, 0, 1, 0],
  [450, 0, 1.002, 0, 1.003, 30, 60, 0, 70, 20, 0, 1.003, 0, 1, 0],
  [540, 0, 1, 0, 1, 30, 60, 0, 70, 20, 0, 1, 0, 1, 0],
];
const CLOSE = [
  [0, 0, 1, 0, 1, 30, 60, 0, 60, 20, 0, 1, 0, 1, 0],
  [17, 1, .965, 21, 1.018, 32, 60, 0, 60, 20, 0, 1.02, .3, .97, 0],
  [33, 2, .91, 46, 1, 36, 56, 0, 58, 20, 0, 1.01, 1.5, .8, 0],
  [50, 4, .82, 62, .95, 40, 61, 5, 56, 16, 20, .98, 3, .5, 0],
  [75, 5, .71, 68, .85, 46, 57, 7, 62, 18, 26, .93, 4, .3, 0],
  [100, 7, .55, 78, .69, 48, 54, 8, 64, 20, 28, .77, 5, .14, 0],
  [117, 7, .46, 88, .575, 48, 40, 11, 60, 17, 28, .6, 6, .05, 0],
  [133, 6, .365, 86, .467, 44, 24, 17, 50, 16, 26, .5, 6, 0, 0],
  [150, 5, .27, 78, .373, 38, 15, 19, 40, 15, 24, .5, 6, 0, .15],
  [167, 4, .19, 66, .287, 32, 6, 20, 30, 14, 22, .5, 6, 0, .4],
  [183, 2, .115, 52, .214, 26, 1, 20, 24, 14, 20, .5, 6, 0, .65],
  [200, 1, .06, 40, .15, 22, -1, 20, 20, 14, 18, .5, 6, 0, .85],
  [217, 1, 0, 30, .104, 19, -1, 20, 20, 14, 16, .5, 6, 0, 1],
  [233, 3, -.03, 20, .066, 17, 0, 20, 20, 14, 12, .5, 6, 0, 1],
  [250, 4, -.04, 12, .036, 16, 0, 20, 20, 14, 8, .5, 6, 0, 1],
  [267, 4, -.04, 6, .01, 16, 0, 20, 20, 14, 4, .5, 6, 0, 1],
  [290, 4, -.04, 4, -.01, 16, 0, 20, 20, 14, 0, .5, 6, 0, 1],
];

// Smooth curve through the keyframes.
function at(keys, t) {
  const last = keys.length - 1;
  let i = 0;
  while (i < last - 1 && t >= keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], span = b[0] - a[0];
  const u = Math.max(0, Math.min(1, (t - a[0]) / span));
  const slope = (k, c) => {
    if (k <= 0 || k >= last) return 0;
    const before = (keys[k][c] - keys[k - 1][c]) / (keys[k][0] - keys[k - 1][0]);
    const after = (keys[k + 1][c] - keys[k][c]) / (keys[k + 1][0] - keys[k][0]);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after); // never overshoots the measured values
  };
  const s = {};
  COLS.forEach((name, n) => {
    const c = n + 1, u2 = u * u, u3 = u2 * u;
    s[name] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * span * slope(i, c) +
      (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * span * slope(i + 1, c);
  });
  return s;
}

const f = (n) => n.toFixed(2);
function roundRect(x, y, w, h, r) {
  const a = `A${f(r)} ${f(r)} 0 0 1 `;
  return `M${f(x + r)} ${f(y)}H${f(x + w - r)}${a}${f(x + w)} ${f(y + r)}V${f(y + h - r)}${a}${f(x + w - r)} ${f(y + h)}` +
    `H${f(x + r)}${a}${f(x)} ${f(y + h - r)}V${f(y + r)}${a}${f(x + r)} ${f(y)}Z`;
}

// Outline of body and head melted together: distance fields, a smooth minimum and marching squares.
function meltedPath(b, head, melt) {
  const STEP = 4, k = Math.max(melt, .01);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, hw = b.w / 2 - b.r, hh = b.h / 2 - b.r;
  const neck = Math.min(head.neck, b.w / 2);
  const nx = Math.max(b.x + neck, Math.min(b.x + b.w - neck, head.x)) - head.x;
  const ny = b.y + Math.min(b.h / 2, neck + 6) - head.y;
  const field = (x, y) => {
    const qx = Math.abs(x - cx) - hw, qy = Math.abs(y - cy) - hh;
    const d1 = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - b.r;
    // The head is a drop: round at the top, running down into the body as a neck.
    const u = Math.max(0, Math.min(1, ((x - head.x) * nx + (y - head.y) * ny) / (nx * nx + ny * ny || 1)));
    const d2 = Math.min(Math.hypot(x - head.x, y - head.y) - head.r,
      Math.hypot(x - head.x - nx * u, y - head.y - ny * u) - (head.r + (neck - head.r) * u));
    const m = Math.max(k - Math.abs(d1 - d2), 0) / k;
    return Math.min(d1, d2) - (m * m * k) / 4;
  };
  const x0 = Math.min(b.x, head.x - head.r) - 9, y0 = Math.min(b.y, head.y - head.r) - 9;
  const cols = Math.ceil((Math.max(b.x + b.w, head.x + head.r) + 9 - x0) / STEP);
  const rows = Math.ceil((Math.max(b.y + b.h, head.y + head.r) + 9 - y0) / STEP);
  const W = cols + 1, v = new Float32Array(W * (rows + 1));
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) v[j * W + i] = field(x0 + i * STEP, y0 + j * STEP);

  // Edge ids: 2n = from grid point n to the right, 2n+1 = downwards. Inside stays on the same side of every segment.
  const point = (e) => {
    const n = e >> 1, m = e & 1 ? n + W : n + 1, u = v[n] / (v[n] - v[m]);
    return [x0 + ((n % W) + (e & 1 ? 0 : u)) * STEP, y0 + (Math.floor(n / W) + (e & 1 ? u : 0)) * STEP];
  };
  const next = new Map();
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const n = j * W + i;
    const c = (v[n] < 0) | ((v[n + 1] < 0) << 1) | ((v[n + W + 1] < 0) << 2) | ((v[n + W] < 0) << 3);
    if (!c || c === 15) continue;
    const T = 2 * n, L = 2 * n + 1, R = 2 * (n + 1) + 1, B = 2 * (n + W);
    const go = { 1: [L, T], 2: [T, R], 3: [L, R], 4: [R, B], 5: [L, T, R, B], 6: [T, B], 7: [L, B], 8: [B, L], 9: [B, T], 10: [T, R, B, L], 11: [B, R], 12: [R, L], 13: [R, T], 14: [T, L] }[c];
    for (let q = 0; q < go.length; q += 2) next.set(go[q], go[q + 1]);
  }
  let d = '';
  while (next.size) {
    const first = next.keys().next().value;
    let e = first, cmd = 'M';
    do {
      const [x, y] = point(e), to = next.get(e);
      d += cmd + f(x) + ' ' + f(y);
      cmd = 'L';
      next.delete(e);
      e = to;
    } while (e !== undefined && e !== first && next.has(e));
    d += 'Z';
  }
  return d;
}

export function liquidMenu({ menu, button, back }) {
  const part = (name) => menu.querySelector('.' + name);
  const glass = part('menu-glass'), clip = part('menu-clip'), list = part('menu-list'), rim = part('menu-rim'), dots = part('menu-dots');
  let isOpen = false, frame = 0, state = null;

  function paint(s) {
    state = s;
    const W = list.offsetWidth, H = list.offsetHeight;
    const w = BTN + s.w * (W - BTN), bottom = BTN + s.bottom * (H - BTN), h = Math.max(4, bottom - s.top);
    const body = { x: PAD + s.near, y: PAD + s.top, w, h, r: Math.max(2, Math.min(s.r, w / 2, h / 2)) };
    const d = s.headR < .5
      ? roundRect(body.x, body.y, body.w, body.h, body.r)
      : meltedPath(body, { x: PAD + s.headX, y: PAD + s.headTop + s.headR, r: s.headR, neck: s.neck }, s.melt);
    glass.style.clipPath = clip.style.clipPath = `path("${d}")`;
    for (const p of rim.querySelectorAll('path')) p.setAttribute('d', d);
    // The text keeps its middle on the middle of the glass.
    const dx = body.x + w / 2 - (PAD + W / 2), dy = body.y + h / 2 - (PAD + H / 2);
    list.style.transform = s.scale === 1 && !dx && !dy ? '' : `translate(${f(dx)}px, ${f(dy)}px) scale(${s.scale.toFixed(4)})`;
    list.style.filter = s.blur > .05 ? `blur(${f(s.blur)}px)` : '';
    list.style.opacity = s.show;
    dots.style.opacity = s.dots;
    dots.style.transform = `translate(${f(s.headX - BTN / 2)}px, ${f(s.headTop + s.headR - BTN / 2)}px)`;
  }

  function play(keys, done) {
    cancelAnimationFrame(frame);
    const from = state, end = keys.at(-1)[0];
    let start = 0;
    const tick = (now) => {
      start ||= now;
      const t = window.menuTime ?? now - start;
      const s = at(keys, Math.min(t, end));
      // Turned around halfway: glide over from wherever the glass was.
      if (from && t < 90) for (const c of COLS) s[c] = from[c] + (s[c] - from[c]) * (t / 90);
      paint(s);
      if (t >= end) return done?.();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  return function toggle(open) {
    if (open === isOpen) return;
    isOpen = open;
    menu.inert = !open;
    back.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (open) {
      menu.hidden = false;
      button.classList.add('melted');
      if (calm) paint(at(OPEN, 1e4));
      else play(OPEN);
      return;
    }
    const finish = () => {
      button.classList.remove('melted'); // the real button fades in over the glass, then the glass goes
      frame = 0;
      setTimeout(() => {
        if (isOpen) return;
        menu.hidden = true;
        state = null;
      }, 130);
    };
    if (calm) {
      menu.hidden = true;
      state = null;
      button.classList.remove('melted');
    } else play(CLOSE, finish);
  };
}
