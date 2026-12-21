// Act: Off the Table — a black cat sits behind a row of things on a table. Tap a thing and the
// cat swats it off. The box is not for swatting (the cat sits in it), and the jar is saved for
// last. When the jar goes over, letter tiles spill and spell the sign. No timer, no fail state.
// Fields: title, intro, lines{teacup,plant,pen,remote,glass,candle}, box, jar_early, last, finale,
//         sign, skip, headline, subline, message[], footer.

const css = `
  #act-root { min-height: 100vh; display: flex; flex-direction: column; align-items: center; gap: 22px;
    padding: 26px 10px 56px; background: #1d1830; font-family: 'Courier New', ui-monospace, monospace; }
  .ot-title { color: #f6e7c1; font-weight: 900; letter-spacing: 3px; font-size: 20px; text-align: center; }
  .ot-title em { color: #ffcf3f; font-style: normal; }
  .ot-hud { width: min(440px, 95vw); display: flex; justify-content: space-between; color: #d9cfe9; font-size: 12px;
    font-weight: 700; letter-spacing: 1px; margin-bottom: -14px; }
  .ot-room { position: relative; width: min(440px, 95vw); height: 330px; border: 5px solid #0d0a18; border-radius: 14px;
    overflow: hidden; background: #f3e3c3;
    background-image: repeating-linear-gradient(90deg, transparent 0 26px, rgba(170,120,80,0.10) 26px 30px); user-select: none; }
  .ot-win { position: absolute; left: 7%; top: 20px; width: 92px; height: 78px; background: #22305a; border: 6px solid #fff8ea;
    border-radius: 4px; box-shadow: inset 0 0 0 3px #22305a; overflow: hidden; }
  .ot-win:before { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; width: 5px; margin-left: -2px; background: #fff8ea; }
  .ot-win:after { content: ''; position: absolute; right: 12px; top: 10px; width: 20px; height: 20px; border-radius: 50%;
    background: #fff4c4; box-shadow: -6px 3px 0 0 #22305a inset; }
  .ot-star { position: absolute; width: 3px; height: 3px; background: #fff; }
  .ot-frame { position: absolute; right: 9%; top: 26px; width: 58px; height: 46px; background: #ffcf3f; border: 5px solid #8a5a2b;
    display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; color: #1d1830; }
  .ot-table { position: absolute; left: 0; right: 0; top: 190px; height: 16px; background: #a8683a; border-top: 4px solid #c98a55;
    box-shadow: 0 6px 0 #6e3f1f; z-index: 4; }
  .ot-leg { position: absolute; top: 212px; width: 14px; height: 54px; background: #6e3f1f; z-index: 1; }
  .ot-floor { position: absolute; left: 0; right: 0; top: 262px; bottom: 0; background: #b9854f;
    background-image: repeating-linear-gradient(90deg, transparent 0 58px, rgba(80,40,10,0.25) 58px 61px); }
  .ot-rug { position: absolute; left: 14%; right: 14%; top: 276px; height: 34px; border-radius: 50%; background: #c0475a;
    box-shadow: inset 0 0 0 5px #e8a0a8; }
  .ot-cat { position: absolute; top: 112px; width: 64px; height: 78px; margin-left: -32px; z-index: 2;
    transition: left 0.28s ease-out; pointer-events: none; }
  .ot-cat canvas { width: 64px; height: 78px; image-rendering: pixelated; display: block; }
  .ot-tail { position: absolute; right: -14px; bottom: 6px; width: 22px; height: 40px; border: 7px solid #111;
    border-left: 0; border-bottom: 0; border-radius: 0 26px 0 0; transform-origin: 0 100%; animation: ot-swish 1.6s ease-in-out infinite; }
  @keyframes ot-swish { 50% { transform: rotate(14deg); } }
  .ot-hat { position: absolute; left: 22px; top: -22px; width: 0; height: 0; border-left: 10px solid transparent;
    border-right: 10px solid transparent; border-bottom: 24px solid #ff3f8e; display: none; }
  .ot-hat:after { content: ''; position: absolute; left: -4px; top: -6px; width: 8px; height: 8px; background: #ffd23f; border-radius: 50%; }
  .ot-cat.party .ot-hat { display: block; }
  .ot-cat.inbox { top: 120px; }
  .ot-cat.inbox canvas { clip-path: inset(0 0 58% 0); }
  .ot-cat.inbox .ot-tail { display: none; }
  .ot-paw { position: absolute; top: 140px; width: 20px; height: 14px; margin-left: -10px; background: #111; border-radius: 10px 10px 8px 8px;
    z-index: 6; opacity: 0; pointer-events: none; }
  .ot-paw.go { animation: ot-swat 0.32s ease-in; }
  @keyframes ot-swat { 0% { opacity: 1; transform: translate(26px, -10px); } 60% { opacity: 1; transform: translate(-4px, 22px); }
    100% { opacity: 0; transform: translate(-12px, 26px); } }
  .ot-item { position: absolute; bottom: 140px; width: 11.5%; max-width: 50px; height: auto; transform-origin: 50% 100%; translate: -50% 0; padding: 0; border: 0;
    background: none; cursor: pointer; z-index: 3; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
  .ot-item canvas { width: 100%; height: auto; image-rendering: pixelated; display: block; margin: 0 auto; }
  .ot-item:focus-visible { outline: 3px solid #1d1830; outline-offset: 2px; border-radius: 6px; }
  .ot-item.big canvas { width: 124%; margin-left: -12%; }
  .ot-item.nope { animation: ot-nope 0.35s; }
  @keyframes ot-nope { 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
  .ot-item.fall { pointer-events: none; animation: ot-fall 0.62s cubic-bezier(.5,0,.9,.6) forwards; z-index: 5; }
  @keyframes ot-fall { 0% { transform: none; } 25% { transform: translate(-14px, -12px) rotate(-30deg); }
    100% { transform: translate(-26px, 96px) rotate(-200deg); } }
  .ot-junk { position: absolute; width: 40px; height: 40px; margin-left: -20px; image-rendering: pixelated; z-index: 3; pointer-events: none; }
  .ot-boom { position: absolute; z-index: 7; font-weight: 900; font-size: 15px; color: #fff; background: #e0407f; padding: 2px 6px;
    border: 3px solid #111; transform: rotate(-8deg); pointer-events: none; animation: ot-boom 0.8s forwards; }
  @keyframes ot-boom { 0% { transform: scale(0.4) rotate(-8deg); } 25% { transform: scale(1.1) rotate(-8deg); } 100% { transform: scale(1) rotate(-8deg); opacity: 0; } }
  .ot-tile { position: absolute; top: 272px; width: 30px; height: 32px; margin-left: -15px; background: #fff8ea; border: 3px solid #111;
    border-radius: 5px; color: #111; font-weight: 900; font-size: 19px; line-height: 26px; text-align: center; z-index: 8;
    box-shadow: 0 3px 0 #6e3f1f; transition: left 0.6s cubic-bezier(.2,1.4,.4,1), top 0.6s cubic-bezier(.2,1.4,.4,1), transform 0.6s; }
  .ot-say { width: min(440px, 95vw); text-align: center; color: #f6e7c1; font-size: 14px; min-height: 38px; font-weight: 700;
    line-height: 1.35; margin-top: -8px; }
  .ot-skip { background: none; border: 0; color: #a99cc4; font: 700 12px 'Courier New', monospace; text-decoration: underline;
    cursor: pointer; padding: 6px; margin-top: -14px; }
  .ot-card { width: min(430px, 94vw); background: #fffdf5; border: 5px solid #111; border-radius: 22px; padding: 24px 22px;
    color: #111; text-align: center; box-shadow: 0 8px 0 #ffcf3f; display: none; font-family: 'Trebuchet MS', 'Segoe UI', sans-serif; }
  .ot-card.show { display: block; animation: ot-pop 600ms cubic-bezier(.2,1.6,.4,1); }
  .ot-card h1 { font-size: 27px; line-height: 1.15; margin-bottom: 8px; color: #6a3fb5; }
  .ot-sub { font-size: 15px; font-weight: 700; margin-bottom: 14px; }
  .ot-card p { font-size: 15px; line-height: 1.55; margin-bottom: 10px; }
  .ot-foot { font-size: 11px; opacity: 0.7; margin-top: 12px; letter-spacing: 1px; }
  .ot-confetti { position: fixed; inset: 0; pointer-events: none; z-index: 20; }
  @keyframes ot-pop { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) {
    .ot-card.show, .ot-tail, .ot-item.nope, .ot-paw.go, .ot-boom { animation: none; }
    .ot-item.fall { animation: none; opacity: 0; }
    .ot-cat, .ot-tile { transition: none; }
  }
`;

const PAL = { k: '#111111', K: '#2a2a33', w: '#ffffff', W: '#e6e0d4', s: '#9aa0a6', S: '#5c6168', b: '#3b6fd6', B: '#a8c8ff',
  c: '#bfe6ff', g: '#4caf50', G: '#2e7d32', o: '#c8643c', O: '#8e4024', y: '#ffd23f', Y: '#ff9f1a', r: '#e0404a', p: '#ff9fb8',
  n: '#8a5a2b', N: '#d9a868', m: '#7b4fc0' };

const SPR = {
  cat: [
    '..k........k..',
    '..kk......kk..',
    '..kpk....kpk..',
    '..kpkk..kkpk..',
    '..kkkkkkkkkk..',
    '.kkkkkkkkkkkk.',
    '.kkyykkkkyykk.',
    '.kkykkkkkkykk.',
    '.kkkkkppkkkkk.',
    '..kkkkkkkkkk..',
    '...kkkkkkkk...',
    '..kkkkkkkkkk..',
    '.kkkkkkkkkkkk.',
    '.kkkkkkkkkkkk.',
    '.kkkkkkkkkkkk.',
    '.kkkkkkkkkkkk.',
    '..kkkk..kkkk..',
  ],
  smug: [
    '..k........k..',
    '..kk......kk..',
    '..kpk....kpk..',
    '..kpkk..kkpk..',
    '..kkkkkkkkkk..',
    '.kkkkkkkkkkkk.',
    '.kkkkkkkkkkkk.',
    '.kkyykkkkyykk.',
    '.kkkkkppkkkkk.',
    '..kkkkkkkkkk..',
    '...kkkkkkkk...',
    '..kkkkkkkkkk..',
    '.kkkkkkkkkkkk.',
    '.kkkkkkkkkkkk.',
    '.kkkkkkkkkkkk.',
    '.kkkkkkkkkkkk.',
    '..kkkk..kkkk..',
  ],
  teacup: [
    '............',
    '...s..s.....',
    '....s..s....',
    '...s..s.....',
    '............',
    '.wwwwwwww...',
    '.wppwwppwww.',
    '.wwwwwwww.w.',
    '.wppwwppwww.',
    '..wwwwww....',
    '.WWWWWWWW...',
    '............',
  ],
  plant: [
    '....g...g...',
    '...gGg.gGg..',
    '..gGg..gGgg.',
    '...gGggGg...',
    '....gGGg....',
    '.....GG.....',
    '...oooooo...',
    '...OOOOOO...',
    '....oooo....',
    '....oooo....',
    '.....oo.....',
    '............',
  ],
  pen: [
    '.....bb.....',
    '.....bb.....',
    '....bbbb....',
    '....bwbb....',
    '....bbbb....',
    '....bbbb....',
    '....bbbb....',
    '....bbbb....',
    '....bbbb....',
    '....ssss....',
    '.....ss.....',
    '......s.....',
  ],
  remote: [
    '....KKKK....',
    '....KrrK....',
    '....KKKK....',
    '....KsSK....',
    '....KSsK....',
    '....KKKK....',
    '....KsSK....',
    '....KSsK....',
    '....KKKK....',
    '....KsSK....',
    '....KKKK....',
    '............',
  ],
  glass: [
    '............',
    '...c....c...',
    '...c....c...',
    '...cBBBBc...',
    '...cbBBBc...',
    '...cbbBBc...',
    '...cbbbBc...',
    '...cbbbbc...',
    '...cbbbbc...',
    '...cccccc...',
    '............',
    '............',
  ],
  candle: [
    '.....y......',
    '....yYy.....',
    '....yYy.....',
    '.....y......',
    '.....k......',
    '....mmm.....',
    '....mmm.....',
    '....mmm.....',
    '....mmm.....',
    '...WWWWW....',
    '..WWWWWWW...',
    '............',
  ],
  box: [
    '............',
    '............',
    'nN........Nn',
    '.nN......Nn.',
    '..nnnnnnnn..',
    '..nNNNNNNn..',
    '..nNNnnNNn..',
    '..nNNNNNNn..',
    '..nNNNNNNn..',
    '..nnnnnnnn..',
    '............',
    '............',
  ],
  jar: [
    '...ssssss...',
    '...SSSSSS...',
    '..c......c..',
    '..cyrpbgyc..',
    '..cbgyrpbc..',
    '..cpybgryc..',
    '..cyrpbgyc..',
    '..cgbrypgc..',
    '..cccccccc..',
    '............',
    '............',
    '............',
  ],
};

const DEFAULT_LINES = {
  teacup: 'the teacup is off the table. it was full. it was your tea.',
  plant: 'the plant was thriving. it is now on the floor, still thriving, in a different way.',
  pen: 'one pen, gone. it will turn up under the couch in about three years.',
  remote: 'the remote is down. the batteries went one way and the back went the other.',
  glass: 'a full glass of water. the cat looked right at you the whole time.',
  candle: 'the candle went out on the way down. everyone is fine. the cat is thrilled.',
};
const ORDER = ['teacup', 'plant', 'box', 'jar', 'pen', 'remote', 'glass', 'candle'];
const BOOMS = ['CRASH', 'CLONK', 'THUD', 'CLATTER', 'SPLOOSH', 'BONK'];

function draw(rows, cell) {
  const cv = document.createElement('canvas');
  cv.width = rows[0].length * cell; cv.height = rows.length * cell;
  const ctx = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (PAL[ch]) { ctx.fillStyle = PAL[ch]; ctx.fillRect(x * cell, y * cell, cell, cell); }
  }));
  return cv;
}

function render(root, p) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lines = Object.assign({}, DEFAULT_LINES, p.lines && typeof p.lines === 'object' ? p.lines : {});
  const sign = String(p.sign || p.name || 'YAY').toUpperCase().replace(/[^A-Z0-9!]/g, '').slice(0, 9) || 'YAY';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const test = /[?&]tabletest\b/.test(location.search);

  const title = el('div', 'ot-title');
  if (p.title) title.textContent = p.title; else { title.append('OFF THE '); title.appendChild(el('em', null, 'TABLE')); }
  const hud = el('div', 'ot-hud');
  const hudL = el('span'); const hudR = el('span', null, 'CAT REMORSE: 0%');
  hud.append(hudL, hudR);

  const room = el('div', 'ot-room');
  const win = el('div', 'ot-win');
  [[14, 12], [30, 30], [8, 44], [46, 18], [24, 52]].forEach(([x, y]) => { const s = el('i', 'ot-star'); s.style.left = x + 'px'; s.style.top = y + 'px'; win.appendChild(s); });
  room.append(win, el('div', 'ot-frame', 'MEOW'), el('div', 'ot-floor'), el('div', 'ot-rug'));
  ['6%', '90%'].forEach((l) => { const g = el('div', 'ot-leg'); g.style.left = l; room.appendChild(g); });
  room.appendChild(el('div', 'ot-table'));

  const cat = el('div', 'ot-cat');
  const catCv = draw(SPR.cat, 5); const smugCv = draw(SPR.smug, 5); smugCv.style.display = 'none';
  cat.append(el('div', 'ot-hat'), catCv, smugCv, el('div', 'ot-tail'));
  const paw = el('div', 'ot-paw');
  room.append(cat, paw);

  const items = {};
  const slot = (i) => 7 + i * (86 / (ORDER.length - 1));
  ORDER.forEach((id, i) => {
    const b = el('button', 'ot-item' + (id === 'box' || id === 'jar' ? ' big' : ''));
    b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-label', id === 'glass' ? 'glass of water' : id);
    b.style.left = slot(i) + '%';
    b.appendChild(draw(SPR[id], 4));
    room.appendChild(b); items[id] = b;
  });
  const swatTargets = ORDER.filter((id) => lines[id] !== undefined && id !== 'box' && id !== 'jar');
  const GOAL = swatTargets.length;

  const say = el('div', 'ot-say', p.intro || 'this is a very nice table. tap something. the cat will handle it.');
  say.setAttribute('aria-live', 'polite');
  const skip = el('button', 'ot-skip', p.skip || 'skip to the card'); skip.type = 'button';

  const card = el('div', 'ot-card');
  card.append(el('h1', null, p.headline || ''), el('div', 'ot-sub', p.subline || ''));
  (Array.isArray(p.message) ? p.message : []).forEach((t) => card.appendChild(el('p', null, t)));
  card.appendChild(el('div', 'ot-foot', p.footer || ''));
  root.append(title, hud, room, say, skip, card);

  let swatted = 0, busy = false, done = false, boom = 0;
  function setHud() { hudL.textContent = `DAMAGE REPORT: ${swatted}/${GOAL}`; }
  function blip(freq, dur = 0.08, type = 'square', vol = 0.05, slide = 0) {
    try {
      const ac = window.__tone;
      if (!ac || ac.state !== 'running' || reduce) return;
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = type; const n = ac.currentTime;
      o.frequency.setValueAtTime(freq, n);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), n + dur);
      o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.0001, n + dur);
      o.start(n); o.stop(n + dur + 0.02);
    } catch { /* sound is optional */ }
  }
  function smug(on) { catCv.style.display = on ? 'none' : 'block'; smugCv.style.display = on ? 'block' : 'none'; }
  function moveCat(id) { cat.style.left = `calc(${parseFloat(items[id].style.left)}% + 30px)`; }
  function crash(b, i) {
    const x = parseFloat(b.style.left);
    const j = draw(SPR[b.dataset.id], 4); j.className = 'ot-junk';
    j.style.left = `clamp(26px, calc(${x}% - 10px), calc(100% - 26px))`; j.style.top = (268 + (i % 2) * 14) + 'px';
    j.style.transform = `rotate(${[-100, 80, 170, -60, 120, -150][i % 6]}deg)`;
    room.appendChild(j);
    const t = el('div', 'ot-boom', BOOMS[boom++ % BOOMS.length]);
    t.style.left = `clamp(4px, calc(${x}% - 40px), calc(100% - 90px))`; t.style.top = '232px';
    room.appendChild(t); setTimeout(() => t.remove(), 800);
    blip(220, 0.18, 'sawtooth', 0.05, -160); setTimeout(() => blip(120, 0.12, 'square', 0.04, -60), 90);
  }
  function swat(b, after) {
    busy = true;
    moveCat(b.dataset.id); smug(false);
    setTimeout(() => {
      paw.style.left = `calc(${parseFloat(b.style.left)}% + 8px)`;
      paw.classList.remove('go'); void paw.offsetWidth; paw.classList.add('go');
      blip(520, 0.05, 'triangle', 0.04);
      setTimeout(() => {
        b.classList.add('fall');
        setTimeout(() => { b.remove(); crash(b, swatted); smug(true); busy = false; after(); }, reduce ? 0 : 620);
      }, reduce ? 0 : 180);
    }, reduce ? 0 : 300);
  }

  room.addEventListener('click', (ev) => {
    const b = ev.target.closest('.ot-item');
    if (!b || busy || done || !b.isConnected) return;
    const id = b.dataset.id;
    if (id === 'box') {
      busy = true; moveCat('box'); smug(false);
      setTimeout(() => {
        cat.style.left = items.box.style.left; cat.classList.add('inbox');
        say.textContent = p.box || 'the box is not for knocking over. the box is for sitting in. the cat is in the box now.';
        blip(660, 0.08, 'triangle'); setTimeout(() => blip(880, 0.1, 'triangle'), 90);
        setTimeout(() => { cat.classList.remove('inbox'); moveCat('box'); busy = false; }, 1500);
      }, reduce ? 0 : 300);
      return;
    }
    if (id === 'jar' && swatted < GOAL) {
      b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
      say.textContent = p.jar_early || 'not the jar. not yet. the jar is for last. the cat has a plan.';
      blip(160, 0.15, 'sawtooth', 0.035);
      return;
    }
    if (id === 'jar') { swat(b, finale); return; }
    swat(b, () => {
      swatted++; setHud();
      say.textContent = lines[id] + (swatted === GOAL ? ' ' + (p.last || 'one thing left. the cat has been saving it.') : '');
    });
  });

  // ---- confetti
  let fx = null, fctx = null, confettiOn = false;
  const confetti = [];
  function startConfetti() {
    if (reduce) return;
    fx = document.createElement('canvas'); fx.className = 'ot-confetti';
    fx.width = innerWidth; fx.height = innerHeight; document.body.appendChild(fx);
    fctx = fx.getContext('2d');
    const cols = ['#ffcf3f', '#6a3fb5', '#ff3f8e', '#111111', '#ffffff'];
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
    done = true; busy = true;
    swatted = GOAL; setHud(); hudR.textContent = 'CAT REMORSE: STILL 0%';
    skip.style.display = 'none';
    room.querySelectorAll('.ot-item').forEach((b) => { if (b.dataset.id !== 'box') b.remove(); });
    room.querySelectorAll('.ot-junk').forEach((j) => { j.style.opacity = '0.35'; });
    const jx = slot(ORDER.indexOf('jar'));
    const n = sign.length;
    const tiles = [...sign].map((ch) => {
      const t = el('div', 'ot-tile', ch);
      t.style.left = jx + '%'; t.style.top = '262px';
      t.style.transform = `rotate(${Math.round(Math.random() * 80 - 40)}deg)`;
      room.appendChild(t); return t;
    });
    say.textContent = p.finale || 'the jar is down. the letters landed like this. the cat meant that.';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      tiles.forEach((t, i) => {
        const w = Math.min(34, 380 / n);
        t.style.left = `calc(50% + ${(i - (n - 1) / 2) * w}px)`;
        t.style.top = '276px'; t.style.transform = 'rotate(0deg)';
      });
    }));
    cat.style.left = '50%'; smug(true); cat.classList.add('party');
    [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => blip(f, 0.14, 'triangle'), i * 110));
    startConfetti();
    setTimeout(() => {
      card.classList.add('show');
      setTimeout(() => card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }), 250);
    }, 900);
  }

  skip.addEventListener('click', () => { if (!done) finale(); });
  setHud();
  moveCat('jar');
  if (test) window.__table = { get swatted() { return swatted; }, get done() { return done; }, GOAL, items };
}

export default { css, render };
