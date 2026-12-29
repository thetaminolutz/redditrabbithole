// A small glass bubble that drops from the top for a moment: done, on or off (or no connection).
export const ICONS = {
  fresh: '<path d="M19 12a7 7 0 1 1-2.200-5.100M19 4v4h-4"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  save: '<path d="M12 4v11"/><path d="m7.500 10.500 4.500 4.500 4.500-4.500"/><path d="M5 19h14"/>',
  ad: '<path d="M12 7C10.3 5.7 7.8 5 4.2 5a.7.7 0 0 0-.7.7v11.6c0 .4.3.7.7.7 3.6 0 6.1.7 7.8 2 1.7-1.3 4.2-2 7.8-2a.7.7 0 0 0 .7-.7V5.7a.7.7 0 0 0-.7-.7C16.2 5 13.7 5.7 12 7ZM12 7v13"/>',
  queue: '<rect x="4.2" y="4.2" width="15.6" height="4.4" rx="2.2"/><path d="M3.25 14.2h17.5M3.25 19.8h17.5"/>',
  video: '<rect x="5" y="3.2" width="14" height="17.6" rx="3.6"/><path d="M10.2 9.300v5.400a.6.6 0 0 0 .9.5l4.500-2.700a.6.6 0 0 0 0-1l-4.500-2.700a.6.6 0 0 0-.9.5Z"/>',
  rabbit: '<path d="M7.5 20 5.2 6.2a2.1 2.1 0 0 1 4.2-.6L11 20M16.5 20l2.3-13.8a2.1 2.1 0 0 0-4.2-.6L13 20"/>',
  fox: '<path d="M4.6 3.8 9.2 7.6h5.6l4.6-3.8.6 8.4L12 20.4 4 12.2ZM9 12.4h.01M15 12.4h.01"/>',
  plane: '<path d="M21 3 3.2 10.4l6 3.4ZM21 3 9.2 13.8l1 6.4 4.1-4.2 4 2.1Z"/>',
  plain: '<path d="M6.2 5.5h11.6a2.7 2.7 0 0 1 2.7 2.7v7.6a2.7 2.7 0 0 1-2.7 2.7H6.2a2.7 2.7 0 0 1-2.7-2.7V8.2a2.7 2.7 0 0 1 2.7-2.7ZM7.6 10.2h8.8M7.6 13.8h5.2"/>',
  topic: '<path d="M3.500 7h2.700c4.800 0 6.300 10 11.300 10h3M3.500 17h2.700c1.700 0 3-1.200 4-2.900M13.300 9.700C14.400 8.200 15.700 7 17.500 7h3M18 4.500 20.500 7 18 9.500M18 14.500l2.500 2.500-2.500 2.500"/>',
  key: '<circle cx="8.200" cy="15.800" r="4.200"/><path d="M11.200 12.800 19.500 4.500M15.500 8.500l3 3"/>',
  offline: '<path d="M3.500 9.500a12.500 12.500 0 0 1 17 0M6.700 13a7.800 7.800 0 0 1 10.600 0M9.800 16.300a3.300 3.300 0 0 1 4.400 0M12 19.500h.01M4.500 4.500l15 15"/>',
};
const el = document.createElement('div');
el.className = 'toast glass';
el.setAttribute('role', 'status');
document.body.append(el);
ICONS.book = ICONS.ad;
let timer, last = null;
// off: a cross instead of the check, for something that was switched off.
export function toast(kind, words, off = false) {
  last = { args: [kind, words, off], at: performance.now(), hidden: false };
  const icon = (d, name) => `<svg class="${name}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  clearTimeout(timer);
  el.innerHTML = (kind === 'offline' || kind === 'ad' ? '' : icon(off ? '<path d="M7 7l10 10M17 7 7 17"/>' : '<path d="m5 12.500 4.500 4.500L19 7.500"/>', off ? 'yes no' : 'yes')) + icon(ICONS[kind], off ? 'dim' : kind === 'queue' ? 'i-queue' : '') + `<span>${words}</span>`;
  el.classList.remove('on');
  el.offsetWidth;
  el.classList.add('on');
  timer = setTimeout(() => el.classList.remove('on'), kind === 'ad' ? 4500 : 1700);
}
// Copying the prompt opens the chat right away, which hides the app: then it is shown on the way back.
document.addEventListener('visibilitychange', () => {
  if (!last) return;
  if (document.hidden) last.hidden = performance.now() - last.at < 1500;
  else if (last.hidden) { const { args } = last; setTimeout(() => toast(...args), 350); last = null; }
});
