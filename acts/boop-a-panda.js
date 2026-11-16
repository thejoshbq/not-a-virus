// Act: Boop-a-Panda — pandas pop out of bamboo bushes; boop them gently. A panda eating bamboo
// is busy, and the red panda is not a panda. No timer, no fail state. After enough boops every
// panda pops up in a party hat, the middle row spells the sign, and the card shows below.
// Fields: brand, hiscore, goal, intro, lines[], busy, red, finale, sign, skip, headline, subline, message[], footer.

const css = `
  #act-root { min-height: 100vh; display: flex; flex-direction: column; align-items: center; gap: 22px;
    padding: 28px 12px 56px; background: #eaf6e1;
    background-image: repeating-linear-gradient(90deg, transparent 0 34px, rgba(63,174,73,0.08) 34px 40px);
    font-family: 'Courier New', ui-monospace, monospace; }
  .bp-cab { width: min(400px, 95vw); background: linear-gradient(180deg, #3a3a3a, #141414); border-radius: 22px 22px 10px 10px;
    padding: 14px 14px 16px; box-shadow: 0 10px 0 #000, 0 22px 34px rgba(0,0,0,0.35); }
  .bp-marq { background: #fff; color: #111; text-align: center; font-weight: 900; letter-spacing: 4px; font-size: 22px;
    border-radius: 10px; padding: 8px 0; box-shadow: inset 0 -4px 0 #cfcfcf; }
  .bp-marq em { color: #2bb673; font-style: normal; }
  .bp-hud { display: flex; justify-content: space-between; color: #eee; font-size: 12px; font-weight: 700; margin: 10px 2px 6px; letter-spacing: 1px; }
  .bp-meter { display: flex; gap: 3px; margin-bottom: 10px; }
  .bp-meter i { flex: 1; height: 12px; background: #2a2a2a; border-radius: 3px; }
  .bp-meter i.on { background: linear-gradient(90deg, #7ed957, #3fae49); box-shadow: inset 0 -3px 0 #2c8a3a; }
  .bp-field { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; border: 5px solid #000; border-radius: 10px; padding: 18px 10px 10px;
    background: #a8dd8a; background-image: repeating-linear-gradient(90deg, transparent 0 22px, rgba(60,140,60,0.25) 22px 26px); }
  .bp-hole { position: relative; height: 84px; overflow: hidden; cursor: pointer; border: 0; padding: 0; background: none;
    touch-action: manipulation; -webkit-tap-highlight-color: transparent; font: inherit; }
  .bp-hole:focus-visible { outline: 3px solid #fff; outline-offset: 2px; border-radius: 8px; }
  .bp-hole:after { content: ''; position: absolute; left: 2%; right: 2%; bottom: 0; height: 26px; z-index: 2;
    background: radial-gradient(circle at 20% 60%, #3fae49 11px, transparent 12px), radial-gradient(circle at 50% 40%, #2c8a3a 13px, transparent 14px),
      radial-gradient(circle at 80% 60%, #3fae49 11px, transparent 12px); }
  .bp-p { position: absolute; left: 50%; bottom: -70px; width: 58px; height: 54px; margin-left: -29px; background: #fff;
    border-radius: 28px 28px 22px 22px; transition: bottom 0.15s; z-index: 1; border: 2px solid #222; }
  .bp-hole.up .bp-p { bottom: 10px; }
  .bp-p i { position: absolute; display: block; }
  .bp-p .ear { top: -8px; width: 17px; height: 17px; background: #111; border-radius: 50%; z-index: -1; }
  .bp-p .ear.l { left: -2px; } .bp-p .ear.r { right: -2px; }
  .bp-p .pt { top: 16px; width: 15px; height: 17px; background: #111; border-radius: 50%; }
  .bp-p .pt.l { left: 10px; transform: rotate(25deg); } .bp-p .pt.r { right: 10px; transform: rotate(-25deg); }
  .bp-p .ey { top: 21px; width: 5px; height: 5px; background: #fff; border-radius: 50%; }
  .bp-p .ey.l { left: 16px; } .bp-p .ey.r { right: 16px; }
  .bp-p .no { top: 34px; left: 23px; width: 10px; height: 6px; background: #111; border-radius: 50%; }
  .bp-p .ck { top: 34px; width: 9px; height: 5px; background: #ffa3bf; border-radius: 50%; opacity: 0; transition: opacity 0.1s; }
  .bp-p .ck.l { left: 4px; } .bp-p .ck.r { right: 4px; }
  .bp-p .bam { top: 32px; left: 32px; width: 30px; height: 6px; background: #3fae49; border-radius: 3px; transform: rotate(-20deg);
    display: none; box-shadow: 8px 0 0 -1px #2c8a3a; }
  .bp-p .sign { top: -8px; left: 50%; transform: translateX(-50%); background: #fff; color: #111; font-weight: 900; font-size: 22px;
    line-height: 1; padding: 3px 8px; border: 3px solid #111; border-radius: 5px; display: none; z-index: 3; font-style: normal; }
  .bp-p .hat { top: -24px; left: 18px; width: 0; height: 0; border-left: 11px solid transparent; border-right: 11px solid transparent;
    border-bottom: 22px solid #ff3f8e; display: none; }
  .bp-p .hat:after { content: ''; position: absolute; left: -4px; top: -6px; width: 8px; height: 8px; background: #ffd23f; border-radius: 50%; }
  .bp-hole.booped .bp-p .ck { opacity: 1; }
  .bp-hole.booped .bp-p .ey { height: 2px; top: 23px; }
  .bp-hole.booped .bp-p { animation: bp-squish 0.3s; }
  @keyframes bp-squish { 40% { transform: scale(1.12, 0.86); } }
  .bp-hole.munch .bp-p .bam { display: block; }
  .bp-hole.red .bp-p { background: #d9622b; border-color: #7a2e10; }
  .bp-hole.red .bp-p .ear { background: #7a2e10; }
  .bp-hole.red .bp-p .pt { background: #fff; width: 10px; height: 8px; top: 25px; transform: none; }
  .bp-hole.red .bp-p .ey { background: #2a1208; width: 6px; height: 6px; top: 18px; }
  .bp-hole.sign .bp-p .sign, .bp-hole.party .bp-p .hat { display: block; }
  .bp-hole.party { overflow: visible; }
  .bp-heart { position: absolute; left: 50%; top: 4px; margin-left: -8px; color: #ff3f8e; font-size: 20px; pointer-events: none;
    animation: bp-up 0.7s forwards; z-index: 4; }
  @keyframes bp-up { to { transform: translateY(-38px); opacity: 0; } }
  .bp-say { text-align: center; color: #eee; font-size: 13px; min-height: 34px; margin-top: 10px; font-weight: 700; line-height: 1.3; }
  .bp-skip { display: block; margin: 4px auto 0; background: none; border: 0; color: #cfcfcf; font: 700 12px inherit;
    font-family: inherit; text-decoration: underline; cursor: pointer; padding: 6px; }
  .bp-card { width: min(430px, 94vw); background: #fffdf5; border: 5px solid #111; border-radius: 22px; padding: 24px 22px;
    color: #111; text-align: center; box-shadow: 0 8px 0 #3fae49; display: none; font-family: 'Trebuchet MS', 'Segoe UI', sans-serif; }
  .bp-card.show { display: block; animation: bp-pop 600ms cubic-bezier(.2,1.6,.4,1); }
  .bp-card h1 { font-size: 27px; line-height: 1.15; margin-bottom: 8px; color: #e0407f; }
  .bp-sub { font-size: 15px; font-weight: 700; margin-bottom: 14px; }
  .bp-card p { font-size: 15px; line-height: 1.55; margin-bottom: 10px; }
  .bp-foot { font-size: 11px; opacity: 0.7; margin-top: 12px; letter-spacing: 1px; }
  .bp-confetti { position: fixed; inset: 0; pointer-events: none; z-index: 5; }
  @keyframes bp-pop { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) {
    .bp-card.show, .bp-hole.booped .bp-p, .bp-heart { animation: none; }
    .bp-p { transition: none; }
  }
`;

function render(root, p) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GOAL = Math.max(5, Math.min(20, Number(p.goal) || 10));
  const lines = Array.isArray(p.lines) && p.lines.length ? p.lines : [
    'boop received.', 'she did a little roll.', 'that panda is now blushing.', 'a panda has put down its bamboo for you.',
    'panda morale: high.', 'the pandas are talking about you. nicely.', 'one panda fell over. on purpose.',
    'two more pandas are on their way. slowly.', 'one more.',
  ];
  const sign = String(p.sign || p.name || 'YAY').toUpperCase().slice(0, 3).padEnd(3, '!');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const cab = el('div', 'bp-cab');
  const marq = el('div', 'bp-marq');
  if (p.brand) marq.textContent = p.brand;
  else { marq.append('BOOP-A-'); marq.appendChild(el('em', null, 'PANDA')); }
  const hud = el('div', 'bp-hud');
  const hudL = el('span');
  hud.append(hudL, el('span', null, p.hiscore || 'HI-SCORE: YOU 999999'));
  const meter = el('div', 'bp-meter');
  for (let i = 0; i < GOAL; i++) meter.appendChild(el('i'));
  const field = el('div', 'bp-field');
  const say = el('div', 'bp-say', p.intro || 'pandas are shy. boop them gently.');
  say.setAttribute('aria-live', 'polite');
  const skip = el('button', 'bp-skip', p.skip || 'skip to the party'); skip.type = 'button';
  cab.append(marq, hud, meter, field, say, skip);

  const card = el('div', 'bp-card');
  card.append(el('h1', null, p.headline || ''), el('div', 'bp-sub', p.subline || ''));
  (Array.isArray(p.message) ? p.message : []).forEach((t) => card.appendChild(el('p', null, t)));
  card.appendChild(el('div', 'bp-foot', p.footer || ''));
  root.append(cab, card);

  const holes = [...Array(9)].map((_, i) => {
    const h = el('button', 'bp-hole'); h.type = 'button';
    h.setAttribute('aria-label', `Bush ${i + 1}`);
    const pd = el('div', 'bp-p');
    ['sign', 'hat', 'ear l', 'ear r', 'pt l', 'pt r', 'ey l', 'ey r', 'no', 'ck l', 'ck r', 'bam'].forEach((c) => pd.appendChild(el('i', c)));
    h.appendChild(pd); field.appendChild(h); return h;
  });

  let boops = 0, done = false, spawn = 0, sinceOdd = 2;
  const downTimers = new Map();

  function blip(freq, dur = 0.08, type = 'square', vol = 0.05) {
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
  function setHud() {
    hudL.textContent = `BOOPS ${String(boops).padStart(2, '0')}/${GOAL}`;
    [...meter.children].forEach((m, i) => { m.className = i < boops ? 'on' : ''; });
  }
  function hide(h) { if (!done) h.className = 'bp-hole'; }
  function pop() {
    if (done) return;
    const free = holes.filter((h) => !h.classList.contains('up'));
    if (free.length) {
      const h = free[Math.floor(Math.random() * free.length)];
      // Busy and red pandas show up now and then, never back to back.
      let kind = '';
      if (sinceOdd >= 2) { const r = Math.random(); if (boops >= 1 && r < 0.14) kind = ' red'; else if (r < 0.28) kind = ' munch'; }
      sinceOdd = kind ? 0 : sinceOdd + 1;
      h.className = 'bp-hole up' + kind;
      clearTimeout(downTimers.get(h));
      downTimers.set(h, setTimeout(() => { if (!h.classList.contains('booped')) hide(h); }, kind ? 1200 : 1600));
      blip(kind === ' red' ? 180 : 260 + Math.random() * 60, 0.04, 'triangle', 0.03);
    }
    spawn = setTimeout(pop, 520 + Math.random() * 380);
  }

  holes.forEach((h) => h.addEventListener('click', () => {
    if (done || !h.classList.contains('up') || h.classList.contains('booped')) return;
    if (h.classList.contains('red')) {
      say.textContent = p.red || "that's a red panda. not a panda. different department.";
      blip(140, 0.18, 'sawtooth', 0.04); h.className = 'bp-hole'; return;
    }
    if (h.classList.contains('munch')) {
      say.textContent = p.busy || 'this panda is eating. do not boop the panda while it is eating.';
      blip(170, 0.15, 'sawtooth', 0.035); h.className = 'bp-hole'; return;
    }
    h.classList.add('booped');
    const heart = el('span', 'bp-heart', '\u2665'); h.appendChild(heart);
    clearTimeout(downTimers.get(h));
    setTimeout(() => { heart.remove(); hide(h); }, 650);
    boops++;
    setHud();
    blip(620 + boops * 40, 0.07); setTimeout(() => blip(880 + boops * 40, 0.07), 60);
    say.textContent = boops >= GOAL ? '' : lines[(boops - 1) % lines.length];
    if (boops >= GOAL) finale();
  }));

  // ---- confetti
  let fx = null, fctx = null, confettiOn = false;
  const confetti = [];
  function startConfetti() {
    if (reduce) return;
    fx = document.createElement('canvas'); fx.className = 'bp-confetti';
    fx.width = innerWidth; fx.height = innerHeight; document.body.appendChild(fx);
    fctx = fx.getContext('2d');
    const cols = ['#ff3f8e', '#ffd23f', '#3fae49', '#111111', '#ffffff'];
    for (let i = 0; i < 150; i++) {
      confetti.push({ x: Math.random() * fx.width, y: -Math.random() * fx.height * 0.6, vx: (Math.random() - 0.5) * 2,
        vy: 2 + Math.random() * 3, r: 4 + Math.random() * 5, c: cols[i % cols.length], rot: Math.random() * 6 });
    }
    confettiOn = true;
    requestAnimationFrame(stepConfetti);
  }
  function stepConfetti() {
    if (!confettiOn) return;
    fctx.clearRect(0, 0, fx.width, fx.height);
    let alive = 0;
    confetti.forEach((c) => {
      c.x += c.vx; c.y += c.vy; c.rot += 0.1;
      if (c.y < fx.height + 20) alive++;
      fctx.save(); fctx.translate(c.x, c.y); fctx.rotate(c.rot);
      fctx.fillStyle = c.c; fctx.fillRect(-c.r / 2, -c.r / 4, c.r, c.r / 2); fctx.restore();
    });
    if (!alive) { confettiOn = false; fx.remove(); return; }
    requestAnimationFrame(stepConfetti);
  }

  function finale() {
    if (done) return;
    done = true;
    clearTimeout(spawn);
    downTimers.forEach((tm) => clearTimeout(tm));
    boops = Math.max(boops, GOAL); setHud();
    skip.style.display = 'none';
    holes.forEach((h) => { h.className = 'bp-hole'; });
    setTimeout(() => {
      holes.forEach((h, i) => {
        const letter = i >= 3 && i <= 5 ? sign[i - 3] : '';
        h.querySelector('.sign').textContent = letter;
        h.className = 'bp-hole up booped party' + (letter ? ' sign' : '');
      });
      say.textContent = p.finale || 'every panda reports for the party. even the slow one.';
      [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => blip(f, 0.14, 'triangle'), i * 110));
      startConfetti();
      setTimeout(() => {
        card.classList.add('show');
        setTimeout(() => card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }), 250);
      }, 700);
    }, 500);
  }

  skip.addEventListener('click', finale);
  setHud();
  spawn = setTimeout(pop, 700);
}

export default { css, render };
