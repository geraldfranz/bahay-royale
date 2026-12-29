// Small helpers shared by every part of the scene. 1 unit = 1 real centimetre.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Phones get simpler shapes: same sizes and places, fewer triangles
export const lite = matchMedia('(pointer: coarse)').matches, few = (n, k = .5) => lite && n > 8 ? Math.max(8, Math.round(n * k)) : n;

let seed = 20261228;
export const rnd = (a = 1, b) => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return b === undefined ? r * a : a + r * (b - a);
};
export const pick = a => a[Math.floor(rnd(a.length))];
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function mesh(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  return m;
}
export function group(x = 0, y = 0, z = 0, ry = 0, ...kids) {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = ry;
  if (kids.length) g.add(...kids);
  return g;
}

// Box whose texture keeps a real-world scale, with the grain along the longest side.
export function box(w, h, d, mat, r = 0, k = .012) {
  const m = Math.min(w, h, d) / 2;
  const geo = r > (lite ? .2 : 0) ? new RoundedBoxGeometry(w, h, d, lite ? 1 : 2, Math.min(r, m * .98)) : new THREE.BoxGeometry(w, h, d);
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, s = [w, h, d], o = rnd(9);
  for (let i = 0; i < p.count; i++) {
    const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], c = [p.getX(i), p.getY(i), p.getZ(i)];
    const ax = a.indexOf(Math.max(...a)), q = [0, 1, 2].filter(j => j !== ax).sort((i, j) => s[j] - s[i]);
    uv.setXY(i, c[q[0]] * k + o, c[q[1]] * k + o * 1.7);
  }
  return new THREE.Mesh(geo, mat);
}
export const at = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
export const cyl = (r1, r2, h, mat, n = 24, open = false) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, few(n, .6), 1, open), mat);
export const ball = (r, mat, n = 24) => new THREE.Mesh(new THREE.SphereGeometry(r, n = few(n), Math.ceil(n * .7)), mat);
export const lathe = (pts, mat, n = 40) => { // an outline drawn from the top down would come out inside out, so turn it round
  let v = 0; for (let i = 1; i < pts.length; i++) { const [a, p] = pts[i - 1], [b, q] = pts[i]; v += (a * a + a * b + b * b) * (q - p); }
  return new THREE.Mesh(new THREE.LatheGeometry((v < 0 ? [...pts].reverse() : pts).map(p => new THREE.Vector2(p[0], p[1])), few(n)), mat);
};
export const torus = (R, r, mat, n = 40, arc = Math.PI * 2, m = 10) => new THREE.Mesh(new THREE.TorusGeometry(R, r, lite ? Math.min(m, 6) : m, few(n), arc), mat);
export const tube = (pts, r, mat, n = 40, closed = false) =>
  new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), few(n), r, lite ? 6 : 10, closed), mat);

// Tapered limb between two points.
export function limb(a, b, r1, r2, mat, n = 14) {
  const g = new THREE.Group(), d = b.clone().sub(a), L = d.length();
  const c = cyl(r2, r1, L, mat, n);
  c.position.copy(a).addScaledVector(d, .5);
  c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  const k = Math.max(6, Math.round(n * .7)), s1 = ball(r1, mat, k), s2 = ball(r2, mat, k);
  s1.position.copy(a); s2.position.copy(b);
  g.add(c, s1, s2);
  return g;
}
export function extrude(shape, depth, mat, bevel = 0, seg = 3) {
  return new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments: few(24, .35), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: lite ? 1 : seg
  }), mat);
}

// Merge everything under a group into one mesh per material, so the scene stays cheap to draw.
function chunks(g, size) { // splits a merged geometry into floor tiles, so tiles outside the view are never drawn
  const p = g.attributes.position.array, n = p.length / 9; if (!size || n < (lite ? 5000 : 900)) return [g];
  const by = new Map(); for (let i = 0; i < n; i++) { const o = i * 9, k = Math.floor((p[o] + p[o + 3] + p[o + 6]) / 3 / size) * 100 + Math.floor((p[o + 2] + p[o + 5] + p[o + 8]) / 3 / size); if (!by.has(k)) by.set(k, []); by.get(k).push(i); }
  return [...by.values()].map(t => { const q = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], w = a.itemSize * 3, d = new Float32Array(t.length * w); t.forEach((i, j) => d.set(a.array.subarray(i * w, i * w + w), j * w)); q.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize)); } return q; });
}
export function bake(root, size) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), by = new Map(), m4 = new THREE.Matrix4();
  root.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    m4.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(m4);
    if (m4.determinant() < 0) { // mirrored: flip winding
      for (const k of ['position', 'normal', 'uv']) {
        const a = g.attributes[k], z = a.itemSize, t = a.array;
        for (let i = 0; i < a.count; i += 3) for (let j = 0; j < z; j++) { const u = t[(i + 1) * z + j]; t[(i + 1) * z + j] = t[(i + 2) * z + j]; t[(i + 2) * z + j] = u; }
      }
    }
    g.clearGroups();
    if (!by.has(o.material)) by.set(o.material, []);
    by.get(o.material).push(g);
  });
  root.clear();
  for (const [mat, list] of by) for (const g of chunks(mergeGeometries(list, false), size)) {
    const m = new THREE.Mesh(g, mat), u = mat.userData;
    m.castShadow = !u.noCast; m.receiveShadow = !u.noReceive;
    for (const k of ['ghost', 'soft', 'cloth']) if (u[k]) m.userData[k] = true; if (u.hidden) m.visible = false;
    root.add(m);
  }
  return root;
}
