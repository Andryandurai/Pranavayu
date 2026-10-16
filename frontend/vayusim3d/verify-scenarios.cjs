/* Live browser exercise of Run scenario. Test emissions are hypothetical. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
process.chdir(path.resolve(__dirname, '../..'));
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const directory = `data/results/vayusim-scenarios/${stamp}`;
fs.mkdirSync(directory, { recursive: true });
const report = { started: new Date().toISOString(), checks: [], issues: [], errors: [], screenshots: [], submissions: [] };
let browser;
function save() { fs.writeFileSync(`${directory}/browser.json`, JSON.stringify(report, null, 2)); }
function check(name, condition, details = {}) {
  const result = { name, pass: Boolean(condition), ...details };
  report.checks.push(result); if (!condition) report.issues.push(name);
  console.log(JSON.stringify(result)); save();
}
(async () => {
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ baseURL: 'http://localhost:8000', viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(120000);
  page.on('pageerror', error => { report.errors.push(error.message); save(); });
  const state = () => page.evaluate(() => window.vayu3DState);
  const shot = async name => {
    const target = `docs/results/vayusim-scenario-${stamp}-${name}.png`;
    await page.screenshot({ path: target, fullPage: true }); report.screenshots.push(target); save();
  };
  const submit = async (expectedStatus = 200) => {
    const started = Date.now();
    const responsePromise = page.waitForResponse(r => r.url().endsWith('/api/vayusim/run/') && r.request().method() === 'POST');
    await page.locator('#run-button').click();
    const response = await responsePromise, result = await response.json();
    const input = response.request().postDataJSON();
    report.submissions.push({ input, httpStatus: response.status(), runId: result.run_id, cached: result.cached, nativePeak: result.summary?.peak_ugm3 });
    assert.equal(response.status(), expectedStatus, JSON.stringify(result));
    await page.waitForFunction(() => !document.querySelector('#run-button').disabled);
    if (expectedStatus === 200) {
      await page.waitForFunction(id => window.vayu3DState?.runId === id && window.vayu3DState.fieldReady, result.run_id);
      const s = await state(); assert.equal(s.runId, result.run_id); assert.equal(s.nativeGroundPeak, result.summary.peak_ugm3);
      check('Run scenario updates native and 3D fields', true, { runId: result.run_id, cached: result.cached, elapsedMs: Date.now() - started, nativePeak: result.summary.peak_ugm3, volumePeak: s.volumePeak, sourceType: input.sources[0].type, city: input.city });
    }
    save(); return result;
  };
  const native = async run => {
    const response = await page.request.get(run.grid_binary_url || `/api/vayusim/grid/${run.run_id}.bin`);
    assert.equal(response.status(), 200); const data = await response.body();
    return Array.from({ length: data.length / 4 }, (_, i) => data.readFloatLE(i * 4));
  };
  const volume = async run => {
    const header = await (await page.request.get(`/api/vayusim/runs/${run.run_id}/volume/`)).json();
    const response = await page.request.get(header.binary_url); assert.equal(response.status(), 200);
    const data = await response.body();
    return { header, values: Array.from({ length: data.length / 4 }, (_, i) => data.readFloatLE(i * 4)) };
  };
  const scaledDifference = (first, second, factor) => {
    assert.equal(first.length, second.length);
    let maximum = 0, peak = 0;
    for (let i = 0; i < first.length; i++) { maximum = Math.max(maximum, Math.abs(second[i] - factor * first[i])); peak = Math.max(peak, Math.abs(second[i])); }
    const tolerance = 1e-6 + peak * 2e-6;
    return { maximumAbsoluteDifference: maximum, tolerance, pass: maximum <= tolerance };
  };
  await page.goto('http://localhost:8000/vayusim/?view=3d', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.vayu3DState?.fieldReady && document.querySelector('#preset').options.length > 0);
  check('Default 3D page loads', true, { state: await state() });
  const unchanged = await submit();
  check('Identical submission reopens cached run', unchanged.cached === true, { runId: unchanged.run_id, message: await page.locator('#status').textContent() });
  // Start with the existing real-weather day; then submit changed release inputs.
  const dayResponsePromise = page.waitForResponse(r => r.url().endsWith('/api/vayusim/day/') && r.request().method() === 'POST');
  await page.locator('#day-button').click();
  const originalDayResponse = await (await dayResponsePromise).json();
  await page.waitForFunction(() => window.vayuDay && !document.querySelector('#day-button').disabled, {}, { timeout: 600000 });
  await page.locator('#timeline').fill('12'); await page.locator('#timeline').dispatchEvent('input');
  await page.waitForFunction(() => window.vayu3DState?.fieldReady && document.querySelector('#timeline-label').textContent.includes('12:00'));
  await page.locator('#vayu-form details').first().locator('summary').click();
  await page.locator('#q').fill('1.37');
  const first = await submit();
  const staleDisabled = await page.locator('#play-button').isDisabled() && await page.locator('#timeline').isDisabled();
  check('New scenario clears old hourly playback', staleDisabled, { playDisabled: await page.locator('#play-button').isDisabled(), timelineDisabled: await page.locator('#timeline').isDisabled(), timelineLabel: await page.locator('#timeline-label').textContent() });
  if (!staleDisabled) {
    await page.locator('#play-button').click(); await page.waitForTimeout(1300); await page.locator('#play-button').click();
    check('Stale playback reproduction', false, { submittedRunId: first.run_id, replayedRunId: (await state()).runId });
    await submit();
  }
  const firstNative = await native(first), firstVolume = await volume(first);
  await shot('fresh-point');
  // Safely delay an actual retained day response in the browser only. The new
  // scenario must win even if the old Load day request completes afterwards.
  let releaseDay, acknowledgeDay;
  const dayPending = new Promise(resolve => { acknowledgeDay = resolve; });
  await page.route('**/api/vayusim/day/', async route => {
    acknowledgeDay(); await new Promise(resolve => { releaseDay = resolve; });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(originalDayResponse) });
  }, { times: 1 });
  await page.locator('#day-button').click(); await dayPending;
  await page.locator('#q').fill('2.74'); const doubled = await submit();
  releaseDay(); await page.waitForTimeout(200);
  check('Late old day response cannot restore stale playback', await page.locator('#play-button').isDisabled() && await page.locator('#timeline').isDisabled() && (await state()).runId === doubled.run_id, { browserResponseFixture: true, runId: (await state()).runId });
  const secondNative = await native(doubled), secondVolume = await volume(doubled);
  const groundScale = scaledDifference(firstNative, secondNative, 2), volumeScale = scaledDifference(firstVolume.values, secondVolume.values, 2);
  check('Doubling release doubles native concentration', groundScale.pass, groundScale);
  check('Doubling release doubles XYZ concentration', volumeScale.pass, volumeScale);
  check('Changed inputs select a different retained run', doubled.run_id !== first.run_id, { before: first.run_id, after: doubled.run_id });
  const repeated = await submit(); check('Repeat changed scenario uses cache', repeated.cached === true && repeated.run_id === doubled.run_id, { runId: repeated.run_id });
  await page.locator('#tab-map').click();
  await page.waitForFunction(id => window.vayuState.runId === id, doubled.run_id);
  check('2D displays the newly submitted run', await page.locator('#map-panel').isVisible(), { runId: await page.evaluate(() => window.vayuState.runId), streetMap: await page.locator('#basemap-status').textContent() });
  await shot('updated-2d'); await page.locator('#tab-3d').click();
  await page.locator('#q').fill('0'); const zero = await submit();
  const zeroField = await volume(zero); check('Zero release produces an actual zero 3D field', zeroField.values.every(v => v === 0) && (await state()).displayedPoints === 0, { runId: zero.run_id, nativePeak: zero.summary.peak_ugm3, volumePeak: (await state()).volumePeak }); await shot('zero-release');
  // Native HTML validation must block negative source rates before any POST.
  await page.locator('#q').fill('-1'); let posted = false;
  const watch = request => { if (request.url().endsWith('/api/vayusim/run/') && request.method() === 'POST') posted = true; };
  page.on('request', watch); await page.locator('#run-button').click(); await page.waitForTimeout(150); page.off('request', watch);
  check('Negative emission is blocked by form validation', !posted && !(await page.locator('#q').evaluate(el => el.validity.valid)), { posted });
  await page.locator('#q').fill('1.37'); await page.locator('#thresholds').fill('5,abc'); await page.locator('#run-button').click(); await page.waitForTimeout(100);
  check('Malformed thresholds show a clear error', /finite/i.test(await page.locator('#status').textContent()), { message: await page.locator('#status').textContent() });
  await page.locator('#thresholds').fill('5');
  // Missing archived weather: no invented weather should be substituted.
  await page.locator('#date-hour').fill('2040-01-15T12:00'); await submit(400);
  check('Missing archived weather reports a clear error', /unavailable/i.test(await page.locator('#status').textContent()), { message: await page.locator('#status').textContent() });
  await page.locator('#date-hour').fill('2025-01-15T12:00');
  await page.selectOption('#weather-mode', 'manual');
  for (const [id, value] of Object.entries({ wind: '3.5', direction: '270', ambient: '290', solar: '500', cloud: '0.2', lid: '1000' })) await page.locator('#' + id).fill(value);
  await page.selectOption('#daytime', 'day'); const west = await submit(), westVolume = await volume(west);
  await page.locator('#direction').fill('180'); const south = await submit(), southVolume = await volume(south);
  check('Changed wind updates stored 3D geometry and label', JSON.stringify(westVolume.header.affine) !== JSON.stringify(southVolume.header.affine) && southVolume.header.weather.wind_direction_deg === 180, { westRun: west.run_id, southRun: south.run_id, label: await page.locator('#volume-wind').textContent() }); await shot('manual-wind');
  await page.selectOption('#preset', 'stored-area');
  for (const [id, value] of Object.entries({ width: '100', length: '150', subdivisions: '2' })) await page.locator('#' + id).fill(value);
  const area = await submit(); check('Area source Run scenario works', area.summary.peak_ugm3 > 0, { runId: area.run_id });
  await page.selectOption('#preset', 'stored-line');
  const lon = Number(await page.locator('#lon').inputValue()), lat = Number(await page.locator('#lat').inputValue());
  await page.locator('#end-lon').fill(String(lon + .002)); await page.locator('#end-lat').fill(String(lat + .002)); await page.locator('#subdivisions').fill('3');
  const line = await submit(); check('Line source Run scenario works', line.summary.peak_ugm3 > 0, { runId: line.run_id });
  await page.locator('#volume-section').check(); await page.waitForFunction(() => window.vayu3DState.sectionVisible);
  check('New line scenario has an upright section', true, { runId: line.run_id });
  for (const [id, cityName] of [[63, 'Mumbai'], [64, 'Hyderabad']]) {
    await page.goto(`http://localhost:8000/vayusim/?run=${id}&view=3d`, { waitUntil: 'networkidle' }); await page.waitForFunction(() => window.vayu3DState?.fieldReady);
    await page.locator('#vayu-form details').first().locator('summary').click(); await page.locator('#q').fill('1.37'); const result = await submit();
    check(`${cityName} changed scenario renders`, result.summary.peak_ugm3 > 0 && (await state()).displayedPoints > 0, { runId: result.run_id, nativePeak: result.summary.peak_ugm3, volumePeak: (await state()).volumePeak });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  if (!await page.locator('#scenario-controls').isVisible()) await page.locator('#controls-toggle').click();
  await page.locator('#q').fill('1.51'); const phone = await submit();
  check('Phone Run scenario works without overflow', !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), { runId: phone.run_id, width: 390 }); await shot('phone-submission');
  check('No JavaScript page errors', report.errors.length === 0, { errors: report.errors });
  report.finished = new Date().toISOString(); report.passed = report.issues.length === 0; save();
  console.log(`SCENARIO TEST ${report.passed ? 'PASSED' : 'FAILED'}: ${report.checks.length} checks; report ${directory}/browser.json`);
  await browser.close(); assert.deepEqual(report.issues, []);
})().catch(async error => { report.failure = error.stack; save(); console.error(error); await browser?.close(); process.exitCode = 1; });
