// Two-person walk. usage: node flow.cjs <base> <out>
const { chromium, devices } = require('playwright');
const fs = require('fs'); const path = require('path');
const base = process.argv[2]; const out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
const log = {}; const note = (k, v) => { log[k] = v; console.log(k, JSON.stringify(v)); };
const RECTS = () => [...document.querySelectorAll('h1,p,button,a,[role=radiogroup],div')].filter(e => {
  const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
  return r.width && r.height && cs.display !== 'none' && (e.matches('h1,p,button,a,[role=radiogroup]') || (e.children.length === 0 && e.textContent.trim()));
}).map(e => { const r = e.getBoundingClientRect(); let op = 1, x = e; while (x) { op *= +getComputedStyle(x).opacity; x = x.parentElement; }
  return { tag: e.tagName, text: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 60), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), op: +op.toFixed(2) }; }).filter(r => r.op > 0.02);
async function throttle(page) { const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 }); }
(async () => {
  const browser = await chromium.launch();
  // ---- Stranger on a phone ----
  {
    const ctx = await browser.newContext({ ...devices['iPhone 15'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage(); await throttle(page);
    const t0 = Date.now(); page.goto(base + '/').catch(() => {});
    for (const s of [1, 3, 5, 7, 9, 12]) { await page.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0))); await page.screenshot({ path: `${out}/P-${String(s).padStart(2, '0')}s.png` }); }
    note('phone.rects', await page.evaluate(RECTS));
    // Where is the canvas? find the brightest blob in centre
    const W = 390, H = 844;
    // Drag from bird centre
    const sx = 230, sy = 500;
    await page.mouse.move(sx, sy); await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(sx - i * 10, sy - i * 14);
    await page.screenshot({ path: `${out}/P-20-dragging.png` });
    for (let i = 1; i <= 4; i++) await page.mouse.move(sx - 100 + i * 40, sy - 140 + i * 20);
    await page.mouse.up(); await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/P-21-after-fling.png` });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}/P-22-settled.png` });
    // Try the switcher: tap "2"
    const radios = page.locator('[role=radio]');
    await radios.nth(1).tap(); await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/P-30-tapped-2.png` });
    await radios.nth(2).tap(); await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/P-31-tapped-3.png` });
    await radios.nth(3).tap(); await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/P-32-tapped-4.png` });
    note('phone.rects.bubblegum', await page.evaluate(RECTS));
    await radios.nth(0).tap(); await page.waitForTimeout(900);
    // Reset
    await page.getByRole('button', { name: /reset/i }).tap(); await page.waitForTimeout(200);
    await page.screenshot({ path: `${out}/P-40-reset-200ms.png` }); await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/P-41-reset-settled.png` });
    // Mute
    await page.getByRole('button', { name: /mute/i }).tap(); await page.waitForTimeout(300);
    await page.screenshot({ path: `${out}/P-50-muted.png` });
    // Credit
    const credit = page.getByRole('link', { name: /khalpat/i });
    note('phone.credit', { href: await credit.getAttribute('href'), target: await credit.getAttribute('target') });
    await ctx.close();
  }
  // ---- Dodo design lead on a laptop ----
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const t0 = Date.now(); page.goto(base + '/').catch(() => {});
    for (const s of [1, 3, 6]) { await page.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0))); await page.screenshot({ path: `${out}/D-0${s}s.png` }); }
    note('desk.rects', await page.evaluate(RECTS));
    // Hover the bird — does the cursor change?
    await page.mouse.move(760, 520); await page.waitForTimeout(300);
    note('desk.cursorOverBird', await page.evaluate(() => getComputedStyle(document.elementFromPoint(760, 520)).cursor + ' / body ' + document.body.style.cursor));
    await page.mouse.down(); for (let i = 1; i <= 10; i++) await page.mouse.move(760 - i * 20, 520 - i * 10);
    await page.screenshot({ path: `${out}/D-10-dragging.png` });
    await page.mouse.up(); await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/D-11-after.png` });
    await page.keyboard.press('Space'); await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/D-12-space.png` });
    for (const k of ['2', '3', '4']) { await page.keyboard.press(k); await page.waitForTimeout(900); await page.screenshot({ path: `${out}/D-2${k}-key.png` }); }
    await page.keyboard.press('1'); await page.waitForTimeout(900);
    // Tab order
    const order = [];
    for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('aria-label') || a.textContent.trim() || a.tagName) : null; })); }
    note('desk.tabOrder', order);
    await ctx.close();
  }
  fs.writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
  await browser.close();
})();
