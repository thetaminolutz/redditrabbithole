// The bar at the bottom. The field under the open section is a drop of glass, as in iOS 26 and 27: touched, it lifts off,
// becomes a clear lens that is taller than the bar, runs to the finger or follows it, stretches on the way, squashes on
// arrival and sinks back in. The symbols are bent and split into colours at its rim and a little larger inside.
// Motion and optics: values measured on Apple's own tab bar (UITabBar), from liquid_glass_widgets on pub.dev, MIT.
// Drawn on the graphics chip by a worker (offMain in splash.js). Without WebGL the plain bar from the style sheet stays.
import { onColours } from './rainbow.js?v=119';
import { slideHaptic } from './haptics.js?v=119';

const ROOM = 24; // around the bar, for the lens

function engine(canvas, post, nextFrame) {
  const ROOM = 24;
  let EDGE = 4, OUT = 8; // from the end of the bar to the field; how much taller the lifted lens is, above and below
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { post('fail'); return () => {}; }
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, `#version 300 es
    in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`], [gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; out vec4 o;
    uniform vec2 bar, jelly; uniform vec4 lens; uniform float dpr, lift, cells, edge, skin; uniform vec3 one, two; uniform sampler2D symbols;
    float pill(vec2 p, vec2 h) { float r = min(h.x, h.y); vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    // The bar itself: tinted glass with a thin light along the top and bottom
    vec4 glass(vec2 p) {
      vec2 m = p - bar * .5; float d = pill(m, bar * .5), a = clamp(.5 - d * dpr, 0., 1.), deep = max(-d, 0.);
      if (skin > .5) return vec4(.07) * a; // a switch on a card is only a faint groove
      float r = bar.y * .5, up = abs(m.y) / length(vec2(max(abs(m.x) - bar.x * .5 + r, 0.), m.y) + .001);
      float light = mix(.1, 1., smoothstep(.15, 1., up)) * (deep < 1. ? .235 - .11 * deep : .045 * exp((1. - deep) / 2.2));
      return vec4(vec3(.141 + light), .5 + light) * a;
    }
    float symbol(vec2 p, float big) {
      float cell = (bar.x - 2. * edge) / cells, i = clamp(floor((p.x - edge) / cell), 0., cells - 1.);
      vec2 mid = vec2(edge + (i + .5) * cell, bar.y * .5), uv = (mid + (p - mid) / big) / bar;
      return any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.))) ? 0. : texture(symbols, uv).r;
    }
    // How strongly the rim bends: nothing at the inner end of the bevel, all of it at the edge
    float bend(float d, float bevel) { float t = clamp(1. - d / bevel, 0., 1.); return (1.0198039 - sqrt(1.04 - t * t)) / .8198039; }
    vec4 over(vec4 top, vec4 under) { return top + under * (1. - top.a); }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, (bar.y + ${2 * ROOM}.) * dpr - gl_FragCoord.y) / dpr - ${ROOM}.;
      float size = bar.y / 62., cell = (bar.x - 2. * edge) / cells;
      vec4 c = over(vec4(symbol(p, 1.) * mix(1., .55, skin)), glass(p));
      vec2 v = (p - lens.xy) / jelly, half2 = lens.zw; float sd = pill(v, half2), cover = clamp(.5 - sd * min(jelly.x, jelly.y) * dpr, 0., 1.);
      if (cover > 0.) {
        float d = max(-sd, 0.), r = min(half2.x, half2.y);
        vec2 q = abs(v) - half2 + r, s = vec2(v.x < 0. ? -1. : 1., v.y < 0. ? -1. : 1.);
        vec2 n = q.x > 0. && q.y > 0. ? normalize(q) * s : q.x > q.y ? vec2(s.x, 0.) : vec2(0., s.y), rim = n;
        n = normalize(mix(n, normalize(v / (half2 * half2) + 1e-6), .5));
        // What is behind is pulled in from outside, the symbols fold back inwards.
        vec2 behind = n * min(9. * size * lift * bend(d, 36. * size), d), front = v - n * 17.5 * size * lift * bend(d, 11.2 * size);
        float split = 2.7 * size * lift * clamp(1. - d / (14. * size), 0., 1.), big = 1. + .16 * lift, show = mix(1., smoothstep(.65, 2., d), clamp(lift * 4., 0., 1.));
        vec2 rel = v / half2, way = rel.yx / max(length(rel), 1e-4) * split * .85;
        vec4 sum = vec4(0.); vec3 all = vec3(0.);
        for (int i = 0; i < 5; i++) {
          float t = float(i) * .5 - 1.; vec3 w = max(vec3(0.), 1. - abs(t - vec3(1., 0., -1.)) / 1.2);
          vec2 at = lens.xy + (front + way * t) * jelly;
          float in2 = clamp(.5 - pill(front + way * t, half2) * dpr, 0., 1.);
          vec4 mark = vec4(mix(one, two, clamp(.5 + (mod(at.x - edge, cell) - cell * .5) / (30. * size), 0., 1.)), 1.) * symbol(at, big) * in2 * show;
          vec4 back = glass(lens.xy + (v + behind + way * t) * jelly);
          back = over(vec4(0., 0., 0., .68) * clamp(1. - lift / .15, 0., 1.), back);
          vec4 tap = over(mark, back);
          sum.rgb += tap.rgb * w; all += w; sum.a += tap.a;
        }
        vec4 inside = vec4(sum.rgb / all, sum.a / 5.);
        // Light along the top and the lower edge, brightest just inside a fine dark line; a soft shade under the top edge
        float up = abs(rim.y) * abs(rim.y) * abs(rim.y), deep = max(d - .75, 0.);
        float light = 1.32 * (rim.y < 0. ? .84 : 1.02) * up * (.175 * exp(-deep / 1.5) + .055 * exp(-deep / 8.)) + .10 * exp(-d / .8);
        float shade = .06 * smoothstep(-4.5, 4.5, pill(v - vec2(0., 7.), half2)) + .31 * mix(.56, 1., 1. - up) * exp(-d / .45) * .5;
        inside = over(vec4(0., 0., 0., shade * lift), inside);
        inside.rgb += light * lift; inside.a = max(inside.a, max(inside.r, max(inside.g, inside.b)));
        c = mix(c, inside, cover);
      }
      o = min(c, 1.);
    }`]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
  }
  gl.bindAttribLocation(program, 0, 'a');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { post('fail'); return () => {}; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['bar', 'jelly', 'lens', 'dpr', 'lift', 'cells', 'edge', 'skin', 'one', 'two'].map((n) => [n, gl.getUniformLocation(program, n)]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  // ---------- motion ----------
  // A spring given as Apple does: how long, how bouncy
  const spring = (x) => ({
    x, v: 0, to: x, on: false,
    go(to, time, bounce, now) { this.at(now); if (to === this.to && this.on) return; Object.assign(this, { from: this.x, speed: this.v, to, w: 2 * Math.PI / time, z: 1 - bounce, start: now, on: true }); },
    jump(to) { Object.assign(this, { x: to, v: 0, to, on: false }); },
    at(now) {
      if (!this.on) return this.x;
      const { w, z, speed, to } = this, t = Math.max(0, now - this.start), a = this.from - to;
      if (z >= 1) { const b = speed + w * a, e = Math.exp(-w * t); this.x = to + (a + b * t) * e; this.v = (b - w * (a + b * t)) * e; } else {
        const wd = w * Math.sqrt(1 - z * z), b = (speed + z * w * a) / wd, e = Math.exp(-z * w * t), c = Math.cos(wd * t), s = Math.sin(wd * t);
        this.x = to + e * (a * c + b * s); this.v = e * ((b * wd - z * w * a) * c - (a * wd + z * w * b) * s);
      }
      if (Math.abs(this.x - to) < 5e-4 && Math.abs(this.v) < 5e-3) this.jump(to);
      return this.x;
    },
  });
  const place = spring(0), trail = spring(0), raise = spring(0), stretch = spring(0), flat = spring(0);
  let W = 0, H = 0, dpr = 1, n = 2, one = [1, .4, .1], two = one, down = false, drag = false, way = 1, home = 0, calm = false, skin = 0;
  let relaxStretch = 0, relaxFlat = 0, busy = false, still = 0, told = false;
  // Speeding up pulls the drop long, slowing down squashes it: a damped swing driven by how the finger's pace changes
  const swing = { u: 0, ud: 0, v: 0, mean: 0, last: 0, x: 0 };
  function sway(now) {
    const dt = Math.min(now - swing.last, .05); if (dt <= 0) return;
    const pace = drag ? ((place.x - swing.x) * Math.max(.5, Math.min(3, (W - 8) / n / 72))) / dt : 0, steps = Math.ceil(dt * 120), h = dt / steps;
    swing.last = now; swing.x = place.x;
    for (let i = 0; i < steps; i++) {
      swing.v += (1 - Math.exp(-h / .085)) * (pace - swing.v);
      swing.mean += (1 - Math.exp(-h / .185)) * (Math.abs(swing.v) - swing.mean);
      swing.ud += (182.25 * (.027 * (Math.abs(swing.v) - swing.mean) - swing.u) - 12.15 * swing.ud) * h;
      swing.u += swing.ud * h;
    }
    if (!drag && Math.abs(swing.u) < 2e-4 && Math.abs(swing.ud) < 2e-3 && Math.abs(swing.v) < 5e-3) Object.assign(swing, { u: 0, ud: 0, v: 0, mean: 0 });
  }
  const soft = (x, cap) => cap * Math.tanh(x / cap);
  function shape(l, r, lift) {
    let right = Math.max(stretch.x, 0), left = Math.min(stretch.x, 0), tall = 1 - .55 * Math.abs(stretch.x) - flat.x;
    if (!drag) { // the back edge arrives later and runs a little too far: the landing squash
      const past = -(place.x - trail.x) * way;
      if (past > 0) {
        const q = Math.min(past, .4), back = q * .975, front = q * .025;
        if (way > 0) { left += back; right -= front; } else { right -= back; left += front; }
        tall *= 1 + 1.15 * q;
      }
    }
    if (swing.u >= 0) { const d = soft(swing.u, .12); left -= d / 2; right += d / 2; tall -= 1.65 * d; } else { const d = soft(-swing.u, .13); left += d / 2; right -= d / 2; tall += 1.55 * d; }
    if (!drag) { // never past the ends of the bar
      const w = r - l, end = EDGE * (1 - Math.min(lift, 1));
      right = Math.min(right, (W - end - r) / w); left = Math.max(left, (end - l) / w);
    }
    return { x: Math.max(1 + right - left, .05), y: Math.max(tall, .05), shift: (right + left) / 2 };
  }
  function paint() {
    const cell = (W - 2 * EDGE) / n, lift = Math.max(0, raise.x);
    const l = EDGE + place.x * cell - Math.min(12, Math.max(0, EDGE + place.x * cell)) * lift;
    const r = EDGE + (place.x + 1) * cell + Math.min(12, Math.max(0, EDGE + (n - 1 - place.x) * cell)) * lift;
    const j = shape(l, r, lift);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.bar, W, H); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.cells, n); gl.uniform1f(u.lift, Math.min(lift, 1.1));
    gl.uniform4f(u.lens, (l + r) / 2 + j.shift * (r - l), H / 2, (r - l) / 2, H / 2 - EDGE + OUT * lift);
    gl.uniform1f(u.edge, EDGE); gl.uniform1f(u.skin, skin);
    gl.uniform2f(u.jelly, j.x, j.y);
    gl.uniform3fv(u.one, one); gl.uniform3fv(u.two, two);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const time = () => performance.now() / 1000;
  function tick() {
    const now = time();
    if (relaxStretch && now >= relaxStretch) { relaxStretch = 0; stretch.go(0, .325, 0, now); }
    if (relaxFlat && now >= relaxFlat) { relaxFlat = 0; flat.go(0, .2, 0, now); }
    for (const s of [place, stretch, flat, trail]) s.at(now);
    if (drag) trail.jump(place.x);
    sway(now);
    raise.go(down || drag || Math.abs(place.x - home) > .05 ? 1 : 0, .3, .15, now);
    raise.at(now);
    paint();
    const moving = down || drag || relaxStretch || relaxFlat || swing.u || swing.v || [place, stretch, flat, trail, raise].some((s) => s.on);
    still = moving ? 0 : still + 1; // WebKit shows a worker's last drawing only once another one follows
    if (still < 4) return next();
    busy = false;
    if (!told) { told = true; post('ready'); } // the plain one underneath stays until this one is surely visible
  }
  // iOS sometimes swallows a frame, for example when the app goes to the background. Then the next message starts a new round.
  let turn = 0, beat = 0;
  function next() { const mine = ++turn; beat = time(); nextFrame(() => mine === turn && tick()); }
  function wake() { if (!W || (busy && time() - beat < .4)) return; busy = true; still = 0; swing.last = time(); swing.x = place.x; next(); }
  function run(to) {
    const now = time(); place.at(now); trail.at(now);
    home = to;
    if (calm) { place.jump(to); trail.jump(to); return; }
    const far = to - place.x;
    if (Math.abs(far) > 1e-3) {
      way = Math.sign(far);
      if (!drag && place.to !== to) { stretch.go(way * .19, .41, .15, now); flat.go(.04, .35, 0, now); relaxStretch = now + .12; relaxFlat = now + .28; }
    }
    place.go(to, .35, .15, now); trail.go(to, .66, .31, now);
  }
  const on = {
    size(m) {
      ({ W, H, dpr, n, calm, skin } = m);
      EDGE = m.edge; OUT = m.out;
      canvas.width = Math.round((W + 2 * ROOM) * dpr); canvas.height = Math.round((H + 2 * ROOM) * dpr);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, m.width, m.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(m.pixels));
      if (m.at !== undefined) { place.jump(m.at); trail.jump(m.at); home = m.at; }
      told = false;
    },
    marks(m) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, m.width, m.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(m.pixels)); },
    colours(m) { ({ one, two } = m); if (!busy && W) paint(); },
    down(m) { down = !calm; run(m.to); },
    drag(m) { // the finger holds it
      if (!drag) { drag = true; stretch.go(0, .325, 0, time()); flat.go(0, .2, 0, time()); relaxStretch = relaxFlat = 0; }
      place.go(m.x, .15, .14, time());
    },
    up(m) { const was = drag; down = drag = false; if (was) trail.jump(place.x); run(m.to); },
    to(m) { if (!down && !drag && m.to !== home) run(m.to); },
  };
  return (m) => { on[m.do](m); wake(); };
}

// small: a switch on a card instead of the bar
export function glassTabs(bar, pick, small) {
  const EDGE = small ? 3 : 4, OUT = small ? 6 : 8;
  const buttons = [...bar.querySelectorAll('button')], n = buttons.length, dpr = Math.min(devicePixelRatio, 3);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const haptic = slideHaptic(bar);
  let glass = null, here = false, open = 0, canvas = bar.querySelector('canvas') || bar.insertBefore(document.createElement('canvas'), bar.firstChild);

  const said = (what) => {
    if (what === 'ready') return bar.classList.add('live');
    if (what !== 'fail') return;
    glass?.stop(); glass = null;
    if (here) return; // the plain bar does it
    here = true;
    const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); canvas = fresh;
    start();
  };
  // White on black, as raw pixels: WebKit hands picture objects to a worker's WebGL as plain black.
  function symbols(W, H) {
    const c = document.createElement('canvas'), s = dpr * 1.16;
    c.width = Math.round(W * s); c.height = Math.round(H * s);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = ctx.fillStyle = '#fff'; ctx.lineCap = ctx.lineJoin = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const first = buttons[0].querySelector('svg'), wide = first && parseFloat(getComputedStyle(first).width);
    if (first) ctx.lineWidth = parseFloat(getComputedStyle(first).strokeWidth);
    const write = (b, i, y, from = b) => {
      const { fontWeight, fontSize, fontFamily } = getComputedStyle(from);
      ctx.setTransform(s, 0, 0, s, 0, 0);
      ctx.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      ctx.fillText(from.textContent, EDGE + ((i + .5) * (W - 2 * EDGE)) / n, y);
    };
    buttons.forEach((b, i) => {
      if (!first) { // words instead of symbols
        ctx.globalAlpha = b.classList.contains('past') ? .4 : 1;
        return write(b, i, H / 2 + .5);
      }
      // The symbol and under it its word, together in the middle, as in the style sheet
      const word = b.querySelector('.w'), GAP = 3, tall = parseFloat(getComputedStyle(word).fontSize), top = (H - wide - GAP - tall) / 2;
      write(b, i, top + wide + GAP + tall / 2 + .5, word);
      const k = wide / 24;
      ctx.setTransform(s * k, 0, 0, s * k, (EDGE + ((i + .5) * (W - 2 * EDGE)) / n - wide / 2) * s, top * s);
      const use = b.querySelector('use'), from = use ? document.querySelector(use.getAttribute('href')) : b, v = (el, name) => +el.getAttribute(name);
      for (const el of from.querySelectorAll('path, rect, circle')) {
        const line = new Path2D(el.getAttribute('d') || undefined);
        if (el.localName === 'rect') line.roundRect(v(el, 'x'), v(el, 'y'), v(el, 'width'), v(el, 'height'), v(el, 'rx'));
        if (el.localName === 'circle') line.arc(v(el, 'cx'), v(el, 'cy'), v(el, 'r'), 0, 7);
        ctx.stroke(line);
      }
    });
    return { width: c.width, height: c.height, pixels: ctx.getImageData(0, 0, c.width, c.height).data.buffer };
  }
  let size = '', seen = false, tried = false;
  function fit(at) {
    const W = bar.offsetWidth, H = bar.offsetHeight;
    seen = W > 0;
    if (W && !tried) return start();
    if (!glass || !W || (size === W + 'x' + H && at === undefined)) return;
    size = W + 'x' + H;
    canvas.style.width = W + 2 * ROOM + 'px'; canvas.style.height = H + 2 * ROOM + 'px';
    const picture = symbols(W, H);
    glass.post({ do: 'size', W, H, dpr, n, calm: calm.matches, at, edge: EDGE, out: OUT, skin: small ? 1 : 0, ...picture }, [picture.pixels]);
  }
  // Only once it is on screen for the first time
  function start() { tried = true; glass = window.offMain(engine, canvas, said, here); if (glass) { fit(open); onColours((one, two) => seen && glass?.post({ do: 'colours', one, two })); } }
  new ResizeObserver(() => fit()).observe(bar);

  // The whole bar swells by 4 % under the finger and leans after it a little.
  let platter, old = { at: 0, x: 0 };
  function lean(on, x) {
    if (calm.matches || small) return;
    const now = performance.now(), t0 = (now - old.at) / 1000;
    const parts = [[on ? 1.04 : 1, on ? [.32, .37] : [.36, .4]], [x, [.15, .001]]].map(([to, pace], i) => [...(old.parts ? window.springAt(old.parts[i], t0) : [i ? 0 : 1, 0]), to, pace]);
    const frames = [];
    for (let t = 0; t < .6; t += 1 / 60) frames.push({ transform: `translateX(${window.springAt(parts[1], t)[0].toFixed(3)}px) scale(${window.springAt(parts[0], t)[0].toFixed(5)})` });
    frames.push({ transform: `translateX(${x}px) scale(${on ? 1.04 : 1})` });
    const run = bar.animate(frames, { duration: 600, fill: 'forwards' });
    platter?.cancel(); platter = run; old = { at: now, parts };
    if (!on) run.onfinish = () => { run.cancel(); if (platter === run) { platter = null; old = { at: 0 }; } };
  }

  let touch = null;
  const spot = (e) => (e.clientX - touch.left) / touch.width;
  bar.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    const { left, width } = bar.getBoundingClientRect();
    touch = { id: e.pointerId, left, width, x: e.clientX, drag: false, path: [] };
    touch.to = Math.max(0, Math.min(n - 1, Math.floor(spot(e) * n)));
    if (e.pointerType === 'mouse') bar.setPointerCapture(e.pointerId); // a finger keeps to where it landed anyway
    glass?.post({ do: 'down', to: touch.to });
    lean(true, 0);
  });
  bar.addEventListener('pointermove', (e) => {
    if (e.pointerId !== touch?.id) return;
    const dx = e.clientX - touch.x;
    if (!touch.drag && Math.abs(dx) < 6) return;
    touch.drag = true;
    touch.path = [...touch.path.filter(([t]) => e.timeStamp - t < 80), [e.timeStamp, e.clientX]];
    let at = (spot(e) - .5 / n) / (1 - 1 / n);
    const past = (v) => .06 * Math.tanh(v / .2);
    at = at < 0 ? past(at) : at > 1 ? 1 + past(at - 1) : at; // a rubber band beyond the ends
    const to = Math.max(0, Math.min(n - 1, Math.round(at * (n - 1))));
    if (to !== touch.to) haptic.tick();
    touch.to = to;
    glass?.post({ do: 'drag', x: at * (n - 1) });
    lean(true, (dx * .0108) / (1 + Math.abs(dx) * .0004));
  });
  const end = (e) => {
    if (e.pointerId !== touch?.id) return;
    let { to, path, drag, width } = touch;
    if (e.type !== 'pointerup') to = open;
    else if (drag && path.length > 1) { // a flick carries it on
      const [a, b] = [path[0], path.at(-1)], pace = (b[1] - a[1]) / width / Math.max(.008, (b[0] - a[0]) / 1000);
      if (Math.abs(pace) > .5 && e.timeStamp - b[0] < 60) to = Math.max(0, Math.min(n - 1, to + Math.sign(pace)));
    }
    touch = null;
    open = to;
    glass?.post({ do: 'up', to });
    lean(false, 0);
    if (e.type === 'pointerup') pick(to);
  };
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', end);
  bar.addEventListener('lostpointercapture', end); // after a pointerup it is already done
  document.addEventListener('visibilitychange', () => { // a finger that is never seen leaving doesn't hold the glass up
    if (touch) { touch = null; lean(false, 0); }
    glass?.post({ do: 'up', to: open });
  });
  buttons.forEach((b, i) => { b.onclick = (e) => { if (!e.detail) pick(i); }; }); // VoiceOver and keyboards; fingers are handled above
  const move = (i) => { open = i; glass?.post({ do: 'to', to: i }); };
  // The words or symbols look different now
  move.marks = () => {
    if (!glass || !size || !bar.offsetWidth) return;
    const picture = symbols(bar.offsetWidth, bar.offsetHeight);
    glass.post({ do: 'marks', ...picture }, [picture.pixels]);
  };
  return move;
}
