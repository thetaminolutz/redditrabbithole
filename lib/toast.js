// A small glass bubble that drops from the top for a moment: done (or no connection).
const ICONS = {
  fresh: '<path d="M19 12a7 7 0 1 1-2.200-5.100M19 4v4h-4"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  save: '<path d="M12 4v11"/><path d="m7.500 10.500 4.500 4.500 4.500-4.500"/><path d="M5 19h14"/>',
  ad: '<path d="M12 7C10.3 5.7 7.8 5 4.2 5a.7.7 0 0 0-.7.7v11.6c0 .4.3.7.7.7 3.6 0 6.1.7 7.8 2 1.7-1.3 4.2-2 7.8-2a.7.7 0 0 0 .7-.7V5.7a.7.7 0 0 0-.7-.7C16.2 5 13.7 5.7 12 7ZM12 7v13"/>',
  offline: '<path d="M3.500 9.500a12.500 12.500 0 0 1 17 0M6.700 13a7.800 7.800 0 0 1 10.600 0M9.800 16.300a3.300 3.300 0 0 1 4.400 0M12 19.500h.01M4.500 4.500l15 15"/>',
};
const el = document.createElement('div');
el.className = 'toast glass';
el.setAttribute('role', 'status');
document.body.append(el);
let timer;
// The words are only read out, unless they are to be seen.
export function toast(kind, words, seen = false) {
  const icon = (d, name) => `<svg class="${name}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  clearTimeout(timer);
  el.innerHTML = (kind === 'offline' || kind === 'ad' ? '' : icon('<path d="m5 12.500 4.500 4.500L19 7.500"/>', 'yes')) + icon(ICONS[kind], '') + `<span class="${seen ? '' : 'unseen'}">${words}</span>`;
  el.classList.remove('on');
  el.offsetWidth;
  el.classList.add('on');
  timer = setTimeout(() => el.classList.remove('on'), seen ? 4500 : 1700);
}
