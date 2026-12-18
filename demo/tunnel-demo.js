import {createTunnel, playTunnel} from '../src/citygate-tunnel.js';

const $ = id => document.getElementById(id);
const stage = $('stage');
const demo = {tunnel: null, fps: 0, playTunnel};
window.demo = demo;

function build() {
  demo.tunnel?.destroy();
  const canvas = document.createElement('canvas');
  stage.replaceChildren(canvas);
  const speed = Number($('speed').value), density = Number($('density').value);
  $('speedOut').value = speed.toFixed(2);
  $('densityOut').value = density.toFixed(2);
  demo.tunnel = createTunnel(canvas, {speed, density});
  demo.tunnel.start();
}

for (const id of ['speed', 'density']) $(id).addEventListener('input', build);
for (const id of ['cruise', 'idle', 'boost', 'flash']) $(id).addEventListener('click', () => demo.tunnel[id]());
$('leave').addEventListener('click', () => playTunnel());
$('arrive').addEventListener('click', () => playTunnel({arrive: true}));

let count = 0, since = performance.now();
requestAnimationFrame(function tick(now) {
  count++;
  if (now - since >= 500) {
    demo.fps = Math.round(count * 1000 / (now - since));
    const canvas = stage.firstElementChild;
    $('fps').textContent = demo.tunnel.reduced ? 'Reduced motion: still frame' : `${demo.fps} fps · ${canvas.width}×${canvas.height}`;
    count = 0; since = now;
  }
  requestAnimationFrame(tick);
});

build();
