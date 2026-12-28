/* CBSE practical preparation: accessible reading, local notes and explained retrieval. */
(function(root){
  'use strict';
  const data=root.BIO_CBSE_PRACTICALS, all=[...data.guides,...data.alternatives], KEY='bioq.cbse.practical-notes.v1.';
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const find=id=>all.find(g=>g.id===id)||null;
  function parse(hash){const match=/^#cbse:(9|10|11|12)\/practicals(?:\/([a-z0-9-]+))?$/.exec(hash);return match?{year:Number(match[1]),id:match[2]||''}:null;}
  function path(year,id=''){return '#cbse:'+year+'/practicals'+(id?'/'+id:'');}
  function validNotes(value){return value?.version===1&&typeof value.text==='string'&&value.text.length<=12000?{version:1,text:value.text}:null;}
  const memory=new Map();
  function readNotes(id){if(!find(id))return '';if(memory.has(id))return memory.get(id);try{return validNotes(JSON.parse(root.localStorage.getItem(KEY+id)))?.text||'';}catch(_){return '';}}
  function saveNotes(id,text){if(!find(id)||typeof text!=='string'||text.length>12000)return false;memory.set(id,text);try{root.localStorage.setItem(KEY+id,JSON.stringify({version:1,text}));return true;}catch(_){return false;}}
  function grade(id,index,answer){const q=find(id)?.viva[index];if(!q||!Number.isInteger(answer)||answer<0||answer>=q.options.length)return null;return {correct:answer===q.answer,explanation:q.explanation,answer:q.options[q.answer]};}
  const list=items=>'<ul>'+items.map(item=>'<li>'+escape(item)+'</li>').join('')+'</ul>';
  const sourceHTML=guide=>'<ul>'+guide.references.map((id,index)=>'<li><a href="'+escape(data.sources[id].url+(index===0?'#page='+guide.sourcePages[0]:''))+'" target="_blank" rel="noopener">'+escape(data.sources[id].title)+(index===0?' · listed on PDF page '+guide.sourcePages.join('–'):'')+' ↗</a></li>').join('')+'</ul>';
  function card(g){return '<article class="cbsep-card"><p class="cbsep-eyebrow">'+escape(g.id)+' · '+(g.alternativeNotAdditional?'Accessible alternative':'Preparation guide')+'</p><h2><a data-practical="'+g.id+'" href="'+path(g.classYear,g.id)+'">'+escape(g.title)+'</a></h2><p>'+escape(g.principle)+'</p><span>'+g.steps.length+' preparation steps · '+g.viva.length+' explained checks</span>'+(g.id==='b11-a-e03'?'<p>Includes an interactive potato-cup rehearsal with controls and simulated observations.</p>':'')+(g.id==='s9-e04'?'<p>Includes an interactive onion and cheek microscopy rehearsal with focus, stage controls and a model observation notebook.</p>':'')+'</article>';}
  function render(container,{year=9,id='',onNavigate,onBack,onLab}={}){
    year=[9,10,11,12].includes(Number(year))?Number(year):9;
    const g=id?find(id):null, standard=data.guides.filter(x=>x.classYear===year), alternatives=data.alternatives.filter(x=>x.classYear===year);
    const header='<div class="cbsep-top"><button type="button" data-back>← Class '+year+' workspace</button><button type="button" data-action="close" aria-label="Close practical preparation">Close ×</button></div>';
    const nav='<nav class="cbse-tabs" aria-label="Practical preparation classes">'+[9,10,11,12].map(n=>'<button type="button" data-practical-class="'+n+'" aria-pressed="'+(n===year)+'">Class '+n+'</button>').join('')+'</nav>';
    if(id&&(!g||g.classYear!==year)){
      container.innerHTML='<div class="cbsep">'+header+'<h1 tabindex="-1">Practical guide not found</h1><p>This link does not identify a guide for Class '+year+'. Your notes have not changed.</p><a href="'+path(year)+'" data-practical="">Browse Class '+year+' practicals</a></div>';
    }else if(!g){
      container.innerHTML='<div class="cbsep">'+header+'<p class="cbsep-eyebrow">CBSE 2026–27 · Biology</p><h1 tabindex="-1">Prepare for the practical.</h1><p class="cbsep-lead">Class '+year+' · '+standard.length+' standard numbered guides'+(alternatives.length?' + '+alternatives.length+' separately listed accessible alternatives':'')+'. Read the method, plan observations and explain the evidence.</p><p class="cbsep-safety">These are authored preparation guides, not '+standard.length+' instrument simulations or completed school experiments. Required laboratory records, hands-on assessment and approved accessibility arrangements remain with your school.</p>'+nav+'<div class="cbsep-search"><label for="cbsep-search">Find a method, specimen or concept</label><input id="cbsep-search" type="search" autocomplete="off" placeholder="Try stomata, controls, or microscopy"><p id="cbsep-count" role="status"></p></div><section aria-labelledby="cbsep-standard"><h2 id="cbsep-standard">Standard practical preparation</h2><div class="cbsep-grid" data-standard>'+standard.map(card).join('')+'</div></section>'+(alternatives.length?'<section class="cbsep-alternatives" aria-labelledby="cbsep-alternatives"><h2 id="cbsep-alternatives">Accessible alternatives</h2><p>Official alternative pathways for visually impaired learners. Not extra mandatory experiments. Choose arrangements with your school; written guides do not replace tactile materials or personal support.</p><div class="cbsep-grid" data-alternatives>'+alternatives.map(card).join('')+'</div></section>':'')+'<p class="cbsep-empty" hidden>No guides match. Try a specimen, method or a shorter term.</p></div>';
      const search=container.querySelector('#cbsep-search'),count=container.querySelector('#cbsep-count'),cards=[...container.querySelectorAll('.cbsep-card')];
      const pollenCard=cards.find(node=>node.querySelector('[data-practical="b12-a-e01"]'));
      if(pollenCard){const cue=root.document.createElement('p');cue.textContent='Includes an interactive synthetic pollen-counting bench with three fields, time snapshots and a checked observation notebook.';pollenCard.append(cue);}
      // BEGIN CBSE CHROMATOGRAPHY CUE
      const chromatographyCard=cards.find(node=>node.querySelector('[data-practical="b11-a-e08"]'));
      if(chromatographyCard){const cue=root.document.createElement('p');cue.textContent='Includes an interactive synthetic chromatography bench with a measuring cursor, setup checks and a local Rf notebook.';chromatographyCard.append(cue);}
      // END CBSE CHROMATOGRAPHY CUE
      // Match the visible cues as well as the full guide, without indexing on each keystroke.
      const benches=new Map([
        ['s9-e04',root.BioMicroscopy],['b11-a-e03',root.BioPotatoOsmosis],
        ['b11-a-e08',root.BioChromatography],['b12-a-e01',root.BioPollen]
      ]);
      const normalize=value=>value.toLowerCase().replace(/[‐‑–—-]/g,' ');
      const entries=cards.map(node=>{
        const key=node.querySelector('[data-practical]').dataset.practical;
        const interactive=typeof benches.get(key)?.mount==='function';
        const text=normalize(JSON.stringify(find(key))+' '+node.textContent);
        return {node,interactive,text};
      });
      const available=entries.filter(e=>e.interactive).length;
      const sections=[...container.querySelectorAll('.cbsep-grid')].map(grid=>grid.closest('section'));
      const empty=container.querySelector('.cbsep-empty');
      search.placeholder=year===11?'Try chromatography or controls':'Search Class '+year+' guides';
      const tools=root.document.createElement('div');
      tools.className='cbsep-filters';
      tools.innerHTML=(available?'<button type="button" id="cbsep-interactive" aria-pressed="false"><span aria-hidden="true"></span>Interactive only <b>'+available+'</b></button>':'')+
        '<button type="button" id="cbsep-reset" hidden>Reset</button>';
      count.before(tools);
      const toggle=tools.querySelector('#cbsep-interactive'),reset=tools.querySelector('#cbsep-reset');
      let interactiveOnly=false;
      const update=()=>{
        const terms=normalize(search.value).trim().split(/\s+/).filter(Boolean);
        let visible=0;
        for(const {node,interactive,text} of entries){
          node.hidden=(interactiveOnly&&!interactive)||!terms.every(term=>text.includes(term));
          if(!node.hidden)visible++;
        }
        for(const section of sections)section.hidden=!section.querySelector('.cbsep-card:not([hidden])');
        toggle?.setAttribute('aria-pressed',String(interactiveOnly));
        reset.hidden=!interactiveOnly&&!search.value;
        count.textContent=visible+' of '+entries.length+' guides shown';
        empty.hidden=visible>0;
        if(!visible)empty.textContent=interactiveOnly
          ?'No interactive guides match. Turn off the filter or reset your search.'
          :'No guides match. Try a shorter term or reset your search.';
      };
      toggle?.addEventListener('click',()=>{interactiveOnly=!interactiveOnly;update();});
      reset.addEventListener('click',()=>{search.value='';interactiveOnly=false;update();search.focus();});
      search.addEventListener('input',update);update();
    }else{
      const linked=g.alternativeNotAdditional?g.links:data.alternatives.filter(a=>a.links.includes(g.id)).map(a=>a.id);
      container.innerHTML='<article class="cbsep cbsep-reader">'+header+'<a data-practical="" href="'+path(year)+'">← All Class '+year+' practical guides</a><p class="cbsep-eyebrow">'+escape(g.id)+' · '+(g.alternativeNotAdditional?'Accessible alternative · not additional':'Preparation guide · not a simulation')+'</p><h1 tabindex="-1">'+escape(g.title)+'</h1><p class="cbsep-lead">'+escape(g.principle)+'</p><p class="cbsep-safety">'+escape(g.supervision)+'</p><nav class="cbsep-toc" aria-label="Guide sections">'+[['method','Method'],['observations','Observations'],['reasoning','Analysis'],['viva','Viva practice'],['notes','My notes'],['sources','Sources']].map(([target,label])=>'<button type="button" data-section="'+target+'">'+label+'</button>').join('')+'</nav><div class="cbsep-reading-grid"><div><section id="cbsep-method" tabindex="-1"><h2>Prepare the method</h2><h3>Apparatus / teaching material</h3>'+list(g.apparatus)+'<h3>Sequence</h3><ol class="cbsep-steps">'+g.steps.map(step=>'<li>'+escape(step)+'</li>').join('')+'</ol></section><section id="cbsep-observations" tabindex="-1"><h2>Plan observations</h2><p>Use these headings in your school record or notes below. Blank cells are intentional: no invented experimental results.</p><div class="cbsep-table" tabindex="0" role="region" aria-label="Observation record headings, scroll horizontally if needed"><table><caption>Suggested observation record</caption><thead><tr>'+g.columns.map(c=>'<th scope="col">'+escape(c)+'</th>').join('')+'</tr></thead><tbody><tr>'+g.columns.map(()=>'<td>—</td>').join('')+'</tr></tbody></table></div>'+(g.observations?'<h3>Accessible observation prompts</h3>'+list(g.observations):'')+'</section><section id="cbsep-reasoning" tabindex="-1"><h2>Analyse, don’t just describe</h2>'+list(g.analysis)+'<h3>Errors and precautions</h3>'+list(g.errors)+'</section><section id="cbsep-viva" tabindex="-1"><h2>Explain it in the viva</h2><p>Practice feedback is not a mastery score or school assessment.</p>'+g.viva.map((q,i)=>'<form class="cbsep-viva" data-question="'+i+'"><fieldset><legend>'+(i+1)+'. '+escape(q.question)+'</legend>'+q.options.map((o,n)=>'<label><input type="radio" name="answer" value="'+n+'" required><span>'+escape(o)+'</span></label>').join('')+'</fieldset><button type="submit">Check reasoning</button><p role="status" class="cbsep-feedback"></p></form>').join('')+'</section><section id="cbsep-notes" tabindex="-1"><h2>Your preparation notes</h2><p>Saved only in this browser, separately from existing lesson and laboratory notes. No names, personal health results or family genetic information. A saved note is not proof that the practical was performed.</p><label for="cbsep-note">Plan, observations, interpretation and questions</label><textarea id="cbsep-note" maxlength="12000" rows="7" placeholder="Separate your observations from the expected pattern. Record units, controls and uncertainty.">'+escape(readNotes(g.id))+'</textarea><div class="cbse-actions"><button type="button" data-save-note>Save this note</button><button type="button" data-export-note>Download note</button></div><p class="cbsep-note-status" role="status"></p></section><section id="cbsep-sources" tabindex="-1"><h2>Sources and limits</h2>'+sourceHTML(g)+'<p>Original Entelloq explanations. The 2026–27 CBSE list defines the included numbered activities; supporting manuals can contain older or additional material. Teacher review and physical-apparatus validation are not claimed.</p></section></div><aside class="cbsep-aside"><h2>Before the bench</h2><p>'+escape(g.safety)+'</p>'+(g.support?'<button type="button" data-support="'+g.support+'">Open supporting '+escape(g.support.replace(/-/g,' '))+' model ↗</button><p>This existing model covers only part of the concept, not the complete prescribed method.</p>':'')+(linked.length?'<h3>'+(g.alternativeNotAdditional?'Related standard preparation':'Accessible pathway')+'</h3>'+list(linked.map(id=>find(id)?.title||id)).replace(/<li>(.*?)<\/li>/g,(match,label)=>{const related=linked.find(id=>escape(find(id)?.title||id)===label);return '<li><a data-practical="'+related+'" href="'+path(year,related)+'">'+label+'</a></li>';}):'')+'</aside></div></article>';
      // BEGIN CBSE CHROMATOGRAPHY MOUNT
      if(g.id==='b11-a-e08'&&root.BioChromatography){
        const bench=root.document.createElement('div');bench.id='cbsep-chromatography-bench';bench.tabIndex=-1;
        container.querySelector('.cbsep-reading-grid').before(bench);root.BioChromatography.mount(bench);
        const jump=root.document.createElement('button');jump.type='button';jump.textContent='Interactive chromatography bench';jump.className='cbse-primary';jump.onclick=()=>{bench.focus({preventScroll:true});bench.scrollIntoView({block:'start',behavior:'instant'});};
        container.querySelector('.cbsep-toc').prepend(jump);
      }
      // END CBSE CHROMATOGRAPHY MOUNT
      if(g.id==='b12-a-e01'&&root.BioPollen){
        const bench=root.document.createElement('div');bench.id='cbsep-pollen-bench';bench.tabIndex=-1;
        container.querySelector('.cbsep-reading-grid').before(bench);root.BioPollen.mount(bench);
        const jump=root.document.createElement('button');jump.type='button';jump.textContent='Interactive pollen bench';jump.className='cbse-primary';jump.onclick=()=>{bench.focus({preventScroll:true});bench.scrollIntoView({block:'start',behavior:'instant'});};
        container.querySelector('.cbsep-toc').prepend(jump);
      }
      if(g.id==='s9-e04'&&root.BioMicroscopy){
        const bench=root.document.createElement('div');bench.id='cbsep-microscopy-bench';bench.tabIndex=-1;
        container.querySelector('.cbsep-reading-grid').before(bench);root.BioMicroscopy.mount(bench);
        const jump=root.document.createElement('button');jump.type='button';jump.textContent='Interactive microscopy bench';jump.className='cbse-primary';jump.onclick=()=>{bench.focus({preventScroll:true});bench.scrollIntoView({block:'start',behavior:'instant'});};
        container.querySelector('.cbsep-toc').prepend(jump);
      }
      if(g.id==='b11-a-e03'&&root.BioPotatoOsmosis){
        const bench=root.document.createElement('div');bench.id='cbsep-potato-bench';bench.tabIndex=-1;
        container.querySelector('.cbsep-reading-grid').before(bench);root.BioPotatoOsmosis.mount(bench);
        const jump=root.document.createElement('button');jump.type='button';jump.textContent='Interactive potato bench';jump.className='cbse-primary';jump.onclick=()=>{bench.focus({preventScroll:true});bench.scrollIntoView({block:'start',behavior:'instant'});};
        container.querySelector('.cbsep-toc').prepend(jump);
      }
      container.querySelectorAll('[data-section]').forEach(button=>button.onclick=()=>{const section=container.querySelector('#cbsep-'+button.dataset.section);section.focus({preventScroll:true});section.scrollIntoView({block:'start',behavior:'instant'});});
      container.querySelectorAll('.cbsep-viva').forEach(form=>form.onsubmit=event=>{event.preventDefault();const result=grade(g.id,Number(form.dataset.question),Number(new root.FormData(form).get('answer')));if(result)form.querySelector('[role=status]').textContent=(result.correct?'Correct reasoning. ':'Reconsider: '+result.answer+'. ')+result.explanation;});
      const input=container.querySelector('#cbsep-note'),status=container.querySelector('.cbsep-note-status');
      input.addEventListener('input',()=>{status.textContent='Unsaved changes. Save or download before leaving this guide.';});
      container.querySelector('[data-save-note]').onclick=()=>{status.textContent=saveNotes(g.id,input.value)?'Saved in this browser. Existing lesson and lab notes are unchanged.':'Browser storage is unavailable. Kept for this session only; download the note before closing.';};
      container.querySelector('[data-export-note]').onclick=()=>{const text=g.title+'\n'+g.id+' · preparation notes, not a completed practical record\n\n'+input.value;const url=root.URL.createObjectURL(new root.Blob([text],{type:'text/plain;charset=utf-8'})),a=root.document.createElement('a');a.href=url;a.download=g.id+'-preparation.txt';a.click();root.setTimeout(()=>root.URL.revokeObjectURL(url),1000);status.textContent='Note download requested. This does not mark the practical complete.';};
      container.querySelector('[data-support]')?.addEventListener('click',()=>onLab?.(g.support));
    }
    container.querySelectorAll('[data-practical]').forEach(link=>link.onclick=event=>{event.preventDefault();onNavigate?.(year,link.dataset.practical);});
    container.querySelectorAll('[data-practical-class]').forEach(button=>button.onclick=()=>onNavigate?.(Number(button.dataset.practicalClass),''));
    container.querySelector('[data-back]').onclick=()=>onBack?.(year);
    container.querySelector('[data-action=close]').onclick=()=>onBack?.(year);
    container.querySelector('h1')?.focus({preventScroll:true});
  }
  root.BioCBSEPracticals={parse,path,find,validNotes,readNotes,saveNotes,grade,render,KEY};
})(typeof window==='undefined'?globalThis:window);
