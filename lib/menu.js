// The topic menu: Liquid Glass drawn on the graphics chip, 120 times a second (see offMain in splash.js).
// The motion is rebuilt from a screen recording of an iOS 26 menu (turned over: ours grows upwards out of the pill it is opened from). The
// button lets go as a drop, swells into the menu and settles. On closing the menu shrinks into a drop, the
// button pushes out of its top, stretches into the pill with its symbols already inside, and the rest is pulled in. The glass is measured from the same recording: over black it is an even
// #1D1D1D, 31% of what is behind comes through with a blur of 6 pt, and the thin edge light sits at the top and bottom.

import { withLamp } from './lava.js?v=118';

const PAD = 16, SIDE = 52, RIGHT = 60, BELOW = 56; // the row it comes from is wider than the menu; room around the menu for the overshoot

function engine(canvas, post, nextFrame) {
  // Everything below is worked out as if the menu hung down from the button; the picture is turned over at the end.
  const PAD = 16, SIDE = 52, BTN = 40; // a drop of this size, always in the middle; its top is DROP below the menu's (once turned over: above its bottom)
  const { GLSL, set } = LAMP(); // the lava lamp behind the app, live
  // Measured keyframes. Every row: time in ms, then the columns below.
  // near, headX: gap to the side and the head's middle in the recording; here everything is centred. w: width, 0 = button, 1 = menu. top: px below the resting top.
  // bottom: 0 = bottom of the button, 1 = bottom of the menu. r: corner radius. headTop, headR: the head.
  // neck: thickness of the neck where it runs into the body. melt: how softly the shapes join. scale, blur, show: the menu's text. dots: the button's symbol.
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
    [450, 0, 1.002, 0, 1.003, 34, 60, 0, 70, 20, 0, 1.003, 0, 1, 0],
    [540, 0, 1, 0, 1, 34, 60, 0, 70, 20, 0, 1, 0, 1, 0],
  ];
  // Fitted to both closings in the recording. The button pushes out of the melting menu as a drop, which then drains into
  // it from below and nudges it up a little. No neck here (0): the two shapes only melt, that makes the soft shoulders.
  // Our menu is taller than the measured one, so its bottom hurries a little to end up in the same proportions.
  const CLOSE = [
    [0, 0, 1, 0, 1, 34, 60, 0, 60, 0, 0, 1, 0, 1, 0],
    [17, .5, .976, 18, 1.01, 41, 72, 0, 66, 0, 20, 1.01, .2, 1, 0],
    [33, 2, .91, 41, 1, 54, 84, 0, 64, 0, 44, 1.01, 1, .95, 0],
    [50, 3, .819, 59, .923, 60, 84, 0, 60, 0, 50, .99, 2.4, .62, 0],
    [67, 4, .771, 65, .872, 62, 78, 1, 58, 0, 50, .94, 3.2, .48, 0],
    [83, 4, .676, 72, .76, 62, 68, 2.5, 57, 0, 50, .84, 4, .28, 0],
    [100, 4, .571, 70, .617, 61, 55, 5, 56, 0, 50, .74, 5, .15, 0],
    [117, 3, .471, 66, .487, 56, 38, 8.5, 54, 0, 49, .62, 6, .06, 0],
    [133, 1, .376, 60, .38, 51, 23.5, 12.5, 49, 0, 47, .5, 6, 0, 0],
    [150, -1, .288, 54, .282, 44.5, 13.5, 15.5, 41, 0, 44, .5, 6, 0, .12],
    [167, -3, .207, 47.5, .203, 38, 7, 17.8, 33, 0, 38, .5, 6, 0, .4],
    [183, -5, .138, 41.5, .142, 32.5, 3, 19.2, 26.5, 0, 33, .5, 6, 0, .7],
    [200, -5, .079, 35, .096, 28, 0, 20, 22, 0, 30, .5, 6, 0, .92],
    [217, -1, .014, 29, .061, 21, -2, 20, 20, 0, 28, .5, 6, 0, 1],
    [233, 3.5, -.024, 24, .032, 18, -2.8, 20, 20, 0, 25, .5, 6, 0, 1],
    [250, 5, -.048, 18, .013, 15, -3, 20, 20, 0, 20, .5, 6, 0, 1],
    [267, 7, -.067, 12, .002, 13, -3, 20, 20, 0, 13, .5, 6, 0, 1],
    [283, 9, -.086, 8, -.012, 11, -3, 20, 20, 0, 6, .5, 6, 0, 1],
    [300, 10, -.095, 6, -.02, 10, -2.8, 20, 20, 0, 0, .5, 6, 0, 1],
    [350, 10, -.095, 6, -.02, 10, -1.9, 20, 20, 0, 0, .5, 6, 0, 1],
    [400, 10, -.095, 6, -.02, 10, -.8, 20, 20, 0, 0, .5, 6, 0, 1],
    [460, 10, -.095, 6, -.02, 10, 0, 20, 20, 0, 0, .5, 6, 0, 1],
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
    uniform vec2 size, list, neckEnd, shift; uniform float dpr;
    uniform vec4 body; uniform vec3 head; uniform float r, neck, melt, scale, blur, show, bend, wide, tall, icon; uniform vec2 pill;
    uniform sampler2D back, words, icons; uniform vec2 origin; uniform float light;
    ${GLSL}
    float field(vec2 p) {
      vec2 half2 = body.zw * .5;
      // iOS corners: round when the shape is a circle or a pill, Apple's continuous ones when there are straight sides
      float cont = smoothstep(0., .6, (min(half2.x, half2.y) - r) / r), n = mix(2., 3.26, cont), R = min(r * mix(1., 1.5287, cont), min(half2.x, half2.y));
      vec2 q = abs(p - body.xy - half2) - half2 + R, m = max(q, 0.);
      float d1 = (m.x > 0. && m.y > 0. ? pow(pow(m.x, n) + pow(m.y, n), 1. / n) : max(m.x, m.y)) + min(max(q.x, q.y), 0.) - R;
      if (head.z < .5) return d1;
      // The head is a drop: round at the top, running down into the body as a neck.
      // Closing, it spreads into the pill the menu came from.
      vec2 v = p - head.xy; v.x -= clamp(v.x, -((pill.x - pill.y) * .5) * wide, ((pill.x - pill.y) * .5) * wide); float u = clamp(dot(v, neckEnd) / max(dot(neckEnd, neckEnd), 1.), 0., 1.);
      float d2 = min(length(v) - head.z - (pill.y * .5 - 20.) * tall, length(v - neckEnd * u) - mix(head.z, neck, u));
      float k = max(melt, .01), h = max(k - abs(d1 - d2), 0.) / k;
      return min(d1, d2) - h * h * k * .25;
    }
    vec2 real(vec2 p) { return vec2(p.x, size.y - p.y); }
    vec3 word(vec2 p) {
      vec2 mid = list * .5, uv = ((p - vec2(${SIDE}., ${PAD}.) - mid - shift) / scale + mid) / list;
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
        vec2 q = p - n * pull * bend; vec3 w = word(q);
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
      if (icon > 0.) { // the pill's symbols: smaller and a little soft at first, cut off by its ends
        vec2 v = p - head.xy, q = v / (.7 + .3 * wide) / pill + .5;
        float half1 = ((pill.x - pill.y) * .5) * wide, in1 = clamp(.5 - (length(vec2(max(abs(v.x) - half1, 0.), v.y)) - head.z - (pill.y * .5 - 20.) * tall + 1.) * dpr, 0., 1.);
        if (in1 > 0. && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
          vec4 s = textureLod(icons, vec2(q.x, 1. - q.y), 3. * (1. - wide) * (1. - wide)) * icon * in1;
          c = c * (1. - s.a) + s.rgb;
        }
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
  const page = texture(gl.LINEAR), half = texture(gl.LINEAR), back = texture(gl.LINEAR), words = texture(gl.LINEAR_MIPMAP_LINEAR), icons = texture(gl.LINEAR_MIPMAP_LINEAR);
  const fbo = gl.createFramebuffer();
  let W = 0, H = 0, w = 0, h = 0, dpr = 1, state = null, run = 0, textOff = false, lamp = null, origin = [0, 0], DROP = 0, pill = [192, 60];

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

  function paint(s) {
    state = s;
    const { low = 0, lowEnd = 0 } = s, top = s.top + low; // while small, where the pill is
    const bw = BTN + s.w * (W - BTN), bottom = BTN + s.bottom * (H - BTN) + lowEnd, bh = Math.max(4, bottom - top);
    const x = SIDE + (W - bw) / 2, y = PAD + top, hx = SIDE + W / 2, hy = PAD + s.headTop + low + s.headR;
    const neck = Math.min(s.neck, bw / 2), bare = neck < 1, u = glass.u; // bare: two shapes that only melt
    gl.useProgram(glass.p);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, icons);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, words);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, back);
    set(gl, u, lamp); gl.uniform1f(u.light, lamp.light); gl.uniform2f(u.origin, ...origin);
    gl.uniform1f(u.wide, s.wide || 0); gl.uniform1f(u.tall, (s.wide || 0) ** 2.5); gl.uniform1f(u.icon, s.icon || 0); gl.uniform2f(u.pill, ...pill); gl.uniform1i(u.icons, 2); gl.uniform1i(u.back, 0); gl.uniform1i(u.words, 1);
    gl.uniform2f(u.size, w, h); gl.uniform2f(u.list, W, H); gl.uniform1f(u.dpr, dpr);
    gl.uniform4f(u.body, x, y, bw, bh);
    gl.uniform1f(u.r, Math.max(2, Math.min(s.r, bw / 2, bh / 2)));
    gl.uniform3f(u.head, hx, hy, s.headR);
    if (bare) gl.uniform2f(u.neckEnd, 0, 0);
    else gl.uniform2f(u.neckEnd, Math.max(x + neck, Math.min(x + bw - neck, hx)) - hx, y + Math.min(bh / 2, neck + 6) - hy);
    gl.uniform1f(u.neck, bare ? s.headR : neck); gl.uniform1f(u.melt, bare ? s.melt * Math.min(1, s.headR / 3.5) ** 1.5 : s.melt); // the drop's bump grows in
    // The text keeps its middle on the middle of the glass.
    gl.uniform2f(u.shift, x + bw / 2 - (SIDE + W / 2), y + bh / 2 - (PAD + H / 2));
    gl.uniform1f(u.scale, s.scale); gl.uniform1f(u.blur, s.blur); gl.uniform1f(u.show, textOff ? 0 : s.show);
    gl.uniform1f(u.bend, bare ? 0 : 1.5 * Math.min(1, Math.abs(s.scale - 1) * 25));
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

  const below = (s) => { const part = (v) => DROP * (1 - Math.max(0, Math.min(1, v))); s.low = part(s.w); s.lowEnd = part(s.bottom); return s; };
  function play(keys, done, pressed) {
    const from = state || (pressed && { ...at(keys, 0), ...pressed }), end = keys.at(-1)[0], me = ++run, first0 = below(at(keys, 0)), away = keys === CLOSE;
    let start = 0, near = false;
    const tick = (now) => {
      if (me !== run) return;
      const first = !start;
      start ||= now;
      const t = self.menuTime ?? now - start;
      const s = below(at(keys, Math.min(t, end)));
      // Turned around halfway: start from wherever the glass was and let the difference fade.
      if (from && t < 90) for (const c of [...COLS, 'low', 'lowEnd']) if (c !== 'neck') s[c] += (from[c] - first0[c]) * (1 - t / 90) ** 2;
      // Measured: the pill stretches like a spring without a bounce and takes longer than the rest
      const u = .027 * Math.max(0, t - 118), left = Math.max(0, 1 - t / 90) ** 2;
      s.wide = away ? 1 - (1 + u) * Math.exp(-u) : (from?.wide || 0) * left;
      s.icon = away ? Math.max(0, Math.min(1, (t - 118) / 32)) : (from?.icon || 0) * left;
      paint(s);
      if (away && !near && t >= 440) { near = true; post('nearly'); }
      if (first) post('started');
      if (t >= end) {
        // The open menu goes on with the lava behind it, at half the pace: nothing else moves.
        const live = () => { if (me === run) { paint(s); nextFrame(() => nextFrame(live)); } };
        let left = 4;
        const last = () => { if (me !== run) return; paint(s); if (--left) return nextFrame(last); post(done); live(); };
        return nextFrame(last);
      }
      nextFrame(tick);
    };
    nextFrame(tick);
  }

  const on = {
    picture(m) {
      ({ W, H, w, h, dpr } = m); DROP = m.drop;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      if (m.page) setPage(m.page);
      gl.bindTexture(gl.TEXTURE_2D, words);
      upload(m.words);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindTexture(gl.TEXTURE_2D, icons);
      upload(m.icons);
      gl.generateMipmap(gl.TEXTURE_2D);
      ({ lamp, origin, pill } = m);
    },
    open(m) {
      textOff = false;
      if (m.calm) { run++; rest(() => paint(at(OPEN, 1e4)), () => { post('started'); post('opened'); }); } else play(OPEN, 'opened', m.pressed);
    },
    close() { textOff = false; play(CLOSE, 'closed'); },
    textOff() { textOff = true; if (lamp.still !== undefined) rest(() => paint(state)); },  // the real list is on top now
reset() {
      run++; state = null;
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

// button: opens it; pill: the glass around the button, which melts into the menu
export function liquidMenu({ menu, button, pill, back, lava, onPlace }) {
  const list = menu.querySelector('.menu-list'), dpr = Math.min(devicePixelRatio, 3);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let drop = 0, isOpen = false, flat = false, here = false, glass = null, turn = 0;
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
    if (what === 'started') isOpen ? pill.classList.add('melted') : list.classList.remove('real');
    if (what === 'opened' && isOpen) {
      const mine = turn;
      list.classList.add('real');
      twoFrames(() => { if (mine === turn) glass.post({ do: 'textOff' }); });
    }
    if (what === 'nearly' && !isOpen) leave(); // the glass has the pill's shape again and fades off the real one
    if (what === 'closed' && !isOpen) gone();
  }
  // The real button is back over the glass, then the glass goes.
  const solid = () => { // at once, not faded in
    pill.style.transition = 'none';
    pill.classList.remove('melted');
    pill.offsetWidth;
    pill.style.transition = '';
  };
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

  // Draws the pictures and hands them to the glass. Apart from the lava, the page behind can't change while the menu is open.
  function look(withPage) {
    const W = list.offsetWidth, H = list.offsetHeight, w = SIDE + W + RIGHT, h = PAD + H + BELOW;
    const box = list.getBoundingClientRect(), left = box.left - SIDE, top = box.top - BELOW;
    const draw = (width, height, scale, x, y, root, skip, solid, inside) => {
      const c = document.createElement('canvas');
      c.width = Math.round(width * scale); c.height = Math.round(height * scale);
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (solid) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
      const area = { left: x, top: y, right: x + width, bottom: y + height };
      if (!inside) sketch(ctx, root, area, skip);
      else for (const b of root.querySelectorAll('button')) {
        const r = b.getBoundingClientRect();
        if (b !== root.firstElementChild && r.width > 1) { ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255, 255, 255, .14)'; ctx.fillRect(r.left, r.top + r.height / 2 - 11, 1, 22); }
        sketch(ctx, b, area, skip);
      }
      // Raw pixels: WebKit hands picture objects to a worker's WebGL as plain black.
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      if (inside) for (let i = 0; i < data.length; i += 4) for (let k = 0; k < 3; k++) data[i + k] *= data[i + 3] / 255;
      return { width: c.width, height: c.height, pixels: data.buffer };
    };
    list.classList.add('measure');
    const words = draw(W, H, dpr, box.left, box.top, list, [], true);
    list.classList.remove('measure');
    // The pill's symbols and the lines between them, on nothing
    const P = pill.offsetWidth, Q = pill.offsetHeight;
    const at = pill.getBoundingClientRect(), icons = draw(P, Q, dpr, at.left + (at.width - P) / 2, at.top + (at.height - Q) / 2, pill, [], false, true);
    const page = withPage && draw(w, h, 1, left, top, document.body, [menu, back, pill]);
    glass.post({ do: 'picture', W, H, w, h, dpr, words, icons, pill: [P, Q], page, lamp: lava.now(), origin: [left, top], drop }, [words, icons, page].filter(Boolean).map((x) => x.pixels));
    return true;
  }

  // Everything is measured and drawn when the finger lands, so the glass can move the moment it lifts.
  let ready = false;
  function prepare() {
    menu.hidden = false;
    // In the middle of the screen, below what iOS blurs under the clock (where the name starts), and at least down to the pill.
    const top = parseFloat(getComputedStyle(document.querySelector('main')).paddingTop), row = pill.getBoundingClientRect(), button20 = row.top + row.height / 2 + 20;
    list.style.setProperty('--room', innerHeight - 21 - top + 'px');
    const bottom = Math.max(button20, top + list.offsetHeight);
    drop = bottom - button20;
    menu.style.left = (innerWidth - list.offsetWidth) / 2 - SIDE + 'px';
    menu.style.top = bottom - list.offsetHeight - PAD + 'px';
    list.style.touchAction = list.scrollHeight > list.clientHeight ? '' : 'none'; // then the finger only chooses
    onPlace?.(list.scrollHeight > list.clientHeight);
    warm();
    if (!glass || flat) return false;
    const canvas = menu.querySelector('canvas');
    canvas.style.width = SIDE + list.offsetWidth + RIGHT + 'px';
    canvas.style.height = PAD + list.offsetHeight + BELOW + 'px';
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
      if (flat || !glass) pill.classList.add('melted');
      else {
        // The pill is still swollen under the finger: the glass takes over from exactly there.
        const b = pill.getBoundingClientRect(), l = list.getBoundingClientRect(), w = (b.width - 40) / (l.width - 40), part = (l.bottom - drop - b.top - 40) / (l.height - 40);
        const pressed = { w, top: l.bottom - b.bottom - drop, bottom: part, low: drop, lowEnd: drop, r: b.height / 2 };
        glass.post({ do: 'open', calm: calm(), pressed });
      }
      return;
    }
    if (flat || calm()) { list.classList.remove('real'); return gone(); }
    look(false);
    glass.post({ do: 'close' });
  }
  return toggle;
}
