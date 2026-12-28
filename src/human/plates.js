'use strict';
(()=>{
const $=id=>document.getElementById(id),svgNS='http://www.w3.org/2000/svg';
const icons={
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
  $('minus').disabled=!orbit&&state.zoom<=1;$('plus').disabled=!orbit&&state.zoom>=4;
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
function paint(){
  const s=current(),p=scene();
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
    $('art').setAttribute('href',artURL(s.key));
  }
  $('outlines').innerHTML=s.paths.map(path=>' <path d="'+path+'"/>').join('');
  setTool(state.tool);light();fit();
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
  if(e.button!==0||orbit||points.size>1)return;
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
  if(orbit)return;e.preventDefault();const b=field.getBoundingClientRect();
  zoom(Math.exp(-clamp(e.deltaY,-100,100)*.0026),e.clientX-b.left,e.clientY-b.top);
},{passive:false});
function library(){
  const cards=$('cards');cards.replaceChildren();
  for(const i of landmarks){
    const s=steps[i],p=scenes[s.key],card=document.createElement('button');
    card.dataset.plate=s.key;card.setAttribute('aria-current',String(s.key===current().key));
    const [lo,hi]=p.bounds;
    card.innerHTML=`<svg aria-hidden="true" viewBox="${lo} 68 ${hi-lo} 779" preserveAspectRatio="xMidYMid slice"><image width="1672" height="941" /></svg><b>${s.title}</b><small>${p.name} · 0${s.num} / 03 ${seen.has(i)?'✓':''}</small>`;
    const thumb=card.querySelector('svg'),crop=document.createElementNS(svgNS,'clipPath');
    crop.id='thumb-'+s.key;crop.innerHTML='<path d="'+p.clip+'"/>';thumb.prepend(crop);
    card.querySelector('image').setAttribute('clip-path','url(#'+crop.id+')');
    card.querySelector('image').setAttribute('href',artURL(s.key));
    card.onclick=()=>{$('library').close();show(i);field.focus()};cards.append(card);
  }
  $('library').showModal();cards.querySelector('[aria-current=true]')?.focus();
}
function begin(){
  if(inflight)return inflight;
  inflight=new Promise((resolve,reject)=>{
    const el=document.createElement('iframe');frame=el;el.id='nativeLab';el.title='Biology Entelloq 3D dissection table';
    const data=$('packedTable');
    if(data)el.srcdoc=data.content.textContent;else el.src='table.html';
    $('table').append(el);
    const start=performance.now(),id=setInterval(()=>{
      const w=el.contentWindow;
      if(w?.huStudio&&w?.__LAB?.ready){
        clearInterval(id);resolve(w.huStudio);return;
      }
      if(w?.__LAB?.error||performance.now()-start>60000){
        clearInterval(id);el.remove();frame=inflight=null;reject(Error('The 3D table could not start. Check WebGL and your connection.'));
      }
    },110);
  });
  return inflight;
}
async function open(kind,study=scene().study){
  const n=++serial,key=current().key;
  stopFlow();cancelGesture();status('Preparing the 3D model…',0);
  try{
    const studio=await begin();if(n!==serial)return;
    await studio.prepare(study);if(n!==serial)return;
    status();closeOrbit();
    if(kind==='orbit'){
      orbit=studio.orbit($('orbit'),key,()=>{});
      paint();orbit.canvas.focus({preventScroll:true});status('Drag to rotate · Pinch or scroll to zoom');return;
    }
    tableOpen=true;$('table').hidden=false;$('desk').hidden=true;
    studio.table(study,kind==='library');frame.focus();
  }catch(e){console.warn(e.message);back();status('3D could not load. Check WebGL and your connection, then retry.',6500);}
}
function back(){
  ++serial;frame?.contentWindow?.huStudio?.pause();tableOpen=false;$('table').hidden=true;$('desk').hidden=false;paint();field.focus();
}
function leave(){
  if(window!==parent&&location.origin!=='null'){parent.postMessage({huExit:true},location.origin);return}
  if(location.protocol==='file:'){open('table').then(()=>frame?.contentDocument?.getElementById('specbtn')?.click());return}
  location.assign('../#lab');
}
$('home').onclick=leave;$('jump').onclick=$('layers').onclick=library;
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
$('all').onclick=()=>frame?.contentDocument?.getElementById('huRegion')?.click();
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
  if(document.querySelector('dialog[open]')||tableOpen||e.defaultPrevented||e.target===$('steps'))return;
  const k=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();$('undo').click();return}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if((e.target===field||e.target===document.body)&&['enter',' '].includes(k)&&!orbit){
    e.preventDefault();if(state.done)advance();else if(state.lit)finish();else $('locate').click();return;
  }
  if(k==='l')library();else if(k==='r')$('reset').click();
  else if(k==='escape'&&orbit)$('model').click();
  else if(!orbit){
    if(['+','='].includes(k))zoom(1.3);else if(k==='-')zoom(1/1.3);
    else if(k.startsWith('arrow')){e.preventDefault();state.x+=(Number(k==='arrowright')-Number(k==='arrowleft'))*28;state.y+=(Number(k==='arrowdown')-Number(k==='arrowup'))*28;place();}
  }
});
$('art').addEventListener('error',()=>status('The illustration could not load. You can still open the 3D model.',0));
new ResizeObserver(fit).observe(field);new ResizeObserver(fit).observe($('lesson'));
const query=new URLSearchParams(location.search),key=query.get('plate')||location.hash.slice(1);
const first=landmarks.find(i=>steps[i].key===key);
show(first??0,false);window.HU_ready=true;
addEventListener('DOMContentLoaded',()=>{
  if(location.hash==='#models')open('library');
  else if(query.get('study'))open('table',query.get('study'));
  else if(query.get('mode')==='table')open('table');
});
})();
