// Walkthrough video of the live site, captured frame by frame (30 fps) so timing is exact:
// an on-screen cursor moves like a person's, rings highlight what each caption describes,
// and real clicks drive the site. Frames -> MP4 with ffmpeg afterwards.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'frames');
const BASE = 'https://hrishikayshap.com/aipolicy/';
const FPS = 30;
const W = 1600, H = 900, DSF = 1.6; // frames are 2560 x 1440, downscaled (and zoomed) to 1920 x 1080 afterwards

// Extra seconds per scene so each narration line fits (written by plan.py; empty on the first pass).
const PADS_FILE = path.join(__dirname, 'pads.json');
const PADS = fs.existsSync(PADS_FILE) ? JSON.parse(fs.readFileSync(PADS_FILE, 'utf8')) : {};

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);

const OVERLAY = `
(() => {
  if (document.getElementById('wt-root')) return;
  const css = document.createElement('style');
  css.textContent = \`
    html { scrollbar-width: none; } ::-webkit-scrollbar { display: none; }
    #wt-root, #wt-root * { box-sizing: border-box; }
    #wt-root { position: fixed; inset: 0; pointer-events: none; z-index: 2147483646; font-family: "DM Sans", Inter, system-ui, sans-serif; }
    #wt-ring { position: fixed; border: 3px solid #e3a327; border-radius: 12px; box-shadow: 0 0 0 6px rgba(227,163,39,.22); opacity: 0; }
    #wt-ripple { position: fixed; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 3px solid #e3a327; opacity: 0; }
    #wt-cursor { position: fixed; left: 0; top: 0; width: 30px; height: 30px; opacity: 0; filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
    #wt-cap { position: fixed; left: 28px; bottom: 28px; max-width: 760px; padding: 16px 22px 17px; border-radius: 14px;
      background: rgba(25, 46, 52, .94); color: #fff; opacity: 0; box-shadow: 0 10px 30px rgba(0,0,0,.25); }
    #wt-cap .k { display: flex; align-items: center; gap: 10px; font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: #f0c56a; font-weight: 700; }
    #wt-cap .t { font-size: 25px; font-weight: 700; margin-top: 5px; line-height: 1.2; }
    #wt-cap .b { font-size: 18px; margin-top: 6px; line-height: 1.4; color: #e6eeee; }
    #wt-card { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: #1d3a40; color: #fff; opacity: 0; text-align: center; }
    #wt-card .s { font-size: 15px; letter-spacing: .18em; text-transform: uppercase; color: #f0c56a; font-weight: 700; }
    #wt-card .h { font-family: inherit; font-size: 60px; font-weight: 700; margin: 18px 0 12px; }
    #wt-card .p { font-size: 22px; color: #d9e5e5; }
  \`;
  document.head.appendChild(css);
  const root = document.createElement('div');
  root.id = 'wt-root';
  root.innerHTML = \`<div id="wt-ring"></div><div id="wt-ripple"></div>
    <div id="wt-cap"><div class="k"></div><div class="t"></div><div class="b"></div></div>
    <svg id="wt-cursor" viewBox="0 0 24 24"><path d="M4 2 L4 19 L8.6 14.9 L11.6 21.6 L14.6 20.3 L11.7 13.7 L18 13.7 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>
    <div id="wt-card"><div class="s"></div><div class="h"></div><div class="p"></div></div>\`;
  document.body.appendChild(root);
})();`;

const S = {
  t: 0, frame: 0,
  cursor: { x: 1180, y: 640, visible: false },
  ring: null, ringFrom: null, ringT0: 0, ringOn: false,
  ripple: null,
  cap: null, capT0: -9,
  card: null, cardOpacity: 0,
  markers: {}, mouse: null,
};

const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const lerp = (a, b, u) => a + (b - a) * u;

let page;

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
  await page.evaluate(({ c, rect, ringO, cap, capU, rip, card, cardO }) => {
    const $ = (id) => document.getElementById(id);
    const cur = $('wt-cursor');
    cur.style.opacity = c.visible ? 1 : 0;
    cur.style.transform = `translate(${c.x - 5}px, ${c.y - 3}px)`;
    const ring = $('wt-ring');
    if (rect) Object.assign(ring.style, { left: `${rect.x - 8}px`, top: `${rect.y - 8}px`, width: `${rect.w + 16}px`, height: `${rect.h + 16}px` });
    ring.style.opacity = ringO;
    const capEl = $('wt-cap');
    if (cap) {
      capEl.querySelector('.k').textContent = cap.k;
      capEl.querySelector('.t').textContent = cap.t;
      capEl.querySelector('.b').textContent = cap.b;
      const pos = cap.pos || { left: '28px', bottom: '28px', maxWidth: '760px' };
      Object.assign(capEl.style, { left: 'auto', right: 'auto', top: 'auto', bottom: 'auto', maxWidth: '760px' }, pos);
    }
    capEl.style.opacity = cap ? capU : 0;
    capEl.style.transform = `translateY(${(1 - capU) * 14}px)`;
    const r = $('wt-ripple');
    if (rip) Object.assign(r.style, { left: `${rip.x}px`, top: `${rip.y}px`, opacity: rip.o, transform: `scale(${rip.s})` });
    else r.style.opacity = 0;
    const cd = $('wt-card');
    if (card) { cd.querySelector('.s').textContent = card.s; cd.querySelector('.h').textContent = card.h; cd.querySelector('.p').textContent = card.p; }
    cd.style.opacity = cardO;
  }, { c: S.cursor, rect, ringO: rect ? ringU : 0, cap: S.cap, capU, rip, card: S.card, cardO: S.cardOpacity });
  if (S.cursor.visible && (!S.mouse || S.mouse.x !== S.cursor.x || S.mouse.y !== S.cursor.y)) {
    await page.mouse.move(S.cursor.x, S.cursor.y);
    S.mouse = { x: S.cursor.x, y: S.cursor.y };
  }
  const file = path.join(OUT, `f${String(S.frame).padStart(5, '0')}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 92 });
  S.frame += 1;
  S.t = S.frame / FPS;
}

const frames = (sec) => Math.max(1, Math.round(sec * FPS));
async function hold(sec, each) {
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

async function box(selector, pick = 'first') {
  const loc = page.locator(selector);
  const el = pick === 'first' ? loc.first() : loc.nth(pick);
  await el.waitFor({ state: 'visible', timeout: 15000 });
  const b = await el.boundingBox();
  return { x: b.x, y: b.y, w: b.width, h: b.height };
}
const centre = (b, fx = 0.5, fy = 0.5) => ({ x: b.x + b.w * fx, y: b.y + b.h * fy });

function ring(rect) {
  S.ringFrom = S.ringOn && S.ring ? { ...S.ring } : null;
  S.ring = rect;
  S.ringOn = Boolean(rect);
  S.ringT0 = S.t;
  if (!rect) S.ring = S.ring; // fade out in place
}
function ringOff() {
  S.ringOn = false;
  S.ringT0 = S.t;
}
function mark(id) {
  (S.markers.scenes ||= {})[id] = S.frame;
}
async function pad(id) {
  if (PADS[id] > 0) await hold(PADS[id]);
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
}

async function scrollWindow(y, sec = 0.8) {
  const y0 = await page.evaluate(() => scrollY);
  await hold(sec, (u) => page.evaluate((v) => window.scrollTo(0, v), lerp(y0, y, ease(u))));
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
  const b = await box(`a.chip:has-text("${label}")`);
  await moveTo(b.x + b.w / 2, b.y + b.h / 2, 0.6);
  await click(async () => {
    await page.evaluate((l) => [...document.querySelectorAll('a.chip')].find((a) => a.textContent.trim() === l).click(), label);
    await page.waitForTimeout(250);
    await page.evaluate(() => window.scrollTo(0, 0));
  });
}

(async () => {
  const browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DSF });
  // Warm the cache so no page loads blank mid-video.
  await page.goto(BASE + '#/', { waitUntil: 'networkidle' });
  for (const r of ['analysis', 'parties', 'legislation', 'people', 'international', 'methods', 'data', 'state/MI', 'state/MI/mi-senate-2026', '']) {
    await page.evaluate((h) => { location.hash = '#/' + h; }, r);
    await page.waitForTimeout(700);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await page.evaluate(OVERLAY);

  // 0. Title card
  mark('s0');
  S.card = { s: PADS.title || 'A 40-second tour', h: 'Mapping the AI Policy Divide', p: 'What candidates say about AI, what bills do, and how the parties compare' };
  S.cardOpacity = 1;
  await hold(1.9);
  await pad('s0');
  await hold(0.5, (u) => { S.cardOpacity = 1 - u; });
  S.card = null;

  // 1. Home: headline numbers
  S.cursor.visible = true;
  mark('s1');
  caption('1 · Home', 'The big picture', '15 tracked races, 300 sourced records and 81 U.S. AI bills, all on one site.');
  const stats = await box('.stat-box', 0);
  const stats3 = await box('.stat-box', 2);
  ring({ x: stats.x, y: stats.y, w: stats3.x + stats3.w - stats.x, h: stats.h });
  await moveTo(stats.x + stats.w * 0.7, stats.y + stats.h * 0.6, 0.9);
  await hold(1.2);
  await pad('s1');

  // 2. Map
  ringOff();
  mark('s2');
  caption('2 · Map', 'Start with the map', 'Click a state, or a country in Europe, to open its races and AI bills.');
  await scrollWindow(440, 0.9);
  const mapBox = await box('.map-panel');
  ring(mapBox);
  const mi = await pointIn('path.state-path[aria-label^="Michigan"]');
  await moveTo(mi.x, mi.y, 0.9);
  await hold(0.5);
  await pad('s2');
  await click(async () => { await page.mouse.click(mi.x, mi.y); await page.waitForSelector('.state-modal-content .race-card'); await page.waitForTimeout(250); });
  ringOff();

  // 3. State pop-up
  mark('s3');
  caption('3 · State pop-up', 'Races, winners and voters', 'Each state shows its tracked races, who won, and where AI ranked for voters.');
  const cards = await box('.state-modal-content .race-card', 0);
  const card2 = await box('.state-modal-content .race-card', 1);
  ring({ x: cards.x, y: cards.y, w: card2.x + card2.w - cards.x, h: Math.max(cards.h, card2.h) });
  await hold(0.6);
  await moveTo(cards.x + cards.w * 0.55, cards.y + cards.h * 0.45, 0.8);
  await hold(0.4);
  await pad('s3');
  await click(async () => { await page.locator('.state-modal-content .race-card').first().click(); await page.waitForSelector('.race-modal-content'); await page.waitForTimeout(300); });
  ringOff();

  // 4. Race page
  mark('s4');
  caption('4 · Race page', 'Every candidate, side by side', "Each candidate's AI positions, with the source and a confidence label on every claim.");
  await hold(0.4);
  const target = await page.$eval('.race-modal-content', (m) => {
    const h = [...m.querySelectorAll('h2')].find((x) => /Pre-election tracking/.test(x.textContent));
    return h ? h.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - 20 : 1200;
  });
  await scrollEl('.race-modal-content', target, 1.4);
  const cand = await page.evaluate(() => {
    const hs = [...document.querySelectorAll('.race-modal-content h3')].filter((x) => /Abdul El-Sayed|Mike Rogers/.test(x.textContent));
    if (hs.length < 2) return null;
    const a = hs[0].getBoundingClientRect(), b = hs[1].getBoundingClientRect();
    return { x: Math.min(a.x, b.x) - 10, y: a.y - 10, w: Math.max(a.right, b.right) - Math.min(a.x, b.x) + 380, h: 420 };
  });
  if (cand) ring({ x: cand.x, y: cand.y, w: Math.min(cand.w, 1180), h: Math.min(cand.h, 860 - cand.y) });
  await moveTo(W * 0.42, 470, 0.8);
  await hold(0.5);
  // Open the Data centers tab: both candidates' sourced proposals, side by side.
  const dcTab = await box('.race-modal-content [role="tab"]:has-text("Data centers")');
  await moveTo(dcTab.x + dcTab.w / 2, dcTab.y + dcTab.h / 2, 0.6);
  await click(async () => { await page.locator('.race-modal-content [role="tab"]', { hasText: 'Data centers' }).first().click(); await page.waitForTimeout(250); });
  ringOff();
  const tabsTop = await page.$eval('.race-modal-content', (m) => {
    const t = m.querySelector('[role="tablist"]');
    return t.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - 12;
  });
  await scrollEl('.race-modal-content', tabsTop, 0.9);
  const row = await box('.race-modal-content .category-row', 0);
  ring({ x: row.x - 6, y: row.y - 6, w: row.w + 12, h: Math.min(row.h + 12, 860 - row.y) });
  const card = await box('.race-modal-content .category-row .policy-box', 0);
  await moveTo(card.x + card.w * 0.6, card.y + card.h * 0.55, 0.6);
  await hold(1.2);
  await pad('s4');
  ringOff();
  const close = await box('.race-modal-content .modal-close');
  await moveTo(close.x + close.w / 2, close.y + close.h / 2, 0.6);
  await click(async () => { await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(350); });
  S.cap = null;
  await scrollWindow(0, 0.6);

  // 5. Policy analysis
  await navChip('Policy analysis');
  mark('s5');
  caption('5 · Policy analysis', 'Who breaks with the party line', "Where candidates depart from their party's line, and whether their words match their actions.");
  await hold(0.3);
  await scrollWindow(330, 0.8);
  const lede = await box('main h2');
  ring({ x: lede.x - 4, y: lede.y - 4, w: 880, h: 200 });
  await moveTo(lede.x + 520, lede.y + 120, 0.6);
  await hold(0.9);
  await pad('s5');
  ringOff();
  await scrollWindow(0, 0.5);

  // 6. Party comparison
  await navChip('Party comparison');
  mark('s6');
  caption('6 · Party comparison', 'Democrats vs. Republicans', 'How much AI featured for each party, and where they agree or split, as downloadable figures.');
  await hold(0.2);
  await scrollWindow(660, 0.9);
  const fig = await box('main figure', 0);
  ring({ x: fig.x, y: fig.y, w: fig.w, h: Math.min(fig.h, 860 - fig.y) });
  await moveTo(fig.x + fig.w * 0.45, fig.y + 170, 0.6);
  await hold(1.1);
  await pad('s6');
  ringOff();
  await scrollWindow(0, 0.5);

  // 7. Legislation
  await navChip('Legislation');
  mark('s7');
  caption('7 · Legislation', 'The bills', 'Federal, state and European AI bills with sponsor, party, topic and status. Filter by party.');
  await hold(0.2);
  const pf = await box('.party-filter');
  ring(pf);
  const dem = await box('.party-filter .pf-chip', 1);
  await moveTo(dem.x + dem.w / 2, dem.y + dem.h / 2, 0.7);
  await hold(1.2);
  await pad('s7');
  ringOff();

  // 8. People
  await navChip('People');
  mark('s8');
  caption('8 · People', 'Every politician', 'A page for every candidate and bill sponsor. Find anyone by name.');
  await hold(0.2);
  const find = await box('main input[placeholder="Name"]');
  ring(find);
  await moveTo(find.x + 60, find.y + find.h / 2, 0.6);
  await hold(1.0);
  await pad('s8');
  ringOff();

  // 9. International, Methodology, Download data
  mark('s9');
  caption('9 · And more', 'International · Methodology · Download data', "Europe's elections, how every claim is sourced and checked, and the full dataset to download.");
  for (const l of ['International', 'Methodology', 'Download data']) {
    const b = await box(`a.chip:has-text("${l}")`);
    ring(b);
    await moveTo(b.x + b.w / 2, b.y + b.h / 2, 0.45);
    await hold(0.3);
  }
  await click(async () => { await page.evaluate(() => [...document.querySelectorAll('a.chip')].find((a) => a.textContent.trim() === 'Download data').click()); await page.waitForTimeout(300); });
  ringOff();
  await hold(0.6);
  await pad('s9');

  // 10. Ask: the chat box
  mark('s10a');
  caption('10 · Ask', 'The chat box, on every page', 'Bottom right. Ask about any race, person or bill.');
  const ask = await box('.assistant-button');
  ring(ask);
  await moveTo(ask.x + ask.w / 2, ask.y + ask.h / 2, 0.9);
  await hold(0.6);
  await pad('s10a');
  await click(async () => { await page.click('.assistant-button'); await page.waitForSelector('#assistant-input'); await page.waitForTimeout(250); });
  ringOff();
  S.markers.zoomIn = S.frame;
  const NEAR = { left: '640px', top: '610px', maxWidth: '520px' };
  mark('s10b');
  caption('10 · Ask', 'The chat box, on every page', 'Type a question about any race, person or bill.', NEAR);
  const input = await box('#assistant-input');
  await moveTo(input.x + 40, input.y + input.h / 2, 0.5);
  await click(async () => { await page.click('#assistant-input'); });
  const q = 'Who won the Michigan Senate race?';
  for (const ch of q) {
    await page.keyboard.type(ch);
    await render();
    await render();
  }
  await hold(0.3);
  await pad('s10b');
  const btn = await box('.assistant-form button[type="submit"]');
  await moveTo(btn.x + btn.w / 2, btn.y + btn.h / 2, 0.4);
  await click(async () => { await page.click('.assistant-form button[type="submit"]'); await page.waitForSelector('.assistant-answer .assistant-a', { timeout: 30000 }); await page.waitForTimeout(200); });
  mark('s10c');
  caption('10 · Ask', 'Answers from the site’s own data', 'Each answer links to the page that shows it, and to its source.', NEAR);
  const ans = await box('.assistant-answer');
  ring(ans);
  const more = await box('.assistant-answer a', 0);
  await moveTo(more.x + more.w * 0.5, more.y + more.h / 2, 0.8);
  await hold(1.4);
  await pad('s10c');
  S.markers.panel = await box('.assistant-panel');
  S.markers.zoomOut = S.frame;
  await hold(0.6);
  ringOff();

  // 11. End card
  mark('s11');
  S.card = { s: 'Explore it yourself', h: 'hrishikayshap.com/aipolicy', p: 'Map · Policy analysis · Party comparison · Legislation · People · Ask' };
  await hold(0.5, (u) => { S.cardOpacity = u; S.cursor.visible = u < 0.5; });
  S.cap = null;
  await hold(2.0);
  await pad('s11');

  fs.writeFileSync(path.join(__dirname, 'markers.json'), JSON.stringify({ ...S.markers, dsf: DSF, frames: S.frame }, null, 1));
  console.log(`frames: ${S.frame}, seconds: ${(S.frame / FPS).toFixed(1)}`, JSON.stringify(S.markers));
  await browser.close();
})();
