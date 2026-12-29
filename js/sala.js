// Sala ni Lola: the room, its furniture and the clutter that becomes cover.
import * as THREE from 'three';
import * as T from './textures.js';
import { cover } from './cover.js';
import { hiding } from './hiding.js';
import { vendorUmbrella } from './chutes.js';
import { lite, rnd, pick, V, mesh, group, box, at, cyl, ball, lathe, torus, tube, limb, extrude, bake } from './kit.js';

const PI = Math.PI, DISPLAY = '"Bowlby One",Impact,sans-serif';
export const SUN = V(-1, -.625, .36);            // direction the afternoon sun travels
export const WIN = { x: 250, y0: 88, y1: 222, z0: -95, z1: 75 };
export const colliders = [];
export const solid = (x, z, hx, hz, y0, y1, rot = 0) => colliders.push({ x, z, hx, hz, y0, y1, c: Math.cos(rot), s: Math.sin(rot) });
// Collider placed in the local space of something standing at (x, z) and turned by ry.
export const solidIn = (x, z, ry, lx, lz, hx, hz, y0, y1, r2 = 0) => solid(x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry), hx, hz, y0, y1, ry + r2);

// Something round: three boxes stay within 3% of the circle outside and 13% inside.
export const solidRound = (x, z, r, y0, y1, rot = 0) => { for (const [a, b] of [[.95, .4], [.4, .95], [.73, .73]]) solid(x, z, r * a, r * b, y0, y1, rot); };
const std = o => new THREE.MeshStandardMaterial(o), phy = o => new THREE.MeshPhysicalMaterial(o), once = {};
export const mats = {};
function detail(mat, map, k, s) {             // second, finer texture so floors hold up at ant height
  mat.onBeforeCompile = sh => {
    sh.uniforms.dMap = { value: map };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dMap;')
      .replace('#include <map_fragment>', `#include <map_fragment>\nfloat dv=texture2D(dMap,vMapUv*${k.toFixed(2)}).r;\ndiffuseColor.rgb*=mix(1.,dv*2.,${s.toFixed(2)});`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.62+.75*texture2D(dMap,vMapUv*${(k * .21).toFixed(2)}).r),.04,1.);`);
  };
  return mat;
}

function makeMaterials() {
  const rug = T.ragRug(), fib = T.tex(T.fibre(), 1, 1, true), gr = T.grain(), grT = T.tex(gr, 1, 1, true), wr = T.wrinkles();
  const fl = T.planks(2048, 10, ['#86512f', '#764427', '#925e39', '#7c4a2b', '#9a6840', '#6c3d23']);
  const soft = T.canvas(2048, 2048, g => { g.filter = 'blur(2.5px)'; g.drawImage(fl.bump, 0, 0); }); // hard seams break up into dotted lines when seen from the floor
  mats.floor = detail(std({ map: T.tex(fl.col), normalMap: T.normalMap(soft, .8), roughness: .36, envMapIntensity: 1.1 }), fib, 11, .42);
  const w = (b, r = .38) => detail(std({ map: T.tex(T.wood(b)), roughness: r }), fib, 5, .35);
  mats.narra = w('#66361f'); mats.oak = w('#a86a35'); mats.pine = w('#d5a46a', .6); mats.dark = w('#3d1c0f', .38);
  mats.wall = detail(std({ map: T.tex(T.canvas(8, 8, (g) => { g.fillStyle = '#a3cdbd'; g.fillRect(0, 0, 8, 8); }), 5, 3), normalMap: T.normalMap(gr, .5, 5, 3), roughness: .82 }), grT, 2, .1);
  mats.ceil = std({ color: '#efe6d2', roughness: .95 });
  mats.trim = phy({ color: '#f1e7d0', roughness: .45, clearcoat: .3 });
  mats.chrome = std({ color: '#e9ecef', metalness: 1, roughness: .14 });
  mats.steel = std({ color: '#aeb4b8', metalness: 1, roughness: .32 });
  mats.iron = std({ color: '#2a2724', metalness: .7, roughness: .5 });
  mats.gold = std({ color: '#e0aa45', metalness: 1, roughness: .25 });
  mats.copper = std({ color: '#b5713e', metalness: 1, roughness: .35 });
  const pl = (c, r = .26) => std({ color: c, roughness: r });
  Object.assign(mats, {
    red: pl('#c4201d'), yellow: pl('#f4b71c'), blue: pl('#1d55a8'), green: pl('#1d7f51'), white: pl('#f3f0e8', .38), black: pl('#17130f', .42),
    pink: pl('#e8709b'), orange: pl('#ec6a1e'), teal: pl('#189a96'), cream: pl('#efdcb4', .5), rubber: std({ color: '#1b1917', roughness: .85 }),
    glass: phy({ color: '#dff2ee', roughness: .04, transparent: true, opacity: .16, envMapIntensity: 1.6, depthWrite: false, side: 2 }),
    tableGlass: phy({ color: '#cfe6df', roughness: .05, transparent: true, opacity: .13, envMapIntensity: 1.5, depthWrite: false }),
    fanBlade: phy({ color: '#3d9ad8', roughness: .15, transparent: true, opacity: .58, side: 2 }),
    louvre: phy({ color: '#cfe8dc', roughness: .25, transparent: true, opacity: .55, emissive: '#e8f2c8', emissiveIntensity: .32, side: 2 }),
    plastic: phy({ color: '#fff', roughness: .1, transparent: true, opacity: .17, clearcoat: 1, clearcoatRoughness: .05, normalMap: T.normalMap(wr, 3, 2, 2), envMapIntensity: 2.2, depthWrite: false }),
    lace: std({ color: '#fffaf0', alphaMap: T.tex(T.doily(), 1, 1, true), alphaTest: .4, side: 2, roughness: .95 }),
    rug: detail(std({ map: T.tex(rug), normalMap: T.normalMap(rug, 1.6), roughness: 1 }), grT, 9, .35),
    sofa: detail(std({ map: T.tex(T.floral('#7d1f2b', ['#e9a13b', '#f2d9a8', '#d8613f'], '#3f6b45', '#5a1018'), 1.6, 1.6), roughness: .9 }), grT, 6, .3),
    card: detail(std({ map: T.tex(T.cardboard()), roughness: .92 }), fib, 3, .25),
    paper: std({ color: '#f4ecd8', roughness: .9 }), foil: std({ color: '#d9dde0', metalness: 1, roughness: .28, normalMap: T.normalMap(wr, 2) }),
    rice: std({ color: '#fbf4e2', roughness: .45 }), straw: std({ color: '#cfa04f', roughness: .85 }), bulb: std({ color: '#fff', emissive: '#ffe2ae', emissiveIntensity: 5 })
  });
  for (const k of ['glass', 'plastic', 'fanBlade']) { mats[k].userData = { noCast: true, ghost: true, noReceive: true }; }
  mats.bulb.userData = { noCast: true }; mats.tableGlass.userData = { noCast: true, ghost: true }; // takes shadows, so things on it do not seem to float
}
export const poster = (c, o = {}) => std({ map: T.tex(c), roughness: .7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6, ...o }); // printed labels win over the thing they are stuck to, also from far away
export function face(w, h, mat, x, y, z, ry = 0, rx = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); return at(m, x, y, z, rx, ry, 0); }

/* ---------- shell ---------- */
function shell(S) {
  const f = new THREE.PlaneGeometry(520, 420); f.rotateX(-PI / 2);
  const p = f.attributes.position, uv = f.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) / 100, p.getX(i) / 100);
  S.add(new THREE.Mesh(f, mats.floor));
  const wall = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.wall); S.add(at(m, x, y, z, 0, ry)); };
  wall(500, 270, 0, 135, -200, 0); wall(500, 270, 0, 135, 200, PI); wall(400, 270, -250, 135, 0, PI / 2);
  // window wall is thick so the sun is properly cut
  const W = WIN, bx = (z0, z1, y0, y1) => S.add(at(box(14, y1 - y0, z1 - z0, mats.wall, 0, .01), 257, (y0 + y1) / 2, (z0 + z1) / 2));
  bx(-215, W.z0, -5, 285); bx(W.z1, 215, -5, 285); bx(W.z0, W.z1, -5, W.y0); bx(W.z0, W.z1, W.y1, 285);
  S.add(at(box(520, 6, 420, mats.ceil), 0, 273, 0));
  // sun blockers outside the plaster
  S.add(at(box(4, 700, 900, mats.ceil), 268, W.y1 + 350, 0), at(box(4, 200, 900, mats.ceil), 268, W.y0 - 101, 0), at(box(4, 500, 500, mats.ceil), 268, 150, W.z1 + 251), at(box(4, 500, 500, mats.ceil), 268, 150, W.z0 - 251));
  // narra wainscot and skirting
  const boards = (len, x, z, ry) => {
    const g = group(x, 0, z, ry), n = Math.round(len / 12);
    for (let i = 0; i < n; i++) g.add(at(box(11.6, 74, 1.6, mats.narra, .5), -len / 2 + 6 + i * len / n, 45, .8));
    g.add(at(box(len, 80, .4, mats.dark), 0, 42, .3), at(box(len, 5, 4, mats.dark, 1), 0, 84, 1.8), at(box(len, 11, 3, mats.dark, .8), 0, 5.5, 1.5)); S.add(g);
  };
  boards(500, 0, -200, 0); boards(500, 0, 200, PI); boards(400, -250, 0, PI / 2); boards(400, 250, 0, -PI / 2);
  // jalousie window, rehas, lace curtains
  const cz = (W.z0 + W.z1) / 2, wz = W.z1 - W.z0, wy = W.y1 - W.y0;
  for (const z of [W.z0, cz, W.z1]) S.add(at(box(12, wy + 10, 6, mats.trim, 1), 250, (W.y0 + W.y1) / 2, z));
  for (const y of [W.y0, W.y1]) S.add(at(box(16, 6, wz + 12, mats.trim, 1), 249, y, cz));
  for (let y = W.y0 + 8; y < W.y1 - 4; y += 10.5) for (const s of [-1, 1]) S.add(at(box(9.4, .6, wz / 2 - 7, mats.louvre), 251, y, cz + s * wz / 4, 0, 0, -.12));
  for (let z = W.z0 + 14; z < W.z1; z += 14) S.add(at(cyl(.7, .7, wy, mats.iron, 8), 262, (W.y0 + W.y1) / 2, z));
  for (const y of [112, 155, 198]) S.add(at(cyl(.7, .7, wz, mats.iron, 8), 262, y, cz, PI / 2));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(420, 300), new THREE.MeshBasicMaterial({ map: T.tex(T.garden()), color: new THREE.Color(2.3, 2.15, 1.8) }));
  sky.material.userData = { noCast: true }; S.add(at(sky, 330, 160, cz, 0, -PI / 2));
  const lace = T.canvas(512, 512, g => {
    g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) T.flower(g, x * 128 + 64 + (y % 2) * 30, y * 128 + 64, 46, '#fff', '#888', 6);
  });
  mats.curtain = std({ color: '#fff6e2', alphaMap: T.tex(lace, 2, 5, true), transparent: true, opacity: .93, side: 2, roughness: 1, emissive: '#ffe6b0', emissiveIntensity: .16 });
  for (const z of [W.z0 - 8, W.z1 + 8]) {
    const g = new THREE.PlaneGeometry(44, 176, 60, 20), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), k = 1 - .45 * Math.exp(-Math.pow((y + 25) / 34, 2)); q.setX(i, x * k); q.setZ(i, Math.sin(x * .85) * 2.6 * k); }
    g.computeVertexNormals(); S.add(at(new THREE.Mesh(g, mats.curtain), 240, 148, z, 0, -PI / 2));
    S.add(at(torus(11, 1, mats.gold, 30), 240, 123, z, PI / 2));
  }
  S.add(at(cyl(1.3, 1.3, 230, mats.gold, 14), 240, 236, cz, PI / 2));
}

/* ---------- furniture ---------- */
// Rounded cushions: the pattern is laid on every triangle by the side it faces, so it is not smeared round the corners.
function pattern(m, k) {
  const g = m.geometry, p = g.attributes.position, u = g.attributes.uv, a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), o = u.getX(0);
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z); for (let j = i; j < i + 3; j++) { const X = p.getX(j), Y = p.getY(j), Z = p.getZ(j); x > y && x > z ? u.setXY(j, (Z + X) * k + o, Y * k) : u.setXY(j, X * k + o, (y > z ? Z * Math.sign(-b.y) : Y) * k); } }
  return m;
}
function sofa(S) {
  const g = group(-62, 0, -158), n = mats.narra;
  g.add(at(box(204, 9, 76, n, 2), 0, 24, 0), at(box(204, 8, 5, n, 2), 0, 92, -36));
  for (const s of [-1, 1]) {
    g.add(at(box(11, 7, 80, n, 3), s * 101, 63, 1), at(box(9, 64, 9, n, 2), s * 101, 32, 35), at(box(9, 96, 9, n, 2), s * 101, 48, -35));
    for (let i = 0; i < 5; i++) g.add(at(lathe([[1.2, 0], [2.6, 5], [1.3, 11], [2.8, 17], [1.3, 23], [2.4, 29], [1.2, 34]], n, 14), s * 101, 27, 22 - i * 11));
    g.add(at(torus(6, 2.4, n, 24), s * 101, 63, 41, 0, 0, 0));
  }
  for (let i = -1; i <= 1; i++) {
    for (const [m, k] of [[mats.sofa, 0], [mats.plastic, .7]]) {
      g.add(at(pattern(box(64 + k, 17 + k, 70 + k, m, 6, .009), .009), i * 65, 37, 2), at(pattern(box(63 + k, 50 + k, 15 + k, m, 6, .009), .009), i * 65, 70, -25, -.16));
    }
    g.add(at(new THREE.Mesh(new THREE.CircleGeometry(20, 48), mats.lace), i * 65, 84, -15.2, -.16));
  }
  S.add(g); solid(-62, -158, 106, 40, 19, 46);
  for (const s of [-1, 1]) for (const z of [-123, -193]) solid(-62 + s * 101, z, 5, 5, 0, 64);
  solid(-62, -184, 97.5, 12, 46, 62); solid(-62, -187, 97.5, 10, 62, 94); for (const s of [-1, 1]) { solid(-62 + s * 101, -158, 3, 36, 46, 60); solid(-62 + s * 101, -157, 5.5, 40, 59.5, 66.5); } // back cushions and arm rests
}
function cabinet(S) {
  const g = group(166, 0, -176), n = mats.dark, w = 120, d = 42, h = 192;
  g.add(at(box(w, 2, d, n, .5), 0, 10, 0), at(box(w + 6, 7, d + 5, n, 2), 0, h, 0), at(box(w - 2, h - 1, 2, mats.narra), 0, h / 2, -d / 2 + 1.2));
  for (const s of [-1, 0, 1]) g.add(at(box(s ? 4 : 3, h, s ? d : 3, n, .8), s * (w / 2 - 2), h / 2, s ? 0 : d / 2 - 2));
  for (const y of [48, 94, 140]) g.add(at(box(w - 4, 2.4, d - 3, n, .5), 0, y, 0));
  for (const s of [-1, 1]) {
    g.add(at(box(52, 34, 2, mats.narra, 1), s * 29, 27, d / 2 - 1), at(ball(1.7, mats.gold), s * 5, 27, d / 2 + 1), at(box(54, 138, .5, mats.glass), s * 29, 118, d / 2 - 1), at(cyl(.6, .6, 9, mats.gold, 10), s * 5, 112, d / 2 + 1));
  }
  const rims = [mats.blue, mats.red, mats.gold, mats.green];
  for (const y of [49.4, 95.4, 141.4]) for (let i = 0; i < 6; i++) {
    const x = -48 + i * 19.2;
    if ((i + y) % 3 < 1.5) {
      const p = group(x, y + 9.4, -9); p.rotation.x = PI / 2 - .2;
      p.add(lathe([[0, 0], [5.4, .1], [6.3, .9], [9.2, 1.7], [9.3, 1.4], [6.4, .4], [0, -.4]], mats.white), at(torus(8.6, .32, pick(rims), 48), 0, 1.7, 0, PI / 2), at(torus(4.7, .2, rims[i % 4], 40), 0, .2, 0, PI / 2)); g.add(p);
    } else for (const [a, b] of [[-3, 4], [4, 7], [1, -4]]) g.add(at(lathe([[0, .2], [2.3, 0], [2.4, .3], [3.1, 8.6], [2.9, 8.6], [2.2, .7], [0, .7]], mats.glass, 24), x + a, y, b), at(torus(3.05, .14, mats.gold, 24), x + a, y + 8.6, b, PI / 2));
  }
  // trophy on top: "Best in Attendance"
  g.add(at(box(11, 6, 9, n, .5), -30, h + 6.5, 0), at(lathe([[0, 0], [3.4, 0], [1.1, 2], [1.1, 7], [6, 13], [7, 21], [6.4, 21], [5.2, 14], [0, 9]], mats.gold), -30, h + 9.5, 0), at(torus(4, .7, mats.gold), -23, h + 25, 0), at(torus(4, .7, mats.gold), -37, h + 25, 0));
  S.add(g); solid(166, -176, 62, 23, 9, 195); for (const s of [-1, 0, 1]) solid(166 + s * 58, s ? -176 : -157, 2.2, s ? 21 : 2, 0, 9);
}
// The TV remote. Its face is one drawing seen from above; every button top shows its own piece of it.
function remote() {
  const g = group(), HW = 2.7, HL = 9.5, dark = std({ color: '#141416', roughness: .38 }), rub = std({ color: '#37373c', roughness: .6 }), B = [];
  const slab = (w, l, r, d, m, x, y, z, bev = 0, seg = 4) => { const a = w / 2 - bev, b = l / 2 - bev, s = new THREE.Shape(); r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, PI * 1.5);
    const e = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bev, curveSegments: 10, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: seg }); g.add(at(new THREE.Mesh(e, m), x, y + bev, z, -PI / 2)); return s; };
  // buttons: x, z, width, length, corner, colour, sign, ink
  '123456789'.split('').forEach((t, i) => B.push([(i % 3 - 1) * 1.55, -5.75 + Math.floor(i / 3) * 1.42, 1.3, 1.14, .3, '#3d3d43', t])); B.push([0, -1.49, 1.3, 1.14, .3, '#3d3d43', '0'], [-1.55, -1.49, 1.3, 1.14, .3, '#3d3d43', '-/--'], [1.55, -1.49, 1.3, 1.14, .3, '#3d3d43', 'back']);
  B.push([-1.55, -7.75, 1.25, 1.25, .62, '#d3221c', 'power'], [1.55, -7.75, 1.25, .95, .4, '#3d3d43', 'AV'], [-1.55, 1.15, 1.25, 3, .6, '#3d3d43', 'vol'], [1.55, 1.15, 1.25, 3, .6, '#3d3d43', 'ch'], [0, .45, 1.2, 1, .45, '#3d3d43', 'mute'], [0, 1.95, 1.2, .9, .4, '#3d3d43', 'MENU'], [0, 5, 3.9, 3.9, 1.95, '#2e2e33', 'pad'], [0, 5, 1.6, 1.6, .8, '#55555d', 'OK', .16]);
  ['#d3221c', '#1f9a4c', '#f2c21a', '#2161c4'].forEach((c, i) => B.push([-1.68 + i * 1.12, 7.85, .86, .6, .28, c, '']));
  const c = T.canvas(1024, 3510, (q, w, h) => {
    q.fillStyle = '#232327'; q.fillRect(0, 0, w, h); q.scale(w / (HW * 2), h / (HL * 2)); q.translate(HW, HL); q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineCap = q.lineJoin = 'round';
    const text = (t, x, z, s, col = '#fff') => { q.save(); q.translate(x, z); q.scale(.01, .01); q.font = `900 ${s * 100}px Arial,sans-serif`; q.fillStyle = col; q.fillText(t, 0, 0); q.restore(); }, tri = (x, z, a, s) => { q.save(); q.translate(x, z); q.rotate(a); q.beginPath(); q.moveTo(0, -s); q.lineTo(s, s * .7); q.lineTo(-s, s * .7); q.fill(); q.restore(); };
    q.strokeStyle = '#4b4b52'; q.lineWidth = .05; q.beginPath(); q.roundRect(-2.3, -9.1, 4.6, 18.2, .8); q.stroke();
    for (const [x, z, bw, bl, r, col, t] of B) {
      if (col !== '#55555d') { q.fillStyle = '#0c0c0e'; q.beginPath(); q.roundRect(x - bw / 2 - .1, z - bl / 2 - .1, bw + .2, bl + .2, r + .1); q.fill(); } q.fillStyle = col; q.beginPath(); q.roundRect(x - bw / 2, z - bl / 2, bw, bl, r); q.fill(); q.fillStyle = q.strokeStyle = '#fff';
      if (t === 'power') { q.lineWidth = .13; q.beginPath(); q.arc(x, z + .04, .32, -PI / 2 + .65, PI * 1.5 - .65); q.stroke(); q.beginPath(); q.moveTo(x, z - .42); q.lineTo(x, z - .06); q.stroke(); }
      else if (t === 'vol') { text('+', x, z - .98, 1.05); text('VOL', x, z + .02, .44); text('–', x, z + .98, 1.05); }
      else if (t === 'ch') { tri(x, z - 1, 0, .34); text('CH', x, z + .02, .5); tri(x, z + 1, PI, .34); }
      else if (t === 'pad') { for (let i = 0; i < 4; i++) tri(x + Math.sin(i * PI / 2) * 1.4, z - Math.cos(i * PI / 2) * 1.4, i * PI / 2, .27); }
      else if (t === 'mute') { q.beginPath(); q.moveTo(-.38, z - .13); q.lineTo(-.2, z - .13); q.lineTo(.04, z - .33); q.lineTo(.04, z + .33); q.lineTo(-.2, z + .13); q.lineTo(-.38, z + .13); q.fill(); q.lineWidth = .09; q.beginPath(); q.moveTo(.16, z - .15); q.lineTo(.42, z + .15); q.moveTo(.42, z - .15); q.lineTo(.16, z + .15); q.stroke(); }
      else if (t === 'back') { q.lineWidth = .12; q.beginPath(); q.moveTo(x + .32, z + .25); q.arc(x + .08, z + .02, .24, PI / 2, -PI / 2, true); q.lineTo(x - .28, z - .22); q.stroke(); tri(x - .25, z - .22, -PI / 2, .18); }
      else if (t) text(t, x, z + .05, t.length === 1 ? 1.06 : t === 'OK' ? .62 : t === 'AV' ? .55 : t === 'MENU' ? .36 : .48);
    }
  }), art = poster(c, { roughness: .5 });
  const skin = (s, x, y, z) => { const e = new THREE.ShapeGeometry(s, 10), p = e.attributes.position, u = e.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + x + HW) / (HW * 2), (p.getY(i) - z + HL) / (HL * 2)); g.add(at(new THREE.Mesh(e, art), x, y, z, -PI / 2)); };
  slab(HW * 2, HL * 2, 1.1, 1.55, dark, 0, .02, 0, .42, 5); skin(slab(4.86, 18.4, .9, .1, rub, 0, 1.5, 0), 0, 1.605, 0);
  for (const [x, z, w, l, r, col, t, up = 0] of B) { const m = t === 'power' || !t ? (once[col] ||= std({ color: col, roughness: .45 })) : rub, y = 1.6 + up; skin(slab(w, l, r, .3, m, x, y, z, .06, 2), x, y + .303, z); }
  g.add(at(box(2.6, .7, .3, once.ir ||= phy({ color: '#3a0a10', roughness: .06, clearcoat: 1 }), .12), 0, .82, -HL + .02), at(ball(.13, mats.red, 10), 0, 1.6, -8.55)); rnd(); return g; // the spare rnd keeps the rest of the room where it was
}
function coffeeTable(S) {
  const g = group(-68, 0, -58);
  g.add(at(box(118, 5, 56, mats.narra, 2), 0, 40.25, 0), at(box(108, .2, 46, mats.tableGlass, .08), 0, 42.9, 0), at(box(104, 2, 42, mats.oak, .6), 0, 13, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(lathe([[1.6, 0], [3.4, 3], [2, 8], [3.6, 16], [2.2, 25], [3.8, 33], [3, 38]], mats.narra, 20), x * 52, 0, z * 22));
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(21, 60), mats.lace), 0, 43.03, 6, -PI / 2));
  // the biscuit tin that never has biscuits
  const lid = T.label(1024, 1024, '#123f86', (c) => {
    c.strokeStyle = '#e8b64a'; c.lineWidth = 16; for (const r of [490, 440]) { c.beginPath(); c.arc(512, 512, r, 0, 7); c.stroke(); }
    T.fit(c, 'BISKWIT', 512, 400, 700, 150, DISPLAY, '#fff'); T.fit(c, '(panahi ang laman)', 512, 540, 640, 70, DISPLAY, '#f4c95d'); T.fit(c, 'PRODUCT OF SALA', 512, 660, 520, 54, DISPLAY, '#fff');
  });
  g.add(at(cyl(10.5, 10.5, 8, mats.blue, 60), 0, 47, 6), at(cyl(10.9, 10.9, 2.4, mats.gold, 60), 0, 51, 6), at(new THREE.Mesh(new THREE.CircleGeometry(10.4, 60), poster(lid, { metalness: .3, roughness: .35 })), 0, 52.3, 6, -PI / 2, 0, .4)); solidRound(-68, -52, 10.7, 43, 52.2);
  g.add(at(remote(), 38, 43, 11, 0, .5)); solidIn(-68, -58, 0, 38, 11, 2.7, 9.5, 43, 44.85, .5);
  g.add(at(lathe([[0, 0], [3.6, 0], [4, 1], [4.1, 9], [3.8, 9], [3.6, 1], [0, .8]], mats.red), -36, 43, 8), at(torus(2.7, .6, mats.red, 24, PI), -39.9, 47.5, 8, 0, 0, PI / 2)); solidRound(-104, -50, 4.1, 43, 52); solid(-109.6, -50, 1.7, .6, 44, 51);
  S.add(g); solid(-68, -58, 59, 28, 36.5, 43); for (const x of [-1, 1]) for (const z of [-1, 1]) solid(-68 + x * 52, -58 + z * 22, 3.6, 3.6, 0, 38); solid(-68, -58, 52, 21, 12, 14);
}
function tv(S) {
  const g = group(-222, 0, 6, PI / 2);
  g.add(at(box(150, 5, 46, mats.oak, 1.5), 0, 50, 0), at(box(146, 4, 42, mats.oak, 1), 0, 8, 0)); for (const s of [-1, 0, 1]) g.add(at(box(4, 48, 42, mats.oak, 1), s * 72, 25, 0));
  g.add(at(box(82, 64, 34, mats.black, 5), -14, 86, 0), at(box(70, 6, 3, mats.iron, 1), -14, 58, 17));
  const c = T.label(1024, 768, '#0b2b6b', (k, w, h) => {
    const q = k.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ff8a3c'); q.addColorStop(.5, '#d6336c'); q.addColorStop(1, '#1b1464'); k.fillStyle = q; k.fillRect(0, 0, w, h);
    k.fillStyle = 'rgba(255,240,170,.9)'; k.beginPath(); k.arc(740, 330, 110, 0, 7); k.fill(); k.fillStyle = '#1b1035'; k.beginPath(); k.moveTo(0, 470); k.quadraticCurveTo(300, 360, 560, 470); k.quadraticCurveTo(800, 400, 1024, 480); k.lineTo(1024, 768); k.lineTo(0, 768); k.fill();
    T.fit(k, 'SCORE  98', 512, 130, 700, 130, DISPLAY, '#ffe14d', '#1b1035', 20); T.fit(k, 'Maliit man ako,', 512, 560, 900, 84, DISPLAY, '#4de1ff', '#0b1030', 16); T.fit(k, 'malakas ang boses ko', 512, 665, 900, 84, DISPLAY, '#fff', '#0b1030', 16);
  });
  const sm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: T.tex(c), emissiveIntensity: 1.5, roughness: .1 });
  g.add(face(66, 49, sm, -14, 88, 17.4));
  g.add(at(box(30, 58, 30, mats.black, 2), 54, 82, 0)); for (const y of [70, 95]) g.add(at(cyl(11, 11, 1.4, mats.iron, 40), 54, y, 15.4, PI / 2), at(cyl(4, 6, 1.6, mats.steel, 30), 54, y, 16, PI / 2), at(torus(11, .8, mats.chrome), 54, y, 16));
  S.add(g); solid(-222, 6, 23, 75, 47.5, 52.5); solid(-222, 6, 21, 73, 6, 10); for (const s of [-1, 0, 1]) solid(-222, 6 + s * 72, 21, 2.2, 0, 48); solid(-222, 20, 17, 41, 52.5, 118); solid(-222, -48, 15, 15, 52.5, 111);
  // karaoke mic left on the floor
  const m = group(-120, 2.1, 62, 2.2), mc = group(-120, 3.1, 62, 2.2); m.rotation.set(-.095, 2.2, 0, 'YXZ'); m.add(at(cyl(1.9, 1.35, 17, mats.black, 28), 0, 0, 0, PI / 2), at(ball(3.05, mats.steel, 30), 0, 0, 10), at(torus(2.95, .35, mats.gold), 0, 0, 9), at(box(1.3, .5, 2.4, mats.red, .2), 0, 1.6, 2));
  const pts = [[0, -1.75, -7.8]]; for (let i = 0; i < 24; i++) pts.push([Math.sin(i * .55) * 16 - i * .6, -2.6, -9 - i * 3.6]); mc.add(tube(pts, .45, mats.rubber, 160)); S.add(m, mc); solidIn(-120, 62, 2.2, 0, -.6, 1.9, 7.9, 0, 4.4); solidIn(-120, 62, 2.2, 0, 10, 2.8, 2.8, 0, 6);
}
function fan(S, live) {
  const g = group(98, 0, -92, .35), sp = group(98, 104, -92, .35), head = group(); sp.rotation.order = 'YXZ'; sp.rotation.x = .4; sp.add(head); // the head is a separate part, so the fan can swing
  g.add(at(lathe([[0, 5], [3, 5], [4, 3.6], [22, 2.4], [24, .8], [24, 0], [0, 0]], mats.white, 60), 0, 0, 0), at(cyl(1.7, 1.7, 100, mats.chrome, 20), 0, 54, 0), at(box(8, 14, 6, mats.white, 2), 0, 74, 0)); head.add(at(cyl(7.5, 6, 16, mats.blue, 36), 0, 0, -10, PI / 2));
  for (let i = 0; i < 4; i++) g.add(at(cyl(1, 1, 1.6, i ? mats.blue : mats.red, 16), -2.6 + (i % 2) * 5.2, 71 + (i >> 1) * 5, 3.5, PI / 2));
  for (const [z, R] of [[-1, 22], [4.5, 24], [10, 22]]) head.add(at(torus(R, .45, mats.chrome, 70), 0, 0, z));
  for (let i = 0; i < 44; i++) { const a = i / 44 * 2 * PI, c = Math.cos(a), s = Math.sin(a); head.add(tube([[c * 5, s * 5, 12.5], [c * 15, s * 15, 12.2], [c * 22, s * 22, 10], [c * 24, s * 24, 4.5], [c * 22, s * 22, -1], [c * 7, s * 7, -3]], .14, mats.chrome, 14)); }
  head.add(at(cyl(5.4, 5.4, 1, mats.blue, 40), 0, 0, 12.8, PI / 2)); bake(head); S.add(g); for (const q of [0, PI / 4, PI / 2, PI * .75]) solid(98, -92, 22, 9, 0, 2.6, q); solid(98, -92, 2.4, 2.4, 0, 90);
  const hub = group(0, 0, 4); sp.add(hub); hub.add(at(cyl(3.4, 4, 6, mats.blue, 30), 0, 0, 0, PI / 2));
  for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(-2, 2); s.bezierCurveTo(-13, 8, -13, 20, -3, 20.5); s.bezierCurveTo(7, 20.5, 8, 9, 2, 2); const b = extrude(s, .3, mats.fanBlade); const k = group(); k.rotation.z = i * 2 * PI / 3; b.rotation.y = .38; k.add(b); hub.add(k); }
  bake(hub); live.add(sp); return hub;
}
function wallThings(S) {
  // the giant spoon and fork
  const sp = group(-92, 176, -196.5), n = mats.narra; sp.rotation.z = .1;
  const bowl = ball(17, n, 40); bowl.scale.set(1, 1.42, .3); sp.add(at(bowl, 0, 30, 1)); const dip = ball(14, mats.oak, 40); dip.scale.set(1, 1.42, .24); sp.add(at(dip, 0, 30, 3.6));
  sp.add(at(lathe([[2.4, -52], [4.4, -49], [2.6, -44], [3.7, -26], [2.4, -8], [3.4, 6]], n, 20), 0, 4, 1)); S.add(sp);
  const fk = group(-32, 176, -196.5); fk.rotation.z = -.1; const s = new THREE.Shape(); s.moveTo(-4, 0); s.bezierCurveTo(-20, 10, -17, 26, -17, 56); s.lineTo(-12.5, 56); s.lineTo(-11.5, 28); s.lineTo(-8, 28); s.lineTo(-7, 56); s.lineTo(-2.4, 56); s.lineTo(-1.8, 28); s.lineTo(1.8, 28); s.lineTo(2.4, 56); s.lineTo(7, 56); s.lineTo(8, 28); s.lineTo(11.5, 28); s.lineTo(12.5, 56); s.lineTo(17, 56); s.bezierCurveTo(17, 26, 20, 10, 4, 0);
  fk.add(at(extrude(s, 3, n, 1), 0, 0, -1), at(lathe([[2.4, -52], [4.4, -49], [2.6, -44], [3.7, -26], [2.4, -8], [3.4, 6]], n, 20), 0, 4, 1)); S.add(fk);
  // clock, frames, calendar
  const clk = T.label(512, 512, '#fbf5e4', c => { c.fillStyle = '#7a1c1c'; for (let i = 1; i <= 12; i++) { const a = i * PI / 6 - PI / 2; T.fit(c, String(i), 256 + Math.cos(a) * 198, 256 + Math.sin(a) * 198, 90, 58, DISPLAY, '#3a1712'); } c.strokeStyle = '#1c1210'; c.lineCap = 'round'; for (const [a, l, w] of [[1.9, 110, 18], [4.2, 160, 11]]) { c.lineWidth = w; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + Math.cos(a) * l, 256 + Math.sin(a) * l); c.stroke(); } });
  S.add(at(new THREE.Mesh(new THREE.CircleGeometry(15, 50), poster(clk)), 42, 205, -197), at(torus(15.6, 1.7, mats.gold, 60), 42, 205, -197));
  const togas = ['#1b2f6e', '#5a1420', '#1b4a36'];
  [[-168, 178, 34, 44], [-206, 172, 28, 36], [42, 152, 36, 46]].forEach(([x, y, w, h], i) => {
    const c = T.label(384, 480, ['#a9bdd2', '#cdb48f', '#b7c9b4'][i], k => { k.fillStyle = togas[i]; k.beginPath(); k.ellipse(192, 480, 165, 190, 0, 0, 7); k.fill(); k.fillStyle = '#fff'; k.beginPath(); k.moveTo(150, 300); k.lineTo(192, 385); k.lineTo(234, 300); k.fill(); k.fillStyle = '#b97b52'; k.fillRect(165, 250, 54, 70); k.beginPath(); k.ellipse(192, 205, 66, 84, 0, 0, 7); k.fill(); k.fillStyle = '#1a100c'; k.beginPath(); k.ellipse(192, 160, 74, 56, 0, PI, 7); k.fill(); k.fillStyle = togas[i]; k.beginPath(); k.moveTo(70, 112); k.lineTo(192, 66); k.lineTo(314, 112); k.lineTo(192, 158); k.fill(); k.strokeStyle = '#e8b64a'; k.lineWidth = 7; k.beginPath(); k.moveTo(296, 112); k.lineTo(300, 210); k.stroke(); });
    S.add(at(box(w + 5, h + 5, 2.6, mats.gold, .9), x, y, -198.6), face(w, h, poster(c), x, y, -197.1));
  });
  const cal = T.label(512, 720, '#fdf8ea', c => { c.fillStyle = '#b8201c'; c.fillRect(0, 0, 512, 190); T.fit(c, 'TINDAHAN NI ALING NENA', 256, 62, 470, 60, DISPLAY, '#fff'); T.fit(c, 'Bawal utang ngayon, bukas pwede', 256, 132, 450, 40, DISPLAY, '#ffd95a'); T.fit(c, 'DISYEMBRE', 256, 240, 400, 60, DISPLAY, '#b8201c'); for (let i = 0; i < 31; i++) { const d = i + 2, x = d % 7, y = Math.floor(d / 7); T.fit(c, String(i + 1), 52 + x * 68, 320 + y * 78, 60, 44, DISPLAY, x ? '#241612' : '#c4201d'); } });
  S.add(face(34, 48, poster(cal), -249, 0, 0, PI / 2).translateY(150).translateX(-118));
  // walis tambo leaning in the corner
  const w = group(74, 0, -178); w.rotation.set(-.16, .2, 0); w.add(at(cyl(1.3, 1.5, 78, mats.straw, 14), 0, 78, 0), at(lathe([[1.5, 0], [4.6, -4], [3.6, -9], [5, -13]], mats.red, 20), 0, 46, 0));
  for (let i = 0; i < 330; i++) { const a = rnd(-1, 1), z = rnd(-1, 1); const L = 36 + rnd(5), l = cyl(.24, .1, L, mats.bristle ||= Object.assign(std({ color: '#b98d42', roughness: .85 }), { userData: { noReceive: true } }), 4); w.add(at(l, a * 9.5, L / 2 * Math.cos(a * .42) + .3, z * 2.6, z * -.06, 0, a * .42)); } S.add(w); solidIn(74, -178, .2, 0, -.4, 17, 3.4, 0, 9); solidIn(74, -178, .2, 0, -2.6, 12, 2.8, 9, 24); solidIn(74, -178, .2, 0, -5.5, 6, 3, 24, 46);
  // ceiling fan: the drop ship
  const cf = group(0, 262, 0); cf.add(at(cyl(2, 2, 14, mats.gold, 16), 0, 3, 0), at(lathe([[0, -9], [9, -8], [13, -3], [11, 3], [0, 4]], mats.dark, 40), 0, -2, 0), at(ball(8, mats.bulb, 24), 0, -15, 0));
  for (let i = 0; i < 4; i++) { const k = group(); k.rotation.y = i * PI / 2 + .5; k.add(at(box(62, .9, 15, mats.narra, .4), 44, -3, 0, .16), at(box(14, .7, 4, mats.gold, .3), 13, -3, 0)); cf.add(k); } S.add(cf);
}
function monobloc(S) {
  const g = group(-158, 0, 112, 2.5), w = mats.white;
  const s = new THREE.Shape(); s.moveTo(-21, -20); s.lineTo(21, -20); s.quadraticCurveTo(24, 0, 20, 21); s.lineTo(-20, 21); s.quadraticCurveTo(-24, 0, -21, -20); const seat = extrude(s, 1.4, w, .7); g.add(at(seat, 0, 43, 0, -PI / 2 + .03));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { g.add(limb(V(x * 19, 43, z * 18), V(x * 24, .8, z * 23), 2.9, 1.9, w, 10)); }
  for (const x of [-1, 1]) g.add(tube([[x * 21, 43, 16], [x * 25, 55, 18], [x * 25, 64, 13], [x * 24, 65, -6], [x * 20, 68, -21]], 2.1, w, 30));
  for (let i = -3; i <= 3; i++) g.add(at(box(3.6, 39, 1.3, w, .6), i * 5.6, 64, -22 - Math.abs(i) * -.5, -.2)); g.add(tube([[-20, 45, -17], [-21, 72, -23], [-12, 86, -27], [12, 86, -27], [21, 72, -23], [20, 45, -17]], 2.2, w, 50));
  S.add(g); for (const x of [-1, 1]) for (const z of [-1, 1]) { solidIn(-158, 112, 2.5, x * 23.6, z * 22.6, 1.9, 1.9, 0, 12, .78); solidIn(-158, 112, 2.5, x * 21.5, z * 20.5, 3, 3, 12, 42); }
  solidIn(-158, 112, 2.5, 0, 0, 21.5, 20.5, 42.3, 45); solidIn(-158, 112, 2.5, 0, -22.5, 20, 2.4, 45, 86); for (const x of [-1, 1]) solidIn(-158, 112, 2.5, x * 24, 4, 2.5, 18, 60, 67); // seat, back, arms
}

/* ---------- cover on the floor ---------- */
function slipper(S, x, z, ry, mir, y = 0, tilt = 0) {
  const g = group(x, y, z, ry); g.rotation.z = tilt; g.scale.x = mir;
  const s = new THREE.Shape(); s.moveTo(0, -13); s.bezierCurveTo(5, -13, 4.6, -6, 4, -2); s.bezierCurveTo(3.8, 3, 6, 6, 5.4, 9.5); s.bezierCurveTo(4.6, 14, -1, 14.4, -3.6, 11); s.bezierCurveTo(-6, 6, -4, 2, -4, -2); s.bezierCurveTo(-4.6, -6, -5, -13, 0, -13);
  const lay = (d, m, yy, k = 1) => { const e = extrude(s, d, m, .22); e.rotation.x = PI / 2; e.scale.set(k, k, 1); e.position.y = yy; g.add(e); };
  lay(.7, mats.blue, 1); lay(.65, mats.white, 1.95); lay(.02, mats.insole ||= detail(std({ map: T.tex(T.grain(9000, 512, .1), .12, .12), color: '#e9f0ee', roughness: .92 }), T.tex(T.grain(), 1, 1, true), 2, .3), 2.1, .96);
  g.add(tube([[.6, 2, 7.6], [.4, 4.2, 6.4], [-2.6, 4.9, 2.6], [-4.4, 2.6, -2.2], [-4.2, 1.6, -3]], .62, mats.blue, 36), tube([[.6, 2, 7.6], [.8, 4.2, 6.4], [3.2, 4.9, 2.4], [4.4, 2.6, -2.2], [4.1, 1.6, -3]], .62, mats.blue, 36), at(cyl(.7, .9, 2.6, mats.blue, 16), .6, 2.7, 7.5));
  S.add(g); if (!y) solid(x, z, 5.2, 13.4, 0, 2.3, ry);
}
// The big one is part of the room. The wind-up one in extras/jeep.js is built from the same model, with its own paint and with loose wheels.
export function jeepneyModel({ paint = mats.red, colour = '#c4201d', edge = '#5b0b0b', third = '#1d55a8', route = 'SALA • KUSINA • BANYO', name = 'HARI NG SALA', lamps = mats.bulbSoft ||= std({ color: '#fff8e2', emissive: '#ffe9b0', emissiveIntensity: .8, roughness: .1 }), loose = false } = {}) {
  const g = group(), c = mats.chrome;
  const side = T.label(1024, 300, colour, (k, w, h) => {
    const b = ['#f4b71c', '#fff', third, '#1d7f51']; b.forEach((q, i) => { k.fillStyle = q; k.beginPath(); k.moveTo(0, 190 + i * 26); k.bezierCurveTo(300, 90 + i * 26, 600, 290 + i * 20, w, 150 + i * 28); k.lineTo(w, 176 + i * 28); k.bezierCurveTo(600, 316 + i * 20, 300, 116 + i * 26, 0, 216 + i * 26); k.fill(); });
    for (let i = 0; i < 7; i++) { const x = 90 + i * 142, y = 52; k.fillStyle = b[i % 3 ? 0 : 1]; k.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 12 : 30, a = j * PI / 5 - PI / 2; k.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } k.fill(); }
    T.fit(k, route, w / 2, 128, 900, 84, DISPLAY, '#fff', edge, 16);
  });
  const sm = poster(side, { roughness: .25 });
  g.add(at(box(13, 1.4, 34, mats.iron, .4), 0, 3, 0), at(box(.7, 5.6, 21, paint, .3), 6.4, 6.4, -6), at(box(.7, 5.6, 21, paint, .3), -6.4, 6.4, -6), at(box(12.6, .6, 21, mats.iron, .1), 0, 4, -6), at(box(12.6, 5.6, .6, paint, .2), 0, 6.4, 4.2), face(20.6, 5.2, sm, 6.76, 6.4, -6, PI / 2), face(20.6, 5.2, sm, -6.76, 6.4, -6, -PI / 2));
  for (const s of [-1, 1]) g.add(at(box(.9, .5, 21.4, c, .2), s * 6.4, 9.3, -6), at(box(.9, .5, 21.4, c, .2), s * 6.45, 3.8, -6)); // chrome trims
  g.add(at(box(9.4, 5, 9.6, c, 1.1), 0, 6.3, 9.6), at(box(8.6, .5, 9, paint, .2), 0, 8.95, 9.4)); // hood
  for (let i = -5; i <= 5; i++) g.add(at(box(.35, 4, .4, i % 2 ? c : mats.black, .1), i * .72, 6.2, 14.5)); g.add(at(box(8.6, .6, .7, c, .2), 0, 8.4, 14.5), at(box(8.6, .6, .7, c, .2), 0, 4.1, 14.5));
  for (const s of [-1, 1]) {
    g.add(at(cyl(1.25, 1.1, 1.2, c, 28), s * 5.4, 6.9, 14.1, PI / 2), at(cyl(1.02, 1.02, .2, lamps, 28), s * 5.4, 6.9, 14.8, PI / 2), at(cyl(.6, .6, .5, mats.orange, 18), s * 5.4, 5, 14.5, PI / 2));
    const f = torus(3.5, 1.15, mats.yellow, 30, PI, 12); f.scale.z = 1.5; g.add(at(f, s * 6, 3, 9.6, 0, PI / 2)); const f2 = torus(3.4, .8, mats.blue, 30, PI, 12); g.add(at(f2, s * 6.6, 3, -10.5, 0, PI / 2));
    if (!loose) for (const z of [9.6, -10.5]) g.add(at(torus(2.05, .95, mats.rubber, 34, 2 * PI, 14), s * 6.1, 3, z, 0, PI / 2), at(cyl(1.5, 1.5, 1.3, c, 26), s * 6.1, 3, z, 0, 0, PI / 2), at(ball(.65, mats.red, 16), s * 6.8, 3, z));
    for (const z of [4, -2.6, -9.2, -16]) g.add(at(box(.55, 6.2, .7, c, .15), s * 6.4, 12.4, z)); g.add(at(box(2.6, .9, loose ? 11 : 18, paint, .4), s * 4.6, 7.4, loose ? -10.1 : -6.6), at(box(.5, .4, 20, mats.yellow, .15), s * 6.4, 11.2, -6));
    // side mirrors and the little chrome horses on the hood
    g.add(limb(V(s * 5, 9, 6), V(s * 8.2, 11, 7), .14, .14, c, 8), at(box(1.6, 2.1, .4, c, .15), s * 8.3, 11.7, 7));
    for (const z of [11.6, 8]) { const y = 9.2, x = s * 2.2; g.add(limb(V(x, y + 1.1, z - .7), V(x, y + 1.3, z + .6), .33, .3, c, 10), limb(V(x, y + 1.3, z + .6), V(x, y + 2.2, z + 1.05), .24, .17, c, 8), limb(V(x, y + 2.2, z + 1.05), V(x, y + 1.95, z + 1.55), .19, .12, c, 8)); for (const q of [-.7, .55]) for (const e of [-.16, .16]) g.add(limb(V(x + e, y + 1.1, z + q), V(x + e, y, z + q + .1), .11, .08, c, 6)); }
  }
  g.add(at(box(13, 5.6, .3, mats.glass, .1), 0, 12.2, 4.1, -.06), at(box(.4, 5.8, .5, c, .1), 0, 12.2, 4.2), at(box(13, .6, .6, c, .2), 0, 9.6, 4.4));
  g.add(at(box(14.4, .9, 25, paint, .4), 0, 15.8, -6), at(box(14.8, .5, 25.4, c, .2), 0, 15.3, -6), at(box(12.4, 1, 1, c, .3), 0, 3, 16.2)); // roof, bumper
  const sg = T.label(1024, 230, '#f4b71c', (k, w, h) => { k.strokeStyle = '#c4201d'; k.lineWidth = 20; k.strokeRect(10, 10, w - 20, h - 20); T.fit(k, name, w / 2, h / 2 + 6, 900, 150, DISPLAY, '#c4201d', '#fff', 18); });
  g.add(at(box(12.6, 3, .7, mats.yellow, .2), 0, 17.6, 6), face(12.2, 2.7, poster(sg), 0, 17.6, 6.38), at(box(11, .3, 16, c, .1), 0, 17.4, -7)); for (const x of [-5.4, 5.4]) for (const z of [0, -7, -14]) g.add(at(cyl(.16, .16, 1.6, c, 8), x, 16.8, z));
  for (let i = 0; i < 9; i++) g.add(at(ball(.33, [mats.red, mats.yellow, mats.green, mats.blue][i % 4], 12), -6 + i * 1.5, 15.2, 6.9));
  return g;
}
function jeepney(S) {
  S.add(at(jeepneyModel(), -34, 0, 26, 0, .62));
  const J = (...a) => solidIn(-34, 26, .62, ...a); J(0, -6, 6.8, 10.6, 0, 4.3); J(0, 9.6, 5, 5.6, 0, 9.2); for (const s of [-1, 1]) { J(s * 6.4, -6, .6, 10.6, 3, 9.6); J(s * 4.7, -6.6, 1.3, 9, 4, 7.9); J(s * 6.1, 9.6, 1.4, 4.4, 0, 7.2); }
  J(0, 4.2, 6.6, .5, 3, 15.4); J(0, 16, 6.2, .7, 0, 3.6); J(0, -6, 7.3, 12.6, 15, 17.6);
}
export function tansanGeo(r = 1.6, h = .65) {
  const g = new THREE.LatheGeometry([[0, h], [r * .74, h], [r * .84, h * .9], [r * .92, h * .5], [r, 0], [r * .96, .02], [r * .87, h * .5], [r * .78, h * .78], [0, h * .82]].map(p => new THREE.Vector2(...p)), 126), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.max(0, 1 - y / (h * .7)), a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + k * .055 * Math.cos(a * 21); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); }
  g.computeVertexNormals(); return g;
}
function clutter(S) {
  // balikbayan box
  const pr = (a, b) => T.canvas(1024, 900, g => { g.drawImage(T.cardboard(), 0, 0, 1024, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; T.fit(g, 'BALIKBAYAN', 512, 270, 900, 170, DISPLAY, a); T.fit(g, 'BOX', 512, 430, 500, 170, DISPLAY, a); T.fit(g, b, 512, 600, 880, 58, DISPLAY, '#1c3f86'); g.strokeStyle = a; g.lineWidth = 14; g.strokeRect(60, 150, 904, 390); g.fillStyle = 'rgba(214,186,130,.65)'; g.fillRect(0, 0, 1024, 100); g.fillRect(0, 800, 1024, 100); });
  const b = group(176, 0, 118, -.32); const cw = (w, h, d, x, y, z) => b.add(at(box(w, h, d, mats.card, .2), x, y, z)); cw(62, .8, 50, 0, 51.6, 0); cw(62, 52, .8, 0, 26, 24.6); cw(62, 52, .8, 0, 26, -24.6); cw(.8, 52, 50, 30.6, 26, 0); cw(.8, 36, 50, -30.6, 34, 0); cw(.8, 16.2, 16, -30.6, 8, -17); cw(.8, 16.2, 14, -30.6, 8, 18); b.add(at(box(14, .6, 19, mats.card, .2), -38, .32, .5, 0, .04, 0)); cw(16, 11, 12, 14, 5.5, 12); cw(12, 8, 14, 16, 4, -13); b.add( at(box(63, .3, 9, mats.tape ||= phy({ color: '#cda45e', roughness: .2, transparent: true, opacity: .8 }), .1), 0, 52.1, 0), at(box(64, .4, 1.2, mats.blue, .1), 0, 52.3, -14));
  b.add(face(61, 51, poster(pr('#b8201c', 'PARA KAY LOLA · INGAT BABASAGIN'), { roughness: .9 }), -.1, 26, -25.4, PI), face(49, 35, poster(pr('#b8201c', 'TSOKOLATE AT SABON'), { roughness: .9 }), -31.2, 34, 0, -PI / 2)); S.add(b);
  const B = (...a) => solidIn(176, 118, -.32, ...a); B(0, 24.6, 31, .8, 0, 52); B(0, -24.6, 31, .8, 0, 52); B(30.6, 0, .8, 25, 0, 52); B(-30.6, 0, .8, 25, 16, 52); B(-30.6, -17, .8, 8, 0, 16); B(-30.6, 18, .8, 7, 0, 16); B(0, 0, 31, 25, 51, 52); B(-38, .5, 7, 9.5, 0, .62); B(14, 12, 8, 6, 0, 11); B(16, -13, 6, 7, 0, 8);
  S.add(at(new THREE.Mesh(new THREE.CircleGeometry(48, 90), mats.rug), 74, .9, 74, -PI / 2), at(cyl(48, 48.5, .86, mats.rugEdge ||= std({ color: '#7b2a24', roughness: 1 }), 90, true), 74, .43, 74), at(torus(48, .2, mats.rugEdge, 90, 2 * PI, 6), 74, .74, 74, PI / 2)); // basahan
  slipper(S, 12.5, 63, .35, 1); slipper(S, 31, 52, -.55, -1);
  // textbooks with a ruler ramp
  const bk = group(66, 0, -6, -.4), cs = [['#1d7f51', 'ARALING PANLIPUNAN'], ['#b8201c', 'MATEMATIKA 4'], ['#1d55a8', 'FILIPINO 6'], ['#d98b14', 'HEKASI']]; let y = 0;
  cs.forEach(([c, t], i) => { const h = [2.6, 2.1, 2.9, 1.9][i], q = group(rnd(-1, 1), y, rnd(-1, 1), rnd(-.12, .12)), m = std({ color: c, roughness: .55 }); q.add(at(box(27, .22, 20, m, .08), 0, .11, 0), at(box(27, .22, 20, m, .08), 0, h - .11, 0), at(box(.3, h, 20, m, .1), -13.4, h / 2, 0), at(box(26, h - .5, 19.2, mats.pages ||= std({ map: T.tex(T.canvas(64, 256, g => { for (let j = 0; j < 256; j++) { g.fillStyle = `hsl(42,38%,${rnd(74, 92)}%)`; g.fillRect(0, j, 64, 1); } })), roughness: .95 }), .1, .3), .1, h / 2, 0)); q.add(face(18, h * .7, poster(T.label(1024, 110, c, g => T.fit(g, t, 512, 58, 960, 84, DISPLAY, '#fff'))), -13.58, h / 2, 0, -PI / 2)); bk.add(q); y += h; });
  const ru = T.label(2048, 200, '#e9bf68', g => { g.fillStyle = '#2a170a'; for (let i = 0; i <= 150; i++) g.fillRect(24 + i * 13.3, 0, 3, i % 10 ? (i % 5 ? 30 : 48) : 70); for (let i = 1; i < 15; i++) T.fit(g, String(i), 24 + i * 133, 105, 80, 52, DISPLAY, '#2a170a'); });
  const rl = group(-20, 4.9, 13.5, .0); rl.rotation.set(0, .5, .42); rl.add(at(box(27, .35, 3.4, mats.pine, .08), 0, 0, 0), face(27, 3.4, poster(ru, { roughness: .4 }), 0, .19, 0, 0, -PI / 2)); bk.add(rl); S.add(bk); solid(66, -6, 13.8, 10.4, 0, 9.5, -.4);
  // piso towers
  const coin = (x, z, n, m, r = 1.25, h = .2) => { for (let i = 0; i < n; i++) { const o = rnd(-.09, .09); S.add(at(cyl(r, r, h * .9, m, 28), x + o, h / 2 + i * h, z - o), at(torus(r - .05, .055, m, 28, 2 * PI, 4), x + o, h + i * h - .02, z - o, PI / 2)); } solid(x, z, r * .9, r * .9, 0, n * h); };
  coin(3, 34, 22, mats.steel); coin(5.8, 32.6, 15, mats.gold, 1.35); coin(1.2, 31.4, 9, mats.copper, 1.1); coin(43, 24, 26, mats.gold, 1.4); coin(46, 26, 12, mats.steel);
  const flat = (x, z, m, r = 1.3) => S.add(at(cyl(r, r, .2, m, 40), x, .11, z)); flat(9, 41, mats.gold); flat(-4, 47, mats.steel); flat(38, 34, mats.copper); flat(20, 24, mats.steel);
  // dominoes as a wall
  const dot = (n) => T.label(256, 512, '#f6f0df', g => { g.fillStyle = '#1a1512'; g.fillRect(20, 252, 216, 8); const P = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [1, -1], [-1, 1]], [[-1, -1], [1, 1], [1, -1], [-1, 1], [0, 0]], [[-1, -1], [1, 1], [1, -1], [-1, 1], [-1, 0], [1, 0]]]; [[n % 7, 126], [(n * 3 + 2) % 7, 386]].forEach(([q, cy]) => P[q].forEach(([a, c]) => { g.beginPath(); g.arc(128 + a * 62, cy + c * 74, 23, 0, 7); g.fill(); })); });
  for (let i = 0; i < 7; i++) { const x = -6 + i * 3.1, z = 4 - Math.abs(i - 3) * .7, r = (i - 3) * -.13, fall = i === 6 ? .5 : 0, d = group(x, 0, z, r); const q = group(); q.rotation.z = -fall; q.add(at(box(2.5, 5, .9, mats.white, .22), 0, 2.5, 0), face(2.2, 4.6, poster(dot(i + 1), { roughness: .3 }), 0, 2.5, .47), face(2.2, 4.6, poster(dot(i + 3), { roughness: .3 }), 0, 2.5, -.47, PI)); d.add(q); S.add(d); solid(x, z, 1.3, .5, 0, 5, r); }
  // crayons, holen, tansan, matchbox, peanuts, pins
  const cray = (x, z, ry, m) => { const g = group(x, .55, z, ry); g.add(at(cyl(.5, .5, 6.6, m, 24), 0, 0, 0, 0, 0, PI / 2), at(cyl(.52, .52, .5, mats.black, 24), 2.2, 0, 0, 0, 0, PI / 2), at(cyl(.52, .52, .5, mats.black, 24), -2.2, 0, 0, 0, 0, PI / 2), at(cyl(.2, .4, 1.3, m, 20), -3.95, 0, 0, 0, 0, PI / 2)); S.add(g); solid(x, z, 3.6, .5, 0, 1.1, ry); };
  cray(30, 80, .5, mats.red); cray(-9, 66, 1.2, mats.teal); cray(-14, 58, -.4, mats.orange); cray(44, 44, 2, mats.pink); cray(0, 88, 2.7, mats.yellow);
  for (const [x, z, c] of [[-2, 72, '#1c8f6a'], [2, 76.5, '#c8431f'], [35, 63, '#245fc0'], [-18, 48, '#d79a1c'], [51, 12, '#7b2f9a']]) {
    const m = phy({ color: c, roughness: .03, metalness: 0, clearcoat: 1, transparent: true, opacity: .72, envMapIntensity: 1.8 }), k = std({ color: c, emissive: c, emissiveIntensity: .35, roughness: .3 }); S.add(at(ball(.85, m, 32), x, .85, z)); for (const a of [0, 1.05, 2.1]) { const t = ball(.6, k, 18); t.scale.set(1, .13, .5); S.add(at(t, x, .85, z, a, a * 2, .5)); } solid(x, z, .7, .7, 0, 1.6);
  }
  const tg = tansanGeo(), tm = [mats.red, mats.gold, mats.blue, mats.green, mats.orange]; for (let i = 0; i < 16; i++) { const up = rnd() < .5; S.add(at(new THREE.Mesh(tg, tm[i % 5]), rnd(-70, 90), up ? .02 : .66, rnd(-30, 120), up ? 0 : PI, rnd(6), 0)); }
  const mb = T.label(512, 330, '#c4201d', g => { g.strokeStyle = '#f4b71c'; g.lineWidth = 16; g.strokeRect(14, 14, 484, 302); T.fit(g, 'POSPORO', 256, 130, 420, 96, DISPLAY, '#ffd95a'); T.fit(g, 'huwag paglaruan', 256, 235, 400, 48, DISPLAY, '#fff'); }), mg = group(-22, 0, 74, .9); mg.add(at(box(5.4, 1.5, 3.6, mats.paper, .08), 0, .75, 0), face(5.3, 3.5, poster(mb), 0, 1.52, 0, 0, -PI / 2), at(box(5.2, 1.2, 3.3, mats.pine, .05), 1.8, .72, 0)); for (let i = 0; i < 5; i++) mg.add(at(box(4.2, .2, .2, mats.pine), 2 + rnd(3), .12, 3 + i * .7, 0, rnd(-.5, .5))); S.add(mg); solid(-22, 74, 3.6, 1.8, 0, 1.5, .9);
  // sachets from the sari-sari store
  [['KAPE 3-IN-WAN', '#8a1d14', '#ffd95a'], ['SHAMPU', '#127d6c', '#fff'], ['SUKA', '#f1e2b4', '#a11b16']].forEach(([t, c, f], i) => { const im = T.label(320, 512, c, g => { g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(160, 380, 150, 90, 0, 0, 7); g.fill(); g.save(); T.fit(g, t, 160, 190, 280, 90, DISPLAY, f); T.fit(g, 'tingi · ₱8', 160, 290, 220, 44, DISPLAY, f); g.restore(); }); const m = box(7, 11, .9, std({ map: T.tex(im), metalness: .45, roughness: .28, normalMap: mats.foil.normalMap }), .4, .1); const p = m.geometry.attributes.position, u = m.geometry.attributes.uv; for (let j = 0; j < p.count; j++) u.setXY(j, p.getX(j) / 7 * (p.getZ(j) < 0 ? -1 : 1) + .5, p.getY(j) / 11 + .5); // two prop each other up like a tent, one lies flat
    if (i === 2) { S.add(at(m, -30, .46, 62, -PI / 2, 0, 1.9)); solid(-30, 62, 3.5, 5.5, 0, .92, 1.9); return; } const s = i ? -1 : 1, C = (...a) => solidIn(23, 7.5, .35, ...a), q = group(23, 0, 7.5, .35); q.add(at(m, 0, 5.2, s * 2.68, -s * .42, 0, 0)); S.add(q); C(0, s * 4.3, 3.5, .9, 0, 3); C(0, s * 3, 3.5, .9, 3, 6); C(0, s * 1.2, 3.5, 1.2, 6, 10.2); });
  // spilt rice, boulders to a 5 cm person
  const rg = new THREE.CapsuleGeometry(.11, .42, lite ? 1 : 3, lite ? 5 : 8), ri = new THREE.InstancedMesh(rg, mats.rice, 220), o = new THREE.Object3D(); for (let i = 0; i < 220; i++) { const r = Math.pow(rnd(), 1.7) * 26, a = rnd(6.3); o.position.set(10 + Math.cos(a) * r, .11, 78 + Math.sin(a) * r * .8); o.rotation.set(PI / 2, 0, rnd(6.3)); o.updateMatrix(); ri.setMatrixAt(i, o.matrix); } ri.castShadow = ri.receiveShadow = true; ri.userData.keep = true;
  return ri;
}
// An airdrop: a small balikbayan box under a street vendor's umbrella.
function airdrop() {
  const g = group(34, 40, 12), u = vendorUmbrella(0, 0); u.scale.setScalar(2.15); u.position.y = 2; g.add(u);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; g.add(limb(V(Math.cos(a) * 9.1, 9.9, Math.sin(a) * 9.1), V(Math.sign(Math.cos(a)) * 2.8, 2.5, Math.sign(Math.sin(a)) * 2.3), .05, .05, mats.paper, 5)); }
  g.add(at(cyl(.7, .8, .7, mats.red, 16), 0, 2.8, 0));
  g.add(at(box(6, 5, 5, mats.card, .15, .05), 0, 0, 0), at(box(6.1, .1, 1.1, mats.red, .02), 0, 2.52, 0)); const l = T.label(512, 420, '#b98652', c => { T.fit(c, 'PADALA', 256, 150, 440, 130, DISPLAY, '#b8201c'); T.fit(c, 'LEGENDARY', 256, 290, 400, 70, DISPLAY, '#1c3f86'); }); g.add(face(5.6, 4.6, poster(l), 0, 0, 2.53), face(4.6, 4.6, poster(l), -3.03, 0, 0, -PI / 2)); return bake(g);
}

/* ---------- light you can see ---------- */
const GAP = `float gap(float v){float s=fract((v-${(WIN.y0 + 8).toFixed(1)})/10.5);return smoothstep(.0,.16,s)*(1.-smoothstep(.42,.6,s))*step(${WIN.y0.toFixed(1)},v)*step(v,${WIN.y1.toFixed(1)});}`;
function shafts() {
  const pos = [], N = 9, sl = SUN.y / SUN.x, sz = SUN.z / -SUN.x;
  for (let i = 0; i < N; i++) { const z = WIN.z0 + 6 + (i + .5) * (WIN.z1 - WIN.z0 - 12) / N, P = (y, t) => [250 - t, y - t * sl, z + t * sz], a = P(WIN.y0, 0), b = P(WIN.y1, 0), c = P(WIN.y1, WIN.y1 / sl), d = P(WIN.y0, WIN.y0 / sl); pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: .034 } },
    vertexShader: 'varying vec3 w;varying float d;void main(){w=position;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 w;varying float d;uniform float t,k;${GAP}
    void main(){float v=w.y+(250.-w.x)*${sl.toFixed(4)};float n=.72+.28*sin(w.x*.05+t*.25+w.z*.09)*sin(w.y*.07-t*.18);
    float a=mix(.45,1.,gap(v))*smoothstep(${WIN.y0.toFixed(1)},${(WIN.y0 + 14).toFixed(1)},v)*(1.-smoothstep(${(WIN.y1 - 14).toFixed(1)},${WIN.y1.toFixed(1)},v));a*=smoothstep(6.,60.,d)*smoothstep(0.,10.,w.y)*mix(.55,1.,smoothstep(0.,250.,w.x+20.));gl_FragColor=vec4(vec3(1.,.78,.46)*a*n*k,1.);}` });
  const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.userData.ghost = true; return s;
}
function dust() {
  const N = 1300, p = new Float32Array(N * 3), q = new Float32Array(N); for (let i = 0; i < N; i++) { const near = i < 600; p[i * 3] = near ? rnd(-50, 90) : rnd(-240, 240); p[i * 3 + 1] = near ? rnd(.4, 34) : rnd(2, 200); p[i * 3 + 2] = near ? rnd(-20, 125) : rnd(-190, 190); q[i] = rnd(6.3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, h: { value: 800 } },
    vertexShader: `attribute float q;uniform float t,h;varying float a;${GAP}void main(){vec3 p=position+vec3(sin(t*.13+q)*4.,sin(t*.21+q*3.)*2.,cos(t*.11+q*2.)*4.);float v=p.y+(250.-p.x)*${(SUN.y / SUN.x).toFixed(4)};vec4 e=modelViewMatrix*vec4(p,1.);a=(.05+.95*gap(v))*smoothstep(1.5,5.,-e.z);gl_PointSize=clamp(h*(.045+.05*fract(q*7.))/-e.z,1.2,9.);gl_Position=projectionMatrix*e;}`,
    fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.86,.62)*a*.85*smoothstep(.5,.05,r),1.);}' });
  const s = new THREE.Points(g, m); s.frustumCulled = false; return s;
}

export function buildSala(scene) {
  makeMaterials();
  const S = new THREE.Group(), live = new THREE.Group(); mats.louvre.userData = { noReceive: true };
  shell(S); sofa(S); cabinet(S); coffeeTable(S); tv(S); wallThings(S); monobloc(S); jeepney(S); const rice = clutter(S); cover(S); const hub = fan(S, live), hide = hiding(S);
  bake(S, lite ? 250 : 125); scene.add(S, rice, live);
  const drop = airdrop(), sh = shafts(), du = dust(); scene.add(drop, sh, du);
  // lights: sun through the jalousie, ceiling bulb, soft bounce
  const c = V(WIN.x, (WIN.y0 + WIN.y1) / 2, (WIN.z0 + WIN.z1) / 2), dir = SUN.clone().normalize();
  const sun = new THREE.SpotLight('#ffd08e', 17, 0, .086, .02, 0); sun.position.copy(c).addScaledVector(dir, -1400); sun.target.position.copy(c); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.camera.near = 1300; sun.shadow.camera.far = 1900; sun.shadow.bias = -.00006; sun.shadow.normalBias = .05;
  const top = new THREE.SpotLight('#ffe9cc', 1.15, 0, 1.2, 1, 0); top.position.set(20, 244, 40); top.target.position.set(10, 0, 20); top.castShadow = true; top.shadow.mapSize.set(2048, 2048); top.shadow.camera.near = 30; top.shadow.camera.far = 420; top.shadow.bias = -.0006; top.shadow.normalBias = .12; top.shadow.radius = 3;
  const hemi = new THREE.HemisphereLight('#e4f0ea', '#9c6f50', .75), bounce = new THREE.PointLight('#ffb27a', 620, 260, 1.6); bounce.position.set(10, 26, 60);
  scene.add(sun, sun.target, top, top.target, hemi, bounce);
  return { hide, hub, drop, shaft: sh.material.uniforms, dust: du.material.uniforms, sun, top, S, bounce };
}
