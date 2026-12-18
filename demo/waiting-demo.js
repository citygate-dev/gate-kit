import {showWaiting} from '../src/citygate-waiting.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

document.getElementById('run').addEventListener('click', async () => {
  const waiting = showWaiting({text: 'Loading the world…'});
  for (const step of ['Terrain', 'Streets and buildings', 'Trees and lights', 'Almost there']) {
    await wait(1000);
    waiting.status(step);
  }
  await waiting.done();
});

document.getElementById('fail').addEventListener('click', async () => {
  const waiting = showWaiting({text: 'Loading the world…'});
  await wait(1500);
  waiting.fail('The world could not be loaded. Close this to go back.');
  await wait(2500);
  waiting.remove();
});
