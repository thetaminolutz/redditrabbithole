// Opening animation: the hole bounces open, the logo's rabbit pops up like in the TikTok banner and slips back in, the hole
// closes and the home screen bounces in. With the fox, his eyes light up in the dark and he steps out for a moment; with the
// airplane, the Readventure logo comes to life.
// Plays once per app start; a tap skips it.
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
  // "readventure", for the paper airplane logo
  const READ = 'M-174.6 0V-29.7H-167.2V-26.3H-166.1Q-165.4 -28.1 -163.9 -29Q-162.4 -29.8 -160.3 -29.8H-156.7V-23.1H-160.5Q-163.3 -23.1 -165.2 -21.6Q-167 -20 -167 -16.9V0ZM-137.4 0.8Q-141.8 0.8 -145.2 -1Q-148.6 -2.9 -150.4 -6.4Q-152.3 -9.8 -152.3 -14.5V-15.2Q-152.3 -19.9 -150.5 -23.3Q-148.6 -26.7 -145.3 -28.6Q-141.9 -30.5 -137.5 -30.5Q-133.1 -30.5 -129.9 -28.6Q-126.7 -26.6 -124.9 -23.2Q-123.1 -19.7 -123.1 -15.2V-12.6H-144.7Q-144.5 -9.6 -142.4 -7.7Q-140.2 -5.7 -137.1 -5.7Q-134 -5.7 -132.5 -7.1Q-131 -8.5 -130.2 -10.2L-124 -6.9Q-124.9 -5.4 -126.4 -3.6Q-128 -1.7 -130.7 -0.4Q-133.3 0.8 -137.4 0.8ZM-144.6 -18.3H-130.7Q-131 -20.8 -132.8 -22.4Q-134.6 -23.9 -137.5 -23.9Q-140.6 -23.9 -142.4 -22.4Q-144.2 -20.8 -144.6 -18.3ZM-107.1 0.8Q-110.3 0.8 -112.8 -0.3Q-115.3 -1.4 -116.8 -3.5Q-118.3 -5.6 -118.3 -8.7Q-118.3 -11.7 -116.8 -13.8Q-115.3 -15.9 -112.7 -16.9Q-110.1 -18 -106.8 -18H-98.6V-19.6Q-98.6 -21.7 -100 -23.1Q-101.3 -24.4 -104.2 -24.4Q-107 -24.4 -108.3 -23.1Q-109.7 -21.8 -110.1 -19.8L-117.1 -22.1Q-116.4 -24.4 -114.8 -26.3Q-113.2 -28.2 -110.5 -29.4Q-107.9 -30.5 -104 -30.5Q-98.2 -30.5 -94.8 -27.6Q-91.3 -24.7 -91.3 -19.1V-8Q-91.3 -6.2 -89.7 -6.2H-87.3V0H-92.3Q-94.5 0 -96 -1.1Q-97.4 -2.2 -97.4 -3.9V-4H-98.5Q-98.8 -3.3 -99.6 -2.1Q-100.4 -1 -102.2 -0.1Q-104 0.8 -107.1 0.8ZM-105.8 -5.3Q-102.7 -5.3 -100.6 -7Q-98.6 -8.8 -98.6 -11.7V-12.3H-106.2Q-108.3 -12.3 -109.5 -11.4Q-110.7 -10.5 -110.7 -8.9Q-110.7 -7.3 -109.5 -6.3Q-108.2 -5.3 -105.8 -5.3ZM-69.8 0.8Q-73.3 0.8 -76.4 -0.9Q-79.5 -2.7 -81.4 -6.1Q-83.2 -9.5 -83.2 -14.4V-15.3Q-83.2 -20.2 -81.4 -23.6Q-79.5 -27 -76.4 -28.8Q-73.4 -30.5 -69.8 -30.5Q-67.1 -30.5 -65.3 -29.9Q-63.5 -29.3 -62.3 -28.3Q-61.2 -27.3 -60.6 -26.3H-59.5V-41.9H-52V0H-59.4V-3.6H-60.5Q-61.5 -1.9 -63.6 -0.5Q-65.7 0.8 -69.8 0.8ZM-67.5 -5.7Q-64.1 -5.7 -61.7 -8Q-59.4 -10.2 -59.4 -14.5V-15.1Q-59.4 -19.4 -61.7 -21.7Q-64 -23.9 -67.5 -23.9Q-71 -23.9 -73.3 -21.7Q-75.7 -19.4 -75.7 -15.1V-14.5Q-75.7 -10.2 -73.3 -8Q-71 -5.7 -67.5 -5.7Z';
  const VENTURE = 'M-37.4 0 -46.8 -29.7H-38.8L-31.9 -5.5H-30.8L-24 -29.7H-15.9L-25.4 0ZM2.7 0.8Q-1.7 0.8 -5.1 -1Q-8.5 -2.9 -10.4 -6.4Q-12.2 -9.8 -12.2 -14.5V-15.2Q-12.2 -19.9 -10.4 -23.3Q-8.5 -26.7 -5.2 -28.6Q-1.8 -30.5 2.6 -30.5Q7 -30.5 10.2 -28.6Q13.4 -26.6 15.2 -23.2Q17 -19.7 17 -15.2V-12.6H-4.6Q-4.5 -9.6 -2.3 -7.7Q-0.1 -5.7 3 -5.7Q6.1 -5.7 7.6 -7.1Q9.1 -8.5 9.9 -10.2L16.1 -6.9Q15.2 -5.4 13.6 -3.6Q12.1 -1.7 9.4 -0.4Q6.8 0.8 2.7 0.8ZM-4.5 -18.3H9.4Q9.1 -20.8 7.3 -22.4Q5.5 -23.9 2.5 -23.9Q-0.5 -23.9 -2.3 -22.4Q-4.1 -20.8 -4.5 -18.3ZM23.7 0V-29.7H31.1V-25.8H32.2Q32.9 -27.3 34.9 -28.8Q36.9 -30.2 40.9 -30.2Q44.4 -30.2 47 -28.6Q49.6 -27 51 -24.2Q52.4 -21.4 52.4 -17.7V0H44.9V-17.1Q44.9 -20.5 43.3 -22.1Q41.6 -23.8 38.6 -23.8Q35.1 -23.8 33.2 -21.5Q31.3 -19.2 31.3 -15.1V0ZM72 0Q69 0 67.2 -1.8Q65.4 -3.7 65.4 -6.7V-23.5H58V-29.7H65.4V-38.9H72.9V-29.7H81.1V-23.5H72.9V-8Q72.9 -6.2 74.6 -6.2H80.3V0ZM99.2 0.5Q95.7 0.5 93.1 -1.1Q90.5 -2.7 89.1 -5.5Q87.6 -8.3 87.6 -12V-29.7H95.2V-12.6Q95.2 -9.2 96.8 -7.5Q98.5 -5.9 101.5 -5.9Q105 -5.9 106.9 -8.2Q108.8 -10.5 108.8 -14.6V-29.7H116.4V0H108.9V-3.9H107.9Q107.1 -2.4 105.2 -1Q103.2 0.5 99.2 0.5ZM124.7 0V-29.7H132.2V-26.3H133.2Q133.9 -28.1 135.4 -29Q136.9 -29.8 139 -29.8H142.6V-23.1H138.9Q136 -23.1 134.1 -21.6Q132.3 -20 132.3 -16.9V0ZM162 0.8Q157.5 0.8 154.1 -1Q150.8 -2.9 148.9 -6.4Q147 -9.8 147 -14.5V-15.2Q147 -19.9 148.9 -23.3Q150.7 -26.7 154.1 -28.6Q157.4 -30.5 161.8 -30.5Q166.2 -30.5 169.4 -28.6Q172.7 -26.6 174.5 -23.2Q176.3 -19.7 176.3 -15.2V-12.6H154.7Q154.8 -9.6 156.9 -7.7Q159.1 -5.7 162.2 -5.7Q165.4 -5.7 166.9 -7.1Q168.4 -8.5 169.1 -10.2L175.3 -6.9Q174.5 -5.4 172.9 -3.6Q171.3 -1.7 168.7 -0.4Q166 0.8 162 0.8ZM154.7 -18.3H168.6Q168.4 -20.8 166.5 -22.4Q164.7 -23.9 161.8 -23.9Q158.7 -23.9 156.9 -22.4Q155.1 -20.8 154.7 -18.3Z';
  // "redditstories", for no logo
  const REDDIT_ = 'M-187.6 0V-29.8H-180.2V-26.4H-179.1Q-178.4 -28.2 -176.9 -29Q-175.4 -29.9 -173.3 -29.9H-169.7V-23.2H-173.5Q-176.3 -23.2 -178.2 -21.6Q-180.1 -20.1 -180.1 -16.9V0ZM-150.1 0.8Q-154.6 0.8 -157.9 -1.1Q-161.3 -2.9 -163.2 -6.4Q-165.1 -9.8 -165.1 -14.5V-15.2Q-165.1 -19.9 -163.2 -23.4Q-161.4 -26.8 -158 -28.7Q-154.7 -30.6 -150.2 -30.6Q-145.8 -30.6 -142.6 -28.6Q-139.4 -26.7 -137.6 -23.2Q-135.8 -19.8 -135.8 -15.2V-12.7H-157.4Q-157.3 -9.6 -155.2 -7.7Q-153 -5.8 -149.9 -5.8Q-146.7 -5.8 -145.2 -7.1Q-143.7 -8.5 -142.9 -10.2L-136.7 -7Q-137.6 -5.4 -139.2 -3.6Q-140.8 -1.7 -143.4 -0.5Q-146 0.8 -150.1 0.8ZM-157.4 -18.3H-143.5Q-143.7 -20.9 -145.5 -22.4Q-147.3 -24 -150.3 -24Q-153.3 -24 -155.2 -22.4Q-157 -20.9 -157.4 -18.3ZM-116.9 0.8Q-120.4 0.8 -123.5 -0.9Q-126.6 -2.7 -128.4 -6.1Q-130.3 -9.5 -130.3 -14.4V-15.4Q-130.3 -20.2 -128.4 -23.6Q-126.6 -27.1 -123.5 -28.8Q-120.5 -30.6 -116.9 -30.6Q-114.2 -30.6 -112.3 -30Q-110.5 -29.3 -109.4 -28.4Q-108.2 -27.4 -107.6 -26.3H-106.5V-42H-99V0H-106.4V-3.6H-107.5Q-108.5 -1.9 -110.7 -0.5Q-112.8 0.8 -116.9 0.8ZM-114.6 -5.8Q-111.1 -5.8 -108.8 -8Q-106.4 -10.3 -106.4 -14.6V-15.2Q-106.4 -19.5 -108.7 -21.8Q-111 -24 -114.6 -24Q-118.1 -24 -120.4 -21.8Q-122.7 -19.5 -122.7 -15.2V-14.6Q-122.7 -10.3 -120.4 -8Q-118.1 -5.8 -114.6 -5.8ZM-78.4 0.8Q-81.9 0.8 -85 -0.9Q-88.1 -2.7 -90 -6.1Q-91.8 -9.5 -91.8 -14.4V-15.4Q-91.8 -20.2 -90 -23.6Q-88.1 -27.1 -85.1 -28.8Q-82 -30.6 -78.4 -30.6Q-75.7 -30.6 -73.9 -30Q-72 -29.3 -70.9 -28.4Q-69.8 -27.4 -69.2 -26.3H-68.1V-42H-60.5V0H-68V-3.6H-69Q-70.1 -1.9 -72.2 -0.5Q-74.3 0.8 -78.4 0.8ZM-76.1 -5.8Q-72.6 -5.8 -70.3 -8Q-68 -10.3 -68 -14.6V-15.2Q-68 -19.5 -70.3 -21.8Q-72.6 -24 -76.1 -24Q-79.6 -24 -81.9 -21.8Q-84.3 -19.5 -84.3 -15.2V-14.6Q-84.3 -10.3 -81.9 -8Q-79.6 -5.8 -76.1 -5.8ZM-51.9 0V-29.8H-44.4V0ZM-48.1 -33.2Q-50.2 -33.2 -51.6 -34.6Q-53 -35.9 -53 -38Q-53 -40.2 -51.6 -41.5Q-50.2 -42.8 -48.1 -42.8Q-46 -42.8 -44.7 -41.5Q-43.3 -40.2 -43.3 -38Q-43.3 -35.9 -44.7 -34.6Q-46 -33.2 -48.1 -33.2ZM-24.4 0Q-27.3 0 -29.1 -1.8Q-31 -3.7 -31 -6.7V-23.5H-38.4V-29.8H-31V-39H-23.4V-29.8H-15.2V-23.5H-23.4V-8Q-23.4 -6.2 -21.7 -6.2H-16V0Z';
  const STORIES = 'M4.1 0.8Q-1.7 0.8 -5.4 -1.7Q-9.1 -4.2 -9.9 -8.9L-2.9 -10.7Q-2.5 -8.6 -1.5 -7.4Q-0.5 -6.2 0.9 -5.7Q2.4 -5.2 4.1 -5.2Q6.8 -5.2 8 -6.1Q9.3 -7 9.3 -8.4Q9.3 -9.8 8.1 -10.5Q6.9 -11.3 4.3 -11.8L2.6 -12.1Q-0.5 -12.7 -3.1 -13.7Q-5.7 -14.8 -7.3 -16.6Q-8.8 -18.5 -8.8 -21.4Q-8.8 -25.9 -5.6 -28.2Q-2.3 -30.6 2.9 -30.6Q7.9 -30.6 11.2 -28.4Q14.5 -26.2 15.5 -22.6L8.5 -20.4Q8 -22.7 6.6 -23.6Q5.1 -24.6 2.9 -24.6Q0.8 -24.6 -0.4 -23.8Q-1.5 -23.1 -1.5 -21.8Q-1.5 -20.3 -0.3 -19.6Q0.9 -19 2.9 -18.6L4.6 -18.3Q8 -17.7 10.7 -16.7Q13.4 -15.7 15 -13.9Q16.6 -12.1 16.6 -8.9Q16.6 -4.3 13.2 -1.7Q9.8 0.8 4.1 0.8ZM34.8 0Q31.9 0 30 -1.8Q28.2 -3.7 28.2 -6.7V-23.5H20.8V-29.8H28.2V-39H35.8V-29.8H43.9V-23.5H35.8V-8Q35.8 -6.2 37.5 -6.2H43.2V0ZM65.1 0.8Q60.7 0.8 57.1 -1Q53.6 -2.8 51.6 -6.2Q49.5 -9.6 49.5 -14.4V-15.4Q49.5 -20.2 51.6 -23.6Q53.6 -27 57.1 -28.8Q60.7 -30.6 65.1 -30.6Q69.6 -30.6 73.1 -28.8Q76.6 -27 78.7 -23.6Q80.7 -20.2 80.7 -15.4V-14.4Q80.7 -9.6 78.7 -6.2Q76.6 -2.8 73.1 -1Q69.6 0.8 65.1 0.8ZM65.1 -5.9Q68.6 -5.9 70.9 -8.1Q73.2 -10.4 73.2 -14.6V-15.2Q73.2 -19.4 70.9 -21.6Q68.7 -23.9 65.1 -23.9Q61.6 -23.9 59.4 -21.6Q57.1 -19.4 57.1 -15.2V-14.6Q57.1 -10.4 59.4 -8.1Q61.6 -5.9 65.1 -5.9ZM87.9 0V-29.8H95.3V-26.4H96.4Q97.1 -28.2 98.6 -29Q100.1 -29.9 102.2 -29.9H105.8V-23.2H102Q99.2 -23.2 97.3 -21.6Q95.4 -20.1 95.4 -16.9V0ZM111.8 0V-29.8H119.4V0ZM115.6 -33.2Q113.6 -33.2 112.2 -34.6Q110.7 -35.9 110.7 -38Q110.7 -40.2 112.2 -41.5Q113.6 -42.8 115.6 -42.8Q117.7 -42.8 119.1 -41.5Q120.5 -40.2 120.5 -38Q120.5 -35.9 119.1 -34.6Q117.7 -33.2 115.6 -33.2ZM141.5 0.8Q137.1 0.8 133.7 -1.1Q130.3 -2.9 128.4 -6.4Q126.5 -9.8 126.5 -14.5V-15.2Q126.5 -19.9 128.4 -23.4Q130.2 -26.8 133.6 -28.7Q137 -30.6 141.4 -30.6Q145.8 -30.6 149 -28.6Q152.3 -26.7 154.1 -23.2Q155.9 -19.8 155.9 -15.2V-12.7H134.2Q134.3 -9.6 136.5 -7.7Q138.7 -5.8 141.8 -5.8Q145 -5.8 146.5 -7.1Q148 -8.5 148.7 -10.2L154.9 -7Q154.1 -5.4 152.5 -3.6Q150.9 -1.7 148.2 -0.5Q145.6 0.8 141.5 0.8ZM134.3 -18.3H148.2Q148 -20.9 146.1 -22.4Q144.3 -24 141.4 -24Q138.3 -24 136.5 -22.4Q134.7 -20.9 134.3 -18.3ZM175.1 0.8Q169.3 0.8 165.6 -1.7Q161.9 -4.2 161.1 -8.9L168.1 -10.7Q168.5 -8.6 169.5 -7.4Q170.5 -6.2 171.9 -5.7Q173.4 -5.2 175.1 -5.2Q177.8 -5.2 179 -6.1Q180.3 -7 180.3 -8.4Q180.3 -9.8 179.1 -10.5Q177.9 -11.3 175.3 -11.8L173.6 -12.1Q170.5 -12.7 167.9 -13.7Q165.3 -14.8 163.7 -16.6Q162.2 -18.5 162.2 -21.4Q162.2 -25.9 165.4 -28.2Q168.7 -30.6 173.9 -30.6Q178.9 -30.6 182.2 -28.4Q185.5 -26.2 186.5 -22.6L179.5 -20.4Q179 -22.7 177.6 -23.6Q176.1 -24.6 173.9 -24.6Q171.8 -24.6 170.6 -23.8Q169.5 -23.1 169.5 -21.8Q169.5 -20.3 170.7 -19.6Q171.9 -19 173.9 -18.6L175.6 -18.3Q179 -17.7 181.7 -16.7Q184.4 -15.7 186 -13.9Q187.6 -12.1 187.6 -8.9Q187.6 -4.3 184.2 -1.7Q180.8 0.8 175.1 0.8Z';
  // "redditfox"
  const REDDIT__ = 'M-136.2 0V-29.8H-128.8V-26.4H-127.7Q-127 -28.2 -125.5 -29Q-124 -29.9 -121.9 -29.9H-118.3V-23.2H-122Q-124.9 -23.2 -126.8 -21.6Q-128.7 -20.1 -128.7 -16.9V0ZM-98.7 0.8Q-103.1 0.8 -106.5 -1.1Q-109.9 -2.9 -111.8 -6.4Q-113.7 -9.8 -113.7 -14.5V-15.2Q-113.7 -19.9 -111.8 -23.4Q-110 -26.8 -106.6 -28.7Q-103.3 -30.6 -98.8 -30.6Q-94.4 -30.6 -91.2 -28.6Q-88 -26.7 -86.2 -23.2Q-84.4 -19.8 -84.4 -15.2V-12.7H-106Q-105.9 -9.6 -103.7 -7.7Q-101.6 -5.8 -98.5 -5.8Q-95.3 -5.8 -93.8 -7.1Q-92.3 -8.5 -91.5 -10.2L-85.3 -7Q-86.2 -5.4 -87.8 -3.6Q-89.3 -1.7 -92 -0.5Q-94.6 0.8 -98.7 0.8ZM-106 -18.3H-92Q-92.3 -20.9 -94.1 -22.4Q-95.9 -24 -98.9 -24Q-101.9 -24 -103.7 -22.4Q-105.5 -20.9 -106 -18.3ZM-65.4 0.8Q-69 0.8 -72.1 -0.9Q-75.2 -2.7 -77 -6.1Q-78.9 -9.5 -78.9 -14.4V-15.4Q-78.9 -20.2 -77 -23.6Q-75.2 -27.1 -72.1 -28.8Q-69 -30.6 -65.4 -30.6Q-62.7 -30.6 -60.9 -30Q-59.1 -29.3 -57.9 -28.4Q-56.8 -27.4 -56.2 -26.3H-55.1V-42H-47.6V0H-55V-3.6H-56.1Q-57.1 -1.9 -59.2 -0.5Q-61.4 0.8 -65.4 0.8ZM-63.2 -5.8Q-59.7 -5.8 -57.3 -8Q-55 -10.3 -55 -14.6V-15.2Q-55 -19.5 -57.3 -21.8Q-59.6 -24 -63.2 -24Q-66.6 -24 -69 -21.8Q-71.3 -19.5 -71.3 -15.2V-14.6Q-71.3 -10.3 -69 -8Q-66.6 -5.8 -63.2 -5.8ZM-27 0.8Q-30.5 0.8 -33.6 -0.9Q-36.7 -2.7 -38.6 -6.1Q-40.4 -9.5 -40.4 -14.4V-15.4Q-40.4 -20.2 -38.6 -23.6Q-36.7 -27.1 -33.6 -28.8Q-30.6 -30.6 -27 -30.6Q-24.3 -30.6 -22.4 -30Q-20.6 -29.3 -19.5 -28.4Q-18.3 -27.4 -17.7 -26.3H-16.7V-42H-9.1V0H-16.5V-3.6H-17.6Q-18.6 -1.9 -20.8 -0.5Q-22.9 0.8 -27 0.8ZM-24.7 -5.8Q-21.2 -5.8 -18.9 -8Q-16.5 -10.3 -16.5 -14.6V-15.2Q-16.5 -19.5 -18.8 -21.8Q-21.2 -24 -24.7 -24Q-28.2 -24 -30.5 -21.8Q-32.9 -19.5 -32.9 -15.2V-14.6Q-32.9 -10.3 -30.5 -8Q-28.2 -5.8 -24.7 -5.8ZM-0.5 0V-29.8H7.1V0ZM3.3 -33.2Q1.2 -33.2 -0.2 -34.6Q-1.6 -35.9 -1.6 -38Q-1.6 -40.2 -0.2 -41.5Q1.2 -42.8 3.3 -42.8Q5.4 -42.8 6.8 -41.5Q8.1 -40.2 8.1 -38Q8.1 -35.9 6.8 -34.6Q5.4 -33.2 3.3 -33.2ZM27 0Q24.1 0 22.3 -1.8Q20.4 -3.7 20.4 -6.7V-23.5H13V-29.8H20.4V-39H28V-29.8H36.2V-23.5H28V-8Q28 -6.2 29.7 -6.2H35.4V0Z';
  const FOX = 'M48.1 0V-23.5H40.6V-29.8H48.1V-35.3Q48.1 -38.3 49.9 -40.2Q51.8 -42 54.7 -42H62.5V-35.8H57.4Q55.7 -35.8 55.7 -34V-29.8H63.5V-23.5H55.7V0ZM83.7 0.8Q79.3 0.8 75.7 -1Q72.2 -2.8 70.1 -6.2Q68.1 -9.6 68.1 -14.4V-15.4Q68.1 -20.2 70.1 -23.6Q72.2 -27 75.7 -28.8Q79.3 -30.6 83.7 -30.6Q88.1 -30.6 91.7 -28.8Q95.2 -27 97.3 -23.6Q99.3 -20.2 99.3 -15.4V-14.4Q99.3 -9.6 97.3 -6.2Q95.2 -2.8 91.7 -1Q88.1 0.8 83.7 0.8ZM83.7 -5.9Q87.2 -5.9 89.5 -8.1Q91.7 -10.4 91.7 -14.6V-15.2Q91.7 -19.4 89.5 -21.6Q87.2 -23.9 83.7 -23.9Q80.2 -23.9 77.9 -21.6Q75.7 -19.4 75.7 -15.2V-14.6Q75.7 -10.4 77.9 -8.1Q80.2 -5.9 83.7 -5.9ZM103.8 0 114.6 -15 103.9 -29.8H112.7L119.5 -19.9H120.6L127.3 -29.8H136.1L125.4 -15L136.2 0H127.3L120.6 -10H119.5L112.7 0Z';
  const GOLD = '#FFB23E';
  const word = (a, b, colour) => `<path d="${a}" fill="${C}"/><path d="${b}" fill="${colour}"/>`;
  // Also used at the top of the app.
  window.WORDMARKS = { rabbit: word(REDDIT, RABBITHOLE, O), fox: word(REDDIT__, FOX, O), plane: word(READ, VENTURE, GOLD), '': word(REDDIT_, STORIES, O) };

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

  // The Readventure logo comes to life: the book opens, the paper airplane flies out along its dotted trail, the logo is
  // complete for a moment with its name, then the airplane is off and the book closes. In the logo's own coordinates.
  function flight(canvas, post, nextFrame) {
  const C = '#FFF7E8', SHADE = '#D8CDB6', GOLD = '#FFB23E';
  const ctx = canvas.getContext('2d');
  const STAR = new Path2D('M0-1C.12-.25 .25-.12 1 0 .25 .12 .12 .25 0 1-.12 .25-.25 .12-1 0-.25-.12-.12-.25 0-1Z');
  const WINGS = new Path2D('M424 84 272 150 322 178ZM424 84 330 232 366 196 402 214Z');
  const FOLD = new Path2D('M424 84 322 178 330 232Z');
  const PAGE = new Path2D('M0 70C44 32 110 22 172 34V-36C110 -48 44 -38 0 0Z'); // the right one; the left one is mirrored
  const STARS = [[130, 150, 13], [400, 284, 10], [236, 84, 11], [140, 262, 10], [336, 276, 8]];
  const fill = (path, colour) => { ctx.fillStyle = colour; ctx.fill(path); };
  const group = (paint) => { ctx.save(); paint(); ctx.restore(); };
  const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const ease = (x) => x * x * (3 - 2 * x);

  // The way out of the book to the airplane's place in the logo, and on past the edge; as points at even distances.
  const way = [];
  let place = 0; // how far along it the logo's place is
  {
    const parts = [
      [256, 336, 262, 310, 284, 280, 277, 230], [277, 230, 270, 181, 198, 180, 193, 228], [193, 228, 188, 272, 238, 286, 275, 262],
      [275, 262, 298, 249, 308, 227, 326, 205], [326, 205, 380, 138, 520, -20, 640, -170],
    ];
    let last = [256, 336], left = 0;
    parts.forEach(([a, b, c, d, e, f, g, h], n) => {
      if (n === 4) place = way.length;
      for (let i = 0; i <= 200; i++) {
        const t = i / 200, u = 1 - t;
        const x = u ** 3 * a + 3 * u * u * t * c + 3 * u * t * t * e + t ** 3 * g, y = u ** 3 * b + 3 * u * u * t * d + 3 * u * t * t * f + t ** 3 * h;
        left += Math.hypot(x - last[0], y - last[1]);
        last = [x, y];
        while (left >= 1) { way.push([x, y]); left -= 1; }
      }
    });
  }
  const at = (s) => way[Math.max(0, Math.min(way.length - 1, Math.round(s)))];

  const OUT = 0.45, THERE = 1.45, AWAY = 1.95, GONE = 2.4, END = 2.75;
  const HEADING = Math.atan2(84 - 205, 424 - 326); // from the back of the fold to the nose
  let k, dpr, midX, midY, name;
  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const gone = seg(t, AWAY, GONE);
    const s = place * (1 - (1 - seg(t, OUT, THERE)) ** 1.8) + (way.length - place) * gone ** 1.7;
    const shut = 1 - ease(seg(t, GONE - 0.15, END - 0.03));
    group(() => {
      ctx.translate(midX, midY); ctx.scale(k, k); ctx.translate(-256, -372);
      STARS.forEach(([x, y, r], i) => {
        const u = t - 0.75 - i * 0.13;
        if (u <= 0) return;
        const size = r * (1 - Math.exp(-7 * u) * Math.cos(12 * u)) * (1 - ease(seg(t, GONE - 0.2, GONE + 0.1)));
        group(() => { ctx.translate(x, y); ctx.scale(size, size); fill(STAR, GOLD); });
      });
      // The trail fades from the book on once the airplane is off.
      for (let d = (place - 13) % 21; d < Math.min(s - 8, place); d += 21) {
        const [x, y] = at(d);
        ctx.globalAlpha = 1 - seg(gone * 1.5 - d / place * 0.5, 0, 0.5);
        ctx.beginPath(); ctx.arc(x, y, 4.8, 0, 7); ctx.fillStyle = GOLD; ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (t > OUT && gone < 1) group(() => {
        const [x, y] = at(s), [x1, y1] = at(s - 14), [x2, y2] = at(s + 14);
        const turn = Math.atan2(y2 - y1, x2 - x1) - HEADING;
        const size = 0.25 + 0.75 * ease(seg(t, OUT, THERE)) - 0.35 * gone;
        // The back of its fold is on the trail and it points along it.
        ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); ctx.translate(-326, -205);
        fill(WINGS, C); fill(FOLD, SHADE);
      });
      // The book: its pages swing open around the spine and close again.
      const u = t - 0.05, open = u > 0 ? (1 - Math.exp(-7 * u) * Math.cos(11 * u)) * shut : 0;
      if (open > 0.001) group(() => {
        const nudge = t > OUT ? 7 * Math.exp(-9 * (t - OUT)) * Math.sin(22 * (t - OUT)) : 0; // the airplane kicks off
        ctx.translate(256, 350 + nudge);
        const tall = Math.min(1, open * 2.5);
        for (const side of [-1, 1]) group(() => { ctx.scale(side * open, tall); fill(PAGE, C); });
        ctx.fillStyle = '#C9BFA8'; ctx.fillRect(-3 * Math.min(1, open), 0, 6 * Math.min(1, open), 68 * tall);
      });
    });
    ctx.globalAlpha = ease(seg(t, 0.9, 1.25)) * (1 - ease(seg(t, AWAY + 0.1, GONE)));
    if (ctx.globalAlpha) group(() => {
      ctx.translate(midX, midY + 125 * k); ctx.scale(k * 0.9, k * 0.9);
      fill(name[0], '#F4EFE6'); fill(name[1], GOLD);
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

  // The fox: two eyes light up in the dark, come closer and blink. Then the light finds his face, from the nose to the ears,
  // he tilts his head, blinks and steps back until only his eyes are left, and they close. Shapes as in lib/fox.js.
  function prowl(canvas, post, nextFrame) {
  const ORANGE = '#FF4D0A', WHITE = '#FFFFFF', GREY = '#DCDDE0', INK = '#101114';
  const ctx = canvas.getContext('2d');
  const FACE = new Path2D('M0 -72C10 -73 20 -76 28 -82C38 -106 54 -126 76 -138C84 -112 84 -86 78 -62C86 -46 92 -28 104 -12C98 -12 94 -12 90 -13C94 -3 96 5 101 13C94 12 89 10 84 8C85 17 85 24 88 32C80 29 74 26 69 22C56 34 40 44 27 58C18 68 9 73 0 74Z');
  const CHEEK = new Path2D('M0 50C12 46 18 34 26 22C36 8 50 -2 66 -4C64 2 63 5 60 9C70 4 80 -4 90 -13C94 -3 96 5 101 13C94 12 89 10 84 8C85 17 85 24 88 32C80 29 74 26 69 22C56 34 40 44 27 58C18 68 9 73 0 74Z');
  const JAW = new Path2D('M0 74C9 73 18 68 27 58C40 44 56 34 69 22C74 26 80 29 88 32C85 24 85 17 84 8C74 16 60 22 46 32C32 42 20 58 0 62Z');
  const EAR = new Path2D('M42 -76C46 -94 56 -108 69 -119C72 -100 71 -84 66 -68C58 -74 50 -77 42 -76Z');
  const EYE = new Path2D('M21 -7C28 -21 46 -26 60 -14C52 -3 34 0 21 -7Z');
  const NOSE = new Path2D('M-13 46C-6 42 6 42 13 46C11 54 5 59 0 61C-5 59-11 54-13 46Z');
  const fill = (path, colour) => { ctx.fillStyle = colour; ctx.fill(path); };
  const group = (paint) => { ctx.save(); paint(); ctx.restore(); };
  const both = (paint) => { for (const side of [1, -1]) group(() => { ctx.scale(side, 1); paint(); }); };
  const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const ease = (x) => x * x * (3 - 2 * x);
  const mix = (a, b, x) => a + (b - a) * x;

  const WAKE = 0.2, COME = 1.05, THERE = 1.8, BACK = 2.6, DARK = 3.1, SHUT = 3.4, END = 3.65;
  // How far the lids are open: they wake slowly, blink twice and close at the end.
  const blink = (t, at) => 1 - 0.94 * Math.max(0, 1 - Math.abs(t - at) / 0.085);
  const lids = (t) => ease(seg(t, WAKE, WAKE + 0.3)) * blink(t, 0.86) * blink(t, 2.26) * (1 - ease(seg(t, SHUT, END - 0.06)));
  const LID = new Path2D('M21 -9C31 -4 47 -4 60 -13');
  let k, dpr, midX, midY, name;
  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const near = ease(seg(t, WAKE, THERE)) * (1 - ease(seg(t, BACK, SHUT)));
    const light = ease(seg(t, COME, THERE)) * (1 - ease(seg(t, BACK, DARK)));
    // Four soft steps towards us, and back: his head goes up and down and a little from side to side.
    const walk = seg(t, WAKE, THERE) * (1 - seg(t, THERE - 0.15, THERE)) + 0.7 * seg(t, BACK, BACK + 0.1) * (1 - seg(t, SHUT - 0.2, SHUT));
    const u = t - THERE - 0.05, tilt = u > 0 ? 0.1 * (1 - Math.exp(-7 * u) * Math.cos(10 * u)) * (1 - ease(seg(t, BACK - 0.1, BACK + 0.25))) : 0;
    const open = lids(t), size = mix(0.62, 1.45, near);
    group(() => {
      // His eyes start and end where the main button will be.
      ctx.translate(midX + k * 5 * walk * Math.sin(t * 8.5), midY + k * (mix(12.5 * 0.62, -48, near) - 5 * walk * Math.abs(Math.sin(t * 8.5))));
      ctx.scale(k * size, k * size); ctx.rotate(tilt);
      if (light > 0) {
        both(() => fill(FACE, ORANGE));
        ctx.fillStyle = ORANGE; ctx.fillRect(-3, -71, 6, 116);
        both(() => { fill(CHEEK, WHITE); fill(JAW, GREY); fill(EAR, INK); });
        ctx.fillStyle = WHITE; ctx.fillRect(-1, 50, 2, 12);
        ctx.fillStyle = GREY; ctx.fillRect(-1, 62, 2, 11);
        fill(NOSE, INK);
        // The dark lies over him and gives way from the nose outwards.
        const g = ctx.createRadialGradient(0, 34, 0, 0, 10, 175);
        g.addColorStop(0, `rgba(0,0,0,${1 - seg(light, 0, 0.55)})`);
        g.addColorStop(0.5, `rgba(0,0,0,${1 - seg(light, 0.15, 0.85)})`);
        g.addColorStop(1, `rgba(0,0,0,${1 - seg(light, 0.35, 1)})`);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = g; ctx.fillRect(-120, -150, 240, 240);
        ctx.globalCompositeOperation = 'source-over';
      }
      if (light > 0.5 && open < 0.5) { // the closed eye
        ctx.globalAlpha = 1 - open * 2; ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        both(() => ctx.stroke(LID));
        ctx.globalAlpha = 1;
      }
      if (open < 0.01) return;
      const glow = 1 - ease(seg(light, 0.3, 1));
      both(() => {
        ctx.translate(41, -11);
        if (glow > 0) for (const [r, a] of [[78, 0.3], [34, 0.5]]) {
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r), s = glow * open * a * (0.94 + 0.06 * Math.sin(t * 13));
          g.addColorStop(0, `rgba(255,150,30,${s})`); g.addColorStop(0.35, `rgba(255,120,20,${s * 0.45})`); g.addColorStop(1, 'rgba(255,95,10,0)');
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.globalCompositeOperation = 'source-over';
        }
        ctx.scale(1, open); ctx.translate(-41, 11);
        if (light > 0.5) ctx.globalAlpha = seg(open, 0.1, 0.45); // the closed eye takes over
        fill(EYE, `rgb(255,${mix(255, 196, glow)},${mix(255, 74, glow)})`);
        // Slits in the dark, round in the light
        ctx.beginPath(); ctx.ellipse(41, -12.5, mix(7.6, 2.8, glow), mix(7.6, 8.6, glow), 0, 0, 7); ctx.fillStyle = INK; ctx.fill();
      });
    });
    ctx.globalAlpha = ease(seg(t, 1.5, 1.85)) * (1 - ease(seg(t, BACK, BACK + 0.35)));
    if (ctx.globalAlpha) group(() => {
      ctx.translate(midX, midY + 125 * k); ctx.scale(k * 0.9, k * 0.9);
      fill(name[0], '#F4EFE6'); fill(name[1], '#FF5F1F');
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

  const logo = localStorage.getItem('slideStyle'), plane = logo === 'plane', fox = logo === 'fox';
  const el = document.createElement('div');
  el.className = 'splash';
  el.setAttribute('aria-hidden', 'true');
  const canvas = el.appendChild(document.createElement('canvas'));
  document.body.append(el);
    // On the home screen iOS grows the app to the full screen a moment later (see style.css): aim for that from the start.
  const tall = navigator.standalone && innerWidth === screen.width ? Math.max(innerHeight, screen.height) : innerHeight;
  // The airplane leaves over the edge of the screen, so its canvas reaches up there.
  const at = tall - Math.max(tall * .46, 444); // the middle of the hole: where the main button will be, see --home-y in style.css
  const k = Math.min(innerWidth, 430) / 560, w = plane ? innerWidth : Math.ceil(560 * k), up = Math.ceil(plane ? at : 400 * k), h = up + Math.ceil(170 * k);
  canvas.style.cssText = `position:absolute;left:${(innerWidth - w) / 2}px;top:${at - up}px;width:${w}px;height:${h}px`;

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
  const show = window.offMain(plane ? flight : fox ? prowl : scene, canvas, finish);
  show.post({ k, w, h, midX: w / 2, midY: up, dpr: Math.min(devicePixelRatio, 3), name: plane ? [READ, VENTURE] : fox ? [REDDIT__, FOX] : [REDDIT, RABBITHOLE] });
  el.addEventListener('pointerdown', finish);
  setTimeout(finish, 6500);
})();
