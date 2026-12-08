// The girl at the desk: a hoodie and joggers sculpted as smooth signed-distance shapes,
// turned into meshes with marching cubes, plus long hair, hands and sneakers.
// Coordinates: she sits facing -z (toward the monitor); her back faces +z.
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- SDF helpers ---------- */
function ellipsoid(px, py, pz, cx, cy, cz, rx, ry, rz) {
  const x = px - cx, y = py - cy, z = pz - cz;
  const k0 = Math.hypot(x / rx, y / ry, z / rz);
  const k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
function cone(px, py, pz, a, b, ra, rb) { // tapered capsule
  const pax = px - a[0], pay = py - a[1], paz = pz - a[2];
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const h = Math.min(1, Math.max(0, (pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz)));
  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - (ra + (rb - ra) * h);
}
function smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
function smax(a, b, k) { return -smin(-a, -b, k); }

/* ---------- Pose ---------- */
const SH = (s) => [s * 0.17, 0.99, -0.6];
const EL = (s) => [s * 0.235, 0.86, -0.85];
const WR = (s) => [s * 0.105, 0.835, -1.15];
const HEAD = [0, 1.235, -0.715];

/* ---------- Hoodie ---------- */
function sdHoodie(x, y, z) {
  // torso: hem, waist, chest, shoulders
  let d = ellipsoid(x, y, z, 0, 0.63, -0.5, 0.165, 0.09, 0.125);
  d = smin(d, ellipsoid(x, y, z, 0, 0.77, -0.535, 0.152, 0.12, 0.11), 0.07);
  d = smin(d, ellipsoid(x, y, z, 0, 0.92, -0.58, 0.168, 0.12, 0.118), 0.07);
  d = smin(d, ellipsoid(x, y, z, -0.062, 0.9, -0.66, 0.058, 0.055, 0.045), 0.05);
  d = smin(d, ellipsoid(x, y, z, 0.062, 0.9, -0.66, 0.058, 0.055, 0.045), 0.05);
  d = smin(d, cone(x, y, z, [-0.15, 1.0, -0.6], [0.15, 1.0, -0.6], 0.068, 0.068), 0.07);
  d = smin(d, cone(x, y, z, [0, 0.98, -0.6], [0, 1.12, -0.64], 0.085, 0.08), 0.05);
  // hood: rounded shell with a soft peak, fabric gathered behind the neck
  let h = ellipsoid(x, y, z, 0, 1.245, -0.66, 0.13, 0.15, 0.15);
  h = smin(h, ellipsoid(x, y, z, 0, 1.325, -0.585, 0.062, 0.07, 0.066), 0.06);
  h = smin(h, ellipsoid(x, y, z, 0, 1.115, -0.565, 0.13, 0.1, 0.085), 0.06);
  d = smin(d, h, 0.05);
  // sleeves with cuffs
  for (const s of [-1, 1]) {
    const S = SH(s), E = EL(s), W = WR(s);
    let a = cone(x, y, z, S, E, 0.058, 0.05);
    a = smin(a, cone(x, y, z, E, W, 0.05, 0.046), 0.03);
    a = smin(a, ellipsoid(x, y, z, W[0] + s * 0.004, W[1], W[2] + 0.03, 0.05, 0.048, 0.04), 0.02);
    d = smin(d, a, 0.045);
  }
  // face opening carved into the hood
  d = smax(d, -ellipsoid(x, y, z, 0, 1.235, -0.735, 0.1, 0.125, 0.125), 0.015);
  // soft fabric folds
  d += 0.0022 * Math.sin(y * 70 + x * 18) * Math.sin(z * 40 + y * 12);
  return d;
}

/* ---------- Joggers ---------- */
function sdPants(x, y, z) {
  let d = ellipsoid(x, y, z, 0, 0.585, -0.47, 0.165, 0.075, 0.14);
  for (const s of [-1, 1]) {
    d = smin(d, cone(x, y, z, [s * 0.085, 0.57, -0.5], [s * 0.105, 0.55, -0.96], 0.074, 0.058), 0.04);
    d = smin(d, cone(x, y, z, [s * 0.105, 0.535, -0.975], [s * 0.112, 0.12, -1.0], 0.055, 0.043), 0.03);
    d = smin(d, ellipsoid(x, y, z, s * 0.112, 0.1, -1.0, 0.05, 0.03, 0.05), 0.02); // cuffed ankle
  }
  d += 0.0018 * Math.sin(y * 60 + z * 30) * Math.sin(x * 50);
  return d;
}

/* ---------- Marching-cubes bake ---------- */
function bake(sdf, min, max, res, material) {
  const mc = new MarchingCubes(res, material, false, false, 200000);
  mc.reset();
  const c = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  const h = [(max[0] - min[0]) / 2, (max[1] - min[1]) / 2, (max[2] - min[2]) / 2];
  const half = res / 2, f = mc.field;
  for (let k = 0; k < res; k++) {
    const z = c[2] + ((k - half) / half) * h[2];
    for (let j = 0; j < res; j++) {
      const y = c[1] + ((j - half) / half) * h[1];
      for (let i = 0; i < res; i++) {
        const x = c[0] + ((i - half) / half) * h[0];
        f[k * res * res + j * res + i] = 80 - sdf(x, y, z) * 1600;
      }
    }
  }
  mc.update();
  const n = mc.count * 3;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(mc.positionArray.slice(0, n), 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(mc.normalArray.slice(0, n), 3));
  geo.scale(h[0], h[1], h[2]); geo.translate(c[0], c[1], c[2]);
  // normals were computed in voxel space; rescale them for the non-uniform box
  const nr = geo.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < nr.count; i++) { v.fromBufferAttribute(nr, i); v.set(v.x / h[0], v.y / h[1], v.z / h[2]).normalize(); nr.setXYZ(i, v.x, v.y, v.z); }
  mc.geometry.dispose();
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

// march along z from behind (+z) or in front (-z) until we hit the hoodie
function surfaceZ(x, y, fromBack, offset) {
  let z = fromBack ? -0.3 : -1.05; const dir = fromBack ? -1 : 1;
  for (let i = 0; i < 260; i++) { if (sdHoodie(x, y, z) < 0) break; z += dir * 0.0025; }
  return z - dir * offset;
}

/* ---------- Materials ---------- */
function hairTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#2a1810'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, l = 30 + Math.random() * 80;
    g.strokeStyle = Math.random() < 0.55 ? `rgba(8,4,2,${0.3 + Math.random() * 0.5})` : `rgba(${95 + Math.random() * 45},${58 + Math.random() * 28},${36 + Math.random() * 16},${0.25 + Math.random() * 0.4})`;
    g.lineWidth = 0.5 + Math.random() * 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 4, y + l); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function buildCharacter({ mobile = false } = {}) {
  const group = new THREE.Group();
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  const hoodieMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0f, roughness: 0.95, sheen: 0.55, sheenRoughness: 0.55, sheenColor: new THREE.Color('#1c2f36') });
  const pantsMat = new THREE.MeshPhysicalMaterial({ color: 0x121418, roughness: 0.9, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color('#222a30') });
  const skin = new THREE.MeshStandardMaterial({ color: 0x8c5e48, roughness: 0.7 });
  const hairTex = hairTexture();
  const hairMat = new THREE.MeshPhysicalMaterial({ color: 0xc29a82, map: hairTex, bumpMap: hairTex, bumpScale: 1.5, roughness: 0.55, sheen: 0.7, sheenRoughness: 0.35, sheenColor: new THREE.Color('#9a6e55'), side: THREE.DoubleSide });
  const strandMat = new THREE.MeshPhysicalMaterial({ color: 0x3a2216, roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color('#8a5f48') });

  // sculpted clothes
  const resTop = mobile ? 72 : 112, resLow = mobile ? 52 : 76;
  const hoodie = bake(sdHoodie, [-0.34, 0.5, -1.26], [0.34, 1.46, -0.38], resTop, hoodieMat);
  const pants = bake(sdPants, [-0.25, 0.03, -1.1], [0.25, 0.7, -0.28], resLow, pantsMat);
  group.add(hoodie, pants);

  // head inside the hood
  const headG = new THREE.Group(); headG.position.set(...HEAD); group.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.083, 32, 24), skin); head.scale.set(0.86, 1.08, 0.98); headG.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), strandMat); cap.rotation.x = 0.45; headG.add(cap);

  // hair strands: tapered tubes merged into one mesh
  function strands(paths, radius) {
    const geos = paths.map((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const seg = 24, rad = 4;
      const geo = new THREE.TubeGeometry(curve, seg, radius * (0.7 + rnd() * 0.6), rad, false);
      const pos = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
      for (let i = 0; i <= seg; i++) {
        curve.getPointAt(i / seg, c); const k = 1 - 0.8 * Math.pow(i / seg, 2.2);
        for (let j = 0; j <= rad; j++) { const idx = i * (rad + 1) + j; v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(k).add(c); pos.setXYZ(idx, v.x, v.y, v.z); }
      }
      geo.computeVertexNormals(); return geo;
    });
    const m = new THREE.Mesh(mergeGeometries(geos), strandMat); m.castShadow = true; return m;
  }

  // long hair down the back: a textured layer that follows the hoodie, plus loose strands
  const cols = 44, rows = 30, Y0 = 1.075;
  const tipY = (t) => 0.74 + 0.05 * t * t + 0.018 * Math.sin(t * 9);
  const widthAt = (k) => 0.085 + 0.075 * Math.sqrt(k);
  const hv = [], huv = [], hi = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    const t = (c / cols) * 2 - 1, k = r / rows;
    const y = Y0 + (tipY(t) - Y0) * k, x = t * widthAt(k);
    const z = surfaceZ(x, y, true, 0.004 + 0.012 * Math.min(1, k * 4));
    hv.push(x, y, z); huv.push(t * 1.6, 1 - k * 1.8);
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1; hi.push(a, d, b, b, d, e); }
  const hairGeo = new THREE.BufferGeometry();
  hairGeo.setAttribute('position', new THREE.Float32BufferAttribute(hv, 3));
  hairGeo.setAttribute('uv', new THREE.Float32BufferAttribute(huv, 2));
  hairGeo.setIndex(hi); hairGeo.computeVertexNormals();
  const hairBack = new THREE.Mesh(hairGeo, hairMat); hairBack.castShadow = true; group.add(hairBack);

  const back = [];
  for (let i = 0; i < (mobile ? 70 : 140); i++) {
    const t = rnd() * 2 - 1, wob = (rnd() - 0.5) * 0.03, tip = tipY(t) - rnd() * 0.05;
    const pts = [];
    for (let k = 0; k <= 5; k++) {
      const kk = k / 5, y = Y0 + (tip - Y0) * kk, x = t * widthAt(kk) * 0.95 + wob * kk;
      pts.push(new THREE.Vector3(x, y, surfaceZ(x, y, true, 0.008 + 0.014 * Math.min(1, kk * 4))));
    }
    back.push(pts);
  }
  group.add(strands(back, 0.0072));

  // locks falling from the hood over the front of the shoulders
  const front = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < (mobile ? 20 : 38); i++) {
      const j = () => (rnd() - 0.5) * 0.02, len = rnd() * 0.06;
      const p0 = new THREE.Vector3(HEAD[0] + s * (0.058 + j()), HEAD[1] + 0.03 + j(), HEAD[2] - 0.02 + j());
      const p1 = new THREE.Vector3(HEAD[0] + s * (0.083 + j()), HEAD[1] - 0.06 + j(), HEAD[2] - 0.05 + j());
      const lows = [-0.15, -0.23, -0.3 - len].map((dy) => {
        const x = s * (0.1 + j()), y = HEAD[1] + dy;
        return new THREE.Vector3(x, y, surfaceZ(x, y, false, 0.012));
      });
      front.push([p0, p1, ...lows]);
    }
  }
  group.add(strands(front, 0.0082));

  // hands peeking out of the sleeves
  const hands = [-1, 1].map((s) => {
    const W = new THREE.Vector3(...WR(s)), E = new THREE.Vector3(...EL(s));
    const dir = W.clone().sub(E).normalize();
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.024, 20, 14), skin);
    hand.scale.set(1.15, 0.6, 1.6); hand.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir);
    const base = W.clone().addScaledVector(dir, 0.028); base.y -= 0.004;
    hand.position.copy(base); group.add(hand);
    return { hand, base };
  });

  // sneakers
  const upperMat = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.7 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.7 });
  for (const s of [-1, 1]) {
    const up = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.06, 0.2, 3, 0.025), upperMat); up.position.set(s * 0.115, 0.055, -1.06); up.castShadow = true;
    const sole = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.022, 0.21, 2, 0.008), soleMat); sole.position.set(s * 0.115, 0.016, -1.062);
    group.add(up, sole);
  }

  function animate(time) {
    const br = Math.sin(time * 1.7);
    hoodie.position.y = br * 0.0015; hairBack.position.y = hoodie.position.y;
    headG.rotation.x = Math.sin(time * 0.4) * 0.02; headG.rotation.y = Math.sin(time * 0.27) * 0.035;
    hands.forEach(({ hand, base }, i) => {
      hand.position.copy(base);
      hand.position.y += Math.max(0, Math.sin(time * (14 - i) + i * 1.7)) * 0.006;
      hand.position.x += Math.sin(time * (3.1 - i * 0.4) + i) * 0.006;
    });
  }

  return { group, animate };
}
