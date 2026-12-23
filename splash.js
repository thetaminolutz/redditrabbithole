// Opening animation: the logo's rabbit peeks out, leaps right at you and swallows the screen.
// Plays once per app start; a tap skips it.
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
  el.innerHTML = `<svg width="100%" height="100%"><defs><clipPath id="hole"><path d="M-900 -2000H900V4H122A122 34 0 0 1 -122 4H-900Z"/></clipPath><clipPath id="lips"><ellipse id="lip"/></clipPath></defs>
    <g id="stage"><ellipse rx="176" ry="58" fill="${C}"/><ellipse cy="1" rx="153" ry="46" fill="${O}"/><ellipse cy="4" rx="122" ry="34" fill="#000"/>
    <g id="inHole"><g id="bunny">
      <ellipse cx="-34" cy="196" rx="30" ry="17" fill="${C}"/><ellipse cx="34" cy="196" rx="30" ry="17" fill="${C}"/>
      <ellipse cx="0" cy="134" rx="68" ry="66" fill="${C}"/><ellipse cx="0" cy="146" rx="38" ry="42" fill="${O}" opacity=".9"/>
      <g id="arms"><ellipse cx="-62" cy="112" rx="17" ry="30" transform="rotate(38 -62 112)" fill="${C}"/><ellipse cx="62" cy="112" rx="17" ry="30" transform="rotate(-38 62 112)" fill="${C}"/></g>
      <g id="earL">${ear}</g><g id="earR">${ear}</g>
      <ellipse id="jaw" cy="60" fill="${C}"/>
      <path d="M-90 24C-90-32-50-62 0-62S90-32 90 24C90 70 50 90 0 90S-90 70-90 24Z" fill="${C}"/>
      <g id="eyeL">${eye}</g><g id="eyeR">${eye}</g>
      <g id="mouth"><ellipse id="gape" cy="62" fill="#000"/><g clip-path="url(#lips)">
        <ellipse id="tongue" rx="36" ry="30" fill="${O}"/>
        <g id="teeth"><rect x="-21" y="-30" width="20" height="56" rx="6" fill="${C}"/><rect x="1" y="-30" width="20" height="56" rx="6" fill="${C}"/></g></g>
        <ellipse id="throat" cy="62" fill="#000"/></g>
      <path id="nose" d="M-8 34H8L0 42Z" fill="${O}" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
    </g></g><g id="pawL">${paw}</g><g id="pawR">${paw}</g></g></svg>`;
  document.body.append(el);
  const $ = (id) => el.querySelector('#' + id);
  const N = Object.fromEntries(['lip', 'stage', 'inHole', 'bunny', 'jaw', 'mouth', 'gape', 'tongue', 'teeth', 'throat', 'nose', 'arms', 'earL', 'earR', 'eyeL', 'eyeR', 'pawL', 'pawR'].map((id) => [id, $(id)]));

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const mix = (a, b, x) => a + (b - a) * x;
  const spring = (u, k, w) => (u <= 0 ? 1 : Math.exp(-k * u) * Math.cos(w * u)); // 1 -> 0 with a bounce
  const set = (n, tr) => n.setAttribute('transform', tr);
  const oval = (n, rx, ry) => { n.setAttribute('rx', rx); n.setAttribute('ry', ry); };

  // Seconds: hole 0, ears .25, pop, crouch, leap, fly at you with the mouth opening, gulp
  const POP = 0.75, CROUCH = 1.45, LEAP = 1.6, FLY = 1.95, GULP = 2.42, END = 2.85;
  const REST = 8, HIDDEN = 330, PEEK = 135; // how far down the head is
  const MOUTH = 62; // middle of the open mouth on the head

  function draw(t) {
    const w = innerWidth, h = innerHeight;
    const k = Math.min(w, 430) / 560;
    const cy = h * 0.56;
    set(N.stage, `translate(${w / 2} ${cy}) scale(${k * (1 - spring(t, 9, 16))})`);

    const open = ease(seg(t, FLY - 0.03, GULP - 0.12));
    const gulp = seg(t, GULP, END - 0.08);
    let y, size = 1;
    if (t < POP) y = mix(HIDDEN, PEEK, 1 - spring(t - 0.25, 11, 13));
    else if (t < CROUCH) y = REST + (PEEK - REST) * spring(t - POP, 8, 15);
    else if (t < LEAP) y = mix(REST, 62, ease(seg(t, CROUCH, LEAP)));
    else if (t < FLY) {
      const u = 1 - (1 - seg(t, LEAP, FLY)) ** 2;
      y = mix(62, -262, u);
      size = mix(1, 1.15, u);
    } else {
      // From here the mouth is what moves: to the middle of the screen while it gets bigger and bigger.
      const near = seg(t, FLY, GULP);
      const full = (Math.hypot(w, h) * 0.6) / (54 * k); // size at which the throat fills the screen
      size = mix(1.15, 2.1, near ** 1.5) * (full / 2.1) ** (gulp ** 1.7);
      const from = -262 + MOUTH * 1.15, middle = (h / 2 - cy) / k;
      y = mix(mix(from, middle - 25, ease(near)), middle, gulp) - MOUTH * size;
    }
    const stretch = t < LEAP ? 1 : 1 + 0.12 * (1 - seg(t, LEAP, FLY + 0.1));
    // Behind the front rim while in the hole, in front of it once his feet are out.
    if (t < FLY - 0.03) N.inHole.setAttribute('clip-path', 'url(#hole)');
    else N.inHole.removeAttribute('clip-path');
    set(N.bunny, `translate(0 ${y}) scale(${size * (2 - stretch)} ${size * stretch})`);
    N.arms.style.display = t > LEAP ? '' : 'none';

    N.mouth.style.display = open > 0 ? '' : 'none';
    oval(N.jaw, 82 * open, 66 * open);
    const mx = mix(8, 54, open), my = mix(2, 45, open) + 9 * gulp;
    oval(N.gape, mx, my);
    oval(N.lip, mx, my);
    N.lip.setAttribute('cy', MOUTH);
    set(N.tongue, `translate(0 ${MOUTH + my + 2})`);
    set(N.teeth, `translate(0 ${MOUTH - my})`);
    const deep = ease(seg(gulp, 0.38, 0.85));
    oval(N.throat, mx * deep, my * deep);
    set(N.nose, `translate(0 ${-31 * open})`);

    const twitch = 9 * Math.sin((t - 0.45) * 42) * (t > 0.45 && t < 0.72 ? 1 - seg(t, 0.45, 0.72) : 0);
    const flap = t < POP ? 0 : t < CROUCH ? 9 * spring(t - POP - 0.03, 7, 15) : t < LEAP ? -5 * seg(t, CROUCH, LEAP) : mix(10, -16, ease(seg(t, LEAP, GULP)));
    set(N.earL, `translate(-37 -26) rotate(${-9 + flap + twitch})`);
    set(N.earR, `translate(37 -26) rotate(${9 - flap})`);
    const blink = 1 - 0.92 * Math.max(0, 1 - Math.abs(t - 1.22) / 0.07);
    const wide = 1 + 0.2 * open;
    set(N.eyeL, `translate(${-37 - 5 * open} ${-2 - 20 * open}) scale(${wide} ${blink * wide})`);
    set(N.eyeR, `translate(${37 + 5 * open} ${-2 - 20 * open}) scale(${wide} ${blink * wide})`);

    // Paws slap onto the edge after the pop and push off for the leap.
    const land = seg(t, POP + 0.1, POP + 0.2);
    const show = t > POP + 0.1 && t < LEAP + 0.02;
    const squash = 0.25 * spring(t - POP - 0.2, 11, 20) * (land === 1 ? 1 : 0) + 0.2 * seg(t, CROUCH, LEAP);
    for (const [n, side] of [[N.pawL, -1], [N.pawR, 1]]) {
      n.style.display = show ? '' : 'none';
      set(n, `translate(${side * mix(84, 100, land)} ${mix(-26, 18, land ** 2)}) rotate(${-side * 17}) scale(${1.15 * (1 + squash)} ${1.15 * (1 - squash)})`);
    }
  }

  let start = 0, over = false;
  function finish() {
    if (over) return;
    over = true;
    el.classList.add('done');
    setTimeout(() => el.remove(), 320);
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
