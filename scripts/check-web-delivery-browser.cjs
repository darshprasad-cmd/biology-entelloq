/* Verify the actual hosted artifact, lazy assets and the retained offline file.
 * No accounts, camera or live AI requests. CSS viewport emulation only. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'web-dist');
const runtime=createRequire(path.join(process.env.BIOLOGY_PLAYWRIGHT_MODULES||path.resolve(root,'../biology-entelloq/node_modules'),'__web_check__.cjs'));
const {chromium}=runtime('playwright');
const out=path.resolve(process.env.BIOLOGY_WEB_OUTPUT||path.join(root,'docs/health-20261222/web-browser'));
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(folder,'index.html'));
const manifest=JSON.parse(html.toString().match(/<script id="bioq-manifest" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const offline=fs.readFileSync(path.join(folder,'downloads/biology-entelloq-offline.html'));
const report={complete:false,errors:[],runs:[],bytes:{web:html.length,webGzip:zlib.gzipSync(html).length,offline:offline.length,offlineGzip:zlib.gzipSync(offline).length},limitations:'Chromium CSS viewports and software WebGL; no physical devices, webcam tracking, real chemistry, accounts or live AI.'};
assert.equal(manifest.delivery,'web');assert.ok(html.length<offline.length*.25,'Hosted document stays below a quarter of the portable package');
assert.ok(offline.equals(fs.readFileSync(path.join(root,'dist/index.html'))),'The hosted offline download is byte-identical to the standalone build');
for(const value of Object.values(manifest.pages))assert.doesNotMatch(zlib.gunzipSync(Buffer.from(value,'base64')).toString(),/\bQuant\b|quant\.entelloq\.com|QuantEntelloq|\bquant\s*:/i,'No retired product references or logo payload in shipped documents');
assert.ok(offline.includes(Buffer.from('bioq-deferred-asset-')),'Offline download retains embedded assets');
assert.ok(html.includes('<html lang="en" data-cell-stack>'));
assert.ok(!offline.includes('<html lang="en" data-cell-stack>'),'Portable application does not depend on a sibling viewer');
assert.ok(fs.readFileSync(path.join(folder,'microscopy.html')).equals(fs.readFileSync(path.join(root,'microscopy.html'))));
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
const cache=new Map();let server,browser;
async function child(parent,selector){const handle=await parent.locator(selector).elementHandle({timeout:60000});const frame=await handle.contentFrame();assert(frame,'Mounted '+selector);return frame;}
async function skip(page){const modal=page.locator('#bio-cbse');await modal.waitFor({state:'attached'});if(await modal.evaluate(n=>n.open)){const button=modal.getByRole('button',{name:'Skip for now',exact:true});if(await button.count())await button.click();}}
async function context(base,width){const c=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});await c.route('**/*',route=>{const u=route.request().url();return u.startsWith(base)||u.startsWith('data:')||u.startsWith('blob:')?route.continue():route.abort();});await c.addInitScript(()=>{window.__cameraCalls=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__cameraCalls++;throw Error('Camera disabled by delivery checks');};});return c;}
(async()=>{
 server=http.createServer((req,res)=>{const name=decodeURIComponent(new URL(req.url,'http://local').pathname),target=path.resolve(folder,'.'+(name==='/'?'/index.html':name));if(!target.startsWith(folder+path.sep)){res.writeHead(403).end();return;}try{let value=cache.get(target);if(!value){const raw=fs.readFileSync(target);value={raw,gzip:zlib.gzipSync(raw)};cache.set(target,value);}const zipped=/gzip/.test(req.headers['accept-encoding']||'');res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','Content-Length':zipped?value.gzip.length:value.raw.length,...(zipped?{'Content-Encoding':'gzip'}:{})});res.end(zipped?value.gzip:value.raw);}catch{res.writeHead(404).end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/';report.base=base;
 browser=await chromium.launch({headless:true,...(process.env.BIOLOGY_BROWSER_CHANNEL?{channel:process.env.BIOLOGY_BROWSER_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']});
 assert.match(html.toString(),/<meta property="og:image" content="https:\/\/biology\.entelloq\.com\/bioq-og\.jpg">/);
 assert.ok(fs.readFileSync(path.join(folder,'bioq-og.jpg')).equals(fs.readFileSync(path.join(root,'bioq-og.jpg'))),'Stable social preview is published with the actual inspected Biology image');
 const heavy=new Set(Object.entries(manifest.assets).filter(([name])=>/\.glb$|\.wasm$|molstar\.js$/.test(name)).map(([,entry])=>new URL(entry.external,base).href));
 for(const width of [1440,390]){
  const c=await context(base,width),page=await c.newPage(),requests=[],bad=[];page.setDefaultTimeout(60000);page.on('pageerror',e=>report.errors.push(e.message));page.on('request',r=>requests.push(r.url()));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)bad.push({url:r.url(),status:r.status()});});
  try{
   await page.goto(base,{waitUntil:'domcontentloaded',timeout:120000});await skip(page);const landing=await child(page,'#bioq-workspace');await landing.locator('#bio-title').waitFor();
   assert.equal(requests.filter(u=>heavy.has(u)).length,0,'Landing must not download specimens or optional engines');
   assert.ok(!requests.includes(base+'microscopy.html'),'Landing does not fetch the optical stack');
   const navigation=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {encoded:n.encodedBodySize,decoded:n.decodedBodySize,domContentLoadedMs:n.domContentLoadedEventEnd};});
   await landing.locator('#pe-press').scrollIntoViewIfNeeded();assert.equal(await landing.locator('#pe-press article').count(),2);assert.equal(await landing.locator('#pe-press a[href*="theceo.in"]').count(),1);assert.equal(await landing.locator('#pe-press a[href*="southasianherald.com"]').count(),1);assert.equal(await landing.locator('#pe-press .pe-print-link').count(),1);
   assert.equal(await landing.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);await page.screenshot({path:path.join(out,'press-'+width+'.png')});
   const download=landing.locator('[data-bioq-offline-download]');await download.scrollIntoViewIfNeeded();assert.equal(await download.isVisible(),true);assert.match(await download.getAttribute('href'),/downloads\/biology-entelloq-offline\.html$/);
   await page.goto(base+'#cbse:11/practicals/b11-a-e08',{waitUntil:'domcontentloaded'});await skip(page);await page.locator('.chromatography-bench').waitFor();await page.getByRole('button',{name:'Interactive chromatography bench',exact:true}).click();await page.locator('#chrom-prepared').check();await page.locator('#chrom-develop').click();await page.locator('#chrom-mark').click();await page.locator('#chrom-front-distance').fill('60');await page.locator('#chrom-band-distance').fill('15');await page.locator('#chrom-rf').fill('0.25');await page.locator('#chrom-reading button[type=submit]').click();assert.match(await page.locator('#chrom-count').innerText(),/1/);assert.equal(await page.locator('.chromatography-bench').evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);await page.screenshot({path:path.join(out,'chromatography-'+width+'.png')});
   report.runs.push({width,landingNoHeavyDownloads:true,press:true,offlineDownload:true,chromatography:true,navigation,localHttpErrors:bad});assert.deepEqual(bad,[]);assert.equal(await page.evaluate(()=>window.__cameraCalls),0);
  }finally{await c.close();}
 }
 const scope=await context(base,390);
 try{
  const lesson=base+'?excellence=1#learn/topic/cell-structure/visual';
  const page=await scope.newPage();
  let loads=0;
  scope.on('request',request=>{if(request.url()===base+'microscopy.html')loads++;});
  scope.on('weberror',event=>report.errors.push(event.error().message));
  await page.goto(lesson,{waitUntil:'domcontentloaded'});
  const cells=p=>p.frameLocator('#bioq-workspace').frameLocator('#viewFrame').locator('.cx-observe');
  await cells(page).waitFor({state:'visible'});
  assert.equal(loads,0,'Opening the cell model keeps the separate viewer lazy');
  const [viewer]=await Promise.all([scope.waitForEvent('page'),cells(page).click()]);
  await viewer.locator('#sections:enabled').click();
  await viewer.locator('#xz').waitFor({state:'visible'});
  assert.equal(viewer.url(),base+'microscopy.html');
  assert.equal(loads,1);
  assert.equal(await viewer.locator('#v0').textContent(),'4,605');
  assert.equal(await viewer.locator('#v1').textContent(),'3,557');
  await viewer.locator('#model').click();
  await viewer.waitForURL(lesson);
  await cells(viewer).waitFor({state:'visible'});
  assert.equal(loads,1);
  report.cellStack={lazy:true,sideViews:true,returnToLesson:true};
 }finally{await scope.close();}
 const toolsContext=await context(base,1440),toolsPage=await toolsContext.newPage(),toolErrors=[];toolsPage.setDefaultTimeout(60000);toolsPage.on('pageerror',e=>report.errors.push(e.message));toolsPage.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)toolErrors.push({url:r.url(),status:r.status()});});
 try{
  await toolsPage.goto(base+'#labs',{waitUntil:'domcontentloaded'});await skip(toolsPage);let shell=await child(toolsPage,'#bioq-workspace');await shell.locator('#viewFrame.on').waitFor();let frame=await child(shell,'#viewFrame');await frame.locator('#lab-search').fill('photosynthesis');await frame.locator('[data-lab-id="photosynthesis-rate"]').click();await frame.locator('#lab-hypothesis').waitFor();
  await toolsPage.goto(base+'#explore/proteins',{waitUntil:'domcontentloaded'});await skip(toolsPage);shell=await child(toolsPage,'#bioq-workspace');await shell.locator('#viewFrame.on').waitFor();frame=await child(shell,'#viewFrame');await frame.locator('#pa-stage[data-loaded="true"][data-protein="1CRN"]').waitFor({timeout:90000});assert.equal(await frame.locator('#pa-stage').getAttribute('data-atoms'),'327');assert.ok(await frame.locator('#pa-host canvas').count());
  await toolsPage.goto(base+'#explore/learning-volume',{waitUntil:'domcontentloaded'});await skip(toolsPage);shell=await child(toolsPage,'#bioq-workspace');await shell.locator('#viewFrame.on').waitFor();frame=await child(shell,'#viewFrame');const volume=await child(frame,'.bql-frame');await volume.locator('[data-open-volume]').click();await volume.locator('canvas').first().waitFor({timeout:90000});await toolsPage.screenshot({path:path.join(out,'microscopy-tool-1440.png')});
  assert.deepEqual(toolErrors,[]);report.dynamicTools={catalogueBench:true,protein327Atoms:true,microscopyCanvas:true,localHttpErrors:toolErrors};
 }finally{await toolsContext.close();}
 const c=await context(base,390),page=await c.newPage(),requests=[];page.setDefaultTimeout(60000);page.on('pageerror',e=>report.errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 try{
  await page.goto(base+'#lab',{waitUntil:'domcontentloaded',timeout:120000});await skip(page);const shell=await child(page,'#bioq-workspace');await shell.locator('#launchFrame').waitFor();const lab=await child(shell,'#launchFrame');await lab.waitForFunction(()=>window.__LAB?.ready&&window.__LAB?.dissection,null,{timeout:90000});await lab.evaluate(()=>__LAB.intro()?.skip());assert.equal(await lab.evaluate(()=>__LAB.parts.find(p=>p.mesh.userData.preparedExterior)?.mesh.userData.preparedExterior?.specimenId),'frog');await lab.locator('#helpbtn').click();await lab.locator('#keysclose').click();assert.equal(await lab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);await page.screenshot({path:path.join(out,'dissection-390.png')});
  assert.ok(requests.includes(new URL(manifest.assets['assets/specimens/frog.glb'].external,base).href),'Opening dissection fetches its frog model');assert.ok(!requests.includes(new URL(manifest.assets['assets/specimens/cockroach.glb'].external,base).href),'Unused cockroach remains lazy');assert.equal(await page.evaluate(()=>window.__cameraCalls),0);report.dissection={preparedFrog:true,lazySpecimens:true,help:true,noOverflow:true};
 }finally{await c.close();}
 assert.deepEqual(report.errors,[]);report.complete=true;
})().catch(error=>{report.failure=error.stack;console.error(error);process.exitCode=1;}).finally(async()=>{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));console.log(JSON.stringify(report,null,2));});
