/* Authored section scopes share one host, origin and storage. The portable
 * build embeds files; the hosted build fetches content-addressed assets on use. */
(async function () {
  'use strict';
  const workspace = document.getElementById('bioq-workspace');
  const loading = document.getElementById('bioq-loading');
  const manifest = JSON.parse(document.getElementById('bioq-manifest').textContent);
  clearTimeout(window.__bioqOpeningTimer);
  document.getElementById('bioq-loading-message').textContent = 'Preparing your learning workspace…';
  const pages = new Map(), assets = new Map(), contexts = new WeakMap(), pendingFrames = new WeakMap();
  const synthetic = 'https://biology.entelloq.com/__single__/';
  const base = new URL('./', location.href);
  const sections = new Set(['home','learn','lessons','reason','labs','solve','explore','me','about','lab','universe']);
  const encode = value => JSON.stringify(value).replace(/</g, '\\u003c');
  const escapeRE = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // WindowProxy identity survives frame navigation, while its document changes.
  // Read the active document's context so a history-restored document cannot
  // inherit a newer document's route from the WeakMap.
  function contextFor(win) {
    try {return win.BioqContext || contexts.get(win);} catch (_) {return undefined;}
  }
  async function unpack(data) {
    const binary = atob(data), bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  }
  // These inert blocks arrive later in this same HTML response. No specimen is
  // decompressed until requested; the learning workspace can already run.
  for (const [path, entry] of Object.entries(manifest.assets)) if (entry.deferred) {
    const asset = {type:entry.type, elementId:entry.deferred, arrived:false};
    asset.available = new Promise((resolve, reject) => {asset.arrive=resolve; asset.fail=reject;});
    asset.available.catch(() => {}); // A truncated unused model is not an unhandled rejection.
    assets.set(path, asset);
  }
  for (const [path, entry] of Object.entries(manifest.assets)) if (entry.external) {
    const url = new URL(entry.external, base);
    if (url.origin !== base.origin) throw new Error('The workspace asset location is invalid.');
    assets.set(path, {type:entry.type, url:url.href, external:true});
  }
  function waitFor(promise, signal, win = window) {
    if (signal?.aborted) return Promise.reject(new win.DOMException('Request aborted', 'AbortError'));
    return new Promise((resolve, reject) => {
      const finish = (callback, value) => {clearTimeout(timer); signal?.removeEventListener('abort', abort); callback(value);};
      const abort = () => finish(reject, new win.DOMException('Request aborted', 'AbortError'));
      const timer = setTimeout(() => finish(reject, new Error('The specimen download is taking too long. Check your connection and try again.')), 90000);
      signal?.addEventListener('abort', abort, {once:true});
      promise.then(value => finish(resolve,value), error => finish(reject,error));
    });
  }
  async function assetBytes(asset, signal, win = window) {
    if (asset.bytes) return asset.bytes;
    if (asset.external) {
      if (signal?.aborted) throw new win.DOMException('Request aborted', 'AbortError');
      if (!asset.downloading) {
        const controller = new AbortController();
        let timeout;
        const transfer = fetch(asset.url, {signal:controller.signal}).then(response => {
          if (!response.ok) throw new Error('The learning resource could not download. Please try again.');
          return response.arrayBuffer();
        });
        const deadline = new Promise((_, reject) => {timeout = setTimeout(() => {
          controller.abort();
          reject(new Error('The learning resource download timed out. Please try again.'));
        }, 90000);});
        const download = Promise.race([transfer, deadline]).then(bytes => (asset.bytes = new Uint8Array(bytes)))
          .finally(() => clearTimeout(timeout));
        asset.downloading = download;
        // A failed request may be retried. One cancelled view must not cancel
        // a shared download still needed by another view.
        download.catch(() => {if (asset.downloading === download) asset.downloading = null;});
      }
      return waitFor(asset.downloading, signal, win);
    }
    await waitFor(asset.available, signal, win);
    // An abort can win between the arrival promise settling and this
    // continuation. Do not start a model decode for an already-cancelled visit.
    if (signal?.aborted) throw new win.DOMException('Request aborted', 'AbortError');
    if (!asset.decoding) asset.decoding = (async () => {
      const element = document.getElementById(asset.elementId);
      if (!element) throw new Error('The specimen download is incomplete. Please reload to try again.');
      try {
        asset.bytes = await unpack(element.textContent.trim());
        element.remove();
        return asset.bytes;
      } catch (_) {
        throw new Error('The specimen download could not be read. Please reload to try again.');
      }
    })();
    // Decoding is shared by later requests even if this caller stops waiting.
    asset.decoding.catch(() => {});
    return waitFor(asset.decoding, signal, win);
  }
  async function inBatches(entries, size, callback) {
    for (let i=0; i<entries.length; i+=size) await Promise.all(entries.slice(i,i+size).map(callback));
  }
  addEventListener('DOMContentLoaded', () => {
    for (const asset of assets.values()) if (asset.elementId && !asset.arrived)
      asset.fail(new Error('The specimen download was interrupted. Please reload to try again.'));
  }, {once:true});
  function logical(value, from = new URL('app.html', base).href) {
    try { return new URL(value, from); } catch (_) { return null; }
  }
  function localPath(value, from) {
    const url = logical(value, from);
    if (!url || !['http:', 'https:', 'file:'].includes(url.protocol)) return null;
    const ourOrigin = url.origin === base.origin;
    const packageOrigin = url.origin === 'https://biology.entelloq.com';
    if (!ourOrigin && !packageOrigin) return null;
    let pathname = decodeURIComponent(url.pathname);
    if (packageOrigin && pathname.startsWith('/__single__/')) return pathname.slice('/__single__/'.length);
    if (ourOrigin && pathname.startsWith(base.pathname)) pathname = pathname.slice(base.pathname.length);
    else if (packageOrigin) pathname = pathname.replace(/^\//, '');
    else return null;
    return pathname || 'index.html';
  }
  function resource(value, from) {
    const key = localPath(value, from);
    return assets.get(key)?.url || value;
  }
  function rewriteMarkup(markup, from) {
    return String(markup).replace(/(\b(?:src|href|poster)\s*=\s*)(["'])([^"']*)\2/gi,
      (_, prefix, quote, value) => prefix + quote + resource(value, from) + quote)
      .replace(/url\((['"]?)([^'"()]+)\1\)/gi, (_, quote, value) => 'url(' + quote + resource(value, from) + quote + ')');
  }
  function routeFor(url) {
    const key = localPath(url.href);
    if (key === 'index.html') return url.hash ? '#landing/' + url.hash.slice(1) : '';
    if (key === 'app.html') return url.hash || '#home';
    if (pages.has(key)) return '#' + key.replace(/\.html$/, '') + (url.hash ? '/' + url.hash.slice(1) : '');
    return null;
  }
  function setOuter(hash, mode, state) {
    const url = location.pathname + location.search + hash;
    if (mode === 'replace' || location.hash === hash) history.replaceState(state, '', url);
    else history.pushState(state, '', url);
  }
  function ownsNavigation(context) {
    if (!context || context.superseded) return false;
    const frame = context.frame;
    if (frame?.isConnected === false) return false;
    if (!frame || frame === workspace) return true;
    const owner = contextFor(frame.ownerDocument.defaultView);
    if (owner && !ownsNavigation(owner)) return false;
    // Home and immersive routes retain the reading frame. Its queued callbacks
    // may finish, but only the selected section may change the package route.
    return frame.id !== 'viewFrame' || owner?.page !== 'app.html' ||
      owner.url.hash.slice(1).split('/')[0] === context.page.replace(/\.html$/, '');
  }
  function commit(win, url, mode = 'push', state = null) {
    const context = contextFor(win);
    if (!ownsNavigation(context)) return;
    context.url = url;
    if (context.restoring) return;
    const hash = routeFor(url);
    // Nested dissection views must not replace their owning notebook route.
    if (hash !== null && (context.frame === workspace || /\/(learn|lessons|reason|labs|solve|explore|me|about)\.html$/.test(url.pathname))) {
      setOuter(hash, mode, state);
      const app = contextFor(workspace.contentWindow);
      if (app && app !== context && app.page === 'app.html') app.url.hash = hash;
    }
  }
  function render(name, route) {
    let html = pages.get(name);
    if (!html) throw new Error('The embedded section is missing: ' + name);
    if (manifest.delivery === 'web') html = html.replace('data-bioq-offline-download hidden', 'data-bioq-offline-download download href="' + new URL('downloads/biology-entelloq-offline.html', base).href + '"');
    // Replace complete local asset literals in HTML, inline CSS and JavaScript.
    // GLB URLs remain relative for the existing validating fetch boundary.
    for (const [path, asset] of assets) {
      if (/\.(?:glb|js)$/.test(path)) continue;
      const expression = new RegExp('(["\'\\(])(?:\\./)?' + escapeRE(path) + '(?=["\'\\)])', 'g');
      html = html.replace(expression, (_, prefix) => prefix + asset.url);
    }
    const moduleMap = {};
    for (const [path, asset] of assets) if (path.endsWith('.js')) {
      moduleMap[synthetic + path] = asset.url;
      if (path.startsWith('src/single-file/vendor/three-addons/')) moduleMap['three/addons/' + path.slice('src/single-file/vendor/three-addons/'.length)] = asset.url;
    }
    let importmap = false;
    html = html.replace(/(<script\b[^>]*type=["']importmap["'][^>]*>)([\s\S]*?)(<\/script>)/i, (_, start, body, end) => {
      const map = JSON.parse(body); map.imports = {...map.imports, ...moduleMap}; importmap = true;
      return start + encode(map) + end;
    });
    const bootstrap = '<base href=' + encode(base.href) + '><script>window.__BIOQ_ROUTE__=' + encode(route) + ';\n' + manifest.bridge.replace(/<\/script/gi, '<\\/script') + '<\/script>';
    html = html.replace(/<head\b[^>]*>/i, match => match + bootstrap + (importmap ? '' : '<script type="importmap">' + encode({imports:moduleMap}) + '<\/script>'));
    return html;
  }
  function readingReady(win, context) {
    const frame = context.frame, doc = win.document, source = frame?.getAttribute('src');
    if (frame?.id !== 'viewFrame' || !['learn.html','lessons.html','reason.html','labs.html','solve.html','explore.html','me.html','about.html'].includes(context.page)) return;
    // A reading document is usable after its authored DOMContentLoaded handlers.
    // Images and optional services can keep native iframe load pending much longer.
    // Keep the shell's existing nonempty-document check and failure deadline; only
    // hand it the ready document, never a stale navigation or an immersive world.
    setTimeout(() => {
      if (!context.ready || !frame.isConnected || frame.contentWindow !== win || contextFor(win) !== context || frame.getAttribute('src') !== source || win.document !== doc) return;
      frame.dispatchEvent(new frame.ownerDocument.defaultView.Event('load'));
    }, 0);
  }
  function loadFrame(frame, value, native) {
    pendingFrames.delete(frame);
    const owner = contextFor(frame.ownerDocument.defaultView);
    const url = logical(value, owner?.url.href);
    const name = url && localPath(url.href);
    if (!pages.has(name)) return false;
    const old = contextFor(frame.contentWindow);
    if (old && old.page === name && old.url.search === url.search && old.url.hash !== url.hash && old.ready) {
      const oldURL = old.url.href; old.url = url;
      frame.contentWindow.dispatchEvent(new frame.contentWindow.HashChangeEvent('hashchange', {oldURL,newURL:url.href}));
      if (frame.id === 'viewFrame') readingReady(frame.contentWindow, old);
      if (frame.id === 'launchFrame') queueMicrotask(() => frame.dispatchEvent(new frame.ownerDocument.defaultView.Event('load')));
      return true;
    }
    // Invalidate a queued ready signal even when a forced reload uses the same URL.
    if (old) {old.ready = false; old.superseded = true;}
    // srcdoc takes precedence over src. Keep src as a logical identity for the
    // existing validated frame bridges and MutationObservers, without a fetch.
    const mount = () => {
      native.setAttribute.call(frame, 'srcdoc', render(name, url.href));
      native.setAttribute.call(frame, 'src', url.href);
    };
    const frog = name === 'lab.html' && assets.get('assets/specimens/frog.glb');
    if (frog && !frog.bytes) {
      const request = {}; pendingFrames.set(frame,request);
      const label = frame.ownerDocument.querySelector('#launchLoad > div > div');
      if (label) label.textContent = 'Downloading the frog specimen… You can return to your lessons while it loads.';
      assetBytes(frog).then(() => {
        if (pendingFrames.get(frame) !== request || !frame.isConnected) return;
        pendingFrames.delete(frame); if (label) label.textContent = 'Entering…'; mount();
      }, error => {
        if (pendingFrames.get(frame) !== request || !frame.isConnected) return;
        pendingFrames.delete(frame);
        const message = String(error.message).replace(/[&<>]/g, value => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[value]));
        native.setAttribute.call(frame,'srcdoc','<!doctype html><meta charset="utf-8"><body style="background:#081016;color:#e8f1f3;font:16px system-ui;padding:10vh 8vw"><main role="alert"><h1>The specimen could not open</h1><p>'+message+'</p><button onclick="top.location.reload()" style="font:inherit;padding:12px 18px">Try again</button></main>');
      });
    } else mount();
    return true;
  }
  function navigate(win, value, mode = 'push') {
    const context = contextFor(win);
    // Consume outgoing-document callbacks; falling through would navigate the
    // native iframe after its replacement has already become the route owner.
    if (context && !ownsNavigation(context)) return true;
    const url = logical(value, context?.url.href);
    const name = url && localPath(url.href);
    if (!pages.has(name)) return false;
    const route = routeFor(url);
    setOuter(route || '', mode);
    showRoute(false, name === 'app.html' ? url.search : '');
    return true;
  }
  function showRoute(fromHistory, search = '') {
    const hash = location.hash;
    const section = hash.slice(1).split('/')[0];
    const landing = !hash || hash.startsWith('#landing/') || !sections.has(section);
    const name = landing ? 'index.html' : 'app.html';
    const route = new URL(name + (search || location.search), base);
    route.hash = landing ? (hash.startsWith('#landing/') ? '#' + hash.slice(9) : hash) : hash;
    const current = contextFor(workspace.contentWindow);
    if (current?.page === name && current.ready && current.url.search === route.search) {
      if (current.url.hash !== route.hash || fromHistory) {
        const oldURL = current.url.href;
        const target = workspace.contentWindow;
        // The authored shell ignores hashchange while an immersive overlay is
        // open. Close that owner before restoring a route, without letting its
        // cleanup replace the browser history entry being restored.
        current.restoring = true;
        try {
          if (name === 'app.html' && target.document.getElementById('launcher')?.classList.contains('on')) target.dispatchEvent(new target.KeyboardEvent('keydown', {key:'Escape'}));
          current.url = route;
          target.dispatchEvent(fromHistory ? new target.PopStateEvent('popstate', {state:history.state}) : new target.HashChangeEvent('hashchange',{oldURL,newURL:route.href}));
          // Child-owned mode changes do not alter the authored shell's cached
          // loadedSrc. Back can therefore hit its no-op branch even though the
          // active child's hash differs. Reconcile only an already-ready view;
          // a pending document load will receive its route in its bootstrap.
          const view = target.document.getElementById('viewFrame');
          const child = view && contextFor(view.contentWindow);
          if (child?.ready && child.page === section + '.html' && view.classList.contains('on') && !target.document.getElementById('skel')?.classList.contains('on')) {
            const next = new URL(child.url.href); next.hash = hash.slice(section.length + 2);
            if (next.hash !== child.url.hash) {
              const childOldURL = child.url.href; child.url = next;
              view.contentWindow.dispatchEvent(new view.contentWindow.HashChangeEvent('hashchange',{oldURL:childOldURL,newURL:next.href}));
            }
          }
        } finally {current.restoring = false;}
        if (landing && route.hash) target.document.getElementById(route.hash.slice(1))?.scrollIntoView();
      }
      return;
    }
    if (current) {current.ready = false; current.superseded = true;}
    workspace.srcdoc = render(name, route.href);
  }
  window.BioqPackage = {
    contexts, resource, rewriteMarkup, loadFrame, commit, navigate,
    assetReady(path) {
      const asset = assets.get(path);
      if (!asset?.elementId || !document.getElementById(asset.elementId)) return;
      asset.arrived = true; asset.arrive();
    },
    connect(win, route) {
      const url = new URL(route), page = localPath(route);
      const context = {url, page, frame:win.frameElement, ready:false}; contexts.set(win, context);
      win.BioqContext = context;
      win.addEventListener('DOMContentLoaded', () => {
        if (context.superseded) return;
        context.ready = true;
        readingReady(win, context);
        if (context.frame === workspace) { document.title = win.document.title || 'Biology Entelloq'; loading.hidden = true; }
        if (context.url.hash) win.document.getElementById(context.url.hash.slice(1))?.scrollIntoView();
      }, {once:true});
      return context;
    },
    async fetch(win, input, options, nativeFetch) {
      const value = typeof input === 'string' || input instanceof URL ? String(input) : input.url;
      const path = localPath(value, contextFor(win)?.url.href), asset = assets.get(path);
      if (!asset) return nativeFetch(input, options);
      const signal = options?.signal || input?.signal;
      if (signal?.aborted) throw new win.DOMException('Request aborted', 'AbortError');
      const bytes = await assetBytes(asset,signal,win);
      if (signal?.aborted) throw new win.DOMException('Request aborted', 'AbortError');
      return new win.Response(bytes, {headers:{'Content-Type':asset.type,'Content-Length':String(bytes.byteLength)}});
    }
  };
  try {
    if (!window.DecompressionStream) throw new Error('Please open this file in a current version of Chrome, Edge, Firefox or Safari.');
    await inBatches(Object.entries(manifest.assets).filter(([,entry]) => !entry.deferred && !entry.external), 8, async ([path, entry]) => {
      const bytes = await unpack(entry.data);
      assets.set(path, {bytes,type:entry.type,url:URL.createObjectURL(new Blob([bytes], {type:entry.type}))});
    });
    await inBatches(Object.entries(manifest.pages), 3, async ([name, data]) => pages.set(name, new TextDecoder().decode(await unpack(data))));
    document.getElementById('bioq-manifest').remove();
    delete manifest.assets; delete manifest.pages;
    addEventListener('popstate', () => showRoute(true));
    // Hash-only links from outside the app are restored without a new visit.
    addEventListener('hashchange', () => showRoute(false));
    showRoute(false);
  } catch (error) {
    document.getElementById('bioq-loading-message').textContent = 'The workspace could not open. ' + error.message;
    document.getElementById('bioq-retry').hidden = false;
    console.error(error);
  }
})();
