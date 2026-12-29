// node tests/human-tools.cjs [http://127.0.0.1:8742/ | https://biology.entelloq.com/]
// Real table input only. The lab API below reads state and never drives tools.
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url = new URL('/dissection/', process.argv[2] || 'http://127.0.0.1:8742/');
assert.ok(url.origin === 'https://biology.entelloq.com' ||
  (['127.0.0.1','localhost','[::1]'].includes(url.hostname) && /^https?:$/.test(url.protocol)));

async function exercise(browser, width, height, phone) {
  const page = await browser.newPage({
    viewport:{width,height}, isMobile:phone, hasTouch:phone, reducedMotion:'reduce',
    serviceWorkers:'block', permissions:[]
  });
  const errors = [];
  page.setDefaultTimeout(45000);
  page.on('pageerror', e => errors.push(e.message.slice(0,200)));
  page.on('response', r => {
    if (new URL(r.url()).origin === url.origin && r.status() >= 400)
      errors.push(r.status()+' '+new URL(r.url()).pathname);
  });
  await page.route('**/*', r => new URL(r.request().url()).origin === url.origin &&
    ['GET','HEAD'].includes(r.request().method()) ? r.continue() : r.abort());
  try {
    const response = await page.goto(url.href,{waitUntil:'domcontentloaded'});
    assert.ok(response.ok());
    const frame = page.locator('#nativeLab');
    await frame.waitFor();
    const lab = await (await frame.elementHandle()).contentFrame();
    assert.ok(lab);
    await lab.waitForFunction(() => window.__LAB?.ready && window.__LAB.task);
    assert.equal(await lab.evaluate(() => window.__LAB.preparation),'thorax');
    const el = selector => lab.locator(selector);
    const press = control => phone ? control.tap() : control.click();
    const tool = name => press(el('#dock [data-tool="'+name+'"]'));
    const objective = () => el('#objtxt').innerText();
    assert.match(await objective(), /lungs/i);
    const instruments = () => el('#dock [data-tool]:visible').evaluateAll(nodes => nodes.map(b => b.dataset.tool));
    const tray = ['probe','scalpel','forceps','pins','retractor','swab'];
    assert.deepEqual(await instruments(),tray);
    // Playwright's touchscreen helper supports taps, so send drag events through Chromium.
    const cdp = phone && await page.context().newCDPSession(page);
    const touch = (type,x,y) => cdp.send('Input.dispatchTouchEvent',
      {type,touchPoints:type === 'touchEnd' ? [] : [{x,y,id:1}]});
    async function drag(x,y,X,Y) {
      if (phone) await touch('touchStart',x,y);
      else { await page.mouse.move(x,y); await page.mouse.down(); }
      for (let i=1; i<=10; i++) {
        const u=x+(X-x)*i/10, v=y+(Y-y)*i/10;
        if (phone) await touch('touchMove',u,v);
        else await page.mouse.move(u,v);
        // Allow the renderer to sample a continuous stroke, including on slow GPUs.
        await lab.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
      }
      if (phone) await touch('touchEnd');
      else await page.mouse.up();
    }
    // Native Locate projects a point on the exposed mesh. The bounding box is page-relative.
    async function locate() {
      if (!await el('#huMarker').count()) await press(el('#huLocate'));
      await el('#huMarker').waitFor({timeout:6000});
      const box = await el('#huMarker').boundingBox();
      return [box.x+box.width/2,box.y+box.height/2];
    }
    await tool('probe');
    const lung = await locate();
    if (phone) await page.touchscreen.tap(...lung);
    else await page.mouse.click(...lung);
    await lab.waitForFunction(() => window.__LAB.task?.target === 'thorax-pericardium',null,{timeout:7000});
    assert.match(await objective(),/pericardium/i);
    await tool('scalpel');
    const [x,y] = await locate();
    const span = Math.min(width,height) * (phone ? 0.085 : 0.062);
    await drag(x,y-span,x,y+span);
    await lab.waitForFunction(() => window.__LAB.task?.tool === 'forceps',null,{timeout:7000});
    assert.match(await el('#hint').innerText(),/forceps/i);
    assert.ok(await lab.evaluate(() =>
      window.__LAB.dissection.state.incisions.get('thorax-pericardium')?.points.length >= 3));
    await tool('forceps');
    await drag(x,y,x+span*4,y-span*.5);
    await lab.waitForFunction(() => window.__LAB.dissection.state.opened.has('thorax-pericardium'),null,{timeout:7000});
    assert.match(await objective(), /identify the heart/i);
    await press(el('#undobtn'));
    assert.match(await objective(),/pericardium/i);
    assert.match(await el('#hint').innerText(),/forceps/i);
    assert.ok(await lab.evaluate(() => !window.__LAB.dissection.state.opened.has('thorax-pericardium')));
    await press(el('#undobtn'));
    assert.match(await el('#hint').innerText(),/scalpel/i);
    assert.equal(await lab.evaluate(() => window.__LAB.dissection.state.incisions.size),0);
    async function choose(name) {
      await press(el('#specbtn'));
      await press(el('#cards .card').filter({hasText:name}));
      await lab.waitForFunction(n => window.__LAB.ready &&
        document.querySelector('#specbtn .specname').textContent.toLowerCase().includes(n),name);
    }
    await choose('fish');
    assert.equal(await lab.evaluate(() => window.__LAB.preparation),null);
    assert.deepEqual(await instruments(),tray);
    await choose('human');
    assert.match(await objective(),/lungs/i);
    assert.deepEqual(errors,[]);
    console.log('PASS',width+'×'+height,'Human → probe, cut, peel, undo twice → Fish → Human');
  } catch (e) {
    console.error(width+'×'+height, 'Failed',errors);
    throw e;
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome',headless:true,
    args:['--enable-unsafe-swiftshader','--disable-background-networking']});
  try {
    for (const profile of [[1440,900,false],[390,844,true]]) {
      await exercise(browser,...profile).catch(e => { console.error(e.stack); process.exitCode = 1; });
    }
  } finally { await browser.close(); }
})();
