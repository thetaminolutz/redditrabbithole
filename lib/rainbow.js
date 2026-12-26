// The accents wander slowly through the rainbow, one round in two minutes. They start in the plain
// colour of the logo when the intro ends, and the gradient opens up from there. Everything that shines uses the
// same clock, the lava lamp too. The colours are those of an RGB keyboard: one light always full, one always off.
const plane = (() => { try { return localStorage.slideStyle === 'plane'; } catch { return false; } })();
// seconds; degrees: the logo's orange or gold; how far the other end of a gradient is ahead; seconds until it is
const ROUND = 120, START = plane ? 38 : 17, AHEAD = 90, OPENING = 15;
const wall = () => performance.timeOrigin + performance.now();
export let born = wall(); // when the colours set off
let waiting = !!document.querySelector('.splash:not(.done)');
if (waiting) addEventListener('splashdone', () => { born = wall(); waiting = false; }, { once: true });
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const age = () => (waiting ? 0 : (wall() - born) / 1000);
const hue = () => START + (calm.matches ? 0 : (age() / ROUND) * 360);
const ahead = () => { const k = calm.matches ? 1 : Math.min(1, age() / OPENING); return AHEAD * k * k * (3 - 2 * k); };
// Plain blue is much darker than the rest of the wheel, so it gets some green, as blue LEDs look.
export function colour(h) {
  const [r, g, b] = [0, 240, 120].map((o) => { const x = (((h + o) % 360) + 360) % 360 / 60; return Math.max(0, Math.min(1, Math.abs(x - 3) - 1)); });
  return [r, g + .36 * b * (1 - r) * (1 - g), b];
}
const listeners = [];
export const onColours = (f) => { listeners.push(f); f(colour(hue()), colour(hue() + ahead())); };

const root = document.documentElement.style;
function step() {
  const h = hue(), one = colour(h), two = colour(h + ahead());
  const text = (c) => c.map((v) => Math.round(v * 255)).join(', ');
  root.setProperty('--rgb', text(one));
  root.setProperty('--rgb-2', text(two));
  for (const f of listeners) f(one, two);
}
step();
// Ten small steps a second: less than a degree each, nobody sees them.
setInterval(() => document.hidden || calm.matches || step(), 100);
document.addEventListener('visibilitychange', () => document.hidden || step());

// For the lava lamp's shader: the same colours
export const RAINBOW = `
  vec3 rainbow(float h) {
    vec3 c = clamp(abs(mod(h / 60. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.);
    c.g += .36 * c.b * (1. - c.r) * (1. - c.g);
    return c;
  }`;
export const TURN = { ROUND, START, OPENING };
