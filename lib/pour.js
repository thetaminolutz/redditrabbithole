// The settings on the start screen come out of the main button: a small glass capsule slides out from behind it, grows as
// wide as the card and then pours down to its full height, while the rows come into focus one after another. Every movement
// is a spring that never swings past its end, so the card is never bigger than it will be and never touches the bar below.

const card = document.getElementById('options');
const FROM = 105, WIDE = 84, HIGH = 50, ROUND = 28; // how far above its place it starts (the middle of the button), and the capsule
const LONG = 900, STEPS = 54;
const spring = (t, start, pace) => { const x = Math.max(0, t - start) * pace; return 1 - (1 + x) * Math.exp(-x); };
let running = [];

function pour(delay) {
  running.forEach((a) => a.cancel());
  running = [];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const w = card.offsetWidth, h = card.offsetHeight, body = [], rim = [];
  if (!w) return;
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS * LONG / 1000, go = (start, pace) => (i === STEPS ? 1 : spring(t, start, pace));
    const up = FROM * (1 - go(0, 17)), side = (w - WIDE) / 2 * (1 - go(.09, 17)), low = (h - HIGH) * (1 - go(.17, 14));
    body.push({ translate: `0 calc(100% - ${up.toFixed(2)}px)`, clipPath: `inset(0px ${side.toFixed(2)}px ${low.toFixed(2)}px round ${ROUND}px)` });
    // The edge light of the finished card would be cut off: until then a thin one runs along with the shape.
    rim.push({ inset: `0px ${side.toFixed(2)}px ${low.toFixed(2)}px`, boxShadow: `inset 0 0 0 1px rgba(255, 255, 255, ${(.15 * (1 - go(.5, 16))).toFixed(3)})` });
  }
  const play = (frames, more) => running.push(card.animate(frames, { duration: LONG, delay, fill: 'backwards', ...more }));
  play(body);
  play(rim, { pseudoElement: '::after' });
  play([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { pseudoElement: '::before' });
  card.querySelectorAll('.opt').forEach((row, i) => {
    if (!row.offsetHeight) return;
    const time = { duration: 420, delay: delay + 210 + i * 55, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'backwards' };
    running.push(row.animate([{ opacity: 0 }, { opacity: 1 }], time),
      row.firstElementChild.animate([{ filter: 'blur(7px)', translate: '0 -10px' }, { filter: 'blur(0px)', translate: '0 0' }], time));
  });
}

// At the start after the opening animation, and each time the start screen comes back
const shown = () => { const { classList } = document.body; return classList.contains('home') && !classList.contains('waiting'); };
let was = shown(), early = !!document.querySelector('.splash:not(.done)');
if (early) addEventListener('splashdone', () => { early = false; if (shown()) pour(420); }, { once: true });
else if (was) pour(0);
new MutationObserver(() => {
  const now = shown();
  if (now && !was && !early) pour(60);
  was = now;
}).observe(document.body, { attributeFilter: ['class'] });
