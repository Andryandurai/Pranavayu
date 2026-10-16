const { chromium } = require('playwright');
const assert = require('node:assert/strict'), fs = require('node:fs');
process.chdir(require('node:path').resolve(__dirname, '../..'));
fs.mkdirSync('data/results/vayusim3d', {recursive:true});
const output='data/results/vayusim3d/browser.json';
const report={started:new Date().toISOString(),checks:[],screenshots:[],errors:[]};
let browser;
function record(name,result){report.checks.push({name,...result});console.log(name,JSON.stringify(result));fs.writeFileSync(output,JSON.stringify(report,null,2));}
(async()=>{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1});
  const page=await context.newPage();page.setDefaultTimeout(120000);
  page.on('pageerror',e=>report.errors.push(e.message));
  let requests=[];page.on('request',r=>requests.push(r.url()));
  const state=()=>page.evaluate(()=>window.vayu3DState);
  const ready=()=>page.waitForFunction(()=>window.vayu3DState?.fieldReady&&document.querySelector('#volume-unavailable').hidden);
  const shot=async(name)=>{const path='docs/results/vayusim3d-'+name+'.png';await page.screenshot({path,fullPage:true});report.screenshots.push(path);};
  await page.goto('http://localhost:8000/vayusim/?run=62&view=3d',{waitUntil:'networkidle'});await ready();
  const initial=await state();assert.equal(initial.runId,62);assert.ok(initial.displayedPoints>0);assert.equal(await page.locator('#volume-validation').textContent(),'unvalidated branch');
  assert.equal(requests.filter(u=>u.includes('tile.openstreetmap.org')).length,0);
  record('Delhi initial 3D',{state:initial,osmRequests:0});await shot('desktop-dark');
  const originalCamera=initial.camera,networkBefore=requests.length;
  await page.locator('#volume-height').fill('20');await page.locator('#volume-height').dispatchEvent('input');
  await page.waitForFunction(()=>window.vayu3DState.heightM===237.5);
  await page.selectOption('#volume-quality','low');await page.selectOption('#volume-display','slice');
  await page.waitForTimeout(100);
  assert.deepEqual((await state()).camera,originalCamera);assert.equal(requests.length,networkBefore);
  record('Height and detail use cache',{heightM:(await state()).heightM,extraRequests:requests.length-networkBefore,cameraUnchanged:true});
  await shot('height-slice');
  await page.selectOption('#volume-display','volume');await page.selectOption('#volume-quality','high');
  await page.locator('#volume-section').check();await page.waitForFunction(()=>window.vayu3DState.sectionVisible);
  record('Upright section',{sectionVisible:true});await shot('upright-section');
  await page.locator('#volume-section').uncheck();
  await page.locator('#view-baseline').click();await page.waitForFunction(()=>window.vayu3DState.mode==='baseline'&&window.vayu3DState.fieldReady);
  let removed=await state();assert.equal(removed.zeroField,true);assert.equal(removed.displayedPoints,0);assert.deepEqual(removed.camera,originalCamera);
  record('Sources removed',{state:removed,cameraUnchanged:true});await shot('sources-removed');
  await page.locator('#view-difference').click();await page.waitForFunction(()=>window.vayu3DState.mode==='difference'&&window.vayu3DState.fieldReady);
  const difference=await state();assert.equal(difference.zeroField,false);assert.equal(difference.volumePeak,initial.volumePeak);assert.deepEqual(difference.camera,originalCamera);
  record('Source difference',{state:difference,cameraUnchanged:true});await shot('difference');
  await page.locator('#view-source').click();await page.waitForFunction(()=>window.vayu3DState.mode==='source'&&window.vayu3DState.fieldReady);
  await page.locator('#volume-frame').focus();await page.keyboard.press('ArrowRight');await page.waitForTimeout(100);assert.notDeepEqual((await state()).camera,originalCamera);
  const beforeMouse=(await state()).camera,box=await page.locator('#volume-canvas').boundingBox();
  await page.mouse.move(box.x+box.width*.6,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.6+70,box.y+box.height*.5+25,{steps:5});await page.mouse.up();await page.waitForTimeout(100);assert.notDeepEqual((await state()).camera,beforeMouse);
  const beforeWheel=(await state()).camera;await page.mouse.wheel(0,-120);await page.waitForTimeout(100);assert.notDeepEqual((await state()).camera,beforeWheel);
  const beforePan=(await state()).camera;await page.mouse.down({button:'right'});await page.mouse.move(box.x+box.width*.6+100,box.y+box.height*.5+40,{steps:4});await page.mouse.up({button:'right'});await page.waitForTimeout(100);assert.notDeepEqual((await state()).camera.slice(3),beforePan.slice(3));
  await page.locator('#volume-canvas').focus();const beforeCanvasKey=(await state()).camera;await page.keyboard.press('ArrowLeft');await page.waitForTimeout(100);assert.notDeepEqual((await state()).camera,beforeCanvasKey);
  await page.locator('#camera-top').click();await page.locator('#camera-front').click();await page.locator('#camera-reset').click();
  record('Accessible camera controls',{keyboardOrbit:true,canvasKeyboardOrbit:true,pointerOrbit:true,pointerZoom:true,pointerPan:true,topSideReset:true});
  await page.locator('#controls-toggle').click();assert.equal(await page.locator('#scenario-controls').isVisible(),false);
  await page.locator('#theme-toggle').click();assert.equal(await page.locator('#vayu').getAttribute('data-theme'),'light');await shot('desktop-light');
  record('Sidebar and theme',{sidebarCollapsed:true,theme:'light'});
  await page.locator('#tab-section').click();await page.waitForFunction(()=>document.querySelector('#section-values').textContent.includes('heights'));
  assert.equal(await page.locator('#section-canvas').isVisible(),true);await shot('vertical-tab');
  record('Vertical tab',{text:await page.locator('#section-values').textContent()});
  await page.locator('#tab-map').click();assert.equal(await page.locator('#vayu-map').isVisible(),true);
  await page.waitForTimeout(500);record('Original 2D map',{visible:true});
  // Real stored examples; camera data are computed, not image extrusions.
  for(const id of [63,64]){
    await page.goto(`http://localhost:8000/vayusim/?run=${id}&view=3d`,{waitUntil:'networkidle'});await ready();
    const value=await state();assert.equal(value.runId,id);assert.ok(value.displayedPoints>0);record('Stored example '+id,{state:value});
  }
  await page.goto('http://localhost:8000/vayusim/?run=62&view=3d',{waitUntil:'networkidle'});await ready();
  console.log('Preparing real archived 24-hour playback; this computes supplementary artifacts on first use.');
  await page.locator('#day-button').click();
  await page.waitForFunction(()=>window.vayuDay&&document.querySelector('#day-button').disabled===false,{},{timeout:600000});
  const day=await page.evaluate(()=>window.vayuDay);assert.ok(day.available>0);record('Day volume preparation',{day,state:await state()});
  await page.locator('#timeline').fill('12');await page.locator('#timeline').dispatchEvent('input');
  await page.waitForFunction(()=>window.vayu3DState.runId===62&&window.vayu3DState.fieldReady);
  assert.ok((await state()).displayedPoints>0);
  const beforePlay=requests.filter(u=>u.includes('/volume')).length;
  await page.locator('#play-button').click();await page.waitForTimeout(3600);await page.locator('#play-button').click();
  const afterPlay=requests.filter(u=>u.includes('/volume')).length;
  assert.equal(beforePlay,afterPlay);const sceneTitle=await page.locator('#volume-scene-title').textContent();assert.match(sceneTitle,/Delhi/);assert.doesNotMatch(sceneTitle,/undefined/);record('Hourly playback',{extraVolumeRequests:afterPlay-beforePlay,state:await state(),sceneTitle,timeline:await page.locator('#timeline-label').textContent()});
  await shot('playback');
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);await page.locator('#camera-reset').click();
  if(await page.locator('#scenario-controls').isVisible())await page.locator('#controls-toggle').click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await shot('phone-dark');
  record('Phone layout',{width:390,overflow:false,tabsVisible:await page.locator('#tab-3d').isVisible()});
  await page.locator('#theme-toggle').click();await shot('phone-light');
  for(const width of [320,768,1920]){await page.setViewportSize({width,height:900});await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
  record('Additional responsive widths',{widths:[320,768,1920],overflow:false});
  await page.setViewportSize({width:390,height:844});
  // Browser-only response fixture: exercise the actual missing-hour selection path.
  // All other hours are the retained API response; no database/artifact is edited.
  await page.route('**/api/vayusim/day/',async route=>{
    const response=await route.fetch();const data=await response.json();
    data.hours[3]={datetime:data.hours[3].datetime,available:false,reason:'Browser QA missing-weather fixture'};
    await route.fulfill({response,json:data});
  });
  await page.locator('#day-button').click();await page.waitForFunction(()=>window.vayuDay?.available===23&&!document.querySelector('#day-button').disabled,{},{timeout:600000});
  await page.locator('#timeline').fill('3');await page.locator('#timeline').dispatchEvent('input');
  await page.waitForFunction(()=>window.vayu3DState.runId===null&&!window.vayu3DState.fieldReady);
  assert.match(await page.locator('#volume-status').textContent(),/Missing data/);assert.equal(await page.locator('#view-baseline').isDisabled(),true);
  await shot('missing-hour');record('Missing input',{browserResponseFixture:true,fieldCleared:true,comparisonDisabled:true,text:await page.locator('#volume-status').textContent()});
  // Verify tab keyboard traversal and reduced-motion preference.
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#tab-3d').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#tab-section').getAttribute('aria-selected'),'true');record('Tab keyboard and reduced motion',{selected:'section',reducedMotion:true});
  await context.close();
  const fallback=await browser.newContext({viewport:{width:390,height:844}});
  await fallback.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:original.call(this,type,...args);};});
  const offline=await fallback.newPage();await offline.goto('http://localhost:8000/vayusim/?run=62&view=3d');await offline.locator('#volume-unavailable').waitFor({state:'visible'});
  assert.match(await offline.locator('#volume-error').textContent(),/WebGL|context/i);await offline.locator('#volume-return').click();assert.equal(await offline.locator('#fallback-map').isVisible(),true);
  const fallbackPath='docs/results/vayusim3d-webgl-fallback.png';await offline.screenshot({path:fallbackPath,fullPage:true});report.screenshots.push(fallbackPath);record('No WebGL fallback',{static2D:true});
  await browser.close();
  assert.deepEqual(report.errors,[]);report.finished=new Date().toISOString();report.passed=true;fs.writeFileSync(output,JSON.stringify(report,null,2));console.log('BROWSER CHECKS PASSED',report.checks.length);
})().catch(async e=>{report.failure=e.stack;fs.writeFileSync(output,JSON.stringify(report,null,2));console.error(e);await browser?.close();process.exitCode=1;});
