// The stats section (empty without the rabbit): followers, views and likes over time and the best and newest slideshows.
// GitHub fetches the numbers from TikTok about every hour, and right away when they are pulled down and this phone has a key (lib/live.js) (tracker/collect.mjs) and keeps them in data.json on the stats branch.
// Not kept for five minutes like the file above, but only 60 times an hour: for pulling down.
const FRESH = 'https://api.github.com/repos/thetaminolutz/redditrabbithole/contents/data.json?ref=stats';
const SOURCE = 'https://raw.githubusercontent.com/thetaminolutz/redditrabbithole/stats/data.json';

import { glassTabs } from './tabs.js?v=113';
import { tapHaptic, slideHaptic } from './haptics.js?v=113';
import { roll, unroll, fit } from './roll.js?v=113';
import { curve, W, H, TOP, LOW } from './curve.js?v=113';
import { openPost, refreshPost, closePost } from './post.js?v=113';
import { milestone } from './milestone.js?v=113';
import { topicStats } from './generate.js?v=113';
import { toast } from './toast.js?v=113';
import { ask } from './ask.js?v=113';
import { liveKey, forget, signed, pasteKey, makeKey, wake } from './live.js?v=113';

const $ = (id) => document.getElementById(id);
const whole = (n) => (n == null ? '–' : Math.round(n).toLocaleString('en'));
const gain = (n) => (n < 1e6 ? whole(n) : short(n)); // +2.69M next to a number that is long already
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
export function rememberTitle({ title, description }, question) {
  const key = tagKey(description), all = titles();
  if (!key || !title) return;
  const known = all.find((m) => m.key === key && m.title === title && (!m.q || m.q === question));
  if (known?.q) return;
  if (known) known.q = question; // from before questions were remembered too
  localStorage.setItem('madeTitles', JSON.stringify((known ? all : [...all, { key, title, q: question, at: Math.floor(Date.now() / 1000) }]).slice(-300)));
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
const madeFor = (post) => { const key = tagKey(post.title); return titles().filter((m) => m.key === key && m.at <= post.time).pop(); };
const tellingTags = (post) => (tagKey(post.title) || '').split(' ').map((t) => t.slice(1)).filter((t) => t && !COMMON.has(t));
// What "More like this" tells Claude: the telling hashtags as words and, if this phone made it, the question.
function likeOf(post) {
  const topic = tellingTags(post).map(split).join(', '), question = madeFor(post)?.q;
  return topic || question ? { topic: topic || 'the same as its question', question } : null;
}
function nameOf(post) {
  const key = tagKey(post.title);
  if (!key) return post.title || '…';
  const made = madeFor(post);
  if (made) return made.title;
  const tags = key.split(' ').map((t) => t.slice(1));
  const telling = tellingTags(post);
  return (telling.length ? telling : tags).slice(0, 2).map(split).map((t) => t[0].toUpperCase() + t.slice(1)).join(' · ');
}

// ---------- numbers ----------

const KINDS = { followers: 1, views: 3, likes: 2 }; // place in a sample
let data = null, kind = 'followers', order = 'best', range = localStorage.getItem('statsRange') || 'all', timer;
const ORDERS = ['best', 'new', 'topics'];
const RANGES = ['day', 'week', 'all'];
try { data = JSON.parse(localStorage.getItem('stats')); } catch {}

const mine = () => document.body.classList.contains('rabbit'); // only the rabbit's account is connected

// The list of posts scrolls inside its card and fades out where there is more.
function fades() {
  const list = $('sList');
  list.classList.toggle('above', list.scrollTop > 2);
  list.classList.toggle('below', list.scrollTop + list.clientHeight < list.scrollHeight - 2);
}

// Answers when the numbers were last fetched from TikTok (also if TikTok refused), or false if they could not be reached.
export async function load(now = false) {
  if (!mine()) return false;
  try {
    const signal = AbortSignal.timeout?.(15000);
    let res = now && await fetch(FRESH, { signal, cache: 'no-store', headers: { ...signed(), Accept: 'application/vnd.github.raw+json' } }).catch(() => null);
    if (!res?.ok) res = await fetch(`${SOURCE}?${Math.floor(Date.now() / 60000)}`, { signal });
    const all = res.ok && await res.json(), fresh = all && all.accounts?.rabbit;
    if (!fresh) return false;
    milestone(fresh.followers, data?.followers);
    if (fresh.updated < data?.updated || (fresh.updated === data?.updated && fresh.problem === data?.problem)) return all.updated || true;
    data = fresh;
    localStorage.setItem('stats', JSON.stringify(data));
    if (!$('statsPage').hidden) draw();
    return all.updated || true;
  } catch { return false; } // offline: the numbers from last time stay
}

function grown(col) {
  const past = data.history.filter(([t, ...v]) => t <= midnight() && v[col - 1] != null);
  if (!past.length) return null; // the first day has nothing to compare with
  return data[Object.keys(KINDS).find((k) => KINDS[k] === col)] - past.at(-1)[col];
}

const tools = () => ({ whole, short, when, midnight, nameOf, likeOf, updated: data.updated });
function draw() {
  const any = mine() && !!data?.history;
  $('statsPage').classList.toggle('empty', !any);
  if (!any) return;
  for (const b of document.querySelectorAll('[data-kind]')) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  for (const b of document.querySelectorAll('[data-order]')) b.setAttribute('aria-pressed', String(b.dataset.order === order));
  for (const b of document.querySelectorAll('[data-range]')) b.setAttribute('aria-pressed', String(b.dataset.range === range));
  $('ranges').style.setProperty('--at', RANGES.indexOf(range));
  $('kinds').style.setProperty('--at', Object.keys(KINDS).indexOf(kind));
  $('orders').style.setProperty('--at', ORDERS.indexOf(order));
  range === 'all' ? (headline(), chart()) : bars();
  const sum = (what) => data.posts.reduce((n, p) => n + p[what], 0);
  roll($('sPosts'), whole(data.total ?? data.posts.length));
  roll($('sComments'), short(sum('comments')));
  roll($('sShares'), short(sum('shares')));
  const posts = [...data.posts].sort(order === 'best' ? (a, b) => b.views - a.views : (a, b) => b.time - a.time);
  const most = Math.max(1, ...data.posts.map((p) => p.views));
  const list = $('sList'), at = list.scrollTop;
  list.innerHTML = order === 'topics' ? topicRows() : posts.map((p) => `<button type="button" data-id="${safe(p.id)}">` +
    `<span>${safe(nameOf(p))}</span><b>${short(p.views)}</b><small>${when(p.time)}</small>` +
    `<small class="hearts"><svg viewBox="0 0 24 24"><use href="#s-heart"/></svg>${short(p.likes)}</small>` +
    `<i style="--part:${(p.views / most).toFixed(4)}"></i></button>`).join('');
  for (const row of list.querySelectorAll('button')) tapHaptic(row);
  list.scrollTop = at; // new numbers don't move the list
  fades();
  $('sProblem').hidden = !data.problem;
  refreshPost(data.posts, tools());
}

// Views on average, how many slideshows, and how often Advanced Shuffle picks the topic
function topicRows() {
  const topics = topicStats(data), most = Math.max(1, ...topics.map((t) => t.views));
  return topics.map((t) => `<div><span>${safe(t.name)}</span><b>${short(t.views)}</b><small class="hearts left" aria-label="${t.count} posts"><svg viewBox="0 0 24 24"><use href="#s-posts"/></svg>${t.count}</small>` +
    `<small class="hearts" aria-label="Advanced Shuffle ${Math.round(t.chance * 100)} %"><svg viewBox="0 0 24 24"><use href="#s-shuffle"/></svg>${Math.round(t.chance * 100)}%</small>` +
    `<i style="--part:${(t.views / most).toFixed(4)}"></i></div>`).join('');
}

// The big number; while a finger is on the curve, the one from that moment.
function headline(sample) {
  roll($('sBig'), whole(sample ? sample[KINDS[kind]] : data[kind]), !!sample);
  const plus = sample ? null : grown(KINDS[kind]);
  $('sMore').textContent = sample ? when(sample[0]) : plus == null ? '' : `${plus < 0 ? '−' : '+'}${gain(Math.abs(plus))}`;
  $('sMore').classList.toggle('plus', plus > 0);
  fit($('sBig').parentNode);
  $('sUpdated').textContent = when(data.updated);
}

// ---------- the curve ----------

let line = null, samples = [];
function chart() {
  columns = [];
  const col = KINDS[kind];
  samples = data.history.filter((s) => s[col] != null);
  $('sChart').toggleAttribute('hidden', samples.length < 2);
  line = null;
  if (samples.length < 2) return;
  line = curve($('sChart'), samples.map((s) => [s[0], s[col]]), { when, wash: 'wash' });
  const [first, last] = [samples[0], samples.at(-1)];
  $('sChart').setAttribute('aria-label', `${kind}: ${whole(first[col])} on ${when(first[0])}, ${whole(last[col])} on ${when(last[0])}`);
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
function pickColumn(i, still) {
  const c = columns[i], end = new Date(c.to * 1000 - 1000) / 1000;
  $('sChart').querySelectorAll('rect').forEach((el, k) => el.classList.toggle('now', k === i));
  roll($('sBig'), c.added == null ? '–' : `${c.added < 0 ? '−' : '+'}${whole(Math.abs(c.added))}`, still);
  $('sMore').textContent = range === 'week' ? `${date(c.from)} – ${date(end)}` : date(c.from);
  $('sMore').classList.remove('plus');
  fit($('sBig').parentNode);
  $('sUpdated').textContent = when(data.updated);
}

function scrub(e) {
  const box = $('sChart').getBoundingClientRect();
  if (columns.length) return pickColumn(Math.max(0, Math.min(columns.length - 1, Math.floor(((e.clientX - box.left) / box.width) * columns.length))), true);
  if (line) headline(samples[line.pick(e.clientX)]);
}
function unscrub() {
  if (columns.length) return pickColumn(columns.length - 1);
  if (!line) return;
  line.rest();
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
    $('sKey').hidden = !mine() || !!liveKey();
    page.hidden = false;
    page.scrollTop = 0;
    for (const id of ['sBig', 'sPosts', 'sComments', 'sShares']) unroll($(id));
    draw();
    page.offsetWidth; // so the way in is animated
    load();
    timer = setInterval(() => document.hidden || load(), 60000);
  } else closePost(), closing = setTimeout(() => (page.hidden = true), 350);
  document.body.classList.toggle('stats-open', on);
  slide(on ? 1 : 0);
  for (const b of document.querySelectorAll('[data-tab]')) b.toggleAttribute('aria-current', (b.dataset.tab === 'stats') === on);
}

const slide = glassTabs($('tabs'), (i) => openStats(i === 1));
glassTabs($('kinds'), (i) => { kind = Object.keys(KINDS)[i]; draw(); }, true);
glassTabs($('ranges'), (i) => { range = RANGES[i]; localStorage.setItem('statsRange', range); draw(); }, true)(RANGES.indexOf(range));
glassTabs($('orders'), (i) => { order = ORDERS[i]; $('sList').scrollTop = 0; draw(); }, true);
$('sList').addEventListener('scroll', fades, { passive: true });
$('sList').addEventListener('click', (e) => {
  const id = e.target.closest('[data-id]')?.dataset.id, p = data?.posts.find((q) => q.id === id);
  if (p) openPost(p, { ...tools(), name: nameOf(p), more: likeOf(p) });
});

// Pull down: the time turns into a ring that fills up. Let go while it is full: it empties, fills up
// again while the numbers are on their way and closes when they are here.
{
  const page = $('statsPage'), ring = $('sRing'), FAR = 72, felt = slideHaptic($('sPull'), true);
  let finger = false, ready = true, loading = false, from = null, moved = 0, start = null, other = false, strip = null;
  // other: this finger does something else, it slides a bar or the curve or moves sideways
  page.addEventListener('touchstart', (e) => {
    finger = true; from = null; moved = 0;
    const { clientX: x, clientY: y } = e.touches[0];
    start = { x, y };
    strip = felt.on && !!e.target.closest?.('#sPull') ? { y, top: page.scrollTop, last: y, at: e.timeStamp, speed: 0 } : null;
    if (strip) page.style.transition = '';
    other = e.touches.length > 1 || !!e.target.closest?.('.s-pick, #sChart');
  }, { passive: true });
  for (const end of ['touchend', 'touchcancel']) page.addEventListener(end, (e) => {
    finger = e.touches.length > 0;
    if (finger) return;
    const go = end === 'touchend' && page.classList.contains('armed');
    if (strip) release();
    from = null; moved = 0;
    page.classList.remove('armed');
    go ? refresh(false) : look();
  }, { passive: true });
  // How far the finger went down since the page (and the list under it) was at its top; half of it, like the pull itself
  page.addEventListener('touchmove', (e) => {
    const { clientX: x, clientY: y } = e.touches[0], inList = e.target.closest?.('#sList');
    if (start && Math.hypot(x - start.x, y - start.y) > 8) { other ||= Math.abs(x - start.x) > Math.abs(y - start.y); start = null; } // the first bit decides
    if (other || page.scrollTop > 0 || (inList && inList.scrollTop > 0)) from = null;
    else from ??= y;
    moved = from == null ? 0 : Math.max(0, y - from) / 2;
    if (strip && !other) drag(y, e.timeStamp);
    look();
  }, { passive: true });
  page.addEventListener('scroll', look, { passive: true });
  function look() {
    const pull = finger && other ? 0 : Math.max(moved, -page.scrollTop); // iPhones let the page be pulled past its top
    if (pull <= 0) ready = true;
    if (loading) return;
    ring.style.setProperty('--k', Math.max(0, Math.min(1, pull / FAR)).toFixed(3));
    page.classList.toggle('pulled', ready && pull > 6);
    const full = ready && finger && pull >= FAR;
    if (full && !page.classList.contains('armed')) felt.tick();
    page.classList.toggle('armed', full); // back up again before letting go: nothing happens
  }
  // On the strip the phone neither scrolls nor lets the page be pulled, so that is done here, with Apple's rubber band.
  function drag(y, at) {
    const by = y - strip.y - strip.top;
    page.scrollTop = -by;
    page.style.transform = by > 0 ? `translateY(${((1 - 1 / (by * .55 / innerHeight + 1)) * innerHeight).toFixed(1)}px)` : '';
    strip.speed = (y - strip.last) / Math.max(1, at - strip.at);
    strip.last = y; strip.at = at;
  }
  function release() {
    if (page.style.transform) {
      page.style.transition = 'transform .5s cubic-bezier(.2, .9, .3, 1)';
      page.style.transform = '';
    } else if (strip.speed < -.3) page.scrollBy({ top: -strip.speed * 325, behavior: 'smooth' });
    strip = null;
  }
  async function refresh(quiet) {
    if (loading) return;
    ready = false; loading = true;
    page.classList.add('refreshing');
    fill(0, '.3s ease');
    const slow = setTimeout(() => fill(.92, '26s cubic-bezier(.2, .6, .4, 1)'), 320); // as long as it usually takes
    const [how] = await Promise.all([newest(), pause(900)]);
    clearTimeout(slow);
    if (how === 'new') {
      fill(1, '.4s ease');
      await pause(420);
      page.classList.add('complete');
      await pause(380);
    }
    loading = false;
    page.classList.remove('refreshing', 'pulled', 'complete');
    ring.style.setProperty('--fill', '0s');
    look();
    if (quiet) return how;
    if (how === 'new') toast('fresh', 'Up to date');
    else if (how === 'offline') toast('offline', 'No connection');
    else toast('fresh', 'No new numbers', false, true);
    return how;
  }
  const fill = (k, how) => { ring.style.setProperty('--fill', how); ring.style.setProperty('--k', k); };
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  // What is saved first, then what TikTok says now: 'new', 'offline', 'late', or what GitHub said about the key
  async function newest() {
    const before = await load(true);
    if (!before) return 'offline';
    if (!liveKey() || Date.now() / 1000 - before < 30) return 'new';
    const how = await wake();
    if (how !== 'started') {
      if (how === 'gone') { forget(); $('sKey').hidden = false; }
      return how;
    }
    for (let i = 0; i < 30; i++) { // up to a minute and a half
      await pause(i ? 3000 : 10000);
      const at = await load(true);
      if (at > before) return data.problem ? 'late' : 'new';
    }
    return 'late';
  }
  // The key symbol: takes the key that was just copied, or shows the way to GitHub to make one.
  $('sKey').addEventListener('click', async () => {
    if (!await pasteKey()) return ask('key', '', 'Create a key on GitHub, copy it, come back and tap the key again', makeKey, $('sKey'));
    $('sKey').hidden = true;
    const how = loading ? 'new' : await refresh(true);
    if (how === 'refused' || how === 'gone') { forget(); $('sKey').hidden = false; toast('key', 'GitHub does not accept this key', false, true); }
    else toast('key', 'Live numbers on');
  });
  tapHaptic($('sKey'));
}
$('sChart').addEventListener('pointerdown', scrub);
$('sChart').addEventListener('pointermove', scrub);
for (const end of ['pointerup', 'pointercancel', 'pointerleave']) $('sChart').addEventListener(end, unscrub);
document.addEventListener('keydown', (e) => e.key === 'Escape' && openStats(false));
document.addEventListener('visibilitychange', () => !document.hidden && document.body.classList.contains('stats-open') && load());
