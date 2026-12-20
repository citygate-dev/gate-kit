<p align="center">
  <a href="https://citygate.dev"><img src="https://raw.githubusercontent.com/citygate-dev/.github/main/profile/logo.png" alt="Citygate" width="96"></a>
</p>

<h1 align="center">Citygate gate kit</h1>

<p align="center">Optional visuals for worlds connected to Citygate: the dialing gate, the tunnel and a waiting screen.</p>

<p align="center">
  <a href="https://citygate.dev">Website</a> · <a href="https://citygate.dev/docs/">Docs</a> · <a href="https://citygate.dev/worlds/">Worlds</a> · <a href="https://discord.gg/QwhcDttCq">Discord</a>
</p>

Optional visuals for worlds connected to [Citygate](https://citygate.dev), the router between virtual worlds. Use any of them, change them, or draw your own: Citygate only needs a way for travelers to walk through a gate.

| File | What |
| --- | --- |
| `src/citygate-ring.js` | The default 3D gate for three.js: a stone ring with glyphs, chevrons and a rippling event horizon. Colors, size and glyphs are options. |
| `src/citygate-tunnel.js` | The flight between worlds: one fragment shader, no dependencies. Plays on leaving and on arriving. |
| `src/citygate-waiting.js` | The tunnel as a loading screen with a status line. Stays while your world loads, then comes out of the light. |
| `demo/` | A page for each, to try them in a browser. |

## Use

From a CDN, with no install:

```js
import {createRing} from 'https://citygate.dev/sdk/citygate-ring.js';
import {playTunnel} from 'https://citygate.dev/sdk/citygate-tunnel.js';
import {showWaiting} from 'https://citygate.dev/sdk/citygate-waiting.js';
```

Install the package with `npm install https://citygate.dev/downloads/citygate-gate-kit.tgz`. Then use `import {createRing} from 'citygate-gate-kit/ring'`. Type declarations ship with the package. For walk-through Three.js gates and React Three Fiber, see [engine integrations](https://citygate.dev/docs/build/engines/).

```js
// A gate in a three.js scene
const gate = createRing(THREE, {size: 4, preset: 'ring', horizon: '#4FB4FF', glow: '#FF9A3C'});
scene.add(gate.group);
renderer.setAnimationLoop(t => { gate.update(t / 1000, near, leaving); renderer.render(scene, camera); });

// The flight out, then leave through Citygate
await playTunnel();
Citygate.leave({world: 'my-world', gate: 'main'});

// A waiting screen while the world loads
const waiting = showWaiting({text: 'Loading the town…'});
await loadWorld();
await waiting.done();
```

Each file explains its options at the top. Everything respects `prefers-reduced-motion`.

The SDK, the one-tag gate and the avatar and item standards are in [citygate-dev/sdk](https://github.com/citygate-dev/sdk). Documentation: [citygate.dev/docs](https://citygate.dev/docs/).

## License

MIT.
