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
  const [avQ, avU] = await Promise.all([
    loadImage('assets/avatar_question.png'),
    loadImage('assets/avatar_user.png'),
  ]);
  assets = { avQ, avU };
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

// ---------- rabbit hole style: floating card, coloured light, rabbit ears ----------

const ORANGE = '#FF5F1F';

// Mixes a #RRGGBB colour toward white and returns it with an alpha.
function tint(hex, alpha, white = 0) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * white));
  return `rgba(${r},${g},${b},${alpha})`;
}

function linear(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, c] of stops) g.addColorStop(at, c);
  return g;
}

function ear(ctx, x, top, deg, colour) {
  ctx.save();
  ctx.translate(x + 26, top + 200);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.translate(-26, -200);
  ctx.shadowColor = tint(colour, 0.55);
  ctx.shadowBlur = 52;
  ctx.fillStyle = linear(ctx, 0, 230, [[0, '#FFFFFF'], [0.6, '#D9D4CA']]);
  roundRect(ctx, 0, 0, 52, 230, 26);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = colour;
  roundRect(ctx, 14, 26, 24, 200, 12);
  ctx.fill();
  ctx.restore();
}

function softPill(ctx, x, y, parts, colour, alignRight) {
  const PH = 68, PADX = 24, GAP = 13, S = 34;
  setFont(ctx, 500, 29);
  const widths = parts.map((p) => (p.icon ? S : ctx.measureText(p.text).width));
  const w = PADX * 2 + widths.reduce((a, b) => a + b, 0) + GAP * (parts.length - 1);
  if (alignRight) x -= w;
  ctx.fillStyle = 'rgba(255,255,255,.07)';
  roundRect(ctx, x, y, w, PH, PH / 2);
  ctx.fill();
  let cx = x + PADX;
  parts.forEach((p, i) => {
    if (p.icon) {
      if (p.solid) {
        ctx.save();
        ctx.translate(cx, y + (PH - S) / 2);
        ctx.scale(S / 24, S / 24);
        ctx.fillStyle = colour;
        ctx.fill(new Path2D(ICON[p.icon]));
        ctx.restore();
      }
      icon(ctx, p.icon, cx, y + (PH - S) / 2, S, p.solid ? colour : '#D9DBE0');
    } else {
      ctx.fillStyle = '#D9DBE0';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.text, cx, y + PH / 2 + 1);
    }
    cx += widths[i] + GAP;
  });
  return w;
}

function drawRabbit(ctx, s) {
  const M = 36, X = 80, RIGHT = 936, CW = W - M * 2, RAD = 44;
  const HEAD = 84, ROW = 68;
  const fixed = 44 + HEAD + 40 + 40 + ROW + 40;
  const style = s.question
    ? { weight: 700, size: 62, lineHeight: 1.2, color: '#FFFFFF', spacing: -1.4 }
    : { weight: 400, size: 43, lineHeight: 1.42, color: '#ECEDF0', spacing: -0.3 };
  const body = fitBlock(ctx, s.text, { ...style, x: X, width: RIGHT - X }, fixed, s.question ? 36 : 24, 1160);
  const h = fixed + body.height;
  const top = CARD_CENTER_Y - h / 2;
  const c = s.colour;

  ctx.fillStyle = '#050506';
  ctx.fillRect(0, 0, W, H);

  // light rising from behind the card
  ctx.save();
  ctx.translate(W / 2, top + 10);
  ctx.scale(1, 0.5);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 680);
  for (let i = 0; i <= 10; i++) glow.addColorStop(i / 10, tint(c, 0.27 * (1 - i / 10) ** 1.4));
  ctx.fillStyle = glow;
  ctx.fillRect(-W / 2, -700, W, 1400);
  ctx.restore();

  ear(ctx, 146, top - 118, -7, c);
  ear(ctx, 250, top - 118, 7, c);

  // card: coloured halo, drop shadow, surface, lit edge
  ctx.save();
  roundRect(ctx, M, top, CW, h, RAD);
  ctx.fillStyle = '#131418';
  ctx.shadowColor = tint(c, 0.17);
  ctx.shadowBlur = 90;
  ctx.shadowOffsetY = -10;
  ctx.fill();
  ctx.shadowColor = 'rgba(0,0,0,.75)';
  ctx.shadowBlur = 150;
  ctx.shadowOffsetY = 55;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = linear(ctx, top, top + h, [[0, '#202126'], [0.55, '#131418'], [1, '#101114']]);
  roundRect(ctx, M, top, CW, h, RAD);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = linear(ctx, top, top + h, [
    [0, tint(c, 0.95, 0.15)], [0.34, 'rgba(255,255,255,.14)'], [1, 'rgba(255,255,255,.06)'],
  ]);
  roundRect(ctx, M + 1, top + 1, CW - 2, h - 2, RAD - 1);
  ctx.stroke();

  // header: ringed avatar, name, slide counter
  const y0 = top + 44;
  avatar(ctx, s.question ? assets.avQ : assets.avU, X, y0, HEAD, s.question ? '#BFE3F7' : c, 0.94, 0.06);
  ctx.beginPath();
  ctx.arc(X + HEAD / 2, y0 + HEAD / 2, HEAD / 2 + 5.5, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = c;
  ctx.stroke();
  const tx = X + HEAD + 24;
  ctx.textBaseline = 'middle';
  setFont(ctx, 500, 27);
  const count = `${s.index}/${s.total}`;
  const cw = ctx.measureText(count).width + 40;
  ctx.fillStyle = 'rgba(255,255,255,.07)';
  roundRect(ctx, RIGHT - cw, y0 + HEAD / 2 - 26, cw, 52, 26);
  ctx.fill();
  ctx.fillStyle = '#B9BCC3';
  ctx.fillText(count, RIGHT - cw + 20, y0 + HEAD / 2 + 1);
  let nameSize = 35;
  do setFont(ctx, 700, nameSize, -0.4);
  while (ctx.measureText(s.name).width > RIGHT - cw - 20 - tx && --nameSize > 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(s.name, tx, y0 + HEAD / 2 - 19);
  setFont(ctx, 400, 28);
  ctx.fillStyle = '#8D9097';
  ctx.fillText(s.sub, tx, y0 + HEAD / 2 + 23);

  const by = y0 + HEAD + 40;
  body.draw(by);

  const ry = by + body.height + 40;
  const vw = softPill(ctx, X, ry, [{ icon: 'up', solid: true }, { text: String(s.upvotes) }, { icon: 'down' }], c);
  if (s.comments) softPill(ctx, X + vw + 16, ry, [{ icon: 'comment' }, { text: String(s.comments) }], c);
  softPill(ctx, RIGHT, ry, [{ icon: 'share' }, { text: 'Share' }], c, true);
}

const toBlob = (canvas) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image.'))), 'image/png')
  );

// Renders every slide; returns PNG blobs in posting order.
// style: 'classic' (flat card) or 'rabbit' (floating card with light and rabbit ears).
export async function renderPost(post, style = 'classic') {
  await loadAssets();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const colours = pickColours(post.answers.length);
  const blobs = [];

  const rabbit = style === 'rabbit';
  const total = post.answers.length + (post.followup ? 2 : 1);
  const question = (index, text, upvotes, comments) => rabbit
    ? drawRabbit(ctx, {
        question: true, colour: ORANGE, name: post.community, sub: `u/${post.poster} · ${post.age}`,
        index, total, text, upvotes, comments,
      })
    : drawQuestion(ctx, post, text, upvotes, comments);

  question(1, post.question, post.upvotes, post.comments);
  blobs.push(await toBlob(canvas));
  for (let i = 0; i < post.answers.length; i++) {
    const a = post.answers[i];
    if (rabbit) drawRabbit(ctx, { colour: colours[i], name: a.username, sub: a.age, index: i + 2, total, text: a.text, upvotes: a.upvotes });
    else drawAnswer(ctx, a, colours[i]);
    blobs.push(await toBlob(canvas));
  }
  if (post.followup) {
    question(total, post.followup, post.followupUpvotes, post.followupComments);
    blobs.push(await toBlob(canvas));
  }
  return blobs;
}
