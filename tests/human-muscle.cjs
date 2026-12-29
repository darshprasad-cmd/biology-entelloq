// Run against the hosted lab. Read the rest and live buffers but drive the
// forceps exclusively through the same surface events a learner would send.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=new URL('/dissection/?study=right-leg',process.argv[2]||'http://127.0.0.1:8746/');
assert.ok(url.origin==='https://biology.entelloq.com'||
  (['127.0.0.1','localhost','[::1]'].includes(url.hostname)&&/^https?:$/.test(url.protocol)));

async function exercise(browser,width,height,touch){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:'reduce',permissions:[],serviceWorkers:'block'});
  page.setDefaultTimeout(60000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,220)));
  page.on('console',m=>{if(/shader error|validate_status false|GL_INVALID/i.test(m.text()))errors.push(m.text().slice(0,240))});
  await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin&&r.request().method()==='GET'?r.continue():r.abort());
  try{
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    const frame=page.locator('#nativeLab:not([inert])');
    await frame.waitFor();
    const lab=await (await frame.elementHandle()).contentFrame();
    const press=selector=>lab.locator(selector)[touch?'tap':'click']();
    const nextFrame=()=>lab.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
    const cdp=touch&&await page.context().newCDPSession(page);
    const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',
      {type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
    assert.equal(await lab.evaluate(()=>window.__LAB.preparation),'right-leg');
    const id=await lab.evaluate(()=>window.__LAB.task.target);
    assert.match(id,/sartorius/i);
    const pose=()=>lab.evaluate(()=>window.__LAB.camera.position.toArray().map(v=>v.toFixed(5)));
    const overview=await pose();
    await press('#huFocus');await nextFrame();
    assert.equal(await lab.locator('#huFocus').getAttribute('aria-pressed'),'true');
    assert.notDeepEqual(await pose(),overview);
    await press('#huLocate');
    await lab.locator('#huMarker').waitFor();
    if(process.env.HU_SCREENSHOTS)await page.screenshot({path:process.env.HU_SCREENSHOTS+'/focus-'+width+'.png'});
    await press('#huFocus');await nextFrame();
    assert.deepEqual(await pose(),overview);
    const original=await lab.evaluateHandle(id=>{
      const m=window.__LAB.parts.find(p=>p.id===id).mesh;
      return {m,p:m.geometry.attributes.position.array.slice(),
        n:m.geometry.attributes.normal.array.slice(),home:m.position.clone()};
    },id);
    const read=()=>lab.evaluate(({m,p,n,home})=>{
      const attrs=m.geometry.attributes;
      let max=0,min=Infinity,finite=true;
      for(let j=0;j<p.length;j+=3){
        const d=Math.hypot(...[j,j+1,j+2].map(k=>attrs.position.array[k]-p[k]));
        min=Math.min(min,d);max=Math.max(max,d);
        if(!Number.isFinite(d))finite=false;
      }
      return {min,max,finite,home:m.position.equals(home),pulling:!!m.userData.huPulling,
        intact:n.every((v,i)=>v===attrs.normal.array[i]),valid:attrs.normal.array.every(Number.isFinite)};
    },original);
    await press('#dock [data-tool="forceps"]');
    for(const far of [false,true]){
      if(!await lab.locator('#huMarker').count())await press('#huLocate');
      const box=await lab.locator('#huMarker').boundingBox();
      const x=box.x+box.width/2,y=box.y+box.height/2;
      if(touch)await finger('touchStart',x,y);
      else{await page.mouse.move(x,y);await page.mouse.down()}
      const travel=touch?32:52;
      for(let i=1;i<=6;i++){
        const a=x+i*travel/6;
        if(touch)await finger('touchMove',a,y);else await page.mouse.move(a,y);
        await nextFrame();
      }
      const held=await read();
      assert.ok(held.pulling&&held.finite&&held.valid&&held.max-held.min>.01,JSON.stringify(held));
      // The spring forceps should meet the on-screen grip even where the
      // cursor has left the specimen. The shaft must project toward the eye.
      const grip=await lab.evaluate(({m})=>{
        let scene=m;
        while(scene.parent)scene=scene.parent;
        const forceps=scene.getObjectByName('Study forceps');
        if(!forceps?.visible||!forceps.parent.visible)return null;
        const p=forceps.getWorldPosition(m.position.clone());
        const handle=forceps.localToWorld(p.clone().set(0,3.56,0));
        const camera=window.__LAB.camera;
        const forward=handle.distanceTo(camera.position)<p.distanceTo(camera.position);
        const tip=p.clone().project(camera);
        return {forward,x:(tip.x+1)*innerWidth/2,y:(1-tip.y)*innerHeight/2};
      },original);
      const panel=await frame.boundingBox();
      assert.ok(grip?.forward&&Math.abs(grip.x+panel.x-x-travel)<4&&Math.abs(grip.y+panel.y-y)<4,
        'Forceps misalignment '+JSON.stringify(grip));
      if(far&&process.env.HU_SCREENSHOTS){
        await nextFrame();
        await page.screenshot({path:process.env.HU_SCREENSHOTS+'/pull-'+width+'.png'});
      }
      if(far){
        const stop=x+Math.min(width*.40,310);
        if(touch)await finger('touchMove',stop,y);else await page.mouse.move(stop,y,{steps:4});
        await nextFrame();
      }
      if(touch)await finger('touchEnd');else await page.mouse.up();
      await nextFrame();
      const removed=await lab.evaluate(id=>window.__LAB.dissection.state.removed.has(id),id);
      assert.equal(removed,far);
      if(removed)await press('#undobtn');
      await nextFrame();
      const rested=await read();
      assert.ok(rested.home&&rested.max===0&&rested.intact&&!rested.pulling,JSON.stringify(rested));
    }
    // At working magnification the model-space tray distance can exceed
    // the available phone width. Finish the entire preparation in Focus.
    await press('#huFocus');
    for(const expected of ['sartorius','lateral','rectus','intermedius','patella']){
      const task=await lab.evaluate(()=>[window.__LAB.task.target,window.__LAB.task.tool]);
      assert.equal(task[0],'hu-right-leg-'+expected);
      await press('#dock [data-tool="'+task[1]+'"]');
      await press('#huLocate');
      await nextFrame();
      const box=await lab.locator('#huMarker').boundingBox({timeout:3000});
      assert.ok(box,'Missing Locate marker on '+expected);
      const x=box.x+box.width/2,y=box.y+box.height/2;
      if(task[1]==='probe'){
        if(touch)await page.touchscreen.tap(x,y);
        else await page.mouse.click(x,y);
      }else{
        const distance=Math.min(width*.41,310)*(x>width/2?-1:1);
        if(touch)await finger('touchStart',x,y);
        else{await page.mouse.move(x,y);await page.mouse.down()}
        for(let j=1;j<=6;j++){
          if(touch)await finger('touchMove',x+distance*j/6,y);
          else await page.mouse.move(x+distance*j/6,y);
          await nextFrame();
        }
        if(touch)await finger('touchEnd');else await page.mouse.up();
      }
      await nextFrame();
      assert.equal(await lab.locator('#huViewer[open]').count(),0,'A tool tap also activated Inspect');
    }
    assert.equal(await lab.locator('#huLocate b').textContent({timeout:3000}),'Next');
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'local flexion, release, transfer, undo, surface restoration and all five steps in Focus');
  }finally{await page.close()}
}
(async()=>{
  const b=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
  try{for(const args of [[390,844,true],[1440,900,false]])await exercise(b,...args)}
  finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
