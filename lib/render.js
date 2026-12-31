// Draws 1080x1920 slides on a canvas, in the browser. Laid out like the Reddit app.
import { drawCard, loadCardFonts, circleColours } from './card.js?v=121';
import { makeNames } from './names.js?v=121';
import { makeSky, planeFace } from './sky.js?v=121';

const W = 1080;
const H = 1920;
const PAD_R = 150; // right ~150px stays free for TikTok's buttons
const CARD_CENTER_Y = 880;
const MAX_CARD_H = 1120; // keeps the card clear of TikTok's caption
// On an iPhone this is Apple's own font, the one the Reddit app uses.
const FONT = '-apple-system, system-ui, Inter, sans-serif';

// ~12 soft colours for the commenter avatar circles.
const PALETTE = [
  '#F2A7B5', '#D3A6F2', '#9DB4F5', '#7FD3F0', '#2FD1B5', '#7ED957',
  '#C9E26B', '#F5D04A', '#F5A65B', '#F08A7E', '#B9A6E8', '#8FD8C2',
];

let assets = null;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load ' + src));
    img.src = src;
  });
}

// Loads the Inter font and both avatars once.
export async function loadAssets() {
  if (assets) return assets;
  const faces = [400, 500, 700].map((w) =>
    new FontFace('Inter', `url(fonts/inter-latin-${w}-normal.woff2)`, { weight: String(w) })
  );
  await Promise.all([loadCardFonts(), ...faces.map((f) => f.load().then(() => document.fonts.add(f)))]);
  const [avQ, avU, logo] = await Promise.all([
    loadImage('assets/avatar_question.png'),
    loadImage('assets/avatar_user.png'),
    loadImage('icons/icon-512.png?v=121'),
  ]);
  assets = { avQ, avU, logo };
  return assets;
}

export function pickColours(count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    let c;
    do c = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    while (c === out[i - 1]);
    out.push(c);
  }
  return out;
}

// ---------- text helpers ----------

function setFont(ctx, weight, size, spacing = 0) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
}

// Splits text into paragraphs and lines that fit maxWidth.
function wrap(ctx, text, maxWidth) {
  const paras = String(text || '').trim().split(/\n\s*\n/);
  return paras.map((para) => {
    const lines = [];
    for (const rawLine of para.split('\n')) {
      let line = '';
      for (const word of rawLine.split(/[^\S\u00A0]+/).filter(Boolean)) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width <= maxWidth) {
          line = test;
          continue;
        }
        if (line) lines.push(line);
        // A single word wider than the line: break it by characters.
        let rest = word;
        while (ctx.measureText(rest).width > maxWidth) {
          let i = rest.length;
          while (i > 1 && ctx.measureText(rest.slice(0, i)).width > maxWidth) i--;
          lines.push(rest.slice(0, i));
          rest = rest.slice(i);
        }
        line = rest;
      }
      lines.push(line);
    }
    return lines;
  });
}

// Lays out a text block; returns its height and a draw function.
function textBlock(ctx, text, { weight, size, lineHeight, color, spacing = 0, x, width }) {
  setFont(ctx, weight, size, spacing);
  const paras = wrap(ctx, text, width);
  const lh = size * lineHeight;
  const gap = size * 0.75;
  const height = paras.reduce((h, p) => h + p.length * lh, 0) + gap * (paras.length - 1);
  return {
    height,
    draw(y) {
      setFont(ctx, weight, size, spacing);
      ctx.fillStyle = color;
      ctx.textBaseline = 'middle';
      for (const p of paras) {
        for (const line of p) {
          ctx.fillText(line, x, y + lh / 2 + size * 0.04);
          y += lh;
        }
        y += gap;
      }
    },
  };
}

// Shrinks the font 2px at a time until the card fits the safe area.
function fitBlock(ctx, text, style, fixedHeight, minSize) {
  let size = style.size;
  let block = textBlock(ctx, text, style);
  while (fixedHeight + block.height > MAX_CARD_H && size > minSize) {
    size -= 2;
    block = textBlock(ctx, text, { ...style, size });
  }
  return block;
}

// ---------- drawing helpers ----------

function avatar(ctx, img, x, y, size, bg, imgScale, imgTop) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, size, size);
  const s = size * imgScale;
  ctx.drawImage(img, x + (size - s) / 2, y + size * imgTop, s, s);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------- the watermark: the logo's rabbit looking over the card ----------

const ORANGE = '#FF5F1F';
const CREAM = '#F4EFE6';
const INK = '#0B0B0C';

// Same shapes as icons/logo.svg (512 grid), where y = 366 is the edge the rabbit looks over.
function rabbit(ctx, cx, edgeY, drawCard) {
  const S = 0.68, EDGE = 366;
  const grid = (fn) => {
    ctx.save();
    ctx.translate(cx - 256 * S, edgeY - EDGE * S);
    ctx.scale(S, S);
    fn();
    ctx.restore();
  };
  const fillRound = (x, y, w, h, r, c) => {
    ctx.fillStyle = c;
    roundRect(ctx, x, y, w, h, r);
    ctx.fill();
  };
  const dot = (x, y, rx, ry, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  grid(() => {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(256 + side * 37, 300);
      ctx.rotate((side * 9 * Math.PI) / 180);
      fillRound(-25, -198, 50, 218, 25, CREAM);
      fillRound(-12, -173, 24, 148, 12, ORANGE);
      ctx.restore();
    }
    ctx.fillStyle = CREAM;
    ctx.fill(new Path2D('M166 440V354C166 298 206 268 256 268S346 298 346 354V440Z'));
    for (const x of [219, 293]) {
      dot(x, 335, 15, 19, INK);
      dot(x + 4.5, 327.4, 4.8, 4.8, CREAM);
    }
  });
  drawCard();
  // paws curl over the card's edge
  const paw = new Path2D('M-26 4C-26-14-15-23 0-23S26-14 26 4A9.5 10 0 0 1 8.5 11A9 9 0 0 1-8.5 11A9.5 10 0 0 1-26 4Z');
  const toes = new Path2D('M8.5 11Q9.5 5 7.5 0M-8.5 11Q-9.5 5-7.5 0');
  grid(() => {
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(256 + side * 98, EDGE + 2);
      ctx.rotate((-side * 9 * Math.PI) / 180);
      ctx.scale(1.15, 1.15);
      ctx.lineWidth = 11;
      ctx.stroke(paw);
      ctx.fillStyle = CREAM;
      ctx.fill(paw);
      ctx.lineWidth = 4;
      ctx.stroke(toes);
      ctx.restore();
    }
  });
}

// ---------- slides ----------

// Measured from Reddit's own App Store screenshots; colours are Reddit's dark theme.
const DARK = {
  background: '#0E1113', border: '#2A3236', strong: '#EEF1F3', text: '#B7CAD4', weak: '#8BA2AD', plain: '#DBE4E9',
};
const APP_ICON = {
  up: 'M12 2.8 20.4 11.5C21 12.2 20.6 13 19.8 13H15.4V19.4Q15.4 21.2 13.6 21.2H10.4Q8.6 21.2 8.6 19.4V13H4.2C3.4 13 3 12.2 3.6 11.5Z',
  down: 'M12 21.2 20.4 12.5C21 11.8 20.6 11 19.8 11H15.4V4.6Q15.4 2.8 13.6 2.8H10.4Q8.6 2.8 8.6 4.6V11H4.2C3.4 11 3 11.8 3.6 12.5Z',
  comment: 'M12.4 3.2a8.7 8.7 0 1 1-3.6 16.6c-1.7.7-3.7 1-5.8.9 1.2-1.1 1.9-2.4 2-4A8.7 8.7 0 0 1 12.4 3.2Z',
  award: 'M12 2.8a6.8 6.8 0 1 0 0 13.6 6.8 6.8 0 0 0 0-13.6ZM6.6 13.8 3.4 18.6l3.2.2 1.6 2.6 3.8-5 3.8 5 1.6-2.6 3.2-.2-3.2-4.8',
  reply: 'M9.2 3.4 2.8 9.7l6.4 6.3M3.2 9.7H13.4c4.8 0 7.8 2.7 7.8 7.2V20.6',
  share: 'M13.4 4 21.6 11.5 13.4 19V14.9C8.6 14.8 5.4 16.2 2.6 19.8 3.2 13.2 7 8.9 13.4 8.2Z',
};

function appIcon(ctx, name, x, cy, size, color) {
  ctx.save();
  ctx.translate(x, cy - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.1;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.stroke(new Path2D(APP_ICON[name]));
  ctx.restore();
}

function dots(ctx, x, cy, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + 4 + i * 12.5, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Reddit's default avatar: a one-colour figure without a face.
function defaultFigure(img, colour) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, 256, 256);
  g.fillStyle = '#fff';
  g.beginPath();
  g.ellipse(128, 136, 76, 41, 0, 0, Math.PI * 2);
  g.fill();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = colour;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#909090';
  g.fillRect(0, 0, 256, 256);
  // outlines in a dark shade of the colour, so they show on the dark background
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.28;
  g.fillStyle = colour;
  g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, 0, 0, 256, 256);
  return c;
}

// The figure stands in its circle and its head sticks out over the top, like in the app.
function appAvatar(ctx, img, x, y, d, fill) {
  const S = d * 1.2;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - d, y - d);
  ctx.lineTo(x + d * 2, y - d);
  ctx.lineTo(x + d * 2, y + d / 2);
  ctx.lineTo(x + d, y + d / 2);
  ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI);
  ctx.lineTo(x - d, y + d / 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(img, x + (d - S) / 2, y - d * 0.21, S, S);
  ctx.restore();
}

// Edge to edge like the Reddit app. s.logo: 'rabbit' looks over the top, 'plane' = the Readventure picture, '' = nothing.
// s.sky: Readventure's night sky around the card, s.n = slide number from 0.
function drawSlide(ctx, s) {
  const X = 44, RIGHT = W - PAD_R, D = s.question ? 82 : 72;
  const TOP = s.question ? 46 : 62, BOTTOM = s.question ? 40 : 36;
  const bodyGap = s.question ? 21 : 24;
  const rowGap = s.question ? 20 : 44;
  const row = s.question ? 78 : 40;
  const fixed = TOP + D + bodyGap + rowGap + row + BOTTOM;
  const style = s.question
    ? { weight: 600, size: 52, lineHeight: 1.16, color: DARK.strong }
    : { weight: 400, size: 40, lineHeight: 1.46, color: DARK.text };
  const body = fitBlock(ctx, s.text, { ...style, x: X, width: RIGHT - X }, fixed, s.question ? 34 : 24);
  const h = Math.round(fixed + body.height);
  const top = Math.round(CARD_CENTER_Y - h / 2);

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  s.sky?.behind(ctx, s.n, top, top + h);
  const drawCard = () => {
    ctx.fillStyle = DARK.background;
    ctx.fillRect(0, top, W, h);
    ctx.fillStyle = DARK.border;
    ctx.fillRect(0, top, W, 2);
    ctx.fillRect(0, top + h - 2, W, 2);
  };
  if (s.logo === 'rabbit') rabbit(ctx, 196, top, drawCard);
  else drawCard();
  s.sky?.inFront(ctx, s.n, top);

  ctx.textBaseline = 'middle';
  const y0 = top + TOP;
  const mid = y0 + D / 2;
  const tx = X + D + (s.question ? 16 : 25);
  let size = 33;
  do setFont(ctx, 600, size);
  while (ctx.measureText(s.name).width > RIGHT - 110 - tx && --size > 18);
  ctx.fillStyle = s.question ? DARK.strong : DARK.weak;
  ctx.fillText(s.name, tx, mid);
  let x = tx + ctx.measureText(s.name).width;

  const by = y0 + D + bodyGap;
  const ry = by + body.height + rowGap;
  const cy = ry + row / 2;

  if (s.question) {
    if (s.logo === 'rabbit') avatar(ctx, assets.logo, X, y0, D, '#17191D', 1.3, -0.17);
    else if (s.logo === 'plane') planeFace(ctx, X, y0, D);
    else avatar(ctx, assets.avQ, X, y0, D, '#BFE3F7', 0.92, 0.08);
    setFont(ctx, 400, 33);
    ctx.fillStyle = DARK.weak;
    ctx.fillText(s.age, x + 17, mid);
    dots(ctx, RIGHT - 34, mid, DARK.plain);
    body.draw(by);

    setFont(ctx, 600, 31);
    const oval = (left, width) => {
      ctx.lineWidth = 2;
      ctx.strokeStyle = DARK.border;
      roundRect(ctx, left + 1, ry + 1, width - 2, row - 2, row / 2 - 1);
      ctx.stroke();
      ctx.fillStyle = DARK.plain;
    };
    const vw = ctx.measureText(s.upvotes).width;
    const votes = 78 + vw + 114;
    oval(X, votes);
    appIcon(ctx, 'up', X + 27, cy, 38, DARK.plain);
    ctx.fillText(s.upvotes, X + 78, cy + 1);
    appIcon(ctx, 'down', X + votes - 65, cy, 38, DARK.plain);
    ctx.fillStyle = DARK.border;
    ctx.fillRect(X + 78 + vw + 25, cy - 19, 2, 38);
    const cx = X + votes + 16;
    oval(cx, 83 + ctx.measureText(s.comments).width + 34);
    appIcon(ctx, 'comment', cx + 28, cy, 39, DARK.plain);
    ctx.fillText(s.comments, cx + 83, cy + 1);
    oval(RIGHT - 108, 108);
    appIcon(ctx, 'share', RIGHT - 74, cy, 40, DARK.plain);
    oval(RIGHT - 232, 108);
    appIcon(ctx, 'award', RIGHT - 198, cy, 40, DARK.plain);
    return;
  }

  const seed = [...s.name].reduce((n, c) => n + c.charCodeAt(0), 0);
  if (seed % 3) {
    const g = ctx.createLinearGradient(0, y0, 0, y0 + D);
    g.addColorStop(0, '#1A2125');
    g.addColorStop(1, '#4A585F');
    appAvatar(ctx, defaultFigure(assets.avU, s.colour), X, y0, D, g);
  } else appAvatar(ctx, assets.avU, X, y0, D, s.colour);
  ctx.fillStyle = DARK.weak;
  ctx.beginPath();
  ctx.arc(x + 16, mid + 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
  setFont(ctx, 400, 33);
  ctx.fillText(s.age, x + 31, mid);
  body.draw(by);

  // •••  reply  award  up 1.7k down, from the right
  setFont(ctx, 600, 30);
  const count = String(s.upvotes);
  x = RIGHT - 40;
  appIcon(ctx, 'down', x, cy, 41, DARK.weak);
  x -= 25 + ctx.measureText(count).width;
  ctx.fillStyle = DARK.weak;
  ctx.fillText(count, x, cy + 1);
  appIcon(ctx, 'up', (x -= 64), cy, 41, DARK.weak);
  appIcon(ctx, 'award', (x -= 97), cy, 42, DARK.weak);
  appIcon(ctx, 'reply', (x -= 93), cy, 41, DARK.weak);
  dots(ctx, x - 90, cy, DARK.weak);
}

const toBlob = (canvas) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image.'))), 'image/png')
  );

// Renders every slide; returns PNG blobs in posting order.
// "Share your experience in the comments." -> "... in the comments and follow for daily slideshows 🐰"
// If it ends any other way, the call to follow becomes its own sentence. The emoji never wraps onto its own line.
function withFollow(text, emoji) {
  const t = text.trim(), call = `for daily slideshows\u00A0${emoji}`;
  if (/\bcomments\s*[.!]*$/i.test(t)) return t.replace(/\s*[.!]*$/, '') + ` and follow ${call}`;
  return `${/[.!?\u2026]["')\u201D]?$/.test(t) ? t : t + '.'} Follow ${call}`;
}

// The finished ad for the book (made once, with the book's own fonts).
async function bookAd() {
  const res = await fetch('assets/book-ad.png?v=121');
  if (!res.ok) throw new Error('Could not load the book ad.');
  return res.blob();
}

// post.ad: with the rabbit, the book ad comes after the third reply.
// Without a logo and with the fox, the slides are the cards from card.js.
// logo: 'rabbit' or 'plane' adds that one to every slide but the first, and its picture to the last one.
// The community is r/redditrabbithole with the rabbit and r/readventure with the airplane.
// With the airplane, every card is in the night sky, the first one without it.
// pause: waited for before every slide, so drawing ahead can make room for the finger
export async function renderPost(post, logo = '', pause = null) {
  await loadAssets();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const colours = pickColours(post.answers.length);
  const blobs = [];

  const isRabbit = logo === 'rabbit';
  const slides = 1 + post.answers.length + (post.followup ? 1 : 0);

  if (!logo || logo === 'fox') {
    // Rolled once, so the same post always has the same person asking.
    const said = [post.question, post.followup, ...post.answers.flatMap((a) => [a.text, a.username])].join(' ');
    post.asker ||= makeNames(1, said)[0];
    const asker = { name: post.asker, question: true }, circles = circleColours(slides);
    const cards = [{ ...asker, text: post.question }, ...post.answers.map((a) => ({ name: a.username, text: a.text }))];
    if (post.followup) cards.push({ ...asker, text: withFollow(post.followup, '🦊') });
    for (const [i, card] of cards.entries()) {
      await pause?.();
      drawCard(ctx, { ...card, colour: circles[card.question ? 0 : i], page: i + 1, pages: slides, logo, picture: assets.avQ });
      blobs.push(await toBlob(canvas));
    }
    return blobs;
  }

  const sky = logo === 'plane' ? makeSky(slides) : null;
  const question = (text, upvotes, comments, shown) =>
    drawSlide(ctx, { logo: shown, question: true, name: isRabbit ? 'r/redditrabbithole' : 'r/readventure', age: post.age, text, upvotes, comments, sky, n: blobs.length });

  await pause?.();
  question(post.question, post.upvotes, post.comments, ''); // the hook looks like any Reddit post
  blobs.push(await toBlob(canvas));
  for (let i = 0; i < post.answers.length; i++) {
    const a = post.answers[i];
    await pause?.();
    drawSlide(ctx, { logo, colour: colours[i], name: a.username, age: a.age, text: a.text, upvotes: a.upvotes, sky, n: blobs.length });
    blobs.push(await toBlob(canvas));
  }
  if (post.followup) {
    await pause?.();
    question(withFollow(post.followup, isRabbit ? '🐰' : '✈️'), post.followupUpvotes, post.followupComments, logo);
    blobs.push(await toBlob(canvas));
  }
  if (isRabbit && post.ad) blobs.splice(4, 0, await bookAd());
  return blobs;
}
