// The night forest behind the fox's cards. It is one long picture: every slide shows the next part of it,
// so swiping feels like walking through. Each post gets its own forest.
import { standingFox, walkingFox } from './fox.js?v=107';

const W = 1080;
const TAU = Math.PI * 2;

export function makeForest(slides) {
  const R = Math.random, LENGTH = W * slides;
  const far = [], near = [], stars = [], tufts = [], moons = [];
  for (let x = -40; x < LENGTH + 90; x += 44 + R() * 50) far.push([x, 10 + R() * 12, (R() - 0.5) * 16]);
  for (let x = -60; x < LENGTH + 190; x += 210 + R() * 190) near.push([x, 30 + R() * 26, (R() - 0.5) * 26]);
  for (let i = 0; i < slides * 107; i++) stars.push([R() * LENGTH, R() * 900, 0.8 + R() * 1.6, 0.25 + R() * 0.6]);
  for (let x = 0; x < LENGTH; x += 26 + R() * 46) tufts.push([x, 13 + R() * 20, R() > 0.5 ? '#35443a' : '#24312a']);
  // on the first and the last slide, and once in the middle of a long post
  for (const n of new Set([0, slides > 6 ? slides >> 1 : 0, slides - 1])) moons.push(n * W + 700 + R() * 180);
  const clearOfMoon = (x, distance) => moons.every((m) => Math.abs(x - m) > distance);
  const visible = (x, n, margin) => x > n * W - margin && x < (n + 1) * W + margin;

  // x = middle at the ground, w = width, lean = how far the top is off to the side
  function trunk(ctx, x, w, lean, base, colour, rim) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x - w * 1.5, base);
    ctx.quadraticCurveTo(x - w * 0.6, base - 30, x - w * 0.5, base - 150);
    ctx.lineTo(x - w * 0.34 + lean * 3, 0);
    ctx.lineTo(x + w * 0.34 + lean * 3, 0);
    ctx.lineTo(x + w * 0.5, base - 150);
    ctx.quadraticCurveTo(x + w * 0.6, base - 30, x + w * 1.5, base);
    ctx.fill();
    if (!rim) return;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, base - 150);
    ctx.lineTo(x + w * 0.34 + lean * 3, 0);
    ctx.stroke();
  }

  function moon(ctx, x, y) {
    const glow = ctx.createRadialGradient(x, y, 40, x, y, 330);
    glow.addColorStop(0, 'rgba(190,208,240,.30)');
    glow.addColorStop(1, 'rgba(190,208,240,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 340, y - 340, 680, 680);
    ctx.fillStyle = '#E9EDF5';
    ctx.beginPath();
    ctx.arc(x, y, 52, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#CDD4E1';
    for (const [a, b, r] of [[-17, -14, 12], [19, 14, 9], [8, -24, 6]]) {
      ctx.beginPath();
      ctx.arc(x + a, y + b, r, 0, TAU);
      ctx.fill();
    }
  }

  return {
    // Sky and trees above the card, a little earth below it. n = slide number from 0.
    behind(ctx, n, top, bottom) {
      const base = top + 30;
      const sky = ctx.createLinearGradient(0, 0, 0, top);
      sky.addColorStop(0, '#04060b');
      sky.addColorStop(1, '#14202f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, top);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, top);
      ctx.clip();
      ctx.translate(-n * W, 0);
      ctx.fillStyle = '#dfe8ff';
      for (const [x, y, r, alpha] of stars) {
        if (!visible(x, n, 5)) continue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const x of moons) moon(ctx, x, Math.max(210, top - 330));
      for (const [x, w, lean] of far) {
        if (visible(x, n, 90) && clearOfMoon(x + lean, 95)) trunk(ctx, x, w, lean, base, '#0c131e');
      }
      for (const [x, w, lean] of near) {
        if (visible(x, n, 190) && clearOfMoon(x + lean * 2, 125)) trunk(ctx, x, w, lean, base, '#060a11', 'rgba(140,165,205,.22)');
      }
      ctx.restore();
      const earth = ctx.createLinearGradient(0, bottom, 0, bottom + 260);
      earth.addColorStop(0, '#15130f');
      earth.addColorStop(1, '#000');
      ctx.fillStyle = earth;
      ctx.fillRect(0, bottom, W, 260);
    },

    // The fox and the grass on the card's edge. No fox on the first slide.
    onEdge(ctx, n, top) {
      if (n === slides - 1) standingFox(ctx, 190, top, 0.72);
      else if (n > 0) {
        const x = 170 + ((n - 1) % 6) * 118;
        if (n % 3 === 1) standingFox(ctx, x, top, 0.72);
        else walkingFox(ctx, x, top, 0.66, [0.12, 0.62, 0.37, 0.87][n % 4]);
      }
      ctx.save();
      ctx.translate(-n * W, 0);
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      for (const [x, height, colour] of tufts) {
        if (!visible(x, n, 20)) continue;
        ctx.strokeStyle = colour;
        for (const [dx, k] of [[-6, 0.7], [-2.5, 1], [2, 0.9], [6, 0.6]]) {
          ctx.beginPath();
          ctx.moveTo(x + dx * 0.35, top + 3);
          ctx.quadraticCurveTo(x + dx * 0.5, top + 3 - height * k * 0.6, x + dx * 1.3, top + 3 - height * k);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  };
}
