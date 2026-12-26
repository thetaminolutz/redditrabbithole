// Opening animation: the hole bounces open, the logo's rabbit pops up like in the TikTok banner and slips back in, the hole
// closes and the home screen bounces in. Plays once per app start; a tap skips it.
(() => {
  // iPhones run page scripts at 60 frames a second at most. A canvas drawn by a worker with its own timer is not held
  // back by that and reaches 120. engine(canvas, post, nextFrame) returns its message handler. It is sent to the worker
  // as text, so it can only use what is inside it. Without worker canvases it runs right here instead.
  function pacer() {
    const STEP = 1000 / 120, soon = new MessageChannel();
    let run = null, due = 0;
    const check = () => {
      const now = performance.now();
      if (!run) return;
      if (now >= due - .2) { const f = run; run = null; return f(now); }
      if (due - now > 6) setTimeout(check, due - now - 2); // timers wait 4 ms at least; the rest is counted down
      else soon.port2.postMessage(0);
    };
    soon.port1.onmessage = check;
    return (f) => { const now = performance.now(); due += STEP; if (due < now - STEP) due = now; run = f; check(); };
  }
  window.offMain = (engine, canvas, onmessage, here) => {
    try {
      if (here) throw 0;
      const code = `const nextFrame = (${pacer})(), engine = ${engine}; let on;
        onmessage = (e) => on ? on(e.data) : (on = engine(e.data, (m) => postMessage(m), nextFrame));`;
      const worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
      const off = canvas.transferControlToOffscreen();
      worker.onmessage = (e) => onmessage(e.data);
      worker.postMessage(off, [off]);
      return { post: (m, move = []) => worker.postMessage(m, move), stop: () => worker.terminate() };
    } catch {
      return { post: engine(canvas, onmessage, (f) => requestAnimationFrame(f)), stop() {} };
    }
  };

  const C = '#F4EFE6', O = '#FF5F1F', K = '#0B0B0C';
  // "redditrabbithole" as in the banner (Space Grotesk Bold), as outlines so no font has to load. Middle at 0,0.
  const REDDIT = 'M-237.7 0V-29.8H-230.3V-26.4H-229.2Q-228.5 -28.2 -227 -29Q-225.5 -29.9 -223.4 -29.9H-219.8V-23.2H-223.5Q-226.4 -23.2 -228.3 -21.6Q-230.1 -20.1 -230.1 -16.9V0ZM-200.2 0.8Q-204.6 0.8 -208 -1.1Q-211.4 -2.9 -213.3 -6.4Q-215.2 -9.8 -215.2 -14.5V-15.2Q-215.2 -19.9 -213.3 -23.4Q-211.5 -26.8 -208.1 -28.7Q-204.7 -30.6 -200.3 -30.6Q-195.9 -30.6 -192.7 -28.6Q-189.4 -26.7 -187.6 -23.2Q-185.8 -19.8 -185.8 -15.2V-12.7H-207.5Q-207.4 -9.6 -205.2 -7.7Q-203.1 -5.8 -199.9 -5.8Q-196.8 -5.8 -195.3 -7.1Q-193.8 -8.5 -193 -10.2L-186.8 -7Q-187.6 -5.4 -189.2 -3.6Q-190.8 -1.7 -193.5 -0.5Q-196.1 0.8 -200.2 0.8ZM-207.4 -18.3H-193.5Q-193.8 -20.9 -195.6 -22.4Q-197.4 -24 -200.4 -24Q-203.4 -24 -205.2 -22.4Q-207 -20.9 -207.4 -18.3ZM-166.9 0.8Q-170.5 0.8 -173.6 -0.9Q-176.6 -2.7 -178.5 -6.1Q-180.4 -9.5 -180.4 -14.4V-15.4Q-180.4 -20.2 -178.5 -23.6Q-176.6 -27.1 -173.6 -28.8Q-170.5 -30.6 -166.9 -30.6Q-164.2 -30.6 -162.4 -30Q-160.6 -29.3 -159.4 -28.4Q-158.3 -27.4 -157.7 -26.3H-156.6V-42H-149V0H-156.5V-3.6H-157.6Q-158.6 -1.9 -160.7 -0.5Q-162.8 0.8 -166.9 0.8ZM-164.6 -5.8Q-161.2 -5.8 -158.8 -8Q-156.5 -10.3 -156.5 -14.6V-15.2Q-156.5 -19.5 -158.8 -21.8Q-161.1 -24 -164.6 -24Q-168.1 -24 -170.5 -21.8Q-172.8 -19.5 -172.8 -15.2V-14.6Q-172.8 -10.3 -170.5 -8Q-168.1 -5.8 -164.6 -5.8ZM-128.4 0.8Q-132 0.8 -135.1 -0.9Q-138.2 -2.7 -140 -6.1Q-141.9 -9.5 -141.9 -14.4V-15.4Q-141.9 -20.2 -140 -23.6Q-138.2 -27.1 -135.1 -28.8Q-132 -30.6 -128.4 -30.6Q-125.7 -30.6 -123.9 -30Q-122.1 -29.3 -120.9 -28.4Q-119.8 -27.4 -119.2 -26.3H-118.1V-42H-110.6V0H-118V-3.6H-119.1Q-120.1 -1.9 -122.2 -0.5Q-124.4 0.8 -128.4 0.8ZM-126.2 -5.8Q-122.7 -5.8 -120.3 -8Q-118 -10.3 -118 -14.6V-15.2Q-118 -19.5 -120.3 -21.8Q-122.6 -24 -126.2 -24Q-129.6 -24 -132 -21.8Q-134.3 -19.5 -134.3 -15.2V-14.6Q-134.3 -10.3 -132 -8Q-129.6 -5.8 -126.2 -5.8ZM-102 0V-29.8H-94.4V0ZM-98.2 -33.2Q-100.2 -33.2 -101.6 -34.6Q-103.1 -35.9 -103.1 -38Q-103.1 -40.2 -101.6 -41.5Q-100.2 -42.8 -98.2 -42.8Q-96.1 -42.8 -94.7 -41.5Q-93.3 -40.2 -93.3 -38Q-93.3 -35.9 -94.7 -34.6Q-96.1 -33.2 -98.2 -33.2ZM-74.4 0Q-77.4 0 -79.2 -1.8Q-81 -3.7 -81 -6.7V-23.5H-88.5V-29.8H-81V-39H-73.5V-29.8H-65.3V-23.5H-73.5V-8Q-73.5 -6.2 -71.8 -6.2H-66V0Z';
  const RABBITHOLE = 'M-58.3 0V-29.8H-50.8V-26.4H-49.7Q-49.1 -28.2 -47.5 -29Q-46 -29.9 -44 -29.9H-40.4V-23.2H-44.1Q-47 -23.2 -48.8 -21.6Q-50.7 -20.1 -50.7 -16.9V0ZM-25.1 0.8Q-28.2 0.8 -30.8 -0.3Q-33.3 -1.4 -34.7 -3.5Q-36.2 -5.6 -36.2 -8.7Q-36.2 -11.8 -34.7 -13.8Q-33.3 -15.9 -30.7 -16.9Q-28.1 -18 -24.7 -18H-16.5V-19.7Q-16.5 -21.8 -17.9 -23.1Q-19.2 -24.5 -22.1 -24.5Q-24.9 -24.5 -26.3 -23.2Q-27.6 -21.9 -28.1 -19.9L-35 -22.2Q-34.3 -24.5 -32.7 -26.4Q-31.1 -28.3 -28.4 -29.4Q-25.8 -30.6 -21.9 -30.6Q-16.1 -30.6 -12.6 -27.7Q-9.2 -24.7 -9.2 -19.1V-8Q-9.2 -6.2 -7.5 -6.2H-5.1V0H-10.2Q-12.4 0 -13.8 -1.1Q-15.3 -2.2 -15.3 -4V-4H-16.4Q-16.7 -3.3 -17.5 -2.1Q-18.3 -1 -20.1 -0.1Q-21.9 0.8 -25.1 0.8ZM-23.7 -5.3Q-20.6 -5.3 -18.5 -7Q-16.5 -8.8 -16.5 -11.8V-12.4H-24.2Q-26.3 -12.4 -27.5 -11.5Q-28.7 -10.6 -28.7 -8.9Q-28.7 -7.3 -27.4 -6.3Q-26.1 -5.3 -23.7 -5.3ZM18.5 0.8Q14.4 0.8 12.3 -0.5Q10.1 -1.9 9.1 -3.6H8V0H0.6V-42H8.1V-26.3H9.2Q9.9 -27.4 11 -28.4Q12.1 -29.3 13.9 -30Q15.8 -30.6 18.5 -30.6Q22.1 -30.6 25.1 -28.8Q28.2 -27.1 30 -23.6Q31.9 -20.2 31.9 -15.4V-14.4Q31.9 -9.5 30 -6.1Q28.2 -2.7 25.1 -0.9Q22.1 0.8 18.5 0.8ZM16.2 -5.8Q19.7 -5.8 22 -8Q24.3 -10.3 24.3 -14.6V-15.2Q24.3 -19.5 22 -21.8Q19.7 -24 16.2 -24Q12.7 -24 10.4 -21.8Q8 -19.5 8 -15.2V-14.6Q8 -10.3 10.4 -8Q12.7 -5.8 16.2 -5.8ZM56.9 0.8Q52.9 0.8 50.8 -0.5Q48.6 -1.9 47.6 -3.6H46.5V0H39.1V-42H46.6V-26.3H47.7Q48.4 -27.4 49.5 -28.4Q50.6 -29.3 52.4 -30Q54.2 -30.6 56.9 -30.6Q60.5 -30.6 63.6 -28.8Q66.7 -27.1 68.5 -23.6Q70.4 -20.2 70.4 -15.4V-14.4Q70.4 -9.5 68.5 -6.1Q66.7 -2.7 63.6 -0.9Q60.5 0.8 56.9 0.8ZM54.7 -5.8Q58.1 -5.8 60.5 -8Q62.8 -10.3 62.8 -14.6V-15.2Q62.8 -19.5 60.5 -21.8Q58.2 -24 54.7 -24Q51.2 -24 48.8 -21.8Q46.5 -19.5 46.5 -15.2V-14.6Q46.5 -10.3 48.8 -8Q51.2 -5.8 54.7 -5.8ZM77.5 0V-29.8H85.1V0ZM81.3 -33.2Q79.3 -33.2 77.9 -34.6Q76.5 -35.9 76.5 -38Q76.5 -40.2 77.9 -41.5Q79.3 -42.8 81.3 -42.8Q83.4 -42.8 84.8 -41.5Q86.2 -40.2 86.2 -38Q86.2 -35.9 84.8 -34.6Q83.4 -33.2 81.3 -33.2ZM105.1 0Q102.2 0 100.3 -1.8Q98.5 -3.7 98.5 -6.7V-23.5H91.1V-29.8H98.5V-39H106.1V-29.8H114.2V-23.5H106.1V-8Q106.1 -6.2 107.7 -6.2H113.5V0ZM121.2 0V-42H128.8V-26.1H129.9Q130.4 -27.1 131.4 -28Q132.4 -29 134.1 -29.6Q135.8 -30.2 138.5 -30.2Q141.9 -30.2 144.6 -28.6Q147.2 -27.1 148.6 -24.3Q150 -21.5 150 -17.8V0H142.5V-17.2Q142.5 -20.5 140.8 -22.2Q139.2 -23.9 136.1 -23.9Q132.6 -23.9 130.7 -21.6Q128.8 -19.3 128.8 -15.1V0ZM172.6 0.8Q168.1 0.8 164.6 -1Q161 -2.8 159 -6.2Q157 -9.6 157 -14.4V-15.4Q157 -20.2 159 -23.6Q161 -27 164.6 -28.8Q168.1 -30.6 172.6 -30.6Q177 -30.6 180.5 -28.8Q184.1 -27 186.1 -23.6Q188.2 -20.2 188.2 -15.4V-14.4Q188.2 -9.6 186.1 -6.2Q184.1 -2.8 180.5 -1Q177 0.8 172.6 0.8ZM172.6 -5.9Q176 -5.9 178.3 -8.1Q180.6 -10.4 180.6 -14.6V-15.2Q180.6 -19.4 178.4 -21.6Q176.1 -23.9 172.6 -23.9Q169.1 -23.9 166.8 -21.6Q164.5 -19.4 164.5 -15.2V-14.6Q164.5 -10.4 166.8 -8.1Q169.1 -5.9 172.6 -5.9ZM195.3 0V-42H202.9V0ZM225 0.8Q220.6 0.8 217.2 -1.1Q213.8 -2.9 211.9 -6.4Q210 -9.8 210 -14.5V-15.2Q210 -19.9 211.9 -23.4Q213.8 -26.8 217.1 -28.7Q220.5 -30.6 224.9 -30.6Q229.3 -30.6 232.5 -28.6Q235.8 -26.7 237.6 -23.2Q239.4 -19.8 239.4 -15.2V-12.7H217.7Q217.8 -9.6 220 -7.7Q222.2 -5.8 225.3 -5.8Q228.5 -5.8 230 -7.1Q231.5 -8.5 232.2 -10.2L238.4 -7Q237.6 -5.4 236 -3.6Q234.4 -1.7 231.8 -0.5Q229.1 0.8 225 0.8ZM217.8 -18.3H231.7Q231.5 -20.9 229.6 -22.4Q227.8 -24 224.9 -24Q221.8 -24 220 -22.4Q218.2 -20.9 217.8 -18.3Z';
  // Also used at the top of the app.
  const NAME = (window.WORDMARK = `<path d="${REDDIT}" fill="${C}"/><path d="${RABBITHOLE}" fill="${O}"/>`);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Same coordinates as icons/logo.svg: the middle of the hole is at 256,372.
  function scene(canvas, post, nextFrame) {
  const C = '#F4EFE6', O = '#FF5F1F', K = '#0B0B0C';
  const ctx = canvas.getContext('2d');
  const PAW = new Path2D('M-26 4C-26-14-15-23 0-23S26-14 26 4A9.5 10 0 0 1 8.5 11A9 9 0 0 1-8.5 11A9.5 10 0 0 1-26 4Z');
  const TOES = new Path2D('M8.5 11Q9.5 5 7.5 0M-8.5 11Q-9.5 5-7.5 0');
  const HEAD = new Path2D('M166 500V354C166 298 206 268 256 268S346 298 346 354V500Z');
  const HOLE = new Path2D('M-900 -2000H1400V376H379.2A123.2 35.2 0 0 1 132.8 376H-900Z');
  const EAR = new Path2D('M-25 -173A25 25 0 0 1 25 -173V-5A25 25 0 0 1-25 -5Z');
  const EAR_IN = new Path2D('M-12 -161A12 12 0 0 1 12 -161V-37A12 12 0 0 1-12 -37Z');
  const fill = (path, color) => { ctx.fillStyle = color; ctx.fill(path); };
  const oval = (x, y, rx, ry, color) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fillStyle = color; ctx.fill(); };
  const group = (paint) => { ctx.save(); paint(); ctx.restore(); };

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const set = (n, tr) => n.setAttribute('transform', tr);

  // The rabbit bounces like in the TikTok banner, but stays out shorter. t = rabbit time: up at IN, down at OUT.
  const HIDDEN = 300, IN = 0.35, OUT = 1.75, GONE = OUT + 0.55;
  const headY = (t) => {
    if (t < IN) return HIDDEN;
    if (t < OUT) return HIDDEN * Math.exp(-7.2 * (t - IN)) * Math.cos(10 * (t - IN));
    const hop = seg(t, OUT, OUT + 0.2);
    return hop < 1 ? -20 * ease(hop) : -20 + (HIDDEN + 20) * seg(t, OUT + 0.2, OUT + 0.55) ** 2;
  };
  // Paws: [height, squash, how far they are over the edge]. They come up inside the hole, slide over the edge
  // and let go at the end.
  const LIFT = 14;
  const pawAt = (t) => {
    if (t < 0.8) return [70 - (70 + LIFT) * ease(seg(t, 0.62, 0.8)), 0, seg(t, 0.74, 0.9)];
    if (t < 0.92) return [LIFT * (seg(t, 0.8, 0.92) ** 2 - 1), 0, seg(t, 0.74, 0.9)];
    if (t < 1.25) return [0, 0.28 * Math.exp(-11 * (t - 0.92)) * Math.cos(20 * (t - 0.92)), 1];
    const over = 1 - seg(t, OUT + 0.1, OUT + 0.22);
    if (t < OUT + 0.2) return [-LIFT * ease(seg(t, OUT + 0.06, OUT + 0.2)), 0, over];
    return [-LIFT + (70 + LIFT) * seg(t, OUT + 0.2, OUT + 0.36) ** 2, 0, over];
  };


  function drawRabbit(t) {
    const y = headY(t);
    const speed = (headY(t + 0.012) - headY(t - 0.012)) / 0.024;
    const long = Math.min(0.12, Math.abs(speed) / 9000);
    const flop = t < IN + 0.05 ? 0 : Math.max(-13, Math.min(13, ((headY(t - 0.05) - headY(t - 0.09)) / 0.04) * 0.013));
    const lid = 1 - 0.92 * Math.max(0, 1 - Math.abs(t - 1.36) / 0.075);
    group(() => {
      ctx.clip(HOLE);
      ctx.translate(256, 482 + y); ctx.scale(1 - 0.6 * long, 1 + long); ctx.translate(-256, -440);
      for (const [x, a] of [[219, flop - 9], [293, 9 - flop]]) group(() => {
        ctx.translate(x, 300); ctx.rotate(a * Math.PI / 180);
        fill(EAR, C); fill(EAR_IN, O);
      });
      fill(HEAD, C);
      for (const x of [219, 293]) group(() => {
        ctx.translate(x, 335); ctx.scale(1, lid);
        oval(0, 0, 15, 19, K); oval(4.5, -7.6, 4.8, 4.8, C);
      });
    });
    const [py, squash, over] = pawAt(t);
    group(() => {
      ctx.translate(0, 60 * over); ctx.clip(HOLE); ctx.translate(0, -60 * over);
      ctx.strokeStyle = O;
      for (const side of [-1, 1]) group(() => {
        ctx.translate(256 + side * 100, 390 + py); ctx.rotate(-side * 17 * Math.PI / 180);
        ctx.scale(1.15 * (1 + squash), 1.15 * (1 - squash));
        ctx.lineJoin = ctx.lineCap = 'round';
        ctx.lineWidth = 10; ctx.stroke(PAW); fill(PAW, C);
        ctx.lineWidth = 4; ctx.stroke(TOES);
      });
    });
  }

  // Around it: the hole bounces open first and closes once he is gone.
  const START = 0.3, CLOSE = START + GONE + 0.03, END = CLOSE + 0.42;
  const wobble = (u) => (u <= 0 ? 0 : 1 - Math.exp(-5.5 * u) * Math.cos(11 * u));
  let k, dpr, midX, midY, name; // sizes, see 'size' below
  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const shut = seg(t, CLOSE, END - 0.02);
    const close = shut < 0.3 ? 1 + 0.09 * ease(shut / 0.3) : 1.09 * (1 - ((shut - 0.3) / 0.7) ** 2);
    // The wobble has faded out by the time he pops up, so it does not disturb his bounce.
    const calm = ease(seg(t, 0.45, START + IN + 0.05));
    const open = (u) => wobble(u) * (1 - calm) + calm;
    group(() => {
      ctx.translate(midX, midY); ctx.scale(k * open(t) * close, k * open(t - 0.05) * close); ctx.translate(-256, -372);
      oval(256, 372, 176, 58, C); oval(256, 373, 153, 46, O); oval(256, 376, 122, 34, K);
      drawRabbit(t - START);
    });
    // The name fades in under the hole while he is out.
    ctx.globalAlpha = ease(seg(t, START + 0.6, START + 0.9)) * (1 - ease(seg(t, START + OUT + 0.1, START + OUT + 0.4)));
    if (ctx.globalAlpha) group(() => {
      ctx.translate(midX, midY + 125 * k); ctx.scale(k * 0.9, k * 0.9);
      fill(name[0], C); fill(name[1], O);
    });
    ctx.globalAlpha = 1;
  }

  let start = 0;
  function frame(now) {
    start ||= now;
    const t = self.splashTime ?? (now - start) / 1000;
    if (t >= END) return post('end');
    draw(t);
    nextFrame(frame);
  }
  return (m) => {
    ({ k, dpr, midX, midY } = m);
    name = m.name.map((d) => new Path2D(d));
    canvas.width = m.w * dpr; canvas.height = m.h * dpr;
    nextFrame(frame);
  };
  }

  const el = document.createElement('div');
  el.className = 'splash';
  el.setAttribute('aria-hidden', 'true');
  const canvas = el.appendChild(document.createElement('canvas'));
  document.body.append(el);
  const k = Math.min(innerWidth, 430) / 560, w = Math.ceil(560 * k), up = Math.ceil(400 * k), h = up + Math.ceil(170 * k);
  // On the home screen iOS grows the app to the full screen a moment later (see style.css): aim for that from the start.
  const tall = navigator.standalone && innerWidth === screen.width ? Math.max(innerHeight, screen.height) : innerHeight;
  canvas.style.cssText = `position:absolute;left:${(innerWidth - w) / 2}px;top:${tall * 0.54 - up}px;width:${w}px;height:${h}px`;

  let over = false;
  function finish() {
    if (over) return;
    over = true;
    document.body.classList.add('arriving');
    el.classList.add('done');
    dispatchEvent(new Event('splashdone'));
    setTimeout(() => { el.remove(); show.stop(); }, 250);
    setTimeout(() => document.body.classList.remove('arriving'), 1700);
  }
  const show = window.offMain(scene, canvas, finish);
  show.post({ k, w, h, midX: w / 2, midY: up, dpr: Math.min(devicePixelRatio, 3), name: [REDDIT, RABBITHOLE] });
  el.addEventListener('pointerdown', finish);
  setTimeout(finish, 6500);
})();
