// Apple's continuous corners ("squircle"): the bend starts 1.528665 radii before the corner instead of 1 and tightens
// gradually. These are the numbers UIKit draws its own rounded rectangles with. Circles and pills stay as they are, as in iOS.
const KINDS = '.menu-list, .opts, .caption, .s-card, .sheet, .sheet textarea, .slide, .p-tiles > div, .ask';
function outline(w, h, r) {
  r = Math.min(r, Math.min(w, h) / 2 / 1.528665);
  // One corner, seen from the top right one: x back from the right edge, y down from the top
  const C = [[1.528665, 0], [1.08849296, 0], [.86840694, 0], [.66993427, .06549600], [.63149399, .07491100], [.37282392, .16905899], [.16906013, .37282401], [.07491176, .63149399], [0, .86840701], [0, 1.08849299], [0, 1.528665]];
  const corner = (place, turned) => {
    const p = (turned ? [...C].reverse() : C).map(([x, y]) => place(x * r, y * r).map((v) => +v.toFixed(3)).join(' '));
    return turned ? `L${p[0]}C${p[1]} ${p[2]} ${p[3]}C${p[4]} ${p[5]} ${p[6]}L${p[7]}C${p[8]} ${p[9]} ${p[10]}` : `L${p[0]}C${p[1]} ${p[2]} ${p[3]}L${p[4]}C${p[5]} ${p[6]} ${p[7]}C${p[8]} ${p[9]} ${p[10]}`;
  };
  return ('M' + (corner((x, y) => [w - x, y]) + corner((x, y) => [w - x, h - y], true) + corner((x, y) => [x, h - y]) + corner((x, y) => [x, y], true)).slice(1) + 'Z');
}
function shape(el) {
  const w = el.offsetWidth, h = el.offsetHeight;
  if (!w || !h || el.dataset.squircle === `${w}x${h}`) return;
  el.dataset.squircle = `${w}x${h}`;
  const d = outline(w, h, parseFloat(getComputedStyle(el).borderTopLeftRadius));
  el.style.clipPath = `path("${d}")`;
  // The thin edge light follows the same line
  el.style.setProperty('--edge', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="${d}" fill="none" stroke="#000" stroke-width="2"/></svg>`)}")`);
}
const sizes = new ResizeObserver((all) => all.forEach((e) => shape(e.target)));
export const squircle = (root = document) => { for (const el of root.querySelectorAll(KINDS)) sizes.observe(el); };
squircle();
