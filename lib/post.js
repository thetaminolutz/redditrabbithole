// One slideshow close up: a sheet with its views over time, likes, comments and shares, and the way to TikTok.
import { curve } from './curve.js?v=97';
import { tapHaptic } from './haptics.js?v=97';
import { roll, unroll, fit } from './roll.js?v=97';

const $ = (id) => document.getElementById(id);
const sheet = $('postSheet'), back = $('postBack');
let like = null, line = null, samples = [], show = null, shown = null, closing;

// tools: { name, whole, short, when, midnight, updated } from lib/stats.js
export function openPost(p, tools) {
  clearTimeout(closing);
  for (const id of ['pBig', 'pLikes', 'pComments', 'pShares']) unroll($(id));
  sheet.classList.remove('leaving');
  back.classList.remove('leaving');
  sheet.style.translate = '';
  sheet.hidden = back.hidden = false;
  shown = p.id;
  fill(p, tools);
  sheet.focus({ preventScroll: true });
}
// New numbers while it is open
export function refreshPost(posts, tools) {
  const p = shown && posts.find((q) => q.id === shown);
  if (p) fill(p, { ...tools, name: tools.nameOf(p), more: tools.likeOf(p) });
}
function fill(p, { name, more, whole, short, when, midnight, updated }) {
  $('pName').textContent = name;
  $('pTime').textContent = when(p.time);
  like = more;
  $('pLike').hidden = !like;
  $('pOpen').href = /^https:\/\/www\.tiktok\.com\//.test(p.url) ? p.url : 'https://www.tiktok.com/';
  roll($('pLikes'), short(p.likes));
  roll($('pComments'), short(p.comments));
  roll($('pShares'), short(p.shares));
  const counted = (p.recent || []).filter(([t]) => t > p.time);
  samples = [[p.time, 0], ...counted];
  if (updated > samples.at(-1)[0]) samples.push([updated, p.views]);
  // ▲ = since midnight, as on the page itself
  const before = p.time >= midnight() ? 0 : counted.filter(([t]) => t <= midnight()).at(-1)?.[1];
  show = (i) => {
    const s = i == null ? null : samples[i], plus = s || before == null ? null : p.views - before;
    roll($('pBig'), whole(s ? s[1] : p.views), !!s);
    $('pMore').textContent = s ? when(s[0]) : plus > 0 ? `+${whole(plus)}` : '';
    $('pMore').classList.toggle('plus', plus > 0);
    fit($('pBig').parentNode);
  };
  show();
  $('pChart').toggleAttribute('hidden', samples.length < 2);
  line = samples.length < 2 ? null : curve($('pChart'), samples, { when, wash: 'pWash', guess: samples[1][0] - p.time > 3 * 3600 });
  $('pChart').setAttribute('aria-label', `Views since ${when(p.time)}`);
}
export function closePost() {
  if (sheet.hidden || sheet.classList.contains('leaving')) return;
  shown = null;
  sheet.style.translate = '';
  sheet.classList.add('leaving');
  back.classList.add('leaving');
  closing = setTimeout(() => { sheet.hidden = back.hidden = true; }, 300);
}

const chart = $('pChart');
const pick = (e) => line && show(line.pick(e.clientX));
chart.addEventListener('pointerdown', pick);
chart.addEventListener('pointermove', pick);
for (const end of ['pointerup', 'pointercancel', 'pointerleave']) chart.addEventListener(end, () => { if (line) { line.rest(); show(); } });

// Pulled down it follows the finger; far or fast enough, it goes.
let from = null;
sheet.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.target.closest('#pChart, a, button')) return;
  from = { y: e.clientY, last: e.clientY, at: e.timeStamp, speed: 0 };
  sheet.setPointerCapture(e.pointerId);
  sheet.classList.add('dragged');
});
sheet.addEventListener('pointermove', (e) => {
  if (!from) return;
  const y = e.clientY - from.y, ms = e.timeStamp - from.at;
  if (ms > 0) from.speed = (e.clientY - from.last) / ms;
  from.last = e.clientY; from.at = e.timeStamp;
  sheet.style.translate = `0 ${y > 0 ? y : -12 * (1 - Math.exp(y / 60))}px`;
});
for (const end of ['pointerup', 'pointercancel']) sheet.addEventListener(end, (e) => {
  if (!from) return;
  const gone = end === 'pointerup' && (e.clientY - from.y > 110 || (from.speed > .5 && e.clientY > from.y + 12));
  from = null;
  sheet.classList.remove('dragged');
  sheet.offsetWidth;
  sheet.style.translate = '';
  if (gone) closePost();
});
back.addEventListener('click', closePost);
// app.js copies the prompt, still inside this tap
$('pLike').onclick = () => like && dispatchEvent(new CustomEvent('morelike', { detail: like }));
tapHaptic($('pLike'));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { e.stopImmediatePropagation(); closePost(); } }, true);
