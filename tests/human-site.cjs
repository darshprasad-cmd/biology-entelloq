// node tests/human-site.cjs [http://127.0.0.1:8742/ | https://biology.entelloq.com/]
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
    assert.match(await specimen.innerText(),/frog/i);
    await press(specimen);
    const human = lab.getByRole('button',{name:'Human',exact:true});
    await human.waitFor();
    assert.equal(await lab.locator('#cards .card').count(),6);
    assert.ok(!requests.has('/dissection/index.html'));
    if (mobile) {
      await press(lab.locator('#cards .card').filter({hasText:'Bony fish'}));
      await specimen.filter({hasText:/fish/i}).waitFor();
      await press(specimen);
      await human.waitFor();
    }
    const original = await specimen.innerText();
    const attempt = await lab.evaluateHandle(() => window.__LAB.dissection);
    assert.ok(await attempt.evaluate(value => !!value));
    log(original,'→ six specimens');
    if (mobile) await human.tap();
    else { await human.focus(); await human.press('Enter'); }
    await lab.locator('#human-stage[open]').waitFor();
    const desk = await child(lab, '#human-frame');
    await desk.waitForFunction(() => window.HU_ready === true);
    await lab.waitForFunction(() => !document.getElementById('human-frame')?.inert);
    assert.equal(new URL(desk.url()).pathname, '/dissection/index.html');
    // Enter a working table directly. Progress one task before consulting the atlas.
    await desk.locator('#nativeLab:not([inert])').waitFor({timeout:70000});
    const native = await child(desk,'#nativeLab');
    await native.waitForFunction(() => window.__LAB?.ready && window.__LAB.task);
    assert.equal(await native.evaluate(() => window.__LAB.preparation),'thorax');
    assert.ok(await desk.locator('#desk').isHidden());
    assert.match(await native.locator('#objtxt').innerText(), /lungs/i);
    // Check that the hand controls can be reached without starting the camera.
    const shortcut = native.locator('#huHands');
    assert.equal(await shortcut.isVisible(),mobile);
    if (mobile) {
      await press(shortcut);
      assert.equal(await native.evaluate(() => document.activeElement.id),'handbtn');
      assert.match(await native.locator('#handstat').textContent(),/camera off/i);
      assert.ok(await native.locator('#labfeatures').isHidden());
      assert.ok((await shortcut.boundingBox()).height >= 44);
      await page.keyboard.press('Escape');
      assert.equal(await native.evaluate(() => document.activeElement.id),'huHands');
      assert.ok(await native.locator('#handbtn').isHidden());
      await press(native.locator('#consolebtn'));
    }
    const hands = native.getByRole('button',{name:'Use my hands',exact:true});
    await hands.click({trial:true});
    assert.match(await native.locator('#handstat').textContent(),/camera off/i);
    if (mobile) await press(native.locator('#consoleclose'));
    await press(native.locator('#dock [data-tool="probe"]'));
    await press(native.locator('#huLocate'));
    const marker = native.locator('#huMarker');
    await marker.waitFor();
    const point = await marker.boundingBox();
    const pointer = mobile ? page.touchscreen : page.mouse;
    await pointer[mobile ? 'tap' : 'click'](point.x + point.width/2,point.y + point.height/2);
    await native.waitForFunction(() => window.__LAB.task?.target === 'thorax-pericardium');
    const thorax = await native.evaluateHandle(() => window.__LAB.dissection);
    const objective = await native.locator('#objtxt').innerText();
    assert.match(objective,/pericardium/i);
    // The toolbar lives one frame above the picker. Closing a panel must not
    // send Tab back into the instrument controls or lose the current attempt.
    const verifyReturn = async (opener, next) => {
      await desk.locator('#'+opener+':focus-visible').waitFor({timeout:5000});
      await page.keyboard.press('Tab');
      await desk.locator('#'+next+':focus').waitFor({timeout:5000});
      assert.equal(await native.locator('#objtxt').innerText(),objective);
    };
    await native.locator('#huRegion').press('Enter');
    await native.locator('#featureclose').press('Escape');
    await native.locator('#huRegion:focus').waitFor({timeout:5000});
    for (const key of ['Escape','Enter']) {
      await desk.locator('#all').press('Enter');
      await native.locator('#featureclose').press(key);
      await verifyReturn('all','back');
      await desk.locator('#all').press('Enter');
      await native.locator('[data-choice="about"]').press('Enter');
      await native.locator('#huCredits[open] button').press(key);
      await verifyReturn('all','back');
      await page.keyboard.press('Enter');
      await desk.locator('#desk').waitFor();
      if (key === 'Escape') await page.keyboard.press(key);
      else await desk.locator('#home').press(key);
      await verifyReturn('back','exit');
    }
    log('Models, notes and Atlas return to the opener and preserve Tab order');
    await press(desk.locator('#back'));
    await desk.locator('#desk').waitFor();
    await desk.locator('#art[href*="cavity"]').waitFor({state:'attached'});
    await desk.locator('#field[aria-busy=false]').waitFor();
    assert.match(await desk.locator('#operate').innerText(),/resume/i);
    await press(desk.locator('#operate'));
    await desk.locator('#nativeLab:not([inert])').waitFor();
    await desk.locator('#back:focus').waitFor({timeout:5000});
    assert.ok(await thorax.evaluate(value => !!value && value === window.__LAB.dissection));
    assert.equal(await native.locator('#objtxt').innerText(),objective);
    assert.equal(await native.evaluate(() => window.__LAB.task?.target),'thorax-pericardium');
    log('Human → thorax probe → Atlas → resumed the same attempt');
    await press(desk.locator('#back'));
    await press(desk.locator('#layers'));
    await press(desk.locator('[data-plate=heart]'));
    await desk.locator('#art[href*="heart"]').waitFor({state:'attached'});
    await desk.locator('#field[aria-busy=false]').waitFor();
    assert.match(await desk.locator('#operate').innerText(),/dissect/i);
    log('Atlas → heart');
    await press(desk.locator('#model'));
    await desk.locator('#orbit canvas').waitFor({timeout:70000});
    await press(desk.locator('#plus'));
    await press(desk.locator('#model'));
    await press(desk.locator('#operate'));
    await desk.locator('#nativeLab:not([inert])').waitFor();
    await native.waitForFunction(() => window.__LAB?.preparation === 'heart-casts' && window.__LAB.task);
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
    await press(desk.locator('#exit'));
    await lab.locator('#human-stage').waitFor({state:'detached'});
    await human.waitFor();
    assert.equal(await lab.evaluate(() => document.activeElement.id),'human-choice');
    assert.equal(await specimen.innerText(), original);
    assert.ok(await attempt.evaluate(value => value === window.__LAB.dissection));
    assert.equal(new URL(page.url()).hash, '#lab');
    assert.ok(requests.has('/dissection/table.html'));
    assert.deepEqual(failures,[]);
    log('PASS · Exit → six specimens, original attempt and focus restored');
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
