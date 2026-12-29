// The slides without a mascot and with the fox: name and page number above a rounded card. Measured from a screenshot, in 1080x1920.
import { foxFace } from './fox.js?v=122';

const W = 1080, H = 1920, CENTER = 890; // of the name and the card together
const LEFT = 67, RIGHT = 1013, X = 100, END = 980;
const WIDTH = 846; // of the text: ends where TikTok's buttons begin
const HEAD = 100; // from the top of the picture to the top of the card
const MAX = 1130; // the highest card that stays clear of TikTok's caption
const FONT = 'Selawik, "Segoe UI", system-ui, sans-serif';
const NAME = 'redditfox', HANDLE = 'the.reddit.fox';
const C = {
  page: '#070909', card: '#101818', edge: '#3E4C4F', line: '#353C3C', pill: '#1D2326', orange: '#FF4A0C',
  strong: '#F2F5F5', text: '#E9EDED', name: '#DDE2E2', weak: '#8B9394', icon: '#A9B1B2',
};
const CIRCLES = ['#FF7C33', '#78879A', '#4C9A8A', '#B0697F', '#5B83C4', '#C79A3B', '#8A74B8', '#6B9A5B', '#C4604F', '#4F93A8'];

export const loadCardFonts = () => Promise.all([300, 400, 600, 700].map((w) =>
  new FontFace('Selawik', `url(fonts/selawik-latin-${w}-normal.woff2)`, { weight: String(w) }).load().then((f) => document.fonts.add(f))));

export function circleColours(count) {
  const list = [];
  while (list.length < count) {
    const round = CIRCLES.filter((c) => c !== list.at(-1)).sort(() => Math.random() - 0.5);
    list.push(...round);
  }
  return list.slice(0, count).map((c, i, all) => (c === all[i - 1] ? CIRCLES.find((o) => o !== c && o !== all[i + 1]) : c));
}

const ICON = { // on a 24 grid
  up: 'M12 2.6 21.6 12.2H16V21.4H8V12.2H2.4Z',
  down: 'M12 21.4 21.6 11.8H16V2.6H8V11.8H2.4Z',
  reply: 'M5.4 4H18.6A3.4 3.4 0 0 1 22 7.4V13A3.4 3.4 0 0 1 18.6 16.4H9.6L5 20.4V16.4A3 3 0 0 1 2 13.4V7.4A3.4 3.4 0 0 1 5.4 4Z',
  share: 'M2 11.5V21.6H22V11.5M12 15.500V1.800M7.200 6.400 12 1.600 16.800 6.400',
};

// s: { text, question, name, colour, page, pages, logo ('fox' or ''), picture }
export function drawCard(ctx, s) {
  const font = (weight, size) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  };
  const box = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const write = (text, x, y, weight, size, colour) => {
    font(weight, size);
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
    return x + ctx.measureText(text).width;
  };
  const icon = (name, x, cy, size) => {
    ctx.save();
    ctx.translate(x, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = C.icon;
    ctx.lineWidth = 1.7;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.stroke(new Path2D(ICON[name]));
    ctx.restore();
  };
  const logo = (cx, cy, d, ring) => {
    const r = d / 2, inner = d - ring * 2, x = cx - inner / 2, y = cy - inner / 2;
    ctx.fillStyle = C.orange;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    if (s.logo === 'fox') return foxFace(ctx, x, y, inner, '#14181B');
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, inner / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#BFE3F7';
    ctx.fillRect(x, y, inner, inner);
    ctx.drawImage(s.picture, x + inner * 0.04, y + inner * 0.08, inner * 0.92, inner * 0.92);
    ctx.restore();
  };

  // The text, smaller if it doesn't fit. An empty line between paragraphs.
  const weight = s.question ? 700 : 400;
  let size = s.question ? 47.5 : 41, lines, lead;
  const lay = () => {
    font(weight, size);
    lead = size * (s.question ? 1.356 : 1.383);
    lines = []; // [text, distance to the line above]
    for (const para of s.text.trim().split(/\n\s*\n/)) {
      let far = lines.length ? lead * 1.5 : 0;
      for (const raw of para.split('\n')) {
        let line = '';
        const push = () => { lines.push([line, far]); far = lead; };
        for (const word of raw.split(/[^\S\u00A0]+/).filter(Boolean)) {
          const next = line ? line + ' ' + word : word;
          if (line && ctx.measureText(next).width > WIDTH) { push(); line = word; } else line = next;
        }
        push();
      }
    }
    return lines.reduce((sum, l) => sum + l[1], 0);
  };
  let tall = lay();
  while (tall + 303 > MAX && size > 22) { size -= 1; tall = lay(); }
  const first = s.question ? 182 : 178, line2 = first + tall + 44, h = line2 + 83;
  const top = Math.round(CENTER - (HEAD + h) / 2 + HEAD);

  ctx.fillStyle = C.page;
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // above the card
  logo(103, top - 63, 73, 4);
  write('r/' + NAME, 157, top - 67, 700, 38.5, C.strong);
  write('@' + HANDLE, 158, top - 37, 400, 23, C.weak);
  ctx.fillStyle = C.pill;
  box(RIGHT - 87, top - 84, 87, 42, 21);
  ctx.fill();
  ctx.textAlign = 'center';
  write(`${s.page}/${s.pages}`, RIGHT - 43.5, top - 55.5, 700, 22.5, '#A6AEB0');
  ctx.textAlign = 'left';

  // the card
  box(LEFT + 1, top + 1, RIGHT - LEFT - 2, h - 2, 27);
  ctx.fillStyle = C.card;
  ctx.fill();
  ctx.strokeStyle = C.edge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = s.colour;
  ctx.beginPath();
  ctx.arc(123.5, top + 51.5, 23.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  write((s.name.match(/[a-z0-9]/i)?.[0] || 'R').toUpperCase(), 123.5, top + 59.5, 700, 22, '#F4F4F2');
  ctx.textAlign = 'left';
  const x = write('u/' + s.name, 162.5, top + 60, 700, 24.5, C.name);
  ctx.fillStyle = C.weak;
  ctx.beginPath();
  ctx.arc(x + 19, top + 53, 3.2, 0, Math.PI * 2);
  ctx.fill();
  write('r/' + NAME, x + 38, top + 60, 400, 24.5, C.weak);
  ctx.fillStyle = C.line;
  ctx.fillRect(X, top + 102, END - X, 2);

  let y = top + first;
  for (const [text, far] of lines) write(text, X + 1, (y += far), weight, size, s.question ? C.strong : C.text);

  // below the text
  ctx.fillStyle = C.line;
  ctx.fillRect(X, top + line2, END - X, 2);
  const cy = top + line2 + 43;
  icon('up', 98, cy, 30);
  icon('down', 140, cy, 30);
  icon('reply', 207, cy, 28);
  write('Reply', 244.5, cy + 8, 600, 24, C.icon);
  icon('share', 820, cy - 1, 29);
  write('Share', 859, cy + 8, 600, 24, C.icon);
  ctx.fillStyle = C.icon;
  for (const d of [952.5, 963.5, 974.5]) {
    ctx.beginPath();
    ctx.arc(d, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // the name in the middle
  font(700, 22.5);
  const wide = Math.max(200, ctx.measureText(HANDLE).width + 66), px = 540 - wide / 2;
  box(px + 1.25, cy - 20.5, wide - 2.5, 41, 20.5);
  ctx.fillStyle = C.pill;
  ctx.fill();
  ctx.strokeStyle = C.orange;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  logo(px + 21.5, cy, 31, 1.5);
  write(HANDLE, px + 48, cy + 7.5, 700, 22.5, C.strong);
}
