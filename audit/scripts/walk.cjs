// Phone-profile walk of Merchant of Rocks.
// usage: node walk.cjs <baseUrl> <outDir> [label]
// Profile: Playwright Chromium, iPhone 15 descriptor at 390x844, DPR 2, CPU 4x slower,
// Lighthouse slow 4G (150 ms RTT, 1.6 Mbps down, 750 kbps up).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const base = process.argv[2].replace(/\/$/, '');
const out = process.argv[3];
fs.mkdirSync(out, { recursive: true });
const log = [];
const note = (k, v) => { log.push([k, v]); console.log(k, typeof v === 'string' ? v : JSON.stringify(v)); };

const phone = { ...devices['iPhone 15'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };

async function throttle(page, cpu = 4, net = true) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  if (net) {
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
    });
  }
  return cdp;
}

const INIT = () => {
  window.__perf = { lt: [], paint: {} };
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__perf.lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__perf.paint[e.name] = Math.round(e.startTime)))).observe({ type: 'paint', buffered: true });
  } catch {}
};

// Visible UI text (outside the canvas), with computed size, colour and opacity chain.
const VISIBLE_TEXT = () => {
  const res = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim();
    if (!t) continue;
    const el = n.parentElement;
    if (!el || el.closest('script,style')) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') continue;
    let op = 1, e = el;
    while (e) { op *= parseFloat(getComputedStyle(e).opacity); e = e.parentElement; }
    if (op < 0.01) continue;
    res.push({ t, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), size: cs.fontSize, font: cs.fontFamily.slice(0, 40), color: cs.color, opacity: +op.toFixed(2) });
  }
  return res;
};

async function shot(page, name) {
  await page.screenshot({ path: path.join(out, name + '.png') });
}

(async () => {
  const browser = await chromium.launch();

  // ---------- 1. First visit, phone, throttled ----------
  {
    const ctx = await browser.newContext(phone);
    const page = await ctx.newPage();
    await page.addInitScript(INIT);
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 200)));
    const reqs = [];
    const t0 = Date.now();
    page.on('requestfinished', async (r) => {
      const s = await r.sizes().catch(() => null);
      reqs.push({ url: r.url().replace(base, ''), ms: Date.now() - t0, bytes: s ? s.responseBodySize + s.responseHeadersSize : null });
    });
    page.on('requestfailed', (r) => reqs.push({ url: r.url(), failed: r.failure()?.errorText }));
    await throttle(page);
    await page.goto(base + '/', { waitUntil: 'commit' });
    // Poll what a visitor sees over the first 30 s.
    const marks = {};
    for (let i = 0; i < 300; i++) {
      const s = await page.evaluate(() => ({
        title: !!document.querySelector('h1'),
        canvas: !!document.querySelector('canvas'),
        hint: [...document.querySelectorAll('div')].some((d) => /drag/i.test(d.textContent || '') && d.children.length === 0 && d.getBoundingClientRect().width > 0 && getComputedStyle(d).display !== 'none'),
      })).catch(() => ({}));
      const t = Date.now() - t0;
      for (const k of Object.keys(s)) if (s[k] && !(k in marks)) marks[k] = t;
      if (t > 2500 && !marks.s25) { marks.s25 = t; await shot(page, '01-phone-2_5s'); }
      if (t > 5000 && !marks.s5) { marks.s5 = t; await shot(page, '02-phone-5s'); }
      if (reqs.some((r) => /dodo\.glb/.test(r.url)) && !marks.glb) marks.glb = reqs.find((r) => /dodo\.glb/.test(r.url)).ms;
      if (marks.glb && t > marks.glb + 6000) break;
      if (t > 40000) break;
      await page.waitForTimeout(100);
    }
    note('phone.marks_ms', marks);
    await shot(page, '03-phone-loaded');
    note('phone.paint', await page.evaluate(() => window.__perf.paint));
    note('phone.text', await page.evaluate(VISIBLE_TEXT));
    note('phone.scrollWidth', await page.evaluate(() => document.documentElement.scrollWidth));
    note('phone.requests', reqs.map((r) => `${r.ms}ms ${r.bytes ?? ''}B ${r.failed ?? ''} ${r.url.slice(0, 110)}`));
    note('phone.totalBytes', reqs.reduce((a, r) => a + (r.bytes || 0), 0));
    // Touch targets
    note('phone.targets', await page.evaluate(() => [...document.querySelectorAll('button,a,[role=radio]')].map((b) => { const r = b.getBoundingClientRect(); return `${b.getAttribute('aria-label') || b.textContent.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`; })));

    // Drag the bird: from the pendant centre, out and up, release (fling).
    const vp = page.viewportSize();
    const sx = vp.width / 2, sy = vp.height * 0.5;
    const before = await page.screenshot();
    fs.writeFileSync(path.join(out, '04-phone-before-drag.png'), before);
    const tDrag = Date.now();
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(sx + i * 12, sy - i * 8);
    await shot(page, '05-phone-dragging');
    await page.mouse.up();
    await page.waitForTimeout(400);
    await shot(page, '06-phone-after-fling');
    note('phone.dragMs', Date.now() - tDrag);
    note('phone.textAfterDrag', await page.evaluate(VISIBLE_TEXT));
    note('phone.longtasks', await page.evaluate(() => window.__perf.lt.filter((x) => x[1] > 100)));
    note('phone.longestTask', await page.evaluate(() => Math.max(0, ...window.__perf.lt.map((x) => x[1]))));
    note('phone.errors', errors);
    await ctx.close();
  }

  // ---------- 2. Desktop 1440, unthrottled ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(4000);
    await shot(page, '07-desktop-1440');
    note('desktop.text', await page.evaluate(VISIBLE_TEXT));
    // Keyboard: Tab through and record focus + its visible ring.
    const foci = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      foci.push(await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return 'body'; const cs = getComputedStyle(a); return `${a.tagName} "${a.getAttribute('aria-label') || a.textContent.trim()}" outline=${cs.outlineStyle}/${cs.outlineWidth} shadow=${cs.boxShadow.slice(0, 60)}`; }));
      if (i === 2) await shot(page, '08-desktop-focus');
    }
    note('desktop.tabOrder', foci);
    // Each collection: screenshot + contrast of hint and count text against what's behind them.
    for (const [i, id] of ['pulses', 'terminal', 'bumblebee', 'bubblegum'].entries()) {
      await page.keyboard.press('Digit' + (i + 1));
      await page.waitForTimeout(1200);
      await shot(page, `09-desktop-${id}`);
    }
    note('desktop.errors', errors);
    await ctx.close();
  }

  // ---------- 3. 404 ----------
  {
    const ctx = await browser.newContext(phone);
    const page = await ctx.newPage();
    const r = await page.goto(base + '/nope');
    await page.waitForTimeout(1500);
    note('404.status', r.status());
    note('404.text', await page.evaluate(VISIBLE_TEXT));
    await shot(page, '10-phone-404');
    await ctx.close();
  }

  // ---------- 4. Reduced motion: does it move on its own? ----------
  {
    const ctx = await browser.newContext({ ...phone, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(5000);
    const a = await page.screenshot();
    await page.waitForTimeout(1500);
    const b = await page.screenshot();
    fs.writeFileSync(path.join(out, '11a-reduced-motion.png'), a);
    fs.writeFileSync(path.join(out, '11b-reduced-motion-1_5s-later.png'), b);
    note('reducedMotion.identical', Buffer.compare(a, b) === 0);
    await ctx.close();
  }
  await browser.close();

  // ---------- 5. WebGL disabled ----------
  {
    const b2 = await chromium.launch({ args: ['--disable-webgl', '--disable-webgl2'] });
    const ctx = await b2.newContext(phone);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 200)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
    await page.goto(base + '/', { waitUntil: 'networkidle' }).catch((e) => errors.push('goto ' + e.message));
    await page.waitForTimeout(4000);
    note('nowebgl.text', await page.evaluate(VISIBLE_TEXT));
    note('nowebgl.errors', errors);
    await shot(page, '12-phone-no-webgl');
    await b2.close();
  }
  fs.writeFileSync(path.join(out, 'walk-log.json'), JSON.stringify(log, null, 1));
})();
