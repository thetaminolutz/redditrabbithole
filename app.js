import {
  settings, buildCaption, normalise,
  newThreadPrompt, sameQuestionPrompt, parsePasted,
} from './lib/generate.js?v=22';
import { renderPost, loadAssets } from './lib/render.js?v=22';
import { makeZip } from './lib/zip.js?v=22';

const $ = (id) => document.getElementById(id);
const els = {
  track: $('track'), empty: $('empty'), counter: $('counter'),
  caption: $('caption'), title: $('title'), desc: $('desc'), error: $('error'),
  generate: $('generate'), clear: $('clear'), save: $('save'),
  scrim: $('scrim'),
  hint: $('hint'), pasteSheet: $('pasteSheet'), pasteBox: $('pasteBox'), pasteCancel: $('pasteCancel'),
};

let post = null;   // current thread (text)
let files = [];    // [{ name, blob }]
let urls = [];     // object URLs for the preview
let busy = false;
let awaiting = null; // free mode: null, 'new' or 'same' (a prompt was copied, waiting for the reply)

// ---------- state ----------

function setBusy(on, text) {
  busy = on;
  document.body.classList.toggle('loading', on);
  els.generate.classList.toggle('waiting', !!awaiting);
  els.generate.setAttribute('aria-label', on ? text : awaiting ? 'Paste reply' : 'Copy prompt');
  els.generate.disabled = on;
  els.save.disabled = on || !post;
  $('ears').disabled = on;
  els.clear.disabled = on || (!post && !awaiting);
}


function showError(msg) {
  els.error.textContent = msg || '';
  els.error.hidden = !msg;
  if (msg) els.hint.hidden = true;
}

function showHint(html) {
  els.hint.innerHTML = html || '';
  els.hint.hidden = !html;
  if (html) els.error.hidden = true;
}

async function show(newPost) {
  const blobs = await renderPost(newPost, slideStyle());
  post = newPost;
  localStorage.setItem('lastPost', JSON.stringify(post));
  urls.forEach(URL.revokeObjectURL);
  files = blobs.map((blob, i) => ({ name: String(i + 1).padStart(2, '0') + '.png', blob }));
  urls = blobs.map((b) => URL.createObjectURL(b));

  els.empty.hidden = true;
  els.track.innerHTML = urls
    .map((src, i) => `<img src="${src}" alt="Slide ${i + 1}" draggable="false">`)
    .join('');
  els.counter.hidden = false;
  const first = els.track.children[0];
  const ready = () => { layout(); els.track.scrollLeft = 0; updateCounter(); };
  first.complete ? ready() : first.addEventListener('load', ready, { once: true });

  const cap = buildCaption(post);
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
  }
}

// ---------- buttons ----------

let longPressed = false;
els.generate.onclick = () => {
  if (longPressed) { longPressed = false; return; }
  awaiting ? pasteReply() : copyPrompt('new');
};

// Hold the middle button to choose which Claude chat it opens (each phone keeps its own).
let pressTimer = 0;
els.generate.addEventListener('pointerdown', () => {
  longPressed = false;
  clearTimeout(pressTimer);
  pressTimer = setTimeout(() => {
    longPressed = true;
    const current = settings.chatUrl || DEFAULT_CHAT;
    const input = prompt('Claude chat link for this phone (open the chat on claude.ai in Safari and copy the address). Leave empty for the default chat.', current);
    if (input === null) return;
    const link = toChatLink(input);
    if (input.trim() && !link) return showError("That isn't a Claude chat link. It should look like claude.ai/chat/…");
    settings.chatUrl = link || '';
    showError('');
    showHint(link ? 'Chat link saved for this phone.' : 'Using the default chat.');
    setTimeout(() => { if (!awaiting) showHint(''); }, 2500);
  }, 650);
});
for (const t of ['pointerup', 'pointerleave', 'pointercancel']) els.generate.addEventListener(t, () => clearTimeout(pressTimer));
els.generate.addEventListener('contextmenu', (e) => e.preventDefault());
// Back to a blank start: no slides, no caption, no prompt waiting. Topic history stays.
els.clear.onclick = () => {
  if (busy) return;
  post = null;
  awaiting = null;
  files = [];
  urls.forEach(URL.revokeObjectURL);
  urls = [];
  localStorage.removeItem('lastPost');
  els.track.innerHTML = '';
  els.empty.hidden = false;
  els.counter.hidden = true;
  els.caption.hidden = true;
  showError('');
  showHint('');
  setBusy(false);
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// ---------- free mode: Claude chat ----------

// The REDDITRABBITHOLE chat on claude.ai, opened after Copy prompt unless Settings has another link.
const DEFAULT_CHAT = 'https://claude.ai/chat/2e3128e5-ba92-3a6a-a567-c654dd99a944';

// Accepts a claude.ai chat link or just its ID; returns a full link or '' if it isn't one.
function toChatLink(text) {
  const t = String(text || '').trim();
  const id = t.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  if (!id) return '';
  if (/claude\.ai\/project\//i.test(t)) return `https://claude.ai/project/${id[0]}`;
  return `https://claude.ai/chat/${id[0]}`;
}
const chatLink = () => toChatLink(settings.chatUrl) || DEFAULT_CHAT;

// Per-person install: open …/redditrabbithole/?chat=<claude chat ID> in Safari and Add to Home Screen.
// The Home Screen app keeps that address, so it opens that person's chat every time.
{
  const q = new URLSearchParams(location.search).get('chat');
  if (q && toChatLink(q)) settings.chatUrl = toChatLink(q);
}

async function copyPrompt(kind) {
  const prompt = kind === 'same' ? sameQuestionPrompt(post) : newThreadPrompt();
  // Copy synchronously first: once the chat opens, this page loses focus and iOS refuses a late copy.
  const copied = copySync(prompt) || (await copyText(prompt));
  if (!copied) return showError('Could not copy. Try again.');
  // Still inside the same tap, so Safari doesn't block it as a pop-up.
  openLink(chatLink());
  awaiting = kind;
  setBusy(false);
  showHint(
    'Prompt copied. Paste it into Claude, copy the whole reply, then come back and tap the paste button.<br>' +
      `<a href="${chatLink().replace(/"/g, '&quot;')}" target="_blank" rel="noopener">Open REDDITRABBITHOLE</a> · ` +
      
      '<button type="button" id="startOver">Start over</button>'
  );
  $('startOver').onclick = () => { awaiting = null; showHint(''); setBusy(false); };
}

function finishPaste(text) {
  const kind = awaiting;
  return run('Rendering…', async () => {
    const p = parsePasted(text, kind === 'same' ? post.question : null);
    awaiting = null;
    showHint('');
    return p;
  });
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
els.pasteCancel.onclick = closeSheets;

// Save to Photos through the iOS share sheet; zip as a fallback.
els.save.onclick = async () => {
  if (!files.length) return;
  const shareFiles = files.map((f) => new File([f.blob], f.name, { type: 'image/png' }));
  if (navigator.canShare && navigator.canShare({ files: shareFiles })) {
    try {
      await navigator.share({ files: shareFiles });
    } catch (err) {
      if (err.name !== 'AbortError') showError(err.message);
    }
  } else {
    downloadZip();
  }
};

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

for (const btn of document.querySelectorAll('[data-copy]')) {
  btn.onclick = async () => {
    const ok = await copyText(els[btn.dataset.copy].textContent);
    btn.textContent = ok ? 'Copied' : 'Select and copy';
    setTimeout(() => (btn.textContent = 'Copy'), 1600);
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
  els.counter.style.right = side + 12 + 'px';
}
window.addEventListener('resize', layout);

function updateCounter() {
  const imgs = els.track.children;
  if (!imgs.length) return;
  const mid = els.track.scrollLeft + els.track.clientWidth / 2;
  let idx = 0, best = Infinity;
  for (let i = 0; i < imgs.length; i++) {
    const c = imgs[i].offsetLeft + imgs[i].offsetWidth / 2;
    if (Math.abs(c - mid) < best) { best = Math.abs(c - mid); idx = i; }
  }
  els.counter.textContent = `${idx + 1} / ${imgs.length}`;
}
els.track.addEventListener('scroll', () => requestAnimationFrame(updateCounter), { passive: true });

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select')) return;
  const img = els.track.children[0];
  if (!img) return;
  const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (dir) els.track.scrollBy({ left: dir * (img.offsetWidth + 14), behavior: 'smooth' });
});

// ---------- slide style ----------

// Off by default; each phone remembers its own choice.
function slideStyle() {
  return localStorage.getItem('slideStyle') === 'rabbit' ? 'rabbit' : 'classic';
}
const showStyle = () => $('ears').setAttribute('aria-pressed', String(slideStyle() === 'rabbit'));
$('ears').onclick = () => {
  if (busy) return;
  localStorage.setItem('slideStyle', slideStyle() === 'rabbit' ? 'classic' : 'rabbit');
  showStyle();
  if (post) run('Rendering…', async () => post);
};
showStyle();

// ---------- posting times ----------

// Five daily slots in German time (Europe/Berlin), whatever time zone the phone is in.
const POST_TIMES = ['16:00', '19:00', '21:30', '00:30', '03:30'];
function berlinMinutes() {
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(new Date()).split(':').map(Number);
  return h * 60 + m;
}
function renderTimes() {
  const now = berlinMinutes();
  const mins = POST_TIMES.map((t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; });
  // Next slot: the first one later today, counting from 16:00 round to 03:30.
  let next = 0, best = Infinity;
  mins.forEach((m, i) => { const wait = (m - now + 1440) % 1440; if (wait < best) { best = wait; next = i; } });
  $('times').innerHTML = POST_TIMES.map((t, i) => `<span class="${i === next ? 'next' : ''}">${t}</span>`).join('');
}
renderTimes();
setInterval(renderTimes, 30000);
document.addEventListener('visibilitychange', () => !document.hidden && renderTimes());

// ---------- start ----------

setBusy(false);
window.appReady = true;
loadAssets().catch(() => {});
try {
  const last = JSON.parse(localStorage.getItem('lastPost'));
  if (last && last.question) run('Loading…', async () => normalise(last));
} catch {}

// Demo mode for checking the layout without an API key: open the page with #demo
if (location.hash === '#demo') {
  run('Loading…', async () => normalise(await (await fetch('lib/sample.json')).json()));
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
