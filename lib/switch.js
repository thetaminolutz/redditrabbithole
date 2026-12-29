// The switch of iOS 26, rebuilt from a screen recording of the real one, frame by frame: a 63 x 28 track with a 37 x 24 knob.
// Touched, the knob lifts off, grows to 59 x 38 and turns from white into a clear lens that bends the track under it; it runs
// to the other side or follows the finger, and sinks back in. Drawn on the graphics chip by a worker (offMain in splash.js).
// Without WebGL the plain switch from the style sheet stays.
const ROOM = 16; // around the track, for the lens

function engine(canvas, post, nextFrame) {
  const ROOM = 16, W = 63, H = 28, TRAVEL = 11; // the knob's middle is this far left or right of the track's
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { post('fail'); return () => {}; }
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, `#version 300 es
    in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`], [gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; out vec4 o;
    uniform float dpr, at, lift, on, wide; uniform vec2 marks;
    float pill(vec2 p, vec2 h) { float r = min(h.x, h.y); vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    vec4 over(vec4 top, vec4 under) { return top + under * (1. - top.a); }
    // The track with its two marks, soft: over how many points its edge fades
    vec4 track(vec2 p, float soft) {
      float a = 1. - smoothstep(-.5, .5, pill(p, vec2(${W / 2}, ${H / 2}.)) / soft);
      vec4 c = mix(vec4(.92, .92, .96, 1.) * .25, vec4(.169, .792, .306, 1.), on) * a;
      float bar = pill(p + vec2(16.8, 0.), vec2(.55, 4.7)), ring = abs(length(p - vec2(16.5, 0.)) - 4.3) - .5;
      c = over(vec4(.88 * marks.x * (1. - smoothstep(-.5, .5, bar / soft))), c);
      return over(vec4(.5 * marks.y * (1. - smoothstep(-.5, .5, ring / soft))), c);
    }
    void main() {
      vec2 p = gl_FragCoord.xy / dpr - vec2(${W / 2 + ROOM}, ${H / 2 + ROOM}.); p.y = -p.y;
      float fine = 1. / dpr, up = clamp(lift, 0., 1.), glass = pow(up, .35); // bends early, clears up late
      vec2 v = p - vec2(at, 0.), big = vec2(18.5, 12.) + vec2(10.8, 7.1) * lift + vec2(wide, wide * .12);
      float d = pill(v, big), inside = clamp(.5 - d * dpr, 0., 1.);
      vec4 c = track(p, fine);
      // Its shadow: a thin dark line right at the edge and a wide faint one below
      float dark = up * (.55 * smoothstep(.9, .1, abs(d - .3)) + .16 * exp(-max(pill(v - vec2(0., 2.), big), 0.) / 4.)) + (1. - up) * .1 * exp(-max(d, 0.) / 1.2);
      c = over(vec4(0., 0., 0., dark * (1. - inside)), c);
      if (inside > 0.) {
        vec2 e = vec2(.25, 0.);
        vec2 n = vec2(pill(v + e.xy, big) - pill(v - e.xy, big), pill(v + e.yx, big) - pill(v - e.yx, big)); n /= max(length(n), .001);
        float deep = max(-d, 0.), side = abs(n.x);
        // The middle makes things smaller, the rim shows what lies further in
        vec2 bent = v * mix(vec2(1.), vec2(1.1, 1.29) + .55 * (1. - up), glass);
        bent -= n * up * (20. * exp(-deep / .9) + 7. * side * exp(-deep / 3.2));
        vec4 seen = track(vec2(at, 0.) + bent, mix(8., fine * 1.6, smoothstep(.4, .97, up)));
        // Darker under the top and towards the ends
        float shade = mix(.66, 1.06, smoothstep(1., 17., -pill(v - vec2(0., 5.5), big)));
        seen.rgb *= mix(1., shade, up);
        seen = over(vec4(.065 + .03 * smoothstep(-19., 19., v.y)) * vec4(1., 1., 1., 1.), seen);
        float rim = exp(-deep / .45) * up;
        seen.rgb *= 1. + .5 * rim;
        seen = over(vec4(rim * mix(.16, .34, abs(n.y))), seen);
        seen = over(vec4(1. - smoothstep(0., .88, up)), seen);
        c = mix(c, seen, inside);
      }
      o = c;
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
  const u = {};
  for (const name of ['dpr', 'at', 'lift', 'on', 'wide', 'marks']) u[name] = gl.getUniformLocation(program, name);

  // Springs without a swing. pace: per millisecond, fitted to the recording
  const spring = (x) => ({ x, v: 0, to: x });
  const move = (s, pace, dt) => { const a = s.x - s.to, c = s.v + pace * a, e = Math.exp(-pace * dt); s.x = s.to + (a + c * dt) * e; s.v = (s.v - pace * c * dt) * e; };
  const place = spring(-1), lift = spring(0), green = spring(0), line = spring(0), ring = spring(1); // the marks I and O: not while it is held
  let dpr = 3, down = false, drag = false, calm = false, last = 0, still = 9, told = false, turn = 0, beat = 0;
  function paint() {
    const s = self.switchShow || { at: place.x, lift: lift.x, on: green.x, wide: Math.min(4, Math.abs(place.v) * 270), marks: [line.x, ring.x] };
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.at, s.at * TRAVEL); gl.uniform1f(u.lift, s.lift); gl.uniform1f(u.on, Math.max(0, Math.min(1, s.on))); gl.uniform1f(u.wide, s.wide * Math.min(1, s.lift));
    gl.uniform2f(u.marks, ...s.marks);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    const dt = Math.min(34, Math.max(0, now - last)); last = now;
    lift.to = down || Math.abs(place.x - place.to) > .19 ? 1 : 0;
    move(place, drag ? .06 : .0185, dt); move(lift, lift.to ? .046 : .0205, dt); move(green, .0145, dt);
    line.to = down ? 0 : green.to; ring.to = down ? 0 : 1 - green.to; move(line, .035, dt); move(ring, .035, dt);
    const rest = [place, lift, green, line, ring].every((s) => Math.abs(s.x - s.to) < .002 && Math.abs(s.v) < 1e-4);
    if (rest) for (const s of [place, lift, green, line, ring]) { s.x = s.to; s.v = 0; }
    paint();
    still = rest ? still + 1 : 0; // WebKit shows a worker's last drawing only once another one follows
    if (still < 4) return next();
    beat = 0;
    if (!told) { told = true; post('ready'); }
  }
  // iOS sometimes swallows a frame, for example when the app goes to the background. Then the next message starts a new round.
  function next() { const mine = ++turn; beat = performance.now(); nextFrame((now) => mine === turn && tick(now)); }
  function wake() { still = 0; if (beat && performance.now() - beat < 400) return; last = performance.now() - 8; next(); /* moves with the very first picture */ }
  return (m) => {
    if (m.dpr) { dpr = m.dpr; calm = m.calm; canvas.width = Math.round((W + 2 * ROOM) * dpr); canvas.height = Math.round((H + 2 * ROOM) * dpr); }
    if (m.down !== undefined) { down = m.down && !calm; if (!down) drag = false; }
    if (m.at !== undefined) { drag = true; place.to = m.at; }
    if (m.on !== undefined) { place.to = m.on ? 1 : -1; green.to = m.on ? 1 : 0; if (m.now || calm) { place.x = place.to; green.x = green.to; if (m.now) { line.x = green.to; ring.x = 1 - green.to; } } }
    if (m.green !== undefined) green.to = m.green ? 1 : 0;
    wake();
  };
}

// button: has aria-pressed and a <u> as its switch. Whoever changes aria-pressed moves the switch.
export function glassSwitch(button) {
  const box = button.querySelector('u'), dpr = Math.min(devicePixelRatio, 3);
  const isOn = () => button.getAttribute('aria-pressed') === 'true';
  let glass = null, here = false;
  function start() {
    const canvas = document.createElement('canvas');
    box.replaceChildren(canvas);
    glass = window.offMain(engine, canvas, said, here);
    glass.post({ dpr, on: isOn(), now: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches });
  }
  function said(what) {
    if (what === 'ready') return box.classList.add('live');
    glass?.stop(); glass = null; box.replaceChildren(); // the plain one does it
    if (!here) { here = true; queueMicrotask(start); }
  }
  start();
  new MutationObserver(() => { if (!touch) glass?.post({ on: isOn() }); }).observe(button, { attributeFilter: ['aria-pressed'] });

  let touch = null, dragged = 0, check = 0;
  button.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button || button.disabled) return;
    const r = box.getBoundingClientRect();
    touch = { id: e.pointerId, x: e.clientX, on: isOn(), to: isOn(), drag: false, held: e.clientX > r.left - 12 };
    if (touch.held) glass?.post({ down: true }); // elsewhere in the row it lifts off with the tap itself
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== touch?.id || !touch.held) return;
    const dx = e.clientX - touch.x;
    if (!touch.drag && Math.abs(dx) < 5) return;
    touch.drag = true;
    let at = (touch.on ? 1 : -1) + dx / 11;
    const past = (v) => .7 * Math.tanh(v / 2.5); // a rubber band beyond the ends
    at = at < -1 ? -1 + past(at + 1) : at > 1 ? 1 + past(at - 1) : at;
    if (at > 0 !== touch.to) { touch.to = at > 0; glass?.post({ green: touch.to }); }
    glass?.post({ at });
  });
  const end = (e) => {
    if (e.pointerId !== touch?.id) return;
    const { drag, to, on } = touch, done = e.type === 'pointerup';
    touch = null;
    if (drag) dragged = performance.now();
    if (drag && done && to !== on) button.click();
    const r = button.getBoundingClientRect(), tap = done && !drag && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    // A tap: off it goes, without waiting for the click that iOS sends a moment later
    glass?.post({ down: false, on: tap ? !isOn() : isOn() });
    clearTimeout(check);
    if (tap) check = setTimeout(() => { if (!touch) glass?.post({ on: isOn() }); }, 500); // no click after all
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  // The finger's own click after a drag would flip it back.
  button.addEventListener('click', (e) => { if (e.isTrusted && performance.now() - dragged < 350) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
