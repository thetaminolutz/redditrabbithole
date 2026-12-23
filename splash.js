// Opening animation: the hole bounces open, the logo's rabbit pops up like in the TikTok banner and slips back in, the hole
// closes and the home screen bounces in. Plays once per app start; a tap skips it.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const C = '#F4EFE6', O = '#FF5F1F', K = '#0B0B0C';
  const PAW = 'M-26 4C-26-14-15-23 0-23S26-14 26 4A9.5 10 0 0 1 8.5 11A9 9 0 0 1-8.5 11A9.5 10 0 0 1-26 4Z';
  const TOES = 'M8.5 11Q9.5 5 7.5 0M-8.5 11Q-9.5 5-7.5 0';
  const paw = `<path d="${PAW}" fill="${C}" stroke="${O}" stroke-width="10" paint-order="stroke" stroke-linejoin="round"/><path d="${TOES}" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`;
  const ear = `<rect x="-25" y="-198" width="50" height="218" rx="25" fill="${C}"/><rect x="-12" y="-173" width="24" height="148" rx="12" fill="${O}"/>`;
  const eye = `<ellipse rx="15" ry="19" fill="${K}"/><circle cx="4.5" cy="-7.6" r="4.8" fill="${C}"/>`;

  // Same coordinates as icons/logo.svg: the middle of the hole is at 256,372.
  const el = document.createElement('div');
  el.className = 'splash';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg width="100%" height="100%"><defs><clipPath id="hole"><path d="M-900 -2000H1400V376H378A122 34 0 0 1 134 376H-900Z"/></clipPath></defs>
    <g id="stage"><ellipse cx="256" cy="372" rx="176" ry="58" fill="${C}"/><ellipse cx="256" cy="373" rx="153" ry="46" fill="${O}"/><ellipse cx="256" cy="376" rx="122" ry="34" fill="${K}"/>
    <g clip-path="url(#hole)"><g id="bunny"><g id="earL">${ear}</g><g id="earR">${ear}</g>
      <path d="M166 500V354C166 298 206 268 256 268S346 298 346 354V500Z" fill="${C}"/><g id="eyeL">${eye}</g><g id="eyeR">${eye}</g></g>
      <g id="pawsIn"></g></g><g id="pawsOut"><g id="pawL">${paw}</g><g id="pawR">${paw}</g></g></g></svg>`;
  document.body.append(el);
  const N = Object.fromEntries(['stage', 'bunny', 'earL', 'earR', 'eyeL', 'eyeR', 'pawsIn', 'pawsOut', 'pawL', 'pawR'].map((id) => [id, el.querySelector('#' + id)]));

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const set = (n, tr) => n.setAttribute('transform', tr);

  // The rabbit moves exactly like in the TikTok banner. t = banner time: up at IN, down at OUT, gone at 3.35.
  const HIDDEN = 300, IN = 0.35, OUT = 2.8;
  const headY = (t) => {
    if (t < IN) return HIDDEN;
    if (t < OUT) return HIDDEN * Math.exp(-7.2 * (t - IN)) * Math.cos(10 * (t - IN));
    const hop = seg(t, OUT, OUT + 0.2);
    return hop < 1 ? -20 * ease(hop) : -20 + (HIDDEN + 20) * seg(t, OUT + 0.2, OUT + 0.55) ** 2;
  };
  // Paws: [height, squash]. They come up inside the hole, land on the edge, let go at the end.
  const pawAt = (t) => {
    if (t < 0.8) return [70 - 108 * ease(seg(t, 0.62, 0.8)), 0];
    if (t < 0.92) return [-38 + 38 * seg(t, 0.8, 0.92) ** 2, 0];
    if (t < 1.25) return [0, 0.28 * Math.exp(-11 * (t - 0.92)) * Math.cos(20 * (t - 0.92))];
    if (t < OUT + 0.2) return [-38 * ease(seg(t, OUT + 0.06, OUT + 0.2)), 0];
    return [-38 + 108 * seg(t, OUT + 0.2, OUT + 0.36) ** 2, 0];
  };

  function drawRabbit(t) {
    const y = headY(t);
    const speed = (headY(t + 0.012) - headY(t - 0.012)) / 0.024;
    const long = Math.min(0.12, Math.abs(speed) / 9000);
    const flop = t < IN + 0.05 ? 0 : Math.max(-13, Math.min(13, ((headY(t - 0.05) - headY(t - 0.09)) / 0.04) * 0.013));
    const look = -5 * ease(seg(t, 1.5, 1.6)) + 10 * ease(seg(t, 1.95, 2.07)) - 5 * ease(seg(t, 2.4, 2.5));
    const lid = 1 - 0.92 * Math.max(0, 1 - Math.abs(t - 1.36) / 0.075, 1 - Math.abs(t - 2.45) / 0.075);
    set(N.bunny, `translate(256 ${482 + y}) scale(${1 - 0.6 * long} ${1 + long}) translate(-256 -440)`);
    set(N.earL, `translate(219 300) rotate(${-(9 - flop)})`);
    set(N.earR, `translate(293 300) rotate(${9 - flop})`);
    set(N.eyeL, `translate(${219 + look} 335) scale(1 ${lid})`);
    set(N.eyeR, `translate(${293 + look} 335) scale(1 ${lid})`);
    const [py, squash] = pawAt(t);
    const outside = t > 0.75 && t < OUT + 0.25 && (py <= -28 || (t >= 0.8 && t < OUT + 0.2));
    const home = outside ? N.pawsOut : N.pawsIn; // on top of the front edge, or behind it
    for (const [n, side] of [[N.pawL, -1], [N.pawR, 1]]) {
      if (n.parentNode !== home) home.append(n);
      set(n, `translate(${256 + side * 100} ${390 + py}) rotate(${-side * 17}) scale(${1.15 * (1 + squash)} ${1.15 * (1 - squash)})`);
    }
  }

  // Around it: the hole bounces open first and closes once he is gone.
  const BANNER = 0.3, CLOSE = 3.68, END = 4.1;
  const wobble = (u) => (u <= 0 ? 0 : 1 - Math.exp(-5.5 * u) * Math.cos(11 * u));
  function draw(t) {
    const k = Math.min(innerWidth, 430) / 560;
    const shut = seg(t, CLOSE, END - 0.02);
    const close = shut < 0.3 ? 1 + 0.09 * ease(shut / 0.3) : 1.09 * (1 - ((shut - 0.3) / 0.7) ** 2);
    // The wobble has faded out by the time he pops up, so the bounce is the banner's alone.
    const calm = ease(seg(t, 0.45, BANNER + IN + 0.05));
    const open = (u) => wobble(u) * (1 - calm) + calm;
    set(N.stage, `translate(${innerWidth / 2} ${innerHeight * 0.54}) scale(${k * open(t) * close} ${k * open(t - 0.05) * close}) translate(-256 -372)`);
    drawRabbit(t - BANNER);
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
  setTimeout(finish, 6500);
  draw(0.001);
  requestAnimationFrame(frame);
})();
