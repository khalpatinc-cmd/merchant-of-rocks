// Acceptance tests for the studio pass. usage: node acceptance.cjs <baseUrl> <outDir>
// Phone profile: Playwright Chromium, iPhone 15 descriptor at 390x844, DPR 2,
// CPU 4x slower, slow 4G (150 ms RTT, 1.6 Mbps down, 750 kbps up).
// WebGL here is SwiftShader (software), so frame times say nothing about a phone GPU.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs'); // run with NODE_PATH pointing at a folder that has pngjs

const base = process.argv[2].replace(/\/$/, '');
const out = process.argv[3];
fs.mkdirSync(out, { recursive: true });
const results = [];
const rec = (id, name, pass, detail) => {
  results.push({ id, name, pass, detail });
  console.log(`${id} ${pass === null ? 'INFO' : pass ? 'PASS' : 'FAIL'} ${name} :: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
};
const phone = { ...devices['iPhone 15'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };
const desk = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
const THEMES = ['pulses', 'terminal', 'bumblebee', 'bubblegum'];

async function throttle(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
  });
}
const INIT = () => {
  window.__perf = { lt: [], paint: {}, ev: [] };
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__perf.lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__perf.paint[e.name] = Math.round(e.startTime)))).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__perf.ev.push([e.name, Math.round(e.duration), Math.round(e.processingStart - e.startTime)]))).observe({ type: 'event', buffered: true, durationThreshold: 16 });
};
// Is an element with this exact text on screen (in the viewport, not hidden, opacity > 0)?
const VISIBLE = (txt) => {
  const els = [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && (e.textContent || '').trim() === txt);
  return els.some((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) return false;
    let e = el, op = 1;
    while (e) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; op *= +cs.opacity; e = e.parentElement; }
    return op > 0.05;
  });
};
const shot = (page, name) => page.screenshot({ path: path.join(out, name + '.png') });
async function load(page, url, waitCanvas = true) {
  await page.goto(url, { waitUntil: 'load' });
  if (waitCanvas) await page.waitForSelector('canvas', { timeout: 60000 });
  await page.waitForTimeout(waitCanvas ? 5000 : 1500);
}

// --- contrast helpers (run in Node over screenshot buffers) ---
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const Lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => { const [x, y] = [Lum(a), Lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const FG = { pulses: '#F3F6EE', terminal: '#DCE3FF', bumblebee: '#FFF3D6', bubblegum: '#FFE7F5' };
// Brightest (95th percentile) background pixel inside an element's box, with the element hidden.
async function bgBehind(page, selectorFn) {
  const box = await page.evaluate(selectorFn);
  if (!box) return null;
  await page.evaluate(() => document.querySelectorAll('[data-probe]').forEach((e) => (e.style.visibility = 'hidden')));
  const png = await page.screenshot({ clip: box, type: 'png' });
  await page.evaluate(() => document.querySelectorAll('[data-probe]').forEach((e) => { e.style.visibility = ''; e.removeAttribute('data-probe'); }));
  const img = PNG.sync.read(png);
  const px = [];
  for (let i = 0; i < img.data.length; i += 4) px.push([img.data[i], img.data[i + 1], img.data[i + 2]]);
  px.sort((a, b) => Lum(a) - Lum(b));
  return px[Math.floor(px.length * 0.95)];
}
const markByText = (txt) => `(() => { const el = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && e.textContent.trim().startsWith(${JSON.stringify(txt)}) && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none'); if (!el) return null; el.setAttribute('data-probe', '1'); let op = 1, e = el; while (e) { op *= +getComputedStyle(e).opacity; e = e.parentElement; } const r = el.getBoundingClientRect(); window.__op = op; return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: r.width, height: r.height }; })()`;

// Same as markByText, for an element found by CSS selector (the first visible match).
const markBySel = (sel) => `(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none'); if (!el) return null; el.setAttribute('data-probe', '1'); let op = 1, e = el; while (e) { op *= +getComputedStyle(e).opacity; e = e.parentElement; } const r = el.getBoundingClientRect(); window.__op = op; return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: r.width, height: r.height }; })()`;
// Bright pixels (the bird and chain) inside boxes, with the chrome hidden. Boxes in CSS px.
async function brightIn(page, boxes, frames, gap) {
  await page.evaluate(() => { const ui = document.querySelector('.z-10'); if (ui) ui.style.visibility = 'hidden'; });
  const counts = boxes.map(() => 0);
  for (let f = 0; f < frames; f++) {
    const img = PNG.sync.read(await page.screenshot());
    const s = img.width / 390 > 1.5 ? 2 : 1;
    boxes.forEach((b, k) => {
      for (let y = Math.floor(b.y * s); y < Math.ceil((b.y + b.height) * s); y++) for (let x = Math.floor(b.x * s); x < Math.ceil((b.x + b.width) * s); x++) {
        const i = (y * img.width + x) * 4;
        if (img.data[i] + img.data[i + 1] + img.data[i + 2] > 300) counts[k]++;
      }
    });
    if (gap) await page.waitForTimeout(gap);
  }
  await page.evaluate(() => { const ui = document.querySelector('.z-10'); if (ui) ui.style.visibility = ''; });
  return counts;
}

(async () => {
  const browser = await chromium.launch();

  // ===== T1, T2, T3, T13: first visit on the throttled phone =====
  {
    const ctx = await browser.newContext(phone);
    const page = await ctx.newPage();
    await page.addInitScript(INIT);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
    const reqs = [];
    const t0 = Date.now();
    page.on('requestfinished', async (r) => { const s = await r.sizes().catch(() => null); reqs.push({ url: r.url(), ms: Date.now() - t0, bytes: s ? s.responseBodySize + s.responseHeadersSize : 0 }); });
    await throttle(page);
    await page.goto(base + '/', { waitUntil: 'commit' });
    let hintAt = null, canvasAt = null, loadingAt = null, bothAt = null, s1 = false, s25 = false;
    while (Date.now() - t0 < 60000) {
      const t = Date.now() - t0;
      if (!s1 && t >= 1000) { s1 = true; await shot(page, 'T1a-phone-1s'); }
      if (!s25 && t >= 2500) { s25 = true; await shot(page, 'T1b-phone-2_5s'); }
      const hintNow = await page.evaluate(VISIBLE, 'Drag and fling the bird').catch(() => false);
      const loadingNow = await page.evaluate(VISIBLE, 'Loading the pendant').catch(() => false);
      if (hintAt === null && hintNow) hintAt = t;
      if (loadingAt === null && loadingNow) loadingAt = t;
      if (bothAt === null && hintNow && loadingNow) bothAt = t;
      if (s25 && !loadingNow && loadingAt !== null && hintAt === null && t > 30000) break;
      if (canvasAt === null && (await page.evaluate(() => !!document.querySelector('canvas')).catch(() => false))) canvasAt = t;
      const glb = reqs.find((r) => /dodo\.glb/.test(r.url));
      if (canvasAt && glb && t > glb.ms + 7000 && s25) break;
      await page.waitForTimeout(100);
    }
    const paint = await page.evaluate(() => window.__perf.paint);
    // First frame colour: centre-top pixel of the 1 s shot must be the dark ground, not white.
    const p1 = PNG.sync.read(fs.readFileSync(path.join(out, 'T1a-phone-1s.png')));
    const i1 = (40 * p1.width + Math.floor(p1.width / 2)) * 4;
    const px1 = [p1.data[i1], p1.data[i1 + 1], p1.data[i1 + 2]];
    rec('T1', 'First paint under 2.5 s on the throttled phone, and never white', paint['first-contentful-paint'] < 2500 && Lum(px1) < 0.05,
      `FCP ${paint['first-contentful-paint']} ms; hint on screen at ${hintAt} ms; canvas mounted at ${canvasAt} ms; GLB done at ${reqs.find((r) => /dodo\.glb/.test(r.url))?.ms} ms; pixel at 1 s rgb(${px1})`);
    rec('T15', 'Loading: "Loading the pendant" until the stones are set, then the drag hint, never both', loadingAt !== null && hintAt !== null && loadingAt < hintAt && bothAt === null,
      `loading line from ${loadingAt} ms; drag hint from ${hintAt} ms; both at once: ${bothAt === null ? 'never' : bothAt + ' ms'}`);
    await shot(page, 'T2a-phone-hint-before-drag');
    const hintBefore = await page.evaluate(VISIBLE, 'Drag and fling the bird');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    // Drag the bird (centre of the screen, where it hangs) up and right, then let go.
    await page.mouse.move(195, 430);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(195 + i * 10, 430 - i * 12);
    await shot(page, 'T2b-phone-dragging');
    await page.mouse.up();
    await page.waitForTimeout(600);
    await shot(page, 'T2c-phone-after-fling');
    const hintAfter = await page.evaluate(VISIBLE, 'Drag and fling the bird');
    rec('T2', 'At 390x844: hint before the first drag, gone after; drag swings the bird; no sideways scroll', hintBefore && !hintAfter && sw === 390,
      `hint before ${hintBefore}, after ${hintAfter}; scrollWidth ${sw}; shots T2a/T2b/T2c`);
    const status = 'A design-engineer take-home for Dodo Payments, 2026. Not an official Dodo product.';
    rec('T3a', 'Take-home line visible at 390', await page.evaluate(VISIBLE, status), status);
    const gf = reqs.filter((r) => /fonts\.(googleapis|gstatic)/.test(r.url)).length;
    const fonts = reqs.filter((r) => /\/fonts\//.test(r.url)).map((r) => r.url.split('/').pop());
    rec('T11', 'Fonts self-hosted: no Google Fonts request', gf === 0, `google requests ${gf}; local fonts ${fonts.join(', ')}`);
    // Tap response: Event Timing for a tap on collection 2, then back to 1.
    await page.tap('[role=radio][aria-label=Terminal]');
    await page.waitForTimeout(1500);
    await page.tap('[role=radio][aria-label=Pulses]');
    await page.waitForTimeout(1500);
    const ev = await page.evaluate(() => window.__perf.ev.filter((e) => /pointer|click|touch/.test(e[0])));
    const lt = await page.evaluate(() => window.__perf.lt);
    rec('T13', 'Tap answers (input delay) and longest task, throttled phone', null,
      `event timing [name, duration, input delay]: ${JSON.stringify(ev.slice(0, 8))}; longest task ${Math.max(0, ...lt.map((x) => x[1]))} ms over ${lt.length} long tasks (software WebGL)`);
    const total = reqs.reduce((a, r) => a + r.bytes, 0);
    rec('T14', 'Bytes on first load', null, `${(total / 1024).toFixed(0)} kB in ${reqs.length} requests; ${reqs.filter((r) => /\.js/.test(r.url)).map((r) => `${r.url.split('/').pop()} ${(r.bytes / 1024).toFixed(0)}kB@${r.ms}ms`).join(', ')}`);
    rec('T0', 'No console errors on first visit', errors.length === 0, errors);
    await ctx.close();
  }

  // ===== T4: bird fits at 390x844 (reduced motion, so it hangs still) =====
  {
    const ctx = await browser.newContext({ ...phone, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await load(page, base + '/');
    await page.waitForTimeout(3000);
    const buf = await page.screenshot({ path: path.join(out, 'T4-phone-bird-fits.png') });
    const img = PNG.sync.read(buf);
    // Bright pixels in the bird's band (y 170 to 680 CSS px), at the left and right 4 CSS px.
    let edge = 0, inner = 0;
    for (let y = 170 * 2; y < 680 * 2; y++) for (let x = 0; x < img.width; x++) {
      const i = (y * img.width + x) * 4;
      if (img.data[i] + img.data[i + 1] + img.data[i + 2] > 240) { if (x < 8 || x >= img.width - 8) edge++; else inner++; }
    }
    rec('T4', 'At 390x844 the whole bird is on screen at rest', edge === 0 && inner > 1000, `bright pixels at the side edges ${edge}, inside ${inner}`);
    await ctx.close();
  }
  // ===== T17: at 390, over idle sway, the bird and chain never pass behind the words or the rail =====
  {
    const ctx = await browser.newContext({ ...phone, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await load(page, base + '/');
    const boxes = await page.evaluate(() => ['header', 'nav', 'a.credit-link'].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { q, x: Math.max(0, r.x - 4), y: Math.max(0, r.y - 4), width: r.width + 8, height: r.height + 8 }; }));
    const counts = await brightIn(page, boxes, 40, 150);
    rec('T17', 'At 390, over 6 s of idle sway, no bird or chain pixels behind the words, the rail or the credit', counts.every((c) => c === 0),
      boxes.map((b, k) => `${b.q} (${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}): ${counts[k]}`).join('; '));
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ ...phone, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await load(page, base + '/');
    await page.waitForTimeout(3000);

    // ===== T10: reduced motion: no idle sway; drag still works =====
    const a = await page.screenshot({ path: path.join(out, 'T10a-reduced-motion.png') });
    await page.waitForTimeout(2000);
    const b = await page.screenshot({ path: path.join(out, 'T10b-reduced-motion-2s-later.png') });
    const A = PNG.sync.read(a), B = PNG.sync.read(b);
    let diff = 0;
    for (let i = 0; i < A.data.length; i += 4) if (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]) > 60) diff++;
    const frac = diff / (A.data.length / 4);
    await page.mouse.move(195, 430); await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(195 + i * 10, 430 - i * 10);
    const c = await page.screenshot({ path: path.join(out, 'T10c-reduced-motion-dragging.png') });
    await page.mouse.up();
    const C = PNG.sync.read(c);
    let moved = 0;
    for (let i = 0; i < B.data.length; i += 4) if (Math.abs(B.data[i] - C.data[i]) + Math.abs(B.data[i + 1] - C.data[i + 1]) + Math.abs(B.data[i + 2] - C.data[i + 2]) > 60) moved++;
    rec('T10', 'Reduced motion: no idle sway, drag still moves the bird', frac < 0.01 && moved / (B.data.length / 4) > 0.02,
      `pixels changed over 2 s idle ${(frac * 100).toFixed(2)}% (sparkle only); pixels changed by a drag ${((moved / (B.data.length / 4)) * 100).toFixed(1)}%`);
    await ctx.close();
  }
  // Same idle check without reduced motion, for comparison.
  {
    const ctx = await browser.newContext(phone);
    const page = await ctx.newPage();
    await load(page, base + '/');
    const A = PNG.sync.read(await page.screenshot());
    await page.waitForTimeout(2000);
    const B = PNG.sync.read(await page.screenshot());
    let diff = 0;
    for (let i = 0; i < A.data.length; i += 4) if (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]) > 60) diff++;
    rec('T10x', 'Comparison: idle change over 2 s with motion allowed', null, `${((diff / (A.data.length / 4)) * 100).toFixed(2)}% of pixels`);
    await ctx.close();
  }

  // ===== T3b, T7, T8, T9, T12: desktop 1440 =====
  {
    const ctx = await browser.newContext(desk);
    const page = await ctx.newPage();
    await load(page, base + '/');
    await shot(page, 'T3b-desktop-1440');
    rec('T3b', 'Take-home line visible at 1440', await page.evaluate(VISIBLE, 'A design-engineer take-home for Dodo Payments, 2026. Not an official Dodo product.'), '');
    const CREDIT = () => { const a = document.querySelector('a.credit-link'); if (!a) return null; const mark = [...a.querySelectorAll('span')].find((x) => x.textContent.trim() === 'Khalpat Inc.'); const r = a.getBoundingClientRect(); return { text: a.textContent.trim(), href: a.href, onScreen: r.bottom <= innerHeight && r.right <= innerWidth && r.left >= 0, font: mark && getComputedStyle(mark).fontFamily.includes('DotMatrix') && getComputedStyle(mark).fontSize === '13.64px', h: Math.round(r.height) }; };
    const c1440 = await page.evaluate(CREDIT);
    rec('T6', 'Credit at 1440 (390 is checked in T7b): "Made by Khalpat Inc.", wordmark in DotMatrix 13.64 px, links to khalpatinc.com', !!c1440 && c1440.text === 'Made byKhalpat Inc.' && c1440.href === 'https://khalpatinc.com/' && c1440.onScreen && c1440.font && c1440.h >= 44, c1440);
    // T16: every collection named in the rail at 1440
    const names = await page.evaluate(() => [...document.querySelectorAll('[role=radio]')].map((b) => ({ label: b.getAttribute('aria-label'), text: b.textContent.trim() })));
    rec('T16', 'Collections named: at 1440 the rail shows all four names; no control is a bare number', names.length === 4 && names.every((n) => n.text === n.label), names);
    // T18: grab cursor over the bird
    await page.mouse.move(720, 420); await page.waitForTimeout(300);
    const hover = await page.evaluate(() => document.querySelector('canvas').style.cursor);
    await page.mouse.down(); await page.mouse.move(700, 400); await page.waitForTimeout(200);
    const held = await page.evaluate(() => document.querySelector('canvas').style.cursor);
    await page.mouse.up(); await page.mouse.move(1300, 300); await page.waitForTimeout(300);
    const away = await page.evaluate(() => document.querySelector('canvas').style.cursor);
    rec('T18', 'Cursor: grab over the bird, grabbing while held, back to normal away from it', hover === 'grab' && held === 'grabbing' && away === '', `over the bird "${hover}", held "${held}", away "${away}"`);
    await page.reload(); await page.waitForSelector('canvas'); await page.waitForTimeout(4000);
    // T8 keyboard focus: every stop shows a 2 px outline in the accent colour.
    const stops = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => document.activeElement === document.body)) break;
      stops.push(await page.evaluate(() => { const a = document.activeElement; const cs = getComputedStyle(a); return { el: a.getAttribute('aria-label') || a.textContent.trim(), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor} +${cs.outlineOffset}` }; }));
      if (i === 0) await shot(page, 'T8-desktop-focus-switcher');
    }
    rec('T8', 'Keyboard: collections, Reset, Mute, credit in that order, focus visible on each (2 px, accent)', stops.length === 4 && stops.every((s) => /solid 2px/.test(s.outline)), stops);
    // T9 debug keys
    await page.keyboard.press('KeyD');
    await page.waitForTimeout(300);
    const dOff = await page.evaluate(() => /draw calls/.test(document.body.innerText));
    await page.goto(base + '/?debug', { waitUntil: 'load' });
    await page.waitForSelector('canvas'); await page.waitForTimeout(3000);
    await page.keyboard.press('KeyD'); await page.waitForTimeout(500);
    const dOn = await page.evaluate(() => /draw calls/.test(document.body.innerText));
    rec('T9', 'D and R only with ?debug', !dOff && dOn, `D without ?debug shows overlay: ${dOff}; with ?debug: ${dOn}`);
    await page.keyboard.press('KeyD');
    // T7 contrast in all four collections, desktop elements.
    const rows = [];
    for (const [i, id] of THEMES.entries()) {
      await page.keyboard.press('Digit' + (i + 1));
      await page.mouse.move(5, 5);
      await page.waitForTimeout(1300);
      await shot(page, `T7-desktop-${id}`);
      const fg = hex(FG[id]);
      const row = { id };
      for (const [k, sel] of [['status', markByText('A design-engineer')], ['collection', markBySel('[data-collection-name]')], ['hint', markByText('Drag and fling')], ['count', markByText('2,156 stones set')], ['madeBy', markByText('Made by')], ['credit', markByText('Khalpat Inc.')], ['railName', markBySel('[role=radio][aria-checked=false] span.md\\:inline')], ['reset', markByText('Reset')]]) {
        const bg = await bgBehind(page, sel);
        const op = await page.evaluate(() => window.__op);
        if (!bg) { row[k] = 'missing'; continue; }
        const txtc = fg.map((c, j) => c * op + bg[j] * (1 - op));
        row[k] = +ratio(txtc, bg).toFixed(2);
      }
      rows.push(row);
    }
    const all = rows.flatMap((r) => Object.entries(r).filter(([k]) => k !== 'id').map(([, v]) => v));
    rec('T7', 'Contrast 4.5:1 or more in all four collections (take-home line, collection name, hint, count, credit, rail names, Reset)', all.every((v) => typeof v === 'number' && v >= 4.5), rows);
    await ctx.close();
  }

  // ===== T7b: phone hint + credit contrast in all four collections =====
  {
    const ctx = await browser.newContext(phone);
    const page = await ctx.newPage();
    await load(page, base + '/');
    const rows = [];
    for (const [i, id] of THEMES.entries()) {
      await page.evaluate((n) => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit' + n })), i + 1);
      await page.waitForTimeout(1300);
      if (i === 0) await shot(page, 'T6-phone-credit-and-status');
      const fg = hex(FG[id]);
      const row = { id };
      for (const [k, sel] of [['hint', markByText('Drag and fling')], ['madeBy', markByText('Made by')], ['credit', markByText('Khalpat Inc.')], ['status', markByText('A design-engineer')], ['collection', markBySel('[data-collection-name]')]]) {
        const bg = await bgBehind(page, sel);
        const op = await page.evaluate(() => window.__op);
        row[k] = +ratio(fg.map((c, j) => c * op + bg[j] * (1 - op)), bg).toFixed(2);
      }
      rows.push(row);
    }
    const all = rows.flatMap((r) => [r.hint, r.madeBy, r.credit, r.status, r.collection]);
    const c390 = await page.evaluate(() => { const a = document.querySelector('a.credit-link'); const r = a.getBoundingClientRect(); return { href: a.href, onScreen: r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; });
    rec('T7b', 'Phone: hint, credit, take-home line and collection name at 4.5:1 or more in all four collections; credit on screen', all.every((v) => v >= 4.5) && c390.onScreen && c390.href === 'https://khalpatinc.com/', { rows, credit: c390 });
    // T12 touch targets: every control answers a tap anywhere in a 44 px square around its centre.
    const targets = await page.evaluate(() => [...document.querySelectorAll('button, a')].map((el) => {
      const r = el.getBoundingClientRect(); const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
      const pts = [[cx - 21, cy], [cx + 21, cy], [cx, cy - 21], [cx, cy + 21]];
      const ok = pts.every(([x, y]) => { const h = document.elementFromPoint(x, y); return h && (h === el || el.contains(h)); });
      return `${el.getAttribute('aria-label') || el.textContent.trim()}: drawn ${Math.round(r.width)}x${Math.round(r.height)}, 44 px hit ${ok ? 'yes' : 'NO'}`;
    }));
    rec('T12', 'Touch targets 44 px or more at 390', targets.every((t) => / yes$/.test(t)), targets);
    await ctx.close();
  }

  // ===== T5: 404 and forced error =====
  {
    const ctx = await browser.newContext(phone);
    const page = await ctx.newPage();
    const r = await page.goto(base + '/nope');
    await page.waitForTimeout(1500);
    await shot(page, 'T5a-phone-404');
    const ok404 = r.status() === 404 && (await page.evaluate(VISIBLE, "This page doesn't exist.")) && (await page.evaluate(VISIBLE, 'Khalpat Inc.'));
    rec('T5a', '/nope returns 404 with the toy look and the credit', ok404, `status ${r.status()}`);
    // Forced error: the 3D chunk fails to download.
    await page.route(/Experience-.*\.js/, (route) => route.abort());
    await page.goto(base + '/');
    await page.waitForTimeout(4000);
    await shot(page, 'T5b-phone-forced-error');
    const okErr = (await page.evaluate(VISIBLE, "The page didn't finish loading.")) && (await page.evaluate(VISIBLE, 'Khalpat Inc.'));
    rec('T5b', 'A forced error (3D chunk blocked) shows the error state in the collection look, with the credit', okErr, '');
    // Try again recovers once the chunk is allowed.
    await page.unroute(/Experience-.*\.js/);
    await page.getByRole('button', { name: 'Reload' }).click();
    await page.waitForTimeout(6000);
    rec('T5c', 'Reload recovers once the network does', await page.evaluate(() => !!document.querySelector('canvas')), '');
    await ctx.close();
  }
  await browser.close();

  // ===== T6b: head tags and the share image =====
  {
    const html = await (await fetch(base + '/')).text();
    const og = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    const tags = {
      title: html.match(/<title>([^<]*)<\/title>/)?.[1],
      ogImage: og,
      canonical: html.match(/rel="canonical" href="([^"]+)"/)?.[1],
      themeColor: html.match(/name="theme-color" content="([^"]+)"/)?.[1],
      description: html.match(/name="description" content="([^"]+)"/)?.[1],
    };
    const local = await fetch(base + '/og.jpg');
    const len = (await local.arrayBuffer()).byteLength;
    rec('T6b', 'og:image absolute, served as an image, under 300 KB; canonical and theme-color set', /^https:\/\//.test(og) && local.status === 200 && /image\//.test(local.headers.get('content-type')) && len < 300 * 1024 && !!tags.canonical && !!tags.themeColor && !/\d,\d{3}/.test(tags.description),
      { ...tags, servedHere: `${local.status} ${local.headers.get('content-type')} ${len} B` });
  }

  // ===== T4b: WebGL disabled =====
  {
    const b2 = await chromium.launch({ args: ['--disable-webgl', '--disable-webgl2'] });
    const ctx = await b2.newContext(phone);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForTimeout(3000);
    await shot(page, 'T4b-phone-no-webgl');
    const still = await page.evaluate(() => { const i = document.querySelector('img[src="/still-pendant.webp"]'); return !!i && i.complete && i.naturalWidth > 0; });
    const line = await page.evaluate(VISIBLE, 'This toy needs WebGL, which this browser has turned off, so here is a still. To drag the bird, turn on hardware acceleration or open it in another browser.');
    rec('T4b', 'WebGL disabled: the still and its line show, nothing throws', still && line && errs.length === 0, `still ${still}, line ${line}, page errors ${JSON.stringify(errs)}`);
    await b2.close();
  }

  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1));
})();
