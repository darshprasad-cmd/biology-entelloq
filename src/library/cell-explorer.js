/* Cell Structure only. Drawn schematics use arbitrary coordinates and no quantitative solver. */
(function () {
  'use strict';
  const parts = {
    chloroplasts: ['Chloroplasts', '#b3f672', 'Light capture', 'Chlorophyll in thylakoid membranes absorbs light. Many thylakoids form stacks called grana. Unstacked membranes link the stacks.', 'Look for green ovals with stacks of tiny discs.'],
    vacuoles: ['Central vacuole', '#66def7', 'Water storage', 'A membrane called the tonoplast encloses water and dissolved substances. As water enters, the cell contents press against the wall, helping keep the tissue firm.', 'The blue compartment fills much of this cell.'],
    nucleus: ['Nucleus', '#c1a0ff', 'Genetic information', 'The nucleus contains most of the cell’s DNA. Pores in its double membrane let selected molecules pass between it and the cytoplasm.', 'Find the large violet sphere with a darker centre.'],
    mitochondria: ['Mitochondria', '#ffa568', 'Energy transfer', 'Two membranes surround each mitochondrion. Folds of the inner membrane, called cristae, increase the surface available for making ATP.', 'Look for the repeated inward folds inside the orange outline.'],
    'cell-wall': ['Cell wall', '#95df90', 'Support', 'The wall supports the plant cell and helps it resist expansion as water enters. It sits outside the cell membrane.', 'Trace the broad green rim.'],
    'cell-membrane': ['Cell membrane', '#5cf6d5', 'Selective boundary', 'This thin boundary controls what crosses into and out of the cell. In plant cells it lies just inside the wall.', 'Follow the fine aqua line around the cell contents.'],
    ribosomes: ['Ribosomes', '#f3d89b', 'Protein synthesis', 'Ribosomes read messenger RNA and link amino acids to form proteins. Some float freely and others attach to rough ER.', 'Look for clusters of tiny gold dots.'],
    'rough-er': ['Rough ER', '#8eafff', 'Protein processing', 'Ribosomes on the cytoplasmic face of rough ER make proteins for secretion and membranes. The ER membrane continues into the outer nuclear membrane.', 'Find the blue folds dotted with ribosomes.'],
    'smooth-er': ['Smooth ER', '#58cde5', 'Lipid synthesis', 'Smooth ER makes lipids. It shares a membrane network with rough ER but lacks the attached ribosomes.', 'Look for a branching network of blue tubes.'],
    'golgi-apparatus': ['Golgi apparatus', '#ff9dba', 'Sorting and delivery', 'The Golgi apparatus modifies and sorts proteins and lipids. Small vesicles carry them to their destinations.', 'Find a stack of pink sacs with small buds.'],
    nucleolus: ['Nucleolus', '#ed98fa', 'Ribosome assembly', 'Inside the nucleus, the nucleolus brings together ribosomal RNA and proteins to assemble ribosome subunits.', 'Look inside the violet nucleus for a smaller sphere.'],
    peroxisomes: ['Peroxisomes', '#ffd06c', 'Chemical processing', 'Peroxisomes break down certain fatty acids. Catalase helps break down the hydrogen peroxide these reactions can produce.', 'Look for an amber sphere with a bright centre.'],
    cytoskeleton: ['Cytoskeleton', '#88daca', 'Internal framework', 'Protein filaments help the cell hold its shape and provide tracks for moving materials around the cell.', 'Follow the fine curved fibres in the cytoplasm.'],
    lysosomes: ['Lysosomes', '#ff90a1', 'Recycling', 'These compartments use enzymes to break down worn-out cell material. In plants, vacuoles can perform similar jobs.', 'Look for a pink sphere with smaller particles inside.'],
    centrosomes: ['Centrosome', '#f7c57b', 'Organisation', 'The centrosome organises microtubules in many animal cells. Most flowering plant cells organise them without a centrosome.', 'Look for two short, striped cylinders at an angle.']
  };
  const plantOnly = ['chloroplasts','vacuoles','cell-wall'];
  const animalOnly = ['lysosomes','centrosomes'];
  const available = (id,type) => !(type==='plant'?animalOnly:plantOnly).includes(id);
  const questions = {
    plant: [['chloroplasts','Which part captures light energy?'],['vacuoles','Which compartment holds water and helps keep this cell firm?'],['cell-wall','What supports the cell from outside its membrane?'],['mitochondria','Which orange structures use folded membranes to help make ATP?']],
    animal: [['nucleus','Where is most of the cell’s DNA kept?'],['ribosomes','Which structures link amino acids to build proteins?'],['golgi-apparatus','Which stack of sacs sorts proteins for delivery?'],['lysosomes','What helps break down worn-out cell material?']]
  };
  const copies=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
  const group=(x,y,angle,scale,body)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${body}</g>`;
  const oval=(x,y,rx,ry,fill,stroke='none',w=1,opacity=1)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" opacity="${opacity}"/>`;
  const dot=(x,y,r,c,o=1)=>oval(x,y,r,r,c,'none',0,o);
  const line=(d,stroke,w=1,o=1)=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" opacity="${o}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const paint=k=>'url(#cx-'+k+')';
  const gradients={
    wall:['#e0ffb4','#7ed684','#235f4d','#87ca61'],leaf:['#65b597','#207464','#0e4741','#245147'],
    plasma:['#55a9c0','#287697','#163455','#0f314b'],water:['#6fe3ec','#308fbd','#14588c','#133663'],
    green:['#e3ff9e','#8ce455','#29974b','#14604b'],purple:['#efbafe','#b087ed','#7047ba','#362757'],
    plum:['#ffdbfc','#e980eb','#90339e','#43195f'],fire:['#ffe894','#ffa755','#e15b3c','#8c3248'],
    rose:['#ffd4c2','#f981a4','#c83d7d','#782c65'],gold:['#ffffce','#fdd677','#cf843b','#6e3532'],
    shade:['#011820','#06252b','#051f2a','#001521']
  };
  function defs(){
    return '<defs>'+Object.entries(gradients).map(([name,stops])=>
      `<radialGradient id="cx-${name}" cx=".34" cy=".21" r=".84">${stops.map((color,i)=>`<stop offset="${[0,.36,.75,1][i]}" stop-color="${color}"/>`).join('')}</radialGradient>`
    ).join('')+`<pattern id="cx-dust" width="101" height="97" patternUnits="userSpaceOnUse">
      ${copies(68,i=>dot((i*23.67+4.6*Math.cos(i*35))%101,(i*47.23+8*Math.sin(i*9))%97,.55+Math.abs(Math.cos(i*9))*1.6,['#adfff0','#06212b','#92fff4','#04342d'][i%4],.7))}
      ${copies(9,i=>oval((i*29.15)%101,(i*33.5)%97,2.4,2.9,'#508f7c','#86cfd1',.8,.48))}</pattern></defs>`;
  }
  function chloroplast(x,y,angle,s=1){
    // Two envelope membranes, grana and unstacked thylakoid membranes.
    const discs=[[-33,0,4],[-17,-2,6],[0,2,6],[17,-2,5],[33,0,4]].map(([u,v,count])=>
      group(u,v,0,1,copies(count,j=>{
        const w=j*3-(count-1)*1.5;
        return oval(0,w+.9,6.55,2.35,'#123f2d')+oval(0,w,6.55,2.35,'#176a36','#b6ea69',.7);
      }))).join('');
    const bridges='M-34 0L-17 -5 0 -2 17 -5 34 0M-32 4L-17 5 1 7 17 2 31 4';
    return group(x,y,angle,s,oval(1,4,52,26,'#001e21','none',0,.64)+
      oval(0,0,52,26,paint('green'),'#cbfa91',1.6)+oval(0,0,49.3,23.3,'none','#184c2c',1.3)+
      oval(0,0,47,21.4,'none','#cbef75',.7)+line(bridges,'#17583b',2.9)+line(bridges,'#9cdf5d',1.05)+discs+
      oval(14,13.4,7.4,3.2,'#efffb4','#69983b',.6,.71)+line('M-39 -11Q-22 -24 9 -21','#faffd5',1.65,.74));
  }
  function mitochondrion(x,y,angle,s=1){
    const outer='M-46 0C-44 -21 -19 -24 1 -18C21 -11 37 -27 46 -7C56 15 22 23 -2 20C-29 17 -51 20 -46 0Z';
    // Trace the inner membrane continuously, including every fold into the matrix.
    const inner='M-41 1 Q-40 -8 -33 -11 L-31 1 Q-29 6 -27 1 L-28 -14 Q-24 -16 -19 -16 L-17 -5 Q-15 1 -13 -5 L-14 -16 Q-8 -16 -5 -14 L-4 4 Q-2 8 0 3 L0 -13 Q6 -11 11 -12 L10 -3 Q12 2 14 -2 L16 -12 Q22 -13 27 -14 L24 2 Q26 6 29 2 L32 -14 Q42 -14 43 -4 Q45 6 34 11 L35 5 Q34 2 32 5 L29 13 Q24 15 20 15 L21 -1 Q19 -5 17 0 L15 16 Q11 17 6 16 L7 6 Q6 3 4 6 L2 16 Q-4 16 -8 15 L-9 1 Q-11 -4 -13 2 L-12 15 Q-17 14 -21 14 L-22 0 Q-24 -3 -25 0 L-26 14 Q-42 14 -41 1Z';
    return group(x,y,angle,s,`<path d="${outer}" fill="#001823" transform="translate(1 3)" opacity=".72"/><path d="${outer}" fill="${paint('fire')}" stroke="#ffc597" stroke-width="1.6"/><path d="${inner}" fill="#8f352c" fill-opacity=".75" stroke="#833922" stroke-width="2.5" stroke-linejoin="round"/>`+
      line(inner,'#ffdd90',1.55)+copies(9,i=>dot(-35+i*8.5,Math.sin(i*8)*3+6,.95,'#ffe992',.73))+
      line('M-38 -10Q-26 -19 -9 -15','#fff0be',1.7,.8));
  }
  function nucleus(x,y,s){
    const chromatin=copies(12,i=>group(0,0,i*137.5,.62+(i%4)*.103,
      line('M-34 -35Q-13 -49 -9 -36T7 -33T18 -46T26 -32','#522687',3.6,.37)+
      line('M-31 -35Q-9 -48 1 -33T23 -43','#e3b9fd',1,.62)));
    return group(x,y,0,s,dot(1,5,66,'#082737',.62)+oval(0,0,66,65,paint('purple'),'#e0bbff',2)+
      oval(0,0,60,59,'none','#523380',2.1)+chromatin+
      copies(20,i=>group(0,0,i*18+4*Math.sin(i),1,oval(0,-62,3.1,2.8,'#412960','#e1c0fa',1.0)+dot(0,-62,1.0,'#bb95d7')))+
      line('M-45 -24Q-30 -53 6 -51','#f5deff',2,.65));
  }
  function rough(x,y,angle,s){
    return group(x,y,angle,s,copies(4,i=>{
      const d=`M${-13*i} -56Q${-55-12*i} -4 ${-4-13*i} 57`;
      return line(d,'#22385c',12)+line(d,'#6593df',9)+line(d,'#addefc',2)+copies(7,j=>{
        const t=(j+.48)/7;
        const xx=(-13*i)*(1-t)**2+2*t*(1-t)*(-55-12*i)+t*t*(-4-13*i);
        const yy=-56*(1-t)**2-8*t*(1-t)+57*t*t;
        return dot(xx-6,yy,2.3,paint('gold'));
      });
    }));
  }
  function network(plant){
    // Connect the two ER regions to one another and to the outer nuclear envelope.
    const branch=plant?'M98 192C94 173 98 156 133 160C157 162 178 151 192 107M144 161Q148 166 146 173M96 173Q82 131 118 144T170 141M79 189Q85 177 98 181':
      'M211 142C228 120 258 134 279 111Q291 111 305 102M251 126L261 144M170 144Q191 110 221 128T276 123';
    return line(branch,'#224565',9)+line(branch,'#579de1',6)+line(branch,'#a4def6',1.5,.82);
  }
  function bilayer(){
    const head=(x,y,sign)=>group(x,y,0,sign,
      line('M-1 -1L-1 9L-3 13L-2 20M1 -1L2 10L3 15L2 20','#75cca6',1.1)+dot(0,0,2.8,paint('water'))+dot(-1,-1,.85,'#d9fff2'));
    return copies(21,i=>head(i*7-70,-21,1)+head(i*7-70,21,-1))+
      group(-29,0,0,1,oval(-5,0,6,27,paint('purple'),'#eab9ff',.6)+oval(5,0,6,27,paint('purple'),'#eab9ff',.6))+
      group(40,0,-12,1,oval(0,0,9,26,paint('green'),'#beffb9',.7));
  }
  function wallDetail(){
    return copies(8,i=>{
      const path=`M-68 ${-28+8*i}Q-22 ${-16+8*i} 6 ${-25+8*i}T68 ${-22+8*i}`;
      return line(path,'#398566',5.4)+line(path,'#b7db87',2.2);
    })+copies(7,i=>{
      const path=`M${-58+17*i} -31q8 41 16 66`;
      return line(path,'#306a55',5)+line(path,'#c6ed9a',2);
    });
  }
  function smooth(x,y,angle,s){
    return group(x,y,angle,s,[
      'M-41 -20Q-21 -33 -10 -14T15 -12T40 -17','M-43 1Q-31 -14 -16 1T9 1T41 4',
      'M-37 22Q-28 7 -12 18T16 18T36 21','M-24 -22Q-34 -2 -26 13M17 -11Q27 -4 18 15'
    ].map(d=>line(d,'#166992',10)+line(d,'#62c6f8',7)+line(d,'#b5eefc',2,.9)).join(''));
  }
  function golgi(x,y,angle,s){
    return group(x,y,angle,s,copies(5,i=>{
      const j=i*11-27,k=43-Math.abs(i-2)*4,d=`M-${k} ${j}Q0 ${j+23} ${k} ${j-2}`;
      return line(d,'#803660',12)+line(d,'#f47c9e',9)+line(d,'#ffc7c3',3)+dot(i%2?k+10:-k-11,j,4.5,paint('rose'));
    })+dot(54,-21,7,paint('rose'))+dot(-52,12,6,paint('rose')));
  }
  const grains=(x,y)=>group(x,y,0,1,copies(12,i=>{
    const a=2.4*i,r=6.7*Math.sqrt(i+.1);
    return group(Math.cos(a)*r,Math.sin(a)*r*.86,i*41,1,
      oval(0,1,4.1,3.2,paint('gold'),'#5a411c',.6)+oval(0,-2,3.2,1.75,'#ffdd89','#a46724',.45));
  }));
  const peroxide=(x,y)=>oval(x,y,15,15,paint('gold'),'#ffda8c',1.5)+group(x,y,45,1,'<rect x="-6" y="-6" width="12" height="12" rx="2" fill="#ae592e" stroke="#ffe7af" stroke-width="2"/>');

  function diagram(type){
    const plant=type==='plant';
    const title=plant?'Photosynthetic plant cell':'Animal cell';
    const part=(id,x,y,rx,ry,art,angle=0)=>`<g data-organelle="${id}" tabindex="0" role="button" aria-pressed="false" aria-label="Inspect ${parts[id][0]}" data-ring="${[x,y,rx,ry,angle].join(',')}">${art}</g>`;
    const plate=(x,y,w,h,r,fill,stroke,z)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${z}"/>`;
    const grain=`<g opacity=".23" pointer-events="none">${plant?plate(67,62,566,333,50,paint('dust'),'none',0):oval(350,226,279,181,paint('dust'))}</g>`;
    let b='';
    if(plant){
      b+=part('cell-wall',346,31,86,14,
        plate(31,24,638,412,78,'#214636','#84c783',2)+
        plate(31,17,638,412,78,paint('wall'),'#ddf794',2)+
        plate(40,26,620,394,69,'none','#478654',2)+
        plate(47,33,606,380,63,'#163d3b','#c2f394',1.4)+
        copies(10,i=>line(`M${125+i*49} 19v12M${121+i*49} 414v12`,'#316e4c',2,.6)));
      b+=part('cell-membrane',350,50,74,13,plate(55,44,590,358,57,paint('leaf'),'#7efbd1',4)+
        plate(61,50,578,346,51,'none','#123f40',3));
    }else{
      b+=part('cell-membrane',350,31,69,16,
        oval(351,231,312,206,'#11384b','#568da6',2)+
        oval(350,224,312,206,paint('plasma'),'#81edee',5)+
        oval(350,224,303,197,'none','#203e53',5)+
        oval(350,224,298,192,'none','#84dae4',2,.6)+
        copies(72,i=>{const a=i*Math.PI/36;return dot(350+Math.cos(a)*306,224+Math.sin(a)*200,2.6,'#bfffee',.66)}));
    }
    b+=grain;
    const fibres=plant?['M73 151Q166 43 608 79','M83 344Q179 391 575 363','M89 172Q199 51 457 103','M112 306C336 356 629 360 610 113','M226 73Q408 70 583 110']:
      ['M296 340Q97 234 95 155','M304 343Q485 326 611 156','M298 342Q504 193 405 56','M298 342Q480 233 548 112','M298 342Q378 391 570 326','M298 342Q226 376 122 305','M302 341Q161 140 308 46'];
    b+=part('cytoskeleton',plant?280:211,plant?83:345,plant?34:24,16,
      fibres.map(d=>line(d,'#9bded4',2,.65)+line(d,'transparent',10)).join(''));
    b+='<g pointer-events="none">'+network(plant)+'</g>';
    if(plant){
      const pool='M228 119C266 109 280 131 336 116C402 97 496 106 539 122C572 136 554 177 562 205C572 233 559 276 550 302C539 331 475 323 436 324C381 327 363 333 294 335C234 337 193 320 197 287C208 233 193 206 193 169C192 143 203 127 228 119Z';
      b+=part('vacuoles',378,221,190,120,
        `<path d="${pool}" fill="${paint('water')}" stroke="#0a4659" stroke-width="9"/><path d="${pool}" fill="none" stroke="#a0eee7" stroke-width="3"/>`+
        line('M201 176Q198 111 279 124T389 116','#d2fffe',4.3,.52)+
        line('M262 325C342 348 480 301 505 314Q549 315 551 252','#51b7d5',3,.62)+
        copies(36,i=>dot(231+(i*73)%291+13*Math.sin(7.1*i),149+(i*39)%155+8*Math.cos(6.6*i),(i%5)*.53+.4,'#c1feff',.17)));
      b+=part('chloroplasts',535,83,48,23,
        chloroplast(121,95,-32,.79)+chloroplast(535,83,9,.84)+chloroplast(602,189,82,.89)+chloroplast(589,333,-56,.71)+chloroplast(309,368,-3,.86),9);
      b+=part('mitochondria',345,80,43,21,mitochondrion(345,80,-10,.83)+mitochondrion(459,363,10,.85)+mitochondrion(607,268,70,.62),-10);
      b+=part('rough-er',82,223,21,42,rough(104,222,-5,.59),-5);
      b+=part('smooth-er',219,90,42,25,smooth(219,90,-6,.85),-6);
      b+=part('golgi-apparatus',158,339,46,33,golgi(158,339,12,.84),12);
      b+=part('peroxisomes',432,79,21,21,peroxide(432,79));
      b+=part('ribosomes',378,366,28,23,grains(378,366));
    }else{
      b+=part('rough-er',165,201,49,81,rough(206,203,5,1.12),5);
      b+=part('smooth-er',349,98,65,40,smooth(349,98,-6,1.24),-6);
      b+=part('mitochondria',502,133,70,38,mitochondrion(502,133,25,1.26)+mitochondrion(195,317,29,1)+mitochondrion(561,293,-31,.97)+mitochondrion(222,97,-22,.8),25);
      b+=part('golgi-apparatus',481,239,74,54,golgi(481,239,-19,1.23),-19);
      b+=part('ribosomes',571,206,37,29,grains(571,206)+grains(361,356));
      b+=part('peroxisomes',101,251,23,23,peroxide(101,251)+peroxide(393,161));
      b+=part('lysosomes',460,348,34,34,group(460,348,0,1,dot(0,0,26,paint('rose'))+copies(7,i=>dot(Math.cos(i*2)*13,Math.sin(i*2)*13,i%4+2,'#a82657',.7)))+dot(594,243,12,paint('rose')));
      const tube=copies(6,i=>line(`M${-13+i*5} -18v36`,i%2?'#ffdf80':'#d98b43',4.5))+oval(0,-18,15,5,'#8a4629','#ffe593',1.6)+copies(9,i=>group(11*Math.cos(i*2*Math.PI/9),-18+3.7*Math.sin(i*2*Math.PI/9),i*40,1,dot(0,0,1.1,'#fff2ac')+dot(1.35,0,.9,'#e4994a')+dot(-1.35,0,.95,'#edbc6c')));
      b+=part('centrosomes',298,342,45,35,group(283,342,-32,.96,tube)+group(317,337,58,.95,tube));
    }
    const [nx,ny,size]=plant?[146,223,.79]:[293,217,1.26];
    b+=part('nucleus',nx,ny,71*size,71*size,nucleus(nx,ny,size));
    b+=part('nucleolus',nx+10,ny-4,28*size,28*size,group(nx+10,ny-4,0,size,oval(0,0,22,21,paint('plum'),'#e5a2ff',1.5)+copies(32,i=>dot(Math.sin(i*4.3)*Math.sqrt(i)*3.2,Math.cos(i*4.3)*Math.sqrt(i)*3.1,1.1+i%2,'#621154',.33))+dot(-6,-7,5,'#ffdafe',.65)+dot(7,6,3,'#55214f',.5)));
    return `<svg viewBox="0 0 700 454" role="group" aria-label="${title}. Select a structure to inspect it."><title>${title} · simplified, not to scale</title>${defs()}${b}<g class="cx-ring" pointer-events="none" aria-hidden="true"></g></svg>`;
  }

  function mount(container,topic,config) {
    let type='plant', selected='nucleus', index=-1, solved=false, zoomed=false;
    const initial=()=>type==='plant'?['chloroplasts','vacuoles','nucleus','mitochondria']:['nucleus','mitochondria','lysosomes','centrosomes'];
    const order=()=>[...new Set([...initial(),...Object.keys(parts)])].filter(id=>available(id,type));
    const by=q=>container.querySelector(q);
    const all=q=>[...container.querySelectorAll(q)];
    container.innerHTML=`<div class="bl-diagram cx" data-cx>
      <div class="cx-tools">
        <div class="cx-types" role="group" aria-label="Cell type">
          <button type="button" data-cell-type="plant" aria-label="Plant cell">Plant<span class="cx-long-label"> cell</span></button>
          <button type="button" data-cell-type="animal" aria-label="Animal cell">Animal<span class="cx-long-label"> cell</span></button>
          <button type="button" data-cx-action="compare" aria-pressed="false">Compare</button>
        </div>
        <button type="button" class="cx-start" data-cx-action="quiz" hidden>Quiz me</button>
        <button type="button" class="cx-play" data-cx-action="challenge">Find the part</button>
      </div>
      <section class="cx-quiz" aria-label="Cell practice" hidden>
        <div class="cx-quizbar">
          <span class="cx-quiz-count"></span>
          <button type="button" data-cx-action="pause">Back to cells</button>
        </div>
        <div class="cx-track" aria-hidden="true"></div>
        <div class="cx-sheet">
          <div class="cx-sample" aria-hidden="true"></div>
          <div class="cx-sample-label"></div>
          <h2 class="cx-quiz-title" id="cx-question-title" tabindex="-1"></h2>
          <div class="cx-choices" role="group" aria-labelledby="cx-question-title"></div>
          <div class="cx-reason" role="status" aria-live="polite" aria-atomic="true" hidden></div>
          <div class="cx-quiznav">
            <button type="button" data-cx-action="inspect" hidden>See in cells</button>
            <button type="button" data-cx-action="advance" hidden>Next question</button>
            <button type="button" data-cx-action="moreRound" hidden>Next round</button>
          </div>
          <small class="cx-quizscale">Illustrative colours · Not to scale</small>
        </div>
      </section>
      <section class="cx-compare" aria-label="Compare plant and animal cells" hidden>
        <div class="cx-controls">
          <button class="cx-step" type="button" data-cx-action="prevPart" aria-label="Previous structure"></button>
          <select class="cx-pick" aria-label="Structure to compare"></select>
          <button class="cx-step" type="button" data-cx-action="nextPart" aria-label="Next structure"></button>
        </div>
        <div class="cx-pair" aria-hidden="true">
          <div><span>Plant cell</span><div data-mini="plant"></div><small data-side-label="plant"></small></div>
          <div><span>Animal cell</span><div data-mini="animal"></div><small data-side-label="animal"></small></div>
        </div>
        <div class="cx-explanation" role="status" aria-atomic="true"></div>
        <p class="cx-scale">Illustrative colours · Structures enlarged independently</p>
      </section>
      <div class="cx-task" hidden>
        <div class="cx-count"></div>
        <div class="cx-question" role="status" tabindex="-1"></div>
      </div>
      <div class="cx-content">
        <div class="cx-figure">
          <div class="cx-glass"></div>
          <div class="cx-caption"><span><span class="cx-name"></span><br>False colours · Not to scale</span><button type="button" data-cx-action="zoom">Zoom in</button></div>
        </div>
        <div class="cx-answer"><div class="bl-stepdetail cx-note" aria-live="polite" aria-atomic="true"></div>
          <button type="button" data-cx-action="next" hidden>Next question →</button>
        </div>
      </div>
      <a class="cx-observe" hidden href="microscopy.html" target="_blank" rel="noopener" aria-label="Open the microscope in a new tab to view real cells">
        <span><strong>View real cells</strong><small>Membrane and nuclear stains</small></span>
      </a>
      <div class="cx-list">
        <div class="cx-row"><span>Choose a structure</span><span class="cx-total"></span></div>
        <div class="bl-organelles" role="group" aria-label="Cell structures"></div>
      </div>
    </div>`;
    // The standard one-file download has no sibling data. Only expose a
    // microscope when its package declares the accompanying stack.
    const observe=by('.cx-observe');
    if(config.hasMicroscope || (window.BioqPackage && parent.document.documentElement.hasAttribute('data-cell-stack')))observe.hidden=false;
    const panel=by('[data-cx]'), glass=by('.cx-glass'), detail=by('.cx-note'), menu=by('.bl-organelles');
    const task=by('.cx-task'), question=by('.cx-question'), next=by('[data-cx-action="next"]');
    const zoom=by('[data-cx-action="zoom"]');
// Keep a structure in mind when it has no counterpart in the other drawing.
    let preferred=null, comparing=false;
    const compare=by('.cx-compare'), swap=by('[data-cx-action=compare]');
    const picker=by('.cx-pick');
    const sequence=[...plantOnly,'mitochondria','cell-membrane',...animalOnly,
      ...Object.keys(parts).filter(k=>!plantOnly.includes(k)&&!animalOnly.includes(k)&&k!=='mitochondria'&&k!=='cell-membrane')];
    const differences={
      chloroplasts:'Chloroplasts capture light in this leaf cell. Animal cells lack chloroplasts. Many plant cells, including most root cells, also work without them.',
      vacuoles:'A large central vacuole holds water and helps support this plant cell. Animal cells can have smaller storage compartments.',
      'cell-wall':'A wall rich in cellulose supports this plant cell outside its membrane. The animal cell has a flexible membrane and no cell wall.',
      lysosomes:'Lysosomes break down and recycle material in the animal cell. In plants, a lytic vacuole can do much of that work.',
      centrosomes:'This animal cell has a centrosome with a pair of centrioles. Most flowering plants organise microtubules at other sites.',
      mitochondria:'Mitochondria make ATP during cellular respiration in both models. In a leaf cell, respiration continues in daylight alongside photosynthesis.',
      'cell-membrane':'Both cells have a membrane that controls what crosses the boundary. Look just inside the plant cell wall to find its membrane.',
      nucleus:'Both models have a nucleus containing most of the cell’s DNA. The large central vacuole pushes the plant nucleus towards the edge.'
    };
    picker.innerHTML=sequence.map(id=>`<option value="${id}">${parts[id][0]}</option>`).join('');
    function miniature(kind){
      const host=by('[data-mini="'+kind+'"]');
      if(host.firstElementChild)return;
      // Reuse the exact artwork, with its own local paint IDs and no extra tab stops.
      const template=document.createElement('template');
      template.innerHTML=diagram(kind).replaceAll('id="cx-', 'id="cx-'+kind+'-').replaceAll('#cx-', '#cx-'+kind+'-');
      const svg=template.content.firstElementChild;
      svg.setAttribute('aria-hidden','true');
      svg.setAttribute('focusable','false');
      svg.removeAttribute('aria-label');svg.removeAttribute('role');
      svg.querySelector('title')?.remove();
      for(const node of svg.querySelectorAll('[data-organelle]')){
        node.dataset.sample=node.dataset.organelle;
        for(const key of ['role','tabindex','data-organelle','aria-label','aria-pressed'])node.removeAttribute(key);
      }
      svg.querySelector('.cx-ring').setAttribute('class','cx-mini-ring');
      host.append(svg);
    }
    function renderComparison(id){
      picker.value=id;
      const [name,color,job,explanation]=parts[id];
      compare.style.setProperty('--cx-accent',color);
      for(const kind of ['plant','animal']){
        miniature(kind);
        const host=by('[data-mini="'+kind+'"]'),active=host.querySelector('[data-sample="'+id+'"]');
        const status=by('[data-side-label="'+kind+'"]');
        status.textContent=active?'Shown':'Absent here';
        host.classList.toggle('cx-missing',!active);
        const ring=host.querySelector('.cx-mini-ring');
        ring.innerHTML='';
        for(const g of host.querySelectorAll('[data-sample]'))g.classList.toggle('cx-marked',g===active);
        if(active){
          const [x,y,w,h,angle]=active.dataset.ring.split(',').map(Number);
          ring.innerHTML=group(x,y,angle,1,oval(0,0,w+3,h+3,'none','#051923',14)+oval(0,0,w+3,h+3,'none','#fffce7',7));
        }
      }
      const summary=plantOnly.includes(id)?'Plant model only':animalOnly.includes(id)?'Animal model only':'Both models';
      by('.cx-explanation').innerHTML=`<span class="cx-function">${summary}</span><strong>${name}</strong><p>${differences[id]||explanation}</p>`;
    }
    function comparison(open){
      quizButton.hidden=!open;
      comparing=open;
      swap.setAttribute('aria-pressed',String(open));
      compare.hidden=!open;
      for(const el of all('.cx-play,.cx-list,.cx-content'))el.hidden=open;
      if(open){
        for(const el of all('[data-cell-type]'))el.setAttribute('aria-pressed','false');
        renderComparison(preferred||'chloroplasts');
      }else{
        for(const host of all('[data-mini]'))host.replaceChildren();
      }
    }
    picker.addEventListener('change',()=>renderComparison(picker.value));
// Three short rounds. Answers depend on the same structures as the two drawings.
    // A review contains just the missed cards. It never changes the first-pass count.
    const rounds=[
      ['mitochondria','chloroplasts','nucleus','lysosomes','cell-membrane'],
      ['vacuoles','golgi-apparatus','centrosomes','peroxisomes','cytoskeleton'],
      ['rough-er','cell-wall','nucleolus','smooth-er','ribosomes']
    ];
    const clues={
      nucleus:['Where is most of the cell’s DNA stored?','nucleolus','ribosomes'],
      'golgi-apparatus':['Which structure sorts and packages proteins for delivery?','smooth-er','mitochondria'],
      peroxisomes:['Where does catalase break down hydrogen peroxide produced during fatty acid oxidation?','ribosomes','golgi-apparatus'],
      cytoskeleton:['What forms an internal network of fibres that helps a cell keep its shape?','cell-wall','cell-membrane'],
      'rough-er':['Which membrane network has ribosomes on its surface?','smooth-er','golgi-apparatus'],
      nucleolus:['Where do ribosomal subunits begin to assemble?','golgi-apparatus','lysosomes'],
      'smooth-er':['Which network lacks attached ribosomes and helps make lipids?','rough-er','cytoskeleton'],
      ribosomes:['Which structures join amino acids to build proteins?','vacuoles','nucleolus']
    };
    const quiz=by('.cx-quiz'),quizButton=by('[data-cx-action="quiz"]');
    const quizTitle=by('.cx-quiz-title'),answers=by('.cx-choices'),picture=by('.cx-sample');
    const quizCount=by('.cx-quiz-count'),tracker=by('.cx-track'),feedback=by('.cx-reason');
    const go=by('[data-cx-action="advance"]'),inspect=by('[data-cx-action="inspect"]');
    const labels={plant:'Plant only',animal:'Animal only',both:'Both'};
    let session=null;
    function solution(id){
      return clues[id]?id:plantOnly.includes(id)?'plant':animalOnly.includes(id)?'animal':'both';
    }
    function optionName(id){return labels[id]||parts[id][0]}
    function round(n,missed){
      session={n,deck:missed||rounds[n],responses:[],review:!!missed,
        firstCorrect:missed?session.firstCorrect:null,done:false};
      ask();
    }
    function artwork(id){
      // Isolate an actual drawing from the model. It has its own paint IDs and no focus targets.
      const kind=animalOnly.includes(id)?'animal':'plant';
      miniature(kind);
      const shape=by('[data-mini="'+kind+'"] [data-sample="'+id+'"]');
      const temp=document.createElement('template');
      let example=shape.innerHTML;
      if(id==='cell-membrane')example=bilayer();
      if(id==='cell-wall')example=wallDetail();
      if(id==='nucleus')example+=by('[data-mini="plant"] [data-sample="nucleolus"]').innerHTML;
      const art=(defs()+example.replaceAll('#cx-'+kind+'-','#cx-'))
        .replaceAll('id="cx-', 'id="cx-sample-').replaceAll('#cx-', '#cx-sample-');
      temp.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">'+art+'</svg>';
      const svg=temp.content.firstElementChild;
      if(['mitochondria','chloroplasts'].includes(id)){
        // The model draws several copies. Keep the one indicated by the model's ring.
        const [x,y]=shape.dataset.ring.split(',');
        for(const g of Array.from(svg.children)){
          if(g.localName==='g'&&!(g.getAttribute('transform')||'').startsWith('translate('+x+' '+y+')'))g.remove();
        }
      }
      if(id==='lysosomes'){
        const groups=Array.from(svg.children).filter(g=>g.localName!=='defs');
        groups.slice(1).forEach(g=>g.remove());
      }
      picture.replaceChildren(svg);
      const b=svg.getBBox();
      const edge=Math.max(b.width,b.height)*.12;
      svg.setAttribute('viewBox',[b.x-edge,b.y-edge,b.width+2*edge,b.height+2*edge].join(' '));
      picture.style.setProperty('--sample',parts[id][1]);
    }
    function progress(){
      const {responses,deck,review,n}=session;
      const count=Math.min(responses.length+(go.hidden?1:0),deck.length);
      quizCount.textContent=(review?'Review':'Round '+(n+1))+' · '+count+' of '+deck.length;
      tracker.innerHTML=deck.map((id,i)=>'<span class="'+(responses[i]?(responses[i].right?'hit':'miss'):i===responses.length?'now':'')+'"></span>').join('');
    }
    function orient(node){
      node.focus({preventScroll:true});
      const rect=quiz.getBoundingClientRect();
      if(rect.top<0||rect.top>innerHeight*.28)quiz.scrollIntoView({block:'start',behavior:'instant'});
    }
    function ask(){
      const {responses,deck,n}=session, id=deck[responses.length];
      const clue=clues[id], name=parts[id][0];
      session.id=id;
      let options=['plant','animal','both'];
      if(clue){
        options=clue.slice(1);
        options.splice((responses.length+n+2)%3,0,id);
      }
      go.hidden=inspect.hidden=feedback.hidden=true;
      feedback.replaceChildren();picture.hidden=answers.hidden=false;
      quiz.classList.remove('cx-complete');
      quizTitle.textContent=clue?clue[0]:'Which model shows this structure?';
      by('.cx-sample-label').textContent=clue?'':name;
      quizTitle.setAttribute('aria-label',clue?clue[0]:name+'. Which model shows this structure?');
      by('.cx-sample-label').hidden=!!clue;
      artwork(id);
      answers.classList.toggle('cx-names',!!clue);
      answers.innerHTML=options.map(key=>`<button type="button" data-response="${key}">${optionName(key)}</button>`).join('');
      progress();
      orient(quizTitle);
    }
    function answer(key){
      if(session.done||!go.hidden||quiz.hidden)return;
      const {id,deck,responses}=session;
      const expected=solution(id),right=expected===key;
      responses.push({id,right});
      for(const b of all('[data-response]')){
        b.disabled=true;
        if(b.dataset.response===expected)b.classList.add('cx-right');
        else if(b.dataset.response===key)b.classList.add('cx-wrong');
      }
      feedback.hidden=false;
      const correct=clues[id]?parts[id][0]:({plant:'Plant model only',animal:'Animal model only',both:'Both models'})[expected];
      feedback.innerHTML=`<strong>${right?'Correct':'Answer'} · ${correct}</strong><p>${differences[id]||parts[id][3]}</p>`;
      feedback.classList.toggle('cx-incorrect',!right);
      go.textContent=responses.length===deck.length?'See results':'Next question';
      go.hidden=inspect.hidden=false;
      progress();go.focus({preventScroll:true});
      const rect=go.getBoundingClientRect();
      if(rect.bottom>innerHeight-8||rect.top<0)go.scrollIntoView({block:'end',behavior:'instant'});
    }
    function finish(){
      session.done=true;
      const {responses,review,n}=session;
      const missed=responses.filter(x=>!x.right).map(x=>x.id);
      if(!review)session.firstCorrect=responses.length-missed.length;
      session.missed=missed;
      quiz.classList.add('cx-complete');
      picture.hidden=answers.hidden=inspect.hidden=by('.cx-sample-label').hidden=true;
      quizCount.textContent='Round '+(n+1)+' · '+(review?'Review complete':'Complete');
      quizTitle.removeAttribute('aria-label');
      quizTitle.textContent=session.firstCorrect+' of '+rounds[n].length+' on the first try';
      feedback.classList.toggle('cx-incorrect',!!missed.length);
      const recap=missed.length?missed.map(id=>parts[id][0]).join(' · '):
        review?'You found every answer you missed.':'You recognised every structure in this round.';
      feedback.innerHTML=`<strong>${missed.length?'Worth another look':review?'Review complete':'All correct'}</strong><p>${recap}</p>`;
      go.textContent=missed.length?'Retry '+missed.length+' missed':n===rounds.length-1?'Start again':'Next round';
      by('[data-cx-action="moreRound"]').hidden=!missed.length;
      by('[data-cx-action="moreRound"]').textContent=n===rounds.length-1?'Start again':'Next round';
      orient(quizTitle);
    }
    function practice(open,showPart=false){
      quiz.hidden=!open;
      by('.cx-tools').hidden=compare.hidden=open;
      if(open){
        if(!session)round(0);
        else orient(go.hidden?quizTitle:go);
      }else{
        if(showPart)renderComparison(session.id);
        quizButton.textContent=session.done?'Results':'Resume';
        quizButton.focus({preventScroll:true});
        if(panel.getBoundingClientRect().top<0)panel.scrollIntoView({block:'start',behavior:'instant'});
      }
    }
    quiz.addEventListener('click',e=>{
      const b=e.target.closest('[data-response]');
      if(b)answer(b.dataset.response);
    });
    function frame(){
      const svg=by('.cx-glass svg');
      const active=selected && by('[data-organelle="'+selected+'"]');
      let box='0 0 700 454';
      if(zoomed && active){
        const [x,y,rx,ry]=active.dataset.ring.split(',').map(Number);
        const scale=Math.max(1.35,Math.min(3,700/(rx*3.1),454/(ry*3.1)));
        const w=700/scale,h=454/scale;
        box=[Math.max(0,Math.min(x-w/2,700-w)),Math.max(0,Math.min(y-h/2,454-h)),w,h].join(' ');
      }
      svg.setAttribute('viewBox',box);
      zoom.hidden=index>=0;
      zoom.textContent=zoomed?'Full cell':'Zoom in';
      zoom.setAttribute('aria-label',zoomed?'Show full cell':'Zoom in on '+(parts[selected]?.[0]||'structure'));
      glass.classList.toggle('cx-enlarged',zoomed);
    }
    function markFocus(event){
      const part=event.target.closest('[data-organelle]');
      if(!part||!part.matches(':focus-visible'))return;
      if(zoomed&&part.dataset.organelle!==selected){zoomed=false;frame()}
      const [x,y,w,h,angle]=part.dataset.ring.split(',').map(Number);
      const layer=document.createElementNS('http://www.w3.org/2000/svg','g');
      layer.setAttribute('pointer-events','none');layer.setAttribute('aria-hidden','true');
      layer.innerHTML=group(x,y,angle,1,oval(0,0,w+6,h+6,'none','#091f2c',5)+
        '<g stroke-dasharray="8 4">'+oval(0,0,w+6,h+6,'none','#ffeba4',3)+'</g>');
      part.ownerSVGElement.append(layer);
      part.addEventListener('blur',()=>layer.remove(),{once:true});
    }
    function sync(){
      frame();
      panel.style.setProperty('--cx-accent',parts[selected]?.[1]||'#9af4cf');
      all('[data-organelle],[data-select-organelle]').forEach(n=>n.setAttribute('aria-pressed',String((n.dataset.organelle||n.dataset.selectOrganelle)===selected)));
      const ring=by('.cx-ring');
      ring.innerHTML='';
      if(!selected)return;
      const [x,y,w,h,angle]=by('[data-organelle="'+selected+'"]').dataset.ring.split(',').map(Number);
      ring.innerHTML=group(x,y,angle,1,oval(0,0,w,h,'none','#031c24',5,.86)+
        oval(0,0,w,h,'none','#f5fff3',2.6)+dot(0,-h,6,'#051d21')+dot(0,-h,4,parts[selected][1]));
    }
    function describe(id){
      const [name,color,job,explanation,hint]=parts[id];
      detail.innerHTML=`<span class="cx-function">${job}</span><strong>${name}</strong><p>${explanation}</p><div class="cx-hint">${hint}</div>`;
      const target=config.topics.find(t=>t.id===id);
      if(target){
        const link=document.createElement('a');link.className='bl-organelle-link';
        link.textContent='Explore '+name.toLowerCase()+' →';
        link.href=config.url(target,config.mode);detail.append(link);
      }
    }
    function prompt(){
      swap.hidden=true;
      selected=null; solved=false; zoomed=false; sync(); next.hidden=true;
      task.hidden=false;
      by('.cx-count').textContent='Question '+(index+1)+' of '+questions[type].length;
      question.textContent=questions[type][index][1];
      detail.innerHTML='<span class="cx-function">Your turn</span><strong>Find the part</strong><p>Pick a structure in the picture or choose its name below.</p>';
    }
    function choose(id){
      if(!available(id,type))return;
      preferred=id; selected=id; sync();describe(id);
      config.onContext?.(parts[id][0]);
      if(index>=0&&!solved){
        const [correct,clue]=questions[type][index];
        solved=id===correct;
        if(solved){
          question.textContent='Correct. '+parts[id][0]+' — '+parts[id][2].toLowerCase()+'.';
          next.textContent=index===questions[type].length-1?'Finish →':'Next question →';
          next.hidden=false;
        }else{
          question.textContent=clue+' '+parts[correct][4];
          detail.insertAdjacentHTML('afterbegin','<div class="cx-feedback">Try again. '+parts[correct][4]+'</div>');
        }
      }
      if(index>=0&&solved&&selected===questions[type][index][0]){
        detail.insertAdjacentHTML('afterbegin','<div class="cx-feedback">Correct · '+(index+1)+' of '+questions[type].length+'</div>');
      }
      // Bring the answer back into view after using a low row on narrow screens.
      const rect=detail.getBoundingClientRect(),fromList=menu.contains(document.activeElement);
      if(index>=0 && (rect.top<64||rect.bottom>innerHeight-72)){
        by('.cx-answer').scrollIntoView({block:'center',behavior:'instant'});
      }else if((fromList&&rect.bottom<innerHeight*.33)||rect.top>innerHeight*.8){
        by('.cx-content').scrollIntoView({block:'center',behavior:'instant'});
      }
    }
    function resetQuestion(){
      swap.hidden=false;
      index=-1;solved=false;task.hidden=true;next.hidden=true;
      by('.cx-play').textContent='Find the part';
      if(!selected)selected='nucleus';
      sync();describe(selected);
    }
    function showModel(){
      all('[data-cell-type]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.cellType===type)));
      glass.innerHTML=diagram(type);
      by('.cx-name').textContent=type==='plant'?'Photosynthetic plant cell':'Animal cell';
      const choices=order();
      menu.innerHTML=choices.map(id=>`<button type="button" data-select-organelle="${id}" style="--cx-chip:${parts[id][1]}">${parts[id][0]}</button>`).join('');
      by('.cx-total').textContent=choices.length+' parts';
      selected=preferred&&available(preferred,type)?preferred:'nucleus';
      resetQuestion();
    }
    function activate(e){
      const control=e.target.closest('[data-cell-type],[data-organelle],[data-select-organelle],[data-cx-action]');
      if(!control||!panel.contains(control))return;
      const d=control.dataset;
      if(d.cxAction==='quiz'){practice(true);return}
      if(d.cxAction==='pause'||d.cxAction==='inspect'){practice(false,d.cxAction==='inspect');return}
      if(d.cxAction==='advance'||d.cxAction==='moreRound'){
        if(!session||quiz.hidden||go.hidden)return;
        if(session.done){
          if(d.cxAction==='advance'&&session.missed.length)round(session.n,session.missed);
          else round((session.n+1)%rounds.length);
        }else if(session.responses.length===session.deck.length)finish();
        else ask();
        return;
      }
      if(d.cxAction==='compare'){
        if(index>=0)return;
        if(comparing){
          comparison(false);showModel();
        }else comparison(true);
      }else if(d.cxAction==='prevPart'||d.cxAction==='nextPart'){
        const step=d.cxAction==='prevPart'?-1:1;
        renderComparison(sequence[(picker.selectedIndex+step+sequence.length)%sequence.length]);
      }else if(d.cellType){
        if(comparing){preferred=picker.value;comparison(false)}
        else if(type===d.cellType)return;
        type=d.cellType;zoomed=false;showModel();config.onContext?.(parts[selected][0]);
      }else if(d.cxAction==='zoom'){
        zoomed=!zoomed;frame();
      }else if(d.cxAction==='challenge'){
        if(index!==-1){resetQuestion();return;}
        index=0;control.textContent='End challenge';prompt();
      }else if(d.cxAction==='next'){
        if(index<0||!solved)return;
        if(index===questions[type].length-1){
          resetQuestion();
          detail.insertAdjacentHTML('afterbegin','<div class="cx-feedback" role="status">Complete · All four parts found.</div>');
          by('.cx-play').focus();
        }else{
          index++;prompt();question.focus({preventScroll:true});task.scrollIntoView({block:'center',behavior:'instant'});
        }
      }else choose(d.organelle||d.selectOrganelle);
    }
    function key(e){
      if(e.key==='Escape'&&!quiz.hidden){
        e.preventDefault();e.stopPropagation();practice(false);return;
      }
      if(e.key==='Escape'&&comparing){
        e.preventDefault();e.stopPropagation();
        comparison(false);showModel();swap.focus({preventScroll:true});return;
      }
      if(e.key==='Escape'&&zoomed){
        e.preventDefault();e.stopPropagation();zoomed=false;frame();return;
      }
      if(e.target.matches('[data-organelle]')&&(e.key==='Enter'||e.key===' ')){
        e.preventDefault();if(!e.repeat)activate(e);
      }
    }
    showModel();panel.addEventListener('click',activate);panel.addEventListener('keydown',key);panel.addEventListener('focusin',markFocus);
    return ()=>{panel.removeEventListener('click',activate);panel.removeEventListener('keydown',key);panel.removeEventListener('focusin',markFocus)};
  }
  window.BioCellExplorer={mount};
})();
