// Asks before slideshows are lost: a glass card. Also before the way to GitHub. The whole question is read out by VoiceOver.
import { tapHaptic } from './haptics.js?v=122';
import { squircle } from './squircle.js?v=122';

const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SLIDES = '<use href="#s-posts"/>';
const PLUS = '<rect x="8" y="3.5" width="12.5" height="12.5" rx="3"/><path d="M4 8.5v8.7A3.3 3.3 0 0 0 7.3 20.500H16M14.250 6.900v5.700M11.400 9.750h5.700"/>';
const KINDS = {
  delete: { top: (n) => `${icon(SLIDES)}<b>${n}</b>`, yes: '<path d="M4.500 6.800h15M9.500 6.500V5a1.500 1.500 0 0 1 1.500-1.500h2A1.500 1.500 0 0 1 14.500 5v1.500M6.300 7l.8 11.200a2.200 2.200 0 0 0 2.200 2.050h5.400a2.200 2.200 0 0 0 2.200-2.050L17.700 7M10.200 11v5M13.800 11v5"/>', word: 'Delete', red: true },
  key: { top: () => icon('<use href="#s-key"/>'), yes: '<path d="M7.500 16.500 17 7M9.500 7H17v7.500"/>', word: 'Open GitHub' },
  replace: { top: (n) => `${icon(SLIDES)}<b>${n}</b>${icon('<path d="M5 12h14M13.500 6.500 19 12l-5.500 5.500"/>')}${icon(PLUS)}<b>1</b>`, yes: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', word: 'Replace' },
};

const back = document.createElement('div'), card = document.createElement('div');
back.className = 'ask-back';
back.hidden = card.hidden = true;
card.className = 'ask glass';
card.setAttribute('role', 'alertdialog');
card.setAttribute('aria-modal', 'true');
card.tabIndex = -1;
card.innerHTML = '<p></p><div><button class="glass btn" type="button" aria-label="Cancel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg><em class="w">Cancel</em></button><button class="glass btn orange" type="button"></button></div>';
document.body.append(back, card);
squircle(document.body);
const [no, yes] = card.querySelectorAll('button');
let go = null, closing, before = null;

// go runs inside the tap on the button, so it may still copy and open a chat.
export function ask(kind, count, words, then, from) {
  const k = KINDS[kind];
  clearTimeout(closing);
  go = then;
  before = document.activeElement;
  card.setAttribute('aria-label', words);
  card.querySelector('p').innerHTML = k.top(count);
  yes.innerHTML = `${icon(k.yes)}<em class="w">${k.word.split(' ')[0]}</em>`;
  yes.setAttribute('aria-label', k.word);
  yes.classList.toggle('red', !!k.red);
  tapHaptic(yes);
  back.hidden = card.hidden = false;
  // It grows out of the button that was tapped
  const a = from.getBoundingClientRect();
  card.style.setProperty('--dx', `${a.left + a.width / 2 - innerWidth / 2}px`);
  card.style.setProperty('--dy', `${a.top + a.height / 2 - innerHeight / 2}px`);
  card.offsetWidth;
  back.classList.add('on');
  card.classList.add('on');
  card.focus({ preventScroll: true });
}
function close() {
  go = null;
  back.classList.remove('on');
  card.classList.remove('on');
  before?.focus?.({ preventScroll: true });
  closing = setTimeout(() => { back.hidden = card.hidden = true; }, 260);
}
yes.onclick = () => { const f = go; if (!f) return; close(); f(); };
no.onclick = back.onclick = () => go && close();
tapHaptic(no);
addEventListener('keydown', (e) => {
  if (!go) return;
  if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); }
  if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === yes ? no : yes).focus(); }
}, true);
