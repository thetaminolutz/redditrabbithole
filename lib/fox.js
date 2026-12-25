// The reddifox logo's fox, drawn with shapes. standingFox() puts him on a card, foxFace() is his logo.

const ORANGE = '#FF4D0A', SHADE = '#D93400', FAR = '#A02703', WHITE = '#FFFFFF', GREY = '#DCDDE0', INK = '#101114';
const TAU = Math.PI * 2;

// Body from the side: paws at y = 0, looking right. FACE to EYE are the right half of the face from the front.
const BODY = new Path2D('M80-134C60-124 44-112 14-110C-20-108-46-118-70-110C-90-102-94-84-82-70C-60-62-30-70 0-64C24-58 50-54 70-58C92-64 104-82 116-104Z');
const BIB = new Path2D('M118-106C116-84 104-66 80-55C76-62 77-66 79-71C70-66 64-64 56-64C64-76 78-92 92-112Z');
const BELLY = new Path2D('M-78-66C-50-60-26-68 0-62C24-57 48-54 70-58L72-68C40-66 0-78-78-74Z');
const FACE = new Path2D('M0 -72C10 -73 20 -76 28 -82C38 -106 54 -126 76 -138C84 -112 84 -86 78 -62C86 -46 92 -28 104 -12C98 -12 94 -12 90 -13C94 -3 96 5 101 13C94 12 89 10 84 8C85 17 85 24 88 32C80 29 74 26 69 22C56 34 40 44 27 58C18 68 9 73 0 74Z');
const CHEEK = new Path2D('M0 50C12 46 18 34 26 22C36 8 50 -2 66 -4C64 2 63 5 60 9C70 4 80 -4 90 -13C94 -3 96 5 101 13C94 12 89 10 84 8C85 17 85 24 88 32C80 29 74 26 69 22C56 34 40 44 27 58C18 68 9 73 0 74Z');
const JAW = new Path2D('M0 74C9 73 18 68 27 58C40 44 56 34 69 22C74 26 80 29 88 32C85 24 85 17 84 8C74 16 60 22 46 32C32 42 20 58 0 62Z');
const EAR = new Path2D('M42 -76C46 -94 56 -108 69 -119C72 -100 71 -84 66 -68C58 -74 50 -77 42 -76Z');
const EYE = new Path2D('M21 -7C28 -21 46 -26 60 -14C52 -3 34 0 21 -7Z');
const NOSE = new Path2D('M-13 46C-6 42 6 42 13 46C11 54 5 59 0 61C-5 59-11 54-13 46Z');

// A leg: circles [x, y, radius] joined into one tapered shape.
function limb(ctx, points, colour) {
  ctx.fillStyle = colour;
  points.forEach(([x, y, r], i) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    if (!i) return;
    const [a, b, q] = points[i - 1];
    const n = Math.atan2(y - b, x - a) + Math.PI / 2, cx = Math.cos(n), cy = Math.sin(n);
    ctx.beginPath();
    ctx.moveTo(a + cx * q, b + cy * q);
    ctx.lineTo(x + cx * r, y + cy * r);
    ctx.lineTo(x - cx * r, y - cy * r);
    ctx.lineTo(a - cx * q, b - cy * q);
    ctx.fill();
  });
}
const hind = (x) => [[x, -90, 21], [x + 11, -69, 17], [x + 17, -52, 11.5], [x - 2, -39, 6.8], [x - 13, -31, 5.6], [x - 4, -5, 5], [x + 7, -4, 4.2]];
const fore = (x) => [[x, -86, 16], [x - 5, -56, 9], [x - 1, -38, 6.6], [x, -24, 5.4], [x + 1, -5, 5], [x + 10, -4, 4.2]];

function tail(ctx) {
  const shape = new Path2D('M-70 -110C-92 -112 -106 -98 -124 -86C-150 -70 -176 -84 -194 -116C-212 -92 -210 -56 -184 -42C-150 -26 -112 -44 -76 -78Z');
  ctx.fillStyle = ORANGE;
  ctx.fill(shape);
  ctx.save();
  ctx.clip(shape);
  ctx.fillStyle = SHADE;
  ctx.fill(new Path2D('M-72 -88C-104 -70 -128 -56 -156 -58L-150 0H-60Z'));
  ctx.fillStyle = WHITE;
  ctx.fill(new Path2D('M-160 -90C-158 -80 -159 -74 -164 -67C-158 -67 -154 -68 -149 -71C-150 -62 -153 -56 -158 -50C-153 -50 -149 -51 -145 -53C-146 -44 -149 -38 -154 -32L-154 0H-230V-130H-160Z'));
  ctx.fillStyle = GREY;
  ctx.fill(new Path2D('M-158 -50C-153 -50 -149 -51 -145 -53C-146 -44 -149 -38 -154 -32L-154 0H-230L-204 -76C-192 -58 -176 -50 -158 -50Z'));
  ctx.restore();
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke(shape);
}

// His face, 212 units high, with the middle of the forehead near 0,0.
function face(ctx) {
  const both = (fn) => {
    for (const side of [1, -1]) {
      ctx.save();
      ctx.scale(side, 1);
      fn();
      ctx.restore();
    }
  };
  const fill = (colour, path) => {
    ctx.fillStyle = colour;
    ctx.fill(path);
  };
  both(() => fill(ORANGE, FACE));
  ctx.fillStyle = ORANGE;
  ctx.fillRect(-3, -71, 6, 116);
  both(() => {
    fill(WHITE, CHEEK);
    fill(GREY, JAW);
    fill(INK, EAR);
    fill(WHITE, EYE);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(41, -12.5, 7.6, 0, TAU);
    ctx.fill();
  });
  ctx.fillStyle = WHITE;
  ctx.fillRect(-1, 50, 2, 12);
  ctx.fillStyle = GREY;
  ctx.fillRect(-1, 62, 2, 11);
  fill(INK, NOSE);
}

// Stands with his paws on y = edgeY and turns his face to the viewer.
export function standingFox(ctx, x, edgeY, scale) {
  ctx.save();
  ctx.translate(x, edgeY + 2);
  ctx.scale(scale, scale);
  limb(ctx, fore(70), FAR);
  limb(ctx, hind(-44), FAR);
  tail(ctx);
  ctx.fillStyle = ORANGE;
  ctx.fill(BODY);
  ctx.save();
  ctx.clip(BODY);
  ctx.fillStyle = SHADE;
  ctx.fill(BELLY);
  ctx.restore();
  limb(ctx, hind(-64), ORANGE);
  limb(ctx, fore(52), ORANGE);
  ctx.fillStyle = WHITE;
  ctx.fill(BIB);
  ctx.translate(104, -138);
  ctx.rotate(0.05);
  ctx.scale(0.6, 0.6);
  face(ctx);
  ctx.restore();
}

// The logo in a circle, like a community picture.
export function foxFace(ctx, x, y, size, background) {
  const r = size / 2;
  ctx.fillStyle = background;
  ctx.beginPath();
  ctx.arc(x + r, y + r, r, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(x + r, y + r * 1.23);
  ctx.scale(size / 270, size / 270);
  face(ctx);
  ctx.restore();
}
