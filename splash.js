// Opening animation: the hole bounces open, the logo's rabbit pops up, blinks and slips back in, the hole
// closes and the home screen bounces in. Plays once per app start; a tap skips it.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const C = '#F4EFE6', O = '#FF5F1F', K = '#0B0B0C';
  const PAW = 'M-26 4C-26-14-15-23 0-23S26-14 26 4A9.5 10 0 0 1 8.5 11A9 9 0 0 1-8.5 11A9.5 10 0 0 1-26 4Z';
  const TOES = 'M8.5 11Q9.5 5 7.5 0M-8.5 11Q-9.5 5-7.5 0';
  const paw = `<path d="${PAW}" fill="${C}" stroke="${O}" stroke-width="10" paint-order="stroke" stroke-linejoin="round"/><path d="${TOES}" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`;
  const ear = `<rect x="-25" y="-198" width="50" height="218" rx="25" fill="${C}"/><rect x="-12" y="-173" width="24" height="148" rx="12" fill="${O}"/>`;
  const eye = `<ellipse rx="15" ry="19" fill="${K}"/><circle cx="4.5" cy="-7.6" r="4.8" fill="${C}"/>`;

  // Units of icons/logo.svg, with the middle of the hole at 0,0.
  const el = document.createElement('div');
  el.className = 'splash';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg width="100%" height="100%"><defs><clipPath id="hole"><path d="M-900 -2000H900V4H122A122 34 0 0 1 -122 4H-900Z"/></clipPath></defs>
    <g id="stage"><ellipse rx="176" ry="58" fill="${C}"/><ellipse cy="1" rx="153" ry="46" fill="${O}"/><ellipse cy="4" rx="122" ry="34" fill="${K}"/>
    <g clip-path="url(#hole)"><g id="bunny"><g id="earL">${ear}</g><g id="earR">${ear}</g>
      <path d="M-90 220V24C-90-32-50-62 0-62S90-32 90 24V220Z" fill="${C}"/><g id="eyeL">${eye}</g><g id="eyeR">${eye}</g>
      <path d="M-7 31H7L0 38Z" fill="${O}" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M-18 46H18C18 57 10 64 0 64S-18 57-18 46Z" fill="${K}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-10 45H-1V54Q-1 56-3 56H-8Q-10 56-10 54ZM1 45H10V54Q10 56 8 56H3Q1 56 1 54Z" fill="${C}"/></g>
      <g id="pawsIn"></g></g><g id="pawsOut"><g id="pawL">${paw}</g><g id="pawR">${paw}</g></g></g></svg>`;
  document.body.append(el);
  const N = Object.fromEntries(['stage', 'bunny', 'earL', 'earR', 'eyeL', 'eyeR', 'pawsIn', 'pawsOut', 'pawL', 'pawR'].map((id) => [id, el.querySelector('#' + id)]));

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const mix = (a, b, x) => a + (b - a) * x;
  const spring = (u, k, w) => (u <= 0 ? 1 : Math.exp(-k * u) * Math.cos(w * u)); // 1 -> 0 with a bounce
  const set = (n, tr) => n.setAttribute('transform', tr);

  // Seconds: the hole opens, he pops up, blinks, slips back in, the hole closes.
  const POP = 0.7, BLINK = 1.5, DOWN = 1.95, GONE = 2.35, CLOSE = 2.38, END = 2.8;
  const REST = 7, HIDDEN = 330;

  const headY = (t) => {
    if (t < DOWN) return REST + (HIDDEN - REST) * spring(t - POP, 8.3, 10); // nose and teeth only show at the top of the jump
    const hop = seg(t, DOWN, DOWN + 0.14), drop = seg(t, DOWN + 0.14, GONE);
    return REST - 20 * ease(hop) + (HIDDEN - REST + 20) * drop ** 2;
  };

  function draw(t) {
    const k = Math.min(innerWidth, 430) / 560;
    // Opens slowly and wobbles like jelly; swells a little before it closes.
    const shut = seg(t, CLOSE, END - 0.02);
    const close = shut < 0.3 ? 1 + 0.09 * ease(shut / 0.3) : 1.09 * (1 - ((shut - 0.3) / 0.7) ** 2);
    const wide = (1 - spring(t, 5, 11)) * close, tall = (1 - spring(t - 0.05, 5, 11)) * close;
    const plop = 0.12 * spring(t - GONE, 10, 26) * (t >= GONE ? 1 : 0);
    set(N.stage, `translate(${innerWidth / 2} ${innerHeight * 0.54}) scale(${Math.max(0, k * wide * (1 + plop / 2))} ${Math.max(0, k * tall * (1 - plop))})`);

    const y = headY(t);
    const speed = (headY(t + 0.012) - headY(t - 0.012)) / 0.024;
    const long = Math.min(0.12, Math.abs(speed) / 9000);
    set(N.bunny, `translate(0 ${y}) translate(0 130) scale(${1 - 0.6 * long} ${1 + long}) translate(0 -130)`);
    const flop = t < POP + 0.05 ? 0 : Math.max(-13, Math.min(13, ((headY(t - 0.05) - headY(t - 0.09)) / 0.04) * 0.013));
    set(N.earL, `translate(-37 -26) rotate(${-9 + flop})`);
    set(N.earR, `translate(37 -26) rotate(${9 - flop})`);
    const blink = 1 - 0.92 * Math.max(0, 1 - Math.abs(t - BLINK) / 0.09);
    set(N.eyeL, `translate(-37 -2) scale(1 ${blink})`);
    set(N.eyeR, `translate(37 -2) scale(1 ${blink})`);

    // Paws come up inside the hole, land on the edge, let go at the end.
    const up = seg(t, POP + 0.2, POP + 0.36), land = seg(t, POP + 0.36, POP + 0.47);
    const lift = seg(t, DOWN + 0.04, DOWN + 0.17), sink = seg(t, DOWN + 0.17, DOWN + 0.32);
    const py = t < DOWN ? mix(95, -22, ease(up)) + 40 * land ** 2 : 18 - 38 * ease(lift) + 115 * sink ** 2;
    const squash = land === 1 && t < DOWN ? 0.26 * spring(t - POP - 0.47, 9, 19) : 0;
    const home = up < 1 || sink > 0 ? N.pawsIn : N.pawsOut; // behind the front edge, or on top of it
    for (const [n, side] of [[N.pawL, -1], [N.pawR, 1]]) {
      if (n.parentNode !== home) home.append(n);
      set(n, `translate(${side * 100} ${py}) rotate(${-side * 17}) scale(${1.15 * (1 + squash)} ${1.15 * (1 - squash)})`);
    }
  }

  let start = 0, over = false;
  function finish() {
    if (over) return;
    over = true;
    document.body.classList.add('arriving');
    el.classList.add('done');
    setTimeout(() => el.remove(), 250);
    setTimeout(() => document.body.classList.remove('arriving'), 1100);
  }
  function frame(now) {
    if (over) return;
    start ||= now;
    const t = window.splashTime ?? (now - start) / 1000;
    if (t >= END) return finish();
    draw(t);
    requestAnimationFrame(frame);
  }
  el.addEventListener('pointerdown', finish);
  setTimeout(finish, 5000);
  draw(0.001);
  requestAnimationFrame(frame);
})();
