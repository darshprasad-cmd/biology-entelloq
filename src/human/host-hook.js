    // This code runs in the hosted renderer before srcdoc is assembled.
    // Human links are part of the same Biology shell, history and search.
    if (manifest.delivery === 'web' && ['app.html','index.html','labs.html'].includes(name)) {
      const humanPages = [
        ['human','Human dissection','24 anatomy models · Six guided views'],
        ['human/cage','Thoracic cage','Sternum, ribs and chest wall'],
        ['human/cavity','Thoracic cavity','Lungs, diaphragm and pericardium'],
        ['human/heart','Heart dissection','Ventricles, heart valves and blood flow'],
        ['human/kidney','Kidney dissection','Renal cortex, pyramids and pelvis'],
        ['human/brain','Brain dissection','Cerebral hemispheres and cerebellum'],
        ['human/abdomen','Abdominal dissection','Liver, gallbladder, stomach and pancreas']
      ];
      if (name === 'index.html') {
        // Use the existing hero callout, including its compact layout. The
        // Universe retains its dedicated world card and workspace entry.
        html = html.replace(/<a class="bio-life-note".*?<\/a>/,
          '<a id="human-start" class="bio-life-note" href="app.html#lab/human"><img src="dissection/heart.webp" width="54" height="54" alt=""><span>Human dissection ↗<small>Explore 24 anatomy models</small></span></a>')
          .replace('</head>',`<style>
            #human-start{padding:10px 18px 10px 8px;gap:10px;animation:none;color:#f6fff7;font-weight:600;font-size:14px!important}
            #human-start small{display:block;font-size:12px;font-weight:400;color:#bbd0bd}
            #human-start img{object-fit:contain;border-radius:50%;background:#09150edb}
            #human-start:hover,#human-start:focus-visible{border-color:#b0f4c6;box-shadow:0 0 0 2px #b0f4c633}
            .pe-world-rope .pe-world-visual{background:radial-gradient(circle,#21352c,#081410)}
            .pe-world-rope .pe-world-visual img{object-fit:contain!important;filter:none}
            @media(max-width:760px){#human-start{padding:4px 10px 4px 0;margin-top:20px}#human-start img{width:46px;height:46px}}
          </style></head>`)
          .replace(/(<a class="pe-world pe-world-rope"[^>]*><div class="pe-world-visual"><img src=")[^"]+"/,
                   '$1dissection/heart.webp"')
          .replace('Open a specimen. Trace a system. Discover how living structures fit and work together.',
                   'Explore human anatomy or choose another specimen, from a frog to a mammalian heart.')
          .replace('Frog, mammalian heart, fish, earthworm and cockroach anatomy','Human, frog, mammalian heart, fish, earthworm and cockroach anatomy')
          .replace('var pages=[', () => 'var pages=[' + humanPages.map(([sub,title,desc]) =>
            encode([title,desc+' · Human anatomy','lab/'+sub])).join(',') + ',');
      }
      if (name === 'labs.html') {
        html = html.replace('Choose a slide, a living system, or a specimen.</p>',
          'Choose a slide, a living system, or a specimen.</p><a class="human-bench" href="app.html#lab/human"><img width="40" height="40" alt="" src="dissection/heart.webp">Human dissection <span aria-hidden="true">↗</span></a>')
          .replace('</head>',`<style>.lc-heading .human-bench{display:inline-flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:14px;padding:2px 16px 2px 6px;color:var(--em);margin-top:12px;text-decoration:none;font-size:15px}.human-bench:hover{border-color:currentColor}</style></head>`);
      }
      if (name === 'app.html') {
        const commands = humanPages.map(([sub,label,desc]) => encode({k:'lab',sub,label,desc,kind:'Dissection Lab',kw:'human anatomy organ specimen '+desc}));
        html = html.replace('const CMDS=[', () => 'const CMDS=[\n  '+commands.join(',\n  ')+',')
          .replace('Explore frog, mammalian heart, fish, earthworm and cockroach anatomy','Explore human, frog, mammalian heart, fish, earthworm and cockroach anatomy')
          .replace("['lab','Inside living anatomy','Five virtual specimens']", "['lab','Human dissection','24 models · Six guided views']")
          .replace('<button class="cc-world" data-go="${key}">', () => '<button class="cc-world" data-go="${key}" ${key==="lab"?\'data-sub="human"\':""}>')
          .replace('<div class="explore-worlds">','<div class="explore-worlds"><button class="btn" data-go="lab" data-sub="human">Human dissection ↗</button>')
          .replace('const src="./"+v.file+(v.k==="lab"||k==="lab"?"?instant=1":"")+(sub?"#"+sub:"");', () => `
            const human=k==="lab" && ${encode(humanPages.map(row=>row[0]))}.includes(sub);
            launcher.classList.toggle('human-direct',human);
            const src=human ? './dissection/index.html?embed=1&mode=table&plate='+(sub.split('/')[1]||'cavity')
              : './'+v.file+(k==='lab'?'?instant=1':'')+(sub?'#'+sub:'');
            if (human) closeCmdk();`)
          .replace('if(lframe.dataset.src!==src){ lframe.src=src; lframe.dataset.src=src; }', () => `
            if(lframe.dataset.src!==src){
              if(human) resetHumanFrame(src);
              else lframe.src=src;
              lframe.dataset.src=src;
            }`)
          .replace('function closeLaunch(){', () => `
            // A second child navigation would add entries to the browser's
            // joint history. Retain the element and its listeners but create
            // a fresh browsing context for each direct entrance and exit.
            function resetHumanFrame(src){
              const anchor=lframe.nextSibling;
              lframe.remove();
              lframe.removeAttribute('srcdoc');
              lframe.removeAttribute('src');
              lframe.dataset.src='';lframe.dataset.ready='';
              if(src)lframe.src=src;
              launcher.insertBefore(lframe,anchor);
            }
            addEventListener('message',event=>{
              if(event.source!==lframe.contentWindow || event.origin!==window.origin ||
                 !launcherOpen || !launcher.classList.contains('human-direct')) return;
              if(event.data?.huExit===true){
                const dest=current||'home';
                closeLaunch();
                if(!current)go(dest,{push:false});
                document.querySelector('#nav [data-go="'+dest+'"]')?.focus({preventScroll:true});
              }
              const plate=event.data?.huPlate;
              if(!${encode(humanPages.slice(1).map(row=>row[0].split('/')[1]))}.includes(plate))return;
              const path='#lab/human/'+plate;
              if(window.BioqLocation.hash!==path)window.BioqHistory.replaceState({launch:'lab'},'',path);
            });
            function closeLaunch(){
              if(launcher.classList.contains('human-direct')){
                launcher.classList.remove('human-direct');
                lframe.onload=null;
                resetHumanFrame();
              }`)
          .replace("label.id = 'launchLabLabel'; label.textContent = 'Dissection lab';", () => `
            label.id='launchLabLabel';
            label.innerHTML='<span>Dissection Lab</span>';
            const humanShortcut=document.createElement('button');
            humanShortcut.type='button';humanShortcut.id='human-shortcut';
            humanShortcut.textContent='Human anatomy ↗';
            humanShortcut.onclick=()=>{
              const doc=frame.contentDocument, card=doc?.getElementById('human-choice');
              if(!card||!frame.contentWindow?.__LAB?.ready){
                go('lab',{sub:'human'});return;
              }
              if(doc.getElementById('pick')?.classList.contains('gone'))doc.getElementById('specbtn').click();
              card.click();
            };
            label.append(humanShortcut);`)
          .replace('</head>',`<style>
            #launcher.human-direct #launchX{display:none!important}
            #launcher.lab-frame #launchLabLabel{gap:clamp(8px,2vw,24px)}
            #human-shortcut{pointer-events:auto;min-height:42px;padding:0 15px;border-radius:99px;font:600 14px var(--sans);cursor:pointer;background:#10372f;color:#86f4cf;border:1px solid #327461}
            #human-shortcut:hover,#human-shortcut:focus-visible{background:#175445}
            body.lab-modal-active #human-shortcut{visibility:hidden}
            @media(max-width:400px){#launchLabLabel>span{display:none}}
            .cc-world[data-sub="human"] .bp-media{background:radial-gradient(ellipse,#1a332c,#07160e)}
            .cc-world[data-sub="human"] .bp-media:after{content:"";position:absolute;inset:0;background:#091510 url(dissection/heart.webp) center/contain no-repeat}
          </style></head>`);
      }
    }
    if (manifest.delivery === 'web' && name === 'lab.html') {
      // Keep the original lab and download independent. Mount only the small
      // picker integration here. Its separate WebGL scene opens on demand.
      const entry = new URL('dissection/entry.js?v=tray1', base);
      const cards = 'shell.mountCards(SPECIMENS, (id) => requestSpecimen(id));';
      html = html.replace(cards, () => cards + `
        import(${encode(entry.href)}).then(({mountHuman}) => mountHuman({
          pause() {
            if (!window.__LAB?.ready || specimenAbort || xr?.isPresenting()) return false;
            if (handMode || handStartPromise) {
              ++handRequest;
              handMode = false;
              handDrive.slot = -1;
              hands?.stop();
              handViz?.setEnabled(false);
              document.body.classList.remove('handmode');
              shell.setHandState({on:false});
              drawCursor(false);
            }
            publishLabModalState(true);
            renderer.setAnimationLoop(null);
            return true;
          },
          resume() {
            lastT = 0;
            renderer.setAnimationLoop(tick);
          }
        })).catch(() => console.warn('The Human specimen picker is unavailable.'));
      `);
    }
