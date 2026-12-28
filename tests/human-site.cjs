// node site-test.cjs [http://127.0.0.1:8742/ | https://biology.entelloq.com/]
// Exercise the hosted path from a clean profile, with third-party requests blocked.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2] || 'http://127.0.0.1:8742/');
assert.ok(url.origin === 'https://biology.entelloq.com' ||
  (['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && /^https?:$/.test(url.protocol)));
url.hash = 'lab';

async function check(browser, width, height) {
  const mobile = width < 700;
  const context = await browser.newContext({
    viewport:{width, height}, isMobile:mobile, hasTouch:mobile, reducedMotion:'reduce',
    serviceWorkers:'block', permissions:[]
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const failures = [], requests = new Set();
  await page.route('**/*', route => {
    const req = new URL(route.request().url());
    if (req.origin !== url.origin || !['GET','HEAD'].includes(route.request().method())) return route.abort();
    requests.add(req.pathname);
    return route.continue();
  });
  page.on('pageerror', e => failures.push(e.message.slice(0,240)));
  page.on('response', res => {
    const r = new URL(res.url());
    if (r.origin === url.origin && r.pathname.startsWith('/dissection/') && res.status() >= 400)
      failures.push(res.status() + ' ' + r.pathname);
  });
  page.on('console', msg => {
    if (msg.type() === 'error' && /THREE\.|WebGLProgram/.test(msg.text())) failures.push(msg.text().slice(0,200));
  });
  const log = (...args) => console.log(width+'×'+height,...args);
  const press = el => mobile ? el.tap() : el.click();
  const child = async (parent, selector) => {
    const frame = await (await parent.locator(selector).elementHandle()).contentFrame();
    assert.ok(frame, selector);
    return frame;
  };
  try {
    const response = await page.goto(url.href, {waitUntil:'domcontentloaded'});
    assert.ok(response.ok());
    const questionnaire = page.locator('#bio-cbse');
    await questionnaire.waitFor({state:'attached'});
    if (await questionnaire.evaluate(node => node.open))
      await press(questionnaire.getByRole('button',{name:'Skip for now',exact:true}));
    const shell = await child(page, '#bioq-workspace');
    await shell.locator('#launcher.on').waitFor();
    const lab = await child(shell,'#launchFrame');
    await lab.waitForFunction(() => window.__LAB?.ready);
    const specimen = lab.locator('#specbtn');
    await specimen.waitFor();
    const original = await specimen.innerText();
    assert.match(original,/frog/i);
    await press(specimen);
    const human = lab.getByRole('button',{name:'Human',exact:true});
    await human.waitFor();
    assert.equal(await lab.locator('#cards .card').count(),6);
    assert.ok(!requests.has('/dissection/index.html'));
    log('Frog → six specimens');
    if (mobile) await human.tap();
    else { await human.focus(); await human.press('Enter'); }
    await lab.locator('#human-stage[open]').waitFor();
    const desk = await child(lab, '#human-frame');
    await desk.waitForFunction(() => window.HU_ready === true);
    await lab.waitForFunction(() => !document.getElementById('human-frame')?.inert);
    assert.equal(new URL(desk.url()).pathname, '/dissection/index.html');
    await desk.locator('#desk').waitFor();
    await press(desk.locator('#layers'));
    await press(desk.locator('[data-plate=heart]'));
    await desk.locator('#art[href*="heart"]').waitFor({state:'attached'});
    assert.ok(!requests.has('/dissection/table.html'));
    log('Human → heart');
    await press(desk.locator('#model'));
    await desk.locator('#orbit canvas').waitFor({timeout:70000});
    await press(desk.locator('#plus'));
    await press(desk.locator('#model'));
    await press(desk.locator('#operate'));
    const native = await child(desk,'#nativeLab');
    await native.locator('#huRegion').waitFor();
    const report = await native.evaluate(() => ({
      ready:!!window.__LAB?.ready,
      region:document.querySelector('#huRegion').innerText,
      meshes:window.__LAB?.parts.filter(p => p.mesh?.visible && p.mesh.geometry?.attributes?.position?.count > 0).length,
      objective:document.querySelector('#objtxt').textContent
    }));
    log('3D',report);
    assert.ok(report.ready && report.meshes > 1 && report.objective.length > 3);
    assert.match(report.region,/heart/i);
    await press(desk.locator('#back'));
    await desk.locator('#desk').waitFor();
    await press(desk.locator('#home'));
    await lab.locator('#human-stage').waitFor({state:'detached'});
    await human.waitFor();
    assert.equal(await lab.evaluate(() => document.activeElement.id),'human-choice');
    assert.equal(await specimen.innerText(), original);
    assert.equal(new URL(page.url()).hash, '#lab');
    assert.ok(requests.has('/dissection/table.html'));
    assert.deepEqual(failures,[]);
    log('PASS · Back → Exit → six specimens, focus restored');
  } catch (error) {
    log('Failed',failures,page.frames().map(f => f.url().slice(0,100)));
    throw error;
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true,
    args:['--enable-unsafe-swiftshader','--disable-background-networking']});
  try {
    for (const [width,height] of [[1366,768],[390,844]]) {
      await check(browser,width,height).catch(e => { console.error(e.stack); process.exitCode = 1; });
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack); process.exitCode = 1; });
