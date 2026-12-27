// Numbers whose digits roll to the new value, like the counters in Apple's apps.
const STRIP = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9';
const cell = (c) => {
  const span = document.createElement('span'), digit = /\d/.test(c);
  span.className = digit ? 'digit' : 'sign';
  span.innerHTML = digit ? `0<i>${STRIP}</i>` : '';
  return span;
};
// still: jump there, e.g. while a finger slides along a curve
export function roll(el, text, still = false) {
  el.classList.add('roll');
  el.classList.toggle('still', still);
  if (el.dataset.roll === text) return;
  el.dataset.roll = text;
  el.setAttribute('role', 'text');
  el.setAttribute('aria-label', text);
  const chars = [...text];
  // Matched from the right, so ones stay ones when a number gets longer
  while (el.children.length > chars.length) el.firstChild.remove();
  while (el.children.length < chars.length) el.prepend(cell(chars[chars.length - 1 - el.children.length]));
  chars.forEach((c, i) => {
    if (/\d/.test(c) !== (el.children[i].className === 'digit')) el.children[i].replaceWith(cell(c));
    if (!/\d/.test(c)) el.children[i].textContent = c;
  });
  el.offsetWidth; // new digits start at 0
  chars.forEach((c, i) => {
    el.children[i].style.setProperty('--wait', `${(chars.length - 1 - i) * 45}ms`);
    if (/\d/.test(c)) el.children[i].style.setProperty('--to', c);
  });
}
// The next number rolls up from zero.
export const unroll = (el) => { el.replaceChildren(); delete el.dataset.roll; };

// Keeps a big number and the small text next to it on one line: the big one gets a little smaller when there is no room.
export function fit(row) {
  const big = row.querySelector('b');
  big.style.fontSize = '';
  if (!row.clientWidth) return;
  const zoom = row.getBoundingClientRect().width / row.offsetWidth || 1, width = (el) => el.getBoundingClientRect().width / zoom; // it may still be growing
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0, kids = [...row.children].filter(width);
  const wide = width(big), rest = kids.reduce((sum, el) => sum + (el === big ? 0 : width(el)), gap * (kids.length - 1));
  const room = row.clientWidth - rest;
  if (wide > room) big.style.fontSize = `${Math.max(22, Math.floor((parseFloat(getComputedStyle(big).fontSize) * room / wide) * 2) / 2)}px`;
}
