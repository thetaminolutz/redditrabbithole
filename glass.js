// Liquid Glass extras:
// 1) Lensing: in Chromium, each .glass element bends what is behind it near its
//    edges, using an SVG displacement map run through backdrop-filter.
//    Safari (iPhone) does not support SVG backdrop filters, so there it keeps
//    the CSS blur, tint and specular rim only.
// 2) Buttons swell under the finger, stretch after it and light up where it is.
(function () {
  const isChromium = !!(navigator.userAgentData &&
    navigator.userAgentData.brands.some((b) => /Chromium/.test(b.brand)));
  const defs = document.getElementById('filters');
  const NS = 'http://www.w3.org/2000/svg';
  let n = 0;

  // Distance from a point to the edge of a rounded rectangle (positive inside).
  function sdf(x, y, w, h, r) {
    const qx = Math.abs(x - w / 2) - (w / 2 - r);
    const qy = Math.abs(y - h / 2) - (h / 2 - r);
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
    return -(Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r);
  }

  // Red = x shift, green = y shift, 128 = no shift.
  // Inside the bezel, pixels sample from further in, like light bent by a curved edge.
  function displacementMap(w, h, r, bezel) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const dist = sdf(x + .5, y + .5, w, h, r);
        let dx = 0, dy = 0;
        if (dist > 0 && dist < bezel) {
          // surface normal (points inward)
          const gx = sdf(x + 1.5, y + .5, w, h, r) - sdf(x - .5, y + .5, w, h, r);
          const gy = sdf(x + .5, y + 1.5, w, h, r) - sdf(x + .5, y - .5, w, h, r);
          const len = Math.hypot(gx, gy) || 1;
          const t = 1 - dist / bezel;
          const mag = t * t * (3 - 2 * t); // smooth convex falloff
          dx = (gx / len) * mag;
          dy = (gy / len) * mag;
        }
        d[i] = 128 + dx * 127;
        d[i + 1] = 128 + dy * 127;
        d[i + 2] = 128;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  function applyLens(el) {
    const w = el.offsetWidth, h = el.offsetHeight; // layout size, ignores the press scale
    if (!w || !h) return;
    const key = w + 'x' + h;
    if (el.dataset.lens === key) return;
    el.dataset.lens = key;

    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
    const bezel = Math.max(6, Math.min(22, Math.min(w, h) / 2.4));
    const id = el.dataset.lensId || (el.dataset.lensId = 'lg' + (++n));

    let f = document.getElementById(id);
    if (!f) {
      f = document.createElementNS(NS, 'filter');
      f.id = id;
      f.setAttribute('color-interpolation-filters', 'sRGB');
      f.innerHTML = `
        <feImage result="map" x="0" y="0" preserveAspectRatio="none"/>
        <feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="soft"/>
        <feDisplacementMap in="soft" in2="map" xChannelSelector="R" yChannelSelector="G" result="bent"/>
        <feColorMatrix in="bent" type="saturate" values="1.8" result="sat"/>
        <feComponentTransfer in="sat"><feFuncR type="linear" slope="1.08"/><feFuncG type="linear" slope="1.08"/><feFuncB type="linear" slope="1.08"/></feComponentTransfer>`;
      defs.appendChild(f);
    }
    for (const a of ['x', 'y']) f.setAttribute(a, 0);
    f.setAttribute('filterUnits', 'userSpaceOnUse');
    f.setAttribute('width', w);
    f.setAttribute('height', h);
    const img = f.querySelector('feImage');
    img.setAttribute('width', w);
    img.setAttribute('height', h);
    img.setAttribute('href', displacementMap(w, h, r, bezel));
    f.querySelector('feDisplacementMap').setAttribute('scale', Math.round(bezel * 1.6));

    el.style.backdropFilter = `url(#${id})`;
  }

  function lensAll() {
    if (!isChromium) return;
    document.querySelectorAll('.glass').forEach(applyLens);
  }

  // Re-run the lens when a glass element changes size or appears.
  if (isChromium && 'ResizeObserver' in window) {
    const ro = new ResizeObserver(() => requestAnimationFrame(lensAll));
    const watch = () => document.querySelectorAll('.glass').forEach((el) => ro.observe(el));
    watch();
    new MutationObserver(watch).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }

  // ---------- Under the finger ----------
  // Values measured on real iOS 26 buttons at 120 frames a second (liquid_glass_widgets on pub.dev, MIT): a pressed button
  // grows by 17 points whatever its size. A finger that moves away only makes it tremble: about 5 % longer towards the
  // finger, as much thinner across, a few points along. Let go, it snaps back a little too far and settles.
  // Every spring is worked out ahead and handed over as one animation, so the display can run it at 120 frames a second.
  const GROW = 17, STRETCH = .1, LEAN = .15;
  const FAST = [.25, .25], FOLLOW = [.15, .001], BACK = [.28, .45], HOME = [.5, .3]; // seconds, bounce
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const springs = new WeakMap();
  let held = null;

  // Where a spring is after t seconds, and how fast it moves.
  function spring([from, speed, to, [time, bounce]], t) {
    const w = 2 * Math.PI / time, z = 1 - bounce, wd = w * Math.sqrt(1 - z * z);
    const a = from - to, b = (speed + z * w * a) / wd, e = Math.exp(-z * w * t), c = Math.cos(wd * t), s = Math.sin(wd * t);
    return [to + e * (a * c + b * s), e * ((b * wd - z * w * a) * c - (a * wd + z * w * b) * s)];
  }
  function shape([press, x, y], size) {
    const g = 1 + press * GROW / size, m = Math.hypot(x, y), bend = STRETCH * m / size, across = g * (1 - bend), more = m ? g * 2 * bend / (m * m) : 0;
    return `matrix(${[across + more * x * x, more * x * y, more * x * y, across + more * y * y, LEAN * x, LEAN * y].map((v) => v.toFixed(5)).join()})`;
  }
  // press 0 or 1; x and y: the pull in points
  function pull(el, press, x, y, pace, follow) {
    const now = performance.now(), old = springs.get(el);
    const at = old ? old.parts.map((p) => spring(p, (now - old.start) / 1000)) : [[0, 0], [0, 0], [0, 0]];
    const size = old ? old.size : Math.max(el.offsetWidth, el.offsetHeight) * (parseFloat(getComputedStyle(el).scale) || 1);
    const parts = [press, x, y].map((to, i) => [...at[i], to, i ? follow : pace]);
    const long = press ? .4 : .75, frames = [];
    for (let t = 0; t < long; t += 1 / 60) frames.push({ transform: shape(parts.map((p) => spring(p, t)[0]), size) });
    frames.push({ transform: shape([press, x, y], size) });
    const run = el.animate(frames, { duration: long * 1000, fill: 'forwards' });
    old?.run.cancel();
    springs.set(el, { parts, start: now, size, run });
    if (!press) run.onfinish = () => { run.cancel(); if (springs.get(el)?.run === run) springs.delete(el); };
  }
  function light(el, e) {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
    el.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
  }
  function letGo() {
    if (!held) return;
    const { el, since } = held;
    held = null;
    el.classList.remove('held');
    if (calm.matches) return;
    // Even a very quick tap swells visibly.
    setTimeout(() => { if (held?.el !== el) pull(el, 0, 0, 0, BACK, HOME); }, Math.max(0, 90 - (performance.now() - since)));
  }
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest?.('.btn, .caption, .pill');
    if (!el || el.disabled || !e.isPrimary || e.button) return;
    letGo();
    held = { el, id: e.pointerId, x: e.clientX, y: e.clientY, since: performance.now() };
    light(el, e);
    el.classList.add('held');
    if (!calm.matches) pull(el, 1, 0, 0, FAST, FOLLOW);
  }, { passive: true });
  document.addEventListener('pointermove', (e) => {
    if (e.pointerId !== held?.id) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y, far = Math.hypot(dx, dy);
    light(held.el, e);
    if (calm.matches || !far) return;
    // Gives way less and less, never more than 50 points; wide glass gives way less.
    const m = .5 / (1 + .01 * far) * held.el.offsetHeight / held.el.offsetWidth;
    pull(held.el, 1, dx * m, dy * m, FAST, FOLLOW);
  }, { passive: true });
  for (const end of ['pointerup', 'pointercancel']) document.addEventListener(end, (e) => { if (e.pointerId === held?.id) letGo(); }, { passive: true });
  document.addEventListener('visibilitychange', () => document.hidden && letGo());
  document.addEventListener('dragstart', (e) => e.target.closest?.('.btn') && e.preventDefault());

  window.springAt = spring; // also moves the bar at the bottom (lib/tabs.js)
  window.lensAll = lensAll;
  window.addEventListener('load', lensAll);
})();
