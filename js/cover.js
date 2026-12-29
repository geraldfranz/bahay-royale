// Extra household things to hide behind, crawl into and climb on.
import * as THREE from 'three';
import * as T from './textures.js';
import { rnd, V, mesh, group, box, at, cyl, ball, lathe, torus, tube, limb } from './kit.js';
import { mats, poster, face, solid, solidIn, solidRound } from './sala.js';

const PI = Math.PI, F = '"Bowlby One",Impact,sans-serif';
const std = o => new THREE.MeshStandardMaterial(o), once = {};
const sign = (key, w, h, bg, draw, o) => once[key] ||= poster(T.label(w, h, bg, draw), o);

function books(S, x, z, h, ry = 0, w = 15, d = 11) { // stack of school books, exact height h
  const g = group(x, 0, z, ry), cs = once.bk ||= ['#1d7f51', '#b8201c', '#1d55a8', '#d98b14', '#6b2f7a', '#1a8b8d', '#e8e0cc'].map(c => std({ color: c, roughness: .55 })); let y = 0;
  while (y < h - .1) { let t = Math.min(h - y, rnd(1.7, 2.9)); if (h - y - t < 1.2) t = h - y; const m = cs[Math.floor(rnd(cs.length))], q = group(rnd(-.35, .35), y, rnd(-.35, .35), rnd(-.06, .06)); q.add(at(box(w, .2, d, m, .06), 0, .1, 0), at(box(w, .2, d, m, .06), 0, t - .1, 0), at(box(.3, t, d, m, .1), -w / 2 + .15, t / 2, 0), at(box(w - .8, t - .4, d - .6, mats.pages, 0, .3), 0, t / 2, 0)); g.add(q); y += t; }
  S.add(g); solid(x, z, w / 2, d / 2, 0, h, ry);
}
function can(S, x, z, y = 0, m = 0) {
  const lb = [['GATAS', '#f7f2e4', '#1d55a8'], ['SARDINAS', '#c4201d', '#ffd95a'], ['KORNBIP', '#1d7f51', '#fff']][m], k = sign('can' + m, 1024, 300, lb[1], (g, w, h) => { g.fillStyle = lb[2]; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26); for (const q of [256, 768]) T.fit(g, lb[0], q, h / 2, 440, 130, F, lb[2]); }, { roughness: .4 });
  S.add(at(cyl(3.7, 3.7, 7, k, 32, true), x, y + 4, z, 0, rnd(6)), at(cyl(3.75, 3.75, .5, mats.steel, 32), x, y + .25, z), at(cyl(3.75, 3.75, .5, mats.steel, 32), x, y + 7.75, z), at(torus(3.7, .16, mats.chrome, 32, 2 * PI, 6), x, y + 8, z, PI / 2)); solidRound(x, z, 3.7, y, y + 8, .5);
}
const cans = (S, x, z, m) => { can(S, x, z, 0, m); can(S, x + 7.7, z + .6, 0, (m + 1) % 3); can(S, x + 3.7, z + .2, 8.1, m); };
function block(S, x, z, ry, y, ch, c, s = 6) {
  const m = sign('ab' + ch + c, 200, 200, '#ecd2a0', (g) => { g.strokeStyle = c; g.lineWidth = 18; g.strokeRect(15, 15, 170, 170); T.fit(g, ch, 100, 108, 130, 130, F, c); }, { roughness: .5 }), b = box(s, s, s, m, .35), u = b.geometry.attributes.uv, p = b.geometry.attributes.position, n = b.geometry.attributes.normal;
  for (let i = 0; i < u.count; i++) { const a = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), k = a.indexOf(Math.max(...a)); u.setXY(i, (k === 0 ? -p.getZ(i) * Math.sign(n.getX(i)) : p.getX(i) * (k === 2 ? Math.sign(n.getZ(i)) : 1)) / s + .5, (k === 1 ? -p.getZ(i) : p.getY(i)) / s + .5); }
  S.add(at(b, x, y + s / 2, z, 0, ry)); solid(x, z, s / 2, s / 2, y, y + s, ry);
}
function cassette(S, x, z, ry, t) {
  const g = group(x, 0, z, ry), k = sign('cs' + t, 640, 410, '#201c1a', (c) => { c.fillStyle = '#f3e7c8'; c.fillRect(40, 36, 560, 250); c.fillStyle = '#d9472b'; c.fillRect(40, 96, 560, 26); T.fit(c, t, 320, 68, 520, 46, F, '#1a1512'); c.fillStyle = '#201c1a'; c.beginPath(); c.roundRect(150, 150, 340, 100, 50); c.fill(); c.fillStyle = '#f3e7c8'; for (const q of [215, 425]) { c.beginPath(); c.arc(q, 200, 32, 0, 7); c.fill(); } }, { roughness: .35 });
  g.add(at(box(10.2, 6.6, 1.2, mats.black, .2), 0, 3.3, 0), face(10, 6.4, k, 0, 3.3, .62), face(10, 6.4, k, 0, 3.3, -.62, PI)); S.add(g); solid(x, z, 5.1, .7, 0, 6.6, ry);
}
function paper(S, x, z, r) {
  const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = V(p.getX(i), p.getY(i), p.getZ(i)), n = Math.sin(a.x * 3.1 / r * 2 + z) * Math.cos(a.y * 2.7 / r * 2) + Math.sin(a.z * 4 / r * 1.6 + x); a.multiplyScalar(1 + n * .075); p.setXYZ(i, a.x, a.y, a.z); } g.computeVertexNormals();
  S.add(at(new THREE.Mesh(g, mats.paper), x, r * .9, z)); solidRound(x, z, r * .95, 0, r * 1.75, .4);
}

export function cover(S) {
  // book stairs up to the coffee table
  [6.4, 12.8, 19.2, 25.6, 32, 37.6].forEach((h, i) => books(S, -124 + i * 14.6, -20, h, 0, 15, 13));
  books(S, 113.5, 92, 6.2, .5, 19, 14); books(S, 20, -62, 6.5, 1.2, 20, 14); books(S, -190, -80, 7, .3, 21, 15); books(S, 210, -70, 6.6, -.2, 22, 15);

  // shoebox on its side: a one-room bunker
  { const x = 128, z = 34, ry = -1.15, g = group(x, 0, z, ry), o = std({ color: '#c8461f', roughness: .85 }), i = std({ color: '#e6d6b8', roughness: .95 }), w = (a, b, c, px, py, pz) => { g.add(at(box(a, b, c, o, .15), px, py, pz)); };
    w(36, .6, 17, 0, .3, 0); w(36, .6, 17, 0, 19.7, 0); w(36, 20, .6, 0, 10, -8.2); w(.6, 20, 17, -17.8, 10, 0); w(.6, 20, 17, 17.8, 10, 0); g.add(at(box(34, 18.4, .2, i), 0, 10, -7.8));
    g.add(face(26, 9, sign('shoe', 768, 266, '#c8461f', (c, W, H) => { T.fit(c, 'SAPATOS', W / 2, H * .42, 700, 150, F, '#fff'); T.fit(c, 'pang-eskwela · size 7', W / 2, H * .82, 600, 48, F, '#ffd95a'); }), 0, 20.05, 0, 0, -PI / 2), face(26, 9, once.shoe, 0, 10, -8.55, PI)); S.add(g);
    const C = (...a) => solidIn(x, z, ry, ...a); C(0, -8, 18, .7, 0, 20); C(-17.7, 0, .7, 8.6, 0, 20); C(17.7, 0, .7, 8.6, 0, 20); C(0, 0, 18, 8.6, 19, 20);
    const l = group(150, 0, 2, .4); l.add(at(box(37, 18, .6, o, .15), 0, 8.8, 0, -.16), at(box(37, .6, 4, o, .15), 0, 17.4, .6, -.16)); S.add(l); solidIn(150, 2, .4, 0, .85, 18.4, .75, 0, 8); solidIn(150, 2, .4, 0, -.5, 18.4, 1.1, 8, 17.6); }

  // tabo, tipped over
  { const x = -92, z = 142, ry = .7, g = group(x, 8.3, z, ry), m = std({ color: '#1f7fb8', roughness: .3, side: 2 }); g.add(at(cyl(8.3, 7, 17, m, 44, true), 0, 0, 0, PI / 2), at(cyl(7, 7, .5, m, 44), 0, 0, -8.4, PI / 2), at(torus(8.3, .45, m, 44, 2 * PI, 8), 0, 0, 8.4)); g.add(at(box(2.4, 1.3, 15, m, .5), 0, 7.6, 15)); S.add(g);
    const C = (...a) => solidIn(x, z, ry, ...a); for (const s of [-1, 1]) { C(s * 4.4, 0, 1.2, 8.3, 0, 1.2); C(s * 6.3, 0, .8, 8.5, 0, 14); C(s * 7.4, 0, .8, 8.5, 4.9, 13); } C(0, -8.4, 7, .6, 0, 15); C(0, 0, 7, 8.5, 14.2, 16.4); C(0, 15, 1.3, 7.4, 15, 16.7); }

  // the biscuit tin's twin, with the sewing kit spilled out
  { const x = 136, z = -58, ry = -.6, g = group(x, 10.6, z, ry), m = std({ color: '#123f86', roughness: .35, metalness: .3, side: 2 }); g.add(at(cyl(10.6, 10.6, 9, m, 56, true), 0, 0, 0, PI / 2), at(cyl(10.5, 10.5, .4, mats.steel, 56), 0, 0, -4.4, PI / 2), at(torus(10.6, .3, mats.gold, 56, 2 * PI, 8), 0, 0, 4.5)); S.add(g);
    const C = (...a) => solidIn(x, z, ry, ...a); for (const s of [-1, 1]) { C(s * 5.8, 0, 1.5, 4.5, 0, 1.2); C(s * 8, 0, .8, 4.6, 0, 18); C(s * 9.6, 0, 1, 4.6, 4.9, 16); } C(0, -4.4, 9.5, .7, 0, 20); C(0, 0, 8, 4.6, 18.4, 21.2);
    const sp = (a, b, c, h = 5) => { S.add(at(cyl(2.3, 2.3, .6, mats.pine, 24), a, .3, b), at(cyl(2.3, 2.3, .6, mats.pine, 24), a, h - .3, b), at(cyl(1.75, 1.75, h - 1.2, c, 24), a, h / 2, b)); for (let i = 0; i < 5; i++) S.add(at(torus(1.78, .1, c, 24, 2 * PI, 5), a, 1 + i * .75, b, PI / 2)); solid(a, b, 1.9, 1.9, 0, h); };
    sp(122, -40, mats.red); sp(127, -37, mats.yellow, 5.6); sp(142, -36, mats.teal); sp(108, -52, mats.pink, 6); sp(152, -44, mats.green);
    for (const [a, b, c] of [[116, -48, mats.white], [133, -30, mats.blue], [147, -28, mats.red]]) S.add(at(torus(1.3, .32, c, 24, 2 * PI, 8), a, .3, b, PI / 2), at(cyl(1.2, 1.2, .25, c, 24), a, .2, b)); }

  // newspaper tent
  { const x = -160, z = -42, ry = .5, g = group(x, 0, z, ry), n = sign('news', 1024, 700, '#e6dfcc', (c, w) => { T.fit(c, 'ANG SALA TIMES', w / 2, 70, 940, 92, F, '#1c1713'); T.fit(c, 'TSINELAS, LUMIPAD NA NAMAN!', w / 2, 165, 940, 54, F, '#a3201a'); c.fillStyle = '#8d857a'; c.fillRect(50, 215, 430, 250); c.fillStyle = 'rgba(30,24,20,.55)'; for (let k = 0; k < 3; k++) for (let y = 0; y < (k ? 34 : 16); y++) c.fillRect([50, 510, 770][k], (k ? 220 : 490) + y * 13, [430, 235, 210][k] * rnd(.8, 1), 5); }, { side: 2, roughness: .95 });
    for (const s of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(46, 24, 1, 1), n), 0, 9.4, s * 7.2, 0, s < 0 ? PI : 0, 0)); g.children.forEach((m, i) => { m.rotation.order = 'YXZ'; m.rotation.x = -.655; }); S.add(g);
    for (const s of [-1, 1]) { solidIn(x, z, ry, 0, s * 12.2, 23, 1.8, 0, 5); solidIn(x, z, ry, 0, s * 8.4, 23, 2, 5, 10.5); solidIn(x, z, ry, 0, s * 4, 23, 2.4, 10, 16); } solidIn(x, z, ry, 0, 0, 23, 2, 16, 18.6); }

  // school bag against the window wall
  { const g = group(216, 0, 24, -1.35), r = std({ color: '#1c4d9c', roughness: .8, normalMap: mats.foil.normalMap, normalScale: new THREE.Vector2(.25, .25) }), k = mats.orange; g.add(at(box(34, 42, 17, r, 5), 0, 21, 0, -.08), at(box(27, 19, 7, r, 3), 0, 13, 10.5, -.05), at(box(24, .8, .8, k, .3), 0, 20.5, 14.2), at(torus(5, 1.1, r, 24, PI, 8), 0, 41, -3), at(box(22, 5, .3, mats.yellow, .1), 0, 31, 9, -.08)); for (const s of [-1, 1]) g.add(tube([[s * 9, 38, -8], [s * 14, 26, -14], [s * 12, 9, -10]], 1.5, r, 20)); S.add(g); solidIn(216, 24, -1.35, 0, .6, 17, 8.4, 0, 41); solidIn(216, 24, -1.35, 0, 11, 13.5, 3.4, 3, 22.5); }

  // ice-cream tub. It is always fish.
  { const l = sign('tub', 1024, 420, '#f3c5cf', (c, w, h) => { T.fit(c, 'SORBETES', w / 2, 120, 900, 170, F, '#b8203c', '#fff', 22); T.fit(c, 'keso · ube · mangga', w / 2, 245, 760, 62, F, '#6b2f7a'); c.fillStyle = '#fff7dc'; c.fillRect(300, 290, 424, 90); T.fit(c, 'ISDA ITO', w / 2, 336, 380, 66, F, '#1a1512'); }, { roughness: .4 });
    const tub = (x, z, ry, y = 0) => { const g = group(x, y, z, ry); g.add(at(box(22, 11, 14, mats.pink, 1.6), 0, 5.6, 0), at(box(23, 2.2, 15, mats.white, .9), 0, 11.6, 0), face(19, 7.8, l, 0, 5.8, 7.06), face(19, 7.8, l, 0, 5.8, -7.06, PI)); S.add(g); solid(x, z, 11.5, 7.5, y, y + 12.7, ry); };
    tub(62, 137, .3); tub(37, 147, -.5); tub(51, 141, .1, 12.7); tub(-205, 128, 1.3); }

  // rolled banig
  { const m = std({ map: T.tex(T.canvas(512, 256, g => { const c = ['#d9b566', '#b83a2c', '#d9b566', '#2f7d5b', '#d9b566', '#6b3a86']; for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) { g.fillStyle = c[Math.floor(x / 5.4) % 6]; g.fillRect(x * 16, y * 16, 16, 16); g.fillStyle = (x + y) % 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.14)'; g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); } }), 3, 5), roughness: .85 }), g = group(-42, 6.6, 172, .06); g.add(at(cyl(6.6, 6.6, 122, m, 36, true), 0, 0, 0, 0, 0, PI / 2)); for (const s of [-1, 1]) for (let r = 1; r < 7; r += 1.1) g.add(at(torus(r, .42, mats.straw, 30, 2 * PI, 6), s * 60.8, 0, 0, 0, PI / 2)); for (const s of [-1, 1]) g.add(at(torus(6.8, .5, mats.red, 30, 2 * PI, 6), s * 34, 0, 0, 0, PI / 2)); S.add(g); solid(-42, 172, 61, 5.8, 0, 13, .06); }

  // toy alphabet blocks
  const R = '#c4201d', B = '#1d55a8', G = '#1d7f51', Y = '#d98b14';
  [[106, 150, .2, 0, 'A', R], [112.4, 151, .1, 0, 'B', B], [109, 150.5, .3, 6, 'K', G], [119, 148, -.3, 0, 'D', Y], [-8, 124, .5, 0, 'E', B], [-14, 121, .2, 0, 'G', R], [-11, 122, .5, 6, 'H', Y], [-62, 92, .8, 0, 'I', G], [-67, 97, .3, 0, 'L', R], [86, 28, .2, 0, 'M', B], [92.5, 27, .1, 0, 'N', Y], [-96, 20, .5, 0, 'O', R], [-101, 25, .9, 0, 'P', G], [-98.5, 22.5, .7, 6, 'R', B], [60, -98, .1, 0, 'S', Y], [53, -96, .4, 0, 'T', R], [180, 60, .4, 0, 'U', G], [174, 64, .8, 0, 'W', B], [-140, 158, .3, 0, 'Y', R], [-134, 160, .1, 0, 'NG', G], [190, -20, .6, 0, 'A', B], [196, -24, .2, 0, 'B', R]].forEach(a => block(S, a[0], a[1], a[2], a[3], a[4], a[5]));

  cassette(S, 8, -104, .3, 'LUMANG TUGTUGIN'); cassette(S, 19, -108, -.2, 'BIRIT HITS'); cassette(S, 50, -128, 1.1, 'HARANA MIX'); cassette(S, -86, 60, .9, 'BIRIT HITS'); cassette(S, 90, 118, -.8, 'HARANA MIX'); cassette(S, -120, 100, .2, 'LUMANG TUGTUGIN'); cassette(S, 160, -108, .5, 'BIRIT HITS'); cassette(S, -196, 88, 1.4, 'HARANA MIX');
  cans(S, -66, 122, 0); cans(S, 154, -84, 1); cans(S, 90, 162, 2); cans(S, -206, 166, 1); cans(S, -196, -150, 0); cans(S, 196, -116, 2); can(S, -4, -30, 0, 1); can(S, 34, 110, 0, 0); can(S, -140, 30, 0, 2);
  for (const a of [[44, -36, 3.6], [-120, 128, 4], [150, 70, 3.8], [-30, -100, 3.5], [92, -138, 4.1], [-170, 60, 3.7], [10, 150, 3.6], [-178, -118, 4], [220, 170, 4.2], [-60, 60, 3.2]]) paper(S, ...a);

  // throw pillow that fell off the sofa
  { const g = new THREE.BoxGeometry(40, 13, 40, 18, 5, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 20, z = p.getZ(i) / 20, k = Math.sqrt(Math.max(0, (1 - x * x * .92) * (1 - z * z * .92))); p.setY(i, p.getY(i) * (.12 + .95 * k)); p.setX(i, p.getX(i) * (1 - .1 * z * z)); p.setZ(i, p.getZ(i) * (1 - .1 * x * x)); } g.computeVertexNormals(); const x = -138, z = -107; S.add(at(new THREE.Mesh(g, mats.sofa), x, 6.6, z, 0, .5)); solid(x, z, 13, 13, 0, 11.6, .5); solid(x, z, 19.4, 9, 0, 7, .5); solid(x, z, 9, 19.4, 0, 7, .5); solid(x, z, 16.5, 16.5, 0, 7, .5); }
  // basketball
  { const b = ball(12, std({ color: '#c85f22', roughness: .7, normalMap: mats.wall.normalMap }), 40); S.add(at(b, -206, 12, -112)); for (const r of [[0, 0], [PI / 2, 0], [PI / 2, .9], [PI / 2, -.9]]) S.add(at(torus(12.02, .16, mats.black, 60, 2 * PI, 5), -206, 12, -112, r[0], r[1])); solidRound(-206, -112, 9.6, 0, 22); }
  // empty softdrinks bottle
  { const x = 6, z = -148, ry = .9, g = group(x, 3.3, z, ry), m = std({ color: '#1e5a34', roughness: .08, metalness: .1 }); g.add(at(lathe([[0, 0], [3, .1], [3.3, .8], [3.2, 13], [2.6, 16], [1.4, 19.5], [1.1, 24], [1.35, 24.2], [1.3, 25], [0, 25]], m, 30), 0, 0, 12.5, -PI / 2), at(cyl(3.36, 3.36, 6, sign('bot', 900, 256, '#f4b71c', (c, w, h) => { for (const q of [225, 675]) T.fit(c, 'SAMALAMIG', q, h / 2, 420, 110, F, '#a3201a'); }), 30, true), 0, 0, 5.5, PI / 2)); S.add(g); solid(x, z, 3, 12.4, 0, 6.4, ry); }
}
