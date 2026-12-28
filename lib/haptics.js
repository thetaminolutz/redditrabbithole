// The small taps iPhones give under the finger. Websites have no way to ask for them, but Apple's own switch
// (<input type="checkbox" switch>) gives one whenever a finger flips it. So invisible switches lie over the controls:
// buttons pass their tap on to one, and on surfaces to slide over, the switch is moved under the finger so that it flips.
// The idea and the measures come from ios-haptics 3.4.0 by tijn (https://github.com/tijnjh/ios-haptics), MIT License,
// Copyright (c) 2025 tijn. Everywhere else (and with haptics off in the settings) nothing happens.
const works = 'switch' in HTMLInputElement.prototype && /iPhone|iPad|iPod/.test(navigator.userAgent);

function makeSwitch() {
  const flip = document.createElement('input');
  flip.type = 'checkbox';
  flip.setAttribute('switch', '');
  flip.tabIndex = -1;
  flip.style.cssText = 'position:absolute;margin:0';
  flip.addEventListener('click', (e) => e.stopPropagation()); // only the finger's own click counts
  return flip;
}
function lay(over, el, content) {
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  over.setAttribute('aria-hidden', 'true');
  over.append(content);
  el.append(over);
}

// A button: one tap when it is pressed
export function tapHaptic(el) {
  if (!works) return;
  const over = document.createElement('label'), flip = makeSwitch();
  over.style.cssText = 'position:absolute;inset:0;border-radius:inherit;cursor:inherit;-webkit-tap-highlight-color:transparent';
  over.style.touchAction = getComputedStyle(el).touchAction;
  flip.style.cssText += ';width:1px;height:1px;visibility:hidden';
  lay(over, el, flip);
}

// A surface to slide over: one tap whenever tick() is called while the finger is on it, and one for a plain tap (unless quiet).
// The page can't be scrolled there: Apple's switch keeps the finger to itself.
export function slideHaptic(el, quiet = false) {
  if (!works) return { on: false, tick() {}, rest() {} };
  const over = document.createElement('div'), flip = makeSwitch();
  over.style.cssText = 'position:absolute;inset:0;overflow:clip;pointer-events:none;opacity:.01;z-index:2;touch-action:inherit';
  flip.style.cssText += ';top:0;width:400%;height:100%;direction:ltr;pointer-events:auto;touch-action:inherit';
  lay(over, el, flip);
  // The switch is four times as wide as the surface; moved like this the finger is on its left or its right half.
  let right = false, down = 0, flipped = false, timer = 0, frame = 0;
  const side = (on) => { right = on; flip.style.left = on ? '-286%' : '-14%'; };
  const fresh = () => { flip.setAttribute('switch', ''); side(flip.checked); };
  const stop = () => { clearTimeout(timer); timer = 0; down = 0; };
  const now = () => { timer = 0; if (!down) return; side(!right); flip.getBoundingClientRect(); flipped = true; };
  fresh();
  flip.addEventListener('touchstart', (e) => {
    stop();
    if (e.touches.length !== 1) return;
    cancelAnimationFrame(frame);
    flip.removeAttribute('switch'); fresh();
    down = performance.now(); flipped = false;
  }, { passive: true });
  const end = (e) => {
    // Lifted before anything flipped: let it be an ordinary tap on the switch, which flips it.
    if (e.type === 'touchcancel' || (quiet && !flipped)) flip.removeAttribute('switch');
    stop();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(fresh); });
  };
  flip.addEventListener('touchend', end, { passive: true });
  flip.addEventListener('touchcancel', end, { passive: true });
  return {
    on: true,
    // The switch only follows a finger that has been down for a moment; what comes earlier is given then.
    tick() { if (down && !timer) { const wait = 225 - (performance.now() - down); wait > 0 ? (timer = setTimeout(now, wait)) : now(); } },
    rest(on) { over.style.display = on ? 'none' : ''; }, // out of the way, e.g. where the finger has to scroll
  };
}
