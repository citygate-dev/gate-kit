// Citygate tunnel: the flight between two worlds. One fragment shader on a full-canvas triangle,
// no dependencies, no requests. Copy this file into your world or import it from Citygate.
//
//   import {createTunnel, playTunnel} from './citygate-tunnel.js';
//
//   await playTunnel();                    // leaving: cruise, boost, white-blue, then navigate
//   location.assign(jumpUrl);
//
//   playTunnel({arrive: true});            // arriving: come out of the light and slow down
//
//   const tunnel = createTunnel(canvas, {colors: {rim: '#4fb4ff', core: '#ff9a3c'}, speed: 1, density: 1});
//   tunnel.start();                        // cruise
//   tunnel.boost();                        // the gate opened
//   tunnel.flash(280);                     // fade to white-blue
//   tunnel.idle();                         // slow and dim, behind text
//   tunnel.cruise();                       // back to normal
//   tunnel.arrive();                       // out of the light, slowing to cruise
//   tunnel.stop(); tunnel.resize(); tunnel.destroy();
//
// The canvas is sized by your CSS. Colors are #rgb or #rrggbb. rim: the rings, deep: the dark
// between them, core: the far ring, streak: the stars, wisp: the haze near the edges.
// With prefers-reduced-motion the tunnel is one still frame and playTunnel resolves at once.

const TAU = Math.PI * 2;
const WRAP = 256;
const MAX_PIXELS = 2.1e6;
const DEFAULTS = {rim: '#4fb4ff', deep: '#041826', core: '#ff9a3c', streak: '#dcefff', wisp: '#a45cff'};
const SPEEDS = {idle: .07, cruise: 1, boost: 6.5};

const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform vec2 uDrift;
uniform float uTime, uTravel, uSpin, uRate, uWarp, uDim, uFlash, uRings, uPeriod, uStars;
uniform vec3 uRim, uDeep, uCore, uStreak, uWisp;
const float TAU = 6.28318530718;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p, vec2 per) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  vec2 a = mod(i, per), b = mod(i + 1., per);
  return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
}

void main() {
  float side = min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / side;
  float edge = length(p);
  p = (p - uDrift) * (1. - .2 * uWarp);
  float r = length(p) + 1e-4;
  float a = atan(p.y, p.x);
  float ang = a / TAU + .5;
  float z = .5 / (r + .035);
  float zt = z + uTravel;
  float sw = ang + uSpin + z * .028;
  float spiral = sw + z * .085;

  vec3 cyan = mix(uRim, vec3(.55, 1., 1.), .5);
  vec3 electric = uRim * vec3(.3, .55, 1.25);
  float core = .046 * (1. + .8 * uWarp);
  float fog = pow(smoothstep(core * 1.15, .46, r), .85);

  // Rings
  float bend = .16 * sin(TAU * sw + z * .9 + uTime * .31) + .06 * sin(TAU * 3. * sw - z * 1.7 + uTime * .53);
  float lump = noise(vec2(sw * 7., zt * .75), vec2(7., 192.)) - .5;
  float w = zt * uRings + bend + lump * .6;
  float id = mod(floor(w), uPeriod);
  float f = fract(w) - .5;
  float h1 = hash(vec2(id, 3.)), h2 = hash(vec2(id, 11.));
  float px = uRings * .5 / ((r + .035) * (r + .035) * side);
  float soft = max(.024 + .03 * h2 + .15 * uWarp, 1.1 * px);
  float line = exp(-f * f / (2. * soft * soft));
  float halo = exp(-f * f / (f > 0. ? .02 + .07 * h1 : .012));
  float torn = .3 + .95 * noise(vec2(sw * 10. + h1 * 10., id), vec2(10., uPeriod));
  float shimmer = .82 + .18 * sin(TAU * 5. * sw + uTime * 2.1 + h2 * 30.);
  float amp = (.22 + .78 * h1 * h1) * torn * shimmer * (1. + .5 * uWarp);
  vec3 ring = mix(electric, cyan, h2);
  vec3 col = fog * amp * (ring * halo * .55 + mix(cyan, vec3(1.), .45) * line * .85);

  // Fine rings between the main ones
  float w2 = w * 3. + 1.3 * lump;
  float f2 = fract(w2) - .5;
  float h3 = hash(vec2(mod(floor(w2), uPeriod * 3.), 23.));
  float soft2 = max(.05, 1.1 * px * 3.);
  col += fog * electric * exp(-f2 * f2 / (2. * soft2 * soft2)) * h3 * h3 * torn * .38 * (.05 / soft2) * (1. - uWarp);

  // Wall filaments
  float fil = noise(vec2(spiral * 72., zt * 1.25), vec2(72., 320.)) * .65 + noise(vec2(spiral * 23., zt * .5), vec2(23., 128.)) * .35;
  col += fog * electric * pow(fil, 4.) * (.45 + .6 * uWarp);

  // Plasma drifting along the walls
  float cloud = noise(vec2(spiral * 6., zt * .875), vec2(6., 224.)) * .6 + noise(vec2(spiral * 14. + 5., zt * 1.75), vec2(14., 448.)) * .4;
  float plasma = smoothstep(.42, .88, cloud);
  col += fog * mix(electric, cyan, plasma * .7) * plasma * .3;

  // Wisps
  float wn = noise(vec2(sw * 4., zt * .5), vec2(4., 128.)) * .6 + noise(vec2(sw * 9. + 3., zt), vec2(9., 256.)) * .4;
  col += uWisp * smoothstep(.46, .8, wn) * smoothstep(.2, .7, r) * .5;

  // Star streaks
  float len = .04 + .1 * uRate + .6 * uWarp;
  for (int layer = 0; layer < 3; layer++) {
    float fl = float(layer);
    float n = floor(uStars * (1. + fl * .7));
    float x = (ang + uSpin * .4 + fl * .37) * n;
    vec2 key = vec2(mod(floor(x), n), fl * 17. + 1.);
    float ha = hash(key), hb = hash(key + 5.3), hc = hash(key + 9.1);
    float arc = abs(fract(x) - .5 - (ha - .5) * .7) / n * TAU * r;
    float wide = (.75 + 3.2 * r) / side;
    float d = z * (.6 + fl * .45) - (.2 + 16. * (1. - fract(hb + uTravel / 16.)));
    float tail = smoothstep(-.015, 0., d) * pow(1. - smoothstep(0., len, d), 1.6);
    float star = smoothstep(wide, 0., arc) * tail * (.1 + 1.3 * hc * hc * hc) * smoothstep(.05, .22, r);
    col += mix(uStreak, cyan, hc * .5) * star * (1.5 + uWarp);
  }

  // Core
  float wob = 1. + .028 * sin(3. * a + uTime * 1.3) + .016 * sin(7. * a - uTime * 2.1);
  float dr = (r - core * wob) / core;
  vec3 hot = mix(uCore, vec3(1., .94, .8), .4);
  vec3 ember = uCore * vec3(1., .4, .2);
  col += hot * exp(-dr * dr / .014) * 1.2 + uCore * exp(-dr * dr / .12) * .55 + ember * exp(-abs(dr) * 1.9) * .55;
  col += electric * exp(-r * 7.5) * .28;

  col += uDeep * mix(.3, 1.15, smoothstep(0., .8, r));
  col = 1. - exp(-col * 1.4);
  col *= 1. - .4 * smoothstep(.5, 1.15, edge);
  col = mix(uDeep * .55, col, uDim);
  float glare = clamp(uFlash * 1.6 - r * .6 * (1. - uFlash), 0., 1.);
  col = mix(col, vec3(.84, .94, 1.), glare * glare * (3. - 2. * glare));
  gl_FragColor = vec4(col, 1.);
}`;

const UNIFORMS = ['uRes', 'uDrift', 'uTime', 'uTravel', 'uSpin', 'uRate', 'uWarp', 'uDim', 'uFlash', 'uRings', 'uPeriod', 'uStars', 'uRim', 'uDeep', 'uCore', 'uStreak', 'uWisp'];

function rgb(hex, fallback) {
  let s = typeof hex === 'string' ? hex.trim().replace(/^#/, '') : '';
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, c => c + c);
  if (!/^[0-9a-f]{6}$/i.test(s)) return fallback ? rgb(fallback) : [0, 0, 0];
  const n = parseInt(s, 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function program(gl) {
  const prog = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'shader');
    gl.attachShader(prog, shader);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  return Object.fromEntries(UNIFORMS.map(name => [name, gl.getUniformLocation(prog, name)]));
}

export function createTunnel(canvas, options = {}) {
  const colors = Object.fromEntries(Object.keys(DEFAULTS).map(key => [key, rgb(options.colors?.[key], DEFAULTS[key])]));
  const pace = Number.isFinite(options.speed) && options.speed > 0 ? options.speed : 1;
  const density = Math.max(.3, Math.min(3, Number.isFinite(options.density) ? options.density : 1));
  const rings = Math.max(.5, Math.round(3.25 * density * 8) / 8);
  const still = reducedMotion();

  const state = {rate: SPEEDS.cruise, warp: 0, dim: 1, flash: 0};
  const target = {rate: SPEEDS.cruise, warp: 0, dim: 1, flash: 0};
  let flashPerSecond = 4;
  let travel = Math.random() * WRAP, spin = Math.random() * 5, time = 0;
  let raf = 0, running = false, dead = false, last = 0, quality = 1;
  const watch = {frames: 0, sum: 0, before: 0, trial: 0, locked: false};
  let gl = null, ctx = null, uniforms = null;

  const attributes = {alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance'};
  function connect() {
    try {
      gl = canvas.getContext('webgl', attributes) || canvas.getContext('experimental-webgl', attributes);
      if (gl) uniforms = program(gl);
    } catch (error) {
      console.warn('Citygate tunnel: the shader did not start, the tunnel stays hidden.', error);
      uniforms = null;
      canvas.style.visibility = 'hidden';
    }
    if (!gl) ctx = canvas.getContext('2d');
  }

  function resize() {
    if (dead) return;
    const width = canvas.clientWidth || innerWidth, height = canvas.clientHeight || innerHeight;
    let scale = Math.min(2, devicePixelRatio || 1) * quality;
    scale *= Math.min(1, Math.sqrt(MAX_PIXELS / (width * height * scale * scale)));
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (gl) gl.viewport(0, 0, w, h);
    if (!running || still) draw();
  }

  function draw() {
    if (dead) return;
    if (gl && uniforms && !gl.isContextLost()) {
      gl.uniform2f(uniforms.uRes, canvas.width, canvas.height);
      gl.uniform2f(uniforms.uDrift, .014 * Math.sin(time * .37), .011 * Math.cos(time * .29));
      gl.uniform1f(uniforms.uTime, time);
      gl.uniform1f(uniforms.uTravel, travel);
      gl.uniform1f(uniforms.uSpin, spin);
      gl.uniform1f(uniforms.uRate, state.rate);
      gl.uniform1f(uniforms.uWarp, state.warp);
      gl.uniform1f(uniforms.uDim, state.dim);
      gl.uniform1f(uniforms.uFlash, state.flash);
      gl.uniform1f(uniforms.uRings, rings);
      gl.uniform1f(uniforms.uPeriod, WRAP * rings);
      gl.uniform1f(uniforms.uStars, Math.round(48 * density));
      for (const key of Object.keys(DEFAULTS)) gl.uniform3fv(uniforms['u' + key[0].toUpperCase() + key.slice(1)], colors[key]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (ctx) plain();
  }

  // Without WebGL: plain rings and streaks on a 2D canvas.
  function plain() {
    const w = canvas.width, h = canvas.height, side = Math.min(w, h), cx = w / 2, cy = h / 2;
    const css = (c, alpha) => `rgba(${c.map(v => Math.round(v * 255)).join(',')},${Math.max(0, Math.min(1, alpha))})`;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = css(colors.deep, 1);
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const phase = (travel * rings) % 1;
    for (let k = 0; k < 28; k++) {
      const radius = (.5 / ((k + 1 - phase) / rings) - .035) * side;
      if (radius < side * .07) break;
      const near = Math.min(1, radius / side / .46);
      ctx.strokeStyle = css(colors.rim, .5 * near * state.dim);
      ctx.lineWidth = Math.max(1, radius * radius / side * .12);
      ctx.beginPath(); ctx.arc(cx, cy, radius, 0, TAU); ctx.stroke();
    }
    ctx.lineWidth = Math.max(1, side * .002);
    for (let i = 0; i < 70; i++) {
      const angle = i * 2.399963 + spin * .4 * TAU;
      const zs = .3 + 16 * (1 - ((i * .6180339 + travel / 16) % 1));
      const from = (.5 / zs - .035) * side, to = (.5 / (zs + .04 + .1 * state.rate + .5 * state.warp) - .035) * side;
      if (to < side * .06) continue;
      ctx.strokeStyle = css(colors.streak, .7 * state.dim);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * from, cy + Math.sin(angle) * from);
      ctx.lineTo(cx + Math.cos(angle) * to, cy + Math.sin(angle) * to);
      ctx.stroke();
    }
    ctx.strokeStyle = css(colors.core, state.dim);
    ctx.lineWidth = side * .008;
    ctx.beginPath(); ctx.arc(cx, cy, side * .046, 0, TAU); ctx.stroke();
    if (state.flash > 0) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(214,240,255,${state.flash})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function step(dt) {
    const ease = (key, rate) => { state[key] += (target[key] - state[key]) * (1 - Math.exp(-rate * dt)); };
    ease('rate', target.rate > state.rate ? 5 : 2.4);
    ease('warp', target.warp > state.warp ? 4 : 2.4);
    ease('dim', 3.5);
    const gap = target.flash - state.flash;
    state.flash += Math.sign(gap) * Math.min(Math.abs(gap), flashPerSecond * dt);
    travel = (travel + state.rate * pace * .9 * dt) % WRAP;
    spin = (spin + (.008 + .014 * Math.min(state.rate, 3)) * dt) % 5;
    time = (time + dt) % (TAU * 100);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const elapsed = (now - last) / 1000;
    last = now;
    step(Math.min(.05, Math.max(0, elapsed)));
    draw();
    adapt(elapsed);
  }

  // Too slow for this device: render fewer pixels, the picture is soft and survives it. If fewer
  // pixels do not make frames come faster, the browser is pacing them and the cut is taken back.
  function adapt(elapsed) {
    if (watch.locked || ++watch.frames <= 20) return;
    watch.sum += Math.min(.1, elapsed);
    if (watch.frames < 60) return;
    const mean = watch.sum / 40;
    if (watch.trial) {
      if (mean > watch.before * .85) { quality = watch.trial; watch.locked = true; }
      watch.trial = 0;
      if (watch.locked) resize();
    } else if (mean > 1 / 45 && quality > .5) {
      watch.before = mean;
      watch.trial = quality;
      quality = Math.max(.5, quality * .7);
      resize();
    }
    watch.frames = 0;
    watch.sum = 0;
  }

  function play() {
    cancelAnimationFrame(raf);
    if (!running || dead || document.hidden) return;
    last = performance.now();
    watch.frames = 0;
    watch.sum = 0;
    raf = requestAnimationFrame(frame);
  }
  function visibility() { document.hidden ? cancelAnimationFrame(raf) : play(); }
  function lost(event) { event.preventDefault(); cancelAnimationFrame(raf); }
  function restored() { connect(); resize(); play(); }

  connect();
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  observer?.observe(canvas);
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', visibility);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  resize();

  const aim = (rate, warp, dim) => {
    Object.assign(target, {rate, warp, dim});
    if (still) { Object.assign(state, target); draw(); }
  };

  return {
    start() { if (dead) return; if (still) { draw(); return; } running = true; play(); },
    stop() { running = false; cancelAnimationFrame(raf); },
    cruise() { target.flash = 0; aim(SPEEDS.cruise, 0, 1); },
    idle() { target.flash = 0; aim(SPEEDS.idle, 0, .24); },
    boost() { aim(SPEEDS.boost, 1, 1); },
    arrive() {
      if (still) return;
      Object.assign(state, {rate: SPEEDS.boost, warp: 1, dim: 1, flash: 1});
      Object.assign(target, {rate: SPEEDS.cruise, warp: 0, dim: 1, flash: 0});
      flashPerSecond = 2.2;
    },
    flash(ms = 280) {
      if (still) return;
      target.flash = 1;
      flashPerSecond = 1000 / Math.max(16, ms);
    },
    resize,
    destroy() {
      if (dead) return;
      running = false;
      cancelAnimationFrame(raf);
      observer?.disconnect();
      removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', visibility);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      dead = true;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    },
    get reduced() { return still; },
  };
}

export function playTunnel({duration = 1600, colors, speed, density, parent = document.body, arrive = false} = {}) {
  if (reducedMotion() || !parent) return Promise.resolve();
  const total = Math.max(400, Number(duration) || 1600);
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', left: '0', top: '0', width: '100%', height: '100%', zIndex: '2147483647',
    display: 'block', background: '#041826', opacity: arrive ? '1' : '0', transition: 'opacity 180ms linear',
  });
  parent.append(canvas);
  const tunnel = createTunnel(canvas, {colors, speed, density});
  tunnel.start();
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const remove = () => { tunnel.destroy(); canvas.remove(); };
  const fadeOut = async ms => {
    canvas.style.transition = `opacity ${ms}ms ease-in`;
    canvas.style.opacity = '0';
    await wait(ms);
    remove();
  };

  if (arrive) {
    tunnel.arrive();
    const fade = Math.min(420, total * .4);
    return wait(total - fade).then(() => fadeOut(fade));
  }
  const flash = Math.min(300, total * .25);
  return (async () => {
    requestAnimationFrame(() => { canvas.style.opacity = '1'; });
    await wait(total * .38);
    tunnel.boost();
    await wait(total * .62 - flash);
    tunnel.flash(flash);
    await wait(flash);
    // Stay white-blue while the caller navigates away; clear the screen if it does not.
    wait(900).then(() => fadeOut(260));
  })();
}
