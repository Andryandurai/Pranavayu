/* Public-hosting smoke checks; stored scientific evaluations are not edited. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

process.chdir(path.resolve(__dirname, '../..'));
const baseURL = process.env.PUBLIC_BASE_URL || 'http://localhost:8011';
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const report = { baseURL, started: new Date().toISOString(), layouts: [], checks: [], screenshots: [], errors: [] };
const reportPath = `docs/results/pranavayu-public-${stamp}.json`;
const save = () => fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
let browser;

(async () => {
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(90000);
  page.on('pageerror', error => { report.errors.push(error.message); save(); });
  const healthResponse = await page.request.get('/api/health/');
  assert.equal(healthResponse.status(), 200);
  assert.equal((await healthResponse.json()).ok, true);
  report.checks.push({ check: 'infrastructure_health', status: 200, pass: true });
  for (const slug of ['delhi', 'mumbai', 'hyderabad', 'bengaluru', 'pune', 'chennai', 'kolkata']) {
    const response = await page.request.get(`/api/forecast/${slug}/latest/`);
    assert.equal(response.status(), 200, slug);
    const forecasts = (await response.json()).forecasts;
    assert.ok(forecasts.length > 0);
    for (const row of forecasts) {
      assert.ok(['model', 'persistence'].includes(row.forecast_method));
      assert.ok(row.policy_source);
      if (row.fallback_used) assert.equal(row.fallback_reason, 'model_loses_to_persistence_phase4');
    }
    report.checks.push({ check: 'forecast_labels', city: slug, methods: forecasts.map(row => ({ horizon: row.horizon, method: row.forecast_method })), pass: true });
  }
  const routes = [['/', 'home'], ['/dashboard/', 'dashboard'], ['/forecasts/', 'forecasts'], ['/research/', 'research'], ['/library/', 'library'], ['/ask/', 'ask'], ['/vayusim/?view=3d', 'simulator']];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [route, name] of routes) {
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      assert.equal(response.status(), 200, route);
      if (name === 'simulator') {
        await page.waitForFunction(() => window.vayu3DState?.fieldReady);
        const state = await page.evaluate(() => window.vayu3DState);
        assert.equal(state.rendererReady, true);
        report.checks.push({ check: '3d_field_ready', width, state, pass: true });
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} ${width}`);
      report.layouts.push({ route, width, status: 200, horizontal_overflow: false });
      if (name === 'home' || name === 'simulator') {
        const screenshot = `docs/results/pranavayu-public-${stamp}-${name}-${width}.png`;
        await page.screenshot({ path: screenshot, fullPage: true });
        report.screenshots.push(screenshot);
      }
      save();
    }
  }
  if (process.env.PUBLIC_VERIFY_SCENARIO === '1') {
    if (!await page.locator('#scenario-controls').isVisible()) await page.locator('#controls-toggle').click();
    await page.locator('#vayu-form details').first().locator('summary').click();
    await page.locator('#q').fill('1.37');
    const [response] = await Promise.all([
      page.waitForResponse(response => response.url().includes('/api/vayusim/run/') && response.request().method() === 'POST'),
      page.locator('#run-button').click(),
    ]);
    const result = await response.json();
    assert.equal(response.status(), 200, JSON.stringify(result));
    assert.ok(result.run_id);
    await page.waitForFunction(id => window.vayu3DState?.fieldReady && window.vayu3DState.runId === id, result.run_id);
    report.checks.push({ check: 'run_scenario', status: response.status(), run_id: result.run_id, cached: result.cached, pass: true });
    save();
  }
  assert.deepEqual(report.errors, []);
  report.passed = true;
  report.finished = new Date().toISOString();
  save();
  console.log(JSON.stringify({ baseURL, layouts: report.layouts.length, checks: report.checks.length, screenshots: report.screenshots, passed: true, reportPath }, null, 2));
  await browser.close();
})().catch(async error => {
  report.passed = false;
  report.failure = error.stack;
  save();
  console.error(error);
  await browser?.close();
  process.exitCode = 1;
});
