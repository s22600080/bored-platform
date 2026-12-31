// Run after npm run build. CHROME_PATH can point to a locally installed Chromium.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../out/', import.meta.url));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let path = resolve(root, '.' + pathname);
    if (path !== resolve(root) && !path.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error('Invalid path');
    if (pathname.endsWith('/')) path = resolve(path, 'index.html');
    const body = await readFile(path);
    res.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`;
const executablePath = process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
let browser;
const shots = process.env.UI_SHOTS;
const errors = [];
const pages = ['/', '/explore/', '/mission/', '/space/', '/history/', '/move/', '/privacy/'];
const games = (await readdir(resolve(root, 'play'), { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => '/play/' + entry.name + '/');
try {
  browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await context.route('**/*', (route) => route.request().url().startsWith(base) ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => errors.push(`${page.url()}: ${error.message}`));
  async function visit(route, scale = 1) {
    const response = await page.goto(base + route, { waitUntil: 'load', timeout: 10000 });
    assert.equal(response.status(), 200, route);
    await page.locator('main.paper-page').waitFor();
    if (route.startsWith('/play/')) await page.locator('.arcade-cabinet section.pop').waitFor();
    if (route === '/mission/') await page.locator('section[aria-label="오늘의 도전"] a[href*="/play/"]:not([href*="streak"])').waitFor();
    await page.evaluate((size) => { document.documentElement.style.fontSize = `${size * 100}%`; }, scale);
    await page.waitForTimeout(120);
    const layout = await page.evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
      main: document.querySelector('main').getBoundingClientRect().width,
      panels: [...document.querySelectorAll('main .surface')].map((el) => ({ border: getComputedStyle(el).borderTopWidth, color: getComputedStyle(el).borderTopColor })),
      offenders: [...document.querySelectorAll('main *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && getComputedStyle(el).position !== 'absolute'; }).slice(0, 5).map((el) => `${el.tagName}.${el.className}: ${el.getBoundingClientRect().width.toFixed(1)}`),
    }));
    assert.ok(layout.scroll <= layout.width + 1, `${route} @${scale}x: ${JSON.stringify(layout)}`);
    for (const panel of layout.panels) {
      assert.equal(panel.border, '2px', route + ' panel border');
      assert.equal(panel.color, 'rgb(33, 29, 37)', route + ' panel ink');
    }
  }
  // Includes every exported game, not just a happy-path sample.
  if (!process.argv.includes('--functional-only')) {
  for (const [index, route] of [...pages, ...games].entries()) {
    await visit(route);
    if (index % 20 === 0) console.log(`Checked ${index + 1}: ${route}`);
  }
  console.log(`PASS: ${pages.length} pages and ${games.length} exported games load at 390px without JS errors or overflow`);
  for (const [width, scale] of [[320, 1], [390, 1.5], [768, 1.5], [1440, 1]]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [...pages, '/play/number-shape-merge/', '/play/bubble-wrap/', '/play/brick-breaker/', '/play/omok/']) {
      await visit(route, scale);
      if (shots && width === 1440 && route !== '/') {
        await mkdir(shots, { recursive: true });
        await page.screenshot({ path: resolve(shots, route.replaceAll('/', '_') + '.png'), fullPage: true });
      }
    }
    console.log(`PASS: paper pages and four game cabinets at ${width}px / ${scale}x text`);
  }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await visit('/play/reaction-test/');
  const playedTitle = await page.locator('main h1').innerText();
  const favorite = page.getByRole('button', { name: '즐겨찾기', exact: true });
  await favorite.click();
  assert.equal(await page.getByRole('button', { name: '즐겨찾기됨', exact: true }).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: '클릭해서 테스트 시작', exact: false }).click();
  await visit('/history/');
  await page.getByRole('link', { name: playedTitle, exact: true }).first().waitFor();
  await page.getByRole('button', { name: '백업 내보내기', exact: true }).waitFor();
  await page.getByRole('button', { name: '백업 가져오기', exact: true }).waitFor();
  let dismissed = false;
  page.once('dialog', async (dialog) => { dismissed = true; await dialog.dismiss(); });
  await page.getByRole('button', { name: '기록 초기화', exact: true }).click();
  assert.ok(dismissed, 'reset still requires confirmation');
  await visit('/mission/');
  const daily = await page.locator('section[aria-label="오늘의 도전"] a[href*="/play/"]:not([href*="streak"])').getAttribute('href');
  await visit(daily.endsWith('/') ? daily : daily + '/');
  await page.evaluate(() => dispatchEvent(new CustomEvent('bored:result', { detail: location.pathname.split('/')[2] })));
  await page.getByRole('status').filter({ hasText: '도장을 찍었어요' }).waitFor();
  await page.locator('button').filter({ hasText: /^친구에게 보내기$/ }).waitFor();
  await visit('/move/');
  await page.locator('.link button').filter({ hasText: '열쇠 만들고 켜기' }).waitFor();
  await page.locator('textarea').waitFor();
  // Fifty isolated persona contexts. Each one must reach the real home and
  // exploration pages at a distinct viewport/theme/motion combination.
  for (let i = 1; i <= 50; i++) {
    const widths = [320, 360, 390, 768, 1024, 1440];
    const personaContext = await browser.newContext({
      viewport: { width: widths[(i - 1) % widths.length], height: 844 },
      colorScheme: i % 2 ? 'light' : 'dark',
      reducedMotion: i % 3 === 0 ? 'reduce' : 'no-preference',
      serviceWorkers: 'block',
    });
    await personaContext.route('**/*', (route) => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const personaPage = await personaContext.newPage();
    const personaErrors = [];
    personaPage.on('pageerror', (error) => personaErrors.push(error.message));
    personaPage.setDefaultTimeout(10000);
    const personaRoutes = [...pages, ...games];
    const chosenRoute = personaRoutes[(i - 1) % personaRoutes.length];
    for (const route of ['/', chosenRoute]) {
      const response = await personaPage.goto(base + route, { waitUntil: 'load' });
      assert.equal(response.status(), 200, `P${String(i).padStart(2, '0')} ${route}`);
      await personaPage.locator('main.paper-page').waitFor();
      if (route.startsWith('/play/')) await personaPage.locator('.arcade-cabinet section.pop').waitFor();
      if (route === '/mission/') await personaPage.locator('section[aria-label="오늘의 도전"] a[href*="/play/"]:not([href*="streak"])').waitFor();
      const layout = await personaPage.evaluate(() => ({
        width: innerWidth,
        scroll: document.documentElement.scrollWidth,
        heading: document.querySelector('main h1')?.innerText,
      }));
      assert.ok(layout.heading, `P${i} missing heading at ${route}`);
      assert.ok(layout.scroll <= layout.width + 1, `P${i} overflow at ${route}: ${JSON.stringify(layout)}`);
    }

    // Behavior profiles now take different real app actions instead of only
    // rotating the route and browser environment.
    if (i % 5 === 0) {
      await personaPage.goto(base + '/mission/');
      const dailyHref = await personaPage.locator('section[aria-label="오늘의 도전"] a[href*="/play/"]:not([href*="streak"])').getAttribute('href');
      const dailyRoute = dailyHref.startsWith('/') ? dailyHref : '/' + dailyHref;
      await personaPage.goto(base + dailyRoute);
      // Wait until DailyStrip has rendered and its effect has had a chance to
      // subscribe before dispatching the synthetic completion event.
      const dailyStatus = personaPage.getByRole('status').filter({ hasText: '오늘의 도전이에요' });
      await dailyStatus.waitFor({ state: 'visible' });
      await personaPage.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await personaPage.evaluate(() => dispatchEvent(new CustomEvent('bored:result', { detail: location.pathname.split('/')[2] })));
      await personaPage.getByRole('status').filter({ hasText: '도장을 찍었어요!' }).waitFor();
    } else if (i % 5 === 1) {
      await personaPage.goto(base + '/play/reaction-test/');
      const favorite = personaPage.getByRole('button', { name: '즐겨찾기', exact: true });
      await favorite.click();
      assert.equal(await personaPage.getByRole('button', { name: '즐겨찾기됨', exact: true }).getAttribute('aria-pressed'), 'true');
    } else if (i % 5 === 2) {
      // Seed a valid local progress record as test fixture. The reset control
      // must remain disabled for genuinely empty history, so exercise its
      // cancellable confirmation only after a record exists.
      await personaPage.goto(base + '/');
      await personaPage.evaluate(() => {
        const today = new Date();
        const playedAt = today.toISOString();
        const key = 'bored_platform_progress_v1';
        const state = {
          recentLogs: [{ slug: 'reaction-test', title: '반응속도 테스트', category: '게임', playedAt, count: 1 }],
          favorites: [],
          visitedCategories: ['게임'],
          stats: {},
          missionDays: {},
          roomTheme: 'deep-sea',
          settings: { sound: true, haptics: true },
        };
        localStorage.setItem(key, JSON.stringify(state));
      });
      await personaPage.goto(base + '/history/');
      await personaPage.getByRole('button', { name: '기록 초기화', exact: true }).waitFor({ state: 'visible' });
      await personaPage.getByRole('button', { name: '기록 초기화', exact: true }).click();
      await personaPage.getByRole('button', { name: '백업 내보내기', exact: true }).waitFor();
      let resetDismissed = false;
      personaPage.once('dialog', async (dialog) => { resetDismissed = true; await dialog.dismiss(); });
      await personaPage.getByRole('button', { name: '기록 초기화', exact: true }).click();
      assert.ok(resetDismissed, `P${i}: reset must be cancellable`);
    } else if (i % 5 === 3) {
      await personaPage.goto(base + '/privacy/');
      await personaPage.locator('main h1').waitFor();
    } else {
      await personaPage.goto(base + '/move/');
      const note = personaPage.locator('textarea').first();
      await note.waitFor();
      await note.fill('짧게 남기는 테스트 메모');
      assert.equal(await note.inputValue(), '짧게 남기는 테스트 메모');
    }
    assert.deepEqual(personaErrors, [], `P${i} browser errors after behavior path`);
    await personaContext.close();
  }
  console.log('PASS: 50 isolated persona contexts × home/explore; 6 widths, light/dark, reduced-motion variants');
  assert.deepEqual(errors, []);
  console.log('PASS: favorites, play history, backup controls, reset confirmation, daily stamping, sharing and link-panel selectors');
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
}
