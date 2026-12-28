// 5,000 followers! The rabbit pops up with the number. Once for every milestone; a tap sends him back.
import { roll } from './roll.js?v=109';

const STEPS = [1000, 2500, 5000, 10000, 25000, 50000, 75000, 100000, 150000, 200000, 250000, 300000, 400000, 500000, 750000, 1e6];
const reached = (n) => (n >= 2e6 ? Math.floor(n / 1e6) * 1e6 : STEPS.filter((s) => s <= n).pop() || 0);

// before: the followers from last time, so nothing old is celebrated on a new phone
export function milestone(followers, before = followers) {
  if (followers == null) return;
  const now = reached(followers), saved = localStorage.getItem('milestone');
  const last = saved == null ? reached(before ?? followers) : Number(saved);
  if (saved == null) localStorage.setItem('milestone', last);
  if (now <= last) return;
  // Not over the intro, a waiting prompt or slides: then next time.
  const body = document.body.classList;
  if (document.hidden || document.querySelector('.splash, .party') || [...document.querySelectorAll('.sheet, #menu')].some((s) => !s.hidden)) return;
  if (!body.contains('stats-open') && (!body.contains('home') || body.contains('waiting') || body.contains('loading'))) return;
  localStorage.setItem('milestone', now);
  party(now);
}

const ear = (x, turn) => `<g transform="translate(${x} 300) rotate(${turn})"><rect x="-25" y="-198" width="50" height="218" rx="25" fill="#F4EFE6"/><rect x="-12" y="-173" width="24" height="148" rx="12" fill="#FF5F1F"/></g>`;
const eye = (x) => `<g class="eye" style="transform-origin:${x}px 335px"><ellipse cx="${x}" cy="335" rx="15" ry="19" fill="#0B0B0C"/><circle cx="${x + 4.5}" cy="327.4" r="4.8" fill="#F4EFE6"/></g>`;
const paw = (x, turn) => `<g transform="translate(${x} 390) rotate(${turn}) scale(1.15)" stroke-linejoin="round" stroke-linecap="round"><path d="M-26 4C-26-14-15-23 0-23S26-14 26 4A9.5 10 0 0 1 8.5 11A9 9 0 0 1-8.5 11A9.5 10 0 0 1-26 4Z" fill="#F4EFE6" stroke="#FF5F1F" stroke-width="10" paint-order="stroke"/><path d="M8.5 11Q9.5 5 7.5 0M-8.5 11Q-9.5 5-7.5 0" fill="none" stroke="#FF5F1F" stroke-width="4"/></g>`;
const RABBIT = `<svg viewBox="66 110 380 330" aria-hidden="true" stroke="none"><clipPath id="partyHole"><path d="M-200 -400H712V376H378A122 34 0 0 1 134 376H-200Z"/></clipPath>
  <g class="p-hole"><ellipse cx="256" cy="372" rx="176" ry="58" fill="#F4EFE6"/><ellipse cx="256" cy="373" rx="153" ry="46" fill="#FF5F1F"/><ellipse cx="256" cy="376" rx="122" ry="34" fill="#0B0B0C"/>
  <g clip-path="url(#partyHole)"><g class="p-rabbit"><g transform="translate(0 42)">${ear(219, -9)}${ear(293, 9)}<path d="M166 500V354C166 298 206 268 256 268S346 298 346 354V500Z" fill="#F4EFE6"/>${eye(219)}${eye(293)}</g></g></g>
  <g class="p-paws">${paw(156, 17)}${paw(356, -17)}</g></g></svg>`;

function party(n) {
  const el = document.createElement('div'), number = n.toLocaleString('en');
  el.className = 'party';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', `${number} followers!`);
  el.innerHTML = `<div class="p-scene">${Array.from({ length: 22 }, (_, i) => `<i style="--a:${i * 16.36 + (i % 3) * 5}deg;--far:${150 + ((i * 47) % 90)}px;--h:${i * 16.36};--s:${6 + (i % 4) * 2}px;--late:${(i % 5) * 40}ms"></i>`).join('')}${RABBIT}</div>` +
    `<p><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#s-followers"/></svg><b></b></p>`;
  document.body.append(el);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rabbit = el.querySelector('.p-rabbit');
  // The same bounce as in the intro
  const bounce = Array.from({ length: 61 }, (_, i) => { const t = i / 50; return { transform: `translateY(${(300 * Math.exp(-7.2 * t) * Math.cos(10 * t)).toFixed(1)}px)` }; });
  if (!calm) rabbit.animate(bounce, { duration: 1200, delay: 450, fill: 'backwards' });
  roll(el.querySelector('b'), number.replace(/\d/g, '0'), true);
  setTimeout(() => roll(el.querySelector('b'), number), calm ? 0 : 750);
  let gone = false;
  const leave = () => {
    if (gone) return;
    gone = true;
    if (!calm) rabbit.animate([{ transform: 'none' }, { transform: 'translateY(-18px)', offset: .35, easing: 'ease-in' }, { transform: 'translateY(320px)' }], { duration: 480, fill: 'forwards', easing: 'ease-out' });
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 850);
  };
  setTimeout(() => el.addEventListener('click', leave), 900); // not by the tap that was meant for something else
}
