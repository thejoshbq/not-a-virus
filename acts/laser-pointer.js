// Act: Laser Pointer — the player drags a red laser dot; three black cats chase it. Lead the cats
// into the balloons; each pop drops one letter of the sign into the name bar. A fourth cat ignores
// the dot and stares at the wall. No timer, no fail state; a skip link goes straight to the card.
// Fields: title, intro, lines[] (one per pop), wall[] (staring-cat lines), caught, finale, sign,
//         skip, headline, subline, message[], footer.

const css = `
  #act-root { min-height: 100vh; display: flex; flex-direction: column; align-items: center; gap: 16px;
    padding: 24px 10px 56px; background: #1d1830; font-family: 'Courier New', ui-monospace, monospace; }
  .lp-title { color: #f6e7c1; font-weight: 900; letter-spacing: 3px; font-size: 20px; text-align: center; }
  .lp-title em { color: #ff3b3b; font-style: normal; text-shadow: 0 0 8px rgba(255,59,59,0.8); }
  .lp-name { display: flex; gap: 6px; justify-content: center; min-height: 40px; }
  .lp-slot { width: 32px; height: 38px; border: 3px dashed #6b5d8c; border-radius: 6px; color: #1d1830; font-weight: 900;
    font-size: 22px; line-height: 32px; text-align: center; }
  .lp-slot.on { border: 3px solid #111; background: #fff8ea; box-shadow: 0 3px 0 #ffcf3f; animation: lp-pop 380ms cubic-bezier(.2,1.6,.4,1); }
  .lp-stage { position: relative; width: min(440px, 95vw); height: 380px; border: 5px solid #0d0a18; border-radius: 14px;
    overflow: hidden; background: #e9cf9f; }
  .lp-stage canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: none; }
  .lp-say { width: min(440px, 95vw); text-align: center; color: #f6e7c1; font-size: 14px; min-height: 38px; font-weight: 700; line-height: 1.35; }
  .lp-skip { background: none; border: 0; color: #a99cc4; font: 700 12px 'Courier New', monospace; text-decoration: underline;
    cursor: pointer; padding: 6px; margin-top: -10px; }
  .lp-card { width: min(430px, 94vw); background: #fffdf5; border: 5px solid #111; border-radius: 22px; padding: 24px 22px;
    color: #111; text-align: center; box-shadow: 0 8px 0 #ff3b3b; display: none; font-family: 'Trebuchet MS', 'Segoe UI', sans-serif; }
  .lp-card.show { display: block; animation: lp-pop 600ms cubic-bezier(.2,1.6,.4,1); }
  .lp-card h1 { font-size: 27px; line-height: 1.15; margin-bottom: 8px; color: #c0283a; }
  .lp-sub { font-size: 15px; font-weight: 700; margin-bottom: 14px; }
  .lp-card p { font-size: 15px; line-height: 1.55; margin-bottom: 10px; }
  .lp-foot { font-size: 11px; opacity: 0.7; margin-top: 12px; letter-spacing: 1px; }
  .lp-confetti { position: fixed; inset: 0; pointer-events: none; z-index: 20; }
  @keyframes lp-pop { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .lp-card.show, .lp-slot.on { animation: none; } }
`;

const PAL = { k: '#111111', K: '#2b2b33', y: '#ffd23f', p: '#ff9fb8', w: '#ffffff' };
const CAT = [ // side view, facing right
  '...........k.k',
  '...........kkk',
  'k.........kkyk',
  'k.........kkkk',
  '.k.kkkkkkkkkkp',
  '..kkkkkkkkkk..',
  '..kkkkkkkkkk..',
  '..kkkkkkkkk...',
  '..k.k....k.k..',
  '..k.k....k.k..',
];
const CAT_RUN = [
  '...........k.k',
  '...........kkk',
  '..........kkyk',
  '.k........kkkk',
  'k..kkkkkkkkkkp',
  '..kkkkkkkkkk..',
  '..kkkkkkkkkk..',
  '..kkkkkkkkk...',
  '.k..k.....kk..',
  'k....k...k..k.',
];
const LOAF = [ // sitting, back to the viewer
  '.k......k.',
  '.kk....kk.',
  '.kkkkkkkk.',
  '.kkkkkkkk.',
  '..kkkkkk..',
  '.kkkkkkkk.',
  'kkkkkkkkkk',
  'kkkkkkkkkk',
  'kkkkkkkkkk',
  '.kkkkkkkk.',
];
const BALLOON_COLS = ['#ff3f8e', '#3b9cff', '#ffcf3f', '#4cc26a', '#a970ff', '#ff8a3d', '#22c1c3', '#ff5a5a'];
const DEFAULT_LINES = [
  'POP. the cats are thrilled. the cats have no idea what just happened.',
  'another one. one cat is now suspicious of balloons in general.',
  'POP. that one was an accident. the cat will claim it was not.',
  'halfway there. the cats are breathing very hard for animals who sleep 16 hours a day.',
  'POP. one cat skidded on the floor and is pretending that was on purpose.',
  'last one. everyone is very proud. nobody caught the dot.',
];
const DEFAULT_WALL = [
  'that cat is not interested in the dot. that cat is watching the wall. something is there.',
  'still watching the wall. she says to mind your business.',
  'she has seen things on that wall you would not believe.',
];

function sprite(rows, cell, flip) {
  const cv = document.createElement('canvas');
  cv.width = rows[0].length * cell; cv.height = rows.length * cell;
  const c = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!PAL[ch]) return;
    c.fillStyle = PAL[ch];
    const xx = flip ? (row.length - 1 - x) : x;
    c.fillRect(xx * cell, y * cell, cell, cell);
  }));
  return cv;
}

function render(root, p) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const test = /[?&]lasertest\b/.test(location.search);
  const sign = String(p.sign || p.name || 'YAY').toUpperCase().replace(/[^A-Z0-9!]/g, '').slice(0, 8) || 'YAY';
  const lines = Array.isArray(p.lines) && p.lines.length ? p.lines : DEFAULT_LINES;
  const wall = Array.isArray(p.wall) && p.wall.length ? p.wall : DEFAULT_WALL;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const title = el('div', 'lp-title');
  if (p.title) title.textContent = p.title; else { title.append('LASER '); title.appendChild(el('em', null, 'POINTER')); }
  const nameBar = el('div', 'lp-name');
  const slots = [...sign].map(() => nameBar.appendChild(el('div', 'lp-slot')));
  const stage = el('div', 'lp-stage');
  const cv = el('canvas'); stage.appendChild(cv);
  const say = el('div', 'lp-say', p.intro || 'drag the red dot. the cats will chase it. steer them into the balloons.');
  say.setAttribute('aria-live', 'polite');
  const skip = el('button', 'lp-skip', p.skip || 'skip to the card'); skip.type = 'button';
  const card = el('div', 'lp-card');
  card.append(el('h1', null, p.headline || ''), el('div', 'lp-sub', p.subline || ''));
  (Array.isArray(p.message) ? p.message : []).forEach((t) => card.appendChild(el('p', null, t)));
  card.appendChild(el('div', 'lp-foot', p.footer || ''));
  root.append(title, nameBar, stage, say, skip, card);

  const ctx = cv.getContext('2d');
  let W = 400, H = 380;
  const WALL_H = 74;
  function resize() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  resize();
  window.addEventListener('resize', resize);

  const SPR = { idleR: sprite(CAT, 3, false), idleL: sprite(CAT, 3, true), runR: sprite(CAT_RUN, 3, false),
    runL: sprite(CAT_RUN, 3, true), loaf: sprite(LOAF, 3, false) };

  // Balloons sit on the floor area in two rows, at normalized positions.
  const n = sign.length;
  const balloons = [...sign].map((ch, i) => {
    const row = i % 2, col = Math.floor(i / 2), cols = Math.ceil(n / 2);
    const nx = 0.14 + (cols === 1 ? 0.36 : (0.72 * col) / (cols - 1)) + (row ? 0.06 : -0.02);
    const ny = row ? 0.78 : 0.44;
    return { i, ch, nx: Math.min(0.88, nx), ny, color: BALLOON_COLS[i % BALLOON_COLS.length], popped: false, ph: i * 1.3, burst: 0 };
  });
  const bx = (b) => b.nx * W, by = (b, t) => b.ny * H + Math.sin(t * 1.6 + b.ph) * 5;

  const cats = [
    { x: W * 0.30, y: WALL_H + 34, vx: 0, vy: 0, max: 150, acc: 420, face: 1, pounce: 0, hat: false },
    { x: W * 0.45, y: WALL_H + 30, vx: 0, vy: 0, max: 185, acc: 520, face: 1, pounce: 0, hat: false },
    { x: W * 0.60, y: WALL_H + 36, vx: 0, vy: 0, max: 215, acc: 600, face: -1, pounce: 0, hat: false },
  ];
  const starer = { nx: 0.86, y: WALL_H - 6 };
  const dot = { x: W * 0.5, y: H * 0.62, shown: true, lastMove: 0, touched: false };

  let t = 0, popped = 0, done = false, wallIdx = 0, wallSaid = false, caughtSaid = false, last = performance.now();
  const parts = [];

  function blip(freq, dur = 0.08, type = 'square', vol = 0.05, slide = 0) {
    try {
      const ac = window.__tone;
      if (!ac || ac.state !== 'running' || reduce) return;
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = type; const now = ac.currentTime;
      o.frequency.setValueAtTime(freq, now);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + dur);
      o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.start(now); o.stop(now + dur + 0.02);
    } catch { /* sound is optional */ }
  }

  function setDot(x, y) {
    dot.x = Math.max(8, Math.min(W - 8, x)); dot.y = Math.max(WALL_H + 8, Math.min(H - 8, y));
    dot.lastMove = t; dot.touched = true; caughtSaid = false;
    if (!wallSaid && Math.hypot(dot.x - starer.nx * W, dot.y - (starer.y + 20)) < 70) {
      wallSaid = true; say.textContent = wall[0];
    }
  }
  function fromEvent(ev) {
    const r = cv.getBoundingClientRect();
    const lift = ev.pointerType === 'touch' ? 34 : 0; // keep the dot visible above the finger
    return [ev.clientX - r.left, ev.clientY - r.top - lift];
  }
  cv.addEventListener('pointerdown', (ev) => {
    const [x, y] = fromEvent(ev);
    const sx = starer.nx * W, sy = starer.y + 15;
    if (Math.hypot(ev.clientX - cv.getBoundingClientRect().left - sx, ev.clientY - cv.getBoundingClientRect().top - sy) < 34) {
      say.textContent = wall[wallIdx++ % wall.length]; blip(300, 0.1, 'triangle', 0.04); return;
    }
    try { cv.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
    setDot(x, y);
  });
  cv.addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse' && !ev.buttons) return;
    const [x, y] = fromEvent(ev); setDot(x, y);
  });
  document.addEventListener('keydown', (ev) => {
    if (done) return;
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[ev.key];
    if (!k) return;
    ev.preventDefault(); setDot(dot.x + k[0] * 24, dot.y + k[1] * 24);
  });

  function pop(b) {
    b.popped = true; b.burst = 0.001; popped++;
    const s = slots[b.i]; s.textContent = b.ch; s.classList.add('on');
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      parts.push({ x: bx(b), y: by(b, t), vx: Math.cos(a) * (60 + Math.random() * 80), vy: Math.sin(a) * (60 + Math.random() * 80), life: 0.6, c: b.color });
    }
    blip(900, 0.05, 'square', 0.06, -700); setTimeout(() => blip(500, 0.06, 'triangle', 0.04), 60);
    if (popped >= balloons.length) finale();
    else say.textContent = lines[Math.min(popped - 1, lines.length - 1)];
  }

  function stepCats(dt) {
    cats.forEach((c, i) => {
      let tx = dot.x, ty = dot.y;
      if (!dot.touched && !done) { c.vx *= 0.8; c.vy *= 0.8; return; } // the cats wait for the first move
      if (done) { tx = W / 2 + (i - 1) * 60; ty = H - 46; }
      const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1;
      const arrive = Math.min(1, d / 50);
      let sp = c.max * arrive * (c.pounce > 0 ? 1.9 : 1);
      const wx = (dx / d) * sp - c.vx, wy = (dy / d) * sp - c.vy;
      const wm = Math.hypot(wx, wy) || 1, a = Math.min(wm, c.acc * dt * (c.pounce > 0 ? 2 : 1));
      c.vx += (wx / wm) * a; c.vy += (wy / wm) * a;
      // keep the cats from stacking on one another
      cats.forEach((o) => {
        if (o === c) return;
        const ox = c.x - o.x, oy = c.y - o.y, od = Math.hypot(ox, oy);
        if (od > 0 && od < 34) { c.vx += (ox / od) * 260 * dt; c.vy += (oy / od) * 260 * dt; }
      });
      // soft walls
      const m = 22;
      if (c.x < m) c.vx += (m - c.x) * 20 * dt;
      if (c.x > W - m) c.vx -= (c.x - (W - m)) * 20 * dt;
      if (c.y < WALL_H + 14) c.vy += (WALL_H + 14 - c.y) * 20 * dt;
      if (c.y > H - 16) c.vy -= (c.y - (H - 16)) * 20 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (Math.abs(c.vx) > 8) c.face = c.vx > 0 ? 1 : -1;
      c.pounce = Math.max(0, c.pounce - dt);
      if (!done && d < 70 && d > 20 && c.pounce === 0 && Math.random() < dt * 1.5) { c.pounce = 0.35; blip(700 + i * 90, 0.04, 'triangle', 0.03); }
      if (!done) balloons.forEach((b) => { if (!b.popped && Math.hypot(c.x - bx(b), c.y - by(b, t) - 8) < 26) pop(b); });
    });
    if (!done && dot.touched && t - dot.lastMove > 3 && !caughtSaid && popped < balloons.length) {
      const near = cats.filter((c) => Math.hypot(c.x - dot.x, c.y - dot.y) < 40).length;
      if (near >= 2) { caughtSaid = true; say.textContent = p.caught || 'the cats have the dot surrounded. they do not know what to do next. move it.'; }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // wall and window
    ctx.fillStyle = '#5b4b8a'; ctx.fillRect(0, 0, W, WALL_H);
    ctx.fillStyle = '#4a3c74'; for (let x = 0; x < W; x += 28) ctx.fillRect(x, 0, 4, WALL_H);
    ctx.fillStyle = '#fff8ea'; ctx.fillRect(18, 12, 70, 46); ctx.fillStyle = '#22305a'; ctx.fillRect(23, 17, 60, 36);
    ctx.fillStyle = '#fff8ea'; ctx.fillRect(51, 17, 4, 36); ctx.fillStyle = '#fff4c4'; ctx.fillRect(68, 22, 8, 8);
    ctx.fillStyle = '#c9a27a'; ctx.fillRect(0, WALL_H - 6, W, 6);
    // floor boards
    ctx.fillStyle = '#e9cf9f'; ctx.fillRect(0, WALL_H, W, H - WALL_H);
    ctx.fillStyle = 'rgba(140,90,40,0.18)';
    for (let y = WALL_H + 34; y < H; y += 34) ctx.fillRect(0, y, W, 2);
    ctx.fillStyle = 'rgba(192,71,90,0.85)'; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.64, W * 0.34, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8a0a8'; ctx.lineWidth = 4; ctx.stroke();
    // the cat watching the wall
    const sx = starer.nx * W;
    ctx.drawImage(SPR.loaf, Math.round(sx - 15), Math.round(starer.y - 4));
    ctx.fillStyle = '#111'; ctx.fillRect(sx + 12, starer.y + 22, 10, 4); ctx.fillRect(sx + 20, starer.y + 14, 4, 10);
    // balloons
    balloons.forEach((b) => {
      const x = bx(b), y = by(b, t);
      if (b.popped) return;
      ctx.strokeStyle = 'rgba(60,40,30,0.7)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, y + 18); ctx.quadraticCurveTo(x + 6, y + 30, x, y + 40); ctx.stroke();
      ctx.fillStyle = b.color; ctx.beginPath(); ctx.ellipse(x, y, 15, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(x - 5, y - 7, 4, 6, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '900 14px Courier New, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.ch, x, y + 1);
    });
    parts.forEach((q) => { ctx.globalAlpha = Math.max(0, q.life / 0.6); ctx.fillStyle = q.c; ctx.fillRect(q.x - 2, q.y - 2, 5, 5); });
    ctx.globalAlpha = 1;
    // cats (draw lower ones last)
    [...cats].sort((a, b) => a.y - b.y).forEach((c) => {
      const moving = Math.hypot(c.vx, c.vy) > 30 && Math.floor(t * 8) % 2 === 0;
      const img = c.face > 0 ? (moving ? SPR.runR : SPR.idleR) : (moving ? SPR.runL : SPR.idleL);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 12, 18, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(img, Math.round(c.x - 21), Math.round(c.y - 18));
      if (c.hat) {
        const hx = c.x + (c.face > 0 ? 14 : -14), hy = c.y - 22;
        ctx.fillStyle = '#ff3f8e'; ctx.beginPath(); ctx.moveTo(hx - 7, hy + 6); ctx.lineTo(hx + 7, hy + 6); ctx.lineTo(hx, hy - 12); ctx.fill();
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(hx - 2, hy - 15, 5, 5);
      }
    });
    // the dot
    if (!done && dot.shown) {
      const pulse = reduce ? 1 : 1 + Math.sin(t * 10) * 0.15;
      ctx.fillStyle = 'rgba(255,40,40,0.25)'; ctx.beginPath(); ctx.arc(dot.x, dot.y, 12 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff2020'; ctx.beginPath(); ctx.arc(dot.x, dot.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd0d0'; ctx.fillRect(dot.x - 1, dot.y - 2, 2, 2);
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    stepCats(dt);
    for (let k = parts.length - 1; k >= 0; k--) {
      const q = parts[k]; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 200 * dt; q.life -= dt;
      if (q.life <= 0) parts.splice(k, 1);
    }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---- confetti
  function startConfetti() {
    if (reduce) return;
    const fx = document.createElement('canvas'); fx.className = 'lp-confetti';
    fx.width = innerWidth; fx.height = innerHeight; document.body.appendChild(fx);
    const f = fx.getContext('2d');
    const cols = ['#ff3b3b', '#ffcf3f', '#111111', '#ffffff', '#3b9cff'];
    const bits = Array.from({ length: 150 }, (_, i) => ({ x: Math.random() * fx.width, y: -Math.random() * fx.height * 0.6,
      vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, r: 4 + Math.random() * 5, c: cols[i % cols.length], rot: Math.random() * 6 }));
    (function step() {
      f.clearRect(0, 0, fx.width, fx.height);
      let alive = 0;
      bits.forEach((c) => {
        c.x += c.vx; c.y += c.vy; c.rot += 0.1; if (c.y < fx.height + 20) alive++;
        f.save(); f.translate(c.x, c.y); f.rotate(c.rot); f.fillStyle = c.c; f.fillRect(-c.r / 2, -c.r / 4, c.r, c.r / 2); f.restore();
      });
      if (alive) requestAnimationFrame(step); else fx.remove();
    })();
  }

  function finale() {
    if (done) return;
    done = true; skip.style.display = 'none';
    balloons.forEach((b) => { if (!b.popped) { b.popped = true; slots[b.i].textContent = b.ch; slots[b.i].classList.add('on'); } });
    cats.forEach((c) => { c.hat = true; });
    say.textContent = p.finale || 'all popped. the dot has left the building. the cats are calling it a win.';
    [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => blip(f, 0.14, 'triangle'), i * 110));
    startConfetti();
    setTimeout(() => {
      card.classList.add('show');
      setTimeout(() => card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }), 250);
    }, 1100);
  }
  skip.addEventListener('click', () => finale());

  if (test) window.__laser = { get popped() { return popped; }, get done() { return done; }, balloons, cats, dot,
    get W() { return W; }, get H() { return H; }, bpos: (b) => [bx(b), by(b, t)] };
}

export default { css, render };
