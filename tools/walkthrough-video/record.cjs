// Walkthrough video of the live site, captured frame by frame (30 fps) so timing is exact:
// an on-screen cursor (a touch dot in the phone view) moves like a person's, rings highlight
// what each cue card describes, and real clicks drive the site. Frames are streamed to ffmpeg.
//
//   ORIENT=landscape node record.cjs   -> raw_landscape.mp4 (2560x1440) + markers_landscape.json
//   ORIENT=portrait  node record.cjs   -> raw_portrait.mp4  (1080x1920, phone layout) + markers_portrait.json
//
// Each scene lasts at least as long as its narration line (audio/durations.json, from tts.py),
// so one recording is enough; mix.py lays each line at its scene marker.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ORIENT = process.env.ORIENT === 'portrait' ? 'portrait' : 'landscape';
const L = ORIENT === 'landscape';
const BASE = process.env.TOUR_BASE || 'https://hrishikayshap.com/aipolicy/';
const FPS = 30;
const LEAD = 0.2, TAIL = 0.45, END_TAIL = 1.2; // seconds before and after each line
// Landscape frames are 2560 x 1440, downscaled (and zoomed on the chat box) to 1920 x 1080 by post.py.
// Portrait frames are the phone layout at 1080 x 1920.
const W = L ? 1600 : 432, H = L ? 900 : 768, DSF = L ? 1.6 : 2.5;
const OUT = path.join(__dirname, `raw_${ORIENT}.mp4`);
const DURS = JSON.parse(fs.readFileSync(path.join(__dirname, 'audio', 'durations.json'), 'utf8'));
const DRY = process.env.DRY === '1'; // no video: one screenshot per scene into dry_<orient>/

const OVERLAY = (portrait) => `
(() => {
  if (document.getElementById('wt-root')) return;
  const P = ${portrait};
  const css = document.createElement('style');
  css.textContent = \`
    html { scrollbar-width: none; } ::-webkit-scrollbar { display: none; }
    #wt-root, #wt-root * { box-sizing: border-box; }
    #wt-root { position: fixed; inset: 0; pointer-events: none; z-index: 2147483646; font-family: "DM Sans", Inter, system-ui, sans-serif; }
    #wt-ring { position: fixed; border: 3px solid #e3a327; border-radius: 12px; box-shadow: 0 0 0 6px rgba(227,163,39,.22); opacity: 0; }
    #wt-ripple { position: fixed; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 3px solid #e3a327; opacity: 0; }
    #wt-cursor { position: fixed; left: 0; top: 0; width: 30px; height: 30px; opacity: 0; filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
    #wt-touch { position: fixed; left: 0; top: 0; width: 34px; height: 34px; margin: -17px 0 0 -17px; border-radius: 50%;
      background: rgba(255,255,255,.55); border: 2.5px solid rgba(25,46,52,.85); box-shadow: 0 2px 8px rgba(0,0,0,.3); opacity: 0; }
    #wt-cap { position: fixed; left: 28px; bottom: 28px; max-width: 760px; padding: 16px 22px 17px; border-radius: 14px;
      background: rgba(25, 46, 52, .94); color: #fff; opacity: 0; box-shadow: 0 10px 30px rgba(0,0,0,.25); }
    #wt-cap .k { display: flex; align-items: center; gap: 10px; font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: #f0c56a; font-weight: 700; }
    #wt-cap .t { font-size: 25px; font-weight: 700; margin-top: 5px; line-height: 1.2; }
    #wt-cap .b { font-size: 18px; margin-top: 6px; line-height: 1.4; color: #e6eeee; }
    #wt-card { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: #1d3a40; color: #fff; opacity: 0; text-align: center; padding: 0 40px; }
    #wt-card .s { font-size: 15px; letter-spacing: .18em; text-transform: uppercase; color: #f0c56a; font-weight: 700; }
    #wt-card .h { font-family: inherit; font-size: 60px; font-weight: 700; margin: 18px 0 12px; line-height: 1.1; }
    #wt-card .p { font-size: 22px; color: #d9e5e5; line-height: 1.4; max-width: 900px; }
    #wt-fade { position: fixed; inset: 0; background: #f4f1ea; opacity: 0; }
    \${P ? \`
    #wt-cap { left: 10px; right: 10px; bottom: 10px; max-width: none; padding: 11px 14px 12px; border-radius: 12px; }
    #wt-cap .k { font-size: 10px; letter-spacing: .1em; }
    #wt-cap .t { font-size: 18px; margin-top: 3px; }
    #wt-cap .b { font-size: 13.5px; margin-top: 4px; line-height: 1.35; }
    #wt-card { padding: 0 26px; }
    #wt-card .s { font-size: 11px; }
    #wt-card .h { font-size: 34px; margin: 14px 0 10px; }
    #wt-card .p { font-size: 16px; }\` : ''}
  \`;
  document.head.appendChild(css);
  const root = document.createElement('div');
  root.id = 'wt-root';
  root.innerHTML = \`<div id="wt-fade"></div><div id="wt-ring"></div><div id="wt-ripple"></div>
    <div id="wt-cap"><div class="k"></div><div class="t"></div><div class="b"></div></div>
    <svg id="wt-cursor" viewBox="0 0 24 24"><path d="M4 2 L4 19 L8.6 14.9 L11.6 21.6 L14.6 20.3 L11.7 13.7 L18 13.7 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>
    <div id="wt-touch"></div>
    <div id="wt-card"><div class="s"></div><div class="h"></div><div class="p"></div></div>\`;
  document.body.appendChild(root);
})();`;

const S = {
  t: 0, frame: 0,
  cursor: { x: L ? 1180 : 300, y: L ? 640 : 500, visible: false },
  ring: null, ringFrom: null, ringT0: 0, ringOn: false,
  ripple: null,
  cap: null, capT0: -9,
  card: null, cardOpacity: 0, fade: 0,
  markers: { scenes: {} }, mouse: null, sceneStart: {},
};

const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const lerp = (a, b, u) => a + (b - a) * u;

let page, ff;

async function writeFrame(buf) {
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
}

async function render() {
  const now = S.t;
  const ringU = S.ringOn ? Math.min(1, (now - S.ringT0) / 0.35) : Math.max(0, 1 - (now - S.ringT0) / 0.25);
  let rect = S.ring;
  if (S.ring && S.ringFrom && S.ringOn) {
    const u = ease(Math.min(1, (now - S.ringT0) / 0.35));
    rect = { x: lerp(S.ringFrom.x, S.ring.x, u), y: lerp(S.ringFrom.y, S.ring.y, u), w: lerp(S.ringFrom.w, S.ring.w, u), h: lerp(S.ringFrom.h, S.ring.h, u) };
  }
  const capU = S.cap ? Math.min(1, (now - S.capT0) / 0.3) : 0;
  let rip = null;
  if (S.ripple) {
    const u = (now - S.ripple.t0) / 0.45;
    if (u >= 0 && u <= 1) rip = { x: S.ripple.x, y: S.ripple.y, s: 0.4 + 1.2 * u, o: 1 - u };
  }
  await page.evaluate(({ c, rect, ringO, cap, capU, rip, card, cardO, fade, L }) => {
    const $ = (id) => document.getElementById(id);
    const cur = $(L ? 'wt-cursor' : 'wt-touch');
    cur.style.opacity = c.visible ? 1 : 0;
    cur.style.transform = L ? `translate(${c.x - 5}px, ${c.y - 3}px)` : `translate(${c.x}px, ${c.y}px)`;
    const ring = $('wt-ring');
    if (rect) Object.assign(ring.style, { left: `${rect.x - 8}px`, top: `${rect.y - 8}px`, width: `${rect.w + 16}px`, height: `${rect.h + 16}px` });
    ring.style.opacity = ringO;
    const capEl = $('wt-cap');
    if (cap) {
      capEl.querySelector('.k').textContent = cap.k;
      capEl.querySelector('.t').textContent = cap.t;
      capEl.querySelector('.b').textContent = cap.b;
      if (L) {
        const pos = cap.pos || { left: '28px', bottom: '28px', maxWidth: '760px' };
        Object.assign(capEl.style, { left: 'auto', right: 'auto', top: 'auto', bottom: 'auto', maxWidth: '760px' }, pos);
      } else {
        Object.assign(capEl.style, cap.pos === 'top' ? { top: '10px', bottom: 'auto' } : { top: 'auto', bottom: '10px' });
      }
    }
    capEl.style.opacity = cap ? capU : 0;
    capEl.style.transform = `translateY(${(1 - capU) * 14}px)`;
    const r = $('wt-ripple');
    if (rip) Object.assign(r.style, { left: `${rip.x}px`, top: `${rip.y}px`, opacity: rip.o, transform: `scale(${rip.s})` });
    else r.style.opacity = 0;
    const cd = $('wt-card');
    if (card) { cd.querySelector('.s').textContent = card.s; cd.querySelector('.h').textContent = card.h; cd.querySelector('.p').textContent = card.p; }
    cd.style.opacity = cardO;
    $('wt-fade').style.opacity = fade;
  }, { c: S.cursor, rect, ringO: rect ? ringU : 0, cap: S.cap, capU, rip, card: S.card, cardO: S.cardOpacity, fade: S.fade, L });
  if (L && S.cursor.visible && (!S.mouse || S.mouse.x !== S.cursor.x || S.mouse.y !== S.cursor.y)) {
    await page.mouse.move(S.cursor.x, S.cursor.y);
    S.mouse = { x: S.cursor.x, y: S.cursor.y };
  }
  if (!DRY) await writeFrame(await page.screenshot({ type: 'jpeg', quality: 92 }));
  S.frame += 1;
  S.t = S.frame / FPS;
}

const frames = (sec) => Math.max(1, Math.round(sec * FPS));
async function hold(sec, each) {
  if (DRY) { if (each) await each(1); S.frame += frames(sec) - 1; S.t = S.frame / FPS; await render(); return; }
  for (let i = 0, n = frames(sec); i < n; i++) {
    if (each) await each((i + 1) / n);
    await render();
  }
}

// A person's hand: eased, slightly arched path.
async function moveTo(x, y, sec = 0.7) {
  const x0 = S.cursor.x, y0 = S.cursor.y;
  const dist = Math.hypot(x - x0, y - y0);
  const arc = Math.min(60, dist * 0.12);
  const nx = -(y - y0) / (dist || 1), ny = (x - x0) / (dist || 1);
  await hold(sec, async (u) => {
    const e = ease(u);
    const bow = Math.sin(Math.PI * e) * arc;
    S.cursor.x = lerp(x0, x, e) + nx * bow;
    S.cursor.y = lerp(y0, y, e) + ny * bow;
  });
}

async function box(selector, pick = 0) {
  const el = page.locator(selector).nth(pick);
  await el.waitFor({ state: 'visible', timeout: 15000 });
  const b = await el.boundingBox();
  return { x: b.x, y: b.y, w: b.width, h: b.height };
}
// Keep a highlight inside the visible area (above the cue card).
const VIS_TOP = 6, visBottom = () => (L ? H - 8 : H - 150);
function clampRect(r) {
  const top = Math.max(r.y, VIS_TOP);
  const bottom = Math.min(r.y + r.h, visBottom());
  const left = Math.max(r.x, 6), right = Math.min(r.x + r.w, W - 6);
  return { x: left, y: top, w: Math.max(20, right - left), h: Math.max(20, bottom - top) };
}
function ring(rect) {
  S.ringFrom = S.ringOn && S.ring ? { ...S.ring } : null;
  S.ring = rect ? clampRect(rect) : null;
  S.ringOn = Boolean(rect);
  S.ringT0 = S.t;
}
function ringOff() {
  S.ringOn = false;
  S.ringT0 = S.t;
}
// A scene starts with its marker; mix.py places the line LEAD seconds later.
function scene(id) {
  S.markers.scenes[id] = S.frame;
  S.sceneStart[id] = S.t;
}
// Hold until the scene's line has been spoken, plus a short tail.
async function finish(id, tail = TAIL) {
  const need = LEAD + (DURS[id] || 0) + tail;
  const left = S.sceneStart[id] + need - S.t;
  if (left > 0) await hold(left);
}
function caption(k, t, b, pos = null) {
  S.cap = { k, t, b, pos };
  S.capT0 = S.t;
}

async function click(action) {
  S.ripple = { x: S.cursor.x, y: S.cursor.y, t0: S.t };
  await render();
  await render();
  if (action) await action();
  else await page.mouse.click(S.cursor.x, S.cursor.y);
  // Phones have no hover: park the (invisible) mouse so no hover box opens after a tap.
  if (!L) await page.mouse.move(1, 1);
}

async function scrollWindow(y, sec = 0.8) {
  const y0 = await page.evaluate(() => scrollY);
  await hold(sec, (u) => page.evaluate((v) => window.scrollTo(0, v), lerp(y0, y, ease(u))));
}
// Distant targets: a quick fade instead of a long blur of scrolling.
async function jumpWindow(y) {
  await hold(0.25, (u) => { S.fade = u; });
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await page.waitForTimeout(150);
  await hold(0.3, (u) => { S.fade = 1 - u; });
}
async function goToEl(selector, offset = L ? 90 : 70, pick = 0) {
  const y = await page.evaluate(({ selector, offset, pick }) => {
    const el = document.querySelectorAll(selector)[pick];
    return el ? Math.max(0, el.getBoundingClientRect().top + scrollY - offset) : null;
  }, { selector, offset, pick });
  if (y == null) throw new Error(`not found: ${selector}`);
  const y0 = await page.evaluate(() => scrollY);
  if (Math.abs(y - y0) > H * 2.2) await jumpWindow(y);
  else await scrollWindow(y, 0.9);
}
async function scrollEl(selector, y, sec = 1) {
  const y0 = await page.$eval(selector, (e) => e.scrollTop);
  await hold(sec, (u) => page.$eval(selector, (e, v) => { e.scrollTop = v; }, lerp(y0, y, ease(u))));
}

async function pointIn(selector, fx = 0.6, fy = 0.7) {
  return page.evaluate(({ selector, fx, fy }) => {
    const el = document.querySelector(selector); const r = el.getBoundingClientRect();
    let best = null;
    for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) {
      const x = r.x + (r.width * i) / 24, y = r.y + (r.height * j) / 24;
      const hit = document.elementFromPoint(x, y);
      if (hit && (hit === el || el.contains(hit))) {
        const d = Math.hypot(x - (r.x + r.width * fx), y - (r.y + r.height * fy));
        if (!best || d < best.d) best = { x, y, d };
      }
    }
    return best;
  }, { selector, fx, fy });
}

async function navChip(label) {
  await scrollWindow(0, 0.5);
  const b = await box(`a.chip:has-text("${label}")`);
  await moveTo(b.x + b.w / 2, b.y + b.h / 2, 0.6);
  await click(async () => {
    await page.evaluate((l) => [...document.querySelectorAll('a.chip')].find((a) => a.textContent.trim() === l).click(), label);
    await page.waitForTimeout(300);
    await page.evaluate(() => window.scrollTo(0, 0));
  });
}
// Point at an element (cursor or touch dot) and ring it.
async function show(selector, pick = 0, fx = 0.5, fy = 0.4, rectFix) {
  const b = await box(selector, pick);
  ring(rectFix ? rectFix(b) : b);
  const tx = b.x + b.w * fx, ty = Math.min(b.y + b.h * fy, visBottom() - 30);
  await moveTo(tx, Math.max(ty, 40), 0.7);
  return b;
}
const snap = async (name) => { if (DRY) await page.screenshot({ path: path.join(__dirname, `dry_${ORIENT}`, `${name}.png`) }); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, isMobile: !L, hasTouch: !L });
  page = await ctx.newPage();
  if (DRY) { fs.rmSync(path.join(__dirname, `dry_${ORIENT}`), { recursive: true, force: true }); fs.mkdirSync(path.join(__dirname, `dry_${ORIENT}`)); }
  else {
    ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  }
  // Warm the cache so no page loads blank mid-video.
  await page.goto(BASE + '#/', { waitUntil: 'networkidle' });
  for (const r of ['analysis', 'parties', 'scenarios', 'legislation', 'people', 'international', 'methods', 'data', 'state/MI', 'state/MI/mi-senate-2026', '']) {
    await page.evaluate((h) => { location.hash = '#/' + h; }, r);
    await page.waitForTimeout(900);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await page.evaluate(OVERLAY(!L));

  // 0. Title card
  scene('s0');
  S.card = { s: 'A narrated tour', h: 'Mapping the AI Policy Divide', p: 'What each page shows, and what the data tells us' };
  S.cardOpacity = 1;
  await finish('s0', 0.2);
  await hold(0.5, (u) => { S.cardOpacity = 1 - u; });
  S.card = null;
  await snap('s0');

  // 1. Home: headline numbers
  S.cursor.visible = true;
  scene('s1');
  caption('1 · Home', 'The study at a glance', '14 U.S. races plus France · 314 sourced records · 83 U.S. AI bills, each with its source.');
  if (!L) await goToEl('.stat-box', 70);
  const s0b = await box('.stat-box', 0);
  const s2b = await box('.stat-box', 2);
  ring({ x: Math.min(s0b.x, s2b.x), y: s0b.y, w: Math.max(s0b.x + s0b.w, s2b.x + s2b.w) - Math.min(s0b.x, s2b.x), h: s2b.y + s2b.h - s0b.y });
  await moveTo(s0b.x + s0b.w * 0.7, s0b.y + s0b.h * 0.6, 0.9);
  await hold(1.0);
  if (!L) { const b3 = await box('.stat-box', 2); await moveTo(b3.x + b3.w * 0.6, b3.y + b3.h * 0.5, 1.2); }
  await snap('s1');
  await finish('s1');

  // 2. Map
  ringOff();
  scene('s2');
  caption('2 · Map', 'Start with the map', 'Click a state, or a country in Europe, to open its races and AI bills.');
  await goToEl('.map-panel', L ? 20 : 60);
  ring(await box('.map-panel'));
  const mi = await pointIn('path.state-path[aria-label^="Michigan"]');
  await moveTo(mi.x, mi.y, 0.9);
  await hold(0.4);
  await snap('s2');
  await finish('s2', 0.1);
  await click(async () => { await page.mouse.click(mi.x, mi.y); await page.waitForSelector('.state-modal-content .race-card'); await page.waitForTimeout(300); });
  ringOff();

  // 3. State pop-up
  scene('s3');
  caption('3 · State', 'Races and winners', 'Michigan: Democrats won the Senate seat (El-Sayed) and the governorship (Benson).');
  const c1 = await box('.state-modal-content .race-card', 0);
  const c2 = await box('.state-modal-content .race-card', 1);
  ring({ x: Math.min(c1.x, c2.x), y: Math.min(c1.y, c2.y), w: Math.max(c1.x + c1.w, c2.x + c2.w) - Math.min(c1.x, c2.x), h: Math.max(c1.y + c1.h, c2.y + c2.h) - Math.min(c1.y, c2.y) });
  await hold(0.5);
  await moveTo(c1.x + c1.w * 0.55, c1.y + c1.h * 0.45, 0.8);
  await snap('s3');
  await finish('s3', 0.1);
  await click(async () => { await page.locator('.state-modal-content .race-card').first().click(); await page.waitForSelector('.race-modal-content'); await page.waitForTimeout(400); });
  ringOff();

  // 4. Race page: the Data centers tab, both candidates' sourced positions
  scene('s4');
  caption('4 · Race page', 'Every claim sourced', 'Positions moved: Rogers went from faster data center permits (March) to a one-year moratorium (August).');
  await hold(0.4);
  const tabsTop = await page.$eval('.race-modal-content', (m) => {
    const t = m.querySelector('[role="tablist"]');
    return t ? t.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - 12 : 1200;
  });
  await scrollEl('.race-modal-content', tabsTop, 1.4);
  const dcTab = await box('.race-modal-content [role="tab"]:has-text("Data centers")');
  await moveTo(dcTab.x + dcTab.w / 2, dcTab.y + dcTab.h / 2, 0.6);
  await click(async () => { await page.locator('.race-modal-content [role="tab"]', { hasText: 'Data centers' }).first().click(); await page.waitForTimeout(300); });
  const row = await box('.race-modal-content .category-row', 0);
  ring({ x: row.x - 6, y: row.y - 6, w: row.w + 12, h: row.h + 12 });
  const pb = await box('.race-modal-content .category-row .policy-box', 0);
  await moveTo(pb.x + pb.w * 0.6, Math.min(pb.y + pb.h * 0.5, visBottom() - 30), 0.6);
  await hold(1.0);
  if (!L) {
    // Phone: the candidates are stacked, so scroll down to the second one.
    const rogersTop = await page.$eval('.race-modal-content', (m) => {
      const hs = [...m.querySelectorAll('.category-row .policy-box, .category-row h4, .category-row h3')].filter((x) => /Rogers|moratorium/i.test(x.textContent));
      const t = hs[0] || m.querySelector('.category-row');
      return t.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - 80;
    });
    ringOff();
    await scrollEl('.race-modal-content', rogersTop, 1.2);
  }
  await snap('s4');
  await finish('s4');
  ringOff();
  const close = await box('.race-modal-content .modal-close');
  await moveTo(close.x + close.w / 2, close.y + close.h / 2, 0.6);
  await click(async () => { await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(400); });
  S.cap = null;

  // 5. Party comparison: salience (Figure 1)
  await navChip('Party comparison');
  scene('s5');
  caption('5 · Party comparison', 'How much AI mattered', 'Salience signals, 0 to 4: Democrats 2.57, Republicans 2.43, and the intervals overlap.');
  await goToEl('#rq1-salience', L ? 60 : 50);
  const f1 = await box('#rq1-salience');
  ring({ x: f1.x, y: f1.y, w: f1.w, h: f1.h });
  const dots = await box('#rq1-salience svg');
  await moveTo(dots.x + dots.w * 0.55, dots.y + dots.h * 0.35, 0.8);
  await hold(1.0);
  await moveTo(dots.x + dots.w * 0.6, dots.y + dots.h * 0.72, 1.0);
  await snap('s5');
  await finish('s5');
  ringOff();

  // 6. Party comparison: where they converge and diverge (Figure 3)
  scene('s6');
  caption('5 · Party comparison', 'Same worries, different remedies', 'Both: power bills, water, children online. Democrats add workers and frontier AI safety; Republicans, federal over state authority.');
  await goToEl('#rq1-convergence svg', L ? 30 : 20);
  const f3 = await box('#rq1-convergence svg');
  ring({ x: f3.x, y: f3.y, w: f3.w, h: L ? Math.min(f3.h, 560) : f3.h });
  await moveTo(f3.x + f3.w * (L ? 0.45 : 0.5), f3.y + (L ? 120 : 80), 0.8);
  await hold(1.2);
  ringOff();
  if (L) await scrollWindow((await page.evaluate(() => scrollY)) + 120, 2.5);
  await snap('s6');
  await finish('s6');
  ringOff();

  // 7. Policy analysis: deviation from the party line
  await navChip('Policy analysis');
  scene('s7');
  caption('6 · Policy analysis', 'Who breaks with the party', 'AI data centers split candidates most: 17 of the 26 with a position break their party\u2019s line.');
  await goToEl('.deviation-units', L ? 70 : 50);
  const du = await box('.deviation-units');
  ring(du);
  const dcRow = await page.evaluate(() => {
    const el = [...document.querySelectorAll('.deviation-units *')].find((e) => e.children.length === 0 && /AI data center buildout/.test(e.textContent));
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  if (dcRow) {
    if (!L && dcRow.y > visBottom() - 60) { await scrollWindow((await page.evaluate(() => scrollY)) + dcRow.y - 200, 1.0); }
    const r2 = await page.evaluate(() => {
      const el = [...document.querySelectorAll('.deviation-units *')].find((e) => e.children.length === 0 && /AI data center buildout/.test(e.textContent));
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    });
    await moveTo(r2.x + Math.min(r2.w, 160), r2.y + r2.h / 2, 0.9);
  }
  await snap('s7');
  await finish('s7');
  ringOff();

  // 8. Policy analysis: words versus actions
  scene('s8');
  caption('6 · Policy analysis', 'Words versus actions', 'Only 16 of 28 candidates have a recorded vote, bill or official act; 41 of 69 positions are words only.');
  await goToEl('#rhetoric-action', L ? 40 : 30);
  const rh = await box('#rhetoric-action');
  const rs = await box('#rhetoric-action .rhetoric-summary');
  ring({ x: rh.x, y: rh.y, w: rh.w, h: rs.y + rs.h - rh.y + 10 });
  await moveTo(rs.x + Math.min(rs.w * 0.4, 300), rs.y + rs.h / 2, 0.9);
  await snap('s8');
  await finish('s8');
  ringOff();

  // 9. Policy analysis: campaign positions and the bills behind them
  scene('s9');
  caption('6 · Policy analysis', 'Campaigns and the bills behind them', 'Cross-party backing is lopsided: 23 of 29 Republican-led bills drew Democrats; 15 of 45 Democratic-led bills drew Republicans.');
  await goToEl('#campaign-bills', L ? 40 : 30);
  const cbh = await box('#campaign-bills > h3');
  const cbn = await box('#campaign-bills > .section-note');
  ring({ x: cbn.x, y: cbh.y, w: cbn.w, h: cbn.y + cbn.h - cbh.y });
  await moveTo(cbn.x + cbn.w * 0.5, cbn.y + cbn.h * 0.75, 0.9);
  await hold(1.2);
  await goToEl('#campaign-bills .cb-chart', L ? 40 : 30);
  ring(await box('#campaign-bills .cb-chart'));
  await snap('s9');
  await finish('s9');
  ringOff();

  // 10-13. Scenarios: the regulatory outlook in four steps
  await jumpWindow(0);
  const link = await box('main a[href="#/scenarios"]');
  await moveTo(link.x + link.w / 2, link.y + link.h / 2, 0.7);
  await click(async () => { await page.evaluate(() => { location.hash = '#/scenarios'; }); await page.waitForTimeout(400); await page.evaluate(() => window.scrollTo(0, 0)); });
  const STEPS = [
    ['s10', 'Step 1 · Preemption', '11 of 28 candidates have a stance on federal override of state AI laws; 5 Republicans broke with their party\u2019s line by vote.'],
    ['s11', 'Step 2 · Power from January 2027', 'Democrats hold Congress; a Republican holds the White House. CA, CT, MI all Democratic; FL Republican; TX split.'],
    ['s12', 'Step 3 · Winners and bills', 'Only 6 of the 14 winners sponsored, voted on or signed a tracked AI bill.'],
    ['s13', 'Step 4 · What can still move', '33 of 83 bills are law; 25 die unless passed; 7 are filed for 2027. Every pending federal bill needs both parties.'],
  ];
  for (let i = 0; i < STEPS.length; i++) {
    const [id, t, b] = STEPS[i];
    scene(id);
    caption('7 · Scenarios', t, b);
    await goToEl('#regulatory-outlook figure.cb-chart', L ? 30 : 20, i);
    const fig = await box('#regulatory-outlook figure.cb-chart', i);
    ring(fig);
    const grid = await page.evaluate((i) => {
      const f = document.querySelectorAll('#regulatory-outlook figure.cb-chart')[i];
      const g = f.querySelector('.cb-grid, .ro-power, .ro-links') || f;
      const r = g.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    }, i);
    await moveTo(grid.x + grid.w * 0.45, Math.min(grid.y + 90, visBottom() - 40), 0.8);
    await hold(1.0);
    if (fig.h > H * 0.9) {
      // Tall chart: scroll through it while the line is spoken.
      const y0 = await page.evaluate(() => scrollY);
      const room = Math.max(0, Math.min(fig.h - (visBottom() - 60), L ? 520 : 900));
      ringOff();
      await scrollWindow(y0 + room, Math.max(2.0, (DURS[id] || 8) - 4.5));
    }
    await snap(id);
    await finish(id);
    ringOff();
  }

  // 14. Legislation
  await navChip('Legislation');
  scene('s14');
  caption('8 · Legislation', 'Every bill', 'Federal, state and European AI bills with sponsor, party, topic and status. Filter by party.');
  await hold(0.2);
  const pf = await box('.party-filter');
  ring(pf);
  const dem = await box('.party-filter .pf-chip', 1);
  await moveTo(dem.x + dem.w / 2, dem.y + dem.h / 2, 0.7);
  await snap('s14');
  await finish('s14');
  ringOff();

  // 15. People
  await navChip('People');
  scene('s15');
  caption('9 · People', 'Every politician', 'A page for every candidate and bill sponsor. Find anyone by name.');
  await hold(0.2);
  const find = await box('main input[placeholder="Name"]');
  ring(find);
  await moveTo(find.x + 60, find.y + find.h / 2, 0.6);
  await snap('s15');
  await finish('s15');
  ringOff();

  // 16. International, Methodology, Download data
  await scrollWindow(0, 0.4);
  scene('s16');
  caption('10 · And more', 'Europe · Methodology · Data', 'Europe\u2019s elections (most in 2027), how every claim was checked, and the full dataset to download.');
  for (const l of ['International', 'Methodology', 'Download data']) {
    const b = await box(`a.chip:has-text("${l}")`);
    ring(b);
    await moveTo(b.x + b.w / 2, b.y + b.h / 2, 0.5);
    await hold(0.5);
  }
  await click(async () => { await page.evaluate(() => [...document.querySelectorAll('a.chip')].find((a) => a.textContent.trim() === 'Download data').click()); await page.waitForTimeout(300); });
  ringOff();
  await snap('s16');
  await finish('s16');

  // 17. Ask: the chat box
  scene('s17a');
  caption('11 · Ask', 'The chat box, on every page', 'Bottom right. Ask about any race, person or bill.', L ? null : 'top');
  const ask = await box('.assistant-button');
  ring(ask);
  await moveTo(ask.x + ask.w / 2, ask.y + ask.h / 2, 0.9);
  await hold(0.4);
  await finish('s17a', 0.1);
  await click(async () => { await page.click('.assistant-button'); await page.waitForSelector('#assistant-input'); await page.waitForTimeout(300); });
  ringOff();
  if (L) S.markers.zoomIn = S.frame;
  const NEAR = L ? { left: '640px', top: '610px', maxWidth: '520px' } : 'top';
  scene('s17b');
  caption('11 · Ask', 'The chat box, on every page', 'Type a question about any race, person or bill.', NEAR);
  const input = await box('#assistant-input');
  await moveTo(input.x + 40, input.y + input.h / 2, 0.5);
  await click(async () => { await page.click('#assistant-input'); });
  const q = 'Who won the Michigan Senate race?';
  for (const ch of q) {
    await page.keyboard.type(ch);
    if (!DRY) { await render(); await render(); } else { S.frame += 2; }
  }
  await hold(0.3);
  await finish('s17b', 0.1);
  const btn = await box('.assistant-form button[type="submit"]');
  await moveTo(btn.x + btn.w / 2, btn.y + btn.h / 2, 0.4);
  await click(async () => { await page.click('.assistant-form button[type="submit"]'); await page.waitForSelector('.assistant-answer .assistant-a', { timeout: 30000 }); await page.waitForTimeout(250); });
  scene('s17c');
  caption('11 · Ask', 'Answers from the site\u2019s own data', 'Each answer links to the page that shows it, and to its source.', NEAR);
  const ans = await box('.assistant-answer');
  ring(ans);
  const more = await box('.assistant-answer a', 0);
  await moveTo(more.x + more.w * 0.5, more.y + more.h / 2, 0.8);
  await snap('s17c');
  await finish('s17c', 0.6);
  if (L) { S.markers.panel = await box('.assistant-panel'); S.markers.zoomOut = S.frame; }
  await hold(0.6);
  ringOff();

  // 18. End card: the takeaway
  scene('s18');
  S.card = { s: 'The takeaway', h: 'AI mattered to both parties', p: 'Words still outnumber actions, and what passes next depends on who now holds power. Explore it at hrishikayshap.com/aipolicy' };
  await hold(0.5, (u) => { S.cardOpacity = u; S.cursor.visible = u < 0.5; });
  S.cap = null;
  await snap('s18');
  await finish('s18', END_TAIL);

  fs.writeFileSync(path.join(__dirname, `markers_${ORIENT}.json`), JSON.stringify({ ...S.markers, dsf: DSF, frames: S.frame, orient: ORIENT }, null, 1));
  console.log(`${ORIENT}: frames ${S.frame}, seconds ${(S.frame / FPS).toFixed(1)}`);
  if (!DRY) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
