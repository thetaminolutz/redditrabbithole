// The stats section (empty without the rabbit): followers, views and likes over time and the best and newest slideshows.
// GitHub fetches the numbers from TikTok every half hour (tracker/collect.mjs) and keeps them in data.json on the stats branch.
const SOURCE = 'https://raw.githubusercontent.com/thetaminolutz/redditrabbithole/stats/data.json';

import { glassTabs } from './tabs.js?v=82';

const $ = (id) => document.getElementById(id);
const whole = (n) => (n == null ? '–' : Math.round(n).toLocaleString('en'));
const short = (n) => (n < 10000 ? whole(n) : new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 }).format(n));
const clock = (t) => new Date(t * 1000).toLocaleTimeString('de', { hour: '2-digit', minute: '2-digit' });
const date = (t) => new Date(t * 1000).toLocaleDateString('de', { day: 'numeric', month: 'numeric' });
const midnight = (days = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - days); return d / 1000; };
const when = (t) => (t >= midnight() ? clock(t) : `${date(t)} ${clock(t)}`);
const safe = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);

// ---------- what a slideshow is called ----------

// TikTok hands out only the hashtags, not the title. So the app remembers the titles it made, by their hashtags.
const tagKey = (text) => (text.toLowerCase().match(/#[\p{L}\p{N}_]+/gu) || []).join(' ');
const titles = () => { try { return JSON.parse(localStorage.getItem('madeTitles')) || []; } catch { return []; } };
export function rememberTitle({ title, description }) {
  const key = tagKey(description), all = titles();
  if (!key || !title || all.some((m) => m.key === key && m.title === title)) return;
  localStorage.setItem('madeTitles', JSON.stringify([...all, { key, title, at: Math.floor(Date.now() / 1000) }].slice(-300)));
}
// Older ones are named after their first two telling hashtags.
const COMMON = new Set('redditstories reddit askreddit creepystories scarystories scarystorytime storytime fyp foryou foryoupage viral xyzbca relatable'.split(' '));
const WORDS = new Set(('3am 911 a ai all alone always and apps asked at aunt baby babysitter back banner because behind best boss bride brother but by call calls car cheating child city coincidence common confession confessions ' +
  'creepy date dating daughter day dead delivery dispatcher dont door emergency family father feeling fifteen find first five for found four fourteen fourth friend friends from funeral funny ghost girl glitch gone gray gut he her hidden him his home hospital hotel house how husband i ' +
  'ignore in is it kids knew know last late legal lie lies life living love man match matrix me midnight missing mom mother moving my mystery neighbor neighbors never new night nightmares not number nurse nurses of office old on one open out parent parents party patient peephole percent ' +
  'phone police real red flags relationship rent reports revenge roommate roommates rounds rules school secret secrets shift sister six sixty small spares staff stay stolen stories story strange stranger strangers substitute teacher that the thoughts three time to town truth twelve twins two unexplained unknown update ' +
  'was wasnt we wedding weird were what whispers who whoever wife will with work workplace worst wrong you your audit effect mandela mail estate stayaway away mm').split(' '));
function split(tag) {
  const best = [[]];
  for (let end = 1; end <= tag.length; end++) {
    for (let from = Math.max(0, end - 14); from < end; from++) {
      if (!best[from] || !WORDS.has(tag.slice(from, end))) continue;
      if (!best[end] || best[from].length + 1 < best[end].length) best[end] = [...best[from], tag.slice(from, end)];
    }
  }
  return best[tag.length]?.join(' ') || tag;
}
function nameOf(post) {
  const key = tagKey(post.title);
  if (!key) return post.title || '…';
  const made = titles().filter((m) => m.key === key && m.at <= post.time).pop();
  if (made) return made.title;
  const tags = key.split(' ').map((t) => t.slice(1));
  const telling = tags.filter((t) => !COMMON.has(t));
  return (telling.length ? telling : tags).slice(0, 2).map(split).map((t) => t[0].toUpperCase() + t.slice(1)).join(' · ');
}

// ---------- numbers ----------

const KINDS = { followers: 1, views: 3, likes: 2 }; // place in a sample
let data = null, kind = 'followers', order = 'best', range = localStorage.getItem('statsRange') || 'all', timer;
const RANGES = ['day', 'week', 'all'];
try { data = JSON.parse(localStorage.getItem('stats')); } catch {}

const mine = () => document.body.classList.contains('rabbit'); // only the rabbit's account is connected

// The list of posts scrolls inside its card and fades out where there is more.
function fades() {
  const list = $('sList');
  list.classList.toggle('above', list.scrollTop > 2);
  list.classList.toggle('below', list.scrollTop + list.clientHeight < list.scrollHeight - 2);
}

export async function load() {
  if (!mine()) return;
  try {
    const res = await fetch(`${SOURCE}?${Math.floor(Date.now() / 60000)}`, { signal: AbortSignal.timeout?.(15000) });
    const fresh = res.ok && (await res.json()).accounts?.rabbit;
    if (!fresh || (fresh.updated === data?.updated && fresh.problem === data?.problem)) return;
    data = fresh;
    localStorage.setItem('stats', JSON.stringify(data));
    if (!$('statsPage').hidden) draw();
  } catch {} // offline: the numbers from last time stay
}

function grown(col) {
  const past = data.history.filter(([t, ...v]) => t <= midnight() && v[col - 1] != null);
  if (!past.length) return null; // the first day has nothing to compare with
  return data[Object.keys(KINDS).find((k) => KINDS[k] === col)] - past.at(-1)[col];
}

function draw() {
  const any = mine() && !!data?.history;
  $('statsPage').classList.toggle('empty', !any);
  if (!any) return;
  for (const b of document.querySelectorAll('[data-kind]')) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  for (const b of document.querySelectorAll('[data-order]')) b.setAttribute('aria-pressed', String(b.dataset.order === order));
  for (const b of document.querySelectorAll('[data-range]')) b.setAttribute('aria-pressed', String(b.dataset.range === range));
  $('ranges').style.setProperty('--at', RANGES.indexOf(range));
  $('kinds').style.setProperty('--at', Object.keys(KINDS).indexOf(kind));
  $('orders').style.setProperty('--at', order === 'best' ? 0 : 1);
  range === 'all' ? (headline(), chart()) : bars();
  const sum = (what) => data.posts.reduce((n, p) => n + p[what], 0);
  $('sPosts').textContent = whole(data.total ?? data.posts.length);
  $('sComments').textContent = short(sum('comments'));
  $('sShares').textContent = short(sum('shares'));
  const posts = [...data.posts].sort(order === 'best' ? (a, b) => b.views - a.views : (a, b) => b.time - a.time);
  const most = Math.max(1, ...data.posts.map((p) => p.views));
  const list = $('sList'), at = list.scrollTop;
  list.innerHTML = posts.map((p) => `<a href="${safe(/^https:\/\/www\.tiktok\.com\//.test(p.url) ? p.url : '#')}" target="_blank" rel="noopener">` +
    `<span>${safe(nameOf(p))}</span><b>${short(p.views)}</b><small>${when(p.time)}</small>` +
    `<small class="hearts"><svg viewBox="0 0 24 24"><use href="#s-heart"/></svg>${short(p.likes)}</small>` +
    `<i style="--part:${(p.views / most).toFixed(4)}"></i></a>`).join('');
  list.scrollTop = at; // new numbers don't move the list
  fades();
  $('sProblem').hidden = !data.problem;
}

// The big number; while a finger is on the curve, the one from that moment.
function headline(sample) {
  $('sBig').textContent = whole(sample ? sample[KINDS[kind]] : data[kind]);
  const plus = sample ? null : grown(KINDS[kind]);
  $('sMore').textContent = sample ? when(sample[0]) : plus == null ? '' : `${plus < 0 ? '−' : '+'}${whole(Math.abs(plus))}`;
  $('sMore').classList.toggle('plus', plus > 0);
  $('sUpdated').textContent = when(data.updated);
}

// ---------- the curve ----------

const W = 320, H = 130, TOP = 10, LOW = 112;
let points = [];
function chart() {
  columns = [];
  const col = KINDS[kind];
  const samples = data.history.filter((s) => s[col] != null);
  $('sChart').toggleAttribute('hidden', samples.length < 2);
  if (samples.length < 2) return;
  const t0 = samples[0][0], t1 = samples.at(-1)[0];
  const values = samples.map((s) => s[col]);
  let low = Math.min(...values), high = Math.max(...values);
  if (high - low < 4) { low -= 2; high += 2; }
  const x = (t) => 6 + ((t - t0) / (t1 - t0 || 1)) * (W - 12);
  const y = (v) => LOW - ((v - low) / (high - low)) * (LOW - TOP);
  points = samples.map((s) => ({ x: x(s[0]), y: y(s[col]), sample: s }));
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  const end = points.at(-1);
  $('sChart').innerHTML = `<defs><linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>` +
    `<path class="base" d="M6 ${LOW}H${W - 6}"/><path class="area" d="${line}L${end.x} ${LOW}L6 ${LOW}Z"/><path class="line" d="${line}"/>` +
    `<text x="6" y="${H - 3}">${when(t0)}</text><text x="${W - 6}" y="${H - 3}" text-anchor="end">${when(t1)}</text>` +
    `<g id="sDot"><path class="cross" d="M0 ${TOP - 6}V${LOW}"/><circle r="5"/></g>`;
  $('sChart').setAttribute('aria-label', `${kind}: ${whole(values[0])} on ${when(t0)}, ${whole(values.at(-1))} on ${when(t1)}`);
  mark(end, false);
}

// ---------- per day and per week: how much was added ----------

let columns = [];
// Local midnights, so summer time doesn't matter; weeks start on Monday.
function periods() {
  const day = new Date(); day.setHours(0, 0, 0, 0);
  if (range === 'week') day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  const step = range === 'week' ? 7 : 1;
  return Array.from({ length: 7 }, (_, i) => {
    const from = new Date(day), to = new Date(day);
    from.setDate(day.getDate() - (6 - i) * step);
    to.setDate(from.getDate() === day.getDate() && i === 6 ? day.getDate() + step : day.getDate() - (5 - i) * step);
    return [from / 1000, to / 1000];
  });
}
function bars() {
  const col = KINDS[kind], samples = data.history.filter((s) => s[col] != null);
  columns = periods().map(([from, to]) => {
    const inside = samples.filter(([t]) => t >= from && t < to), before = samples.filter(([t]) => t < from).at(-1) || inside[0];
    return { from, to, added: inside.length ? inside.at(-1)[col] - before[col] : null };
  });
  const name = (c) => (range === 'week' ? date(c.from) : new Date(c.from * 1000).toLocaleDateString('en', { weekday: 'short' }));
  const top = Math.max(1, ...columns.map((c) => c.added || 0)), low = Math.min(0, ...columns.map((c) => c.added || 0));
  const y = (v) => LOW - ((v - low) / (top - low)) * (LOW - TOP), wide = W / columns.length;
  $('sChart').toggleAttribute('hidden', false);
  $('sChart').innerHTML = columns.map((c, i) => {
    const x = i * wide + wide / 2, height = c.added == null ? 3 : Math.max(3, Math.abs(y(c.added) - y(0))), up = c.added == null || c.added >= 0;
    return `<rect class="${c.added == null ? 'none' : up ? 'col' : 'col less'}" x="${(x - 13).toFixed(1)}" y="${(up ? y(0) - height : y(0)).toFixed(1)}" width="26" height="${height.toFixed(1)}" rx="${Math.min(7, height / 2)}"/>` +
      `<text x="${x.toFixed(1)}" y="${H - 3}" text-anchor="middle">${name(c)}</text>`;
  }).join('');
  $('sChart').setAttribute('aria-label', `${kind} added per ${range}: ` + columns.map((c) => `${name(c)} ${c.added ?? 'no data'}`).join(', '));
  pickColumn(columns.length - 1);
}
function pickColumn(i) {
  const c = columns[i], end = new Date(c.to * 1000 - 1000) / 1000;
  $('sChart').querySelectorAll('rect').forEach((el, k) => el.classList.toggle('now', k === i));
  $('sBig').textContent = c.added == null ? '–' : `${c.added < 0 ? '−' : '+'}${whole(Math.abs(c.added))}`;
  $('sMore').textContent = range === 'week' ? `${date(c.from)} – ${date(end)}` : date(c.from);
  $('sMore').classList.remove('plus');
  $('sUpdated').textContent = when(data.updated);
}

function mark(p, cross) {
  $('sDot').classList.toggle('on', cross);
  $('sDot').firstChild.setAttribute('transform', `translate(${p.x} 0)`);
  $('sDot').lastChild.setAttribute('transform', `translate(${p.x} ${p.y})`);
}
function scrub(e) {
  const box = $('sChart').getBoundingClientRect(), at = ((e.clientX - box.left) / box.width) * W;
  if (columns.length) return pickColumn(Math.max(0, Math.min(columns.length - 1, Math.floor((at / W) * columns.length))));
  const p = points.reduce((a, b) => (Math.abs(b.x - at) < Math.abs(a.x - at) ? b : a));
  mark(p, true);
  headline(p.sample);
}
function unscrub() {
  if (columns.length) return pickColumn(columns.length - 1);
  if (!points.length || !$('sDot')) return;
  mark(points.at(-1), false);
  headline();
}

// ---------- open and close ----------

let closing;
export function openStats(on) {
  const page = $('statsPage');
  if (on === document.body.classList.contains('stats-open')) return;
  clearTimeout(closing);
  clearInterval(timer);
  for (const el of document.querySelectorAll('main, .bar, .pill')) el.inert = on;
  if (on) {
    page.hidden = false;
    page.scrollTop = 0;
    draw();
    page.offsetWidth; // so the way in is animated
    load();
    timer = setInterval(() => document.hidden || load(), 60000);
  } else closing = setTimeout(() => (page.hidden = true), 350);
  document.body.classList.toggle('stats-open', on);
  slide(on ? 1 : 0);
  for (const b of document.querySelectorAll('[data-tab]')) b.toggleAttribute('aria-current', (b.dataset.tab === 'stats') === on);
}

const slide = glassTabs($('tabs'), (i) => openStats(i === 1));
glassTabs($('kinds'), (i) => { kind = Object.keys(KINDS)[i]; draw(); }, true);
glassTabs($('ranges'), (i) => { range = RANGES[i]; localStorage.setItem('statsRange', range); draw(); }, true)(RANGES.indexOf(range));
glassTabs($('orders'), (i) => { order = ['best', 'new'][i]; $('sList').scrollTop = 0; draw(); }, true);
$('sList').addEventListener('scroll', fades, { passive: true });
$('sChart').addEventListener('pointerdown', scrub);
$('sChart').addEventListener('pointermove', scrub);
for (const end of ['pointerup', 'pointercancel', 'pointerleave']) $('sChart').addEventListener(end, unscrub);
document.addEventListener('keydown', (e) => e.key === 'Escape' && openStats(false));
document.addEventListener('visibilitychange', () => !document.hidden && document.body.classList.contains('stats-open') && load());
