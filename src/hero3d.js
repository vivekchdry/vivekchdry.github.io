// 3D hero: a holographic "player card" (built from your photo and data) floating over a neon grid,
// with particles and orbit rings. It follows the pointer, flips on click, spins when dragged,
// and drifts away as you scroll. Only loaded when WebGL2 works and motion is allowed.
import * as THREE from "three";
import { gsap } from "gsap";

const CARD_W = 1, CARD_H = 1.4;

function loadImage(src) {
  return new Promise((res) => {
    if (!src) return res(null);
    const img = new Image();
    img.onload = () => res(img); img.onerror = () => res(null);
    img.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// Theme colours come from CSS (often oklch); a 1x1 canvas turns them into plain rgb that Three.js understands.
function cssVar(name, fallback) {
  const c = document.createElement("canvas"); c.width = c.height = 1;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (v) x.fillStyle = v;
  x.fillRect(0, 0, 1, 1);
  const [r, g, b] = x.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}

async function cardTextures(data) {
  await Promise.all([document.fonts.load('700 64px "Chakra Petch"'), document.fonts.load('600 24px "JetBrains Mono"')]).catch(() => {});
  const photo = await loadImage(data.photo);
  const W = 640, H = 896, R = 34;
  const cyan = cssVar("--cyan", "#00f0ff"), pink = cssVar("--pink", "#ff2bd6"), violet = cssVar("--violet", "#8b5cf6");
  const display = '"Chakra Petch", "Space Grotesk", sans-serif', mono = '"JetBrains Mono", monospace';

  const frame = (ctx) => {
    ctx.save(); roundRect(ctx, 6, 6, W - 12, H - 12, R); ctx.clip();
    const bg = ctx.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#0b0d1f"); bg.addColorStop(1, "#160b2b");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .08; ctx.strokeStyle = "#fff";
    for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.restore(); ctx.globalAlpha = 1;
    const edge = ctx.createLinearGradient(0, 0, W, H); edge.addColorStop(0, cyan); edge.addColorStop(.55, violet); edge.addColorStop(1, pink);
    ctx.lineWidth = 8; ctx.strokeStyle = edge; roundRect(ctx, 6, 6, W - 12, H - 12, R); ctx.stroke();
  };

  // front
  const f = document.createElement("canvas"); f.width = W; f.height = H;
  const ctx = f.getContext("2d");
  frame(ctx);
  ctx.fillStyle = cyan; ctx.font = `600 22px ${mono}`; ctx.textBaseline = "top";
  ctx.fillText("PLAYER 1", 44, 40);
  ctx.textAlign = "right"; ctx.fillText(data.badge ? data.badge.replace(/^.*·\s*/, "").toUpperCase() : "", W - 44, 40); ctx.textAlign = "left";
  const px = 44, py = 84, pw = W - 88, ph = 430;
  ctx.save(); roundRect(ctx, px, py, pw, ph, 18); ctx.clip();
  if (photo) {
    const s = Math.max(pw / photo.width, ph / photo.height);
    const dw = photo.width * s, dh = photo.height * s;
    ctx.drawImage(photo, px + (pw - dw) / 2, py + (ph - dh) / 2.6, dw, dh);
  } else { ctx.fillStyle = "#1d2040"; ctx.fillRect(px, py, pw, ph); }
  const shade = ctx.createLinearGradient(0, py + ph * .6, 0, py + ph); shade.addColorStop(0, "rgba(5,6,13,0)"); shade.addColorStop(1, "rgba(5,6,13,.85)");
  ctx.fillStyle = shade; ctx.fillRect(px, py, pw, ph); ctx.restore();
  ctx.strokeStyle = cyan; ctx.lineWidth = 3;
  for (const [x, y, dx, dy] of [[px, py, 1, 1], [px + pw, py, -1, 1], [px, py + ph, 1, -1], [px + pw, py + ph, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x + dx * 34, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * 34); ctx.stroke();
  }
  ctx.fillStyle = "#fff"; ctx.font = `700 56px ${display}`;
  const name = (data.name || "").toUpperCase();
  let size = 56; while (ctx.measureText(name).width > W - 88 && size > 30) { size -= 2; ctx.font = `700 ${size}px ${display}`; }
  ctx.fillText(name, 44, 540);
  ctx.fillStyle = cyan; ctx.font = `600 24px ${mono}`; ctx.fillText((data.title || "").toUpperCase(), 44, 610);
  ctx.font = `400 21px ${mono}`;
  (data.lines || []).slice(0, 5).forEach((line, i) => {
    ctx.fillStyle = i % 2 ? pink : "rgba(255,255,255,.82)";
    ctx.fillText(`▸ ${line}`, 44, 660 + i * 36);
  });

  // back
  const b = document.createElement("canvas"); b.width = W; b.height = H;
  const bx = b.getContext("2d");
  frame(bx);
  bx.strokeStyle = violet; bx.globalAlpha = .35; bx.lineWidth = 2;
  for (let y = -40, row = 0; y < H + 40; y += 52, row++) for (let x = (row % 2) * 30 - 30; x < W + 30; x += 60) {
    bx.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; bx.lineTo(x + 26 * Math.cos(a), y + 26 * Math.sin(a)); } bx.closePath(); bx.stroke();
  }
  bx.globalAlpha = 1; bx.textAlign = "center"; bx.textBaseline = "middle";
  bx.fillStyle = "#fff"; bx.shadowColor = cyan; bx.shadowBlur = 30; bx.font = `700 190px ${display}`;
  bx.fillText(data.back || "", W / 2, H / 2 - 20);
  bx.shadowBlur = 0; bx.fillStyle = cyan; bx.font = `600 26px ${mono}`; bx.fillText("GAME DEV", W / 2, H / 2 + 120);

  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { front: tex(f), back: tex(b) };
}

const holoVert = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const holoFrag = /* glsl */`
  uniform sampler2D map; uniform float uTime; uniform vec2 uTilt; uniform float uOpacity; uniform float uFoil;
  varying vec2 vUv;
  void main() {
    vec4 tex = texture2D(map, vUv);
    float h = fract(vUv.x * .7 + vUv.y * .5 + uTilt.x * .6 + uTilt.y * .4 + uTime * .02);
    vec3 iri = .5 + .5 * cos(6.2831 * (h + vec3(0., .33, .67)));
    float sheen = .5 + .5 * sin((vUv.x + vUv.y) * 5.0 + (uTilt.x + uTilt.y) * 4.0);
    vec3 col = tex.rgb + iri * uFoil * sheen * tex.a;
    float band = vUv.x * .8 + vUv.y * .6 - fract(uTime * .12) * 3.0 + 1.0;
    col += smoothstep(.09, 0., abs(band)) * .16 * tex.a;
    col *= .94 + .06 * sin(vUv.y * 900.);
    gl_FragColor = vec4(col, tex.a * uOpacity);
    #include <colorspace_fragment>
  }`;

const gridFrag = /* glsl */`
  uniform float uTime; uniform vec3 uC1; uniform vec3 uC2; uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 80.0; p.y += uTime * 1.2;
    vec2 g = abs(fract(p - .5) - .5) / fwidth(p);
    float line = 1.0 - min(min(g.x, g.y), 1.0);
    float d = distance(vUv, vec2(.5, .5));
    float fade = smoothstep(.5, .05, d) * smoothstep(.0, .2, vUv.y);
    vec3 col = mix(uC1, uC2, vUv.y);
    gl_FragColor = vec4(col, line * fade * .55 * uOpacity);
  }`;

function dotTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.3, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export async function start({ canvas, stage, hero }) {
  const data = JSON.parse(stage.dataset.card || "{}");
  const small = innerWidth < 820;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  camera.position.set(0, 0.4, 9);

  const cyan = new THREE.Color(cssVar("--cyan", "#00f0ff")), pink = new THREE.Color(cssVar("--pink", "#ff2bd6")), violet = new THREE.Color(cssVar("--violet", "#8b5cf6"));

  // card
  const { front, back } = await cardTextures(data);
  const mkMat = (map) => new THREE.ShaderMaterial({ vertexShader: holoVert, fragmentShader: holoFrag, transparent: true,
    uniforms: { map: { value: map }, uTime: { value: 0 }, uTilt: { value: new THREE.Vector2() }, uOpacity: { value: 1 }, uFoil: { value: .09 } } });
  const frontMat = mkMat(front), backMat = mkMat(back);
  const card = new THREE.Group();
  const flip = new THREE.Group(); card.add(flip);
  // a real card has thickness: an extruded rounded edge with a neon gradient, faces on either side
  const DEPTH = 0.05, EW = CARD_W * 628 / 640, EH = CARD_H * 884 / 896, ER = CARD_W * 34 / 640;
  const shape = new THREE.Shape();
  shape.moveTo(-EW / 2 + ER, -EH / 2); shape.lineTo(EW / 2 - ER, -EH / 2); shape.quadraticCurveTo(EW / 2, -EH / 2, EW / 2, -EH / 2 + ER);
  shape.lineTo(EW / 2, EH / 2 - ER); shape.quadraticCurveTo(EW / 2, EH / 2, EW / 2 - ER, EH / 2);
  shape.lineTo(-EW / 2 + ER, EH / 2); shape.quadraticCurveTo(-EW / 2, EH / 2, -EW / 2, EH / 2 - ER);
  shape.lineTo(-EW / 2, -EH / 2 + ER); shape.quadraticCurveTo(-EW / 2, -EH / 2, -EW / 2 + ER, -EH / 2);
  const edgeGeo = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false, curveSegments: 10 });
  edgeGeo.translate(0, 0, -DEPTH / 2);
  const edgeMat = new THREE.ShaderMaterial({ transparent: true,
    uniforms: { uA: { value: cyan }, uB: { value: pink }, uOpacity: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 uA, uB; uniform float uOpacity, uTime; varying vec3 vP;
      void main(){ float g = clamp(vP.y / ${CARD_H.toFixed(2)} + .5 + sin(uTime * .8 + vP.x * 4.) * .15, 0., 1.);
        float band = smoothstep(.0, .5, abs(vP.z) / ${DEPTH.toFixed(3)}) * .35;
        gl_FragColor = vec4(mix(uA, uB, g) * (1.05 - band), uOpacity); }` });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x0b0718, transparent: true });
  flip.add(new THREE.Mesh(edgeGeo, [coreMat, edgeMat]));
  const geo = new THREE.PlaneGeometry(CARD_W, CARD_H);
  const frontMesh = new THREE.Mesh(geo, frontMat); frontMesh.position.z = DEPTH / 2 + .002; flip.add(frontMesh);
  const backMesh = new THREE.Mesh(geo, backMat); backMesh.rotation.y = Math.PI; backMesh.position.z = -DEPTH / 2 - .002; flip.add(backMesh);

  // flip effect: shockwave ring, a spray of sparks, a foil flash and a little pop
  const shock = new THREE.Mesh(new THREE.RingGeometry(.62, .7, 96), new THREE.MeshBasicMaterial({ color: cyan, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  card.add(shock);
  const SN = 90, sPos = new Float32Array(SN * 3), sVel = new Float32Array(SN * 3), sCol = new Float32Array(SN * 3);
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute("color", new THREE.BufferAttribute(sCol, 3));
  const sMat = new THREE.PointsMaterial({ size: .06, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = new THREE.Points(sGeo, sMat); card.add(sparks);
  const fx = { pop: 0, foil: 0, sparkAge: 9 };
  function burst() {
    for (let i = 0; i < SN; i++) {
      const a = Math.random() * Math.PI * 2, r = .5 + Math.random() * .3;
      sPos.set([Math.cos(a) * r * .75, Math.sin(a) * r, 0], i * 3);
      const v = .9 + Math.random() * 1.6; sVel.set([Math.cos(a) * v, Math.sin(a) * v, (Math.random() - .5) * 1.5], i * 3);
      const c = Math.random() < .6 ? cyan : pink; sCol.set([c.r, c.g, c.b], i * 3);
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.attributes.color.needsUpdate = true;
    fx.sparkAge = 0;
    gsap.fromTo(shock.scale, { x: .6, y: .6 }, { x: 2.6, y: 2.6, duration: .9, ease: "expo.out" });
    gsap.fromTo(shock.material, { opacity: .9 }, { opacity: 0, duration: .9, ease: "power2.out" });
    gsap.fromTo(fx, { pop: 1, foil: 1 }, { pop: 0, foil: 0, duration: 1.1, ease: "power3.out" });
  }

  const glowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: violet }, uOpacity: { value: 1 } },
    vertexShader: holoVert,
    fragmentShader: `uniform vec3 uC; uniform float uOpacity; varying vec2 vUv; void main(){ float d = length((vUv - .5) * vec2(1., .8)); gl_FragColor = vec4(uC, smoothstep(.5, .1, d) * .55 * uOpacity); }` });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W * 2.4, CARD_H * 2.2), glowMat);
  glow.position.z = -0.4; card.add(glow);

  const ringMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.006, 8, 200), ringMat(cyan));
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.004, 8, 200), ringMat(pink));
  ring1.rotation.x = 1.25; ring2.rotation.x = 1.05; ring2.rotation.y = .4;
  card.add(ring1, ring2);
  scene.add(card);

  // particles
  const N = small ? 450 : 1400;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos.set([(Math.random() - .5) * 30, (Math.random() - .5) * 16, -Math.random() * 24 + 3], i * 3);
    const c = Math.random() < .7 ? cyan : (Math.random() < .5 ? pink : violet);
    col.set([c.r, c.g, c.b], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pMat = new THREE.PointsMaterial({ size: .07, map: dotTexture(), vertexColors: true, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(pGeo, pMat); scene.add(points);

  // neon grid floor
  const gridMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: holoVert, fragmentShader: gridFrag,
    uniforms: { uTime: { value: 0 }, uC1: { value: violet }, uC2: { value: cyan }, uOpacity: { value: 1 } } });
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), gridMat);
  grid.rotation.x = -Math.PI / 2; grid.position.y = -2.8; scene.add(grid);

  // place the card where the .hero-stage box is on the page
  let baseScale = 1; const basePos = new THREE.Vector3();
  function layout() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    camera.position.set(0, .4, 9); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const r = stage.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + scrollY + r.height / 2;
    const ndc = new THREE.Vector3((cx / w) * 2 - 1, -(cy / h) * 2 + 1, .5).unproject(camera);
    const dir = ndc.sub(camera.position).normalize();
    basePos.copy(camera.position).addScaledVector(dir, -camera.position.z / dir.z);
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    baseScale = (r.height / h) * visH / CARD_H * .9;
    card.scale.setScalar(baseScale);
  }
  layout();
  addEventListener("resize", layout);

  // interaction
  const pointer = { x: 0, y: 0 }, tilt = { x: 0, y: 0 };
  let spin = 0, spinVel = 0, flipped = false;
  addEventListener("pointermove", (e) => { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  let drag = null;
  stage.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, moved: 0 }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x; drag.x = e.clientX; drag.moved += Math.abs(dx);
    spinVel = dx * .012; spin += dx * .012;
  });
  stage.addEventListener("pointerup", () => {
    if (drag && drag.moved < 6) {
      flipped = !flipped; burst();
      gsap.to(flip.rotation, { y: flipped ? Math.PI : 0, duration: 1, ease: "back.out(1.6)" });
      gsap.fromTo(flip.position, { z: 0 }, { z: .22, duration: .35, ease: "power2.out", yoyo: true, repeat: 1 });
    }
    drag = null;
  });
  stage.style.touchAction = "pan-y";

  // render loop, paused when the hero is off screen or the tab is hidden
  let visible = true, raf = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) loop(); }, { threshold: 0 }).observe(hero);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible && !raf) loop(); });

  const clock = new THREE.Clock();
  function loop() {
    raf = 0;
    if (!visible || document.hidden) return;
    const t = clock.getElapsedTime();
    const p = Math.min(1, scrollY / Math.max(1, hero.offsetHeight * .9));

    tilt.x += (pointer.x - tilt.x) * .06; tilt.y += (pointer.y - tilt.y) * .06;
    if (!drag) { spinVel *= .94; spin += spinVel; spin *= .96; }
    card.position.set(basePos.x, basePos.y + Math.sin(t * 1.1) * .06 + p * 1.6, 0);
    card.rotation.set(tilt.y * .28 + p * .9, tilt.x * .45 + spin + Math.sin(t * .5) * .08, Math.sin(t * .7) * .02);
    card.scale.setScalar(baseScale * (1 - p * .25) * (1 + fx.pop * .06));
    if (fx.sparkAge < 1.4) {
      const dt = 1 / 60; fx.sparkAge += dt;
      for (let i = 0; i < SN * 3; i++) { sPos[i] += sVel[i] * dt; sVel[i] *= .97; }
      sGeo.attributes.position.needsUpdate = true; sMat.opacity = Math.max(0, 1 - fx.sparkAge / 1.4);
    }
    ring1.rotation.z = t * .5; ring2.rotation.z = -t * .35;

    const op = Math.max(0, 1 - p * 1.3);
    for (const m of [frontMat, backMat]) { m.uniforms.uTime.value = t; m.uniforms.uTilt.value.set(tilt.x + spin, tilt.y); m.uniforms.uOpacity.value = op; m.uniforms.uFoil.value = .09 + fx.foil * .5; }
    edgeMat.uniforms.uOpacity.value = op; edgeMat.uniforms.uTime.value = t; coreMat.opacity = op;
    glowMat.uniforms.uOpacity.value = op; ring1.material.opacity = ring2.material.opacity = .7 * op;
    gridMat.uniforms.uTime.value = t; gridMat.uniforms.uOpacity.value = Math.max(0, 1 - p);
    points.rotation.y = t * .015 + tilt.x * .05; points.position.y = p * 2;
    pMat.opacity = .85 * Math.max(.2, 1 - p);

    camera.position.x += (tilt.x * .35 - camera.position.x) * .04;
    camera.position.y += (.4 - tilt.y * .2 - p * .8 - camera.position.y) * .04;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  // camera moves change the projection, so place the card with the camera at rest first
  loop();
  return true;
}
