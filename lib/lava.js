// The lava lamp behind the app: orange blobs that rise, sink and melt into each other. Drawn on the graphics chip by a
// worker, 120 times a second (see offMain in splash.js). Where the blobs are depends only on the time, so the topic
// menu's glass can ask for the very same picture (canvas.sketch) while the lamp is held still.

// Used by the worker, too: only what is inside.
function lamp() {
  // x, sway, size (all in screen widths), seconds for one round trip, start
  const BLOBS = [
    [.30, .12, .150, 53, .2], [.70, .13, .135, 44, 2.1], [.50, .18, .110, 35, 4.0], [.22, .10, .090, 40, 5.2],
    [.80, .10, .105, 48, .9], [.42, .16, .080, 31, 3.1], [.62, .17, .070, 27, 5.9], [.36, .14, .095, 38, 1.6],
  ];
  const N = BLOBS.length;
  // Each blob as x, y, radius in points
  const where = (t, w, h) => BLOBS.map(([x, sway, r, round, start], i) => {
    const s = Math.sin((t / round) * 6.2832 + start), up = Math.sign(s) * Math.abs(s) ** .8;  // waits a little at the ends
    return [
      (x + sway * Math.sin(t / (round * .37) + i * 2.4)) * w,
      h * (.54 - .56 * up),
      r * w * (1 + .07 * Math.sin(t / 3.1 + i * 1.7)),
    ];
  });
  return { N, where };
}

const GLOW = 60; // how far the light reaches around a blob, in points

function engine(canvas, post, nextFrame) {
  const { N, where } = LAMP();
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) { post('fail'); return () => {}; }
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, `#version 300 es
    in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`], [gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; out vec4 o; uniform vec2 size; uniform float dpr, t; uniform vec3 blob[${N}];
    void main() {
      vec2 p = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr, s = p;
      // Slow wobble, and everything a little longer than wide: nothing in a lava lamp is a perfect ball
      s += vec2(13. * sin(p.y / 71. + t * .27) + 6. * sin(p.y / 33. - t * .41), 11. * sin(p.x / 63. - t * .22));
      // A drop of field around every blob; where they add up to 1 is the surface.
      float f = 0.; vec2 g = vec2(0.);
      for (int i = 0; i < ${N}; i++) {
        vec2 v = (s - blob[i].xy) * vec2(1., .8); float dd = max(dot(v, v), 1.), q = blob[i].z * blob[i].z / dd; q *= sqrt(q);
        f += q; g -= 3. * q * v / dd;
      }
      // The warm pool at the bottom of the lamp
      float wave = 9. * sin(p.x / 58. + t * .31) + 6. * sin(p.x / 31. - t * .23);
      float pool = exp((p.y - size.y + 26. + wave) / 26.); f += pool; g.y += pool / 26.;
      float d = (f - 1.) / max(length(g), .0001);        // about the distance to the surface, inside is positive
      float in1 = max(smoothstep(-1.2, 1.2, d), smoothstep(1.3, 1.6, f)), low = p.y / size.y;
      vec2 n = g / max(length(g), .0001);
      float deep = 1. - exp(-max(f - 1., 0.) / 1.1);  // 0 at the skin, 1 in the middle
      vec3 body = mix(vec3(.46, .115, .018), vec3(.66, .20, .035), deep); // hottest in the middle
      body *= .72 + .34 * low - .2 * n.y * (1. - deep);  // lit from the lamp below
      vec3 air = vec3(.30, .085, .012) * exp(min(d, 0.) / ${GLOW}. * 2.2) + vec3(.05, .012, .001) * low;
      vec3 c = mix(air, body, in1);
      c *= mix(.42, 1., smoothstep(60., 230., p.y));      // calmer behind the name and the times
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - .5) / 255.; // no visible steps in the dark
      o = vec4(c, 1.);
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
  const at = (name) => gl.getUniformLocation(program, name), uBlob = at('blob'), uTime = at('t');
  let w = 0, h = 0, run = 0;
  const draw = (t) => {
    gl.uniform3fv(uBlob, where(t, w, h).flat());
    gl.uniform1f(uTime, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return (m) => {
    const me = ++run;
    if (m.w && (m.w !== w || m.h !== h)) {
      ({ w, h } = m);
      canvas.width = Math.round(w * m.dpr); canvas.height = Math.round(h * m.dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at('size'), w, h); gl.uniform1f(at('dpr'), m.dpr);
    }
    if (m.hold) {
      // WebKit shows a worker's last drawing only once another one follows, so it is drawn a few times.
      let left = 3;
      const still = () => { if (me !== run) return; draw(m.t); if (--left) nextFrame(still); };
      nextFrame(still);
      return;
    }
    let start = 0;
    const tick = (now) => { if (me !== run) return; start ||= now; draw(m.t + (now - start) / 1000); nextFrame(tick); };
    nextFrame(tick);
  };
}

export function lavaLamp(canvas) {
  const { where } = lamp(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = Math.random() * 600, since = 0, held = true, here = false, on = false, glass = null;
  const now = () => (held ? t : t + (performance.now() - since) / 1000);
  const size = () => ({ w: innerWidth, h: innerHeight, dpr: 1.5 });
  const source = new Function(`return (${engine})`.replace('LAMP()', `(${lamp})()`).replaceAll('${GLOW}', GLOW))();

  function start() {
    glass = window.offMain(source, canvas, (what) => {
      if (what !== 'fail') return;
      glass.stop(); glass = null;
      if (here) return;                                   // no WebGL at all: the app simply stays black
      here = true;
      const fresh = canvas.cloneNode(); fresh.sketch = canvas.sketch;
      canvas.replaceWith(fresh); canvas = fresh;
      start();
    }, here);
    if (glass) glass.post({ ...size(), t, hold: held });
  }
  function hold() { if (held) return; t = now(); held = true; glass?.post({ t, hold: true }); }
  function go() {
    if (!on || calm || !held || document.hidden) return;
    held = false; since = performance.now();
    glass?.post({ t });
  }

  // The same picture for the menu's glass, small: it only shows it blurred. Keep in step with the shader above.
  canvas.sketch = (ctx, area) => {
    if (!on || !glass) return;
    const S = 6, W = innerWidth, H = innerHeight, time = now(), blobs = where(time, W, H);
    const cols = Math.ceil((area.right - area.left) / S), rows = Math.ceil((area.bottom - area.top) / S);
    const small = document.createElement('canvas'); small.width = cols; small.height = rows;
    const c = small.getContext('2d'), image = c.createImageData(cols, rows), data = image.data;
    const mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k += 4) {
      const x = area.left + (i + .5) * S, y = area.top + (j + .5) * S;
      const sx = x + 13 * Math.sin(y / 71 + time * .27) + 6 * Math.sin(y / 33 - time * .41), sy = y + 11 * Math.sin(x / 63 - time * .22);
      let f = 0, gx = 0, gy = 0;
      for (const [bx, by, r] of blobs) {
        const vx = sx - bx, vy = (sy - by) * .8, dd = Math.max(vx * vx + vy * vy, 1), q = (r * r / dd) ** 1.5;
        f += q; gx -= 3 * q * vx / dd; gy -= 3 * q * vy / dd;
      }
      const pool = Math.exp((y - H + 26 + 9 * Math.sin(x / 58 + time * .31) + 6 * Math.sin(x / 31 - time * .23)) / 26);
      f += pool; gy += pool / 26;
      const len = Math.max(Math.hypot(gx, gy), .0001), d = (f - 1) / len, inside = Math.max(step(-3, 3, d), step(1.3, 1.6, f)), low = y / H;
      const deep = 1 - Math.exp(-Math.max(f - 1, 0) / 1.1), light = .72 + .34 * low - .2 * gy / len * (1 - deep);
      const air = Math.exp(Math.min(d, 0) / GLOW * 2.2), top = mix(.42, 1, step(60, 230, y)) * 255;
      data[k] = mix(.30 * air + .05 * low, mix(.46, .66, deep) * light, inside) * top;
      data[k + 1] = mix(.085 * air + .012 * low, mix(.115, .20, deep) * light, inside) * top;
      data[k + 2] = mix(.012 * air + .001 * low, mix(.018, .035, deep) * light, inside) * top;
      data[k + 3] = 255;
    }
    c.putImageData(image, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(small, area.left, area.top, cols * S, rows * S);
  };

  document.addEventListener('visibilitychange', () => (document.hidden ? hold() : go()));
  addEventListener('resize', () => { if (!glass) return; t = now(); since = performance.now(); glass.post({ ...size(), t, hold: held }); });
  return {
    hold, go,
    light() { if (on) return; on = true; start(); go(); document.body.classList.add('lit'); },
  };
}
