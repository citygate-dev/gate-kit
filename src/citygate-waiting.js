// Citygate waiting screen: the tunnel as a loading screen, with one line of status.
// It stays while your world loads, then comes out of the light when you say so. No dependencies.
//
//   import {showWaiting} from './citygate-waiting.js';
//
//   const waiting = showWaiting({text: 'Loading the town…'});
//   waiting.status('Streets and buildings');   // optional, as loading goes on
//   await loadWorld();
//   await waiting.done();                      // flash, fade out, removed
//
//   waiting.fail('Could not load the world.');  // or: stop the tunnel, keep the message on screen
//
// Options: text, colors (as for the tunnel), parent (default document.body), minimum (ms the
// screen stays at least, default 900, so a fast load does not flicker). With prefers-reduced-motion
// the tunnel is one still frame. Your world's heavy loading can pause the browser's main thread,
// and the tunnel with it; render it from a worker with OffscreenCanvas if that matters to you.
import {createTunnel} from './citygate-tunnel.js';

export function showWaiting({text = 'Loading…', colors, parent = document.body, minimum = 900} = {}) {
  const shown = performance.now();
  const box = document.createElement('div');
  box.setAttribute('role', 'status');
  box.setAttribute('aria-live', 'polite');
  Object.assign(box.style, {position: 'fixed', inset: '0', zIndex: '2147483646', background: '#041826', transition: 'opacity 320ms ease-in'});
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block'});
  const line = document.createElement('p');
  Object.assign(line.style, {
    position: 'absolute', left: '0', right: '0', bottom: 'max(28px, 6vh)', margin: '0', textAlign: 'center',
    font: '500 14px/1.4 system-ui, sans-serif', letterSpacing: '.04em', color: 'rgba(230, 242, 255, .86)',
    textShadow: '0 1px 8px rgba(0, 0, 0, .6)', padding: '0 20px',
  });
  line.textContent = text;
  box.append(canvas, line);
  parent.append(box);

  const tunnel = createTunnel(canvas, {colors});
  tunnel.start();
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  let finished = false;

  return {
    status(message) { if (!finished) line.textContent = message; },
    async done() {
      if (finished) return;
      finished = true;
      const left = minimum - (performance.now() - shown);
      if (left > 0) await wait(left);
      line.textContent = '';
      tunnel.boost();
      await wait(320);
      tunnel.flash(260);
      await wait(260);
      box.style.opacity = '0';
      await wait(340);
      tunnel.destroy();
      box.remove();
    },
    fail(message) {
      finished = true;
      tunnel.idle();
      line.textContent = message;
    },
    remove() { finished = true; tunnel.destroy(); box.remove(); },
  };
}
