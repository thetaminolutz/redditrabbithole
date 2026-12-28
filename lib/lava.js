// The lava lamp behind the app: a blurred glow whose blobs rise, sink and melt into each other. Drawn on the
// graphics chip by a worker (see offMain in splash.js). The picture depends only on the time, so the topic menu's glass
// works out the very same lava for itself and both keep moving together.

import { born, RAINBOW, TURN } from './rainbow.js?v=102';

// Goes into the workers as text: only what is inside.
function lamp(RAINBOW, TURN) {
  // x, sway, size (all in screen widths), seconds for one round trip, start
  const BLOBS = [
    [.30, .12, .150, 53, .2], [.70, .13, .135, 44, 2.1], [.50, .18, .110, 35, 4.0], [.22, .10, .090, 40, 5.2],
    [.80, .10, .105, 48, .9], [.42, .16, .080, 31, 3.1], [.62, .17, .070, 27, 5.9], [.36, .14, .095, 38, 1.6],
  ];
  // Each blob as x, y, radius in points
  const where = (t, w, h) => BLOBS.map(([x, sway, r, round, start], i) => {
    const s = Math.sin((t / round) * 6.2832 + start), up = Math.sign(s) * Math.abs(s) ** .8;  // waits a little at the ends
    return [
      (x + sway * Math.sin(t / (round * .37) + i * 2.4)) * w,
      h * (.54 - .56 * up),
      r * w * (1 + .07 * Math.sin(t / 3.1 + i * 1.7)),
    ];
  });
  const GLSL = `
    uniform vec3 blob[${BLOBS.length}]; uniform vec2 screen; uniform float t, turn, open;
    ${RAINBOW}
    vec3 lava(vec2 p) {
      // Slow wobble, and everything a little longer than wide: nothing in a lava lamp is a perfect ball
      vec2 s = p + vec2(13. * sin(p.y / 71. + t * .27) + 6. * sin(p.y / 33. - t * .41), 11. * sin(p.x / 63. - t * .22));
      // Every blob is a soft cloud of light; where clouds meet they add up, so they still melt into each other.
      float f = 0.;
      for (int i = 0; i < ${BLOBS.length}; i++) { vec2 v = (s - blob[i].xy) * vec2(1., .8); f += exp(-dot(v, v) / (1.7 * blob[i].z * blob[i].z)); }
      float low = p.y / screen.y, wave = 16. * sin(p.x / 90. + t * .31) + 9. * sin(p.x / 52. - t * .23);
      f += .9 * exp(min(p.y - screen.y + wave, 0.) / 75.);  // the warm pool at the bottom of the lamp
      float k = 1. - exp(-1.15 * f);
      // The colour wanders through the rainbow with the accents (lib/rainbow.js) and drifts: a little further here, less there
      float hue = .5 + .3 * sin(p.x / 170. + p.y / 260. + t * .11) + .2 * sin(p.y / 190. - p.x / 230. - t * .083);
      vec3 c = rainbow(turn + open * (110. * (hue - .5) + 110. * (.75 - low))) * .92 * k * mix(.45, 1., k) * (.72 + .3 * low);
      return c * mix(.42, 1., smoothstep(40., 260., p.y));  // calmer behind the name and the times
    }`;
  // One clock for all workers: seconds since epoch (in ms), or a still picture
  const clock = (m) => m.still ?? (performance.timeOrigin + performance.now() - m.epoch) / 1000;
  const set = (gl, u, m) => {
    const t = clock(m);
    gl.uniform3fv(u.blob, where(t, m.w, m.h).flat());
    gl.uniform2f(u.screen, m.w, m.h);
    gl.uniform1f(u.t, t);
    const age = Math.max(0, performance.timeOrigin + performance.now() - m.born) / 1000, k = m.still === undefined ? Math.min(1, age / TURN.OPENING) : 1;
    gl.uniform1f(u.turn, TURN.START + (m.still === undefined ? ((age / TURN.ROUND) % 1) * 360 : 0));
    gl.uniform1f(u.open, k * k * (3 - 2 * k));
  };
  return { GLSL, set };
}
// An engine for offMain with the lamp built in: LAMP() inside it stands for the function above.
export const withLamp = (engine) => new Function(`return (${engine})`.replace('LAMP()', () => `(${lamp})(${JSON.stringify(RAINBOW)}, ${JSON.stringify(TURN)})`))();

function engine(canvas, post, nextFrame) {
  const { GLSL, set } = LAMP();
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) { post('fail'); return () => {}; }
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, `#version 300 es
    in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`], [gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; out vec4 o; ${GLSL}
    void main() {
      vec3 c = lava(vec2(gl_FragCoord.x, screen.y - gl_FragCoord.y));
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
  const u = Object.fromEntries(['blob', 'screen', 't', 'turn', 'open'].map((name) => [name, gl.getUniformLocation(program, name)]));
  let run = 0;
  return (m) => {
    const me = ++run;
    if (m.stop) return;
    canvas.width = m.w; canvas.height = m.h; // one dot per point is plenty for something this soft
    gl.viewport(0, 0, m.w, m.h);
    let left = 4; // WebKit shows a worker's last drawing only once another one follows, so a still picture is drawn a few times
    const tick = () => {
      if (me !== run) return;
      set(gl, u, m);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (m.still === undefined || --left) nextFrame(tick);
    };
    nextFrame(tick);
  };
}

export function lavaLamp(canvas) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wall = () => performance.timeOrigin + performance.now();
  let epoch = wall() - Math.random() * 6e5, paused = 0, here = false, glass = null;
  // On the home screen iOS grows the app to the full screen a moment after the start (see style.css): already count on it.
  const tall = () => (navigator.standalone && innerWidth === screen.width ? Math.max(innerHeight, screen.height) : innerHeight);
  // What a worker needs to know to draw the same lava
  const now = () => ({ w: innerWidth, h: tall(), epoch, born, still: calm ? 100 : undefined });

  function start() {
    glass = window.offMain(withLamp(engine), canvas, (what) => {
      if (what !== 'fail') return;
      glass?.stop(); glass = null;
      if (here) return;                                   // no WebGL at all: the app simply stays black
      here = true;
      const fresh = canvas.cloneNode();
      canvas.replaceWith(fresh); canvas = fresh;
      start();
    }, here);
    fit();
  }
  function fit() { canvas.style.height = tall() + 'px'; glass?.post(now()); }
  // Only rests while the app is out of sight, and goes on where it was.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { paused ||= wall(); glass?.post({ stop: true }); return; }
    if (paused) epoch += wall() - paused;
    paused = 0;
    fit();
  });
  addEventListener('resize', () => { if (!paused) fit(); });
  return {
    now: () => ({ ...now(), light: glass ? +getComputedStyle(canvas).opacity : 0 }),
    light() { if (glass) return; start(); document.body.classList.add('lit'); },
  };
}
