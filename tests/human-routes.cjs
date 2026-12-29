// node routes-test.cjs [http://127.0.0.1:8743/ | https://biology.entelloq.com/]
// Hosted Biology Entelloq navigation only. Keep the picker + 3D test as well.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const site = new URL(process.argv[2] || 'http://127.0.0.1:8743/');
assert.ok(site.origin === 'https://biology.entelloq.com' ||
  (['127.0.0.1','[::1]','localhost'].includes(site.hostname) && /^https?:$/.test(site.protocol)));
site.hash = '';

async function visit(browser, width, height, hash) {
  const phone = width < 700;
  const page = await browser.newPage({
    viewport:{width,height}, hasTouch:phone, isMobile:phone, reducedMotion:'reduce',
    permissions:[], serviceWorkers:'block'
  });
  const path = width+'×'+height+' '+(hash || 'landing');
  const requests = new Set(), errors = [];
  page.setDefaultTimeout(65000);
  page.on('pageerror', error => errors.push(error.message.slice(0,200)));
  page.on('response', res => {
    const u = new URL(res.url());
    if (u.origin === site.origin && u.pathname.startsWith('/dissection/') && res.status() >= 400)
      errors.push(res.status()+' '+u.pathname);
  });
  await page.route('**/*', route => {
    const request = route.request(), u = new URL(request.url());
    if (u.origin !== site.origin || !['GET','HEAD'].includes(request.method())) return route.abort();
    requests.add(u.pathname);
    return route.continue();
  });
  const press = el => phone ? el.tap() : el.click();
  const shell = page.frameLocator('#bioq-workspace');
  const launch = shell.frameLocator('#launchFrame');
  const routeIs = target => page.waitForURL(u => u.origin === site.origin &&
    u.pathname === site.pathname && u.hash === target, {waitUntil:'commit'});
  const frog = () => [...requests].filter(p => /(?:\.glb|\/frog\.bin|\/dissection\/entry\.js)$/i.test(p));
  try {
    const response = await page.goto(site.href+hash,{waitUntil:'domcontentloaded'});
    assert.ok(response.ok());
    const onboarding = page.locator('#bio-cbse');
    await page.locator('#bio-cbse[open], #bioq-workspace[srcdoc]').first().waitFor({state:'attached'});
    if (await onboarding.count() && await onboarding.evaluate(el => el.open))
      await press(onboarding.getByRole('button',{name:'Skip for now',exact:true}));
    if (!hash) {
      const start = shell.locator('#human-start');
      await start.waitFor();
      assert.ok(!requests.has('/dissection/index.html'), 'Unexpected Human preload');
      await press(start);
    } else if (hash === '#lab') {
      const shortcut = shell.locator('#human-shortcut');
      await shortcut.waitFor();
      const specimen = launch.locator('#specbtn');
      await specimen.waitFor();
      assert.match(await specimen.innerText(),/frog/i);
      await press(specimen);
      await launch.getByRole('button',{name:'Human',exact:true}).waitFor();
      assert.equal(await launch.locator('#cards .card').count(),6);
      await press(launch.locator('#pickclose'));
      const box = await shortcut.boundingBox();
      assert.ok(box && box.x >= 0 && box.y >= 0 && box.x+box.width <= width+1 && box.y+box.height <= height+1,
        'Header shortcut is outside the viewport');
      await press(shortcut);
    }
    const heart = hash === '#lab/human/heart', nested = hash === '#lab';
    await routeIs(nested ? '#lab' : heart ? hash : '#lab/human');
    await shell.locator('#launcher.on').waitFor();
    const human = nested ? launch.frameLocator('#human-frame') : launch;
    await human.locator('#preparing[hidden]').waitFor({state:'attached'});
    const table=human.frameLocator('#nativeLab');
    await table.locator('#huRegion').waitFor();
    const initial=await table.locator('#objtxt').evaluate(el=>({
      task:el.innerText, name:window.__LAB.preparation, tools:document.querySelectorAll('#dock [data-tool]').length
    }));
    assert.equal(initial.name,heart?'heart-casts':'thorax');
    assert.equal(initial.tools,6);
    assert.match(initial.task,heart?/heart/i:/lungs/i);
    assert.ok(requests.has('/dissection/table.html'));
    assert.ok(![...requests].some(path=>path.includes('/dissection/art/')), 'Atlas should load on request');
    await press(human.locator('#back'));
    await human.locator('#field[aria-busy=false]').waitFor();
    const desk = await human.locator('#desk').evaluate(() => ({
      path:location.pathname, origin:location.origin, ready:window.HU_ready,
      image:document.querySelector('#art').getAttribute('href')
    }));
    assert.equal(desk.origin,site.origin);
    assert.equal(desk.path,'/dissection/index.html');
    assert.ok(desk.ready);
    if (heart) assert.match(desk.image,/heart/i);
    if (!nested) assert.deepEqual(frog(),[], 'Frog resources on direct route');
    if(!heart) assert.match(desk.image,/cavity/i);
    // Open and use the library, proving the desk is interactive and unobstructed.
    await press(human.locator('#layers'));
    const plate = heart ? 'brain' : 'heart';
    await press(human.locator('[data-plate="'+plate+'"]'));
    await human.locator('#art[href*="'+plate+'"]').waitFor({state:'attached'});
    await routeIs(nested ? '#lab' : '#lab/human/'+plate);
    await press(human.locator('#home'));
    await table.locator('#huRegion').waitFor();
    assert.equal(await table.locator('#objtxt').innerText(),initial.task);
    await press(human.locator('#exit'));
    if (nested) {
      await launch.locator('#human-stage').waitFor({state:'detached'});
      await routeIs('#lab');
      assert.match(await launch.locator('#specbtn').innerText(),/frog/i);
      if (await launch.locator('#pickclose').isVisible()) await press(launch.locator('#pickclose'));
      await press(launch.locator('#specbtn'));
      await launch.getByRole('button',{name:'Human',exact:true}).waitFor();
    } else {
      await routeIs('#home');
      await shell.locator('#launcher.on').waitFor({state:'hidden'});
      const learn = shell.locator('#home.on .cc-world[data-go="learn"]');
      await press(learn);
      await shell.locator('#viewFrame.on').waitFor();
      await page.goBack({waitUntil:'commit'});
      await routeIs('#home');
      await press(shell.locator('#home.on .cc-world[data-go="lab"]'));
      await routeIs('#lab/human');
      await launch.locator('#table').waitFor();
      await page.goBack({waitUntil:'commit'});
      await routeIs('#home');
      await shell.locator('#launcher.on').waitFor({state:'hidden'});
      await learn.click({trial:true});
      await page.goForward({waitUntil:'commit'});
      await routeIs('#lab/human');
      await launch.frameLocator('#nativeLab').locator('#huRegion').waitFor();
      await press(launch.locator('#exit'));
      await routeIs('#home');
      await learn.click({trial:true});
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',path,'→',desk.image,'→',plate,'→ Exit',new URL(page.url()).hash || '/');
  } catch (error) {
    console.error('FAIL',path,'at',new URL(page.url()).hash,
      page.frames().map(f => f.url().slice(0,115)), frog(), errors);
    throw error;
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({headless:true,channel:'chrome',
    args:['--enable-unsafe-swiftshader','--disable-background-networking']});
  try {
    for (const [width,height] of [[1366,768],[390,844]]) {
      for (const hash of ['', '#lab/human/heart', '#lab']) {
        try { await visit(browser,width,height,hash); }
        catch (error) { console.error(error.stack); process.exitCode = 1; }
      }
    }
  } finally { await browser.close(); }
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
