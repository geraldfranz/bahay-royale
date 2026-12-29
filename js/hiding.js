// Hideouts: things to crawl into, leaves and cloth that hide you, and small cover for the bare floor.
import * as THREE from 'three';
import * as T from './textures.js';
import { rnd, group, box, at, cyl, lathe, torus, tube, extrude } from './kit.js';
import { mats, poster, face, solid, solidIn, solidRound, colliders } from './sala.js';
import { floorY } from './world.js';

const PI = Math.PI, F = '"Bowlby One",Impact,sans-serif', once = {};
const std = (o, u) => { const m = new THREE.MeshStandardMaterial(o); if (u) m.userData = u; return m; }, keep = (k, f) => once[k] ||= f();
const sign = (key, w, h, bg, draw, o) => keep(key, () => poster(T.label(w, h, bg, draw), o));
const put = (g, ...m) => { g.add(...m); return g; }, inside = (x, z, ry) => (...a) => solidIn(x, z, ry, ...a);
const round = (C, x, z, r, y0, y1) => { for (const [a, b] of [[.95, .4], [.4, .95], [.73, .73]]) C(x, z, r * a, r * b, y0, y1); };
const geo = (p, uv, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
export const PITS = [], LEAVES = []; // sungka holes [x, y, z] and plants [x, z, radius]
export const NOOKS = []; // floor spots inside hideouts, where the good loot goes
const nook = (x, z, ry = 0, lx = 0, lz = 0) => NOOKS.push([x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)]);

// soft: blocks sight but not bullets. cloth: also keeps the camera on your side. hidden: only there for the sight check.
const veil = () => keep('veil', () => { const m = new THREE.MeshBasicMaterial(); m.userData = { soft: true, ghost: true, hidden: true, noCast: true }; return m; });

/* ---------- 1. kumot fort between the sofa and the coffee table ---------- */
function kumot(S) {
  const m = std({ map: T.tex(T.canvas(512, 512, g => {
    g.fillStyle = '#a8322f'; g.fillRect(0, 0, 512, 512); for (const [c, s, w] of [['rgba(247,226,170,.55)', 128, 44], ['rgba(24,52,104,.6)', 128, 22], ['rgba(255,255,255,.5)', 64, 5]]) { g.fillStyle = c; for (let i = 0; i < 512; i += s) { g.fillRect(i + 30, 0, w, 512); g.fillRect(0, i + 30, 512, w); } }
    g.fillStyle = 'rgba(0,0,0,.07)'; for (let i = 0; i < 512; i += 4) { g.fillRect(i, 0, 2, 512); g.fillRect(0, i, 512, 2); }
  }), .045, .045), roughness: .95, side: 2 }, { soft: true, ghost: true, cloth: true });
  const X0 = -110, Z0 = -118, Z1 = -86, top = (x, z) => { const t = Math.max(0, Math.min(1, (z - Z0) / (Z1 - Z0))), u = (x + 80) / 30; return 46.6 - 3.45 * t - 4 * t * (1 - t) * (15 - 4 * u * u) + Math.sin(x * .35 + z * .1) * .5 * Math.min(1, 6 * t * (1 - t)); };
  const sheet = (nu, nv, f) => { const p = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); if (i < nu && j < nv) { const a = j * (nu + 1) + i; ix.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); } } return new THREE.Mesh(geo(p, uv, ix), m); };
  S.add(sheet(36, 22, (u, v) => { const x = X0 + 60 * u, z = -127 + 50 * v; return [x, top(x, z), z, x, z]; }));
  const drop = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / L, nz = -(x1 - x0) / L, n = Math.ceil(L / 1.1);
    S.add(sheet(n, 9, (u, v) => { const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, y = top(x, z) * (1 - v), k = Math.sin(u * L * .95) * (.25 + v * .75) + Math.sin(u * L * .37 + 1) * v * .6; return [x + nx * k, Math.max(.05, y), z + nz * k, u * L + x0, y]; }));
    solid((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2 + .5, Math.abs(z1 - z0) / 2 + .5, 0, 26);
  };
  drop(-110, -118, -110, -106); drop(-110, -97, -110, -86); drop(-50, -118, -50, -109); drop(-50, -100, -50, -86); // side walls with a way in
  drop(-110, -118.4, -92, -118.4); drop(-72, -118.4, -58, -118.4); drop(-104, -85.6, -84, -85.6); drop(-66, -85.6, -50, -85.6); drop(-80, -108, -80, -92);
  for (let z = Z0 + 2; z < Z1; z += 4) { const y = top(-80, z); solid(-80, z, 30, 2, y - 1.4, y); }
  NOOKS.push([-95, -92], [-64, -112], [-90, -111]);
}

/* ---------- 2. things lost under the sofa ---------- */
function underSofa(S) {
  const lea = std({ color: '#2b1a12', roughness: .35 }), sole = mats.rubber;
  const shoe = (x, z, ry) => {
    const s = new THREE.Shape(); s.moveTo(-13, 0); s.lineTo(13.6, 0); s.bezierCurveTo(16, 3, 12, 6, 7, 6.6); s.bezierCurveTo(3, 7.4, 1, 10, -2, 10.6); s.lineTo(-12.4, 11.6); s.bezierCurveTo(-14, 8, -13.6, 4, -13, 0);
    const g = group(x, 1.3, z, ry), b = extrude(s, 6.4, lea, 1.4, 3); b.position.z = -3.2; put(g, b, at(box(28, 1.7, 9.6, sole, .7), .6, -.4, 0), at(box(8, 1.5, 9, sole, .4), -9.4, -.5, 0));
    for (let i = 0; i < 4; i++) g.add(at(cyl(.28, .28, 6, mats.white, 8), 2 + i * 1.5, 9.5 - i * .75, 0, PI / 2, .25 * (i % 2 ? 1 : -1))); S.add(g); const C = inside(x, z, ry); C(3.4, 0, 12.4, 4.9, 0, 7.6); C(-8, 0, 6.7, 4.9, 0, 12.6);
  };
  shoe(-122, -164, .5); shoe(-96, -180, -.7);
  { const x = -58, z = -148, ry = .35, g = group(x, 0, z, ry); put(g, at(box(19, 7, 12, mats.steel, 2), 0, 3.5, 0), at(box(19.6, 1.4, 12.6, mats.chrome, .6), 0, 7.2, 0), at(torus(3.4, .35, mats.chrome, 24, PI, 8), 0, 7.8, 0)); for (const s of [-1, 1]) g.add(at(box(.6, 4, 3, mats.chrome, .2), s * 9.9, 5.6, 0)); S.add(g); solid(x, z, 9.6, 6.2, 0, 7.9, ry); } // baunan
  { const g = group(-40, 0, -182, -.25), c = [mats.red, mats.teal, mats.yellow, mats.pink]; for (let i = 0; i < 7; i++) put(g, at(box(22, .9, 16, c[i % 4], .1), rnd(-1, 1), .5 + i, rnd(-1, 1), 0, rnd(-.12, .12)), at(box(21.4, .5, 15.4, mats.paper), 0, .95 + i, 0)); S.add(g); solid(-40, -182, 11, 8, 0, 7.4, -.25); }
  { const g = group(6, 0, -166); g.rotation.set(0, .6, .5); put(g, lathe([[0, 0], [.35, .2], [.5, 2], [3.4, 5.5], [4.2, 8], [3.2, 9.6], [.9, 10.2], [.9, 11.2], [0, 11.3]], mats.pine, 28), at(torus(4.1, .22, mats.red, 28, 2 * PI, 6), 0, 7.6, 0, PI / 2), at(torus(3.2, .2, mats.blue, 28, 2 * PI, 6), 0, 5.6, 0, PI / 2)); S.add(g); solid(3, -164.6, 3.6, 3.4, 0, 8, .6); } // trumpo
  const fz = std({ color: '#8d867c', roughness: 1 }, { soft: true, ghost: true }), dust = (x, z, r) => {
    const g = group(x, r * .8, z);
    for (let i = 0; i < 7; i++) { const a = rnd(6.3), q = new THREE.Mesh(new THREE.IcosahedronGeometry(r * rnd(.5, .75), 2), fz), p = q.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const n = 1 + .13 * Math.sin(p.getX(k) * 5 + i) * Math.cos(p.getZ(k) * 6 + p.getY(k) * 4); p.setXYZ(k, p.getX(k) * n, p.getY(k) * n, p.getZ(k) * n); } q.geometry.attributes.normal.copy(p); q.geometry.normalizeNormals(); g.add(at(q, Math.cos(a) * r * .5, rnd(-.2, .35) * r, Math.sin(a) * r * .5)); }
    for (let i = 0; i < 34; i++) { const a = rnd(6.3), b = a + rnd(.5, 1.6), y = rnd(-.5, 1) * r, k = Math.sqrt(1.15 - (y / r) ** 2 * .9) * r; g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[a, .7, y * .8], [(a + b) / 2, 1.04, y + r * .06], [b, rnd(.85, 1.15), Math.max(-r * .7, y - r * .2)]].map(q => new THREE.Vector3(Math.cos(q[0]) * k * q[1], q[2], Math.sin(q[0]) * k * q[1]))), 6, .028, 3), fz)); } S.add(g); solid(x, z, r * .85, r * .85, 0, r * 1.7, .5);
  };
  dust(-144, -146, 4.6); dust(-84, -142, 4); dust(-22, -146, 4.8); dust(-70, -170, 4.4); dust(-8, -186, 4); dust(-148, -182, 5); dust(27, -148, 4.2); dust(-108, -140, 3.6);
  NOOKS.push([-110, -174], [-52, -172], [-134, -178]);
}

/* ---------- 3. sungka board on the rug ---------- */
function sungka(S) {
  const x = 54, z = 88, ry = .1, g = group(x, .8, z, ry), H = 7.2, B = 1.5, w = mats.narra, s = new THREE.Shape(); s.moveTo(-36, -9.6); s.lineTo(36, -9.6); s.bezierCurveTo(44, -9, 45, -3, 47, 0); s.bezierCurveTo(45, 3, 44, 9, 36, 9.6); s.lineTo(-36, 9.6); s.bezierCurveTo(-44, 9, -45, 3, -47, 0); s.bezierCurveTo(-45, -3, -44, -9, -36, -9.6);
  const low = extrude(s, B, w, .2); low.rotation.x = -PI / 2; const pits = []; for (let i = -3; i <= 3; i++) for (const e of [-1, 1]) pits.push([i * 8.4, e * 4.7, 3.5]); pits.push([-37, 0, 5.8], [37, 0, 5.8]);
  for (const [a, b, r] of pits) { const h = new THREE.Path(); h.absarc(a, -b, r, 0, 2 * PI, true); s.holes.push(h); } const up = extrude(s, H - B, mats.oak, .25, 2); up.rotation.x = -PI / 2; up.position.y = B; put(g, low, up);
  for (const [a, b, r] of pits) g.add(at(torus(r + .15, .28, w, 30, 2 * PI, 6), a, H + .2, b, PI / 2));
  const sh = new THREE.SphereGeometry(.62, 9, 7); sh.scale(1, .6, .8); for (const [a, b, r] of pits) for (let i = 0; i < (r > 5 ? 9 : 4); i++) { const q = rnd(6.3), k = r * rnd(.45, .85); g.add(at(new THREE.Mesh(sh, i % 3 ? mats.cream : mats.white), a + Math.cos(q) * k, B + .55, b + Math.sin(q) * k, rnd(1), q)); }
  S.add(g); const C = inside(x, z, ry), t = H + 1, f = B + 1; C(0, 0, 44, 9.4, 0, f); C(0, 8.95, 40, .75, f, t); C(0, -8.95, 40, .75, f, t); C(0, 0, 31, 1.3, f, t);
  for (let i = -3; i <= 4; i++) { const a = (i - .5) * 8.4; for (const e of [-1, 1]) C(a, e * 4.7, 1, 3.7, f, t); } for (const e of [-1, 1]) { C(e * 44, 0, 1.4, 6, f, t); C(e * 45.3, 0, 1.3, 2.4, 0, t); C(e * 37, 7.2, 5.4, 1.4, f, t); C(e * 37, -7.2, 5.4, 1.4, f, t); }
  const c = Math.cos(ry), n = Math.sin(ry); PITS.push(...pits.map(([a, b]) => [x + a * c + b * n, f, z - a * n + b * c]));
}

/* ---------- 4. noodle cartons ---------- */
function carton(S, x, z, ry, w, h, d, y, doors, brand) { // doors: { l, r, f, b }, each an offset along that wall
  const g = group(x, y, z, ry), C = inside(x, z, ry), t = .7, k = mats.card, DW = 4.6, DH = 9.5;
  const wall = (len, off, make) => { if (off === undefined) return make(0, len / 2, 0, h); const a = off - DW, b = off + DW; make((a - len / 2) / 2, (a + len / 2) / 2, 0, h); make((b + len / 2) / 2, (len / 2 - b) / 2, 0, h); make(off, DW, DH, h); };
  const X = e => (c, half, y0, y1) => { if (half < .3) return; g.add(at(box(half * 2, y1 - y0, t, k, .1), c, (y0 + y1) / 2, e * (d / 2 - t / 2))); C(c, e * (d / 2 - t / 2), half, .6, y + y0, y + y1); };
  const Z = e => (c, half, y0, y1) => { if (half < .3) return; g.add(at(box(t, y1 - y0, half * 2, k, .1), e * (w / 2 - t / 2), (y0 + y1) / 2, c)); C(e * (w / 2 - t / 2), c, .6, half, y + y0, y + y1); };
  if (!doors) { g.add(at(box(w, h, d, k, .3), 0, h / 2, 0)); solid(x, z, w / 2, d / 2, y, y + h, ry); }
  else { wall(w, doors.f, X(1)); wall(w, doors.b, X(-1)); wall(d, doors.r, Z(1)); wall(d, doors.l, Z(-1)); g.add(at(box(w, t, d, k, .1), 0, h - t / 2, 0), at(box(w, .3, d, k), 0, .15, 0)); C(0, 0, w / 2, d / 2, y + h - 1, y + h); }
  const [n, c, sub] = brand, m = sign('ct' + n, 1024, 512, '#c79a63', (q, W) => { q.fillStyle = c; q.fillRect(0, 60, W, 270); T.fit(q, n, W / 2, 200, 940, 190, F, '#fff'); T.fit(q, sub, W / 2, 410, 860, 84, F, c); }, { roughness: .9 }), fw = Math.min(w - 2, (h - 1) * 2), fh = fw / 2;
  if (!doors || doors.b === undefined) g.add(face(fw, fh, m, 0, h / 2, -d / 2 - .06, PI)); if (!doors || doors.f === undefined) g.add(face(fw, fh, m, 0, h / 2, d / 2 + .06)); const tw = Math.min(w - 2, (d - 1) * 2); g.add(face(tw, tw / 2, m, 0, h + .06, 0, 0, -PI / 2)); S.add(g);
}
function cartons(S) {
  const A = ['MAMI', '#c4201d', 'instant · 24 pakete'], B = ['KAPE', '#5a2d14', '3-in-wan · 60 pcs'], C = ['SABON', '#1d55a8', 'panlaba · 48 pcs'];
  carton(S, 104, 183, .06, 30, 19, 24, 0, { b: 4, r: -3 }, A); carton(S, 137, 184, -.05, 30, 19, 22, 0, { l: -2, b: 6, r: 3 }, C); carton(S, 169.5, 184, .03, 28, 19, 22, 0, { l: 2, b: -4 }, A);
  carton(S, 120, 186, .1, 28, 15, 18, 19, null, B); carton(S, 154, 187, -.12, 26, 15, 17, 19, null, C); carton(S, 136, 188, .05, 24, 13, 15, 34, null, A);
  carton(S, 80.5, 188, 0, 15, 13.3, 14, 0, null, B); carton(S, 72.8, 174.5, .06, 15, 7, 12, 0, null, C); // steps up; the low one stays clear of the big carton, or bots on it push against that wall for ever
  NOOKS.push([104, 184], [140, 188], [173, 188]);
}

/* ---------- 5. wires and tapes under the TV ---------- */
function underTv(S) {
  const N = ['KASAL NI ATE', 'BINYAG 1994', 'PASKO SA PROBINSYA', 'KARAOKE VOL. 3'];
  const tape = (x, z, ry, y, t) => { const g = group(x, y, z, ry), m = sign('vh' + t, 640, 86, '#f3ead2', (c, w, h) => { c.fillStyle = '#c4201d'; c.fillRect(0, 0, 60, h); T.fit(c, t, w / 2 + 30, h / 2, 520, 56, F, '#1a1512'); }); put(g, at(box(19, 2.5, 10.4, mats.black, .25), 0, 1.25, 0), face(15, 2, m, 0, 1.25, 5.24), face(15, 2, m, 0, 1.25, -5.24, PI), at(cyl(1.7, 1.7, .1, mats.white, 20), -4, 2.52, 0), at(cyl(1.7, 1.7, .1, mats.white, 20), 4, 2.52, 0)); S.add(g); };
  const st = (x, z, ry, n, y = 0) => { for (let i = 0; i < n; i++) tape(x + rnd(-.5, .5), z + rnd(-.5, .5), ry + rnd(-.07, .07), y + i * 2.5, N[(i + Math.abs(Math.round(x + z))) % 4]); solid(x, z, 9.5, 5.2, y, y + n * 2.5, ry); };
  st(-222, 26, .3, 2); st(-232, 54, 1.3, 2); st(-214, 66, -.4, 2); st(-226, -14, .9, 2); st(-215, -44, 1.5, 2); st(-191, 46, 1.45, 2); st(-191, 66.5, 1.7, 4); st(-226, -42, .2, 5, 10); st(-212, 30, 1.4, 3, 10);
  { const g = group(-207, 0, -13, .1); g.add(at(box(8, 3.6, 26, mats.white, .8), 0, 1.8, 0)); for (let i = -2; i <= 2; i++) g.add(at(box(4.4, .3, 3.6, mats.black, .1), 0, 3.6, i * 4.6), at(box(3.4, 1.8, 2.8, i % 2 ? mats.black : mats.white, .5), 0, 4.5, i * 4.6)); S.add(g); solid(-207, -13, 4, 13, 0, 5.4, .1); }
  const w = (p, m = mats.rubber, r = .55) => S.add(tube(p, r, m, 70)); // loops too low to block you
  w([[-207, 5, -17.6], [-202, 2.4, -19], [-196, .6, -26], [-204, .6, -34], [-220, .6, -30], [-228, .6, -20], [-240, 1, -26], [-247, 20, -26]]); w([[-207, 5, -3.8], [-201.5, 2.5, -1], [-196.5, .6, 7], [-196.5, .6, 24], [-204, .6, 40], [-218, .6, 42], [-238, .6, 38], [-247, 24, 34]], mats.white); w([[-207, 5, -8.4], [-200, 3, -7], [-194, .6, 2], [-194, .6, 20], [-201, .6, 32], [-226, .6, 40], [-247, 16, 46]], mats.yellow, .4);
  { const g = group(-224, 10, 58, PI / 2); put(g, at(box(26, 8, 24, mats.black, .7), 0, 4, 0), at(box(20, 2.2, .3, mats.iron), -1, 5.6, 12.1), at(box(5, 1.4, .3, keep('led', () => std({ color: '#002211', emissive: '#35ff9a', emissiveIntensity: 1.6 }))), 9, 2.4, 12.1)); S.add(g); solid(-224, 58, 12, 13, 10, 18); }
  NOOKS.push([-238, 14], [-236, -56], [-226, 40]);
}

/* ---------- 6. softdrinks crate on its side ---------- */
function crate(S) {
  const x = 130, z = -142, ry = .22, g = group(x, 0, z, ry), C = inside(x, z, ry), R = mats.red, D = 20, U = 7.9, W = 8.4;
  for (let i = 0; i <= 3; i++) { g.add(at(box(W * 4 + 1, .8, D, R, .2), 0, .4 + i * U, 0)); C(0, 0, W * 2 + .5, D / 2, i * U, i * U + .8); }
  for (let i = -2; i <= 2; i++) { g.add(at(box(.8, U * 3 + .8, D, R, .2), i * W, U * 1.5 + .4, 0)); C(i * W, 0, .45, D / 2, 0, U * 3 + .8); }
  g.add(at(box(W * 4 + 1, U * 3 + .8, .8, R, .2), 0, U * 1.5 + .4, -D / 2 + .4)); C(0, -D / 2 + .4, W * 2, .5, 0, U * 3 + .8);
  const lb = sign('crt', 1024, 200, '#c4201d', (c, w, h) => T.fit(c, 'SOPDRINKS', w / 2, h / 2, 940, 150, F, '#fff')); g.add(face(30, 6, lb, 0, 12, -D / 2 - .06, PI), face(18, 5, lb, W * 2 + .56, 12, 0, PI / 2), face(18, 5, lb, -W * 2 - .56, 12, 0, -PI / 2));
  const br = std({ color: '#5b2a10', roughness: .08, metalness: .15 }), P = [[0, 0], [3, .1], [3.2, .8], [3.2, 12], [2.5, 15], [1.3, 18.5], [1.1, 23], [1.35, 23.2], [1.3, 24], [0, 24]], bl = sign('sar', 900, 256, '#f4e6c2', (c, w, h) => { for (const q of [225, 675]) T.fit(c, 'SOPDRINKS', q, h / 2, 380, 150, F, '#8a1d14'); });
  const bot = (a, b, y = 0, lie = false) => { const q = group(a, y, b); q.add(lathe(P, br, 26), at(cyl(3.26, 3.26, 5.4, bl, 26, true), 0, 7.4, 0), at(cyl(1.5, 1.5, .8, mats.gold, 20), 0, 24.2, 0)); if (lie) { q.rotation.x = PI / 2; q.position.y = y + 3.2; } return q; };
  for (const [i, j] of [[-1.5, 2], [1.5, 1], [.5, 2]]) { g.add(bot(i * W, -9, j * U + .9, true)); C(i * W, 2, 3, 11, j * U, j * U + 7); } S.add(g);
  for (const [a, b] of [[112, -119], [120, -114], [147, -122], [101, -128]]) { S.add(bot(a, b)); solidRound(a, b, 3.15, 0, 17, .4); }
  nook(x, z, ry, -W * .5, -4); nook(x, z, ry, W * .5, -4);
}

/* ---------- 7. bayong on its side ---------- */
function bayong(S) {
  const x = -173, z = 20, ry = .15, g = group(x, 0, z, ry), m = std({ map: T.tex(T.canvas(256, 256, c => { for (let y = 0; y < 16; y++) for (let i = 0; i < 16; i++) { c.fillStyle = Math.floor(y / 4) % 2 && (i + y) % 4 < 2 ? '#8a2f24' : (i + y) % 2 ? '#d8b26a' : '#e6c988'; c.fillRect(i * 16, y * 16, 16, 16); c.fillStyle = 'rgba(60,30,0,.28)'; if ((i + y) % 2) c.fillRect(i * 16, y * 16, 16, 3); else c.fillRect(i * 16, y * 16, 3, 16); } }), 5, 2), roughness: .85, side: 2 });
  const L = 32, HW = 13, HH = 10.5, n = 48, p = [], uv = [], ix = [], ring = (i, u) => { const a = i / n * 2 * PI, c = Math.cos(a), s = Math.sin(a), e = .42, k = 1 + .02 * Math.sin(a * 6 + u * 5); return [Math.sign(c) * Math.abs(c) ** e * HW * k, HH + Math.sign(s) * Math.abs(s) ** e * HH * (1 - .05 * u)]; };
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= n; i++) { const [a, b] = ring(i, j / 8); p.push(L / 2 - j / 8 * L, Math.max(.12, b), a); uv.push(i / n, j / 8); if (i < n && j < 8) { const q = j * (n + 1) + i; ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }
  g.add(new THREE.Mesh(geo(p, uv, ix), m), at(box(.6, HH * 1.9, HW * 1.92, m, .2, .04), -L / 2 + .3, HH * .96, 0));
  g.add(tube([[L / 2 - 1, 20.6, -6], [L / 2 + 5, 21, -5.5], [L / 2 + 9, 15, 0], [L / 2 + 5, 21, 5.5], [L / 2 - 1, 20.6, 6]], .6, mats.straw, 30), tube([[L / 2 - 1, .7, -7], [L / 2 + 9, .7, -6.5], [L / 2 + 14, .7, 0], [L / 2 + 9, .7, 6.5], [L / 2 - 1, .7, 7]], .6, mats.straw, 30)); S.add(g);
  const C = inside(x, z, ry); C(0, HW - .4, L / 2, .8, 0, 19); C(0, -HW + .4, L / 2, .8, 0, 19); C(-L / 2 + .3, 0, .7, HW, 0, 20); C(0, 0, L / 2, HW - .5, 18.6, 21); nook(x, z, ry, -9, 4); nook(x, z, ry, -4, -5);
}

/* ---------- 8. sacks of rice ---------- */
function sacks(S) {
  const m = sign('bigas', 1024, 1024, '#efe9da', (g, w, h) => { g.fillStyle = 'rgba(120,100,60,.13)'; for (let i = 0; i < w; i += 8) { g.fillRect(i, 0, 3, h); g.fillRect(0, i, w, 3); } g.fillStyle = '#1d7f51'; g.fillRect(0, 170, w, 40); g.fillRect(0, 800, w, 40); T.fit(g, 'BIGAS', w / 2, 400, 820, 270, F, '#c4201d'); T.fit(g, 'SINANDOMENG', w / 2, 600, 800, 100, F, '#1d55a8'); T.fit(g, 'maputi · mabango · 25 kilo', w / 2, 710, 800, 58, F, '#1a1512'); }, { roughness: .95 });
  const sack = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d, 16, 18, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, y = p.getY(i) / h * 2, z = p.getZ(i) / d * 2, e = Math.sqrt(Math.max(0, 1 - Math.abs(y < 0 ? y * .88 : y) ** 7)), r = Math.sqrt(Math.max(0, 1 - .6 * x * x * z * z)); p.setX(i, x * w / 2 * (.8 + .2 * e) * r + Math.sin(y * 7 + z * 2) * .35); p.setZ(i, z * d / 2 * (.25 + .75 * e) * r * (1 - .18 * x * x) + Math.sin(y * 9 + x * 4) * .3); p.setY(i, p.getY(i) + Math.sin(x * 9) * .25 * Math.abs(y)); } g.computeVertexNormals(); return new THREE.Mesh(g, m); };
  S.add(at(sack(29, 42, 18), 60, 20.6, -58, -.07, .35)); solidIn(60, -58, .35, 0, .8, 14, 5, 0, 38); solidIn(60, -58, .35, 0, .8, 9.6, 8.4, 0, 38); solidIn(60, -58, .35, 0, .8, 12, 7, 0, 38); const b = sack(28, 42, 15); S.add(at(b, 38, 7.2, -84)); b.rotation.set(-PI / 2, .55, 0, 'YXZ'); solid(38, -84, 13.2, 15, 0, 13.4, .55); solid(38, -84, 10.5, 19.6, 0, 11, .55);
}

/* ---------- 9. planggana propped up like a trap ---------- */
function planggana(S) {
  const x = -30, z = 96, ry = PI, th = .27, g = group(x, 0, z, ry), m = std({ color: '#2f9a8c', roughness: .3, side: 2 }), RR = 23, q = group(0, 0, -RR); q.rotation.x = -th;
  q.add(at(lathe([[RR + 1, 0], [RR + .9, .7], [RR, .5], [20, 8.6], [18.6, 10], [0, 10.2]], m, 56), 0, 0, RR), at(torus(RR + .6, .55, m, 56, 2 * PI, 8), 0, .4, RR, PI / 2)); for (const r of [6, 12]) q.add(at(torus(r, .3, m, 40, 2 * PI, 6), 0, 10.3, RR, PI / 2)); g.add(q);
  const C = inside(x, z, ry), rim = lz => (lz + RR) * Math.tan(th); for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI, lx = Math.cos(a) * 22, lz = Math.sin(a) * 22, y = rim(lz); if (y < 5.2) C(lx, lz, .8, 2.8, y, y + 9, -a); }
  for (let k = -20; k < 20; k += 4) { const lz = k + 2, h = Math.sqrt(Math.max(0, 380 - lz * lz)); C(0, lz, h, 2, rim(lz) + 9.2, rim(lz) + 10.8); }
  for (const s of [-1, 1]) { const px = s * 13, pz = 17.4, h = rim(pz) + .4; g.add(at(cyl(2.5, 2.5, h, s < 0 ? mats.steel : mats.red, 26), px, h / 2, pz), at(cyl(2.7, 2.7, .5, mats.pine, 26), px, .25, pz)); C(px, pz, 2.2, 2.2, 0, h); } S.add(g); nook(x, z, ry, -4, -6); nook(x, z, ry, 6, -2);
}

/* ---------- 10. plants: leaves hide you, bullets go through ---------- */
function plant(S, x, z, R, seed) {
  const pot = keep('terra', () => std({ color: '#b5562f', roughness: .85 })), soil = keep('soil', () => std({ color: '#2d1c12', roughness: 1 })), gr = ['#2f7a35', '#5aa03c'].map(c => keep('lf' + c, () => std({ color: c, roughness: .5, side: 2 }, { ghost: true }))), g = group(x, 0, z);
  put(g, lathe([[0, 0], [5.6, 0], [7.6, 11], [8.6, 11], [8.6, 14], [7.4, 14], [7.2, 12.6], [0, 12.6]], pot, 32), at(cyl(9.4, 9, 1.1, pot, 32), 0, .55, 0), at(cyl(7.2, 7.2, .3, soil, 24), 0, 12.8, 0));
  const leaf = (a, r, hi, end, w, m) => { const p = [], uv = [], ix = [], n = 8, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i <= n; i++) { const t = i / n, d = 1.5 + r * (t * .55 + .45 * t * t), y = 12.8 + hi * 3.6 * t * (1 - t) + (end - 12.8) * t * t, k = w * Math.sin(Math.min(1, t * .93 + .06) * PI) ** .7; for (const e of [-1, 0, 1]) { p.push(c * d - s * k * e, y + Math.abs(e) * k * .28, s * d + c * k * e); uv.push(e, t); } if (i < n) { const o = i * 3; ix.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); } } g.add(new THREE.Mesh(geo(p, uv, ix), m)); };
  const N = Math.round(R * 1.7); for (let i = 0; i < N; i++) leaf(i / N * 2 * PI + rnd(-.06, .06) + seed, R * rnd(.86, 1.02), rnd(13, 18), rnd(.2, 1.6), rnd(2.3, 3), gr[i % 2]); for (let i = 0; i < 16; i++) leaf(i * 2.4 + seed, R * rnd(.55, .75), rnd(20, 27), rnd(9, 16), rnd(2.4, 3.2), gr[i % 2]);
  g.add(at(cyl(R * .8, R * .9, 10, veil(), 18, true), 0, 5, 0)); S.add(g); solidRound(x, z, 7.6, 0, 13, .4); LEAVES.push([x, z, R * .85]); NOOKS.push([x > 0 ? x - 11 : x + 11, z + 4]);
}

/* ---------- small cover, dropped wherever the floor is still bare ---------- */
const lie = (S, x, z, ry) => { const g = group(x, floorY(x, z), z, ry); S.add(g); return [g, inside(x, z, ry)]; };
const SMALL = [
  (S, x, z, r) => { // a notebook standing like a tent
    const [g, C] = lie(S, x, z, r), th = .62, m = sign('ntb', 700, 500, '#1d55a8', (c, w) => { c.fillStyle = '#fff'; c.fillRect(150, 90, 400, 190); T.fit(c, 'KUWADERNO', w / 2, 150, 360, 60, F, '#1d55a8'); T.fit(c, 'Grade 4 · Mabait', w / 2, 225, 340, 38, F, '#1a1512'); T.fit(c, 'huwag kopyahin', w / 2, 400, 500, 56, F, '#ffd95a'); });
    for (const s of [-1, 1]) { const q = group(0, 12.4, 0); q.rotation.x = -s * th; q.add(at(box(19, 15.2, .35, mats.paper), 0, -7.6, 0), face(19.2, 15.3, m, 0, -7.6, s * .22, s < 0 ? PI : 0)); g.add(q); for (const [y0, y1] of [[0, 5], [5, 9], [9, 12.6]]) C(0, s * (12.4 - (y0 + y1) / 2) * Math.tan(th), 9.5, 1.55, y0, y1); }
  },
  (S, x, z, r) => { // a crisps tube to crawl through
    const [g, C] = lie(S, x, z, r), m = sign('chp', 1024, 512, '#1d7f51', (c, w) => { c.fillStyle = '#ffd95a'; c.fillRect(0, 60, w, 60); for (const q of [256, 768]) { T.fit(c, 'CHICHI', q, 230, 430, 130, F, '#fff'); T.fit(c, 'RYA', q, 370, 300, 130, F, '#ffd95a'); } }, { side: 2, roughness: .4 });
    g.add(at(cyl(4.7, 4.7, 25, m, 34, true), 0, 4.5, 0, 0, 0, PI / 2)); for (const s of [-1, 1]) { g.add(at(torus(4.7, .25, mats.steel, 34, 2 * PI, 6), s * 12.5, 4.5, 0, 0, PI / 2)); C(0, s * 4.5, 12.5, .5, 0, 8); } C(0, 0, 12.5, 4, 8.6, 9.4);
  },
  (S, x, z, r) => { // matchboxes on end
    const [g, C] = lie(S, x, z, r), m = sign('psp', 330, 440, '#c4201d', c => { c.strokeStyle = '#f4b71c'; c.lineWidth = 16; c.strokeRect(14, 14, 302, 412); T.fit(c, 'POSPORO', 165, 170, 260, 70, F, '#ffd95a'); T.fit(c, 'huwag', 165, 270, 240, 44, F, '#fff'); T.fit(c, 'paglaruan', 165, 330, 240, 44, F, '#fff'); });
    for (const [a, b, q] of [[-3, 0, .1], [3.4, 1.4, -.35]]) { const k = group(a, 0, b, q); k.add(at(box(5.6, 7.4, 2.6, mats.pine, .1), 0, 3.7, 0), face(5.4, 7.2, m, 0, 3.7, 1.33), face(5.4, 7.2, m, 0, 3.7, -1.33, PI)); g.add(k); C(a, b, 2.8, 1.4, 0, 7.4, q); }
  },
  (S, x, z, r) => { const [g, C] = lie(S, x, z, r), m = keep('tsu', () => std({ color: '#f7f4ee', roughness: 1 })); g.add(lathe([[2, 0], [5.6, 0], [5.7, .3], [5.7, 9.7], [5.6, 10], [2, 10], [2, 0]], m, 36), at(box(9.6, .08, 8, m), 6, .08, 5.4)); round(C, 0, 0, 5.6, 0, 10); }, // tissue roll
  (S, x, z, r) => { // a mug on its side
    const [g, C] = lie(S, x, z, r), m = keep('mug', () => std({ color: '#f1efe6', roughness: .25, side: 2 })); g.add(at(cyl(5, 4.6, 11, m, 34, true), 0, 4.9, 0, PI / 2), at(cyl(4.6, 4.6, .4, m, 34), 0, 4.8, -5.4, PI / 2), at(torus(3, .7, m, 20, PI, 8), 4.7, 5.2, 0, PI / 2, 0, -PI / 2), at(torus(5, .3, mats.blue, 34, 2 * PI, 6), 0, 4.9, 5.5));
    C(-4.5, 0, .6, 5.5, 0, 8.6); C(4.5, 0, .6, 5.5, 0, 8.6); C(0, -5.3, 4.6, .5, 0, 9); C(0, 0, 4, 5.5, 8.9, 9.8); C(6.7, 0, 1.8, 3.4, 4.4, 6);
  },
  (S, x, z, r) => { // chocolate milk
    const [g, C] = lie(S, x, z, r), m = sign('gts', 420, 700, '#fbf6e6', (c, w) => { c.fillStyle = '#5a2d14'; c.fillRect(0, 0, w, 210); T.fit(c, 'TSOKO', w / 2, 110, 360, 110, F, '#fff'); T.fit(c, 'GATAS', w / 2, 330, 360, 110, F, '#5a2d14'); T.fit(c, 'pampatangkad', w / 2, 560, 340, 50, F, '#c4201d'); });
    for (const [a, b, q] of [[0, 0, 0], [7, 1.4, .35]]) { const k = group(a, 0, b, q); k.add(at(box(6.4, 11, 4.4, mats.white, .2), 0, 5.5, 0), face(6.2, 10.8, m, 0, 5.5, 2.23), face(6.2, 10.8, m, 0, 5.5, -2.23, PI), at(cyl(.3, .3, 5, mats.red, 8), 1.8, 12.4, 0, 0, 0, -.2)); g.add(k); C(a, b, 3.2, 2.2, 0, 11, q); }
  },
  (S, x, z, r) => { // dice
    const [g, C] = lie(S, x, z, r), P = [[0, 0], [-1.3, -1.3], [1.3, 1.3], [1.3, -1.3], [-1.3, 1.3]];
    for (const [a, b, q, t] of [[0, 0, 0, 0], [5.4, 1.8, .5, 0], [2.6, 1, .25, 1]]) { const k = group(a, t * 4.9, b, q), d = t ? mats.white : mats.black, dot = (...p) => k.add(at(cyl(.45, .45, .08, d, 10), ...p)); k.add(at(box(4.8, 4.8, 4.8, t ? mats.red : mats.white, .5), 0, 2.4, 0)); for (const [u, v] of P) { for (const s of [-1, 1]) { dot(u, 2.4 + v, s * 2.41, PI / 2); dot(s * 2.41, 2.4 + v, u, 0, 0, PI / 2); } dot(u, 4.82, v); } g.add(k); C(a, b, 2.4, 2.4, t * 4.9, t * 4.9 + 4.8, q); }
  },
  (S, x, z, r) => { // baby powder and an eraser
    const [g, C] = lie(S, x, z, r), m = sign('plb', 900, 512, '#f7c6d4', c => { for (const q of [225, 675]) { T.fit(c, 'PULBOS', q, 190, 380, 120, F, '#b8203c'); T.fit(c, 'amoy baby', q, 330, 320, 60, F, '#1d55a8'); } });
    g.add(lathe([[0, 0], [3.6, 0], [3.9, .5], [3.9, 11], [3.2, 13], [2, 14], [2, 16.4], [0, 16.5]], mats.white, 32), at(cyl(3.95, 3.95, 7, m, 32, true), 0, 6, 0), at(box(7.4, 3.6, 3.4, mats.pink, .5), 7.6, 1.8, 2, 0, .5)); round(C, 0, 0, 3.9, 0, 14); C(7.6, 2, 3.7, 1.7, 0, 3.6, .5);
  },
  (S, x, z, r) => { // clothespins stacked like a teepee
    const [g, C] = lie(S, x, z, r), c = [mats.pine, mats.teal, mats.pine, mats.orange]; for (let i = 0; i < 4; i++) { const a = i * 1.57, k = group(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6); k.rotation.set(0, -a, .27, 'YXZ'); for (const s of [-1, 1]) k.add(at(box(.9, 9, 1.7, c[i], .2), s * .62, 4.5, 0)); k.add(at(torus(.9, .22, mats.steel, 16, 2 * PI, 6), 0, 5, 0)); g.add(k); } C(0, 0, 3, 3, 0, 8.6, .4);
  },
  (S, x, z, r) => { // garapon of candy
    const [g, C] = lie(S, x, z, r), m = keep('gar', () => poster(T.canvas(876, 256, c => { c.fillStyle = '#7a2436'; c.fillRect(0, 0, 876, 256); const q = ['#e8332b', '#ffd23c', '#4ac27a', '#ff9fca', '#4aa8ff', '#fff']; for (let i = 0; i < 400; i++) { const a = i * .7549 % 1 * 876, b = i * .5698 % 1 * 256; c.fillStyle = q[i % 6]; c.beginPath(); c.arc(a, b, 17, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(a - 5, b - 6, 4, 0, 7); c.fill(); } }), { roughness: .06 }));
    g.add(at(cyl(6, 6, 11, m, 36, true), 0, 5.7, 0), at(cyl(6, 5.6, .4, mats.white, 36), 0, .2, 0), at(cyl(5, 6, 1.4, m, 36, true), 0, 11.9, 0), at(cyl(5.3, 5.3, 2.4, mats.red, 36), 0, 13.6, 0)); round(C, 0, 0, 5.9, 0, 14.6);
  }
];
function scatter(S) {
  const P = [], big = c => c.y0 < 3.1 && c.y1 > .8, // low things only need a little room around them
     gap = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return Math.hypot(Math.max(0, Math.abs(dx * c.c - dz * c.s) - c.hx), Math.max(0, Math.abs(dx * c.s + dz * c.c) - c.hz)); };
  for (let z = -180; z <= 180; z += 4) for (let x = -230; x <= 230; x += 4) if (Math.hypot(x + 39, z - 140) > 24) P.push({ x, z, d: 99 }); // the wind-up jeepney is parked at -39, 140
  let done = 0, i = 0; for (; i < 34; i++) {
    for (; done < colliders.length; done++) { const c = colliders[done]; if (big(c)) for (const p of P) { const d = gap(c, p.x, p.z) + (c.y1 > 3.4 ? 0 : 5); if (d < p.d) p.d = d; } }
    let b = P[0]; for (const p of P) if (p.d > b.d) b = p; if (b.d < 14.5) break; SMALL[(i * 7 + 1) % SMALL.length](S, b.x + rnd(-1.5, 1.5), b.z + rnd(-1.5, 1.5), rnd(6.3));
  }
  return i;
}

export function hiding(S) {
  kumot(S); underSofa(S); sungka(S); cartons(S); underTv(S); crate(S); bayong(S); sacks(S); planggana(S); plant(S, 226, -30, 20, 0); plant(S, 228, 72, 19, 1.3); plant(S, -228, 160, 18, .6);
  return { small: scatter(S) };
}
