/* Live presentation/interaction checks; scientific fixtures and metrics stay untouched. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
process.chdir(path.resolve(__dirname, '../..'));
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const report = { started: new Date().toISOString(), pages: [], interactions: [], accessibility: [], errors: [], screenshots: [] };
const output = `data/results/pranavayu-observatory/${stamp}`;
fs.mkdirSync(output, { recursive: true });
const save = () => fs.writeFileSync(`${output}/browser.json`, JSON.stringify(report, null, 2));
let browser;
function check(name, details = {}) { report.interactions.push({ name, pass: true, ...details }); console.log('PASS', name, JSON.stringify(details)); save(); }
(async () => {
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ baseURL: 'http://localhost:8000', viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(90000);
  page.on('pageerror', error => { report.errors.push(error.message); save(); });
  const routes = [['/', 'home'], ['/dashboard/', 'dashboard'], ['/forecasts/', 'forecasts'], ['/research/', 'research'], ['/library/', 'library'], ['/ask/', 'ask'], ['/vayusim/?view=3d', 'simulator']];
  const ready = async name => {
    if (name === 'simulator') await page.waitForFunction(() => window.vayu3DState?.fieldReady);
    if (name === 'forecasts') await page.waitForFunction(() => !document.querySelector('#forecast-status').textContent.includes('Loading'));
    if (name === 'research') await page.waitForFunction(() => !document.querySelector('#research-status').textContent.includes('Loading'));
  };
  const shot = async name => {
    const target = `docs/results/pranavayu-observatory-${stamp}-${name}.png`;
    await page.screenshot({ path: target, fullPage: true }); report.screenshots.push(target); save();
  };
  const audit = async name => {
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    const result = await page.evaluate(async () => {
      const data = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } });
      return { violations: data.violations.map(v => ({ id: v.id, impact: v.impact, description: v.description, nodes: v.nodes.map(n => ({ target: n.target, failureSummary: n.failureSummary })) })), incomplete: data.incomplete.map(v => v.id) };
    });
    report.accessibility.push({ name, ...result }); save();
    console.log('AXE', name, result.violations.map(v => v.id).join(', ') || 'no violations');
  };
  for (const width of [1440, 390, 320, 768, 1024, 1100, 1920]) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 1100 });
    for (const [route, name] of routes) {
      const response = await page.goto(route, { waitUntil: 'networkidle' }); assert.equal(response.status(), 200);
      await ready(name);
      assert.match(await page.title(), /Pranavayu/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} overflow at ${width}`);
      assert.equal(await page.locator('.brand').isVisible(), true);
      if (name === 'simulator' && width > 1050) {
        assert.equal(await page.locator('.nav-simulator').evaluate(e => { const style = getComputedStyle(e); return style.color !== style.backgroundColor; }), true, 'Active simulator navigation text must remain visible');
      }
      if (width <= 1050) {
        assert.equal(await page.locator('.nav-toggle').isVisible(), true);
        assert.equal(await page.locator('#site-navigation').isVisible(), false);
        await page.locator('.nav-toggle').click(); assert.equal(await page.locator('#site-navigation').isVisible(), true);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        await page.locator('.nav-toggle').click();
      }
      report.pages.push({ route, width, httpStatus: response.status(), overflow: false, navigation: 'pass' }); save();
      if (width === 1440 || width === 390) { await shot(`${name}-${width}`); await audit(`${name}-${width}`); }
      console.log('LAYOUT', name, width, 'pass');
    }
  }
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto('/'); await page.keyboard.press('Tab');
  assert.equal(await page.locator('.skip-link').evaluate(e => e === document.activeElement), true);
  await page.keyboard.press('Enter'); assert.match(page.url(), /#main$/);
  await page.waitForFunction(() => { const image = document.querySelector('.atlas-art img'); return image.complete && image.naturalWidth === 800; });
  check('Keyboard skip link and local illustration');
  await page.locator('.city-register .city-card[href*="mumbai"]').click(); await ready('forecasts');
  assert.equal(await page.locator('#forecast-city').inputValue(), 'mumbai');
  assert.match(await page.locator('#forecast-cards').textContent(), /forecast_method: persistence/);
  check('City register opens the selected city forecast');
  await page.goto('/');
  await page.getByRole('link', { name: 'Enter the 3D lab' }).click(); await ready('simulator');
  check('Homepage 3D call to action', { runId: await page.evaluate(() => window.vayu3DState.runId) });
  await page.locator('#volume-height').fill('20'); await page.locator('#volume-height').dispatchEvent('input');
  await page.waitForFunction(() => window.vayu3DState.heightM === 237.5);
  const camera = await page.evaluate(() => window.vayu3DState.camera);
  await page.locator('#view-baseline').click(); await page.waitForFunction(() => window.vayu3DState.mode === 'baseline' && window.vayu3DState.fieldReady);
  assert.equal(await page.evaluate(() => window.vayu3DState.zeroField), true);
  assert.deepEqual(await page.evaluate(() => window.vayu3DState.camera), camera);
  await page.locator('#view-difference').click(); await page.waitForFunction(() => window.vayu3DState.mode === 'difference' && window.vayu3DState.fieldReady);
  assert.deepEqual(await page.evaluate(() => window.vayu3DState.camera), camera);
  check('3D height and comparison controls retain data and camera');
  await page.locator('#theme-toggle').click(); await audit('simulator-light'); await shot('simulator-light');
  await page.locator('#tab-map').click(); await page.waitForLoadState('networkidle'); assert.equal(await page.locator('#map-panel').isVisible(), true);
  check('2D map remains available');
  await page.locator('#tab-3d').click(); await ready('simulator');
  await page.setViewportSize({ width: 390, height: 844 });
  if (!await page.locator('#scenario-controls').isVisible()) await page.locator('#controls-toggle').click();
  await page.locator('#vayu-form details').first().locator('summary').click(); await page.locator('#q').fill('1.37');
  const responsePromise = page.waitForResponse(r => r.url().endsWith('/api/vayusim/run/') && r.request().method() === 'POST');
  await page.locator('#run-button').click(); const runResponse = await responsePromise; assert.equal(runResponse.status(), 200); const run = await runResponse.json();
  await page.waitForFunction(id => window.vayu3DState.runId === id && window.vayu3DState.fieldReady, run.run_id);
  assert.equal(await page.locator('#play-button').isDisabled(), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  check('Phone Run scenario submits and clears old playback', { runId: run.run_id, cached: run.cached, nativePeak: run.summary.peak_ugm3 }); await shot('phone-run-scenario');
  await page.goto('/forecasts/', { waitUntil: 'networkidle' }); await ready('forecasts');
  await page.selectOption('#forecast-city', 'mumbai'); await ready('forecasts');
  assert.match(await page.locator('#forecast-cards').textContent(), /forecast_method: persistence/);
  check('Forecast selector and persistence labels');
  await page.goto('/research/', { waitUntil: 'networkidle' }); await ready('research');
  await page.selectOption('#research-cohort', 'all_stations'); await ready('research');
  assert.match(await page.locator('#research-results').textContent(), /All stations/);
  await page.selectOption('#research-kind', 'ncap'); await ready('research');
  check('Research kind and cohort controls');
  await page.goto('/library/', { waitUntil: 'networkidle' });
  await page.locator('#library-search').fill('AERMOD'); assert.ok(await page.locator('.document-card:visible').count() > 0);
  await page.locator('#library-search').fill('zzzz-no-such-document'); assert.equal(await page.locator('.document-card:visible').count(), 0);
  await page.locator('#library-search').fill('');
  const sourceLink = await page.locator('.document-card a').first().getAttribute('href');
  await page.goto(sourceLink, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('.source-text').isVisible(), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await audit('source-phone'); check('Library search and source text'); await shot('source-phone');
  await page.goto('/ask/', { waitUntil: 'networkidle' }); await page.locator('.question-examples button').first().click();
  assert.equal(await page.locator('#question').inputValue(), await page.locator('.question-examples button').first().textContent());
  check('Ask examples fill the labelled question field');
  await page.goto('/dashboard/', { waitUntil: 'networkidle' }); await page.locator('#evidence-theme').click();
  assert.equal(await page.locator('#evidence-dashboard').getAttribute('data-theme'), 'dark');
  await audit('dashboard-dark-phone'); await shot('dashboard-dark-phone');
  await page.selectOption('#serving-city', 'mumbai'); await page.locator('#check-serving').click();
  await page.waitForFunction(() => document.querySelector('#serving-status').textContent.includes('persistence'));
  check('Dashboard theme and served forecast check');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto');
  assert.equal(await page.locator('.button').first().evaluate(e => getComputedStyle(e).transitionDuration), '0s');
  check('Reduced motion preference');
  assert.deepEqual(report.errors, []);
  report.finished = new Date().toISOString(); report.passed = report.accessibility.every(a => a.violations.length === 0); save();
  console.log(JSON.stringify({ layouts: report.pages.length, interactions: report.interactions.length, accessibilityAudits: report.accessibility.length, violations: report.accessibility.flatMap(a => a.violations).length, errors: report.errors, report: `${output}/browser.json`, passed: report.passed }, null, 2));
  await browser.close(); assert.equal(report.passed, true, 'Accessibility violations require review');
})().catch(async error => { report.failure = error.stack; save(); console.error(error); await browser?.close(); process.exitCode = 1; });
