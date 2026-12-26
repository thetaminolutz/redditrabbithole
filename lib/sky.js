// The Readventure logo's paper airplane, its book and the night sky behind the cards. The sky is one long picture: every
// slide shows the next part of it. The airplane takes off from a book on the second slide, flies on with every
// swipe and comes down into a book on the last one. Each post gets its own sky.
const W = 1080;
const TAU = Math.PI * 2;
const NAVY = '#1D2A44', GOLD = '#FFB23E', PAPER = '#FFF7E8', SHADE = '#D8CDB6';

// In the logo's 512 x 512 coordinates; the airplane's nose is at 424,84.
const STAR = new Path2D('M0-1C.12-.25 .25-.12 1 0 .25 .12 .12 .25 0 1-.12 .25-.25 .12-1 0-.25-.12-.12-.25 0-1Z');
const WINGS = new Path2D('M424 84 272 150 322 178ZM424 84 330 232 366 196 402 214Z');
const FOLD = new Path2D('M424 84 322 178 330 232Z');
const BOOK = new Path2D('M256 420C212 382 146 372 84 384V314C146 302 212 312 256 350 300 312 366 302 428 314V384C366 372 300 382 256 420Z');
// The middle of the fold's back, and the way the airplane points in the logo: from there to its nose.
const TAIL = [326, 205], HEADING = Math.atan2(84 - 205, 424 - 326);

function group(ctx, paint) {
  ctx.save();
  paint();
  ctx.restore();
}

function star(ctx, x, y, r) {
  group(ctx, () => {
    ctx.translate(x, y);
    ctx.scale(r, r);
    ctx.fillStyle = GOLD;
    ctx.fill(STAR);
  });
}

function dot(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// x, y: where the back of its fold is
function airplane(ctx, x, y, scale, heading = HEADING) {
  group(ctx, () => {
    ctx.translate(x, y);
    ctx.rotate(heading - HEADING);
    ctx.scale(scale, scale);
    ctx.translate(-TAIL[0], -TAIL[1]);
    ctx.fillStyle = PAPER;
    ctx.fill(WINGS);
    ctx.fillStyle = SHADE;
    ctx.fill(FOLD);
  });
}

// x, y: the middle of its lower edge
function book(ctx, x, y, scale) {
  group(ctx, () => {
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(-256, -384);
    ctx.fillStyle = PAPER;
    ctx.fill(BOOK);
    ctx.fillStyle = '#C9BFA8';
    ctx.fillRect(253, 350, 6, 68);
  });
}

const curve = (a, b, c, d) => Array.from({ length: 61 }, (_, i) => {
  const t = i / 60, u = 1 - t;
  return [0, 1].map((k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]);
});
const loop = (x, y, r) => Array.from({ length: 61 }, (_, i) => {
  const a = (i / 60) * TAU;
  return [x + r * Math.sin(a), y - r + r * Math.cos(a)];
});

// The last stretch into the airplane's fold, already pointing the way it flies.
const into = (from, control, tail, heading, reach) =>
  curve(from, control, [tail[0] - reach * Math.cos(heading), tail[1] - reach * Math.sin(heading)], tail);

// Gold dots at even distances along the points, counted back from the airplane so the line always meets its fold.
function trail(ctx, points, step = 27) {
  let left = 13;
  for (let i = points.length - 1; i > 0; i--) {
    const [x, y] = points[i], dx = points[i - 1][0] - x, dy = points[i - 1][1] - y, far = Math.hypot(dx, dy);
    for (; left < far; left += step) dot(ctx, x + (dx * left) / far, y + (dy * left) / far, 5.5, GOLD);
    left -= far;
  }
}

// The whole logo as a round profile picture.
export function planeFace(ctx, x, y, size) {
  group(ctx, () => {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, TAU);
    ctx.clip();
    ctx.translate(x, y);
    ctx.scale(size / 512, size / 512);
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, 512, 512);
    book(ctx, 256, 384, 1);
    trail(ctx, [
      ...curve([256, 336], [262, 310], [284, 280], [277, 230]), ...curve([277, 230], [270, 181], [198, 180], [193, 228]),
      ...curve([193, 228], [188, 272], [238, 286], [275, 262]), ...into([275, 262], [298, 249], TAIL, HEADING, 28),
    ], 23);
    airplane(ctx, ...TAIL, 1);
    for (const [a, b, r] of [[130, 150, 13], [400, 284, 10], [236, 84, 11], [140, 262, 10], [336, 276, 8]]) star(ctx, a, b, r);
  });
}

export function makeSky(slides) {
  const R = Math.random, LENGTH = W * slides, LEVEL = 262; // LEVEL: how high the trail comes in from the last slide
  const dots = [], stars = [], clouds = [];
  for (let i = 0; i < slides * 34; i++) dots.push([R() * LENGTH, R() * 1000, 1.2 + R() * 1.8, 0.25 + R() * 0.5]);
  for (let x = 60; x < LENGTH; x += 170 + R() * 130) stars.push([x, 90 + R() * 420, 9 + R() * 10]);
  for (let x = -80; x < LENGTH + 200; x += 70 + R() * 90) clouds.push([x, 46 + R() * 62, R() * 26]);
  const TAKEOFF = 250, LANDING = 850; // where the books are
  const visible = (x, n, margin) => x > n * W - margin && x < (n + 1) * W + margin;

  function flight(ctx, n, top) {
    const last = n === slides - 1;
    const r = Math.max(38, Math.min(80, (top - 210) / 4));
    if (n === 1) {
      const x = TAKEOFF, low = top - 62, mid = [x + 150, Math.max(245, top - 130)], end = [mid[0] + 250, mid[1] - 72], up = HEADING + 0.16;
      trail(ctx, [...curve([x, low], [x, low - 50], [mid[0] - 70, mid[1]], mid), ...loop(...mid, Math.min(r, 62)), ...into(mid, [mid[0] + 110, mid[1]], end, up, 105)]);
      return airplane(ctx, ...end, 0.95, up);
    }
    if (last) {
      const at = [538, LEVEL - 16], down = 0.28;
      trail(ctx, [...curve([0, LEVEL], [150, LEVEL + 50], [180, LEVEL], [300, LEVEL - 10]), ...into([300, LEVEL - 10], [380, LEVEL - 17], at, down, 90)]);
      return airplane(ctx, ...at, 0.95, down);
    }
    const x = 330 + ((n * 137) % 190), y = Math.min(LEVEL + r * 0.6, top - 50), end = [x + 250, y - 66], heading = HEADING + [0.14, 0.26, 0.06][n % 3];
    trail(ctx, [
      ...curve([0, LEVEL], [x * 0.4, LEVEL - 40], [x * 0.6, y], [x, y]),
      ...(n % 3 === 1 ? [] : loop(x, y, r)),
      ...into([x, y], [x + 110, y], end, heading, 100),
    ]);
    airplane(ctx, ...end, 0.95, heading);
  }

  return {
    // Everything above and below the card. n = slide number from 0; nobody flies on the first slide.
    behind(ctx, n, top, bottom) {
      const air = ctx.createLinearGradient(0, 0, 0, top);
      air.addColorStop(0, '#0A1020');
      air.addColorStop(1, NAVY);
      ctx.fillStyle = air;
      ctx.fillRect(0, 0, W, top);
      group(ctx, () => {
        ctx.beginPath();
        ctx.rect(0, 0, W, top);
        ctx.clip();
        group(ctx, () => {
          ctx.translate(-n * W, 0);
          for (const [x, y, r, alpha] of dots) {
            ctx.globalAlpha = alpha;
            if (visible(x, n, 5)) dot(ctx, x, y, r, '#fff');
          }
          ctx.globalAlpha = 1;
          for (const [x, y, r] of stars) if (visible(x, n, 30) && y < top - 90) star(ctx, x, y, r);
          for (const [x, r, low] of clouds) if (visible(x, n, 120)) dot(ctx, x, top + low + 14, r, '#2A3B5E');
        });
        if (n > 0) flight(ctx, n, top);
      });
      const under = ctx.createLinearGradient(0, bottom, 0, bottom + 300);
      under.addColorStop(0, '#121B2E');
      under.addColorStop(1, '#000');
      ctx.fillStyle = under;
      ctx.fillRect(0, bottom, W, 300);
    },

    // The books stand in front of the card, their spine reaching over its edge.
    inFront(ctx, n, top) {
      if (n === 1) book(ctx, TAKEOFF, top, 0.75);
      else if (n > 0 && n === slides - 1) book(ctx, LANDING, top, 0.75);
    },
  };
}
