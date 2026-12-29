/* Biology Entelloq · hosted Human specimen. The lab remains mounted behind
 * this modal so leaving it restores the original specimen and undo state. */
export function mountHuman({pause, resume}) {
  const cards = document.querySelector('#pick #cards');
  const target = new URL('./index.html', import.meta.url);
  target.searchParams.set('mode','table');
  if (!cards || document.getElementById('human-choice') || target.origin !== window.origin) return;

  const style = document.createElement('style');
  style.textContent = `
    #pick .in { width:min(100%,1000px); max-height:100%; display:flex; flex-direction:column; min-height:0 }
    #pick #cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px;
      padding:5px; min-height:0; overflow-y:auto; overscroll-behavior:contain }
    #pick #cards .card { width:auto; min-width:0; padding:18px; margin:0 }
    #pick #cards .card:focus-visible { outline:2px solid var(--cy); outline-offset:2px }
    #pick #human-choice { border-color:rgba(52,211,153,.58); background:rgba(52,211,153,.065) }
    #pick #human-choice .lbl { color:var(--em) }
    #pick #human-choice::before { opacity:1 }
    @media (max-width:820px) { #pick #cards { grid-template-columns:repeat(2,minmax(0,1fr)) } }
    @media (max-width:520px) { #pick #cards { grid-template-columns:minmax(0,1fr); gap:10px }
      #pick #cards .card { padding:13px 16px } #pick #cards h2 { margin:5px 0 } }
    @media (max-height:530px) { #pick .in { padding-block:10px } #pick .kick,#pick .tag { display:none }
      #pick h1 { font-size:19px; padding-inline:42px; margin-bottom:6px } }
    #human-stage { position:fixed; inset:0; width:100%; height:100%; max-height:none; max-width:none;
      margin:0; padding:0; border:0; background:#04070a; color:#d6e2e8; overflow:hidden }
    #human-stage::backdrop { background:#04070a }
    #human-frame { display:block; width:100%; height:100%; border:0 }
    #human-stage section { position:absolute; inset:0; display:grid; align-content:center; justify-items:center;
      gap:16px; text-align:center; background:#04070a; padding:24px; font:15px/1.5 var(--sans) }
    #human-stage section[hidden] { display:none }
    #human-stage button { min-height:44px; cursor:pointer; padding:10px 18px; font:inherit;
      border:1px solid #34d399; border-radius:10px; color:#b7f7df; background:#09221d }
  `;
  document.head.append(style);
  const choice = document.createElement('button');
  choice.id = 'human-choice';
  choice.className = 'card';
  choice.type = 'button';
  choice.setAttribute('aria-haspopup', 'dialog');
  choice.setAttribute('aria-labelledby', 'human-title');
  choice.setAttribute('aria-describedby', 'human-description');
  choice.innerHTML = '<span class="lbl">Specimen</span><h2 id="human-title">Human</h2>' +
    '<p id="human-description">Explore the heart, brain and other regions in 3D. Lift structures to see what lies beneath.</p>';
  cards.insertBefore(choice, cards.children[1] || null);

  choice.addEventListener('click', () => {
    if (document.getElementById('human-stage')) return;
    const stage = document.createElement('dialog');
    stage.id = 'human-stage';
    stage.setAttribute('aria-label', 'Human dissection');
    const frame = document.createElement('iframe');
    frame.id = 'human-frame';
    frame.title = 'Biology Entelloq · Human dissection';
    const notice = document.createElement('section');
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = 'Preparing the Human specimen…';
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = 'Back to specimens';
    notice.append(status, back);
    stage.append(frame, notice);
    frame.inert = true;
    let poll, timeout;
    const stopWaiting = () => { clearInterval(poll); clearTimeout(timeout); };
    function leave() {
      if (!stage.isConnected) return;
      stopWaiting();
      window.removeEventListener('message', receive);
      window.removeEventListener('pagehide', leave);
      stage.close();
      stage.remove();
      resume();
      choice.focus({preventScroll:true});
    }
    function receive(event) {
      if (frame.isConnected && event.origin === target.origin && event.source === frame.contentWindow && event.data?.huExit === true) leave();
    }
    function failed() {
      stopWaiting();
      frame.remove();
      notice.hidden = false;
      status.textContent = 'The Human specimen could not load. Check your connection and try again.';
      back.focus();
    }
    function ready() {
      try {
        const child = frame.contentWindow;
        if (child.location.href === 'about:blank') return;
        if (child.location.origin !== target.origin || child.location.pathname !== target.pathname ||
            !child.document.getElementById('desk')) return failed();
        if (child.HU_ready !== true) return;
        stopWaiting();
        notice.hidden = true;
        frame.inert = false;
        frame.focus();
      } catch (_) { failed(); }
    }
    if (!pause()) return;
    back.addEventListener('click', leave);
    stage.addEventListener('cancel', event => { event.preventDefault(); leave(); });
    stage.addEventListener('keydown', event => event.stopPropagation());
    window.addEventListener('message', receive);
    window.addEventListener('pagehide', leave, {once:true});
    frame.addEventListener('load', () => {
      if (!stage.isConnected || !frame.isConnected) return;
      clearInterval(poll);
      poll = setInterval(ready, 150);
      ready();
    });
    timeout = setTimeout(failed, 90000);
    frame.src = target.href;
    document.body.appendChild(stage);
    stage.showModal();
    back.focus();
  });
}
