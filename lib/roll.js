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
