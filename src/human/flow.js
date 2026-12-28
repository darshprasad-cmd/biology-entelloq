/* A projected flow field, independent of the 3D table's surface droplets.
   Paths follow visible vessel segments only. Tangents and distances are in
   illustration coordinates. Speed varies across the lumen with a blunted
   profile and a periodic pulse. All tracer sizes and speeds are illustrative. */
const flowPaths={
 kidney:[
  ['M1450 434C1354 416 1267 400 1170 442Q1115 396 1045 388',23,true],
  ['M1163 535C1254 476 1333 530 1450 525',26,false]],
 heart:[
  ['M750 260Q783 77 948 164',31,true],
  ['M634 94Q637 202 610 271',26,false],
  ['M573 790Q577 744 575 705',19,false]],
 cavity:[
  ['M822 348Q846 225 945 272',20,true],
  ['M718 61L749 223Q773 262 749 337',12,false],
  ['M1016 135Q943 140 924 192',8,false]]
};
function startFlow(key,layer){
  const lines=flowPaths[key],tracks=[];
  let last=performance.now(),frame,phase=0;
  const make=(tag,attrs)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    layer.append(node);return node;
  };
  for(const [d,r,pulsed] of lines){
    const tint=pulsed?'#a21117':'#530d27';
    const path=make('path',{d,fill:'none',stroke:tint,opacity:'.65','stroke-width':r*2.4,'stroke-linecap':'round'});
    const len=path.getTotalLength(),sz=Math.min(6.6,r*.4);
    const samples=Array.from({length:257},(_,i)=>{
      const t=i/256*len,a=path.getPointAtLength(Math.max(t-.8,0)),b=path.getPointAtLength(Math.min(len,t+.8));
      return {x:(b.x+a.x)/2,y:(b.y+a.y)/2,theta:Math.atan2(b.y-a.y,b.x-a.x)};
    });
    for(let i=0;i<Math.ceil(len*.24);i++){
      const side=Math.sin(i*27.87)*.83;
      const cell=make('g',{});cell.innerHTML=`<ellipse rx="${sz}" ry="${sz*.61}" fill="${pulsed?'#dd3534':'#902338'}" stroke="${pulsed?'#ff9680':'#e98079'}" stroke-width="1"/><ellipse rx="${sz*.53}" ry="${sz*.31}" fill="${tint}" opacity=".74"/>`;
      tracks.push({samples,len,pulsed,side,cell,t:(.61803398875*i)%1,r});
    }
  }
  function render(now){
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;phase=(phase+dt*1.2)%1;
    const v=.55+1.9*Math.exp(-((phase-.21)**2)/.015)+.34*Math.exp(-((phase-.54)**2)/.012);
    for(const p of tracks){
      p.t=(p.t+dt*125*(1-p.side**4)*(p.pulsed?v:.57)/p.len)%1;
      const i=Math.floor(p.t*256),a=p.samples[i],b=p.samples[i+1],f=p.t*256-i;
      const theta=a.theta+(b.theta-a.theta)*f,dist=p.side*(p.r-1);
      const x=a.x+(b.x-a.x)*f-dist*Math.sin(theta),y=a.y+(b.y-a.y)*f+dist*Math.cos(theta);
      p.cell.setAttribute('opacity',Math.min(1,p.t*20,(1-p.t)*20));
      p.cell.setAttribute('transform',`translate(${x} ${y}) rotate(${57.3*theta+15*Math.sin(6*p.t)})`);
    }
    frame=requestAnimationFrame(render);
  }
  frame=requestAnimationFrame(render);
  return ()=>{cancelAnimationFrame(frame);layer.replaceChildren();};
}
