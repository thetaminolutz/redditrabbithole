// The reddifox logo's fox, drawn with shapes. standingFox() puts him on a card, foxFace() is his logo.

const ORANGE = '#FF4D0A', SHADE = '#D93400', FAR = '#A02703', WHITE = '#FFFFFF', GREY = '#DCDDE0', INK = '#101114';
const TAU = Math.PI * 2;

// Body from the side: paws at y = 0, looking right. FACE to EYE are the right half of the face from the front.
const BODY = new Path2D('M80 -134C60 -124 44 -112 14 -108C-20 -106 -46 -114 -68 -107C-86 -100 -90 -86 -80 -76C-60 -72 -30 -82 0 -78C24 -74 50 -68 68 -68C88 -72 102 -86 114 -106Z');
const BIB = new Path2D('M116 -108C114 -90 102 -76 80 -66C77 -71 77 -75 79 -79C71 -75 65 -73 58 -73C66 -83 80 -95 92 -112Z');
const BELLY = new Path2D('M-78 -74C-50 -72 -28 -83 0 -78C24 -74 48 -68 70 -68L72 -76C40 -76 0 -88 -78 -84Z');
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
const hind = (x) => [[x, -91, 14], [x + 11, -69, 11], [x + 16, -53, 7.5], [x - 2, -39, 4.8], [x - 12, -31, 4.1], [x - 4, -4, 3.8], [x + 6, -3.4, 3.3]];
const fore = (x) => [[x, -84, 11], [x - 4, -56, 6.6], [x - 1, -38, 4.9], [x, -24, 4.1], [x + 1, -4, 3.8], [x + 9, -3.4, 3.3]];

function tail(ctx) {
  const shape = new Path2D('M-70 -107C-92 -108 -106 -93 -124 -81C-150 -66 -176 -82 -194 -114C-207 -92 -203 -65 -181 -54C-150 -41 -112 -55 -78 -86Z');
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
  ctx.scale(0.53, 0.58);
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
