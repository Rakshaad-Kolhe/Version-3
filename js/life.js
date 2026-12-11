// "Life" — a Gray–Scott reaction–diffusion simulation on the GPU.
// Two virtual chemicals react and diffuse; depending on two rates (feed f, kill k) the same equations grow
// dividing cells, coral-like branches, fingerprint ridges or labyrinths — the patterns of living things.
// Chaitanya feeds four kingdoms of life; each kingdom gets the pattern regime that suits it.
import * as THREE from 'three';

export const REGIMES = {
  microbes: { f: 0.0300, k: 0.0620 },   // colonies: spots that grow and divide
  plants:   { f: 0.0545, k: 0.0620 },   // coral: branching growth
  animals:  { f: 0.0460, k: 0.0630 },   // segments: coat markings
  people:   { f: 0.0300, k: 0.0570 },   // ridges: a fingerprint
};

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const SIM = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uState; uniform vec2 uTexel; uniform float uF, uK;
uniform vec3 uBrush; // xy in uv, z = radius (0 = off)
uniform float uAspect;
void main(){
  vec2 c = texture2D(uState, vUv).rg;
  vec2 lap = -c
    + 0.2  * (texture2D(uState, vUv + vec2(uTexel.x, 0.)).rg + texture2D(uState, vUv - vec2(uTexel.x, 0.)).rg
            + texture2D(uState, vUv + vec2(0., uTexel.y)).rg + texture2D(uState, vUv - vec2(0., uTexel.y)).rg)
    + 0.05 * (texture2D(uState, vUv + uTexel).rg + texture2D(uState, vUv - uTexel).rg
            + texture2D(uState, vUv + vec2(uTexel.x, -uTexel.y)).rg + texture2D(uState, vUv + vec2(-uTexel.x, uTexel.y)).rg);
  float a = c.r, b = c.g, abb = a * b * b;
  float na = a + (1.0 * lap.r - abb + uF * (1.0 - a));
  float nb = b + (0.5 * lap.g + abb - (uK + uF) * b);
  if (uBrush.z > 0.0) {
    vec2 d = vUv - uBrush.xy; d.x *= uAspect;
    if (length(d) < uBrush.z) nb = 0.9;
  }
  gl_FragColor = vec4(clamp(na, 0., 1.), clamp(nb, 0., 1.), 0., 1.);
}`;

const SHOW = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uState; uniform vec2 uTexel;
uniform vec3 uInk, uSun, uLight;
void main(){
  float b = texture2D(uState, vUv).g;
  // relief: treat B as height, shade by its gradient so the growth reads as a raised, living surface
  float bx = texture2D(uState, vUv + vec2(uTexel.x, 0.)).g - texture2D(uState, vUv - vec2(uTexel.x, 0.)).g;
  float by = texture2D(uState, vUv + vec2(0., uTexel.y)).g - texture2D(uState, vUv - vec2(0., uTexel.y)).g;
  vec3 n = normalize(vec3(-bx * 6.0, -by * 6.0, 1.0));
  float diff = clamp(dot(n, normalize(vec3(-0.5, 0.6, 0.8))), 0.0, 1.0);
  float t = smoothstep(0.12, 0.32, b);
  vec3 col = mix(uInk, uSun, t);
  col *= 0.72 + 0.42 * diff;
  col = mix(col, uLight, smoothstep(0.34, 0.46, b) * 0.55);  // bright crest of each ridge
  gl_FragColor = vec4(col, 1.0);
}`;

export function createLife(canvas, { scale = 0.33, steps = 12, regime = 'microbes', colors, seed = 'random' } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  const gl = renderer.getContext();
  if (!gl) return null;
  renderer.setPixelRatio(1);

  const cam = new THREE.Camera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const scene = new THREE.Scene(); scene.add(quad);
  const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false };
  let rtA, rtB, W = 2, H = 2;
  const simMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SIM, uniforms: { uState: { value: null }, uTexel: { value: new THREE.Vector2() }, uF: { value: 0 }, uK: { value: 0 }, uBrush: { value: new THREE.Vector3() }, uAspect: { value: 1 } } });
  const C = colors || { ink: '#14162E', sun: '#F4A900', light: '#FFE7A8' };
  const showMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SHOW, uniforms: { uState: { value: null }, uTexel: { value: new THREE.Vector2() }, uInk: { value: new THREE.Color(C.ink) }, uSun: { value: new THREE.Color(C.sun) }, uLight: { value: new THREE.Color(C.light) } } });
  // colours are written straight to the canvas (no tone mapping), so keep them in sRGB
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  ['uInk', 'uSun', 'uLight'].forEach(k => showMat.uniforms[k].value.convertLinearToSRGB());

  const target = { ...REGIMES[regime] }; const cur = { ...target };
  let brush = null, running = true, visible = true, sprinkle = 0;
  let sd = 99; const srand = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);

  function seedState(w, h) {
    const data = new Uint16Array(w * h * 4);
    const toHalf = THREE.DataUtils.toHalfFloat;
    const one = toHalf(1), zero = toHalf(0), hi = toHalf(0.9);
    for (let i = 0; i < w * h; i++) { data[i * 4] = one; data[i * 4 + 1] = zero; data[i * 4 + 3] = one; }
    const put = (cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y > r * r) continue; const px = (cx + x + w) % w, py = (cy + y + h) % h; data[(py * w + px) * 4 + 1] = hi; } };
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const n = seed === 'sparse' ? 10 : Math.round(w * h / 1400);
    for (let i = 0; i < n; i++) put(Math.floor(rnd() * w), Math.floor(rnd() * h), 2 + Math.floor(rnd() * 3));
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    tex.needsUpdate = true; return tex;
  }
  function resize() {
    const cw = canvas.clientWidth || 300, ch = canvas.clientHeight || 300;
    renderer.setSize(cw, ch, false);
    const w = Math.max(64, Math.round(cw * scale)), h = Math.max(64, Math.round(ch * scale));
    if (w === W && h === H) return;
    W = w; H = h;
    rtA && rtA.dispose(); rtB && rtB.dispose();
    rtA = new THREE.WebGLRenderTarget(W, H, rtOpts); rtB = new THREE.WebGLRenderTarget(W, H, rtOpts);
    // copy a fresh seed into rtA
    const copy = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'precision highp float; varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, vUv); }', uniforms: { t: { value: seedState(W, H) } } });
    quad.material = copy; renderer.setRenderTarget(rtA); renderer.render(scene, cam); renderer.setRenderTarget(null);
    copy.uniforms.t.value.dispose(); copy.dispose();
    simMat.uniforms.uTexel.value.set(1 / W, 1 / H); showMat.uniforms.uTexel.value.set(1 / W, 1 / H);
    simMat.uniforms.uAspect.value = W / H;
  }
  function step(n) {
    quad.material = simMat;
    for (let i = 0; i < n; i++) {
      cur.f += (target.f - cur.f) * 0.02; cur.k += (target.k - cur.k) * 0.02;   // regimes blend, they don't jump
      simMat.uniforms.uF.value = cur.f; simMat.uniforms.uK.value = cur.k;
      simMat.uniforms.uState.value = rtA.texture;
      if (sprinkle > 0) { sprinkle--; simMat.uniforms.uBrush.value.set(srand(), srand(), 0.006 + srand() * 0.006); }   // scatter new colonies
      else simMat.uniforms.uBrush.value.set(brush ? brush.x : 0, brush ? brush.y : 0, brush && i % 3 === 0 ? brush.r : 0);
      renderer.setRenderTarget(rtB); renderer.render(scene, cam);
      [rtA, rtB] = [rtB, rtA];
    }
    renderer.setRenderTarget(null);
  }
  function draw() { quad.material = showMat; showMat.uniforms.uState.value = rtA.texture; renderer.render(scene, cam); }
  function loop() {
    raf = requestAnimationFrame(loop);
    if (!running || !visible) return;
    step(steps); draw();
  }
  resize();
  let raf = requestAnimationFrame(loop);
  addEventListener('resize', resize);

  return {
    // a new regime gets fresh seed colonies everywhere, so the new form always grows back in
    setRegime(name) { Object.assign(target, REGIMES[name]); sprinkle = Math.round(40 + (W * H) / 4000); },
    setBrush(x, y, r = 0.012) { brush = x == null ? null : { x, y, r }; },
    warm(n) { step(n); draw(); },          // advance without animating (reduced motion, thumbnails)
    setRunning(v) { running = v; },
    setSteps(n) { steps = n; },
    setVisible(v) { visible = v; },
    canvas, renderer,
    destroy() { cancelAnimationFrame(raf); renderer.dispose(); },
  };
}
