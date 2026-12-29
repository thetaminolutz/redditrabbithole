import {
  buildCaption, normalise,
  newThreadPrompt, likePrompt, sameQuestionPrompt, queuePrompt, videoPrompt, parsePasted, parseQueue, THEMES, getTheme, isSmart, isAdvanced, setTheme, lastThemes,
} from './lib/generate.js?v=117';
import { renderPost, loadAssets } from './lib/render.js?v=117';
import { glassTabs } from './lib/tabs.js?v=117';
import { liquidMenu } from './lib/menu.js?v=117';
import { lavaLamp } from './lib/lava.js?v=117';
import { openStats, rememberTitle, load as loadStats } from './lib/stats.js?v=117';
import { closePost } from './lib/post.js?v=117';
import { toast } from './lib/toast.js?v=117';
import { rememberUsed, showUsed } from './lib/used.js?v=117';
import { ask } from './lib/ask.js?v=117';
import { squircle } from './lib/squircle.js?v=117';
import { tapHaptic, slideHaptic } from './lib/haptics.js?v=117';
import { makeZip } from './lib/zip.js?v=117';

const $ = (id) => document.getElementById(id);
const els = {
  track: $('track'), dots: $('dots'), chat: $('chat'),
  caption: $('caption'), title: $('title'), desc: $('desc'), error: $('error'),
  generate: $('generate'), clear: $('clear'), save: $('save'),
  scrim: $('scrim'),
  pasteSheet: $('pasteSheet'), pasteBox: $('pasteBox'), pasteCancel: $('pasteCancel'),
};

let post = null;   // current thread (text)
let files = [];    // [{ name, blob }]
let urls = [];     // object URLs for the preview
let busy = false;
let queue = null;  // { posts, at }: several slideshows, shown one at a time
let wanted = null; // the one tapped while another was still on its way
let awaiting = null; // free mode: null, 'new' or 'same' (a prompt was copied, waiting for the reply)

// ---------- state ----------

function setBusy(on, text) {
  busy = on;
  document.body.classList.toggle('loading', on);
  document.body.classList.toggle('waiting', !!awaiting);
  document.body.classList.toggle('home', !post); // buttons in the middle until there are slides
  els.save.hidden = !!awaiting;
  els.chat.hidden = !awaiting;
  els.generate.setAttribute('aria-label', on ? text : awaiting ? 'Paste reply' : !queue ? 'Copy prompt' : isLast() ? 'Finish' : 'Next slideshow');
  const word = awaiting ? 'Paste' : !queue ? 'Copy' : isLast() ? 'Done' : 'Next';
  els.generate.querySelector('.w').textContent = word;
  els.clear.querySelector('.w').textContent = awaiting ? 'Cancel' : 'Clear';
  els.clear.setAttribute('aria-label', awaiting ? 'Cancel' : 'Clear');
  showUsed();
  document.body.classList.toggle('queued', !!queue);
  document.body.classList.toggle('last', !!queue && isLast());
  showTimes();
  els.generate.disabled = on;
  els.save.disabled = on || !post;
  $('ears').disabled = $('queue').disabled = $('ad').disabled = $('video').disabled = $('topic').disabled = on;
  els.clear.disabled = on || (!post && !awaiting);
  if (on || wanted == null) return;
  // Something in the bar was tapped meanwhile, whatever it was that kept the app busy
  const next = wanted;
  wanted = null;
  if (queue && !awaiting && next < queue.posts.length && next !== queue.at) queueMicrotask(() => queue && goTo(next));
  else showTimes();
}


function showError(msg) {
  els.error.textContent = msg || '';
  els.error.hidden = !msg;
}

// The slideshows of a queue are drawn ahead, one slide at a time and only while no finger is on the screen.
const drawn = new Map(); // post -> { logo, hurry, blobs }
let touched = -1e4, fingers = false, round = 0;
for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(type, (e) => {
  touched = performance.now();
  if (type !== 'pointermove') fingers = type === 'pointerdown';
}, { capture: true, passive: true });
els.track.addEventListener('scroll', () => (touched = performance.now()), { passive: true });
function slidesOf(p, hurry) {
  if (!queue?.posts.includes(p)) return renderPost(p, logo());
  let r = drawn.get(p);
  if (r?.logo !== logo()) {
    r = { logo: logo(), hurry };
    drawn.set(p, r);
    const quiet = async () => {
      while (!r.hurry && (busy || fingers || performance.now() - touched < 400)) await new Promise((go) => setTimeout(go, 50));
      if (!r.hurry && drawn.get(p) !== r) throw new Error('Not needed any more');
      if (!r.hurry) await new Promise((go) => setTimeout(go, 30));
    };
    r.blobs = renderPost(p, r.logo, quiet);
    r.blobs.catch(() => drawn.get(p) === r && drawn.delete(p));
  }
  if (hurry) r.hurry = true; // somebody is waiting for it now
  return r.blobs;
}
async function drawAhead() {
  const mine = ++round, q = queue;
  if (!q) return drawn.clear();
  for (const p of [...q.posts.slice(q.at + 1), ...q.posts.slice(0, q.at)]) {
    if (mine !== round) return;
    try { await slidesOf(p); } catch {}
  }
}

async function show(newPost) {
  const blobs = await slidesOf(newPost, true);
  post = newPost;
  localStorage.setItem('lastPost', JSON.stringify(post));
  urls.forEach(URL.revokeObjectURL);
  files = blobs.map((blob, i) => ({ name: String(i + 1).padStart(2, '0') + '.png', blob }));
  urls = blobs.map((b) => URL.createObjectURL(b));

  els.track.innerHTML = urls
    .map((src, i) => `<div class="slide"><img src="${src}" alt="Slide ${i + 1}" draggable="false"></div>`)
    .join('');
  els.dots.innerHTML = '<i></i>'.repeat(urls.length) + '<b></b>';
  squircle(els.track);
  const first = els.track.querySelector('img');
  const ready = () => { layout(); els.track.scrollLeft = 0; updateDots(); };
  first.complete ? ready() : first.addEventListener('load', ready, { once: true });

  const cap = buildCaption(post);
  rememberTitle(cap, post.question);
  els.title.textContent = cap.title;
  els.desc.textContent = cap.description;
  els.caption.hidden = false;
  window.lensAll && requestAnimationFrame(window.lensAll);
}

async function run(text, task) {
  if (busy) return;
  showError('');
  setBusy(true, text);
  try {
    await show(await task());
  } catch (err) {
    console.error(err);
    showError(err.message || 'Something went wrong.');
  } finally {
    setBusy(false);
    drawAhead();
  }
}

// ---------- buttons ----------

els.generate.onclick = () => (awaiting ? pasteReply() : !queue ? copyPrompt('new') : isLast() ? reset() : goTo(queue.at + 1));
els.generate.addEventListener('contextmenu', (e) => e.preventDefault());

// While a prompt is waiting: only cancel that. Otherwise back to a blank start. Topic history stays.
els.clear.onclick = () => {
  if (busy) return;
  showError('');
  if (awaiting) {
    awaiting = null;
    return setBusy(false);
  }
  const left = queue ? queue.posts.length - queue.at : 1;
  if (left > 1) ask('delete', left, `Delete all ${left} slideshows that are left?`, reset, els.clear);
  else reset();
};

function reset() {
  showError('');
  wanted = null;
  setQueue(null);
  post = null;
  files = [];
  urls.forEach(URL.revokeObjectURL);
  urls = [];
  drawAhead();
  localStorage.removeItem('lastPost');
  els.track.innerHTML = '';
  els.dots.innerHTML = '';
  els.caption.hidden = true;
  setBusy(false);
}

// ---------- queue: one reply, a slideshow for every posting time ----------

const POST_TIMES = ['00:30', '03:30', '16:00', '19:00', '21:30']; // five daily slots in German time

const queueOn = () => localStorage.getItem('queueOn') === '1';
const isLast = () => queue.at >= queue.posts.length - 1;
function setQueue(q) {
  queue = q;
  q ? localStorage.setItem('queue', JSON.stringify(q)) : localStorage.removeItem('queue');
}
// Stays on the same slideshow if the next one can't be drawn.
function goTo(i) {
  if (busy) { wanted = i; return; }
  if (i === queue.at) return moveSlot(i);
  const from = queue.at;
  setQueue({ ...queue, at: i });
  return run('Rendering…', async () => {
    try { await slidesOf(queue.posts[i], true); } catch (err) { setQueue({ ...queue, at: from }); throw err; }
    return queue.posts[i];
  });
}

// Without a queue just the times. With one a glass bar: the field is on the slideshow on screen, dim = done or empty.
function showTimes() {
  if (!queue) return;
  let changed = false;
  [...$('slots').querySelectorAll('button')].forEach((el, i) => {
    const past = i < queue.at || i >= queue.posts.length;
    changed ||= el.classList.contains('past') !== past;
    el.classList.toggle('past', past);
    el.toggleAttribute('aria-current', i === queue.at);
  });
  $('slots').style.setProperty('--at', queue.at);
  if (changed) moveSlot.marks();
  if (wanted == null) moveSlot(queue.at);
}
$('slots').insertAdjacentHTML('beforeend', POST_TIMES.map((t) => `<button type="button">${t}</button>`).join(''));
const moveSlot = glassTabs($('slots'), (i) => {
  if (queue && !awaiting && i < queue.posts.length) goTo(i);
  else moveSlot(queue ? queue.at : 0);
});
$('times').innerHTML = POST_TIMES.map((t, i) => `<span style="--i:${i}">${t}</span>`).join('');

function showQueueButton() {
  $('queue').setAttribute('aria-pressed', String(queueOn()));
  document.body.classList.toggle('queue-on', queueOn());
}
$('queue').onclick = () => {
  localStorage.setItem('queueOn', queueOn() ? '0' : '1');
  showQueueButton();
  toast('queue', queueOn() ? 'Queue on' : 'Queue off', !queueOn());
};
showQueueButton();

// ---------- the ad for the book, only with the rabbit ----------

const adOn = () => localStorage.getItem('bookAd') === '1' && logo() === 'rabbit';
const hasAd = (p) => !!p?.ad && logo() === 'rabbit';
function showAdButton() {
  $('ad').setAttribute('aria-pressed', String(adOn()));
}
let logoChanged = -1e4;
$('ad').onclick = () => {
  // It has just slid in under a finger that is tapping through the logos
  if (performance.now() - logoChanged < 800) return $('ears').click();
  localStorage.setItem('bookAd', adOn() ? '0' : '1');
  showAdButton();
  toast('book', adOn() ? 'Book ad on' : 'Book ad off', !adOn());
};

// ---------- free mode: Claude chat ----------

// The chat opened after Copy prompt: rabbit = REDDITRABBITHOLE, fox, airplane or no logo = the other account's chat.
const RABBIT_CHAT = 'https://claude.ai/chat/2e3128e5-ba92-3a6a-a567-c654dd99a944';
const PLANE_CHAT = 'https://claude.ai/chat/64821517-3a42-3ab1-926c-3bf6eae6f86e';
// Story videos are made by a Claude Code chat with the video maker in video/.
const VIDEO_CHAT = 'https://claude.ai/code/session_01TmkYFkfTvNgzMa8ueydjcr';
const chatLink = () => (logo() === 'rabbit' ? RABBIT_CHAT : PLANE_CHAT);

// Kept to look up later which settings a prompt was made with
function remember(kind, like) {
  const topic = like ? `Like: ${like.topic}` : isAdvanced() ? 'Advanced Shuffle' : isSmart() ? 'Smart Shuffle' : getTheme()?.name || 'Shuffle';
  rememberUsed({ what: kind, topic, themes: [...lastThemes()], count: queueOn() && kind === 'new' ? POST_TIMES.length : 1, logo: logo(), ad: adOn() });
}

async function copyPrompt(kind, like) {
  const prompt = kind === 'like' ? likePrompt(like) : kind === 'same' ? sameQuestionPrompt(post) : queueOn() ? queuePrompt(POST_TIMES.length) : newThreadPrompt();
  // Copy synchronously first: once the chat opens, this page loses focus and iOS refuses a late copy.
  const copied = copySync(prompt) || (await copyText(prompt));
  if (!copied) return showError('Could not copy. Try again.');
  toast('copy', 'Copied');
  remember(kind, like);
  // Still inside the same tap, so Safari doesn't block it as a pop-up.
  openLink(chatLink());
  awaiting = kind;
  showError('');
  setBusy(false);
}

// A new story video: that chat writes, reads, draws and sends it, so nothing has to come back into the app.
$('video').onclick = async () => {
  if (performance.now() - logoChanged < 800) return $('ears').click(); // see the book
  const prompt = videoPrompt();
  if (!copySync(prompt) && !(await copyText(prompt))) return showError('Could not copy. Try again.');
  toast('video', 'Copied');
  remember('video');
  openLink(VIDEO_CHAT);
};

// "More like this" in the stats: one new slideshow on the topic of that one
addEventListener('morelike', (e) => {
  if (busy) return;
  const left = queue && !isLast() ? queue.posts.length - queue.at : 0;
  const go = () => {
    copyPrompt('like', e.detail);
    closePost();
    openStats(false);
  };
  left ? ask('replace', left, `The new slideshow replaces the ${left} that are left. Go on?`, go, $('pLike')) : go();
});

function finishPaste(text) {
  const kind = awaiting;
  let note = '';
  return run('Rendering…', async () => {
    const count = queueOn() && kind !== 'like' ? POST_TIMES.length : 1;
    const posts = kind === 'same' ? [parsePasted(text, post.question)] : parseQueue(text).slice(0, kind === 'like' ? 1 : POST_TIMES.length);
    if (adOn()) for (const p of posts) p.ad = true;
    awaiting = null;
    setQueue(posts.length > 1 ? { posts, at: 0 } : null);
    if (posts.length < count) note = `Only ${posts.length} of ${count} slideshows arrived.`;
    return posts[0];
  }).then(() => note && post && showError(note));
}

// Reads the clipboard if Safari allows it, otherwise shows a box to paste into.
async function pasteReply() {
  let text = '';
  try {
    text = await navigator.clipboard.readText();
  } catch {}
  if (text && text.includes('{')) return finishPaste(text);
  els.pasteBox.value = text;
  els.scrim.hidden = false;
  els.pasteSheet.hidden = false;
  setTimeout(() => els.pasteBox.focus(), 300);
}
els.pasteSheet.onsubmit = (e) => {
  e.preventDefault();
  closeSheets();
  finishPaste(els.pasteBox.value);
};
$('pasteDone').onclick = () => els.pasteSheet.requestSubmit();
els.pasteCancel.onclick = closeSheets;

// Save to Photos through the iOS share sheet; zip as a fallback.
// Saved after the last slide: left a red X (this one ends here), right a green arrow (the next one starts here), so posts
// are easy to tell apart in Photos. All of it in the middle, because the thumbnails there are square. Not for posting.
// Before the first post that is saved there is one with only the green arrow.
let stopSign, startSign;
for (const start of [false, true]) {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1920;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.lineWidth = 100;
  ctx.lineCap = ctx.lineJoin = 'round';
  if (!start) {
    ctx.strokeStyle = '#FF1F1F';
    ctx.stroke(new Path2D('M110 800 430 1120M430 800 110 1120'));
    ctx.fillStyle = '#333';
    ctx.fillRect(537, 660, 6, 600);
  }
  ctx.strokeStyle = '#1FD655';
  ctx.translate(start ? 540 - 805 : 0, 0);
  ctx.stroke(new Path2D('M640 960H970M810 800 970 960 810 1120'));
  c.toBlob((blob) => { if (start) startSign = blob; else stopSign = blob; }, 'image/png');
}
// Alone, or the first one of this queue that is really saved (again, too), whatever its posting time
const opens = () => !queue || (queue.first ?? queue.at) === queue.at;

els.save.onclick = async () => {
  if (!files.length) return;
  const all = [...files];
  if (startSign && opens()) all.unshift({ name: '00-start.png', blob: startSign });
  if (stopSign) all.push({ name: String(files.length + 1).padStart(2, '0') + '-stop.png', blob: stopSign });
  const from = queue;
  const shareFiles = all.map((f) => new File([f.blob], f.name, { type: 'image/png' }));
  if (navigator.canShare && navigator.canShare({ files: shareFiles })) {
    try {
      await navigator.share({ files: shareFiles });
      if (from && queue?.posts === from.posts && queue.first == null) setQueue({ ...queue, first: from.at });
      saved();
    } catch (err) {
      if (err.name !== 'AbortError') showError(err.message);
    }
  } else {
    downloadZip();
  }
};

// TikTok wants ads for your own things marked as such.
const saved = () => (hasAd(post) ? toast('ad', 'Turn on "Your brand"') : toast('save', 'Saved'));

async function downloadZip() {
  if (!files.length) return;
  const zip = await makeZip(files);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(zip);
  a.download = `slides-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  saved();
}

// Copies right away with a hidden text box (works on iOS while the tap is still active).
function copySync(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch {}
  ta.remove();
  window.getSelection()?.removeAllRanges();
  return ok;
}

// Opens a link in a new tab (or the Claude app) the way a tapped link would.
function openLink(url) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function copyText(text) {
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    ok = document.execCommand('copy');
    ta.remove();
  }
  return ok;
}

for (const row of document.querySelectorAll('[data-copy]')) {
  let timer;
  row.onclick = async () => {
    if (!(await copyText(els[row.dataset.copy].textContent))) return showError('Could not copy. Try again.');
    row.classList.add('copied');
    toast('copy', 'Copied');
    clearTimeout(timer);
    timer = setTimeout(() => row.classList.remove('copied'), 1600);
  };
}

function closeSheets() {
  els.scrim.hidden = true;
  els.pasteSheet.hidden = true;
}
els.scrim.onclick = closeSheets;

// ---------- slide viewer ----------

function layout() {
  const img = els.track.children[0];
  if (!img) return;
  const side = Math.max(18, (els.track.clientWidth - img.offsetWidth) / 2);
  els.track.style.paddingLeft = els.track.style.paddingRight = side + 'px';
}
new ResizeObserver(layout).observe(els.track);

function updateDots() {
  const imgs = els.track.children;
  if (!imgs.length) return;
  const mid = els.track.scrollLeft + els.track.clientWidth / 2;
  let idx = 0, best = Infinity;
  for (let i = 0; i < imgs.length; i++) {
    const c = imgs[i].offsetLeft + imgs[i].offsetWidth / 2;
    if (Math.abs(c - mid) < best) { best = Math.abs(c - mid); idx = i; }
  }
  els.dots.style.setProperty('--now', idx);
}
els.track.addEventListener('scroll', () => requestAnimationFrame(updateDots), { passive: true });

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select')) return;
  const img = els.track.children[0];
  if (!img) return;
  const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (dir) els.track.scrollBy({ left: dir * (img.offsetWidth + 14), behavior: 'smooth' });
});

// ---------- logo on the slides: rabbit, fox, paper airplane (Readventure) or none ----------

const LOGOS = ['', 'rabbit', 'fox', 'plane'];
const LOGO_WORDS = { '': 'No logo', rabbit: 'Rabbit', fox: 'Fox', plane: 'Plane' };
// None by default; each phone remembers its own choice.
function logo() {
  const saved = localStorage.getItem('slideStyle');
  return LOGOS.includes(saved) ? saved : '';
}
function showEars() {
  const on = logo();
  $('ears').dataset.logo = on;
  $('ears').querySelector('.w').textContent = LOGO_WORDS[on];
  document.body.classList.toggle('rabbit', on === 'rabbit'); // the stats belong to the rabbit's account
  $('ears').setAttribute('aria-pressed', String(!!on));
  $('ears').setAttribute('aria-label', `Logo on slides: ${on === 'plane' ? 'paper airplane' : on || 'none'}`);
  // The name at the top goes with the logo
  $('mark').innerHTML = `<svg viewBox="-243 -46 486 60">${window.WORDMARKS?.[on] || ''}</svg>`;
  $('mark').setAttribute('aria-label', { rabbit: 'redditrabbithole', fox: 'redditfox', plane: 'readventure' }[on] || 'redditstories');
  els.chat.href = chatLink();
  showAdButton();
}
$('ears').onclick = () => {
  if (busy) return;
  localStorage.setItem('slideStyle', LOGOS[(LOGOS.indexOf(logo()) + 1) % LOGOS.length] || 'classic');
  logoChanged = performance.now();
  showEars();
  toast(logo() || 'plain', logo() ? `${LOGO_WORDS[logo()]} logo` : 'Logo off', !logo());
  if (post) run('Rendering…', async () => post);
};
showEars();

// ---------- topic menu ----------

// The chosen theme goes into the next copied prompt. Each phone remembers its own choice.
function showTheme() {
  const now = isAdvanced() ? 'advanced' : isSmart() ? 'smart' : getTheme()?.id || '';
  const row = (id, name) => `<button type="button" role="menuitemradio" data-theme="${id}" aria-checked="${id === now}">` +
    `<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>${name.replace('&', '&amp;')}</button>`;
  $('menuList').innerHTML = '<i></i>' + row('', 'Shuffle') + row('smart', 'Smart Shuffle') + row('advanced', 'Advanced Shuffle (Beta)') + '<hr>' + THEMES.map((t) => row(t.id, t.name)).join('');
  $('topic').classList.toggle('on', !!now);      // orange dots for a chosen theme
}
const lava = lavaLamp($('lava'));
if (document.querySelector('.splash:not(.done)')) addEventListener('splashdone', () => lava.light(), { once: true });
else lava.light();
const openMenu = liquidMenu({ menu: $('menu'), button: $('topic'), pill: $('options'), back: $('menuBack'), lava, onPlace: (scrolls) => menuHaptic?.rest(scrolls) });
let menuHaptic = null;
$('topic').onclick = () => openMenu(true);
addEventListener('resize', () => openMenu(false));
document.addEventListener('visibilitychange', () => document.hidden && openMenu(false));
$('menuBack').onclick = () => openMenu(false);
// As in Apple's menus: a capsule lights up under the finger and follows it from row to row; letting go chooses.
{
  const list = $('menuList');
  let finger = null, over = null;
  const light = (row) => {
    if (row === over) return;
    if (row && over) menuHaptic.tick();
    const spot = list.querySelector('i');
    if (row && !over) { spot.style.transition = 'none'; spot.style.translate = `0 ${row.offsetTop}px`; spot.offsetWidth; spot.style.transition = ''; }
    if (row) spot.style.translate = `0 ${row.offsetTop}px`;
    spot.classList.toggle('on', !!row);
    over = row;
  };
  const choose = (row) => {
    setTheme(row.dataset.theme);
    toast('topic', row.textContent.replace('&', '&amp;'));
    if (isAdvanced()) loadStats(); // it learns from the newest numbers
    for (const r of list.querySelectorAll('[data-theme]')) r.setAttribute('aria-checked', String(r === row));
    $('topic').classList.toggle('on', !!row.dataset.theme);
    setTimeout(() => { openMenu(false); light(null); }, 140); // long enough to see the check move
  };
  const under = (e) => {
    const box = list.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) return null;
    return [...list.querySelectorAll('[data-theme]')].find((r) => { const b = r.getBoundingClientRect(); return e.clientY >= b.top && e.clientY < b.bottom; }) || null;
  };
  list.addEventListener('pointerdown', (e) => { if (!e.isPrimary || e.button) return; finger = e.pointerId; if (e.pointerType === 'mouse') list.setPointerCapture(finger); light(under(e)); });
  list.addEventListener('pointermove', (e) => e.pointerId === finger && light(under(e)));
  list.addEventListener('pointerup', (e) => { if (e.pointerId !== finger) return; finger = null; const row = under(e); row ? choose(row) : light(null); });
  list.addEventListener('pointercancel', (e) => { if (e.pointerId === finger) { finger = null; light(null); } });
  list.onclick = (e) => { const row = !e.detail && e.target.closest('[data-theme]'); if (row) choose(row); }; // VoiceOver and keyboards
}
document.addEventListener('keydown', (e) => e.key === 'Escape' && openMenu(false));
showTheme();
// The newest numbers, for Advanced Shuffle and for milestones; after the intro, so the rabbit has the stage.
if (document.querySelector('.splash:not(.done)')) addEventListener('splashdone', () => setTimeout(loadStats, 1800), { once: true });
else loadStats();
menuHaptic = slideHaptic($('menuList'));

// ---------- a small tap for every button ----------

// (not for the link to the chat: a label on top would swallow it)
for (const el of document.querySelectorAll('button.btn, .pill button, .row, .used-btn')) tapHaptic(el);


// ---------- start ----------

setBusy(false);
window.appReady = true;
loadAssets().catch(() => {});
try {
  const last = JSON.parse(localStorage.getItem('lastPost'));
  const kept = JSON.parse(localStorage.getItem('queue'));
  if (kept?.posts?.[kept.at]) {
    queue = kept;
    run('Loading…', async () => queue.posts[queue.at]);
  } else if (last && last.question) run('Loading…', async () => normalise(last));
} catch {}

// Demo mode for checking the layout without an API key: open the page with #demo
if (location.hash === '#demo') {
  run('Loading…', async () => normalise(await (await fetch('lib/sample.json')).json()));
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
