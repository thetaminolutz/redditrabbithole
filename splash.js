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
    <g id="inHole"><g id="body"></g><g id="bunny">
      <g id="earL">${ear}</g><g id="earR">${ear}</g>
      <ellipse id="jaw" cy="60" fill="${C}"/>
      <path d="M-90 24C-90-32-50-62 0-62S90-32 90 24C90 70 50 90 0 90S-90 70-90 24Z" fill="${C}"/>
      <g id="face"><g id="eyeL">${eye}</g><g id="eyeR">${eye}</g>
      <g id="mouth"><ellipse id="gape" cy="62" fill="#000"/><g clip-path="url(#lips)">
        <ellipse id="tongue" rx="36" ry="30" fill="${O}"/>
        <g id="teeth"><rect x="-21" y="-30" width="20" height="56" rx="6" fill="${C}"/><rect x="1" y="-30" width="20" height="56" rx="6" fill="${C}"/></g></g>
        <ellipse id="throat" cy="62" fill="#000"/></g>
      <path id="nose" d="M-8 34H8L0 42Z" fill="${O}" stroke="${O}" stroke-width="5" stroke-linejoin="round"/></g>
    </g></g><g id="pawL">${paw}</g><g id="pawR">${paw}</g></g></svg>`;
  document.body.append(el);
  const $ = (id) => el.querySelector('#' + id);
  const N = Object.fromEntries(['lip', 'stage', 'inHole', 'body', 'face', 'bunny', 'jaw', 'mouth', 'gape', 'tongue', 'teeth', 'throat', 'nose', 'earL', 'earR', 'eyeL', 'eyeR', 'pawL', 'pawR'].map((id) => [id, $(id)]));

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const mix = (a, b, x) => a + (b - a) * x;
  const spring = (u, k, w) => (u <= 0 ? 1 : Math.exp(-k * u) * Math.cos(w * u)); // 1 -> 0 with a bounce
  const set = (n, tr) => n.setAttribute('transform', tr);
  const oval = (n, rx, ry) => { n.setAttribute('rx', rx); n.setAttribute('ry', ry); };

  // Seconds: hole 0, ears .25, pop, crouch, leap, fly at you with the mouth opening, gulp
  const POP = 0.75, CROUCH = 1.45, LEAP = 1.6, FLY = 1.95, GULP = 2.42, END = 2.86;
  const REST = 8, HIDDEN = 330, PEEK = 135; // how far down the head is
  const MOUTH = 62; // middle of the open mouth on the head

  // The body in the air is a small 3D model seen through a camera CAM away from the hole: parts further
  // behind the head get smaller and darker. (x, y) is the head on screen, size its scale, and
  // back = direction from head to tail.
  const CAM = 430;
  function drawBody(x, y, size, back, reach, paws) {
    const near = CAM / size; // distance from the camera to the head
    const len = Math.hypot(...back);
    const [bx, by, bz] = back.map((v) => v / len);
    const at = (d, side = 0, up = 0) => {
      // side: across the body, up: towards his back
      const px = (x * near) / CAM + bx * d - by * side + up * 0.3;
      const py = (y * near) / CAM + by * d + bx * side - up;
      const f = CAM / Math.max(40, near - bz * d);
      return [px * f, py * f, f];
    };
    const limb = (a, b, r, colour) =>
      `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${colour}" stroke-width="${2 * r * ((a[2] + b[2]) / 2)}" stroke-linecap="round"/>`;
    const ball = (p, r, colour) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r * p[2]}" fill="${colour}"/>`;
    const kick = 45 + 45 * reach;
    let out = '';
    out += limb(at(215, -34), at(235 + kick, -44), 19, '#BDB2A0') + ball(at(250 + kick, -46), 23, '#BDB2A0');
    out += ball(at(262, 0, 34), 25, '#DDD4C6');
    // Torso: many overlapping balls, so it reads as one smooth shape; hips wider than the chest.
    for (let d = 214; d >= 62; d -= 4) {
      const n = (d - 62) / 152;
      const shade = [mix(236, 200, n), mix(229, 190, n), mix(218, 173, n)].map(Math.round);
      out += ball(at(d), 55 + 13 * Math.sin(n * 2.3), `rgb(${shade})`);
    }
    out += limb(at(105, 24), at(185, 28), 30, O);
    out += limb(at(212, 40), at(235 + kick, 52), 21, '#D5CCBD') + ball(at(250 + kick, 54), 25, '#D5CCBD');
    // Arms from the shoulders to the paws.
    for (const [i, side] of [[0, -30], [1, 30]]) out += limb(at(84, side), [...paws[i], size], 17, i ? '#E4DCCF' : '#D9D0C1');
    N.body.innerHTML = out;
  }

  function draw(t) {
    const w = innerWidth, h = innerHeight;
    const k = Math.min(w, 430) / 560;
    const cy = h * 0.56;
    set(N.stage, `translate(${w / 2} ${cy}) scale(${k * (1 - spring(t, 9, 16))})`);

    const open = ease(seg(t, FLY - 0.03, GULP - 0.12));
    const gulp = seg(t, GULP, END - 0.08);
    let x = 0, y, size = 1, roll = 0, yaw = 0;
    const air = t >= LEAP;
    if (t < POP) y = mix(HIDDEN, PEEK, 1 - spring(t - 0.25, 11, 13));
    else if (t < CROUCH) y = REST + (PEEK - REST) * spring(t - POP, 8, 15);
    else if (t < LEAP) y = mix(REST, 62, ease(seg(t, CROUCH, LEAP)));
    else {
      // The mouth is what moves: up out of the hole, then straight at the camera like a tackle.
      const out = 1 - (1 - seg(t, LEAP, FLY)) ** 2;
      const near = seg(t, FLY - 0.08, GULP);
      const full = (Math.hypot(w, h) * 0.6) / (54 * k); // size at which the throat fills the screen
      size = mix(1, 1.12, out) * mix(1, 1.95, near ** 1.6) * (full / 2.18) ** (gulp ** 1.6);
      const middle = (h / 2 - cy) / k;
      x = mix(mix(0, -34, ease(out)), 0, ease(near));
      y = mix(mix(62 + MOUTH, -150, out), middle, ease(near));
      // The head tilts a little into the jump and comes level again.
      const swing = Math.sin(Math.PI * seg(t, LEAP, GULP + 0.2));
      roll = -11 * swing;
      yaw = -0.35 * Math.sin(Math.PI * seg(t, LEAP, GULP - 0.12) ** 0.8);
    }
    const reach = seg(t, LEAP + 0.05, FLY + 0.1);
    if (t < FLY - 0.09) N.inHole.setAttribute('clip-path', 'url(#hole)');
    else N.inHole.removeAttribute('clip-path');
    N.body.style.display = air ? '' : 'none';
    set(N.face, `translate(${26 * yaw} 0) scale(${1 - 0.14 * Math.abs(yaw)} 1)`);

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
    const flap = t < POP ? 0 : t < CROUCH ? 9 * spring(t - POP - 0.03, 7, 15) : t < LEAP ? -5 * seg(t, CROUCH, LEAP) : 0;
    const wind = ease(seg(t, LEAP, FLY + 0.1));
    set(N.earL, `translate(-37 -26) rotate(${-9 + flap + twitch - 12 * wind}) scale(1 ${1 - 0.3 * wind})`);
    set(N.earR, `translate(37 -26) rotate(${9 - flap + 20 * wind}) scale(1 ${1 - 0.3 * wind})`);
    const blink = 1 - 0.92 * Math.max(0, 1 - Math.abs(t - 1.22) / 0.07);
    const wide = 1 + 0.2 * open;
    set(N.eyeL, `translate(${-37 - 5 * open} ${-2 - 20 * open}) scale(${wide} ${blink * wide})`);
    set(N.eyeR, `translate(${37 + 5 * open} ${-2 - 20 * open}) scale(${wide} ${blink * wide})`);

    // Paws slap onto the edge after the pop, push off, and then reach out for you.
    const land = seg(t, POP + 0.1, POP + 0.2);
    const squash = 0.25 * spring(t - POP - 0.2, 11, 20) * (land === 1 ? 1 : 0) + 0.2 * seg(t, CROUCH, LEAP) * (1 - reach);
    const paws = [];
    for (const [n, side] of [[N.pawL, -1], [N.pawR, 1]]) {
      n.style.display = t > POP + 0.1 ? '' : 'none';
      let px = side * mix(84, 100, land), py = mix(-26, 18, land ** 2), turn = -side * 17, big = 1.15;
      if (air) {
        const go = ease(reach);
        px = mix(px, x + side * (Math.min(128 * size, 205) + 500 * gulp ** 1.5), go);
        py = mix(py, y + (30 - 34 * open - side * 14 * (1 - open)) * size, go);
        turn = mix(turn, side * 24 + roll, go);
        big = mix(big, 1.35 * size, go);
      }
      set(n, `translate(${px} ${py}) rotate(${turn}) scale(${big * (1 + squash)} ${big * (1 - squash)})`);
      paws.push([px, py]);
    }

    if (air) {
      const a = (roll * Math.PI) / 180;
      set(N.bunny, `translate(${x} ${y}) rotate(${roll}) scale(${size}) translate(0 ${-MOUTH})`);
      const side = ease(seg(t, LEAP + 0.04, FLY + 0.05));
      const behind = ease(seg(t, FLY - 0.1, GULP));
      drawBody(x + Math.sin(a) * 45 * size, y - Math.cos(a) * 45 * size, size,
        [0.26 * side - 0.1 * behind, mix(1, 0.5, side) - 0.12 * behind, -0.05 - 0.95 * side], reach, paws);
    } else set(N.bunny, `translate(0 ${y})`);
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
