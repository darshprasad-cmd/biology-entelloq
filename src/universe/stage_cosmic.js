/*
 * stage_cosmic.js — the five largest scales: UNIVERSE → EARTH → BIOME →
 * ECOSYSTEM → ORGANISM.
 *
 * The top two scales are built on REAL public-domain photography (see
 * _textures.js): the universe is the Hubble eXtreme Deep Field — every smudge in
 * it is an actual galaxy — and Earth is the NASA Blue Marble wrapped on a true 3D
 * sphere, with the Earth-at-Night city lights glowing on its dark side. Below the
 * biome, photographs stop being the honest medium and the scenes are modelled in
 * 3D instead, which is what scientific visualisation does.
 */

UNI.register('universe', ({ THREE, KIT, meta }) => {
  const root = KIT.group();
  // alphaMap reads the green channel, not a sprite's alpha: an opaque grayscale
  // mask is required to feather the photograph without hard rectangular edges.
  const maskCanvas=document.createElement('canvas');maskCanvas.width=maskCanvas.height=128;
  const maskContext=maskCanvas.getContext('2d'),gradient=maskContext.createRadialGradient(64,64,4,64,64,64);
  gradient.addColorStop(0,'#ffffff');gradient.addColorStop(0.53,'#fafafa');gradient.addColorStop(1,'#000000');
  maskContext.fillStyle=gradient;maskContext.fillRect(0,0,128,128);
  const nebulaMask=new THREE.CanvasTexture(maskCanvas);

  // ── the sky IS the real deep field. A large inward-facing sphere puts the
  //    camera inside the actual Hubble XDF rather than in front of a picture.
  const skyMat = KIT.track(new THREE.MeshBasicMaterial({
    map: texLoad(THREE, 'deepField'), side: THREE.BackSide,
    transparent: true, opacity: 0.1, depthWrite: false,
  }));
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5.2, 48, 32), skyMat);
  root.add(sky);

  // a second, counter-rotating copy adds real parallax depth to the field
  const sky2Mat = KIT.track(new THREE.MeshBasicMaterial({
    map: texLoad(THREE, 'deepField'), side: THREE.BackSide, transparent: true,
    opacity: 0.03, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  const sky2 = new THREE.Mesh(new THREE.SphereGeometry(3.6, 32, 24), sky2Mat);
  sky2.rotation.set(1.1, 2.2, 0.4); root.add(sky2);

  // A Hubble spiral photograph, not an exterior photograph of our Milky Way.
  const galMat = KIT.track(new THREE.MeshBasicMaterial({
    map: texLoad(THREE, 'galaxy'), alphaMap: nebulaMask, transparent: true, opacity: 0.89,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const milky = new THREE.Mesh(new THREE.PlaneGeometry(4.55, 3.96), galMat);
  milky.material.side = THREE.DoubleSide;
  milky.material.forceSinglePass = true;
  root.add(milky);
  // Keep the photographed nucleus: an added opaque glow sphere erased its detail.

  // ── a real nebula (Carina pillars), off to one side and slowly drifting
  const nebMat = KIT.track(new THREE.MeshBasicMaterial({
    map: texLoad(THREE, 'nebula'), alphaMap: nebulaMask, transparent: true, opacity: 0.22,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const neb = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.4), nebMat);
  neb.position.set(-2.1, 1.2, -2.4); neb.rotation.z = 0.5; root.add(neb);
  const neb2 = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.9), nebMat.clone());
  KIT.track(neb2.material); neb2.material.userData.baseOpacity = 0.12;
  neb2.position.set(2.4, -1.4, -2.0); neb2.rotation.z = -1.1; root.add(neb2);

  // An inclined population of stars gives the Hubble composition real depth
  // during 3D inspection. The distribution is illustrative, not a star catalogue.
  const disk = KIT.group();
  disk.rotation.order = 'ZXY';
  disk.rotation.set(1.07, 0, .27);
  root.add(disk);
  const palette = [0xffffff, 0xb1d7ff, 0xffdfa9, 0xffb999].map(c => new THREE.Color(c));
  function cluster(count, size, opacity, foreground) {
    const xyz = new Float32Array(count * 3), rgb = new Float32Array(count * 3);
    const rand = i => KIT.hash(i + count);
    for (let i = 0; i < count; i++) {
      const k = 8*i, t = rand(k), angle = rand(k+1) * KIT.TAU;
      if (foreground) {
        const y = 2*t-1, r = 1.8 + rand(k+2) * 2.2, w = r * Math.sqrt(1 - y*y);
        xyz.set([Math.cos(angle)*w, y*r, Math.sin(angle)*w], 3*i);
      } else {
        const r = 1.56 * Math.pow(t,1.32);
        const scatter = (rand(k+3)+rand(k+4)-1) * (1.35 - .77*r);
        const theta = rand(k+5)<.36 ? angle : (i%3)*KIT.TAU/3 + 4.2*Math.log(1+.98*r) + scatter;
        const height = (rand(k+1)+rand(k+2)-1) * (.065 + .18*Math.exp(-r*6));
        xyz.set([r*Math.cos(theta), r*Math.sin(theta), height], 3*i);
      }
      const color = palette[!foreground && t < .34 ? 2 : Math.floor(rand(k+6)*4)];
      const brightness = (.19 + .81 * rand(k+7)) * (foreground ? 1 : 1 - t*t);
      rgb.set([color.r * brightness, color.g * brightness, color.b * brightness], 3*i);
    }
    const points = KIT.points(xyz, 0xffffff, size, { opacity });
    points.geometry.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    points.material.vertexColors = true;
    (foreground ? root : disk).add(points);
    return points;
  }
  cluster(15500,.014,.39,false);
  cluster(1200,.037,.23,false);
  const stars = cluster(3100,.017,.68,true);
  cluster(210,.051,.7,true);

  const HS = meta.hotspots || {};
  const hotspots = [
    { id: 'uni-milkyway', get: (v) => milky.getWorldPosition(v), meta: HS.milkyway },
    { id: 'uni-elements', get: (v) => neb.getWorldPosition(v), meta: HS.elements },
  ].filter((h) => h.meta);

  function update(dt, d, camera) {
    disk.rotation.z += dt * .009;
    milky.rotation.z += dt * .009;
    neb.quaternion.copy(camera.quaternion); neb2.quaternion.copy(camera.quaternion);
    sky.rotation.y += dt * 0.004; sky2.rotation.y -= dt * 0.010;
    stars.rotation.y += dt * 0.006;
  }
  return { root, update, hotspots, dispose() {
    nebulaMask.dispose();
    for (const m of [skyMat, sky2Mat, galMat, nebMat]) m.map.dispose();
    KIT.dispose(root);
  }};
});


// Seamless longitudinal value noise. Build once per globe, independent of frame rate.
// Bands of wispy cloud and denser knots share a warped flow field, with a second
// sample displaced towards the sun for shadows. This is illustrative weather.
function cosmicWeather(THREE, KIT) {
  const width = 1024, height = 512;
  const weather = new Uint8Array(width * height);
  const field = Float32Array.from({ length: 65536 }, (_, i) => KIT.hash(i + 361));
  function noise(u, v, period) {
    const x = u * period, y = v * period, ix = Math.floor(x), iy = Math.floor(y);
    const a = ix & (period - 1), b = (ix + 1) & (period - 1);
    const row = (iy * 257) & 65535, next = (row + 257) & 65535;
    const dx = x - ix, dy = y - iy;
    const t = dx * dx * (3 - 2 * dx), f = dy * dy * (3 - 2 * dy);
    const lo = field[(row+a)&65535] * (1-t) + field[(row+b)&65535] * t;
    const hi = field[(next+a)&65535] * (1-t) + field[(next+b)&65535] * t;
    return lo + (hi-lo) * f;
  }
  for (let j = 0; j < height; j++) {
    const v = j / height;
    const jet = Math.sin(v * 22) * 0.021, band = Math.cos(28 * v) * 0.026;
    for (let i = 0; i < width; i++) {
      const u = i / width + jet;
      const x = u + 0.04 * noise(u,v,16) + 0.011 * noise(u,v,64);
      const y = v + 0.054 * noise(x+0.4,v,8) + 0.016 * noise(u,v,32) + 0.005 * noise(x,v,128);
      let density = band, weight = 0.27;
      for (let s = 16; s <= 1024; s *= 2) {
        density += (noise(x, y, s) - 0.5) * weight;
        weight *= 0.80;
      }
      weather[j * width + i] = Math.max(0, Math.min(255, (density - 0.031) * 1210));
    }
  }
  const t = new THREE.DataTexture(weather, width, height, THREE.RedFormat);
  t.wrapS = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = t.needsUpdate = true;
  return t;
}

UNI.register('earth', ({ THREE, KIT, meta }) => {
  const root = KIT.group();
  const maps = [texLoad(THREE, 'earthDay'), texLoad(THREE, 'earthNight'), cosmicWeather(THREE, KIT)];
  const uniforms = {
    dayMap: { value: maps[0] }, nightMap: { value: maps[1] },
    cloudMap: { value: maps[2] }, drift: { value: 0 },
    sunlight: { value: new THREE.Vector3(-0.86, 0.46, 0.46).normalize() },
    visibility: { value: 1 }
  };
  const varyings = `
    varying vec3 surfaceNormal, toCamera;
    varying vec2 globeUV;
  `;
  function sphere(radius, outer, shade) {
    const material = KIT.track(new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: !outer,
      side: outer ? THREE.BackSide : THREE.FrontSide,
      blending: outer ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: varyings + `
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          surfaceNormal = normalize(mat3(modelMatrix) * normal);
          toCamera = cameraPosition - world.xyz;
          globeUV = uv;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: varyings + `
        uniform vec3 sunlight;
        uniform sampler2D dayMap, nightMap, cloudMap;
        uniform float drift, visibility;
        void main() {
          vec3 n = normalize(surfaceNormal), v = normalize(toCamera);
          float mu = dot(n, sunlight);
          float face = abs(dot(n, v));
          ${shade}
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 128, 80), material);
    // Keep the relay fade even when automatic scene updates are suspended.
    mesh.onBeforeRender = () => { uniforms.visibility.value = material.opacity; };
    if (outer) mesh.renderOrder = -1;
    root.add(mesh);
    return mesh;
  }
  const earth = sphere(1.35, false, `
    vec3 day = texture2D(dayMap, globeUV).rgb;
    vec3 night = texture2D(nightMap, globeUV).rgb;
    vec2 uvCloud = globeUV - vec2(drift, 0.0);
    float clouds = texture2D(cloudMap, uvCloud).r;
    vec3 tangent = normalize(vec3(n.z, 0.0, -n.x) + vec3(0.00001));
    vec2 offset = vec2(dot(sunlight,tangent),dot(sunlight,cross(n,tangent)));
    float shadow = texture2D(cloudMap, uvCloud + offset * vec2(.0016,.0032)).r;
    float lit = smoothstep(-.09,.15,mu);
    float sun = pow(max(0.0,mu),.68);
    float water = smoothstep(.001,.018,day.b - max(day.g,day.r));
    vec3 base = day * vec3(1.16,1.12,1.05) + water * vec3(.002,.014,.043);
    base *= 1.0 - shadow * .58;
    float specular = pow(max(0.0,dot(reflect(-sunlight,n), v)),42.0) * water;
    base += vec3(.29,.33,.38) * specular;
    base = mix(base, vec3(1.0,.985,.97), clouds * .92);
    vec3 col = base * (vec3(.004,.008,.018) + lit * (.08 + 1.23 * sun));
    col += night * vec3(1.5,.79,.37) * (1.0-lit) * (1.0-.65*clouds);
    float path = pow(1.0 - min(1.0,face), 3.4);
    col += vec3(.07,.32,.77) * path * (.065+.94*lit);
    col += vec3(.009,.027,.075) * lit * (1.0-face);
    gl_FragColor = vec4(col, visibility);
  `);
  earth.rotation.y = -1.2;
  // A single atmospheric layer with continuously varying optical depth.
  sphere(1.414, true, `
    float path = exp(-52.0 * max(0.0, .0885 - face*face));
    float light = .045 + .955 * smoothstep(-.18,.58,mu);
    gl_FragColor = vec4(vec3(.09,.38,.93), visibility * path * light * .8);
  `);
  const field = texLoad(THREE, 'deepField');
  const bgMat = KIT.track(new THREE.MeshBasicMaterial({
    map: field, side: THREE.BackSide, transparent: true, opacity: 0.065, depthWrite: false
  }));
  const sky = new THREE.Mesh(new THREE.SphereGeometry(6, 32, 24), bgMat);
  sky.renderOrder = -2;
  root.add(sky);

  const HS = meta.hotspots || {};
  function anchor(x,y,z) {
    const local = new THREE.Vector3(x,y,z).normalize().multiplyScalar(1.35)
      .applyAxisAngle(new THREE.Vector3(0,1,0), -earth.rotation.y);
    return v => v.copy(local).applyMatrix4(earth.matrixWorld);
  }
  // Keep named surface features attached to the map and hide them behind
  // the globe as it turns. The full catalogue stays available under Subparts.
  function visible(point, camera) {
    return point.dot(camera.position) >= point.lengthSq();
  }
  const hotspots = [
    { id: 'earth-atmo', visible, get: v => v.set(-.76,.98,.61).applyMatrix4(root.matrixWorld), meta: HS.atmosphere },
    { id: 'earth-ocean', visible, get: anchor(-.35,.11,1.3), meta: HS.oceans },
    { id: 'earth-land', visible, get: anchor(.57,.38,1.15), meta: HS.land }
  ].filter(h => h.meta);
  function update(dt) {
    earth.rotation.y += dt * .028;
    uniforms.drift.value = (uniforms.drift.value + dt * .0018) % 1;
  }
  return { root, update, hotspots, dispose() {
    for (const texture of [...maps, field]) texture.dispose();
    KIT.dispose(root);
  }};
});


// Curved broadleaf shared by canopy and understory. No faceted foliage blobs.
function cosmicLeafGeometry(THREE) {
  const p=[], uv=[], indices=[];
  for(let j=0;j<=8;j++) {
    const t=j/8, arch=Math.sin(Math.PI*t), w=arch*(0.043-t*0.013);
    for(let side=-1;side<=1;side++) {
      p.push(side*w+0.005*t*t,(t-0.5)*0.14,arch*(0.016-Math.abs(side)*0.009+0.006*side*t));
      uv.push((side+1)/2,t);
    }
  }
  for(let j=0;j<8;j++) for(let k=0;k<2;k++) { const a=j*3+k; indices.push(a,a+1,a+3,a+1,a+4,a+3); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}

// Leaf veins narrow with the blade because each row maps to its full width.
function cosmicLeafMaterial(THREE, KIT, color) {
  const mat=KIT.surface(color,{rough:0.66,side:THREE.DoubleSide});
  const sheet=document.createElement('canvas');sheet.width=128;sheet.height=256;
  const ctx=sheet.getContext('2d'), wash=ctx.createLinearGradient(0,0,128,0);
  for(const [stop,shade] of [[0,'#beb96c'],[0.42,'#dddbaa'],[0.5,'#ffffc4'],[0.6,'#eceabe'],[1,'#b4bf7c']])wash.addColorStop(stop,shade);
  ctx.fillStyle=wash;ctx.fillRect(0,0,128,256);
  ctx.strokeStyle='#ffffc2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(64,0);ctx.lineTo(64,256);ctx.stroke();
  for(let i=0;i<12;i++)for(const side of [-1,1]){
    const y=36+20*i+side*4;
    ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(64,y);
    ctx.quadraticCurveTo(64+side*48,y-13,64+side*63,y-46);ctx.stroke();
  }
  mat.map=new THREE.CanvasTexture(sheet);
  mat.bumpMap=mat.map;mat.bumpScale=0.001;
  return mat;
}

UNI.register('biome', ({ THREE, KIT, meta }) => {
  const root=KIT.group(), world=KIT.group(0,0.025,0); root.add(world); world.rotation.x=0.39; world.scale.setScalar(0.85);
  const bark=KIT.surface(0x78553a,{rough:0.95}), soil=KIT.surface(0xffffff,{rough:1});
  soil.vertexColors=true;soil.bumpMap=KIT.noiseTex(128,81,5);soil.bumpScale=0.006;
  bark.bumpMap=KIT.noiseTex(128,47,4); bark.bumpScale=0.006;
  // One ridged patch of earth. Tree and frond bases sample the same surface.
  const shore=(x,z)=>Math.hypot((x-0.23)/0.51,(z-0.84)/0.33)+0.11*Math.sin(11*x+7*z);
  const floor=(x,z)=>-0.55+KIT.smoothstep(0.7,1.17,shore(x,z))*
    (0.13+0.04*Math.sin(6*x+2*z)+0.045*Math.sin(8*z-3*x)+0.13*Math.max(0,-z)+0.014*Math.cos(16*x+12*z));
  const groundPoints=[],groundUV=[],groundColors=[],faces=[],segments=96,rings=43;
  for(let j=0;j<=rings+3;j++)for(let i=0;i<segments;i++){
    const a=KIT.TAU*i/segments, radius=(1.52+0.04*Math.sin(9*a)+0.023*Math.sin(23*a))*Math.min(1,j/rings);
    const edge=Math.max(0,j-rings),x=Math.cos(a)*radius*(1-edge*0.028),z=Math.sin(a)*radius*(1-edge*0.028);
    const y=edge?-0.52-edge*0.074+0.023*Math.cos(17*a):floor(x,z);
    groundPoints.push(x,y,z);groundUV.push(x,z);
    const tint=new THREE.Color(edge?0x613e29:0x604a2c);
    if(!edge)tint.lerp(new THREE.Color(0x506b35),KIT.smoothstep(-0.45,0.7,Math.cos(8*x-2*z)*Math.sin(10*z)));
    tint.multiplyScalar((0.7+KIT.hash3(x,z,9)*0.54)*(edge?1-edge*0.23:0.9+0.23*Math.sin(15*x-4*z)));
    groundColors.push(tint.r,tint.g,tint.b);
    const k=j*segments+i,l=j*segments+(i+1)%segments;
    if(j)faces.push(k-segments,l-segments,k,l-segments,l,k);
  }
  const terrain=new THREE.BufferGeometry();
  terrain.setAttribute('position',new THREE.Float32BufferAttribute(groundPoints,3));
  terrain.setAttribute('uv',new THREE.Float32BufferAttribute(groundUV,2));
  terrain.setAttribute('color',new THREE.Float32BufferAttribute(groundColors,3));
  terrain.setIndex(faces);terrain.computeVertexNormals();world.add(new THREE.Mesh(terrain,soil));
  const path=(points,r,mat)=>new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),12,r,5,false),mat);
  const leafTransforms=[], trees=[];
  function leaf(pos,rotation,scale,color,origin) { leafTransforms.push({pos,rotation,scale,color,origin}); }
  for(let i=0;i<30;i++) {
    const theta=i*2.399963, radius=0.4+Math.sqrt(KIT.hash(i+121))*0.95;
    const z=Math.sin(theta)*radius,rawX=Math.cos(theta)*radius;
    const x=shore(rawX,z)<1.18?-0.47+0.2*rawX:rawX;
    const tree=KIT.group(x,floor(x,z)-0.012,z),h=0.54+KIT.hash(i+7)*0.62-0.12*z,lean=(KIT.hash(i+13)-0.5)*0.1;
    tree.add(path([[0,0,0],[lean*0.3,h*0.4,0],[lean*0.77,h*0.76,0]],0.018+KIT.hash(i+19)*0.011,bark));
    for(let k=0;k<5;k++) {
      const a=k*2.399963+i,extent=0.16+KIT.hash(k*31+i+9)*0.13,by=h*(0.53+k*0.055);
      const end=[lean+Math.cos(a)*extent,by+0.20,Math.sin(a)*extent];
      tree.add(path([[lean*by/h,by,0],[end[0]*0.75,by+0.09,end[2]*0.75],end],0.006,bark));
      for(let n=0;n<25;n++) {
        const q=i*500+k*31+n,aa=KIT.hash(q+61)*KIT.TAU,rr=Math.sqrt(KIT.hash(q+83))*0.17;
        const base=tree.position.y+end[1], elevation=0.075-rr*0.56+0.08*(KIT.hash(q+91)-0.5);
        const sun=KIT.clamp((base+elevation-0.24)*0.85+0.15*Math.sin(8*x-5*z)+KIT.hash(q+271)*0.18,0,1);
        leaf([x+end[0]+Math.cos(aa)*rr,base+elevation,z+end[2]+Math.sin(aa)*rr],
          [0.94+KIT.hash(q+151)*0.7,KIT.hash(q+17)*KIT.TAU,KIT.hash(q+191)*KIT.TAU],1.0+KIT.hash(q+211)*0.86,
          new THREE.Color().setHSL(0.32-0.11*sun+KIT.hash(i+231)*0.04,0.49+KIT.hash(q+251)*0.22,0.07+sun*0.24),[x+end[0],base,z+end[2]]);
      }
    }
    for(let k=0;k<4;k++){
      const a=k*1.57+i,dx=Math.cos(a)*0.15,dz=Math.sin(a)*0.15;
      tree.add(path([[0,0.14,0],[dx*0.47,0.035,dz*0.47],[dx,floor(x+dx,z+dz)-tree.position.y-0.01,dz]],0.013,bark));
    }
    world.add(tree);trees.push(tree);
  }
  // Visible understory, root flares and leaf litter complete the forest floor.
  for(let i=0;i<16;i++) {
    const a=i*2.399963,r=0.32+KIT.hash(i+531)*1.05,x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(shore(x,z)<1.13)continue;
    for(let k=0;k<5;k++) {
      const angle=k*KIT.TAU/5+a,end=[x+Math.cos(angle)*0.20,-0.30,z+Math.sin(angle)*0.20];
      const base=floor(x,z);
      end[1]=base+0.105;
      world.add(path([[x,base,z],[x+(end[0]-x)*0.5,base+0.18,z+(end[2]-z)*0.5],end],0.003,bark));
      for(let n=1;n<=6;n++) for(const side of [-1,1]) {
        const t=n/7; leaf([x+(end[0]-x)*t+Math.sin(angle)*side*0.025,base+Math.sin(t*Math.PI)*0.126+0.105*t,z+(end[2]-z)*t-Math.cos(angle)*side*0.025],
          [1.1,0,-angle+side*0.7],0.52,new THREE.Color(0x70a33e));
      }
    }
  }
  for(let i=0;i<210;i++) {
    const a=KIT.hash(i+1231)*KIT.TAU,r=Math.sqrt(KIT.hash(i+1313))*1.45;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(shore(x,z)>1)leaf([x,floor(x,z)+0.005,z],[Math.PI/2,0,a],0.55,new THREE.Color().setHSL(0.08,0.56,0.11+KIT.hash(i+145)*0.19));
  }
  const leaves=new THREE.InstancedMesh(cosmicLeafGeometry(THREE),cosmicLeafMaterial(THREE,KIT,0xffffff),leafTransforms.length);
  const dummy=new THREE.Object3D();
  leafTransforms.forEach((l,i)=>{dummy.position.set(...l.pos);dummy.rotation.set(...l.rotation);dummy.scale.setScalar(l.scale);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);leaves.setColorAt(i,l.color);});
  world.add(leaves);
  const twigs=[];
  for(const l of leafTransforms)if(l.origin){const end=new THREE.Vector3(0,-0.07*l.scale,0).applyEuler(new THREE.Euler(...l.rotation)).add(new THREE.Vector3(...l.pos));twigs.push(...l.origin,...end.toArray());}
  const twigGeo=new THREE.BufferGeometry();twigGeo.setAttribute('position',new THREE.Float32BufferAttribute(twigs,3));
  world.add(new THREE.LineSegments(twigGeo,KIT.track(new THREE.LineBasicMaterial({color:0x4a4932,transparent:true,opacity:0.8}))));
  const pool=KIT.surface(0x286668,{rough:0.19,metal:0.15});
  pool.bumpMap=KIT.noiseTex(128,127,4);pool.bumpScale=0.012;
  // Fine ripples break up the reflection, with dark shallow edges under the bank.
  const pond = new THREE.RingGeometry(0,0.64,88,28), p = pond.attributes.position;
  const tints = [];
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), radius=Math.hypot(x,y);
    const wave=.0017*Math.sin(61*x + 3*Math.sin(18*y)) + .0012*Math.sin(100*y+19*x);
    p.setZ(i, wave);
    const light = .5 + .46*(1 - KIT.smoothstep(.24,.46,radius)) + wave*51;
    tints.push(light*.78,light,light*.93);
  }
  pond.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  pond.computeVertexNormals();
  pool.vertexColors=true;
  const water=new THREE.Mesh(pond,pool);
  water.rotation.x=-Math.PI/2;water.scale.y=0.68;water.position.set(0.23,-0.487,0.84);world.add(water);
  // Broken shoreline with low sedges and damp stones, drawn in two batches.
  const stones=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),KIT.surface(0xc1b6a6),66);
  const reed=new THREE.InstancedMesh(new THREE.ConeGeometry(0.008,0.115,4),KIT.surface(0x7a9c40),132);
  for(let i=0;i<66;i++){
    const a=KIT.hash(i+617)*KIT.TAU,d=0.94+KIT.hash(i+727)*0.23;
    const x=0.23+Math.cos(a)*0.51*d,z=0.84+Math.sin(a)*0.33*d;
    const radius=0.016+KIT.hash(i+342)*0.043;
    dummy.position.set(x,floor(x,z),z);dummy.rotation.set(0,a,0.2);
    dummy.scale.set(radius*1.5,radius*0.72,radius);dummy.updateMatrix();stones.setMatrixAt(i,dummy.matrix);
    stones.setColorAt(i,new THREE.Color().setScalar(0.11+KIT.hash(i+882)*0.26));
    for(let j=0;j<2;j++){
      dummy.position.set(x+0.02*j,floor(x,z)+0.03,z);dummy.rotation.set(0.24,a,0.52-j*0.78);
      dummy.scale.setScalar(0.5+KIT.hash(i+132*j)*0.65);dummy.updateMatrix();reed.setMatrixAt(i*2+j,dummy.matrix);
    }
  }
  world.add(stones,reed);
  root.userData.structure={representation:'illustrative forest diorama',trees:30,individualLeaves:leafTransforms.length,rooted:true};
  const canopyDistance=({pos:[x,y,z]})=>(x+0.55)**2+(y-0.77)**2+(z-0.15)**2;
  const canopy=leafTransforms.reduce((a,b)=>b.origin&&canopyDistance(b)<canopyDistance(a)?b:a);
  const HS=meta.hotspots||{};
  const hotspots=[
    {id:'biome-canopy',get:v=>v.set(...canopy.pos).applyMatrix4(world.matrixWorld),meta:HS.canopy},
    {id:'biome-soil',get:v=>v.set(-0.75,floor(-0.75,0.95),0.95).applyMatrix4(world.matrixWorld),meta:HS.soil},
    {id:'biome-water',get:v=>water.getWorldPosition(v),meta:HS.water},
    {id:'biome-roots',get:v=>v.set(0,0.06,0).applyMatrix4(trees[0].matrixWorld),meta:HS.roots},
    {id:'biome-understory',get:v=>v.set(...leafTransforms[30*5*25+6].pos).applyMatrix4(world.matrixWorld),meta:HS.understory},
    {id:'biome-litter',get:v=>{const leaf=leafTransforms[leafTransforms.length-1];v.set(...leaf.pos).applyMatrix4(world.matrixWorld);},meta:HS.litter},
  ].filter(h=>h.meta);
  let clock=0;
  function update(dt){clock+=dt;world.rotation.y=Math.sin(clock*0.06)*0.12;}
  return {root,update,hotspots,dispose() { leaves.material.map.dispose(); KIT.dispose(root); }};
});


UNI.register('ecosystem', ({ THREE, KIT, meta }) => {
  const root=KIT.group(), spin=KIT.group();root.add(spin);
  const NODES=[
    {id:'producer',pos:[-0.1,-0.83,0]}, {id:'herbivore',pos:[-1.08,0.15,0.05]},
    {id:'predator',pos:[0.53,0.91,0]}, {id:'decomposer',pos:[1.0,-0.57,0.06]},
  ], nodeObjs={};
  const branch=(g,points,r,mat)=>{const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const m=new THREE.Mesh(new THREE.TubeGeometry(curve,16,r,6,false),mat);g.add(m);return m;};
  const brown=KIT.surface(0x544034,{rough:0.92}),green=KIT.surface(0x64834a,{rough:0.84}),dark=KIT.surface(0x403c30,{rough:0.74});
  const ball=(g,pos,scale,mat)=>{const m=KIT.sphere(1,20,mat);m.position.set(...pos);m.scale.set(...scale);g.add(m);return m;};
  NODES.forEach(n=>{const g=KIT.group(...n.pos);spin.add(g);nodeObjs[n.id]=g;});
  const plant=nodeObjs.producer;
  branch(plant,[[0,-0.32,0],[-0.03,0,0],[0.03,0.38,0]],0.016,green);
  const leafGeo=cosmicLeafGeometry(THREE),leafMat=cosmicLeafMaterial(THREE,KIT,0x82bd55);
  for(let i=0;i<7;i++){
    const side=i%2?-1:1,y=-0.2+i*0.075;
    branch(plant,[[0,y,0],[side*0.09,y+0.06,0],[side*0.19,y+0.1,0]],0.006,green);
    const l=new THREE.Mesh(leafGeo,leafMat),size=1-0.3*Math.abs(3-i)/3;
    l.scale.set(2.3*size,2.7*size,3);l.rotation.set(-0.16+i*0.06,side*0.3,-side*(1.36-i*0.13));
    const base=new THREE.Vector3(0,-0.07*l.scale.y,0).applyEuler(l.rotation);
    l.position.set(side*0.19,y+0.10,0).sub(base);plant.add(l);
  }
  // A connected larva: six thoracic legs and five pairs of abdominal prolegs.
  const larva=nodeObjs.herbivore;
  const chitin=KIT.surface(0x221610,{rough:0.34}),gold=KIT.surface(0xecba50,{rough:0.56});
  const cuticle=KIT.surface(0x8dbd45,{rough:0.46});
  cuticle.bumpMap=KIT.noiseTex(64,317,4);cuticle.bumpScale=0.001;
  brown.bumpMap=KIT.noiseTex(128,432,5);brown.bumpScale=0.007;
  for(let i=0;i<12;i++){
    const x=-0.34+i*0.06,y=Math.sin(i*0.34)*0.08;
    const h=0.082-i*0.002;
    ball(larva,[x,y,0],[0.052,h,0.063],i===0?chitin:cuticle);
    if([1,2,3,6,7,8,9,11].includes(i)) for(const s of [-1,1]) branch(larva,[[x,y-0.035,s*0.03],[x+0.008,y-0.085,s*0.07],[x+0.02,y-0.10,s*0.07]],i<4?0.007:0.014,brown);
    if(i>0){
      for(const s of [-1,1]){
        ball(larva,[x,y+0.014,s*0.061],[0.015,0.009,0.004],gold);
        ball(larva,[x,y+0.014,s*0.065],[0.008,0.004,0.003],chitin);
      }
      const stripe=new THREE.Mesh(new THREE.TorusGeometry(0.061,0.004,5,20),dark);
      stripe.rotation.y=Math.PI/2;stripe.scale.y=h/0.063;stripe.position.set(x+0.012,y,0);larva.add(stripe);
    }
  }
  const spider=nodeObjs.predator;
  spider.rotation.z=-0.32;
  const carapace=KIT.surface(0x8b5233,{rough:0.52});
  carapace.bumpMap=KIT.noiseTex(64,117,4);carapace.bumpScale=0.002;
  ball(spider,[0,0.088,0],[0.16,0.205,0.12],carapace);
  ball(spider,[0,-0.155,0.02],[0.104,0.12,0.078],brown);
  for(let i=0;i<6;i++)for(const s of [-1,1]){
    const t=(i-2.5)/3.4,x=0.07*(1-t*t);
    const dot=ball(spider,[s*x,0.088+0.205*t,0.119*Math.sqrt(1-t*t-(x/0.16)**2)],[0.012,0.023,0.009],gold);
    dot.rotation.z=-s*0.64;
  }
  for(let i=0;i<4;i++)for(const s of [-1,1]){
    const y=-0.217+i*0.042,dy=(i-1.5)*0.12;
    const hip=[s*0.052,y,0.02],knee=[s*(0.26-0.045*Math.abs(i-1.5)),y+dy,0.1];
    const bend=[s*0.34,y+dy*1.4,0.022],foot=[s*0.39,y+dy*1.93,-0.047];
    const leg=branch(spider,[hip,knee,bend,foot],0.014,carapace);
    const lp=leg.geometry.attributes.position;
    for(let j=0;j<=16;j++){
      const c=leg.geometry.parameters.path.getPointAt(j/16),f=1.32-j*0.064;
      for(let k=j*7;k<j*7+7;k++)lp.setXYZ(k,c.x+(lp.getX(k)-c.x)*f,c.y+(lp.getY(k)-c.y)*f,c.z+(lp.getZ(k)-c.z)*f);
    }
    leg.geometry.computeVertexNormals();
    ball(spider,knee,[0.017,0.017,0.017],gold);
  }
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)ball(spider,[s*(0.012+0.016*j),-0.241+0.007*j,0.076],[0.009,0.009,0.01],chitin);
    branch(spider,[[s*0.05,-0.22,0.02],[s*0.068,-0.277,0.052],[s*0.042,-0.308,0.074]],0.012,brown);
  }
  const fungi=nodeObjs.decomposer;
  const log=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,0.68,16),brown);log.rotation.z=Math.PI/2;log.position.y=-0.12;fungi.add(log);
  const cream=KIT.surface(0xead6aa,{rough:0.89}),capMat=KIT.surface(0xc47a42,{rough:0.56});
  capMat.bumpMap=KIT.noiseTex(128,17,4);capMat.bumpScale=0.002;
  log.rotation.y=0.22;
  for(let i=0;i<21;i++){
    const angle=KIT.TAU*i/21,ridge=[];
    for(let j=0;j<=6;j++){
      const a=angle+Math.sin(j+i)*0.05,r=0.122+0.006*j,x=-0.33+0.11*j;
      ridge.push([x,Math.cos(a)*r,Math.sin(a)*r]);
    }
    branch(log,ridge.map(([x,y,z])=>[y,-x,z]),0.009,dark);
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*0.12,h=0.15+KIT.hash(i+91)*0.16;
    branch(fungi,[[x,-0.12,0],[x+0.02,h*0.5,0],[x,h,0]],0.018,cream);
    const size=0.6+KIT.hash(i+712)*0.43;
    const crown=KIT.group(x,h,0);crown.rotation.set(-0.29,0,Math.sin(i)*0.19);crown.scale.setScalar(size);fungi.add(crown);
    const cap=new THREE.Mesh(new THREE.SphereGeometry(0.10,32,16,0,KIT.TAU,0,Math.PI/2),capMat);
    KIT.displace(cap.geometry,0.009,20,14+i);cap.scale.y=0.64;crown.add(cap);
    const underside=new THREE.Mesh(new THREE.CircleGeometry(0.099,32),cream);underside.rotation.x=Math.PI/2;crown.add(underside);
    const gills=[];
    for(let j=0;j<30;j++){
      const a=j*KIT.TAU/30;
      gills.push(0,-0.001,0,Math.cos(a)*0.097,-0.002,Math.sin(a)*0.097);
    }
    const radial=new THREE.BufferGeometry();radial.setAttribute('position',new THREE.Float32BufferAttribute(gills,3));
    crown.add(new THREE.LineSegments(radial,KIT.track(new THREE.LineBasicMaterial({color:0x87684f}))));
    for(let k=0;k<7;k++){const a=k*KIT.TAU/7;branch(fungi,[[x,-0.15,0],[x+Math.cos(a)*0.14,-0.23,Math.sin(a)*0.07],[x+Math.cos(a)*0.21,-0.26,Math.sin(a)*0.1]],0.003,cream);}
  }
  // Trophic energy paths and one separately coloured nutrient-return path.
  const edges=[['producer','herbivore'],['herbivore','predator'],['producer','decomposer'],['herbivore','decomposer'],['predator','decomposer'],['decomposer','producer']];
  const flows=[];
  edges.forEach(([a,b],n)=>{
    const pa=nodeObjs[a].position.clone(),pb=nodeObjs[b].position.clone();
    pa.z=pb.z=-0.22;
    const color=n===5?0xe7ae54:0x80bf89;
    const lineMat=KIT.track(new THREE.LineBasicMaterial({color,transparent:true,opacity:0.53}));
    const center=pa.clone().lerp(pb,0.5);
    center.y+=n===5?-0.34:0.12;
    const arc=new THREE.QuadraticBezierCurve3(pa,center,pb);
    spin.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(arc.getPoints(28)),lineMat));
    const dots=KIT.points(new Float32Array(5*3),color,0.048,{opacity:0.88});spin.add(dots);
    flows.push({arc,sample:new THREE.Vector3(),dots,offset:KIT.hash(n+901)});
  });
  const HS=meta.hotspots||{},hotspots=NODES.map(n=>({id:'eco-'+n.id,get:v=>nodeObjs[n.id].getWorldPosition(v),meta:HS[n.id]})).filter(h=>h.meta);
  root.userData.structure={representation:'illustrative food web; organisms not to scale',organisms:['plant','caterpillar','spider','fungi'],energyLinks:5,nutrientLinks:1};
  let clock=0;
  function update(dt){
    clock+=dt;spin.rotation.y=Math.sin(clock*0.05)*0.08;
    for(const f of flows){const p=f.dots.geometry.attributes.position;for(let i=0;i<5;i++){const t=(clock*0.12+f.offset+i/5)%1;f.arc.getPoint(t,f.sample);p.setXYZ(i,f.sample.x,f.sample.y,-0.22);}p.needsUpdate=true;}
  }
  return {root,update,hotspots,dispose() { leafMat.map.dispose(); KIT.dispose(root); }};
});


UNI.register('organism', ({ THREE, KIT, meta }) => {
  const root=KIT.group(),body=KIT.group();root.add(body);
  const bone=KIT.surface(0xe5cba7,{rough:0.76}),nerve=KIT.surface(0xd8c18a,{rough:0.82}),artery=KIT.surface(0xb94132,{rough:0.5}),vein=KIT.surface(0x405782,{rough:0.52});
  bone.bumpMap=KIT.noiseTex(128,417,3);bone.bumpScale=0.0004;
  function part(pos,scale,mat){const m=KIT.sphere(1,20,mat);m.position.set(...pos);m.scale.set(...scale);body.add(m);return m;}
  function tube(points,r,mat,name='',steps=48){const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const m=new THREE.Mesh(new THREE.TubeGeometry(c,steps,r,8,false),mat);m.name=name;m.userData.curve=c;body.add(m);return m;}
  // Vary cross-section along each shaft, with flared ends and a slight bow.
  function sweep(points,radii,mat=bone,steps=18) {
    const m=tube(points,1,mat,'',steps),p=m.geometry.attributes.position;
    for(let i=0;i<=steps;i++){
      const u=i/steps,center=m.userData.curve.getPointAt(u),t=u*(radii.length-1);
      const k=Math.min(radii.length-2,Math.floor(t)),r=THREE.MathUtils.lerp(radii[k],radii[k+1],KIT.smoothstep(0,1,t-k));
      for(let j=i*9;j<i*9+9;j++)p.setXYZ(j,center.x+(p.getX(j)-center.x)*r,center.y+(p.getY(j)-center.y)*r,center.z+(p.getZ(j)-center.z)*r);
    }
    m.geometry.computeVertexNormals();return m;
  }
  function segment(a,b,r1,r2,mat){sweep([a,b],[0.001,r1,r1*0.8,r2*0.8,r2,0.001],mat);}
  // Expose paired longitudinal muscle bundles beside the skeleton. Fibre
  // direction follows the sweep and the pale tendon fades into each end.
  const sheet=document.createElement('canvas');sheet.width=256;sheet.height=256;
  const ctx=sheet.getContext('2d'),bands=ctx.createLinearGradient(0,0,256,0);
  for(const t of [0,0.13,0.24,0.73,0.88,1])bands.addColorStop(t,t===0||t===1?'#f6e7ce':t<0.2||t>0.8?'#c18369':'#943726');
  ctx.fillStyle=bands;ctx.fillRect(0,0,256,256);
  for(let i=0;i<172;i++){
    const y=KIT.hash(i+15)*256;
    ctx.strokeStyle=i%3?'rgba(255,214,188,0.24)':'rgba(73,21,8,0.44)';
    ctx.beginPath();ctx.moveTo(0,y);ctx.quadraticCurveTo(128,y+KIT.hash(i+334)*12-6,256,y);ctx.stroke();
  }
  const muscle=KIT.surface(0xffffff,{rough:0.6});muscle.map=new THREE.CanvasTexture(sheet);muscle.map.colorSpace=THREE.SRGBColorSpace;
  muscle.bumpMap=muscle.map;muscle.bumpScale=0.0006;
  const socket=KIT.surface(0x533d2e,{rough:0.95});
  // Two coherent hemispheres with shallow surface folds and a longitudinal
  // fissure. The folds are illustrative, not patient-specific cortical anatomy.
  const brain=KIT.group(0,1.115,0);brain.name='org-brain';body.add(brain);
  const cortexMat=KIT.surface(0xd58c79,{rough:0.63}),sulcusMat=KIT.surface(0x873f35,{rough:0.82});
  for(const side of [-1,1]){
    const geo=new THREE.SphereGeometry(1,48,40),bp=geo.attributes.position;
    for(let i=0;i<bp.count;i++){
      const x=bp.getX(i),y=bp.getY(i),z=bp.getZ(i);
      const groove=Math.pow(0.5+0.5*Math.sin(y*24+Math.sin(z*17)*1.8+side*x*8),8);
      const d=1-0.055*groove;
      bp.setXYZ(i,x*0.067*d,y*0.127*d,z*0.108*d);
    }
    geo.computeVertexNormals();
    const hemi=new THREE.Mesh(geo,cortexMat);hemi.position.x=side*0.068;hemi.name=side<0?'org-cerebrum-right':'org-cerebrum-left';brain.add(hemi);
    for(let row=0;row<7;row++){
      const pts=[];
      for(let k=0;k<=24;k++){
        const u=-0.75+k/24*1.5,v=-0.70+row*0.23+Math.sin(k/24*Math.PI*2+row)*0.035;
        const z=Math.sqrt(Math.max(0.02,1-u*u-v*v));
        pts.push(new THREE.Vector3(side*0.068+u*0.067,v*0.127,z*0.108));
      }
      brain.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),30,0.0016,4,false),sulcusMat));
    }
  }
  const cerebellum=part([0,1.025,-0.064],[0.085,0.047,0.063],cortexMat);cerebellum.name='org-cerebellum';
  tube([[0,1.025,-0.045],[0,0.96,-0.055],[0,0.89,-0.095]],0.025,nerve,'org-brainstem');
  // Open cranial vault, orbital floors, nasal apertures and dental arches.
  const vault=part([0,1.037,-0.019],[0.147,0.1,0.145],bone);
  const vp=vault.geometry.attributes.position;
  for(let i=0;i<vp.count;i++)vp.setY(i,Math.min(0.36,vp.getY(i)));
  vault.geometry.computeVertexNormals();
  part([0,0.938,0.084],[0.074,0.04,0.055],bone);
  part([0,0.886,0.104],[0.056,0.026,0.036],bone);
  const enamel=KIT.surface(0xf8ead1,{rough:0.47});
  for(const s of [-1,1]){
    const orbit=part([s*0.061,1.002,0.114],[0.047,0.035,0.014],socket);
    orbit.rotation.y=s*0.33;orbit.rotation.z=s*0.16;
    sweep([[0,1.023,0.125],[s*0.052,1.044,0.117],[s*0.103,1.028,0.099],[s*0.116,0.976,0.077],[s*0.069,0.958,0.113],[s*0.023,0.978,0.119],[0,1.024,0.125]],
      [0.023,0.019,0.013,0.017,0.012,0.009,0.016],bone,32);
    sweep([[s*0.017,0.928,0.116],[s*0.062,0.943,0.102],[s*0.105,0.969,0.089],[s*0.123,0.993,0]], [0.013,0.025,0.02,0.012]);
    sweep([[s*0.101,0.995,0.003],[s*0.092,0.914,0.022],[s*0.058,0.888,0.089],[0,0.882,0.119]],
      [0.014,0.024,0.013,0.02]).name='org-mandible';
    part([s*0.012,0.958,0.136],[0.01,0.022,0.007],socket).rotation.z=-s*0.28;
    for(let i=0;i<6;i++){
      const a=(i+0.5)*0.23;
      for(const y of [0.904,0.917])part([s*Math.sin(a)*0.061,y+0.008*i/6,0.079+Math.cos(a)*0.058],[0.0066,0.007,0.009],enamel);
    }
    const shoulder=[s*0.31,0.68,0],elbow=[s*0.50,0.2,0.015],wrist=[s*0.58,-0.20,0.04];
    const hip=[s*0.16,-0.31,0],knee=[s*0.19,-0.78,0.025],ankle=[s*0.19,-1.24,0];
    // Humerus, paired forearm bones and a posterior scapular plate.
    part([s*0.204,0.557,-0.118],[0.103,0.159,0.026],bone).rotation.z=-s*0.44;
    sweep([shoulder,[s*0.398,0.462,0.025],elbow],[0.038,0.026,0.02,0.016,0.021,0.038]);
    sweep([elbow,[s*0.549,0.035,0.022],wrist],[0.024,0.015,0.011,0.012,0.024]);
    sweep([[s*0.47,0.194,0.024],[s*0.51,-0.024,0.018],[s*0.554,-0.20,0.044]],[0.017,0.012,0.01,0.013,0.019]);
    part(shoulder,[0.048,0.045,0.044],bone);
    // Femoral neck, condyles, patella, tibia and fibula.
    sweep([hip,[s*0.221,-0.369,-0.016],[s*0.208,-0.584,0.011],knee],[0.028,0.033,0.023,0.021,0.022,0.027,0.047]);
    sweep([knee,[s*0.18,-0.924,0.026],ankle],[0.049,0.026,0.018,0.017,0.018,0.031]);
    sweep([[s*0.231,-0.805,0.012],[s*0.228,-0.986,-0.021],[s*0.222,-1.25,-0.008]],[0.016,0.009,0.011,0.016]);
    for(const side of [-1,1]){
      part([s*0.19+side*0.028,-0.765,0.022],[0.029,0.036,0.041],bone);
      part([s*0.485+side*0.019,0.198,0.02],[0.025,0.024,0.022],bone);
    }
    part([s*0.19,-0.787,0.067],[0.028,0.032,0.013],bone);
    part(hip,[0.041,0.041,0.041],bone);
    // Selected muscle bellies leave the long bones visible down the centre.
    sweep([[s*0.218,0.697,0.037],[s*0.35,0.667,0.015],[s*0.396,0.48,0.012]],[0.009,0.047,0.077,0.046,0.008],muscle);
    sweep([[s*0.302,0.63,0.027],[s*0.353,0.425,0.042],[s*0.469,0.168,0.037]],[0.01,0.045,0.055,0.031,0.008],muscle);
    sweep([shoulder,[s*0.458,0.432,-0.035],elbow],[0.02,0.044,0.048,0.034,0.009],muscle);
    sweep([elbow,[s*0.576,0.071,0.018],[s*0.602,-0.201,0.038]],[0.012,0.037,0.028,0.009,0.004],muscle);
    sweep([[s*0.226,-0.299,0.023],[s*0.278,-0.49,0.013],[s*0.241,-0.683,0.046],[s*0.19,-0.771,0.077]],[0.016,0.052,0.063,0.052,0.037,0.01],muscle);
    sweep([[s*0.102,-0.369,0.041],[s*0.134,-0.608,0.032],[s*0.19,-0.771,0.077]],[0.012,0.036,0.048,0.052,0.011],muscle);
    sweep([[s*0.165,-0.795,-0.011],[s*0.152,-0.926,-0.061],[s*0.19,-1.284,-0.049]],[0.013,0.057,0.047,0.018,0.009],muscle);
    sweep([[s*0.235,-0.806,0.01],[s*0.252,-0.938,0.03],[s*0.208,-1.25,0.029]],[0.009,0.033,0.029,0.012,0.005],muscle);
    // Carpals, metacarpals and articulated fingers with unequal lengths.
    for(let k=0;k<4;k++){
      const x=0.588+(k-1.5)*0.031,base=0.57+(k-1.5)*0.021;
      const y=-0.331+Math.abs(k-1)*0.008,len=[0.116,0.128,0.117,0.094][k];
      part([s*base,-0.219,0.04],[0.014,0.017,0.016],bone);
      sweep([[s*base,-0.227,0.04],[s*x,y,0.047]],[0.012,0.007,0.011]);
      const digit=t=>[s*(x+(x-0.559)*t*0.35),y-len*t,0.047-0.036*t*t];
      for(const [a,b] of [[0,0.47],[0.47,0.78],[0.78,1]])sweep([digit(a),digit(b)],[0.009-a*0.002,0.006,0.008-a*0.003],bone,6);
    }
    sweep([wrist,[s*0.524,-0.286,0.073],[s*0.483,-0.35,0.041]],[0.011,0.009,0.013,0.008,0.006]);
    part([s*0.19,-1.283,-0.012],[0.041,0.046,0.066],bone);
    for(let k=0;k<5;k++){
      const x=0.14+k*0.026,end=0.222-0.003*k*k;
      part([s*(0.15+k*0.019),-1.289,0.05],[0.016,0.021,0.027],bone);
      sweep([[s*(0.15+k*0.019),-1.289,0.063],[s*x,-1.33,end*0.7]],[0.012,0.008,0.013]);
      sweep([[s*x,-1.33,end*0.7],[s*(x+0.005),-1.344,end]],[0.012,0.008,0.011-k*0.001]);
    }
    // Continuous axial branches down each limb, not radial spokes.
    tube([[0,0.59,0.05],shoulder,[s*0.50,0.20,0.065],[s*0.58,-0.22,0.085]],0.009,artery);
    tube([[0,-0.15,0.03],hip,[s*0.19,-0.78,0.065],[s*0.19,-1.22,0.045]],0.012,artery);
    tube([[s*0.03,0.64,0.04],[s*0.06,0.91,0.04],[s*0.075,1.07,0.04]],0.01,artery);
    tube([[s*0.035,-0.15,-0.015],[s*0.15,-0.32,-0.015],[s*0.165,-0.78,0],[s*0.165,-1.20,0]],0.011,vein);
  }
  for(let i=0;i<24;i++){const y=0.79-i*0.041;part([0,y,-0.105],[0.042,0.017,0.034],bone);}
  tube([[0,0.89,-0.095],[0,0.5,-0.12],[0,-0.16,-0.08]],0.012,nerve);
  const cartilage=KIT.surface(0x83908a,{rough:0.90}),ribAnchors=[];
  for(let i=0;i<12;i++)for(const s of [-1,1]){
    const y=0.68-i*0.042,w=0.206+Math.sin(i/13*Math.PI)*0.073;
      const end=i>9?s*w*0.75:s*(0.048+i*0.006),endY=y-0.066;
    const ribPath=[[s*0.023,y,-0.11],[s*w,y-0.014,-0.065],[s*w,y-0.058,0.066]];
    if(i<10)ribPath.push([s*w*0.76,y-0.084,0.137]);
    ribPath.push([end,endY,0.15]);
    const rib=tube(ribPath,0.010,bone,'org-rib-'+(i+1)+(s<0?'-right':'-left'));
    // Flatten the rib's cross-section about its centreline: a curved band, not
    // a collection of equally round hoses. The final two pairs have free ends.
    const rp=rib.geometry.attributes.position;
    for(let j=0;j<rp.count;j++){const centre=rib.userData.curve.getPointAt(Math.floor(j/9)/48);rp.setY(j,centre.y+(rp.getY(j)-centre.y)*0.84);}
    rib.geometry.computeVertexNormals();
    if(i<7)tube([[end,endY,0.15],[s*0.046,endY+0.008,0.174],[s*0.018,endY+0.017,0.18]],0.007,cartilage,'org-costal-cartilage-'+i+'-'+s);
    else if(i<10)tube([[end,endY,0.15],[s*0.055,endY+0.040,0.166],[s*0.025,0.315,0.18]],0.006,cartilage,'org-costal-arch-'+i+'-'+s);
    if(i===5&&s===1)ribAnchors.push(rib.userData.curve.getPoint(0.67));
  }
  segment([0,0.65,0.18],[0,0.305,0.18],0.023,0.014,bone);
  tube([[-0.28,0.67,0.02],[-0.15,0.72,0.11],[0,0.67,0.17],[0.15,0.72,0.11],[0.28,0.67,0.02]],0.018,bone);
  part([0,-0.245,-0.086],[0.071,0.081,0.031],bone);
  for(const s of [-1,1]){
    // Separate broad iliac wings and the smaller obturator foramina.
    const wing=part([s*0.148,-0.214,-0.052],[0.123,0.119,0.039],bone);
    wing.rotation.set(-0.18,-s*0.38,s*0.64);
    sweep([[s*0.033,-0.193,-0.095],[s*0.192,-0.118,-0.039],[s*0.259,-0.169,0.016],[s*0.16,-0.31,0]],
      [0.019,0.023,0.029,0.024,0.038]);
    sweep([[s*0.144,-0.294,-0.014],[s*0.108,-0.407,0.014],[s*0.05,-0.391,0.085],[0,-0.352,0.117],[s*0.082,-0.316,0.073],[s*0.16,-0.31,0]],
      [0.036,0.029,0.015,0.025,0.018,0.031],bone,34);
  }
  const lungMat=KIT.surface(0xc97c70,{rough:0.65}),fissureMat=KIT.surface(0x85483c,{rough:0.82}),lungs=[];
  lungMat.bumpMap=KIT.noiseTex(128,425,4);lungMat.bumpScale=0.0008;
  for(const s of [-1,1]){
    const geo=new THREE.SphereGeometry(1,40,32),lp=geo.attributes.position;
    for(let i=0;i<lp.count;i++){
      const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i),width=0.118*(0.85-0.18*y);
      // The subject's left lung (viewer right) leaves a cardiac notch medially.
      const notch=s===1&&x<0?Math.exp(-(((y+0.3)/0.4)**2))*0.035*(-x):0;
      lp.setXYZ(i,x*width+notch,y*0.216,z*0.092);
    }
    geo.computeVertexNormals();const lung=new THREE.Mesh(geo,lungMat);lung.position.set(s*0.163,0.445,0.027);lung.name=s<0?'org-lung-right':'org-lung-left';body.add(lung);lungs.push(lung);
    const seam=(coords,name)=>{const pts=coords.map(([x,y])=>{const z=Math.sqrt(Math.max(0.05,1-(x/0.118)**2-(y/0.216)**2))*0.092+0.029;return [s*0.163+x,0.445+y,z];});tube(pts,0.0024,fissureMat,name);};
    seam([[-0.079,-0.13],[-0.03,-0.08],[0.025,-0.005],[0.08,0.065]],'org-oblique-fissure-'+s);
    if(s<0)seam([[-0.091,0.03],[-0.03,0.035],[0.031,0.023],[0.075,0.019]],'org-horizontal-fissure');
  }
  tube([[0,0.81,0.035],[0,0.62,0.035],[-0.12,0.5,0.047]],0.020,cartilage,'org-trachea');tube([[0,0.62,0.035],[0.12,0.5,0.047]],0.016,cartilage,'org-bronchus-left');
  for(let i=0;i<8;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(0.021,0.0024,4,16),bone);ring.rotation.x=Math.PI/2;ring.position.set(0,0.66+i*0.018,0.035);body.add(ring);}
  const heart=part([0.075,0.34,0.128],[0.084,0.115,0.075],artery);heart.rotation.z=0.28;heart.name='org-heart';
  const hp=heart.geometry.attributes.position;
  for(let i=0;i<hp.count;i++){
    const y=hp.getY(i),taper=0.93+y*0.28;
    hp.setXYZ(i,hp.getX(i)*taper-y*0.15,y,hp.getZ(i)*taper);
  }
  heart.geometry.computeVertexNormals();
  const aorta=tube([[0.075,0.38,0.10],[0.025,0.57,0.08],[-0.035,0.48,0.06],[-0.025,-0.17,0.03]],0.018,artery,'org-aorta');
  const liver=part([-0.086,0.165,0.025],[0.169,0.074,0.10],KIT.surface(0x883327,{rough:0.47}));liver.rotation.z=-0.12;liver.name='org-liver';
  const gastricMat=KIT.surface(0xd99270,{rough:0.64}),bowelMat=KIT.surface(0xc88c70,{rough:0.65}),colonMat=KIT.surface(0xb97c64,{rough:0.66});
  tube([[0,0.72,-0.035],[0,0.27,-0.025],[0.075,0.17,0.025]],0.013,gastricMat,'org-esophagus');
  // A J-shaped stomach enters a continuous duodenum, a packed series of small
  // bowel folds, then an enclosing colon. This is selected anatomy, not a gut atlas.
  const stomach=sweep([[0.075,0.17,0.025],[0.118,0.148,0.044],[0.143,0.105,0.056],[0.126,0.052,0.069],[0.071,0.033,0.071],[0.032,0.057,0.070]],[0.013,0.042,0.056,0.051,0.032,0.018],gastricMat,64);
  stomach.name='org-stomach';
  tube([[0.032,0.057,0.070],[-0.017,0.046,0.067],[-0.053,0.005,0.063],[-0.015,-0.036,0.061],[0.056,-0.045,0.059]],0.018,bowelMat,'org-duodenum',64);
  const bowelPoints=[[0.056,-0.045,0.059],[0.111,-0.075,0.074],[0.068,-0.108,0.102],
    [0.009,-0.067,0.103],[-0.108,-0.065,0.096],[-0.12,-0.126,0.108],[-0.067,-0.102,0.117],
    [-0.017,-0.137,0.114],[0.039,-0.15,0.1],[0.107,-0.124,0.064],[0.11,-0.202,0.096],
    [0.045,-0.197,0.109],[-0.023,-0.182,0.104],[-0.091,-0.148,0.067],[-0.118,-0.191,0.103],
    [-0.052,-0.205,0.132],[0.005,-0.246,0.117],[0.088,-0.238,0.081],[0.033,-0.202,0.042],
    [-0.052,-0.248,0.059],[-0.145,-0.262,0.058]];
  const intestine=tube(bowelPoints,0.02,bowelMat,'org-small-intestine',220);
  const colon=tube([[-0.145,-0.262,0.058],[-0.17,-0.20,0.06],[-0.173,-0.01,0.05],[-0.14,0.002,0.075],[-0.065,-0.018,0.105],[0.07,-0.013,0.105],[0.169,-0.012,0.067],[0.173,-0.15,0.075],[0.159,-0.257,0.074],[0.07,-0.29,0.077],[0.017,-0.315,0.056],[0.017,-0.365,0.024]],0.023,colonMat,'org-large-intestine',140);
  // Shallow haustral grooves follow the wall; they do not become disconnected beads.
  const cg=colon.geometry.attributes.position;
  for(let j=0;j<cg.count;j++){const row=Math.floor(j/9),c=colon.userData.curve.getPointAt(row/140),r=0.90+0.10*Math.cos(row/140*Math.PI*2*25);cg.setXYZ(j,c.x+(cg.getX(j)-c.x)*r,c.y+(cg.getY(j)-c.y)*r,c.z+(cg.getZ(j)-c.z)*r);}colon.geometry.computeVertexNormals();
  const HS=meta.hotspots||{},hotspots=[
    {id:'org-nervous',get:v=>brain.getWorldPosition(v),meta:HS.nervous},
    {id:'org-circ',get:v=>heart.getWorldPosition(v),meta:HS.circulatory},
    {id:'org-skel',get:v=>v.set(0.2,0.4,0.15).applyMatrix4(body.matrixWorld),meta:HS.skeleton},
    {id:'org-lungs',get:v=>lungs[0].getWorldPosition(v),meta:HS.lungs},
    {id:'org-liver',get:v=>liver.getWorldPosition(v),meta:HS.liver},
    {id:'org-stomach',get:v=>v.copy(stomach.userData.curve.getPoint(0.5)).applyMatrix4(body.matrixWorld),meta:HS.stomach},
    {id:'org-intestine',get:v=>v.copy(intestine.userData.curve.getPoint(0.5)).applyMatrix4(body.matrixWorld),meta:HS.intestine},
    {id:'org-colon',get:v=>v.copy(colon.userData.curve.getPoint(0.55)).applyMatrix4(body.matrixWorld),meta:HS.colon},
    {id:'org-ribcage',get:v=>v.copy(ribAnchors[0]).applyMatrix4(body.matrixWorld),meta:HS.ribcage},
    {id:'org-aorta',get:v=>v.copy(aorta.userData.curve.getPoint(0.38)).applyMatrix4(body.matrixWorld),meta:HS.aorta},
  ].filter(h=>h.meta);
  root.userData.structure={representation:'illustrative human systems, no medical scan',connectedLimbs:4,hands:2,feet:2,ribPairs:12,vertebralMarkers:24,cerebralHemispheres:2,lungLobesIndicated:5,continuousDigestiveTract:true};
  let clock=0;
  function update(dt){clock+=dt;body.rotation.y=Math.sin(clock*0.10)*0.28;const s=1+Math.sin(clock*KIT.TAU)*0.025;heart.scale.set(0.084*s,0.115*s,0.075*s);}
  return {root,update,hotspots,dispose() { muscle.map.dispose(); KIT.dispose(root); }};
});
