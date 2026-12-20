import { settings, generatePost, regenerateText, buildDescription, normalise, clearHistory } from './lib/generate.js';
import { renderPost, loadAssets } from './lib/render.js';
import { makeZip } from './lib/zip.js';

const $ = (id) => document.getElementById(id);
const els = {
  track: $('track'), empty: $('empty'), counter: $('counter'),
  caption: $('caption'), desc: $('desc'), copy: $('copy'), zip: $('zip'), error: $('error'),
  generate: $('generate'), regen: $('regen'), rerender: $('rerender'), save: $('save'),
  openSettings: $('openSettings'), sheet: $('sheet'), scrim: $('scrim'),
  key: $('key'), model: $('model'), clearHistory: $('clearHistory'),
};
const label = els.generate.querySelector('.label');

let post = null;   // current thread (text)
let files = [];    // [{ name, blob }]
let urls = [];     // object URLs for the preview
let busy = false;

// ---------- state ----------

function setBusy(on, text) {
  busy = on;
  document.body.classList.toggle('loading', on);
  label.textContent = on ? text : 'Generate';
  els.generate.disabled = on;
  for (const b of [els.regen, els.rerender, els.save]) b.disabled = on || !post;
}

function showError(msg) {
  els.error.textContent = msg || '';
  els.error.hidden = !msg;
}

async function show(newPost) {
  const blobs = await renderPost(newPost);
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

  els.desc.textContent = buildDescription(post);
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

els.generate.onclick = () => {
  if (!settings.key) return openSettings();
  run('Generating…', generatePost);
};
els.regen.onclick = () => post && run('Rewriting…', () => regenerateText(post));
els.rerender.onclick = () => post && run('Rendering…', async () => post);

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
els.zip.onclick = downloadZip;

els.copy.onclick = async () => {
  const text = els.desc.textContent;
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
  els.copy.textContent = ok ? 'Copied' : 'Select and copy';
  setTimeout(() => (els.copy.textContent = 'Copy'), 1600);
};

// ---------- settings ----------

function openSettings() {
  els.key.value = settings.key;
  els.model.value = settings.model;
  els.scrim.hidden = false;
  els.sheet.hidden = false;
  window.lensAll && requestAnimationFrame(window.lensAll);
  if (!settings.key) setTimeout(() => els.key.focus(), 350);
}
function closeSettings() {
  els.scrim.hidden = true;
  els.sheet.hidden = true;
}
els.openSettings.onclick = openSettings;
els.scrim.onclick = closeSettings;
els.sheet.onsubmit = (e) => {
  e.preventDefault();
  settings.key = els.key.value;
  settings.model = els.model.value;
  closeSettings();
};
els.clearHistory.onclick = () => {
  clearHistory();
  els.clearHistory.textContent = 'Cleared';
  setTimeout(() => (els.clearHistory.textContent = 'Clear topic history'), 1400);
};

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

// ---------- start ----------

setBusy(false);
loadAssets().catch(() => {});
try {
  const last = JSON.parse(localStorage.getItem('lastPost'));
  if (last && last.question) run('Loading…', async () => normalise(last));
} catch {}
if (!settings.key) openSettings();

// Demo mode for checking the layout without an API key: open the page with #demo
if (location.hash === '#demo') {
  run('Loading…', async () => normalise(await (await fetch('lib/sample.json')).json()));
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
