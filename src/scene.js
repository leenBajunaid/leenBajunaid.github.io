// The 3D world: a dark room with a hooded figure at a desk (terminal + SOC dashboard),
// then, through the screen, a "cyberspace" corridor of firewall gates, network
// clusters and code panels. The camera follows a path driven by page scroll.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Terminal, Dashboard, cityTexture, labelTexture, monogramTexture, codeTextures } from './textures.js';

const TEAL = new THREE.Color('#4af2c8');
const BLUE = new THREE.Color('#5b8cff');
const BG = new THREE.Color('#030507');
const glow = (col, k) => new THREE.Color(col).multiplyScalar(k);

/* Camera keyframes: [position, lookAt]. Index 0 is the hero shot; 3–4 dive
   through the monitor; 5–11 travel the corridor (one keyframe per section). */
const KEYS = [
  [[1.95, 1.72, 1.55], [-0.3, 1.1, -1.45]],
  [[1.1, 1.62, 0.7], [-0.05, 1.18, -1.6]],
  [[0.55, 1.5, -0.28], [0.0, 1.22, -1.72]],
  [[0.02, 1.225, -1.15], [0.0, 1.22, -1.9]],
  [[0.0, 1.24, -2.05], [0.0, 1.3, -6.0]],
  [[0.0, 1.6, -5.2], [0.0, 1.55, -12.0]],
  [[-0.7, 1.75, -12.5], [0.0, 1.65, -20.0]],
  [[0.8, 1.95, -24.5], [0.0, 1.75, -32.0]],
  [[-0.7, 1.65, -36.5], [0.0, 1.85, -44.0]],
  [[0.6, 1.95, -48.5], [0.0, 2.0, -56.0]],
  [[0.0, 2.1, -60.5], [0.0, 2.05, -74.0]],
  [[0.0, 2.05, -64.0], [0.0, 2.05, -74.0]],
];
export const KEY_COUNT = KEYS.length;

export function createScene(canvas, opts = {}) {
  const mobile = !!opts.mobile;
  const still = !!opts.reducedMotion;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.25 : 1.75));
  renderer.setClearColor(BG, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = BG;
  scene.fog = new THREE.FogExp2(BG, 0.09);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.03, 140);

  /* ---------- Room ---------- */
  const room = new THREE.Group();
  scene.add(room);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: 0.45, metalness: 0.3 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0a0e14, roughness: 0.95 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(24, 8), wallMat);
  back.position.set(0, 4, -2.45); back.receiveShadow = true; room.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(24, 8), wallMat);
  side.position.set(-4.2, 4, 0); side.rotation.y = Math.PI / 2; room.add(side);

  // window with a night city
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ map: cityTexture(), color: glow('#ffffff', 0.9) }));
  win.position.set(-2.35, 1.85, -2.44); room.add(win);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x151b22, roughness: 0.6, metalness: 0.6 });
  [[0, 0.68, 2.0, 0.05], [0, -0.68, 2.0, 0.05], [-0.98, 0, 0.05, 1.4], [0.98, 0, 0.05, 1.4], [0, 0, 0.03, 1.3]].forEach(([x, y, w, h]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), frameMat); b.position.set(-2.35 + x, 1.85 + y, -2.42); room.add(b);
  });

  // neon monogram on the wall
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), new THREE.MeshBasicMaterial({ map: monogramTexture(), transparent: true, color: glow('#ffffff', 1.4), toneMapped: false, depthWrite: false }));
  neon.position.set(0, 1.92, -2.43); room.add(neon);
  const neonLight = new THREE.PointLight(TEAL, 1.0, 2.2, 2); neonLight.position.set(0, 1.92, -2.15); room.add(neonLight);

  // desk
  const metal = new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: 0.35, metalness: 0.85 });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x101419, roughness: 0.5, metalness: 0.4 });
  const desk = new THREE.Mesh(new RoundedBoxGeometry(2.7, 0.05, 0.95, 3, 0.012), deskMat);
  desk.position.set(0, 0.76, -1.5); desk.castShadow = desk.receiveShadow = true; room.add(desk);
  [[-1.28, -1.92], [1.28, -1.92], [-1.28, -1.08], [1.28, -1.08]].forEach(([x, z]) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.05), metal); l.position.set(x, 0.37, z); room.add(l);
  });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: glow(TEAL, 2.2), toneMapped: false }));
  strip.position.set(0, 0.725, -1.96); room.add(strip);
  const stripLight = new THREE.PointLight(TEAL, 1.5, 2.2, 2); stripLight.position.set(0, 0.9, -2.2); room.add(stripLight);

  // main monitor + terminal
  const terminal = new Terminal();
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.4, metalness: 0.6 });
  const mon = new THREE.Group(); mon.position.set(0, 1.23, -1.72); room.add(mon);
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.66, 0.035, 3, 0.012), bezelMat); bezel.castShadow = true; mon.add(bezel);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.6075), new THREE.MeshBasicMaterial({ map: terminal.texture, toneMapped: false, color: glow('#ffffff', 1.05) }));
  screen.position.z = 0.0185; mon.add(screen);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.03), metal); neck.position.set(0, -0.36, -0.05); mon.add(neck);
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.015, 0.22, 2, 0.006), metal); base.position.set(0, -0.455, 0.02); mon.add(base);
  const monLight = new THREE.PointLight(new THREE.Color('#9ff7e2'), 2.2, 2.6, 2); monLight.position.set(0, 1.28, -1.05); room.add(monLight);

  // second monitor + dashboard
  const dash = new Dashboard(); dash.draw();
  const mon2 = new THREE.Group(); mon2.position.set(-1.0, 1.17, -1.58); mon2.rotation.y = 0.5; room.add(mon2);
  mon2.add(new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.5, 0.03, 3, 0.01), bezelMat));
  const screen2 = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.4688), new THREE.MeshBasicMaterial({ map: dash.texture, toneMapped: false, color: glow('#ffffff', 0.95) }));
  screen2.position.z = 0.016; mon2.add(screen2);
  const neck2 = neck.clone(); neck2.scale.y = 0.75; neck2.position.set(0, -0.3, -0.04); mon2.add(neck2);
  const base2 = base.clone(); base2.position.set(0, -0.395, 0.02); mon2.add(base2);
  const dashLight = new THREE.PointLight(BLUE, 1.6, 2.4, 2); dashLight.position.set(-0.8, 1.2, -1.2); room.add(dashLight);

  // keyboard + mouse + mug
  const kb = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.018, 0.15, 2, 0.006), new THREE.MeshStandardMaterial({ color: 0x0d1014, roughness: 0.6 }));
  kb.position.set(0, 0.795, -1.2); kb.castShadow = true; room.add(kb);
  const keyGeo = new THREE.BoxGeometry(0.024, 0.008, 0.024);
  const keys = new THREE.InstancedMesh(keyGeo, new THREE.MeshStandardMaterial({ color: 0x15191f, emissive: TEAL, emissiveIntensity: 0.25, roughness: 0.5 }), 15 * 4);
  const m4 = new THREE.Matrix4(); let ki = 0;
  for (let r = 0; r < 4; r++) for (let c2 = 0; c2 < 15; c2++) { m4.makeTranslation(-0.2 + c2 * 0.0285, 0.808, -1.25 + r * 0.032); keys.setMatrixAt(ki++, m4); }
  room.add(keys);
  const kbGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.19), new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.12, depthWrite: false }));
  kbGlow.rotation.x = -Math.PI / 2; kbGlow.position.set(0, 0.786, -1.2); room.add(kbGlow);
  const mouse = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.04, 4, 12), new THREE.MeshStandardMaterial({ color: 0x0d1014, roughness: 0.4 }));
  mouse.rotation.x = Math.PI / 2; mouse.scale.set(1, 1, 0.5); mouse.position.set(0.38, 0.795, -1.18); room.add(mouse);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.3 }));
  mug.position.set(-0.55, 0.835, -1.18); mug.castShadow = true; room.add(mug);

  // server rack with blinking LEDs
  const rack = new THREE.Mesh(new RoundedBoxGeometry(0.6, 1.9, 0.7, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.5, metalness: 0.7 }));
  rack.position.set(2.05, 0.95, -1.95); rack.castShadow = true; room.add(rack);
  const ledN = 64;
  const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.008, 0.004), new THREE.MeshBasicMaterial({ toneMapped: false }), ledN);
  const ledCols = [glow(TEAL, 3), glow(TEAL, 0.4), glow(BLUE, 2.5), glow('#ff4d5e', 3)];
  for (let i = 0; i < ledN; i++) {
    m4.makeTranslation(2.05 - 0.22 + (i % 8) * 0.04, 0.25 + Math.floor(i / 8) * 0.2, -1.595); leds.setMatrixAt(i, m4);
    leds.setColorAt(i, ledCols[i % 11 === 0 ? 3 : i % 3]);
  }
  room.add(leds);

  /* ---------- The figure (black hoodie) ---------- */
  const hoodie = new THREE.MeshPhysicalMaterial({ color: 0x0c0d10, roughness: 0.9, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color('#1f3a42') });
  const pants = new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.9 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x7a5442, roughness: 0.6 });
  const person = new THREE.Group(); room.add(person);
  const Y = new THREE.Vector3(0, 1, 0);
  function limb(r, mat) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, 1, 6, 16), mat);
    m.castShadow = true; person.add(m); return m;
  }
  function place(m, a, b, r) {
    const d = new THREE.Vector3().subVectors(b, a); const len = d.length();
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(Y, d.normalize());
    m.scale.set(1, len / (1 + 2 * r) + 0.0001, 1);
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // chair
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x0e1116, roughness: 0.7 });
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.08, 0.5, 3, 0.03), chairMat); seat.position.set(0, 0.47, -0.45); seat.castShadow = true; person.add(seat);
  const backrest = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.46, 0.06, 3, 0.03), chairMat); backrest.position.set(0, 0.8, -0.16); backrest.rotation.x = -0.12; backrest.castShadow = true; person.add(backrest);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 12), metal); post.position.set(0, 0.24, -0.45); person.add(post);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.04), metal); leg.position.set(Math.cos(a) * 0.15, 0.05, -0.45 + Math.sin(a) * 0.15); leg.rotation.y = -a; person.add(leg); }

  // body: lathe-turned hoodie torso, leaning toward the desk
  const torsoG = new THREE.Group(); torsoG.position.set(0, 0.57, -0.5); torsoG.rotation.x = -0.24; person.add(torsoG);
  const prof = [[0, 0], [0.15, 0], [0.172, 0.05], [0.165, 0.18], [0.178, 0.32], [0.2, 0.4], [0.192, 0.445], [0.14, 0.49], [0.075, 0.515], [0, 0.52]].map(([r, y]) => new THREE.Vector2(r, y));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), hoodie);
  torso.scale.set(1.12, 1, 0.68); torso.castShadow = true; torsoG.add(torso);
  const torsoBase = torso.scale.clone();
  person.updateMatrixWorld(true);
  const shoulderL = torsoG.localToWorld(V(-0.19, 0.42, 0)), shoulderR = torsoG.localToWorld(V(0.19, 0.42, 0));
  [shoulderL, shoulderR].forEach((p) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 16), hoodie); s.position.copy(p); s.castShadow = true; person.add(s); });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.092, 32, 24), skin); head.position.set(0, 1.235, -0.69); head.scale.set(0.9, 1.1, 1); person.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.097, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.7 }));
  hair.position.copy(head.position); hair.rotation.x = 0.5; person.add(hair);
  const hoodMat = hoodie.clone(); hoodMat.side = THREE.DoubleSide;
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.128, 40, 28, Math.PI * 1.5 + 0.85, Math.PI * 2 - 1.7, 0, Math.PI * 0.8), hoodMat);
  hood.position.set(0, 1.245, -0.67); hood.scale.set(1.02, 1.16, 1.22); hood.rotation.x = -0.32; hood.castShadow = true; person.add(hood);
  const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.17, 0.17, 32, 1, true), hoodMat);
  drape.position.set(0, 1.115, -0.625); drape.rotation.x = -0.28; drape.scale.z = 0.85; drape.castShadow = true; person.add(drape);

  // arms (re-placed each frame for typing)
  const upperL = limb(0.052, hoodie), upperR = limb(0.052, hoodie), foreL = limb(0.047, hoodie), foreR = limb(0.047, hoodie);
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), skin), handR = handL.clone();
  handL.scale.set(1, 0.6, 1.4); handR.scale.copy(handL.scale); person.add(handL, handR);
  const elbowL = V(-0.25, 0.85, -0.84), elbowR = V(0.25, 0.85, -0.84);
  const restL = V(-0.11, 0.825, -1.2), restR = V(0.11, 0.825, -1.2);

  // legs
  [-1, 1].forEach((s) => {
    const kn = V(s * 0.12, 0.55, -0.98), an = V(s * 0.13, 0.09, -1.0);
    place(limb(0.07, pants), V(s * 0.09, 0.55, -0.48), kn, 0.07);
    place(limb(0.055, pants), kn, an, 0.055);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.06, 0.22, 2, 0.02), pants); foot.position.set(s * 0.13, 0.04, -1.06); person.add(foot);
  });

  // lights for the room: soft key from behind the camera, rim light from beyond the monitor
  scene.add(new THREE.HemisphereLight(0x1c2a38, 0x020203, 0.35));
  const key = new THREE.SpotLight(new THREE.Color('#8fb8ff'), 9, 9, 0.55, 0.8, 1.6);
  key.position.set(1.8, 3.3, 1.8); key.target.position.set(0, 1.0, -0.8);
  key.castShadow = !mobile; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.radius = 4;
  room.add(key, key.target);
  const rim = new THREE.SpotLight(new THREE.Color('#8ff7e0'), 16, 5, 0.75, 0.85, 1.5);
  rim.position.set(0.1, 2.15, -2.25); rim.target.position.set(0, 1.05, -0.55); room.add(rim, rim.target);
  const rim2 = new THREE.SpotLight(TEAL, 8, 7, 0.45, 0.7, 1.6);
  rim2.position.set(-1.8, 2.6, 0.6); rim2.target.position.set(0, 1.15, -0.7); room.add(rim2, rim2.target);

  /* ---------- Cyberspace ---------- */
  const cyber = new THREE.Group(); cyber.visible = false; scene.add(cyber);
  const uni = { uTime: { value: 0 }, uFade: { value: 0 }, uCam: { value: new THREE.Vector3() } };

  // grid floor
  const gridMat = new THREE.ShaderMaterial({
    uniforms: { ...uni, uColor: { value: TEAL.clone() } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform float uTime; uniform float uFade; uniform vec3 uColor; uniform vec3 uCam; varying vec3 vW;
      float grid(vec2 p, float s, float w){ vec2 q = p/s; vec2 g = abs(fract(q-.5)-.5)/fwidth(q); return 1.-min(min(g.x,g.y)/w,1.); }
      void main(){
        float g = grid(vW.xz, 1., 1.)*.28 + grid(vW.xz, 5., 1.5)*.75;
        float d = length(vW.xz - uCam.xz);
        float fade = exp(-d*.075);
        float band = exp(-pow(mod(vW.z + uTime*7., 28.) - 14., 2.)*.08);
        vec3 col = uColor*(g*(1.+band*2.5) + band*.06);
        gl_FragColor = vec4(col*fade*uFade, 1.);
      }`,
  });
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(70, 110), gridMat);
  grid.rotation.x = -Math.PI / 2; grid.position.set(0, 0, -45); cyber.add(grid);
  const ceil = grid.clone(); ceil.material = gridMat.clone(); ceil.material.uniforms = { ...uni, uColor: { value: BLUE.clone().multiplyScalar(0.35) } };
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 6.5; cyber.add(ceil);

  // particles
  const PN = mobile ? 1400 : 3200;
  const pPos = new Float32Array(PN * 3), pSeed = new Float32Array(PN);
  for (let i = 0; i < PN; i++) { pPos[i * 3] = (Math.random() - 0.5) * 26; pPos[i * 3 + 1] = Math.random() * 7; pPos[i * 3 + 2] = -2 - Math.random() * 82; pSeed[i] = Math.random(); }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));
  const pMat = new THREE.ShaderMaterial({
    uniforms: { ...uni, uPR: { value: renderer.getPixelRatio() } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `
      uniform float uTime; uniform float uPR; attribute float aSeed; varying float vA; varying float vS;
      void main(){
        vec3 p = position; p.y = mod(p.y + uTime*(.08+aSeed*.25), 7.);
        p.x += sin(uTime*.3 + aSeed*20.)*.15;
        vec4 mv = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mv;
        gl_PointSize = (1.5 + aSeed*3.5) * uPR * (6. / -mv.z);
        vA = (.35 + .65*abs(sin(uTime*(.6+aSeed) + aSeed*30.))) * exp(-(-mv.z)*.045);
        vS = aSeed;
      }`,
    fragmentShader: `
      uniform float uFade; varying float vA; varying float vS;
      void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,.0,d);
        vec3 col = mix(vec3(.29,.95,.78), vec3(.36,.55,1.), step(.7,vS));
        gl_FragColor = vec4(col*a*vA*uFade*1.6, 1.); }`,
  });
  cyber.add(new THREE.Points(pGeo, pMat));

  // data rain columns on both sides
  const RN = mobile ? 90 : 220;
  const rPos = new Float32Array(RN * 6), rSeed = new Float32Array(RN * 2), rEnd = new Float32Array(RN * 2);
  for (let i = 0; i < RN; i++) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side * (4.5 + Math.random() * 10), z = -4 - Math.random() * 80;
    rPos.set([x, 0, z, x, 0, z], i * 6); const s = Math.random(); rSeed.set([s, s], i * 2); rEnd.set([0, 1], i * 2);
  }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3)); rGeo.setAttribute('aSeed', new THREE.BufferAttribute(rSeed, 1)); rGeo.setAttribute('aEnd', new THREE.BufferAttribute(rEnd, 1));
  const rMat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `
      uniform float uTime; attribute float aSeed; attribute float aEnd; varying float vA;
      void main(){ vec3 p = position; float len = .6 + aSeed*1.8;
        float y = 8. - mod(uTime*(1.2+aSeed*2.5) + aSeed*40., 10.);
        p.y = y + aEnd*len; vA = aEnd;
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; vA *= exp(-(-mv.z)*.05); }`,
    fragmentShader: `uniform float uFade; varying float vA; void main(){ gl_FragColor = vec4(vec3(.29,.95,.78)*vA*uFade*1.3, 1.); }`,
  });
  cyber.add(new THREE.LineSegments(rGeo, rMat));

  // firewall gates with section labels
  const SECTIONS = [['01', 'ABOUT', -3.6], ['02', 'EXPERIENCE', -9], ['03', 'PROJECTS', -21], ['04', 'SKILLS', -33], ['05', 'CREDENTIALS', -45], ['06', 'CONTACT', -57]];
  const gates = SECTIONS.map(([idx, name, z], i) => {
    const g = new THREE.Group(); g.position.set(0, 1.9, z);
    const ringMat = new THREE.MeshBasicMaterial({ color: glow(TEAL, 2.4), toneMapped: false, transparent: true });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.018, 6, 4), ringMat); ring.rotation.z = Math.PI / 4; g.add(ring);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.006, 4, 4), new THREE.MeshBasicMaterial({ color: glow(BLUE, 1.6), toneMapped: false, transparent: true, opacity: 0.6 })); inner.rotation.z = Math.PI / 4; g.add(inner);
    // corner brackets
    const bMat = new THREE.MeshBasicMaterial({ color: glow(TEAL, 3), toneMapped: false });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.035), bMat); h.position.set(sx * (1.8 - 0.21), sy * 1.8, 0); g.add(h);
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.035), bMat); v.position.set(sx * 1.8, sy * (1.8 - 0.21), 0); g.add(v);
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.41), new THREE.MeshBasicMaterial({ map: labelTexture(idx, name), transparent: true, toneMapped: false, depthWrite: false, color: glow('#ffffff', 1.1) }));
    label.position.set(0, 2.25, 0); g.add(label);
    // scanning plane
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5), new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.025, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    g.add(veil);
    g.userData = { ring, inner, label, veil, phase: i * 1.3 };
    cyber.add(g); return g;
  });

  // network topology clusters
  const clusters = [];
  function makeCluster(pos, n, radius, col) {
    const g = new THREE.Group(); g.position.copy(pos);
    const nodes = [];
    for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(radius * (0.45 + Math.random() * 0.55)); nodes.push(v); }
    const inst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: glow(col, 2.2), toneMapped: false }), n);
    nodes.forEach((v, i) => { m4.makeTranslation(v.x, v.y, v.z); inst.setMatrixAt(i, m4); });
    g.add(inst);
    const edges = []; const lp = [];
    nodes.forEach((a, i) => {
      const near = nodes.map((b, j) => [a.distanceTo(b), j]).filter(([, j]) => j !== i).sort((x, y) => x[0] - y[0]).slice(0, 2);
      near.forEach(([, j]) => { if (i < j || Math.random() < 0.3) { edges.push([i, j]); lp.push(a.x, a.y, a.z, nodes[j].x, nodes[j].y, nodes[j].z); } });
    });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })));
    const pk = 14; const pkPos = new Float32Array(pk * 3);
    const pkGeo = new THREE.BufferGeometry(); pkGeo.setAttribute('position', new THREE.BufferAttribute(pkPos, 3));
    const packets = new THREE.Points(pkGeo, new THREE.PointsMaterial({ color: glow('#ffffff', 2.5), size: 0.09, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(packets);
    const state = Array.from({ length: pk }, () => ({ e: Math.floor(Math.random() * edges.length), t: Math.random(), s: 0.4 + Math.random() * 0.8 }));
    cyber.add(g);
    clusters.push({ g, nodes, edges, state, pkPos, pkGeo, spin: (Math.random() - 0.5) * 0.25 });
  }
  makeCluster(V(-5.2, 2.6, -14), 22, 2.0, TEAL);
  makeCluster(V(5.6, 2.2, -27), 26, 2.3, BLUE);
  makeCluster(V(-5.8, 2.8, -40), 20, 1.9, TEAL);
  makeCluster(V(5.4, 2.4, -52), 18, 1.8, BLUE);

  // floating code panels
  const codeTex = codeTextures();
  const panels = [];
  [[-3.4, 2.3, -7, 0.5], [3.5, 1.7, -16, -0.5], [-3.6, 1.6, -24, 0.45], [3.4, 2.6, -36, -0.45], [-3.5, 2.2, -48, 0.5], [3.6, 1.5, -6, -0.55], [-3.2, 1.3, -31, 0.4]].forEach(([x, y, z, ry], i) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), new THREE.MeshBasicMaterial({ map: codeTex[i % codeTex.length], transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, color: glow('#ffffff', 1.05) }));
    p.position.set(x, y, z); p.rotation.y = ry; p.userData = { y, ph: i }; cyber.add(p); panels.push(p);
  });

  // hologram shield near credentials
  const shield = new THREE.Group(); shield.position.set(3.6, 2.4, -44); cyber.add(shield);
  const sh = new THREE.Shape();
  sh.moveTo(0, 1); sh.quadraticCurveTo(0.55, 0.85, 0.8, 0.9); sh.lineTo(0.8, 0.1); sh.quadraticCurveTo(0.75, -0.6, 0, -1); sh.quadraticCurveTo(-0.75, -0.6, -0.8, 0.1); sh.lineTo(-0.8, 0.9); sh.quadraticCurveTo(-0.55, 0.85, 0, 1);
  const shGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 24 });
  shield.add(new THREE.LineSegments(new THREE.EdgesGeometry(shGeo, 20), new THREE.LineBasicMaterial({ color: glow(TEAL, 2.5), toneMapped: false })));
  shield.add(new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.07, depthWrite: false })));
  const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.06), new THREE.MeshBasicMaterial({ color: glow(TEAL, 2), toneMapped: false })); lockBody.position.set(0, -0.12, 0.1); shield.add(lockBody);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 24, Math.PI), lockBody.material); shackle.position.set(0, 0.02, 0.1); shield.add(shackle);
  shield.scale.setScalar(0.9);

  // the core at the end of the corridor
  const core = new THREE.Group(); core.position.set(0, 2.05, -74); cyber.add(core);
  const icoGeo = new THREE.IcosahedronGeometry(3.2, 1);
  const coreWire = new THREE.LineSegments(new THREE.EdgesGeometry(icoGeo), new THREE.LineBasicMaterial({ color: glow(TEAL, 1.8), toneMapped: false, transparent: true, opacity: 0.8 }));
  core.add(coreWire);
  const coreIn = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 0), new THREE.MeshStandardMaterial({ color: 0x050a0a, emissive: TEAL, emissiveIntensity: 0.18, flatShading: true, roughness: 0.25, metalness: 0.8 }));
  core.add(coreIn);
  const rings = [0, 1, 2].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(4.2 + i * 0.6, 0.012, 6, 160), new THREE.MeshBasicMaterial({ color: glow(i === 1 ? BLUE : TEAL, 2), toneMapped: false })); r.rotation.set(Math.random() * 3, Math.random() * 3, 0); core.add(r); return r; });
  const coreLight = new THREE.PointLight(TEAL, 30, 18, 2); core.add(coreLight);
  cyber.add(new THREE.HemisphereLight(0x1a3a40, 0x000000, 0.6));

  /* ---------- Post-processing ---------- */
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: mobile ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.55, 0.86);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- Camera path ---------- */
  const posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => V(...k[0])), false, 'centripetal');
  const lookCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => V(...k[1])), false, 'centripetal');
  let targetU = 0, u = 0, lastU = 0, speed = 0, bob = 0;
  const pointer = new THREE.Vector2(), pointerS = new THREE.Vector2();
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  let width = 1, height = 1, aspect = 1;

  function resize() {
    width = window.innerWidth; height = window.innerHeight; aspect = width / height;
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    bloom.resolution.set(width * (mobile ? 0.5 : 1), height * (mobile ? 0.5 : 1));
    camera.aspect = aspect;
    camera.fov = aspect < 0.8 ? 58 : aspect < 1.2 ? 48 : 40;
    camera.updateProjectionMatrix();
  }
  resize();

  let lastT = performance.now();
  let time = 0, ledT = 0;
  const tmp = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();

  function frame() {
    const nowT = performance.now(); const dt = Math.min((nowT - lastT) / 1000, 0.05); lastT = nowT;
    time += still ? 0 : dt;

    // ease toward scroll target
    u += (targetU - u) * (still ? 1 : 1 - Math.exp(-dt * 3.2));
    speed += (Math.abs(u - lastU) / Math.max(dt, 1e-3) - speed) * 0.1; lastU = u;
    const t = THREE.MathUtils.clamp(u / (KEY_COUNT - 1), 0, 1);
    posCurve.getPoint(t, camPos); lookCurve.getPoint(t, camLook);

    // walking feel: bob with scroll speed, subtle hand-held sway, pointer parallax
    if (!still) {
      bob += dt * (2 + Math.min(speed, 3) * 4);
      const amp = Math.min(speed, 2) * 0.012 * (u > 4 ? 1 : 0.3);
      camPos.y += Math.sin(bob * 2) * amp + Math.sin(time * 0.7) * 0.006;
      camPos.x += Math.cos(bob) * amp * 0.6 + Math.sin(time * 0.5) * 0.008;
      pointerS.lerp(pointer, 1 - Math.exp(-dt * 3));
      const k = u < 2.6 ? 0.25 : u < 4.2 ? 0.02 : 0.35;
      camera.matrixWorld.extractBasis(right, up, tmp);
      camPos.addScaledVector(right, pointerS.x * k).addScaledVector(up, pointerS.y * k * 0.5);
    }
    camera.position.copy(camPos); camera.lookAt(camLook);

    // frame the hero subject to the right on wide screens
    const heroK = 1 - THREE.MathUtils.smoothstep(u, 0, 1.6);
    const shiftX = aspect > 1.1 ? heroK * 0.17 : 0;
    const shiftY = aspect < 0.8 ? heroK * 0.17 : 0;
    if (shiftX > 0.001 || shiftY > 0.001) camera.setViewOffset(width, height, -width * shiftX, height * shiftY, width, height); else camera.clearViewOffset();

    // room ↔ cyberspace switch at the screen
    const cross = 3.72;
    room.visible = u < cross;
    cyber.visible = u > cross - 0.25;
    uni.uFade.value = THREE.MathUtils.smoothstep(u, cross - 0.1, cross + 0.9);
    const density = THREE.MathUtils.lerp(0.09, 0.034, THREE.MathUtils.smoothstep(u, cross - 0.2, cross + 0.6));
    scene.fog.density = density;
    uni.uTime.value = time; uni.uCam.value.copy(camPos);

    if (room.visible) {
      terminal.update(dt); dash.update(dt);
      // breathing + typing
      const br = Math.sin(time * 1.7) * 0.012;
      torso.scale.set(torsoBase.x * (1 + br), torsoBase.y, torsoBase.z * (1 + br));
      head.position.y = 1.235 + br * 0.5; hood.position.y = 1.245 + br * 0.5; hair.position.y = head.position.y;
      const tl = restL.clone(), tr = restR.clone();
      tl.y += Math.max(0, Math.sin(time * 14)) * 0.012; tl.x += Math.sin(time * 3.1) * 0.012;
      tr.y += Math.max(0, Math.sin(time * 13 + 1.7)) * 0.012; tr.x += Math.sin(time * 2.7 + 1) * 0.015;
      place(upperL, shoulderL, elbowL, 0.052); place(upperR, shoulderR, elbowR, 0.052);
      place(foreL, elbowL, tl, 0.047); place(foreR, elbowR, tr, 0.047);
      handL.position.copy(tl); handR.position.copy(tr);
      ledT += dt;
      if (ledT > 0.12) { ledT = 0; for (let i = 0; i < 6; i++) { const j = Math.floor(Math.random() * ledN); leds.setColorAt(j, ledCols[Math.random() < 0.06 ? 3 : Math.floor(Math.random() * 3)]); } leds.instanceColor.needsUpdate = true; }
      monLight.intensity = 2.2 + Math.sin(time * 9) * 0.1;
    }

    if (cyber.visible) {
      gates.forEach((g) => {
        const d = Math.abs(g.position.z - camPos.z);
        const near = THREE.MathUtils.clamp(1 - d / 14, 0, 1);
        const pulse = 0.75 + 0.25 * Math.sin(time * 2 + g.userData.phase);
        g.userData.ring.material.opacity = (0.35 + near * 0.65) * pulse;
        g.userData.label.material.opacity = THREE.MathUtils.clamp((d - 1.2) / 3, 0, 1) * (0.3 + near * 0.7);
        g.userData.veil.material.opacity = 0.015 + near * 0.03;
        g.userData.inner.rotation.z = Math.PI / 4 + time * 0.15;
      });
      clusters.forEach((c) => {
        c.g.rotation.y += c.spin * dt; c.g.rotation.x = Math.sin(time * 0.2) * 0.15;
        c.state.forEach((s, i) => {
          s.t += dt * s.s; if (s.t > 1) { s.t = 0; s.e = Math.floor(Math.random() * c.edges.length); }
          const [a, b] = c.edges[s.e]; tmp.lerpVectors(c.nodes[a], c.nodes[b], s.t);
          c.pkPos[i * 3] = tmp.x; c.pkPos[i * 3 + 1] = tmp.y; c.pkPos[i * 3 + 2] = tmp.z;
        });
        c.pkGeo.attributes.position.needsUpdate = true;
      });
      panels.forEach((p) => { p.position.y = p.userData.y + Math.sin(time * 0.6 + p.userData.ph) * 0.08; });
      shield.rotation.y = time * 0.6;
      coreWire.rotation.y = time * 0.1; coreWire.rotation.x = time * 0.05;
      coreIn.rotation.y = -time * 0.3; coreIn.rotation.z = time * 0.2;
      rings.forEach((r, i) => { r.rotation.x += dt * (0.1 + i * 0.05); r.rotation.y += dt * (0.07 - i * 0.03); });
    }

    composer.render(dt);
  }

  return {
    frame,
    resize,
    setProgress(v) { targetU = THREE.MathUtils.clamp(v, 0, KEY_COUNT - 1); },
    setPointer(x, y) { pointer.set(x, y); },
    info() { return { u, z: camera.position.z, x: camera.position.x, y: camera.position.y }; },
    crossU: 3.72,
  };
}
