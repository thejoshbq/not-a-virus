// Act: Corgi Roundup — herd five sheep into the party pen with a corgi that follows the pointer.
// Tap the corgi and it sploots. No timer, no fail state. All five in: victory lap, then the card.
// Fields: title, sign, intro, sploot, sheep_lines[], finale, skip, headline, subline, message[], footer.

const css = `
  #act-root { min-height: 100vh; display: flex; flex-direction: column; align-items: center; gap: 20px;
    padding: 26px 12px 56px; background: #f6efdc;
    background-image: radial-gradient(#ead9b4 1.5px, transparent 2px); background-size: 20px 20px;
    font-family: Georgia, 'Times New Roman', serif; color: #4a3520; }
  .cr-wrap { width: min(560px, 96vw); }
  .cr-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; margin-bottom: 10px; }
  .cr-title { font-size: clamp(22px, 6vw, 30px); font-weight: 700; font-style: italic; color: #7a4a1c; }
  .cr-sign { background: #c98a4b; color: #fff8e8; font: 700 14px Georgia, serif; padding: 6px 12px; border-radius: 4px;
    box-shadow: 0 3px 0 #8a5a2b; transform: rotate(-2deg); white-space: nowrap; }
  .cr-field { position: relative; border-radius: 18px; overflow: hidden; touch-action: none; cursor: crosshair;
    box-shadow: 0 7px 0 #6f9a4a, 0 14px 24px rgba(74,53,32,0.22); outline: none; }
  .cr-field:focus-visible { box-shadow: 0 7px 0 #6f9a4a, 0 0 0 4px #c98a4b; }
  .cr-field canvas { display: block; width: 100%; height: auto; }
  .cr-say { min-height: 24px; margin-top: 14px; font-style: italic; font-size: 16px; text-align: center; }
  .cr-skip { display: block; margin: 4px auto 0; background: none; border: 0; color: #7a4a1c; font: italic 13px Georgia, serif;
    text-decoration: underline; cursor: pointer; padding: 6px; }
  .cr-card { width: min(440px, 94vw); background: #fffaf0; border: 3px solid #c98a4b; border-radius: 18px; padding: 24px 22px;
    text-align: center; box-shadow: 0 6px 0 #e3c39a; display: none; }
  .cr-card.show { display: block; animation: cr-pop 600ms cubic-bezier(.2,1.6,.4,1); }
  .cr-card h1 { font-family: Georgia, 'Times New Roman', serif; font-size: 27px; line-height: 1.15; margin-bottom: 8px; color: #d0563a; }
  .cr-sub { font-size: 16px; font-weight: 700; margin-bottom: 14px; }
  .cr-card p { font-size: 15px; line-height: 1.55; margin-bottom: 10px; }
  .cr-foot { font-size: 11px; opacity: 0.7; margin-top: 12px; letter-spacing: 1px; }
  .cr-confetti { position: fixed; inset: 0; pointer-events: none; z-index: 5; }
  @keyframes cr-pop { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .cr-card.show { animation: none; } }
`;

const W = 360, H = 260;
const PEN = { x: 262, y: 70, w: 86, h: 120 };
const GATE = { y0: 102, y1: 158 };
const START = [[90, 70], [150, 140], [70, 130], [190, 60], [140, 215]];

function render(root, p) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOTAL = START.length;
  const lines = Array.isArray(p.sheep_lines) && p.sheep_lines.length ? p.sheep_lines
    : ['baa.', 'baa (sarcastic).', 'this one says happy birthday.', 'one sheep would like to speak to a manager.', ''];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const wrap = el('div', 'cr-wrap');
  const top = el('div', 'cr-top');
  const signTxt = p.sign || 'IN THE PEN';
  const sign = el('div', 'cr-sign');
  top.append(el('div', 'cr-title', p.title || 'Corgi Roundup'), sign);
  const field = el('div', 'cr-field');
  field.tabIndex = 0;
  field.setAttribute('role', 'application');
  field.setAttribute('aria-label', 'Meadow. Steer the corgi with the pointer or the arrow keys to herd the sheep into the pen.');
  const cv = document.createElement('canvas');
  field.appendChild(cv);
  const say = el('div', 'cr-say');
  say.setAttribute('aria-live', 'polite');
  const skip = el('button', 'cr-skip', p.skip || 'skip to the party'); skip.type = 'button';
  wrap.append(top, field, say, skip);

  const card = el('div', 'cr-card');
  card.append(el('h1', null, p.headline || ''), el('div', 'cr-sub', p.subline || ''));
  (Array.isArray(p.message) ? p.message : []).forEach((t) => card.appendChild(el('p', null, t)));
  card.appendChild(el('div', 'cr-foot', p.footer || ''));
  root.append(wrap, card);

  // crisp canvas at any pixel density
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const dog = { x: 60, y: 200, tx: 60, ty: 200, face: 1, sploot: 0, lap: 0 };
  const sheep = START.map(([x, y], i) => ({ x, y, vx: 0, vy: 0, in: false, ph: i }));
  const keys = new Set();
  let penned = 0, done = false, t = 0, msgT = 0;

  const setSign = () => { sign.textContent = `${signTxt}: ${penned} / ${TOTAL}`; };
  const msg = (s, ms = 2400) => { say.textContent = s; msgT = ms / 1000; };
  const inPen = (x, y) => x > PEN.x && x < PEN.x + PEN.w && y > PEN.y && y < PEN.y + PEN.h;

  function blip(freq, dur = 0.08, type = 'triangle', vol = 0.05) {
    try {
      const ac = window.__tone;
      if (!ac || ac.state !== 'running' || reduce) return;
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      o.connect(g); g.connect(ac.destination);
      const n = ac.currentTime;
      g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.0001, n + dur);
      o.start(n); o.stop(n + dur + 0.02);
    } catch { /* sound is optional */ }
  }
  const baa = () => { blip(330, 0.09, 'sawtooth', 0.025); setTimeout(() => blip(300, 0.14, 'sawtooth', 0.02), 90); };

  // ---- input
  function toField(e) {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  }
  field.addEventListener('pointermove', (e) => { [dog.tx, dog.ty] = toField(e); });
  field.addEventListener('pointerdown', (e) => {
    const [x, y] = toField(e);
    if (Math.hypot(x - dog.x, y - dog.y) < 22) { splootNow(); return; }
    dog.tx = x; dog.ty = y;
  });
  field.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) { keys.add(k); e.preventDefault(); }
    else if (k === ' ' || k === 'enter') { splootNow(); e.preventDefault(); }
  });
  field.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  field.addEventListener('blur', () => keys.clear());

  function splootNow() {
    if (dog.sploot || done) return;
    dog.sploot = 1.6; dog.tx = dog.x; dog.ty = dog.y;
    msg(p.sploot || 'sploot break. non-negotiable.');
    blip(196, 0.25, 'sine', 0.06);
  }

  // ---- simulation
  function step(dt) {
    t += dt;
    if (msgT > 0 && (msgT -= dt) <= 0 && !done) say.textContent = '';
    // keyboard steering moves the target point
    if (keys.size && !done) {
      let kx = 0, ky = 0;
      if (keys.has('arrowleft') || keys.has('a')) kx -= 1;
      if (keys.has('arrowright') || keys.has('d')) kx += 1;
      if (keys.has('arrowup') || keys.has('w')) ky -= 1;
      if (keys.has('arrowdown') || keys.has('s')) ky += 1;
      dog.tx = dog.x + kx * 30; dog.ty = dog.y + ky * 30;
    }
    if (dog.sploot > 0) {
      dog.sploot = Math.max(0, dog.sploot - dt);
    } else if (done) {
      dog.lap += dt * (reduce ? 1.2 : 2.6);
      dog.x = 140 + Math.cos(dog.lap) * 100; dog.y = 135 + Math.sin(dog.lap) * 72;
      dog.face = -Math.sign(Math.sin(dog.lap)) || 1;
    } else {
      const dx = dog.tx - dog.x, dy = dog.ty - dog.y, d = Math.hypot(dx, dy);
      if (d > 2) { const s = Math.min(d, 150 * dt); dog.x += dx / d * s; dog.y += dy / d * s; if (Math.abs(dx) > 1) dog.face = Math.sign(dx); }
      dog.x = Math.max(12, Math.min(W - 12, dog.x)); dog.y = Math.max(14, Math.min(H - 10, dog.y));
      if (inPen(dog.x, dog.y)) dog.x = PEN.x - 1; // corgis wait outside the pen
    }
    sheep.forEach((s) => {
      const ox = s.x;
      const oy = s.y;
      if (!s.in) {
        const dx = s.x - dog.x, dy = s.y - dog.y, d = Math.hypot(dx, dy) || 1;
        if (d < 70 && !dog.sploot) { const f = (70 - d) / 70 * 260; s.vx += dx / d * f * dt; s.vy += dy / d * f * dt; }
        s.vx += Math.sin(t * 0.7 + s.ph * 2) * 6 * dt; s.vy += Math.cos(t * 0.9 + s.ph) * 6 * dt;
        // Soft walls: sheep drift off the field edge so the corgi can always get behind them.
        const EDGE = 34, PUSH = 9;
        if (s.x < EDGE) s.vx += (EDGE - s.x) * PUSH * dt;
        if (s.y < EDGE) s.vy += (EDGE - s.y) * PUSH * dt;
        if (s.y > H - EDGE) s.vy -= (s.y - (H - EDGE)) * PUSH * dt;
        if (s.x > W - EDGE) s.vx -= (s.x - (W - EDGE)) * PUSH * dt;
      } else {
        s.vx += Math.sin(t * 1.3 + s.ph) * 4 * dt; s.vy += Math.cos(t * 1.1 + s.ph * 3) * 4 * dt;
        if (s.x < PEN.x + 30) s.vx += 30 * dt; // amble away from the gate
      }
      sheep.forEach((o) => {
        if (o === s || o.in !== s.in) return;
        const ex = s.x - o.x, ey = s.y - o.y, e = Math.hypot(ex, ey);
        if (e < 22 && e > 0) { s.vx += ex / e * 60 * dt; s.vy += ey / e * 60 * dt; }
      });
      s.vx *= 0.94; s.vy *= 0.94;
      const sp = Math.hypot(s.vx, s.vy); if (sp > 70) { s.vx *= 70 / sp; s.vy *= 70 / sp; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.in) {
        s.x = Math.max(PEN.x + 12, Math.min(PEN.x + PEN.w - 12, s.x));
        s.y = Math.max(PEN.y + 12, Math.min(PEN.y + PEN.h - 10, s.y));
        return;
      }
      s.x = Math.max(12, Math.min(W - 12, s.x)); s.y = Math.max(14, Math.min(H - 10, s.y));
      if (!inPen(s.x, s.y)) return;
      if (ox <= PEN.x && s.y > GATE.y0 && s.y < GATE.y1) {
        s.in = true; penned++; setSign(); baa();
        msg(lines[(penned - 1) % lines.length] || '');
        if (penned >= TOTAL) finish();
      } else {
        s.x = ox; s.y = oy; s.vx *= -0.5; s.vy *= -0.5; // bounced off the fence
      }
    });
  }

  function finish() {
    if (done) return;
    done = true;
    sheep.forEach((s, i) => {
      if (s.in) return;
      s.in = true; s.x = PEN.x + 20 + (i % 3) * 22; s.y = PEN.y + 24 + Math.floor(i / 3) * 34;
    });
    penned = TOTAL; setSign();
    say.textContent = p.finale || 'all sheep accounted for. the corgi is doing a victory lap.';
    skip.style.display = 'none';
    [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => blip(f, 0.14), i * 110));
    startConfetti();
    setTimeout(() => {
      card.classList.add('show');
      setTimeout(() => card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }), 250);
    }, 900);
  }
  skip.addEventListener('click', finish);

  // ---- drawing (storybook shapes, not pixels)
  function hat(x, y) {
    ctx.fillStyle = '#e0457b'; ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.lineTo(x, y - 12); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y - 12, 2.5, 0, 7); ctx.fill();
  }
  function drawSheep(s) {
    const moving = Math.hypot(s.vx, s.vy) > 8;
    const bob = reduce ? 0 : Math.sin(t * 6 + s.ph) * (moving ? 1.5 : 0.3);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 9, 12, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3b2b22'; ctx.fillRect(s.x - 7, s.y + 3, 3, 7); ctx.fillRect(s.x + 4, s.y + 3, 3, 7);
    ctx.fillStyle = '#fffdf6';
    [[-7, 0], [0, -4], [7, 0], [-3, 3], [4, 3], [0, 0]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(s.x + dx, s.y + dy + bob, 7, 0, 7); ctx.fill(); });
    ctx.strokeStyle = '#e6dccb'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y + bob, 11, 0.2, 2.9); ctx.stroke();
    const right = s.vx >= 0;
    const hx = s.x + (right ? 10 : -10);
    ctx.fillStyle = '#3b2b22'; ctx.beginPath(); ctx.ellipse(hx, s.y - 2 + bob, 5, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + (right ? 2 : -2), s.y - 4 + bob, 1.4, 0, 7); ctx.fill();
    if (s.in) hat(hx, s.y - 7 + bob);
  }
  function drawDog() {
    const flat = dog.sploot > 0;
    const moving = done || Math.hypot(dog.tx - dog.x, dog.ty - dog.y) > 4;
    const run = flat || reduce ? 0 : Math.sin(t * 18) * (moving ? 2 : 0);
    ctx.save(); ctx.translate(dog.x, dog.y); ctx.scale(dog.face, 1);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(0, 9, 18, 4, 0, 0, 7); ctx.fill();
    if (flat) { // sploot: flat body, back legs straight out behind
      ctx.fillStyle = '#e8913a'; ctx.beginPath(); ctx.ellipse(0, 4, 17, 6, 0, 0, 7); ctx.fill();
      ctx.fillRect(-26, 3, 10, 4); ctx.fillRect(-26, 6, 10, 3);
      ctx.fillStyle = '#fff8ee'; ctx.beginPath(); ctx.ellipse(4, 7, 10, 3, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(17, 0);
    } else {
      ctx.fillStyle = '#c46f1f';
      ctx.fillRect(-13, 2, 4, 7 + run); ctx.fillRect(-6, 2, 4, 7 - run); ctx.fillRect(6, 2, 4, 7 + run); ctx.fillRect(11, 2, 4, 7 - run);
      ctx.fillStyle = '#e8913a'; ctx.beginPath(); ctx.ellipse(0, -1, 17, 8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff8ee'; ctx.beginPath(); ctx.ellipse(5, 3, 10, 4, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-17, -4, 4, 0, 7); ctx.fill(); // fluffy back end
      ctx.save(); ctx.translate(17, -7);
    }
    ctx.fillStyle = '#e8913a';
    ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-4, -16); ctx.lineTo(1, -6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1, -6); ctx.lineTo(6, -16); ctx.lineTo(8, -3); ctx.fill();
    ctx.fillStyle = '#ff9cb6'; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(-3.5, -12); ctx.lineTo(-1, -6); ctx.fill();
    ctx.fillStyle = '#e8913a'; ctx.beginPath(); ctx.arc(1, -1, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff8ee'; ctx.beginPath(); ctx.ellipse(5, 2, 6, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2b1b10'; ctx.beginPath(); ctx.arc(10, 1, 2, 0, 7); ctx.fill();
    if (flat) ctx.fillRect(1, -3, 4, 1.5);
    else { ctx.beginPath(); ctx.arc(3, -3, 1.6, 0, 7); ctx.fill(); }
    if (done || flat) { ctx.fillStyle = '#ff7a9a'; ctx.beginPath(); ctx.ellipse(7, 6, 2, 3, 0, 0, 7); ctx.fill(); }
    if (done) hat(0, -14);
    ctx.restore(); ctx.restore();
  }
  function draw() {
    ctx.fillStyle = '#a9d982'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#9ccd76';
    for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.ellipse((i * 97) % W, (i * 53) % H, 9, 3, 0, 0, 7); ctx.fill(); }
    [[30, 30], [320, 230], [210, 20], [25, 235], [120, 100]].forEach(([x, y]) => {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(x, y, 1, 0, 7); ctx.fill();
    });
    ctx.fillStyle = '#c8e8a5'; ctx.fillRect(PEN.x, PEN.y, PEN.w, PEN.h);
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(PEN.x, GATE.y0); ctx.lineTo(PEN.x, PEN.y); ctx.lineTo(PEN.x + PEN.w, PEN.y);
    ctx.lineTo(PEN.x + PEN.w, PEN.y + PEN.h); ctx.lineTo(PEN.x, PEN.y + PEN.h); ctx.lineTo(PEN.x, GATE.y1); ctx.stroke();
    ctx.fillStyle = '#8a5a2b'; [PEN.y, GATE.y0, GATE.y1, PEN.y + PEN.h].forEach((y) => ctx.fillRect(PEN.x - 3, y - 3, 6, 6));
    ctx.fillStyle = '#7a4a1c'; ctx.font = 'italic bold 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('PARTY PEN', PEN.x + PEN.w / 2, PEN.y - 6);
    ctx.fillStyle = 'rgba(122,74,28,.55)'; ctx.fillText('gate \u2192', PEN.x - 24, GATE.y0 - 6);
    [...sheep].sort((a, b) => a.y - b.y).forEach(drawSheep);
    drawDog();
  }

  // ---- confetti
  let fx = null, fctx = null, confettiOn = false;
  const confetti = [];
  function startConfetti() {
    if (reduce) return;
    fx = document.createElement('canvas'); fx.className = 'cr-confetti';
    fx.width = innerWidth; fx.height = innerHeight; document.body.appendChild(fx);
    fctx = fx.getContext('2d');
    const cols = ['#e0457b', '#ffd23f', '#e8913a', '#7fbf5a', '#ffffff'];
    for (let i = 0; i < 150; i++) {
      confetti.push({ x: Math.random() * fx.width, y: -Math.random() * fx.height * 0.6, vx: (Math.random() - 0.5) * 2,
        vy: 2 + Math.random() * 3, r: 4 + Math.random() * 5, c: cols[i % cols.length], rot: Math.random() * 6 });
    }
    confettiOn = true;
  }
  function stepConfetti() {
    fctx.clearRect(0, 0, fx.width, fx.height);
    let alive = 0;
    confetti.forEach((c) => {
      c.x += c.vx; c.y += c.vy; c.rot += 0.1;
      if (c.y < fx.height + 20) alive++;
      fctx.save(); fctx.translate(c.x, c.y); fctx.rotate(c.rot);
      fctx.fillStyle = c.c; fctx.fillRect(-c.r / 2, -c.r / 4, c.r, c.r / 2); fctx.restore();
    });
    if (!alive) { confettiOn = false; fx.remove(); }
  }

  let last = performance.now();
  function frame(now) {
    step(Math.min(0.05, (now - last) / 1000)); last = now;
    draw();
    if (confettiOn) stepConfetti();
    requestAnimationFrame(frame);
  }
  // Test hook for scripted play-throughs only: /?herdtest#code=...
  if (/[?&]herdtest\b/.test(location.search)) window.__herd = { dog, sheep, PEN, GATE, get done() { return done; } };
  setSign();
  msg(p.intro || 'move your finger or mouse. the corgi follows it. the sheep do not like the corgi.', 6000);
  requestAnimationFrame(frame);
}

export default { css, render };
