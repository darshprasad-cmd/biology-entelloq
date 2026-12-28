    if (manifest.delivery === 'web' && name === 'lab.html' && document.documentElement.hasAttribute('data-human-lab')) {
      // Keep the original lab and download independent. Mount only the small
      // picker integration here. Its separate WebGL scene opens on demand.
      const entry = new URL('dissection/entry.js', base);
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
