// Liquid Glass extras:
// 1) Lensing: in Chromium, each .glass element bends what is behind it near its
//    edges, using an SVG displacement map run through backdrop-filter.
//    Safari (iPhone) does not support SVG backdrop filters, so there it keeps
//    the CSS blur, tint and specular rim only.
// 2) A specular highlight that follows the finger or pointer.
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

  // Highlight follows the pointer / finger across the glass.
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest && e.target.closest('.glass');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
    el.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
  }, { passive: true });
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest && e.target.closest('.glass');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
    el.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
  }, { passive: true });

  window.lensAll = lensAll;
  window.addEventListener('load', lensAll);
})();
