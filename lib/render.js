// Draws 1080x1920 slides on a canvas, in the browser. Same layout as the examples.
const W = 1080;
const H = 1920;
const PAD_L = 38;
const PAD_R = 150; // right ~150px stays free for TikTok's buttons
const PAD_T = 46;
const PAD_B = 40;
const CONTENT_W = W - PAD_L - PAD_R;
const CARD_CENTER_Y = 880;
const SAFE_TOP = 230;
const SAFE_BOTTOM = H - 420; // bottom ~420px stays free for TikTok's caption
const MAX_CARD_H = 2 * Math.min(CARD_CENTER_Y - SAFE_TOP, SAFE_BOTTOM - CARD_CENTER_Y);
const FONT = 'Inter, -apple-system, "Segoe UI", Roboto, sans-serif';
// On an iPhone this is Apple's own font, the one the Reddit app uses.
const SYSTEM_FONT = '-apple-system, system-ui, Inter, sans-serif';
let fontFamily = FONT;

// ~12 soft colours for the commenter avatar circles.
const PALETTE = [
  '#F2A7B5', '#D3A6F2', '#9DB4F5', '#7FD3F0', '#2FD1B5', '#7ED957',
  '#C9E26B', '#F5D04A', '#F5A65B', '#F08A7E', '#B9A6E8', '#8FD8C2',
];

// Outline icons on a 24x24 grid.
const ICON = {
  up: 'M12 3.5 4 12.5h4.6V20.5h6.8V12.5H20Z',
  down: 'M12 20.5 4 11.5h4.6V3.5h6.8v8H20Z',
  comment: 'M12 3.8c4.8 0 8.4 3.3 8.4 7.6s-3.6 7.6-8.4 7.6c-1.2 0-2.4-.2-3.4-.6L4 20l1.2-4.1C4.2 14.6 3.6 13 3.6 11.4 3.6 7.1 7.2 3.8 12 3.8Z',
  reply: 'M9.5 5 3.8 10.6l5.7 5.6M4.2 10.6H14c3.8 0 6.2 2.2 6.2 5.6v3',
  share: 'M14 5.5V9C7.5 9.5 4.5 13.5 4 19c2.2-3.2 5.2-4.6 10-4.6V18l6.5-6.3Z',
};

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
  await Promise.all(faces.map((f) => f.load().then(() => document.fonts.add(f))));
  const [avQ, avU, logo] = await Promise.all([
    loadImage('assets/avatar_question.png'),
    loadImage('assets/avatar_user.png'),
    loadImage('icons/icon-512.png?v=6'),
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
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
}

// Splits text into paragraphs and lines that fit maxWidth.
function wrap(ctx, text, maxWidth) {
  const paras = String(text || '').trim().split(/\n\s*\n/);
  return paras.map((para) => {
    const lines = [];
    for (const rawLine of para.split('\n')) {
      let line = '';
      for (const word of rawLine.split(/\s+/).filter(Boolean)) {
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
function textBlock(ctx, text, { weight, size, lineHeight, color, spacing = 0, x = PAD_L, width = CONTENT_W }) {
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
function fitBlock(ctx, text, style, fixedHeight, minSize, maxHeight = MAX_CARD_H) {
  let size = style.size;
  let block = textBlock(ctx, text, style);
  while (fixedHeight + block.height > maxHeight && size > minSize) {
    size -= 2;
    block = textBlock(ctx, text, { ...style, size });
  }
  return block;
}

// ---------- drawing helpers ----------

function icon(ctx, name, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(ICON[name]));
  ctx.restore();
}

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

// A rounded outlined pill made of icons, text and separators.
function pill(ctx, x, y, parts) {
  const H_ = 76, PADX = 26, GAP = 14, ICON_S = 36;
  setFont(ctx, 400, 31);
  const widths = parts.map((p) => (p.icon ? ICON_S : p.sep ? 2 : ctx.measureText(p.text).width));
  const w = PADX * 2 + widths.reduce((a, b) => a + b, 0) + GAP * (parts.length - 1);
  return {
    width: w,
    draw(px = x) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#343536';
      roundRect(ctx, px + 1, y + 1, w - 2, H_ - 2, (H_ - 2) / 2);
      ctx.stroke();
      let cx = px + PADX;
      parts.forEach((p, i) => {
        if (p.icon) icon(ctx, p.icon, cx, y + (H_ - ICON_S) / 2, ICON_S, '#D7DADC');
        else if (p.sep) {
          ctx.fillStyle = '#343536';
          ctx.fillRect(cx, y + (H_ - 36) / 2, 2, 36);
        } else {
          setFont(ctx, 400, 31);
          ctx.fillStyle = '#D7DADC';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.text, cx, y + H_ / 2 + 1);
        }
        cx += widths[i] + GAP;
      });
    },
  };
}

function card(ctx, height) {
  const top = Math.max(SAFE_TOP, CARD_CENTER_Y - height / 2);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1A1A1B';
  ctx.fillRect(0, top, W, height);
  return top;
}

// ---------- slides ----------

function drawQuestion(ctx, post, text, upvotes, comments) {
  const HEAD = 78, BODY_GAP = 30, ROW_GAP = 40, ROW_H = 76;
  const fixed = PAD_T + HEAD + BODY_GAP + ROW_GAP + ROW_H + PAD_B;
  const body = fitBlock(ctx, text, { weight: 700, size: 56, lineHeight: 1.24, color: '#F2F3F5', spacing: -0.4 }, fixed, 34);
  const top = card(ctx, fixed + body.height);

  // avatar + community / poster
  const y0 = top + PAD_T;
  avatar(ctx, assets.avQ, PAD_L, y0, HEAD, '#BFE3F7', 0.92, 0.08);
  const tx = PAD_L + HEAD + 22;
  ctx.textBaseline = 'middle';
  setFont(ctx, 500, 30);
  ctx.fillStyle = '#D7DADC';
  ctx.fillText(post.community, tx, y0 + HEAD / 2 - 19);
  const user = `u/${post.poster}`;
  ctx.fillStyle = '#6C8BD9';
  ctx.fillText(user, tx, y0 + HEAD / 2 + 20);
  const ux = tx + ctx.measureText(user).width;
  setFont(ctx, 400, 30);
  ctx.fillStyle = '#818384';
  ctx.fillText(` · ${post.age}`, ux + 4, y0 + HEAD / 2 + 20);

  // question
  const by = y0 + HEAD + BODY_GAP;
  body.draw(by);

  // votes / comments / share row
  const ry = by + body.height + ROW_GAP;
  const votes = pill(ctx, PAD_L, ry, [{ icon: 'up' }, { text: upvotes }, { sep: true }, { icon: 'down' }]);
  votes.draw();
  const com = pill(ctx, PAD_L + votes.width + 20, ry, [{ icon: 'comment' }, { text: comments }]);
  com.draw();
  const share = pill(ctx, 0, ry, [{ icon: 'share' }, { text: 'Share' }]);
  share.draw(W - PAD_R - share.width);
}

function drawAnswer(ctx, a, colour) {
  const HEAD = 84, BODY_GAP = 24, FOOT_GAP = 26, FOOT_H = 40;
  const fixed = PAD_T + HEAD + BODY_GAP + FOOT_GAP + FOOT_H + PAD_B;
  const body = fitBlock(ctx, a.text, { weight: 400, size: 40, lineHeight: 1.3, color: '#E4E6E8' }, fixed, 24);
  const top = card(ctx, fixed + body.height);

  const y0 = top + PAD_T;
  avatar(ctx, assets.avU, PAD_L, y0, HEAD, colour, 0.94, 0.06);
  const tx = PAD_L + HEAD + 22;
  ctx.textBaseline = 'middle';
  setFont(ctx, 500, 31);
  ctx.fillStyle = '#A8AAAB';
  ctx.fillText(a.username, tx, y0 + HEAD / 2 + 1);
  const nx = tx + ctx.measureText(a.username).width;
  ctx.fillStyle = '#818384';
  ctx.fillText(` · ${a.age}`, nx + 4, y0 + HEAD / 2 + 1);

  const by = y0 + HEAD + BODY_GAP;
  body.draw(by);

  // "•••"  ⇧ 37.2k  at the bottom right of the text area
  const fy = by + body.height + FOOT_GAP + FOOT_H / 2;
  setFont(ctx, 400, 30);
  const count = String(a.upvotes);
  const cw = ctx.measureText(count).width;
  let x = W - PAD_R - cw;
  ctx.fillStyle = '#818384';
  ctx.fillText(count, x, fy + 1);
  x -= 12 + 34;
  icon(ctx, 'up', x, fy - 17, 34, '#818384');
  x -= 30;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) ctx.arc(x - 5 - i * 16, fy, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- rabbit hole style: Reddit app look with the logo's rabbit peeking over it ----------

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

// Reddit's default avatar: the same figure, tinted in a darker shade of its circle.
function tinted(img, colour) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, 256, 256);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = colour;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#B4B4B4';
  g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, 0, 0, 256, 256);
  return c;
}

// Edge to edge like the Reddit app, with the rabbit looking over the top.
function drawRabbit(ctx, s) {
  const X = 40, RIGHT = W - PAD_R, HEAD = s.question ? 76 : 84;
  const TOP = s.question ? 46 : 42, BOTTOM = s.question ? 44 : 36;
  const bodyGap = s.question ? 34 : 28;
  const rowGap = s.question ? 42 : 26;
  const row = s.question ? 76 : 40;
  const fixed = TOP + HEAD + bodyGap + rowGap + row + BOTTOM;
  const style = s.question
    ? { weight: 600, size: 53, lineHeight: 1.22, color: '#F2F2F3' }
    : { weight: 400, size: 40, lineHeight: 1.29, color: '#E6E6E8' };
  const body = fitBlock(ctx, s.text, { ...style, x: X, width: RIGHT - X }, fixed, s.question ? 34 : 24, 1120);
  const h = Math.round(fixed + body.height);
  const top = Math.round(CARD_CENTER_Y - h / 2);

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  rabbit(ctx, 196, top, () => {
    ctx.fillStyle = '#121213';
    ctx.fillRect(0, top, W, h);
    ctx.fillStyle = '#262728';
    ctx.fillRect(0, top, W, 2);
    ctx.fillRect(0, top + h - 2, W, 2);
  });

  ctx.textBaseline = 'middle';
  const y0 = top + TOP;
  const mid = y0 + HEAD / 2;
  const tx = X + HEAD + 24;
  const GREY = '#8A8A8D';
  const withAge = (name, x, y, colour) => {
    ctx.fillStyle = colour;
    ctx.fillText(name, x, y);
    x += ctx.measureText(name).width;
    ctx.fillStyle = GREY;
    ctx.beginPath();
    ctx.arc(x + 17, y + 1, 3, 0, Math.PI * 2);
    ctx.fill();
    setFont(ctx, 400, 32);
    ctx.fillText(s.age, x + 34, y);
  };

  if (s.question) {
    avatar(ctx, assets.logo, X, y0, HEAD, '#17191D', 1.3, -0.17);
    setFont(ctx, 500, 32);
    ctx.fillStyle = '#D9D9DB';
    ctx.fillText(s.name, tx, mid - 21);
    setFont(ctx, 400, 32);
    withAge(s.poster, tx, mid + 22, '#5B7FC4');
  } else {
    const seed = [...s.name].reduce((n, c) => n + c.charCodeAt(0), 0);
    avatar(ctx, seed % 3 ? tinted(assets.avU, s.colour) : assets.avU, X, y0, HEAD, s.colour, 0.94, 0.06);
    let size = 33;
    do setFont(ctx, 500, size);
    while (ctx.measureText(s.name).width > RIGHT - 100 - tx && --size > 18);
    withAge(s.name, tx, mid, '#A3A3A7');
  }

  const by = y0 + HEAD + bodyGap;
  body.draw(by);
  const ry = by + body.height + rowGap;

  if (s.question) {
    const votes = pill(ctx, X, ry, [{ icon: 'up' }, { text: s.upvotes }, { sep: true }, { icon: 'down' }]);
    votes.draw();
    pill(ctx, X + votes.width + 18, ry, [{ icon: 'comment' }, { text: s.comments }]).draw();
    const share = pill(ctx, 0, ry, [{ icon: 'share' }, { text: 'Share' }]);
    share.draw(RIGHT - share.width);
    return;
  }

  // •••   Reply   up 1.7k down, from the right
  const cy = ry + row / 2;
  setFont(ctx, 400, 32);
  let x = RIGHT - 38;
  const back = (w) => (x -= w);
  icon(ctx, 'down', x, cy - 19, 38, GREY);
  ctx.fillStyle = GREY;
  const count = String(s.upvotes);
  ctx.fillText(count, back(22 + ctx.measureText(count).width), cy + 1);
  icon(ctx, 'up', back(20 + 38), cy - 19, 38, GREY);
  ctx.fillText('Reply', back(44 + ctx.measureText('Reply').width), cy + 1);
  icon(ctx, 'reply', back(12 + 38), cy - 19, 38, GREY);
  back(48);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x - i * 13, cy + 1, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

const toBlob = (canvas) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image.'))), 'image/png')
  );

// Renders every slide; returns PNG blobs in posting order.
// style: 'classic' (flat card) or 'rabbit' (plain card with the logo's rabbit peeking over it).
export async function renderPost(post, style = 'classic') {
  await loadAssets();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const colours = pickColours(post.answers.length);
  const blobs = [];

  const peek = style === 'rabbit';
  fontFamily = peek ? SYSTEM_FONT : FONT;
  const question = (text, upvotes, comments) => peek
    ? drawRabbit(ctx, { question: true, name: `r/${post.community}`, poster: `u/${post.poster}`, age: post.age, text, upvotes, comments })
    : drawQuestion(ctx, post, text, upvotes, comments);

  question(post.question, post.upvotes, post.comments);
  blobs.push(await toBlob(canvas));
  for (let i = 0; i < post.answers.length; i++) {
    const a = post.answers[i];
    if (peek) drawRabbit(ctx, { colour: colours[i], name: a.username, age: a.age, text: a.text, upvotes: a.upvotes });
    else drawAnswer(ctx, a, colours[i]);
    blobs.push(await toBlob(canvas));
  }
  if (post.followup) {
    question(post.followup, post.followupUpvotes, post.followupComments);
    blobs.push(await toBlob(canvas));
  }
  return blobs;
}
