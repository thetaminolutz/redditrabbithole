// A curve over time with a dot that follows the finger. samples: [[time, value]]
export const W = 320, H = 130, TOP = 10, LOW = 112;
export function curve(svg, samples, { when, wash, guess = false }) {
  const t0 = samples[0][0], t1 = samples.at(-1)[0], values = samples.map((s) => s[1]);
  let low = Math.min(...values), high = Math.max(...values);
  if (high - low < 4) { low -= 2; high += 2; }
  const x = (t) => 6 + ((t - t0) / (t1 - t0 || 1)) * (W - 12);
  const y = (v) => LOW - ((v - low) / (high - low)) * (LOW - TOP);
  const points = samples.map((s) => ({ x: x(s[0]), y: y(s[1]) }));
  const path = (list) => list.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  const end = points.at(-1);
  // guess: nobody counted between the first two points, so that part is only dotted
  svg.innerHTML = `<defs><linearGradient id="${wash}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>` +
    `<path class="base" d="M6 ${LOW}H${W - 6}"/><path class="area" style="fill:url(#${wash})" d="${path(points)}L${end.x} ${LOW}L6 ${LOW}Z"/>` +
    (guess ? `<path class="line guess" d="${path(points.slice(0, 2))}"/>` : '') + `<path class="line" d="${path(points.slice(guess ? 1 : 0))}"/>` +
    `<text x="6" y="${H - 3}">${when(t0)}</text><text x="${W - 6}" y="${H - 3}" text-anchor="end">${when(t1)}</text>` +
    `<g class="dot"><path class="cross" d="M0 ${TOP - 6}V${LOW}"/><circle r="5"/></g>`;
  const dot = svg.querySelector('.dot');
  const mark = (i, cross) => {
    dot.classList.toggle('on', cross);
    dot.firstChild.setAttribute('transform', `translate(${points[i].x} 0)`);
    dot.lastChild.setAttribute('transform', `translate(${points[i].x} ${points[i].y})`);
  };
  mark(points.length - 1, false);
  return {
    rest: () => mark(points.length - 1, false),
    pick(clientX) {
      const box = svg.getBoundingClientRect(), at = ((clientX - box.left) / box.width) * W;
      const i = points.reduce((a, p, k) => (Math.abs(p.x - at) < Math.abs(points[a].x - at) ? k : a), 0);
      mark(i, true);
      return i;
    },
  };
}
