/*
 * stage_body.js — the ORGAN (a beating heart) and the TISSUE it is built from.
 *
 * These are explanatory anatomical models, not scanned specimens or validated
 * physiological simulations. The heart has connected great vessels and surface
 * coronaries; tissue has branching fibres, striations and intercalated discs.
 * Both use the same illustrative cardiac cadence across the scale transition.
 */

// A single cached, tileable, linear-data texture. The primary grain follows a
// twisting muscle bundle. Fine longitudinal ridges remain visible on inspection.
function BODY_grain(THREE, KIT) {
  if (KIT._cache.cardiacGrain) return KIT._cache.cardiacGrain;
  const w=512,h=256,d=new Uint8Array(w*h*4), tau=KIT.TAU;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w*tau,v=y/h*tau;
    const sweep=v+0.095*Math.sin(2*u-v)+0.028*Math.sin(4*u+3*v);
    const fleck=KIT.hash(x+w*y);
    const s=0.68+0.065*Math.cos(29*sweep+Math.sin(5*u+v))
      +0.05*Math.sin(81*sweep+Math.sin(3*u+v))
      +0.06*Math.sin(4*sweep-4*u)+0.05*Math.sin(12*u+19*v)+0.15*fleck;
    const n=Math.min(255,255*s),i=(y*w+x)*4;
    d[i]=n;d[i+1]=Math.min(255,Math.max(0,n*1.28-64));d[i+2]=n;d[i+3]=255;
  }
  const map=new THREE.DataTexture(d,w,h);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return KIT._cache.cardiacGrain=map;
}

// Use the same continuous surface for the muscle, vessel beds and fine branches.
// The anterior groove turns towards the patient's left as it approaches the apex.
function BODY_wall(THREE,a,y,lift=0){
  const t=(y+0.12)/0.76, r=Math.sqrt(Math.max(0,1-t*t));
  const axis=a-(0.23-0.47*y), av=y-0.34+0.11*Math.sin(a)**2;
  const furrow=0.081*Math.exp(-((Math.sin(axis)/0.16)**2))+
    0.068*Math.exp(-((av/0.063)**2));
  const lobes=0.017*Math.cos(4*a+2*y)+0.009*Math.sin(7*a-9*y)+0.005*Math.cos(17*a+5*y);
  const radius=(0.68+0.17*t+lobes-furrow)*r+lift;
  return new THREE.Vector3(0.32*Math.max(0,-t)**1.6-0.055*t+Math.sin(a)*radius,
    y,Math.cos(a)*radius*0.87+0.085*t);
}

UNI.register('organ', ({ THREE, KIT, meta }) => {
  const root=KIT.group(),heart=KIT.group();root.add(heart);
  const grain=BODY_grain(THREE,KIT), wall=(a,y,lift)=>BODY_wall(THREE,a,y,lift);
  const myoMat=KIT.wet(0xb4554a,{rough:0.48,clear:0.35,clearRough:0.28,bump:0.012,seed:3});
  myoMat.map=grain;myoMat.bumpMap=grain;myoMat.vertexColors=true;
  const shell=new THREE.SphereGeometry(1,128,84);
  const {position,uv}=shell.attributes, tint=[];
  for(let i=0;i<position.count;i++){
    const a=uv.getX(i)*KIT.TAU-Math.PI/2,y=position.getY(i)*0.76-0.12;
    const point=wall(a,y),v=uv.getY(i);
    position.setXYZ(i,point.x,point.y,point.z);
    uv.setXY(i,uv.getX(i)*2,v+0.13*Math.cos(a-0.8*y)+0.02*Math.sin(5*a+y));
    const occlusion=1-0.44*Math.exp(-((Math.sin(a-0.23+0.47*y)/0.21)**2))
      -0.31*Math.exp(-(((y-0.34+0.11*Math.sin(a)**2)/0.09)**2));
    const shade=occlusion*(0.92+0.08*Math.sin(3*a+8*y)+0.08*Math.sin(9*a-7*y)+0.07*KIT.hash(i));
    tint.push(shade,shade*(0.87+0.15*Math.cos(a*3)),shade*0.99);
  }
  shell.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  shell.computeVertexNormals();heart.add(new THREE.Mesh(shell,myoMat));
  const atrMat=KIT.wet(0x99443e,{rough:0.52,clear:0.31,bump:0.012,seed:7});
  atrMat.map=grain;
  function mass(pos,scale,auricle=false){
    const geo=new THREE.SphereGeometry(1,40,24), p=geo.attributes.position;
    if(auricle)for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),fold=0.9+0.16*Math.cos(10*x+1.8*y);
      p.setXYZ(i,x,y*fold-0.3*x*x,p.getZ(i)*fold);
    }
    const m=new THREE.Mesh(KIT.displace(geo,0.07,4.0,scale[0]*311),atrMat);
    m.position.set(...pos);m.scale.set(...scale);heart.add(m);return m;
  }
  // Anterior view: the subject's right is the viewer's left.
  const ra=mass([-0.43,0.49,0.02],[0.27,0.3,0.26]);
  const la=mass([0.23,0.56,-0.19],[0.31,0.23,0.25]);
  const appendage=mass([0.36,0.47,0.23],[0.23,0.14,0.22],true);appendage.rotation.z=-0.36;
  mass([-0.34,0.5,0.32],[0.25,0.14,0.18],true).rotation.z=0.17;
  const arterial=KIT.wet(0xc16048,{rough:0.44,clear:0.26,bump:0.009,seed:11});
  const venous=KIT.wet(0x6d6882,{rough:0.47,clear:0.28,bump:0.011,seed:13});
  arterial.map=venous.map=grain;
  const lumenMat=KIT.surface(0x351922,{rough:0.82,side:THREE.DoubleSide});
  function vessel(coords,r,mat){
    const curve=new THREE.CatmullRomCurve3(coords.map(p=>new THREE.Vector3(...p)));
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,coords.length*6,r,20,false),mat);heart.add(mesh);
    const end=curve.getPoint(1),tangent=curve.getTangent(1);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(r*0.89,r*0.11,8,20),mat);
    rim.position.copy(end);rim.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),tangent);heart.add(rim);
    const hole=new THREE.Mesh(new THREE.CylinderGeometry(r*0.83,r*0.74,r*0.55,20),lumenMat);
    hole.position.copy(end).addScaledVector(tangent,-r*0.32);
    hole.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tangent);heart.add(hole);
    return curve;
  }
  const aorta=vessel([[-0.1,0.39,0.14],[-0.16,0.82,0.10],[0.04,1.02,0],[0.32,0.92,-0.20],[0.29,0.32,-0.37]],0.138,arterial);
  vessel([[-0.11,0.94,0.07],[-0.15,1.1,0.07],[-0.21,1.22,0.14]],0.058,arterial);
  vessel([[0.05,1.02,0],[0.033,1.24,0.09]],0.047,arterial);
  vessel([[0.23,0.99,-0.12],[0.32,1.18,-0.05]],0.046,arterial);
  const pulmonary=vessel([[0,0.32,0.31],[0.06,0.68,0.35],[0.26,0.82,0.18],[0.62,0.78,0.14]],0.104,venous);
  vessel([[0.24,0.81,0.16],[0.05,0.81,-0.18],[-0.34,0.76,-0.2],[-0.69,0.68,-0.14]],0.078,venous);
  const superiorCava=vessel([[-0.44,0.45,-0.06],[-0.53,0.89,-0.01],[-0.5,1.07,0.09]],0.10,venous);
  const inferiorCava=vessel([[-0.43,0.41,-0.1],[-0.51,0.18,-0.29],[-0.56,-0.18,-0.35]],0.087,venous);
  const pulmonaryVeins=[];
  for(const side of [-1,1])for(const y of [0.43,0.63]){
    pulmonaryVeins.push(vessel([[0.21,y,-0.25],[side*0.43,y,-0.34],[side*0.7,y+0.03,-0.33]],0.053,arterial));
  }

  // Taper branches into the surface and batch them together. Angular paths
  // continue around the posterior surface without projecting through the wall.
  const coronaryMat=KIT.wet(0xd04f39,{rough:0.41,clear:0.28,seed:17});
  const fatMat=KIT.wet(0xe2ae6b,{rough:0.57,clear:0.2,seed:19});
  const fat=new THREE.InstancedMesh(new THREE.SphereGeometry(1,9,6),fatMat,300);
  const jig=new THREE.Object3D();
  let fatCount=0;
  const beds=new Map();
  function trace(path,r,mat,lobules=0,embedRoot=false){
    const points=path.map(([a,y],i)=>wall(a,y,r*(0.45-0.67*i/path.length)));
    if(embedRoot)points.unshift(new THREE.Vector3(-0.09,0.5,0.14));
    const curve=new THREE.CatmullRomCurve3(points);
    const steps=Math.max(10,points.length*3),sides=7;
    const tube=new THREE.TubeGeometry(curve,steps,r,sides,false);
    if(!beds.has(mat))beds.set(mat,{verts:[],indices:[],uvs:[]});
    const {verts,indices,uvs}=beds.get(mat),offset=verts.length/3;
    const point=new THREE.Vector3(),p=tube.attributes.position;
    for(let i=0;i<=steps;i++){
      const t=i/steps,center=curve.getPointAt(t);
      for(let k=0;k<=sides;k++){
        point.fromBufferAttribute(p,i*(sides+1)+k).lerp(center,0.89*Math.pow(t,1.5));
        verts.push(point.x,point.y,point.z);uvs.push(t,k/sides);
      }
    }
    for(const id of tube.index.array)indices.push(offset+id);
    tube.dispose();
    for(let k=0;k<lobules;k++){
      const t=k/lobules,seed=fatCount+18;
      jig.position.copy(curve.getPointAt(t));
      const normal=new THREE.Vector3(jig.position.x,jig.position.y*0.55,jig.position.z).normalize();
      const lateral=curve.getTangentAt(t).cross(normal);
      jig.position.addScaledVector(lateral,(k%2?1:-1)*(0.011+0.044*KIT.hash(seed)));
      jig.position.addScaledVector(normal,-0.021);
      const size=0.019+KIT.hash(seed+9)*0.021;
      jig.scale.set(size,size*1.17,size*0.78);jig.rotation.set(0.35,k,seed*0.7);jig.updateMatrix();
      fat.setMatrixAt(fatCount,jig.matrix);fat.setColorAt(fatCount,new THREE.Color().setScalar(0.67+KIT.hash(seed+7)*0.4));fatCount++;
    }
    return curve;
  }
  let coroMain;
  for(const side of [0,Math.PI]){
    const path=Array.from({length:24},(_,k)=>{
      const y=0.44-1.265*k/23;
      return [side+0.23-0.47*y+0.037*Math.sin(k*0.85),y];
    });
    const main=trace(path,0.024,coronaryMat,64,true);
    if(!side)coroMain=main;
    trace(path.map(([a,y],i)=>[a-0.08+0.014*Math.cos(i),y]),0.019,venous,0,true);
    for(let k=0;k<9;k++){
      const [a,y]=path[3+2*k],sign=k%2?1:-1;
      function sprig(t){return [a+sign*(t+0.04*Math.sin(9*t)), y-(0.25*t+0.04*Math.sin(4*t))*(1-k*0.05)];}
      const twig=Array.from({length:10},(_,j)=>sprig(j*0.124));
      trace(twig,0.011-k*0.0006,coronaryMat);
      for(let f=0;f<2;f++){
        const [b,h]=twig[2+3*f];
        trace(Array.from({length:6},(_,j)=>[b+sign*j*0.067,h-(f?-1:1)*j*0.023+0.009*Math.sin(j)]),0.004,coronaryMat);
      }
    }
  }
  for(const s of [-1,1]){
    const path=Array.from({length:32},(_,i)=>{
      const a=i*0.1*s;return [a,0.345-0.11*Math.sin(a)**2+0.014*Math.sin(7*a)];
    });
    trace(path,0.021,coronaryMat,73);
    for(let k=0;k<5;k++){
      const [a,y]=path[6+5*k];
      trace(Array.from({length:12},(_,j)=>[a+s*0.06*Math.sin(j*0.65)+0.035*j,y-j*(0.063-0.004*k)]),0.011,k%2?venous:coronaryMat);
    }
  }
  fat.count=fatCount;heart.add(fat);
  for(const [mat,{verts,indices,uvs}] of beds){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
    heart.add(new THREE.Mesh(geo,mat));
  }
  const valveAnchor=new THREE.Vector3(0,0.55,0.10);
  const ventricleAnchor=wall(0.74,-0.22);
  heart.rotation.set(0.20,-0.11,-0.08);
  heart.position.y=-0.13;

  root.userData.structure={representation:'illustrative external human heart; internal valves not exposed',greatVesselsConnected:true,coronariesSurfaceProjected:true};
  const HS=meta.hotspots||{},hotspots=[
    {id:'organ-atrium',get:v=>ra.getWorldPosition(v),meta:HS.atrium},
    {id:'organ-ventricle',get:v=>v.copy(ventricleAnchor).applyMatrix4(heart.matrixWorld),meta:HS.ventricle},
    {id:'organ-valve',get:v=>v.copy(valveAnchor).applyMatrix4(heart.matrixWorld),meta:HS.valve},
    {id:'organ-coronary',get:v=>v.copy(coroMain.getPoint(0.55)).applyMatrix4(heart.matrixWorld),meta:HS.coronary},
    {id:'organ-left-atrium',get:v=>la.getWorldPosition(v),meta:HS.leftAtrium},
    {id:'organ-auricle',get:v=>appendage.getWorldPosition(v),meta:HS.auricle},
    {id:'organ-aorta',get:v=>v.copy(aorta.getPoint(0.42)).applyMatrix4(heart.matrixWorld),meta:HS.aorta},
    {id:'organ-pulmonary',get:v=>v.copy(pulmonary.getPoint(0.35)).applyMatrix4(heart.matrixWorld),meta:HS.pulmonary},
    {id:'organ-svc',get:v=>v.copy(superiorCava.getPoint(0.7)).applyMatrix4(heart.matrixWorld),meta:HS.superiorCava},
    {id:'organ-ivc',get:v=>v.copy(inferiorCava.getPoint(0.7)).applyMatrix4(heart.matrixWorld),meta:HS.inferiorCava},
    {id:'organ-pulmonary-veins',get:v=>v.copy(pulmonaryVeins[3].getPoint(0.7)).applyMatrix4(heart.matrixWorld),meta:HS.pulmonaryVeins},
  ].filter(h=>h.meta);
  let clock=0;
  function update(dt){clock+=dt;heart.rotation.y=-0.11+Math.sin(clock*0.09)*0.22;const t=(clock*1.05)%1,sq=t<0.16?Math.sin(t/0.16*Math.PI):0;heart.scale.set(1-sq*0.025,1-sq*0.014,1-sq*0.025).multiplyScalar(1.18);}
  return {root,update,hotspots,dispose:()=>KIT.dispose(root)};
});


UNI.register('tissue', ({ THREE, KIT, meta }) => {
  const root=KIT.group(),sheet=KIT.group();root.add(sheet);
  const cellMat=KIT.wet(0xcd7868,{rough:0.55,clear:0.20,bump:0.006,seed:23});
  cellMat.vertexColors=true;
  cellMat.map=cellMat.bumpMap=BODY_grain(THREE,KIT);
  const discMat=KIT.surface(0x633136,{rough:0.66});
  const nucMat=KIT.wet(0x6a3a53,{rough:0.57,clear:0.17,seed:23});
  const cells=[],ROWS=4,COLS=5;
  const bounds=Array.from({length:ROWS},(_,row)=>Array.from({length:COLS+1},(_,j)=>
    (j-2.5)*0.535+0.063*Math.sin(j*4.1+row*1.6)));
  // Each cell's two ends share the neighbour's boundary. Vary the pitch of
  // a strand continuously instead of assembling rows of independent cylinders.
  function centre(row,x){
    return new THREE.Vector3(x,(row-1.5)*0.278+0.05*Math.sin(x*3+row*0.74),
      0.045*Math.sin(x*3+row*1.3));
  }
  function edge(row,j,a){
    return bounds[row][j]+0.011*Math.sin(7*a+row+2*j)+0.007*Math.cos(4*a+j);
  }
  function wallPoint(row,x,a){
    const r=0.112+0.012*Math.sin(x*12+row)+0.004*Math.cos(5*a+x*3);
    const v=centre(row,x);
    v.y+=Math.sin(a)*r;v.z+=Math.cos(a)*r*0.89;
    return v;
  }
  function path(points,r,mat,closed=false){
    const c=new THREE.CatmullRomCurve3(points,closed);
    sheet.add(new THREE.Mesh(new THREE.TubeGeometry(c,closed?48:20,r,6,closed),mat));
  }
  for(let row=0;row<ROWS;row++)for(let j=0;j<COLS;j++){
    const left=bounds[row][j],right=bounds[row][j+1],x=0.5*(left+right);
    const mid=centre(row,x),g=KIT.group(mid.x,mid.y,mid.z);sheet.add(g);
    const geo=new THREE.CylinderGeometry(1,1,1,32,68,false);
    const p=geo.attributes.position,uv=geo.attributes.uv,col=[];
    for(let i=0;i<p.count;i++){
      const a=-Math.atan2(p.getX(i),p.getZ(i)),t=0.5+p.getY(i);
      const s=KIT.lerp(edge(row,j,a),edge(row,j+1,a),t);
      const v=Math.hypot(p.getX(i),p.getZ(i))<0.5?centre(row,s):wallPoint(row,s,a);
      v.sub(mid);p.setXYZ(i,v.x,v.y,v.z);
      const wave=KIT.TAU*(t*15+0.13*Math.sin(a*3+row+3*t));
      const band=0.8+0.18*Math.sin(wave)+0.08*Math.cos(wave*2);
      const shade=band*(0.92+0.08*Math.sin(a*11+2*t)+0.07*KIT.hash(i))*(0.78+0.22*Math.sin(Math.PI*t));
      col.push(shade,shade*0.95,shade);
      uv.setXY(i,t,uv.getX(i));
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo,cellMat));
    const nucleus=KIT.sphere(1,20,nucMat);
    nucleus.scale.set(0.076,0.034,0.027);
    const a=0.2*Math.sin(2*row+j),nx=x+0.026*Math.cos(j+row);
    nucleus.position.copy(wallPoint(row,nx,a)).sub(mid);nucleus.position.z-=0.008;
    nucleus.rotation.z=0.14*Math.cos(nx*3+row*0.74);g.add(nucleus);
    const ring=Array.from({length:48},(_,k)=>{
      const a=KIT.TAU*k/48;return wallPoint(row,edge(row,j+1,a),a);
    });
    path(ring,0.0057,discMat,true);
    cells.push({g,x,row,nucleus,disc:ring[0]});
  }
  let branches=0;const branchAnchors=[];
  for(let row=0;row<ROWS-1;row++)for(let j=0;j<COLS-1;j++){
    const a=cells[row*COLS+j],b=cells[(row+1)*COLS+j+1];
    const start=centre(row,a.x+0.083),end=centre(row+1,b.x-0.105);
    const mid=start.clone().lerp(end,0.5);mid.x+=0.062*Math.sin(row*4+j);mid.z+=0.025;
    const curve=new THREE.CatmullRomCurve3([start,mid,end]);
    const geo=new THREE.TubeGeometry(curve,42,0.078,16,false),pos=geo.attributes.position,colors=[];
    for(let i=0;i<pos.count;i++){
      const t=geo.attributes.uv.getX(i),v=curve.getPointAt(t);
      const q=new THREE.Vector3().fromBufferAttribute(pos,i).lerp(v,0.18*Math.sin(t*Math.PI));
      pos.setXYZ(i,q.x,q.y,q.z);
      const band=0.63+0.12*Math.sin(t*KIT.TAU*10);
      colors.push(band,band,band);
    }
    geo.computeVertexNormals();geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    sheet.add(new THREE.Mesh(geo,cellMat));branches++;
    mid.z+=0.064;branchAnchors.push(mid);
  }
  const capCurve=new THREE.CatmullRomCurve3([
    [-1.4,-0.52,0.16],[-1.11,-0.26,0.15],[-0.68,-0.23,0.17],[-0.33,-0.08,0.19],
    [-0.08,0.08,0.18],[0.44,0.12,0.17],[0.78,0.28,0.17],[1.23,0.35,0.19],[1.39,0.49,0.18]
  ].map(p=>new THREE.Vector3(...p)));
  const capillary=new THREE.Mesh(new THREE.TubeGeometry(capCurve,96,0.055,16,false),
    KIT.glassy(0xe09c8f,{opacity:0.2,glow:0}));
  capillary.renderOrder=1;sheet.add(capillary);

  // Biconcave erythrocyte: radial depression on both faces, not a flattened ball.
  const rbcGeo=new THREE.SphereGeometry(0.041,24,16),rp=rbcGeo.attributes.position;
  for(let i=0;i<rp.count;i++){const x=rp.getX(i),z=rp.getZ(i),r=Math.hypot(x,z)/0.041;rp.setY(i,Math.sign(rp.getY(i))*0.014*Math.sqrt(Math.max(0,1-r*r))*(0.35+1.8*r*r));}rbcGeo.computeVertexNormals();
  const rbcMat=KIT.wet(0xb5363a,{rough:0.67,clear:0.15,seed:31}),rbcs=[];
  for(let i=0;i<10;i++){const m=new THREE.Mesh(rbcGeo,rbcMat);sheet.add(m);rbcs.push(m);}
  root.userData.structure={representation:'illustrative cardiac tissue; surface nuclei are teaching cutaways',cardiomyocytes:20,branches,discs:20,biconcaveRedCells:10};
  const HS=meta.hotspots||{},hotspots=[
    {id:'tis-cardio',get:v=>cells[7].g.getWorldPosition(v),meta:HS.cardiomyocyte},
    {id:'tis-disc',get:v=>v.copy(cells[7].disc).applyMatrix4(sheet.matrixWorld),meta:HS.disc},
    {id:'tis-cap',get:v=>v.copy(capCurve.getPoint(0.65)).applyMatrix4(sheet.matrixWorld),meta:HS.capillary},
    {id:'tis-nucleus',get:v=>cells[8].nucleus.getWorldPosition(v),meta:HS.nucleus},
    {id:'tis-striation',get:v=>v.set(-0.14,0,0.1).applyMatrix4(cells[12].g.matrixWorld),meta:HS.striation},
    {id:'tis-branch',get:v=>v.copy(branchAnchors[5]).applyMatrix4(sheet.matrixWorld),meta:HS.branch},
    {id:'tis-rbc',get:v=>rbcs[6].getWorldPosition(v),meta:HS.erythrocyte},
  ].filter(h=>h.meta);
  let clock=0;const rbcPoint=new THREE.Vector3(),rbcTangent=new THREE.Vector3(),normal=new THREE.Vector3(0,1,0);
  function update(dt){
    clock+=dt;sheet.rotation.y=Math.sin(clock*0.09)*0.15;sheet.rotation.x=-0.11;sheet.rotation.z=0.22;
    const t=(clock*1.05)%1,sq=t<0.16?Math.sin(t/0.16*Math.PI):0;sheet.scale.set(1-sq*0.025,1+sq*0.012,1);
    for(let i=0;i<rbcs.length;i++){const u=(clock*0.11+i/rbcs.length)%1;capCurve.getPoint(u,rbcPoint);capCurve.getTangent(u,rbcTangent);rbcs[i].position.copy(rbcPoint);rbcTangent.z+=0.5+0.25*Math.sin(clock*1.7+i);rbcTangent.normalize();rbcs[i].quaternion.setFromUnitVectors(normal,rbcTangent);}
  }
  return {root,update,hotspots,dispose:()=>KIT.dispose(root)};
});
