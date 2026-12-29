// The topic menu: Liquid Glass drawn on the graphics chip, 120 times a second (see offMain in splash.js).
// The whole card with the settings turns into the menu and back, on one spring that never swings past its end. The card and
// the main button are gone meanwhile, so nothing half covered is left behind the glass. The glass is measured from a screen recording of an iOS 26 menu: over
// black it is an even #1D1D1D, 31% of what is behind comes through with a blur of 6 pt, and the thin edge light sits at the
// top and bottom.

import { withLamp } from './lava.js?v=120';

const ROOM = 4; // around the card and the menu, for the soft edge

function engine(canvas, post, nextFrame) {
  const { GLSL, set } = LAMP(); // the lava lamp behind the app, live
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { post('fail'); return () => {}; }
  const VERT = `#version 300 es
    in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
  const BLUR = `#version 300 es
    precision highp float; uniform sampler2D src; uniform vec2 dir, size; uniform float flip; out vec4 o;
    void main() {
      vec2 uv = gl_FragCoord.xy / size; vec4 c = vec4(0.); float sum = 0.;
      for (int i = -16; i <= 16; i++) { float w = exp(-float(i * i) / 72.); vec4 s = texture(src, uv + dir * float(i) / size); if (dir.x > 0.) s.rgb *= s.a; c += w * s; sum += w; }
      o = c / sum;
    }`;
  const GLASS = `#version 300 es
    precision highp float; out vec4 o;
    uniform vec2 size, list, off, origin; uniform float dpr, r, scale, blur, show, rows, light;
    uniform vec4 body, card; uniform sampler2D back, words, old;
    ${GLSL}
    float field(vec2 p) {
      vec2 half2 = body.zw * .5;
      // iOS corners: round when the shape is a circle or a pill, Apple's continuous ones when there are straight sides
      float cont = smoothstep(0., .6, (min(half2.x, half2.y) - r) / r), n = mix(2., 3.26, cont), R = min(r * mix(1., 1.5287, cont), min(half2.x, half2.y));
      vec2 q = abs(p - body.xy - half2) - half2 + R, m = max(q, 0.);
      return (m.x > 0. && m.y > 0. ? pow(pow(m.x, n) + pow(m.y, n), 1. / n) : max(m.x, m.y)) + min(max(q.x, q.y), 0.) - R;
    }
    vec2 real(vec2 p) { return vec2(p.x, size.y - p.y); }
    vec3 word(vec2 p) {
      vec2 mid = list * .5, uv = ((p - off - mid) / scale + mid) / list;
      if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return vec3(0.);
      return textureLod(words, vec2(uv.x, 1. - uv.y), log2(max(blur * dpr * .38, 1.))).rgb;
    }
    void main() {
      vec2 p = gl_FragCoord.xy / dpr;
      float d = field(p), a = clamp(.5 - d * dpr, 0., 1.);
      if (a == 0.) { o = vec4(0.); return; }
      vec2 g = vec2(field(p + vec2(.5, 0.)) - field(p - vec2(.5, 0.)), field(p + vec2(0., .5)) - field(p - vec2(0., .5)));
      vec2 n = g / max(length(g), .001);
      // The curved edge bends light: near it you see what lies further in, even mirrored at the very edge.
      float deep = max(-d, 0.), rim = min(20., min(body.z, body.w) * .3);
      float near = clamp(1. - deep / rim, 0., 1.), pull = rim * near * near;
      vec2 seen = real(p - n * pull * 1.5); vec4 over = texture(back, seen / size);
      vec3 b = over.rgb + (1. - over.a) * light * lava(seen + origin);
      b = max(mix(vec3(dot(b, vec3(.2126, .7152, .0722))), b, 1.5), 0.);
      vec3 c = vec3(.1137) + .31 * b;
      if (show > 0.) {
        vec2 q = p; vec3 w = word(q);
        if (blur > .05) {
          float all = 1.;
          for (int i = 1; i < 26; i++) { // a spiral, so no pattern shows
            float f = float(i) * 2.39996, far = sqrt(float(i) / 25.), much = exp(-2. * far * far);
            w += much * word(q + blur * 1.9 * far * vec2(cos(f), sin(f))); all += much;
          }
          w /= all;
        }
        w *= show; c = c * (1. - max(w.r, max(w.g, w.b))) + w;
      }
      if (rows > 0.) { // what the card says, fading where it stands
        vec2 uv = (p - card.xy) / card.zw;
        if (all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.)))) { vec3 w = textureLod(old, vec2(uv.x, 1. - uv.y), 3. * (1. - rows)).rgb * rows; c = c * (1. - max(w.r, max(w.g, w.b))) + w; }
      }
      float updown = mix(.1, 1., smoothstep(.15, 1., abs(n.y)));
      c += updown * (deep < 1. ? .235 - .11 * deep : .045 * exp((1. - deep) / 2.2));
      o = vec4(c, 1.) * a;
    }`;
  const compile = (frag) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
    return { p, u, ok: gl.getProgramParameter(p, gl.LINK_STATUS) };
  };
  const soft = compile(BLUR), glass = compile(GLASS);
  if (!soft.ok || !glass.ok) { post('fail'); return () => {}; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = (min) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const page = texture(gl.LINEAR), half = texture(gl.LINEAR), back = texture(gl.LINEAR), words = texture(gl.LINEAR_MIPMAP_LINEAR), old = texture(gl.LINEAR_MIPMAP_LINEAR);
  const fbo = gl.createFramebuffer();
  let W = 0, H = 0, w = 0, h = 0, dpr = 1, run = 0, textOff = false, lamp = null, origin = [0, 0], off = [0, 0], from = [0, 0, 100, 34];
  let x = 0, v = 0; // how far open it is: 0 = the card, 1 = the menu; and how fast it goes

  const upload = (p) => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, p.width, p.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(p.pixels));

  function setPage(picture) {
    gl.bindTexture(gl.TEXTURE_2D, page);
    upload(picture);
    for (const t of [half, back]) {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.useProgram(soft.p);
    gl.uniform2f(soft.u.size, w, h);
    gl.viewport(0, 0, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    for (const [from, to, x, y] of [[page, half, 1, 0], [half, back, 0, 1]]) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0);
      gl.bindTexture(gl.TEXTURE_2D, from);
      gl.uniform2f(soft.u.dir, x, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // Every edge runs straight from the card's to the menu's. The words stay where they belong and only come into focus.
  function paint() {
    const u = glass.u, go = (a, b) => a + (b - a) * x, step = (a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const left = go(from[0], 0), top = go(from[1], 0), bw = go(from[2], W), bh = go(from[3], H);
    gl.useProgram(glass.p);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, old);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, words);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, back);
    set(gl, u, lamp); gl.uniform1f(u.light, lamp.light); gl.uniform2f(u.origin, ...origin);
    gl.uniform1i(u.back, 0); gl.uniform1i(u.words, 1); gl.uniform1i(u.old, 2);
    gl.uniform2f(u.size, w, h); gl.uniform2f(u.list, W, H); gl.uniform1f(u.dpr, dpr);
    gl.uniform4f(u.body, off[0] + left, h - off[1] - top - bh, bw, bh); gl.uniform4f(u.card, off[0] + from[0], h - off[1] - from[1] - from[3], from[2], from[3]); // counted from below, as WebGL does
    gl.uniform1f(u.r, go(28, 34));
    gl.uniform2f(u.off, off[0], h - off[1] - H);
    gl.uniform1f(u.scale, go(.94, 1)); gl.uniform1f(u.blur, 4 * (1 - step(.3, .95))); gl.uniform1f(u.show, textOff ? 0 : step(.25, .85));
    gl.uniform1f(u.rows, 1 - step(0, .4));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // WebKit shows a worker's last drawing only once another one follows, so the final picture is drawn a few times.
  function rest(draw, then) {
    const me = run;
    let left = 4;
    const again = () => {
      if (me !== run) return;
      draw();
      if (--left) nextFrame(again); else then?.();
    };
    nextFrame(again);
  }

  // A spring that never swings past its end, about a third of a second long. Turned around halfway, it goes on from where it is.
  function play(to) {
    const me = ++run, x0 = x - to, v0 = v, PACE = to ? .021 : .025, c = v0 + PACE * x0;
    let start = 0, near = false;
    const tick = (now) => {
      if (me !== run) return;
      const first = !start;
      start ||= now;
      const t = self.menuTime ?? now - start, e = Math.exp(-PACE * t);
      x = to + (x0 + c * t) * e; v = (v0 - PACE * c * t) * e;
      const there = Math.abs(x - to) < .0015;
      if (there) { x = to; v = 0; }
      paint();
      if (first) post('started');
      if (!to && !near && x < .02) { near = true; post('nearly'); }
      if (there) {
        let left = 4;
        // The open menu goes on with the lava behind it, at half the pace: nothing else moves.
        const live = () => { if (me === run) { paint(); nextFrame(() => nextFrame(live)); } };
        const last = () => { if (me !== run) return; paint(); if (--left) return nextFrame(last); post(to ? 'opened' : 'closed'); if (to) live(); };
        return nextFrame(last);
      }
      nextFrame(tick);
    };
    nextFrame(tick);
  }

  const on = {
    picture(m) {
      ({ W, H, w, h, dpr } = m);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      if (m.page) setPage(m.page);
      gl.bindTexture(gl.TEXTURE_2D, words);
      upload(m.words);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindTexture(gl.TEXTURE_2D, old);
      upload(m.old);
      gl.generateMipmap(gl.TEXTURE_2D);
      ({ lamp, origin, off, from } = m);
    },
    open(m) {
      textOff = false;
      if (m.calm) { run++; x = 1; v = 0; rest(paint, () => { post('started'); post('opened'); }); } else play(1);
    },
    close() { textOff = false; play(0); },
    textOff() { textOff = true; if (lamp.still !== undefined) rest(paint); }, // the real list is on top now
    reset() {
      run++; x = v = 0;
      rest(() => { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); });
    },
  };
  return (m) => on[m.do](m);
}

// ---------- What the glass needs to see: a picture of the page behind it and one of the menu's own text ----------
// A canvas doesn't know the rainbow gradient: there it is the plain accent.
const plain = (paint) => (paint.startsWith('url') ? `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--rgb')})` : paint);
// The symbols' gradient (#rainbow in index.html), in their own 24 units
const tint = (ctx, paint) => {
  if (!paint.includes('#rainbow"')) return plain(paint);
  const g = ctx.createLinearGradient(2, 4, 22, 20), root = getComputedStyle(document.documentElement);
  g.addColorStop(0, `rgb(${root.getPropertyValue('--rgb')})`); g.addColorStop(1, `rgb(${root.getPropertyValue('--rgb-2')})`);
  return g;
};
function sketch(ctx, root, area, skip) {
  const visit = (el, alpha) => {
    if (skip.includes(el)) return;
    const style = getComputedStyle(el), box = el.getBoundingClientRect();
    alpha *= +style.opacity;
    if (!alpha || style.visibility === 'hidden' || style.display === 'none') return;
    const seen = box.right > area.left && box.left < area.right && box.bottom > area.top && box.top < area.bottom;
    ctx.globalAlpha = alpha;
    if (seen && box.width) {
      const radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, box.width / 2, box.height / 2);
      const shape = () => { ctx.beginPath(); ctx.roundRect(box.left, box.top, box.width, box.height, radius); };
      if (el.localName === 'img') {
        if (el.complete && el.naturalWidth) {
          const fit = Math.min(box.width / el.naturalWidth, box.height / el.naturalHeight), iw = el.naturalWidth * fit, ih = el.naturalHeight * fit;
          ctx.save(); shape(); ctx.clip();
          ctx.drawImage(el, box.left + (box.width - iw) / 2, box.top + (box.height - ih) / 2, iw, ih);
          ctx.restore();
        }
      } else if (el.localName === 'u') { // a switch (lib/switch.js)
        const on = el.parentNode.getAttribute('aria-pressed') === 'true';
        ctx.fillStyle = on ? '#2BCA4E' : '#4B4A4E'; shape(); ctx.fill();
        ctx.beginPath(); ctx.roundRect(box.left + (on ? 24 : 2), box.top + 2, 37, 24, 12); ctx.fillStyle = '#fff'; ctx.fill();
        const y = box.top + 14;
        if (on) { ctx.globalAlpha = alpha * .88; ctx.fillRect(box.left + 14.15, y - 4.7, 1.1, 9.4); }
        else { ctx.globalAlpha = alpha * .5; ctx.beginPath(); ctx.arc(box.left + 48, y, 4.3, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); }
        return;
      } else if (el.localName === 'svg') {
        const base = ctx.getTransform();
        for (const path of el.querySelectorAll('path, rect')) {
          const s = getComputedStyle(path), m = path.getScreenCTM(), shape = new Path2D(path.getAttribute('d') || undefined), v = (name) => +path.getAttribute(name);
          if (path.localName === 'rect') shape.roundRect(v('x'), v('y'), v('width'), v('height'), v('rx'));
          ctx.save(); ctx.setTransform(base.multiply(m));
          if (s.fill !== 'none') { ctx.fillStyle = plain(s.fill); ctx.fill(shape); }
          if (s.stroke !== 'none') { ctx.strokeStyle = tint(ctx, s.stroke); ctx.lineWidth = parseFloat(s.strokeWidth); ctx.lineCap = s.strokeLinecap; ctx.lineJoin = 'round'; ctx.stroke(shape); }
          ctx.restore();
        }
      } else {
        const color = el.matches('.primary, .orange') ? `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--rgb')})` : style.backgroundColor;
        if (!/, 0\)$/.test(color)) { shape(); ctx.fillStyle = color; ctx.fill(); }
      }
    }
    if (el.localName === 'svg') return;
    for (const node of el.childNodes) {
      if (node.nodeType === 1) { visit(node, alpha); continue; }
      if (node.nodeType !== 3 || !seen || !node.data.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const line = range.getBoundingClientRect();
      ctx.save();
      ctx.beginPath(); ctx.rect(box.left, box.top, box.width, box.height); ctx.clip();
      ctx.globalAlpha = alpha;
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ctx.fillStyle = style.color;
      const m = ctx.measureText(node.data.trim());
      ctx.fillText(node.data.trim(), line.left, line.top + line.height / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
      ctx.restore();
    }
  };
  visit(root, 1);
}

// button: opens it; card: what turns into the menu; main: the button above it; under: the menu stays below this if it can
export function liquidMenu({ menu, button, card, main, under, back, lava, onPlace }) {
  const list = menu.querySelector('.menu-list'), dpr = Math.min(devicePixelRatio, 3);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isOpen = false, flat = false, here = false, glass = null, turn = 0;
  const twoFrames = (f) => requestAnimationFrame(() => requestAnimationFrame(f));

  // Started a little after the app, so the first tap does not have to wait for it.
  const warm = () => { glass ??= window.offMain(withLamp(engine), menu.querySelector('canvas'), said, here); };
  setTimeout(warm, 3000);

  function said(what) {
if (what === 'fail') {
      // No WebGL in the worker: draw on the page itself. None there either: plain glass from the style sheet.
      if (here) { flat = true; menu.classList.add('flat'); } else {
        here = true;
        glass?.stop();
        glass = null;
        menu.querySelector('canvas').replaceWith(document.createElement('canvas'));
      }
      if (isOpen) { isOpen = false; menu.hidden = true; toggle(true); }
      return;
    }
    if (what === 'started') isOpen ? melt(true) : list.classList.remove('real');
    if (what === 'opened' && isOpen) {
      const mine = turn;
      list.classList.add('real');
      twoFrames(() => { if (mine === turn) glass.post({ do: 'textOff' }); });
    }
    if (what === 'nearly' && !isOpen) leave(); // the glass has the card's shape again and fades off the real one
    if (what === 'closed' && !isOpen) gone();
  }
  const melt = (on) => { card.classList.toggle('melted', on); main.classList.toggle('melted', on); };
  const solid = () => melt(false); // the real card is back
  const leave = () => { solid(); menu.classList.add('leaving'); };
  function gone() {
    const mine = turn;
    solid();
    setTimeout(() => {
      if (mine !== turn) return;
      if (flat || !glass) return (menu.hidden = true);
      glass.post({ do: 'reset' });
      setTimeout(() => { if (mine === turn) menu.hidden = true; }, 120);
    }, 60);
  }

  // What the glass is drawn on: room for the card and the menu
  function spot() {
    const a = list.getBoundingClientRect(), b = card.getBoundingClientRect(), left = Math.floor(Math.min(a.left, b.left)) - ROOM, top = Math.floor(Math.min(a.top, b.top)) - ROOM;
    return { left, top, w: Math.ceil(Math.max(a.right, b.right)) + ROOM - left, h: Math.ceil(Math.max(a.bottom, b.bottom)) + ROOM - top };
  }

  // Draws the pictures and hands them to the glass. Apart from the lava, the page behind can't change while the menu is open.
  function look(withPage) {
    const W = list.offsetWidth, H = list.offsetHeight, { left, top, w, h } = spot(), box = list.getBoundingClientRect();
    const draw = (width, height, scale, x, y, root, skip, solid, inside) => {
      const c = document.createElement('canvas');
      c.width = Math.round(width * scale); c.height = Math.round(height * scale);
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (solid) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
      const area = { left: x, top: y, right: x + width, bottom: y + height };
      for (const el of inside ? root.children : [root]) {
        const r = el.getBoundingClientRect(); // the thin line above every row but the first
        if (inside && el !== root.firstElementChild && r.height) { ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255, 255, 255, .09)'; ctx.fillRect(r.left + 52, r.top, r.width - 52, 1); }
        sketch(ctx, el, area, skip);
      }
      // Raw pixels: WebKit hands picture objects to a worker's WebGL as plain black.
      return { width: c.width, height: c.height, pixels: ctx.getImageData(0, 0, c.width, c.height).data.buffer };
    };
    list.classList.add('measure');
    const words = draw(W, H, dpr, box.left, box.top, list, [], true);
    list.classList.remove('measure');
    const page = withPage && draw(w, h, 1, left, top, document.body, [menu, back, card, main]);
    const c = card.getBoundingClientRect(), old = draw(c.width, c.height, dpr, c.left, c.top, card, [], true, true);
    glass.post({ do: 'picture', W, H, w, h, dpr, words, old, page, off: [box.left - left, box.top - top], from: [c.left - box.left, c.top - box.top, c.width, c.height], lamp: lava.now(), origin: [left, top] }, [words, old, page].filter(Boolean).map((p) => p.pixels));
    return true;
  }

  // Everything is measured and drawn when the finger lands, so the glass can move the moment it lifts.
  let ready = false;
  function prepare() {
    menu.hidden = false;
    // In the middle, down to the card's end if it fits there, and below the name and the times. If that is too short, up to where iOS blurs under the clock.
    const end = card.getBoundingClientRect().bottom;
    const high = parseFloat(getComputedStyle(document.querySelector('main')).paddingTop), low = innerHeight - 21, below = under.getBoundingClientRect().bottom + 12;
    list.style.setProperty('--room', low - high + 'px');
    const H = list.offsetHeight, top = Math.max(high, Math.min(Math.max(below, end - H), low - H));
    menu.style.left = (innerWidth - list.offsetWidth) / 2 + 'px';
    menu.style.top = top + 'px';
    list.style.touchAction = list.scrollHeight > list.clientHeight ? '' : 'none'; // then the finger only chooses
    onPlace?.(list.scrollHeight > list.clientHeight);
    warm();
    if (!glass || flat) return false;
    const canvas = menu.querySelector('canvas');
    const at = spot(), box = list.getBoundingClientRect();
    canvas.style.left = at.left - box.left + 'px'; canvas.style.top = at.top - box.top + 'px';
    canvas.style.width = at.w + 'px';
    canvas.style.height = at.h + 'px';
    return look(true);
  }
  button.addEventListener('pointerdown', () => {
    if (isOpen || !menu.hidden) return;
    const mine = turn;
    ready = prepare();
    setTimeout(() => { if (mine === turn) { menu.hidden = true; ready = false; } }, 1500); // no tap after all
  });

  function toggle(open) {
    if (open === isOpen) return;
    isOpen = open;
    menu.classList.remove('leaving');
    turn++;
    menu.inert = !open;
    back.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) {
      // Still closing: the page picture from the last time is good, only the text may have changed.
      if (!ready && !flat) menu.hidden ? prepare() : look(false);
      ready = false;
      menu.hidden = false;
      if (flat || !glass) melt(true);
      else glass.post({ do: 'open', calm: calm() });
      return;
    }
    main.classList.remove('melted'); // the button comes back while the glass still shrinks
    if (flat || calm()) { list.classList.remove('real'); return gone(); }
    look(false);
    glass.post({ do: 'close' });
  }
  return toggle;
}
