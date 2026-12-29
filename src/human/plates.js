'use strict';
(()=>{
const $=id=>document.getElementById(id),svgNS='http://www.w3.org/2000/svg';
const icons={
atlas:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21M5 9L9 10M15 10L19 9M15 14L19 13',
cube:'M12 1 22 6.5V17.5L12 23 2 17.5V6.5ZM2 6.5 12 12 22 6.5M12 12V23M7 9.2 12 6.5 17 9.2V15L12 18 7 15Z',
down:'M5 9 12 16 19 9',right:'M9 5 16 12 9 19',x:'m5 5 14 14M5 19 19 5',back:'M20 12H4M11 5 4 12 11 19',
orbit:'M4 8C-2 12 4 16 12 16S26 12 20 8M8 11C8 0 16 0 16 11M9 19Q12 24 15 19',
blade:'M2 22 4 16 18 2Q23 -1 22 5L8 20ZM13 7 17 11M6 15 9 18',
hand:'M7 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v9c0 4-2.5 7-6.5 7H11c-4.4 0-5.1-3.8-8.8-9a1.65 1.65 0 0 1 2.5-2.1L7 13Z',
pinch:'M2 17 5 9 12 3Q14 2 16 3L22 6Q22 9 19 8L15 7 12 10 13 13 17 11Q21 10 22 13L15 17 9 22',
stack:'M1.5 7 12 1.8 22.5 7 12 12.2ZM2 12 12 17 22 12M2 17 12 22 22 17',
plus:'M17 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M15 15.5 22 22M6 10H13M9.5 6.5V13.5',
minus:'M17 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M15 15.5 22 22M6 10H13',
locate:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M1 12H6M18 12H23M12 1V6M12 18V23M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
undo:'M8 3 2 9 8 15M3 9H15a6 6 0 0 1 0 12H9',reset:'M21 9A9.3 9.3 0 0 0 4 6L2 9M2 3V9H8M3 15a9.3 9.3 0 0 0 17 3L22 15M22 21V15H16',
blood:'M12 2C10 6 4.5 11 4.5 15a7.5 7.5 0 0 0 15 0C19.5 11 14 6 12 2ZM8 15Q8 18 11 18.8',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.7'};
const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="${name==='cube'?1.65:1.55}"><path d="${icons[name]}"/></svg>`;
document.querySelectorAll('[data-g]').forEach(i=>i.innerHTML=icon(i.dataset.g));
const artURL=key=>window.HU_art?.[key]||'art/'+key+'.png';
const state={index:0,done:false,tool:'choose',zoom:1,x:0,y:0,lit:false};
const field=$('field'),history=[],seen=new Set(),points=new Map(),mobile=matchMedia('(orientation:portrait),(max-width:630px) and (min-height:510px)');
let drag=null,pair=null,frame=null,inflight=null,orbit=null,serial=0,timeout=0,flow=null,baseFit,drawn,tableOpen=false;
let artState='loading',retained=null;
let tableObserver,activeStudy,atlasKey,booting=false;
const artNotice=document.createElement('div'),retry=document.createElement('button');
artNotice.setAttribute('role','status');
artNotice.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:8px;text-align:center;max-width:80vw;width:max-content;color:var(--mint);font-size:15px';
retry.type='button';retry.textContent='Retry illustration';
retry.style.cssText='border:1px solid currentColor;padding:6px 14px;border-radius:14px';
retry.onclick=()=>{loadArt(current().key);field.focus()};
field.after(artNotice);
const current=()=>steps[state.index],scene=()=>scenes[current().key];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pressed=(name,v)=>$(name).setAttribute('aria-pressed',v?'true':'false');
const stack=()=>{history.push({...state});if(history.length>40)history.shift();$('undo').disabled=false;};
function status(text='',hold=3000){
  clearTimeout(timeout);$('message').textContent=text;$('message').hidden=!text;
  if(text&&hold)timeout=setTimeout(()=>status(),hold);
}
function place(){
  const {w,h,cx,cy,k,mid}=baseFit;
  const z=k*state.zoom,sw=1672*z,sh=941*z;
  const dx=Math.max(0,sw*.5-w*.14),dy=Math.max(0,sh*.46-h*.14);
  state.x=clamp(state.x,-dx,dx);state.y=clamp(state.y,-dy,dy);
  Object.assign($('sheet').style,{width:sw+'px',height:sh+'px',left:(cx-mid*z+state.x)+'px',top:(cy-493*z+state.y)+'px'});
  $('minus').disabled=!orbit&&(artState!=='ready'||state.zoom<=1);
  $('plus').disabled=!orbit&&(artState!=='ready'||state.zoom>=4);
}
function fit(){
  const w=field.clientWidth,h=field.clientHeight;
  if(!w||!h)return;
  const [lo,hi]=scene().bounds,portrait=mobile.matches;
  const y1=portrait?$('lesson').getBoundingClientRect().bottom-field.getBoundingClientRect().top+8:0;
  const y2=portrait?$('tools').getBoundingClientRect().top-field.getBoundingClientRect().top-9:h;
  const k=portrait?Math.min(w*.99/(hi-lo),Math.max(y2-y1,70)/883):Math.min(w*.96/(hi-lo+135),h/880);
  baseFit={w,h,cx:w/2,cy:(y1+y2)/2,k,mid:portrait?(hi+lo)/2:836};place();
}
function zoom(r,x,y){
  if(orbit){orbit.zoom(r);return}
  const z=clamp(state.zoom*r,1,4),f=z/state.zoom;
  x??=baseFit.cx;y??=baseFit.cy;
  state.x=(state.x+baseFit.cx-x)*f+x-baseFit.cx;
  state.y=(state.y+baseFit.cy-y)*f+y-baseFit.cy;
  state.zoom=z;if(z===1)state.x=state.y=0;place();
}
function setTool(tool){
  state.tool=tool;field.dataset.tool=tool;pressed('move',tool==='move');pressed('choose',tool==='choose');
}
function light(){
  const show=state.lit||state.done;
  $('outlines').classList.toggle('is-lit',show);pressed('locate',show);
}
function stopFlow(){
  flow?.();flow=null;pressed('blood',false);$('blood').title='Blood flow';
}
function syncArt(){
  const busy=artState!=='ready';
  $('sheet').style.visibility=busy?'hidden':'';
  artNotice.hidden=!!orbit||!busy;
  field.setAttribute('aria-busy',String(!orbit&&artState==='loading'));
  field.setAttribute('aria-disabled',String(!orbit&&busy));
  for(const id of ['locate','blood','choose','move','advance'])$(id).disabled=busy;
  fit();
}
function loadArt(key){
  // A new SVG node prevents an earlier request from revealing the wrong
  // illustration or enabling an answer while the next one is loading.
  const image=document.createElementNS(svgNS,'image');
  image.id='art';image.setAttribute('width','1672');image.setAttribute('height','941');
  image.setAttribute('clip-path','url(#frame)');image.setAttribute('preserveAspectRatio','xMidYMid meet');
  artState='loading';artNotice.textContent='Loading illustration…';
  $('art').replaceWith(image);
  syncArt();
  image.addEventListener('load',()=>{
    if(image!==$('art'))return;
    artState='ready';syncArt();
  },{once:true});
  image.addEventListener('error',()=>{
    if(image!==$('art'))return;
    artState='error';artNotice.textContent='Illustration unavailable.';artNotice.append(retry);syncArt();
  },{once:true});
  image.setAttribute('href',artURL(key));
}
function paint(){
  const s=current(),p=scene();
  if(window.HU_ready && $('sheet').dataset.study!==s.key)reportSection(s.key);
  const resume=retained&&retained.study===p.study;
  $('operate').lastChild.textContent=resume?'Resume':'Dissect';
  $('operate').title=resume?'Resume '+retained.name:'Open the 3D dissection table';
  $('operate').setAttribute('aria-label',resume?'Resume '+retained.name:'Dissect');
  $('crumb').textContent=p.name;$('count').textContent='0'+s.num+' / 03';
  $('mode').textContent=orbit?'3D model':state.done?'✓ Identified':'';
  const options=$('steps');options.replaceChildren();
  const first=state.index+1-s.num;
  for(let i=first;i<first+3;i++)options.add(new Option('0'+steps[i].num+' · '+steps[i].title,i,false,state.index===i));
  $('sheet').dataset.study=s.key;
  $('title').textContent=orbit?p.model:s.title;
  $('instruction').textContent=orbit?p.detail:state.done?s.fact:s.hint;
  $('lesson').classList.toggle('result',!!orbit||state.done);
  $('advance').hidden=!state.done||!!orbit;
  $('advance').innerHTML=(s.num===3?'Choose a study':'Next step')+icon('right');$('advance').querySelector('svg').setAttribute('width',16);
  $('sheet').hidden=!!orbit;$('undo').disabled=!history.length&&!orbit;
  for(const name of ['move','choose','locate'])$(name).hidden=!!orbit;
  $('blood').hidden=!!orbit||!flowPaths[s.key];
  $('model').querySelector('span').textContent=orbit?'Illustration':'3D model';
  pressed('model',!!orbit);$('model').setAttribute('aria-label',orbit?'Return to illustration':'Open 3D model');
  field.tabIndex=orbit?-1:0;field.setAttribute('role',orbit?'group':'button');
  field.setAttribute('aria-label',orbit?p.detail:s.hint+' Press Enter for guided selection.');
  if(drawn!==s.key){
    drawn=s.key;$('description').textContent=p.alt;$('aperture').setAttribute('d',p.clip);
    loadArt(s.key);
  }
  $('outlines').innerHTML=s.paths.map(path=>' <path d="'+path+'"/>').join('');
  setTool(state.tool);light();syncArt();
}
function closeOrbit(){
  orbit?.dispose();orbit=null;
}
function resetView(){
  orbit?.reset();state.x=state.y=0;state.zoom=1;state.lit=false;setTool('choose');light();fit();status();
}
function cancelGesture(){
  points.clear();drag=pair=null;$('grip').setAttribute('visibility','hidden');$('tether').removeAttribute('d');
  for(const path of $('outlines').children)path.classList.remove('lit');
}
function show(index,remember=true){
  ++serial;cancelGesture();stopFlow();closeOrbit();
  if(remember)stack();
  Object.assign(state,{index,done:false,zoom:1,x:0,y:0,lit:false,tool:'choose'});
  status();paint();
}
function finish(){
  stack();seen.add(state.index);state.done=true;state.lit=true;state.x=state.y=0;state.zoom=1;status();paint();
}
function advance(){
  if(current().num===3)library();else show(state.index+1);
}
function coords(e){
  const b=$('sheet').getBoundingClientRect();
  return new DOMPoint((e.clientX-b.left)*1672/b.width,(e.clientY-b.top)*941/b.height);
}
function region(p){
  const list=[...$('outlines').children];
  const hit=list.find(a=>a.isPointInFill(p));
  if(hit||!mobile.matches)return hit;
  for(let i=0;i<8;i++){
    const r=8/(state.zoom*baseFit.k),near=new DOMPoint(p.x+Math.cos(i*.7854)*r,p.y+Math.sin(i*.7854)*r);
    const edge=list.find(a=>a.isPointInFill(near));if(edge)return edge;
  }
}
function pairInfo(){
  const [a,b]=[...points.values()],rect=field.getBoundingClientRect();
  return {d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2-rect.left,y:(a.y+b.y)/2-rect.top};
}
field.onpointerdown=e=>{
  if(e.button!==0||orbit||artState!=='ready'||points.size>1)return;
  field.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(points.size>1){pair=pairInfo();drag=null;$('grip').setAttribute('visibility','hidden');$('tether').removeAttribute('d');return}
  const p=coords(e),hit=region(p),pan=state.tool==='move'||(!hit&&state.zoom>1);
  drag={p,hit,pan,x:e.clientX,y:e.clientY,ox:state.x,oy:state.y};
  if(hit&&!pan)hit.classList.add('lit');
};
field.onpointermove=e=>{
  if(!points.has(e.pointerId))return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pair&&points.size===2){
    const q=pairInfo();zoom(q.d/pair.d,pair.x,pair.y);state.x+=q.x-pair.x;state.y+=q.y-pair.y;place();pair=q;return;
  }
  if(!drag)return;
  if(drag.pan){
    state.x=drag.ox+e.clientX-drag.x;state.y=drag.oy+e.clientY-drag.y;place();return;
  }
  if(!drag.hit||!current().dir||state.done)return;
  const p=coords(e),{x,y}=drag.p;
  $('grip').setAttribute('visibility','visible');$('grip').setAttribute('cx',p.x);$('grip').setAttribute('cy',p.y);
  $('tether').setAttribute('d',`M${x} ${y} Q${x} ${p.y} ${p.x} ${p.y}`);
};
field.onpointercancel=cancelGesture;
field.onpointerup=e=>{
  const d=drag;cancelGesture();if(!d||d.pan||orbit||state.done)return;
  if(!d.hit){status('Try another structure, or use Locate for an outline.');return}
  const dir=current().dir,dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(dir&&Math.hypot(dx,dy)>7&&((dir[0]*dx+dir[1]*dy)/Math.hypot(...dir)<16)){
    status(current().hint);return;
  }
  if(dir&&Math.hypot(dx,dy)<=7&&!state.lit){
    state.lit=true;light();status('Drag in the indicated direction or tap again to lift.');return;
  }
  finish();
};
field.addEventListener('wheel',e=>{
  if(orbit||artState!=='ready')return;e.preventDefault();const b=field.getBoundingClientRect();
  zoom(Math.exp(-clamp(e.deltaY,-100,100)*.0026),e.clientX-b.left,e.clientY-b.top);
},{passive:false});
function library(){
  const cards=$('cards');cards.replaceChildren();
  for(const i of landmarks){
    const s=steps[i],p=scenes[s.key],card=document.createElement('button');
    card.dataset.plate=s.key;card.setAttribute('aria-current',String(s.key===current().key));
    card.innerHTML=`<b>${p.card||s.title}</b><small>${p.card?s.title:p.name} · 0${s.num} / 03 ${seen.has(i)?'✓':''}</small>`;
    // Keep the full illustration off the network until its card is selected.
    const src=window.HU_thumbs?.[s.key];
    if(src){
      const thumb=document.createElementNS(svgNS,'svg'),image=document.createElementNS(svgNS,'image');
      thumb.setAttribute('aria-hidden','true');thumb.setAttribute('viewBox','0 0 170 100');
      image.setAttribute('width','170');image.setAttribute('height','100');
      image.setAttribute('preserveAspectRatio','xMidYMid meet');image.setAttribute('href',src);
      thumb.append(image);card.prepend(thumb);
    }
    card.onclick=()=>{$('library').close();show(i);field.focus()};cards.append(card);
  }
  $('library').showModal();cards.querySelector('[aria-current=true]')?.focus();
}
function begin(study){
  if(inflight)return inflight;
  inflight=new Promise((resolve,reject)=>{
    const el=document.createElement('iframe');frame=el;el.id='nativeLab';el.title='Biology Entelloq 3D dissection table';
    const data=$('packedTable');
    if(data)el.srcdoc=data.content.textContent;else el.src='table.html?study='+encodeURIComponent(study);
    el.inert=true;
    $('table').append(el);
    const start=performance.now(),id=setInterval(check,110);
    function fail(){
      clearInterval(id);el.remove();frame=inflight=null;
      reject(Error('The 3D table could not start. Check WebGL and your connection.'));
    }
    function check(){
      try{
        const w=el.contentWindow;
        if(w?.huStudio&&w?.__LAB?.ready){
          clearInterval(id);resolve(w.huStudio);return;
        }
        if(w?.__LAB?.error||performance.now()-start>65000)fail();
      }catch{fail()}
    }
    // Failed navigations can yield a browser error page rather than a lab.
    el.addEventListener('load',()=>{
      if(!el.contentDocument||!el.contentDocument.getElementById('stage'))fail();
    },{once:true});
  });
  return inflight;
}
// The instrument scene owns the specimen. The atlas only follows the scene
// when there is a corresponding section; it never resets the native attempt.
function sectionFor(study){
  return landmarks.find(i=>scenes[steps[i].key].study===study);
}
function reportSection(key){
  if(location.protocol==='file:')return;
  if(window!==parent&&query.get('embed')==='1')parent.postMessage({huPlate:key},location.origin);
  else if(window===parent)window.history.replaceState(null,'','?plate='+key+(tableOpen?'':'&mode=atlas'));
}
function syncTable(){
  if(!tableOpen)return;
  const study=frame.contentWindow.__LAB.preparation;
  if(activeStudy===study)return;
  const previous=activeStudy;
  activeStudy=study;
  const index=sectionFor(study);
  atlasKey=index===undefined?null:steps[index].key;
  if(atlasKey&&previous!==undefined)reportSection(atlasKey);
  $('all').lastChild.textContent=study?'Models':'Specimens';
  $('back').title=atlasKey?'Open '+scenes[atlasKey].model+' in the atlas':'Browse the human anatomy atlas';
}
function observeTable(){
  tableObserver?.disconnect();
  const region=frame.contentDocument.getElementById('huRegion');
  tableObserver=new MutationObserver(syncTable);
  tableObserver.observe(region,{childList:true,attributes:true,attributeFilter:['hidden']});
  syncTable();
}
async function open(kind,study){
  const n=++serial,key=current().key;
  const keep=!study&&retained?.study===scene().study&&kind!=='orbit';
  study??=keep?retained.study:scene().study;
  stopFlow();cancelGesture();status('Preparing the 3D model…',0);
  try{
    const studio=await begin(study);if(n!==serial)return;
    if(!keep)await studio.prepare(study);
    if(n!==serial)return;
    status();closeOrbit();
    if(kind==='orbit'){
      orbit=studio.orbit($('orbit'),key,()=>{});
      paint();orbit.canvas.focus({preventScroll:true});status('Drag to rotate · Pinch or scroll to zoom');return;
    }
    tableOpen=true;$('table').hidden=false;$('desk').hidden=true;
    $('preparing').hidden=true;$('all').disabled=false;frame.inert=false;
    if(keep&&studio.resume){
      studio.resume();
      if(kind==='library')allModels();
    }else studio.table(study||scene().study,kind==='library');
    observeTable();
    if(atlasKey&&!booting)reportSection(atlasKey);
    booting=false;
    if(keep && kind==='table')$('back').focus({preventScroll:true});
    else frame.focus();
  }catch(e){
    if(n!==serial)return;
    console.warn(e.message);
    if(booting){
      $('preparing').querySelector('p').textContent='The 3D table couldn’t start. Check WebGL and your connection, or open the atlas.';
      $('retryTable').hidden=false;
    }else status('3D could not load. Check WebGL and your connection, then retry.',6500);
  }
}
function back(){
  syncTable();
  const reference=tableOpen?atlasKey:current().key;
  if(tableOpen&&frame){
    const study=frame.contentWindow.__LAB?.preparation;
    const button=frame.contentDocument.getElementById(study?'huRegion':'specbtn');
    const name=button?.innerText.trim().split('\n').pop()||'the dissection table';
    retained={study,name};
    $('home').title='Back to the dissection table';
    $('home').setAttribute('aria-label',$('home').title);
    $('home').querySelector('strong').textContent='Back to lab';
  }
  ++serial;booting=false;tableOpen=false;tableObserver?.disconnect();
  if(frame){frame.inert=true;frame.contentDocument?.defaultView?.huStudio?.pause()}
  $('table').hidden=true;$('desk').hidden=false;
  if(reference&&reference!==current().key)show(landmarks.find(i=>steps[i].key===reference),false);
  else paint();
  field.focus();
  if(!reference)library();
}
function allModels(opener){
  const doc=frame?.contentDocument,region=doc?.getElementById('huRegion');
  const picker=region&&!region.hidden?region:doc?.getElementById('specbtn');
  const studio=frame?.contentWindow?.huStudio;
  if(opener && picker===region && region && studio?.chooseModels)studio.chooseModels(opener);
  else picker?.click();
}
function leave(){
  if(window!==parent&&location.origin!=='null'){parent.postMessage({huExit:true},location.origin);return}
  if(location.protocol==='file:'){open('table').then(()=>frame?.contentDocument?.getElementById('specbtn')?.click());return}
  location.assign('../#home');
}
$('exit').onclick=leave;
$('home').onclick=()=>{
  if(!retained)return leave();
  ++serial;stopFlow();cancelGesture();closeOrbit();
  $('table').hidden=false;$('desk').hidden=true;frame.inert=false;
  tableOpen=true;frame.contentWindow.huStudio.resume();observeTable();
  if(atlasKey)reportSection(atlasKey);
  $('back').focus({preventScroll:true});
};
$('jump').onclick=$('layers').onclick=library;
$('steps').onchange=e=>show(Number(e.target.value));
$('advance').onclick=advance;
$('reset').onclick=()=>{++serial;stopFlow();resetView()};
$('undo').onclick=()=>{
  ++serial;stopFlow();status();
  if(orbit)closeOrbit();else if(history.length)Object.assign(state,history.pop());paint();
};
$('model').onclick=()=>{if(orbit){++serial;closeOrbit();status();paint()}else open('orbit')};
$('operate').onclick=()=>open('table');$('back').onclick=back;
$('catalog').onclick=()=>{$('library').close();open('library')};
$('all').onclick=()=>allModels($('all'));
$('move').onclick=()=>{setTool('move');status('Drag to pan. Select the pinch tool to resume the study.')};
$('choose').onclick=()=>{setTool('choose');status(current().hint)};
$('plus').onclick=()=>zoom(1.34);$('minus').onclick=()=>zoom(1/1.34);
$('locate').onclick=()=>{if(state.done){status(current().fact);return}state.lit=!state.lit;light();if(state.lit)status(current().hint)};
$('blood').onclick=()=>{
  if(flow){stopFlow();status();return}
  const key=current().key;flow=startFlow(key,$('streams'));pressed('blood',true);$('blood').title='Stop blood flow';
  status(key==='kidney'?'Renal artery in · Renal vein out · Illustrative flow':'Aorta out · Vena cava in · Illustrative flow',4800);
};
$('notes').onclick=()=>$('about').showModal();
for(const d of document.querySelectorAll('dialog')){
  d.querySelector('.close').onclick=()=>d.close();
  d.addEventListener('click',e=>{if(e.target===d&&e.clientX<d.getBoundingClientRect().left)d.close()});
}
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||booting||tableOpen||e.defaultPrevented||e.target===$('steps'))return;
  const k=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();$('undo').click();return}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if((e.target===field||e.target===document.body)&&['enter',' '].includes(k)&&!orbit){
    e.preventDefault();if(artState!=='ready')return;
    if(state.done)advance();else if(state.lit)finish();else $('locate').click();return;
  }
  if(k==='l')library();else if(k==='r')$('reset').click();
  else if(k==='escape'&&orbit)$('model').click();
  else if(k==='escape'&&(retained||window!==parent))$('home').click();
  else if(!orbit&&artState==='ready'){
    if(['+','='].includes(k))zoom(1.3);else if(k==='-')zoom(1/1.3);
    else if(k.startsWith('arrow')){e.preventDefault();state.x+=(Number(k==='arrowright')-Number(k==='arrowleft'))*28;state.y+=(Number(k==='arrowdown')-Number(k==='arrowup'))*28;place();}
  }
});
new ResizeObserver(fit).observe(field);new ResizeObserver(fit).observe($('lesson'));
const query=new URLSearchParams(location.search),key=query.get('plate')||location.hash.slice(1);
if(location.protocol!=='file:'){
  const picker=window!==parent&&query.get('embed')!=='1';
  $('home').title=picker?'Back to specimens':'Back to Biology Entelloq';
  $('home').setAttribute('aria-label',$('home').title);
  $('home').querySelector('i').innerHTML=icon('back');
  if(picker){
    $('home').querySelector('strong').textContent='Specimens';
    $('exit').querySelector('i').innerHTML=icon('back');
    $('exit').lastChild.textContent='Specimens';
  }
}
const first=landmarks.find(i=>steps[i].key===key);
const requested=query.get('study');
state.index=sectionFor(requested)??first??sectionFor('thorax');
function startTable(retry=false){
  booting=true;$('retryTable').hidden=true;$('all').disabled=true;
  $('prepareTitle').textContent=scene().model;
  $('preparing').querySelector('p').textContent='Preparing the instruments…';
  const img=new Image();img.alt='';img.src=window.HU_thumbs[current().key];
  $('modelPreview').replaceChildren(img);
  open(location.hash==='#models'?'library':'table',(!retry&&requested)||scene().study);
}
$('retryTable').onclick=()=>startTable(true);
addEventListener('DOMContentLoaded',()=>{
  if(query.get('mode')==='atlas'||(location.hash&&first!==undefined))back();
  else startTable();
  window.HU_ready=true;
});
})();
