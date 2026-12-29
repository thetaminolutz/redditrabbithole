// Shows what was switched on for the copied prompt while it waits for its reply: topic, how many, logo, book ad and when.
import { ICONS } from './toast.js?v=121';

const $ = (id) => document.getElementById(id);
const card = $('used');
const CLOCK = '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>';
const safe = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);
let used = null;
try { used = JSON.parse(localStorage.getItem('usedSettings')); } catch {}

// now: { topic, themes, what, count, logo, ad }
export function rememberUsed(now) {
  used = { ...now, at: Date.now() };
  localStorage.setItem('usedSettings', JSON.stringify(used));
  showUsed();
}
export function showUsed() {
  const { classList } = document.body;
  card.hidden = !used || !(classList.contains('home') && classList.contains('waiting'));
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
