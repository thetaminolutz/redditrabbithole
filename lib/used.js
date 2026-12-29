// Shows what was switched on when the last prompt was copied: topic, how many, logo, book ad and when.
import { ICONS } from './toast.js?v=117';

const $ = (id) => document.getElementById(id);
const card = $('used'), button = $('usedButton'), back = $('usedBack');
const CLOCK = '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>';
const safe = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);
let used = null, open = false;
try { used = JSON.parse(localStorage.getItem('usedSettings')); } catch {}

// now: { topic, themes, what, count, logo, ad }
export function rememberUsed(now) {
  used = { ...now, at: Date.now() };
  localStorage.setItem('usedSettings', JSON.stringify(used));
  showUsed();
}
export function showUsed() {
  // Small phones have no room under the button: there it only opens from the top right
  const { classList } = document.body, waits = innerHeight >= 740 && classList.contains('home') && classList.contains('waiting');
  if (waits) open = false;
  button.hidden = !used || waits;
  button.setAttribute('aria-expanded', String(open));
  back.hidden = !open;
  card.hidden = !used || !(waits || open);
  if (card.hidden) return;
  const row = (icon, name, value, off, more) => `<div class="${off ? 'off' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${name}</span><b>${safe(value)}</b>${more ? `<small>${safe(more)}</small>` : ''}</div>`;
  const day = new Date(used.at), today = day.toDateString() === new Date().toDateString();
  const themes = used.themes.filter((t) => t !== used.topic).join(', ');
  card.innerHTML = row(ICONS.topic, 'Topic', used.topic, false, themes) +
    (used.what === 'video' ? row(ICONS.video, 'Video', '1 story video') : row(ICONS.queue, 'Queue', used.count > 1 ? `On, ${used.count} slideshows` : 'Off, 1 slideshow', used.count < 2)) +
    (used.what === 'video' ? '' : row(ICONS[used.logo || 'plain'], 'Logo', { rabbit: 'Rabbit', fox: 'Fox', plane: 'Plane' }[used.logo] || 'None', !used.logo) +
      row(ICONS.book, 'Book ad', used.ad ? 'On' : 'Off', !used.ad)) +
    row(CLOCK, 'Copied', (today ? '' : day.toLocaleDateString('de', { day: 'numeric', month: 'numeric' }) + ' ') + day.toLocaleTimeString('de', { hour: '2-digit', minute: '2-digit' }));
}
const toggle = (on) => { open = on; showUsed(); };
button.onclick = () => toggle(!open);
back.onclick = () => toggle(false);
addEventListener('keydown', (e) => e.key === 'Escape' && open && toggle(false));
