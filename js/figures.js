// The little people of the house (5 cm tall) and their household guns.
import * as THREE from 'three';
import * as T from './textures.js';
import { rnd, V, group, box, at, cyl, ball, lathe, torus, tube, limb, extrude, bake } from './kit.js';
import { mats, tansanGeo } from './sala.js';
import { vcMat, vcPart, vcGeo, MODEL, GUNS, tapal, candy, lini } from './guns.js';
import { chute } from './chutes.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, F = '"Bowlby One",Impact,sans-serif';
const cloth = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .88, normalMap: weave(), normalScale: new THREE.Vector2(.35, .35), ...o });
let wv; const weave = () => wv ||= T.normalMap(T.canvas(128, 128, g => { g.fillStyle = '#777'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? '#bbb' : '#444'; g.fillRect(x * 8 + 1, y * 8 + 1, 6, 6); } }), 1.5, 5, 5);
const skinMat = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .52, sheen: .25, sheenColor: '#ffc09a', sheenRoughness: .5 });
const plain = (c, r = .6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
let hair, eyeW, iris, spark, lip;
function common() { if (hair) return; hair = plain('#17100d', .42); eyeW = plain('#fbf7ee', .2); iris = plain('#23120a', .1); spark = new THREE.MeshBasicMaterial({ color: '#fff' }); lip = plain('#8d3a30', .5); }

/* The Stapler-47. Muzzle points to -z, origin at the grip. */
export function staplerGun(enamel = mats.red) {
  const g = group(), c = mats.chrome, s = new THREE.Shape();
  s.moveTo(-1.02, .03); s.lineTo(.5, .03); s.quadraticCurveTo(.62, .05, .6, .14); s.quadraticCurveTo(.5, .24, .25, .26); s.lineTo(-.35, .235); s.quadraticCurveTo(-.95, .19, -1.02, .1); s.closePath();
  g.add(at(extrude(s, .15, enamel, .035, 4), .075, .11, 0, 0, -PI / 2).translateX(0));
  g.add(at(box(.19, .1, 1.75, c, .02), 0, .06, -.12), at(box(.25, .035, 1.5, mats.black, .01), 0, 0, -.08), at(cyl(.07, .07, .27, c, 20), 0, .15, .5, 0, 0, PI / 2), at(box(.232, .05, .5, c, .02), 0, .2, -.35), at(box(.1, .03, .7, mats.black, .012), 0, .385, .02), at(box(.235, .09, .12, mats.black, .03), 0, .17, -.93));
  for (let i = 0; i < 16; i++) g.add(at(box(.2, .012, .02, mats.steel), 0, .115, .2 - i * .055)); // staple strip
  g.add(at(cyl(.075, .075, .95, mats.pen ||= new THREE.MeshPhysicalMaterial({ color: '#cfe6f2', roughness: .08, transparent: true, opacity: .42, side: 2 }), 20), 0, .16, -1.4, PI / 2), at(cyl(.03, .03, .95, mats.blue, 10), 0, .16, -1.4, PI / 2), at(cyl(.085, .085, .14, mats.blue, 20), 0, .16, -.98, PI / 2), at(cyl(.075, .032, .2, mats.gold, 20), 0, .16, -1.95, -PI / 2)); // ballpen barrel
  g.add(at(box(.2, .1, .62, mats.pine, .03), 0, .02, -.98)); // popsicle fore-end
  for (const z of [-.8, -1.14]) g.add(at(torus(.135, .022, mats.pink, 24, PI * 2, 6), 0, .08, z)); // goma
  // sipit (clothes-peg) stock
  g.add(at(box(.13, .13, .78, mats.pine, .025), 0, .19, .92, .05), at(box(.13, .13, .78, mats.pine, .025), 0, .02, .92, -.13), at(torus(.075, .03, mats.steel, 20, 2 * PI, 8), 0, .1, .82, 0, PI / 2), at(box(.17, .4, .07, mats.rubber, .03), 0, .08, 1.32));
  // staple-box magazine and eraser grip
  const mg = group(0, -.27, -.36); mg.rotation.x = .16; mg.add(at(box(.15, .52, .3, mats.steel, .02), 0, 0, 0)); for (let i = 0; i < 9; i++) mg.add(at(box(.158, .012, .305, mats.iron), 0, -.22 + i * .055, 0)); g.add(mg);
  g.add(at(box(.15, .46, .22, mats.blue, .05), 0, -.24, .2, -.3), at(box(.152, .16, .222, mats.pink, .04), 0, -.09, .155, -.3), at(tube([[0, -.02, .06], [0, -.17, .02], [0, -.17, -.12], [0, -.02, -.14]], .015, c, 20), 0, 0, 0));
  // Lola's reading glasses as the sight
  g.add(at(box(.09, .06, .16, mats.black, .01), 0, .42, .1), at(cyl(.02, .02, .12, mats.gold, 8), 0, .49, .1), at(torus(.14, .018, mats.gold, 40, 2 * PI, 10), 0, .66, .1), at(new THREE.Mesh(new THREE.CircleGeometry(.135, 30), mats.lens ||= new THREE.MeshPhysicalMaterial({ color: '#ffe9cf', transparent: true, opacity: .1, roughness: .03, depthWrite: false, side: 2, envMapIntensity: 2 })), 0, .66, .1));
  g.add(at(cyl(.012, .016, .3, mats.gold, 8), 0, .4, -.93), at(ball(.02, mats.red, 12), 0, .56, -.93));
  // price tag
  const tag = T.label(256, 160, '#fff3a8', k => { T.fit(k, '₱25', 128, 86, 220, 104, F, '#c4201d'); }); const t = new THREE.Mesh(new THREE.PlaneGeometry(.22, .13), new THREE.MeshStandardMaterial({ map: T.tex(tag), roughness: .7 })); g.add(at(t, -.115, .22, .2, 0, -PI / 2, .06)); const t2 = t.clone(); g.add(at(t2, .115, .22, .22, 0, PI / 2, -.05));
  for (const k of ['pen', 'lens']) mats[k].userData = { noCast: true, ghost: true };
  return g;
}

function hand(m, s = 1, curl = 1) { // small fist wrapped round a bar along z
  const g = group(); g.add(at(box(.2 * s, .26 * s, .24 * s, m, .08 * s), 0, 0, 0));
  for (let i = 0; i < 4; i++) { const z = (-.095 + i * .063) * s; g.add(limb(V(.08 * s, .08 * s, z), V(-.03 * s, .16 * s, z), .036 * s, .034 * s, m, 8), limb(V(-.03 * s, .16 * s, z), V(-.13 * s, .08 * s * curl, z), .034 * s, .03 * s, m, 8)); }
  g.add(limb(V(.05 * s, -.02 * s, -.11 * s), V(-.08 * s, .07 * s, -.17 * s), .042 * s, .034 * s, m, 8)); return g;
}
function elbow(a, b, l1, l2, pole) { const d = b.clone().sub(a), L = Math.min(d.length(), l1 + l2 - .001), n = d.normalize(), k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(); return a.clone().addScaledVector(n, k).addScaledVector(p, h); }

function headOf(s, skin) {
  const g = group(), sk = (m, x, y, z, a, b, c) => { m.scale.set(a, b, c); return at(m, x, y, z); };
  g.add(sk(ball(.5, skin, 30), 0, .06, 0, .9, 1.0, .95), sk(ball(.4, skin, 24), 0, -.22, .07, .92 * (s.jaw || 1), .86, .92));
  const lids = skin.clone(); lids.color.multiplyScalar(.8);
  for (const e of [-1, 1]) {
    g.add(sk(ball(.13, skin, 16), e * .45, -.03, -.02, .45, 1.05, .8), sk(ball(.115, eyeW, 24), e * .17, .03, .38, 1, .92, .62), at(ball(.066, iris, 18), e * .165, .025, .425), at(ball(.016, spark, 8), e * .165 + .025, .055, .487));
    const lid = new THREE.Mesh(new THREE.SphereGeometry(.124, 24, 12, 0, 2 * PI, 0, PI * .42), lids); g.add(sk(lid, e * .17, .035, .38, 1.04, .98, .72)); lid.rotation.set(.35, 0, e * -(s.lid || .05));
    g.add(limb(V(e * .07, .19, .455), V(e * .27, .2 + (s.brow || 0), .4), s.fem ? .018 : .032, .016, hair, 8));
    if (s.fem) g.add(limb(V(e * .25, .07, .42), V(e * .32, .11, .37), .014, .006, hair, 6));
  }
  g.add(sk(ball(.1, skin, 20), 0, -.1, .48, 1.05, .78, .85), sk(ball(.055, skin, 12), .065, -.115, .47, 1, .8, .8), sk(ball(.055, skin, 12), -.065, -.115, .47, 1, .8, .8), limb(V(0, .08, .44), V(0, -.07, .5), .035, .055, skin, 10));
  g.add(at(torus(.13, .023, s.fem ? s.lips : lip, 24, PI * .8, 8), 0, -.215, .425, -.2, 0, PI * 1.1)); return g;
}
const cap = (c, k = .53, th = .5, rx = -.42) => { const m = new THREE.Mesh(new THREE.SphereGeometry(k, 28, 14, 0, 2 * PI, 0, PI * th), c); m.scale.set(.95, 1.02, 1); return at(m, 0, .07, -.025, rx); };


const flo = (...a) => new THREE.MeshStandardMaterial({ map: T.tex(T.floral(...a)), roughness: .85 });
// Two looks per character: [player and first bot, second bot]
export const CAST = {
  marites: { names: ['Marites', 'Ate Beng'], skins: ['#cf9468', '#b97f55'], fem: 1, brow: .06, lid: .16, dress: v => flo(v ? '#5b3aa8' : '#d83a74', ['#ffd84f', '#fff3e2', '#ff9d4a'], v ? '#2f8f8a' : '#1f8f6a', '#8d123f', 24, 512, [22, 44]), leg: ['#2b2030', '#22303a'],
    head(g, v) { g.add(cap(hair, .54, .56, -.5)); const p = v ? mats.yellow : mats.pink, tl = mats.teal; for (const [x, y, z, r] of [[0, .62, .08, 0], [-.26, .55, .06, .4], [.26, .55, .06, -.4], [0, .55, -.3, 0], [-.3, .42, -.28, .7], [.3, .42, -.28, -.7], [-.47, .3, .05, 1.2], [.47, .3, .05, -1.2]]) g.add(at(cyl(.115, .115, .27, z < -.1 ? tl : p, 12), x, y, z, 0, 0, PI / 2 + r)); for (const e of [-1, 1]) g.add(at(torus(.1, .02, mats.gold, 16, 2 * PI, 6), e * .46, -.24, .02, 0, .5)); } },
  tito: { names: ['Tito Boy', 'Tito Dong'], skins: ['#c08758', '#a87048'], belly: 1, jaw: 1.1, brow: -.02, top: v => plain(v ? '#d8d2c0' : '#f6f1e4', .85), sando: 1, bottom: v => plain(v ? '#7a2a22' : '#1f4fa3', .8), shorts: 1,
    head(g, v) { g.add(cap(hair, .515, .5, v ? -.6 : -1.05)); for (const e of [-1, 1]) g.add(limb(V(e * .16, -.165, .475), V(0, -.15, .5), .03, .045, hair, 8)); if (v) g.add(at(torus(.51, .045, mats.red, 28, 2 * PI, 6), 0, .26, -.02, PI / 2 - .14)); },
    extra(g) { const m = plain('#f7f3ea', 1), r = plain('#c4201d', 1); g.add(limb(V(.36, 3.95, -.3), V(.4, 4.02, .02), .1, .11, m), limb(V(.4, 4.02, .02), V(.36, 3.5, .43), .11, .09, m), at(box(.2, .07, .06, r, .02), .36, 3.5, .52)); } },
  guard: { names: ['Manong Guard', 'Kap Rudy'], skins: ['#a87048', '#c08758'], brow: -.03, top: v => plain(v ? '#8fa27a' : '#dfe8f2', .8), sleeve: 1, bottom: v => plain(v ? '#3b4430' : '#1c2340', .8),
    head(g, v) { const n = plain(v ? '#3f4b2c' : '#1a2242', .55); g.add(cap(hair, .505, .5, -.8), at(cyl(.53, .49, .16, n, 32), 0, .27, -.02, -.08), at(lathe([[0, .2], [.45, .19], [.66, .1], [.62, .02], [.52, 0]], n, 32), 0, .34, -.03, -.12), at(ball(.075, mats.gold, 10), 0, .45, .55)); const b = cyl(.5, .5, .035, mats.black, 28); b.scale.z = .62; g.add(at(b, 0, .2, .3, .22)); for (const e of [-1, 1]) g.add(limb(V(e * .17, -.17, .46), V(0, -.15, .5), .025, .05, hair, 8)); },
    extra(g) { g.add(at(box(.17, .2, .04, mats.gold, .03), .27, 3.55, .46, -.1), at(box(.08, .5, .04, mats.black, .01), 0, 3.42, .45, -.08), at(box(.13, .3, .15, mats.black, .04), .5, 3.72, .2)); } },
  jepoy: { names: ['Kuya Jepoy', 'Totoy'], skins: ['#b87c50', '#cf9468'], brow: .02, top: v => plain(v ? '#1f7d51' : '#e0a51d', .8), sando: 1, trim: '#c4201d', bottom: v => plain(v ? '#20262e' : '#8a1f1b', .8), shorts: 1,
    head(g, v) { g.add(cap(hair, .52, .52, -.6)); if (v) { const c = plain('#c4201d', .7), b = cyl(.42, .42, .04, c, 24); b.scale.z = .8; g.add(cap(c, .56, .46, -.12), at(b, 0, .2, -.5, -.15)); } else g.add(at(new THREE.Mesh(tansanGeo(.82, .34), mats.gold), 0, .4, -.04, -.14), at(torus(.51, .035, mats.pink, 28, 2 * PI, 6), 0, .3, -.02, PI / 2 - .14)); },
    extra(g, v) { g.add(at(torus(.27, .09, plain(v ? '#e8d9b0' : '#4fb0a8', .95), 26, 2 * PI, 8), 0, 4.08, .02, PI / 2 - .2)); } },
  nena: { names: ['Aling Nena', 'Ate Luz'], skins: ['#cb9166', '#a87048'], fem: 1, brow: -.05, lid: -.08, dress: v => flo(v ? '#d9782a' : '#1f8a78', ['#fff3df', '#ffd257'], '#0e5a50', '#d8552f', 22, 512, [20, 36]), leg: ['#24302c', '#3a2620'], apron: 1,
    head(g, v) { const h2 = v ? hair : plain('#4a4340', .5); g.add(cap(h2, .535, .54, -.55), at(ball(.24, h2, 16), 0, .56, -.32), at(torus(.17, .03, mats.red, 18, 2 * PI, 6), 0, .45, -.25, 1)); if (!v) for (const e of [-1, 1]) g.add(at(torus(.15, .02, mats.black, 24, 2 * PI, 6), e * .17, .02, .5), limb(V(e * .32, .04, .48), V(e * .46, .04, 0), .014, .014, mats.black, 6)); } }
};

/* ---------- skeleton ---------- */
const B = ['hips', 'spine', 'head', 'uaR', 'laR', 'hdR', 'uaL', 'laL', 'hdL', 'thR', 'knR', 'thL', 'knL'], bi = Object.fromEntries(B.map((n, i) => [n, i]));
const HIP = 2.52, L1 = 1.2, L2 = 1.12, FT = .2, A1 = .86, A2 = .8, SH = V(.6, 1.26, 0); // left is +x, forward is +z
const actorMat = { get v() { return this._ ||= vcMat(.55); } };

export function makeFigure(id, v = 0) {
  common(); const s = CAST[id], skin = skinMat(s.skins[v]); if (s.fem) s.lips = plain('#c2263e', .35);
  const top = s.dress ? s.dress(v) : s.top(v), bottom = s.bottom ? s.bottom(v) : plain(s.leg[v], .8), glove = plain('#2a2f2c', .85), strap = plain('#4a3524', .8), P = Object.fromEntries(B.map(n => [n, group()])), flat = (m, z) => { m.scale.z = z; return m; };
  // hips and torso are written in standing coordinates, then shifted onto their bones
  const hp = group(0, -HIP, 0), sp = group(0, -HIP, 0); P.hips.add(hp); P.spine.add(sp); const f = s.fem;
  hp.add(flat(lathe([[0, 2.2], [.3, 2.2], [f ? .47 : .44, 2.42], [f ? .42 : .43, 2.68], [0, 2.7]], bottom, 26), .74), flat(at(torus(.435, .055, strap, 30, 2 * PI, 8), 0, 2.64, 0, PI / 2), .8), at(box(.2, .13, .06, mats.gold, .02), 0, 2.64, .35), at(box(.26, .3, .16, strap, .04), -.4, 2.5, .14), at(box(.22, .26, .16, strap, .04), .42, 2.5, .1));
  sp.add(flat(lathe(f ? [[0, 2.5], [.39, 2.52], [.36, 2.82], [.4, 3.1], [.5, 3.45], [.53, 3.7], [.42, 3.94], [.22, 4.05], [.14, 4.12]] : [[0, 2.5], [.41, 2.52], [.41, 2.8], [.48, 3.1], [.61, 3.5], [.63, 3.74], [.48, 3.97], [.26, 4.09], [.15, 4.15]], top, 34), .68));
  if (f) for (const e of [-1, 1]) sp.add(at(ball(.21, top, 16), e * .2, 3.46, .25)); else for (const e of [-1, 1]) { const p = ball(.27, top, 16); p.scale.set(1, .8, .55); sp.add(at(p, e * .25, 3.6, .27)); }
  if (s.belly) { const b = ball(.46, top, 24); b.scale.set(.98, .86, .78); sp.add(at(b, 0, 2.96, .17)); }
  if (s.sando) { sp.add(flat(at(lathe([[.636, 3.62], [.6, 3.8], [.44, 4.0], [.2, 4.13]], skin, 30), 0, .014, 0), .69)); for (const e of [-1, 1]) sp.add(at(box(.15, .48, .82, top, .06), e * .33, 3.86, 0, 0, 0, e * -.5)); }
  if (s.trim) sp.add(flat(at(torus(.44, .03, plain(s.trim), 28, 2 * PI, 6), 0, 2.76, 0, PI / 2), .72));
  sp.add(at(cyl(.155, .19, .36, skin, 16), 0, 4.14, .02)); s.extra && s.extra(sp, v);
  // bayong backpack
  { const st = plain(['#c99a4a', '#7f9a52'][v], .9), st2 = plain(['#a3392b', '#d9b25a'][v], .9); sp.add(at(box(.74, .86, .36, st, .1), 0, 3.42, -.6)); for (const y of [3.18, 3.42, 3.66]) sp.add(at(box(.76, .08, .38, st2, .03), 0, y, -.6)); sp.add(at(torus(.17, .03, st2, 16, PI, 6), 0, 3.84, -.6)); for (const e of [-1, 1]) sp.add(tube([[e * .3, 3.8, -.44], [e * .34, 4.07, -.05], [e * .37, 3.86, .33], [e * .4, 3.4, .4], [e * .45, 3.0, .1], [e * .3, 3.04, -.42]], .045, strap, 18)); }
  if (s.dress) { const sk = lathe([[.62, 1.62], [.63, 1.64], [.56, 2.05], [.47, 2.42], [.41, 2.7]], top, 30); sk.scale.z = .86; sk.userData.w = (x, y) => { const t = Math.min(.8, Math.max(0, (2.55 - y) / .95)), q = Math.min(1, Math.max(0, x / .5 + .5)); return [[bi.hips, 1 - t], [bi.thL, t * q], [bi.thR, t * (1 - q)]]; }; hp.add(sk);
    if (s.apron) { const a = T.label(256, 256, '#f4ecd8', k => { k.strokeStyle = '#c4201d'; k.lineWidth = 12; k.strokeRect(10, 10, 236, 236); T.fit(k, 'BAWAL', 128, 100, 200, 60, F, '#c4201d'); T.fit(k, 'UTANG', 128, 165, 200, 60, F, '#c4201d'); }), c = new THREE.CylinderGeometry(.44, .53, 1.0, 16, 4, true, -.8, 1.6); c.scale(1, 1, .8); sp.add(at(new THREE.Mesh(c, new THREE.MeshStandardMaterial({ map: T.tex(a), roughness: .9, side: 2 })), 0, 3.14, .06)); } }
  // head
  { const h = headOf(s, skin); s.head(h, v); h.scale.setScalar(.8); h.position.set(0, .42, .04); P.head.add(h); }
  // arms and legs hang down their bone's -y axis
  for (const e of ['R', 'L']) {
    const sl = s.sando ? skin : top; P['ua' + e].add(limb(V(0, 0, 0), V(0, -A1, 0), .2, .145, sl === skin ? skin : skin, 14), at(ball(s.sando ? .235 : .25, sl, 16), 0, -.03, 0)); if (!s.sando) P['ua' + e].add(limb(V(0, 0, 0), V(0, -.5, 0), .245, .22, sl, 14));
    P['la' + e].add(limb(V(0, 0, 0), V(0, -A2, 0), .148, .098, skin, 14), at(cyl(.125, .115, .2, glove, 14), 0, -A2 + .1, 0)); if (e === 'L') P.laL.add(at(cyl(.13, .13, .05, mats.pink, 14), 0, -.5, 0), at(cyl(.127, .127, .05, mats.yellow, 14), 0, -.57, 0));
    P['hd' + e].add(hand(glove, .92));
    const th = P['th' + e], kn = P['kn' + e], pants = !s.shorts; th.add(limb(V(0, 0, 0), V(0, -L1, 0), .275, .185, pants ? bottom : skin, 16)); if (s.shorts) th.add(limb(V(0, .02, 0), V(0, -.82, 0), .31, .285, bottom, 16));
    const lg = pants ? bottom : skin, cf = ball(.17, lg, 14); cf.scale.set(.95, 1.7, 1); kn.add(limb(V(0, 0, 0), V(0, -L2, 0), .18, .11, lg, 14), at(cf, 0, -.36, -.06)); const kp = ball(.2, [mats.red, mats.gold, mats.blue, mats.green, mats.teal][(Object.keys(CAST).indexOf(id) + v) % 5], 14); kp.scale.set(.95, 1.1, .6); kn.add(at(kp, 0, .02, .1));
    if (id === 'guard') kn.add(at(cyl(.14, .17, .5, mats.black, 14), 0, -L2 + .2, 0), at(box(.27, .2, .62, mats.black, .09), 0, -L2 - .08, .12)); else { const so = [mats.blue, mats.red, mats.green][(v + id.length) % 3], ft = ball(.15, skin, 14); ft.scale.set(.88, .62, 1.75); kn.add(at(ft, 0, -L2 - .05, .1), at(box(.3, .07, .68, so, .03), 0, -L2 - .165, .1), limb(V(0, -L2 - .02, .33), V(.13, -L2 - .1, .06), .035, .035, so, 6), limb(V(0, -L2 - .02, .33), V(-.13, -L2 - .1, .06), .035, .035, so, 6)); }
  }
  /* bones + rigid skinning: the whole person is two or three draw calls */
  const root = group(), bone = {}; for (const n of B) { bone[n] = new THREE.Bone(); }
  root.add(bone.hips); bone.hips.position.y = HIP; bone.hips.rotation.order = 'YXZ'; bone.hips.add(bone.spine, bone.thR, bone.thL); bone.spine.rotation.order = 'YXZ'; for (const n of ['head', 'uaR', 'laR', 'hdR', 'uaL', 'laL', 'hdL']) bone.spine.add(bone[n]); bone.head.position.set(0, 1.62, .03);
  for (const [e, q] of [['R', -1], ['L', 1]]) { bone['ua' + e].position.set(q * SH.x, SH.y, 0); bone['la' + e].position.set(q * SH.x, SH.y - A1, 0); bone['hd' + e].position.set(q * SH.x, SH.y - A1 - A2, 0); bone['th' + e].position.set(q * .25, -.02, 0); bone['kn' + e].position.y = -L1; bone['th' + e].add(bone['kn' + e]); }
  root.updateMatrixWorld(true); const by = new Map(), I = new THREE.Matrix4();
  for (const n of B) { const g = P[n]; g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; const q = vcPart(o, I); q.applyMatrix4(bone[n].matrixWorld); const c = q.attributes.position.count, si = new Uint16Array(c * 4), sw = new Float32Array(c * 4); for (let i = 0; i < c; i++) { const w = o.userData.w ? o.userData.w(q.attributes.position.getX(i), q.attributes.position.getY(i)) : [[bi[n], 1]]; w.forEach(([b, k], j) => { si[i * 4 + j] = b; sw[i * 4 + j] = k; }); } q.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); const key = o.material.map ? o.material : 'vc'; if (key === 'vc') q.deleteAttribute('uv'); else { q.deleteAttribute('color'); q.deleteAttribute('rm'); } if (!by.has(key)) by.set(key, []); by.get(key).push(q); }); }
  const skel = new THREE.Skeleton(B.map(n => bone[n])); for (const [k, l] of by) { const m = new THREE.SkinnedMesh(mergeVertices(mergeGeometries(l)), k === 'vc' ? actorMat.v : k); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); m.bind(skel, I); }

  /* weapon, armour, muzzle flash */
  const W = group(); bone.spine.add(W); const wm = {}; const hold = { id: '' };
  const setWeapon = w => { if (hold.id === w) return; if (wm[hold.id]) wm[hold.id].visible = false; hold.id = w; if (!w) return; if (!wm[w]) { const m = new THREE.Mesh(vcGeoFor(w), actorMat.v); m.scale.setScalar(w === 'melee' ? .85 : .84); m.rotation.y = PI; m.castShadow = true; W.add(m); wm[w] = m; } wm[w].visible = true; };
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), flashMat()), fl2 = fl.clone(); fl2.rotation.y = PI / 2; const fg = group(); fg.add(fl, fl2); fg.visible = false; W.add(fg); fl.userData.ghost = fl2.userData.ghost = true;
  // tapal: on the chest for the others to see, on the bag for you to see
  const worn = new THREE.Mesh(wornGeo(sp, f), actorMat.v), each = worn.geometry.index.count / 3; worn.castShadow = true; worn.visible = false; bone.spine.add(worn);
  const pm = new THREE.Mesh(vg.plate ||= vcGeo(tapal(.9, .24, .05)), actorMat.v); pm.visible = false; bone.spine.add(pm);
  const R = { root, bone, W, plate: pm, id, v, spec: s, name: s.names[v], flash: fg, ph: rnd(6), setWeapon, c: {}, sm: {} }; const ch = chute(root, vcGeo, actorMat.v); ch.near = () => R.sh !== false; R.setChute = ch.set; Object.defineProperty(R, 'chuteKind', { get: () => ch.kind, set: k => { ch.kind = k; } }); R.n = 0; R.setArmor = n => { R.n = n; worn.visible = n > 0; worn.geometry.setDrawRange(0, each * Math.min(3, n)); }; setWeapon('melee'); return Object.assign(R, { update: (dt, t, a) => animate(R, dt, t, a) });
}
const wg = {}, vg = {}, vcGeoFor = w => wg[w] ||= vcGeo(group(0, 0, 0, 0, MODEL[w]()));
/* Three tapal on the chest and three on the bag, one after the other, so the first n can be drawn alone.
   The chest ones are laid over the real front of this character: badge, towel, belly and apron included. */
function frontOf(sp) { // how far forward the body reaches at (x, y), from its own triangles
  const N = 56, S = .025, X0 = -.7, Y0 = .45, h = new Float32Array(N * N).fill(-.2), p = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], [a, b, c] = p; sp.updateMatrixWorld(true);
  sp.traverse(o => { if (!o.isMesh) return; const q = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : q.count; for (let i = 0; i < n; i += 3) { p.forEach((v, k) => v.fromBufferAttribute(q, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)); if (Math.max(a.z, b.z, c.z) < 0) continue; const d = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y); if (Math.abs(d) < 1e-9) continue;
    const lo = (u, o0) => Math.max(0, Math.ceil((Math.min(a[u], b[u], c[u]) - o0) / S)), hi = (u, o0) => Math.min(N - 1, Math.floor((Math.max(a[u], b[u], c[u]) - o0) / S)); for (let j = lo('y', Y0), j1 = hi('y', Y0); j <= j1; j++) for (let k = lo('x', X0), k1 = hi('x', X0); k <= k1; k++) { const x = X0 + k * S - a.x, y = Y0 + j * S - a.y, u = (x * (c.y - a.y) - (c.x - a.x) * y) / d, w = ((b.x - a.x) * y - x * (b.y - a.y)) / d; if (u < -.001 || w < -.001 || u + w > 1.001) continue; const z = a.z + u * (b.z - a.z) + w * (c.z - a.z); if (z > h[j * N + k]) h[j * N + k] = z; } } });
  const line = (src, d, f) => src.map((_, i) => { const c = d === 1 ? i % N : (i / N) | 0, at = k => src[i + (Math.min(N - 1, Math.max(0, c + k)) - c) * d]; return f(at(-2), at(-1), at(0), at(1), at(2)); }), top = (...l) => Math.max(...l), mean = (a, b, c, d, e) => (a + b + c + d + e) / 5, g = line(line(line(line(h, 1, top), N, top), 1, mean), N, mean); // a plaster bridges small dips and never sinks in
  return (x, y) => { const u = Math.min(N - 1.01, Math.max(0, (x - X0) / S)), v = Math.min(N - 1.01, Math.max(0, (y - Y0) / S)), i = u | 0, j = v | 0, s = u - i, t = v - j, k = j * N + i, q = (o, w) => Math.max(g[o], h[o]) * w; return q(k, (1 - s) * (1 - t)) + q(k + 1, s * (1 - t)) + q(k + N, (1 - s) * t) + q(k + N + 1, s * t); };
}
function stick(H, w, h, y0, a, r) { // one plaster bent over that front
  const g = group(), [sk, pad, hole] = [0, 1, 2].map(i => tapal().children[i].material), ca = Math.cos(a), sa = Math.sin(a), e = .03;
  const pt = (s, q, t) => { const u = s * ca - q * sa, x = r * Math.sin(u / r), y = y0 + s * sa + q * ca, nx = (H(x - e, y) - H(x + e, y)) / (2 * e), ny = (H(x, y - e) - H(x, y + e)) / (2 * e), l = 1 / Math.hypot(nx, ny, 1); return [x + nx * l * t, y + ny * l * t, H(x, y) + l * t]; };
  const mesh = (p, ix, m) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); o.setIndex(ix); o.computeVertexNormals(); g.add(new THREE.Mesh(o, m)); };
  const sheet = (W, D, t, round, nx, m) => { const p = [], ix = [], Q = [-1, -.94, -.5, 0, .5, .94, 1], n = Q.length, R = D / 2, x0 = W / 2 - R; for (let i = 0; i <= nx; i++) { const c = round ? Math.sin((i / nx - .5) * PI) : i / nx * 2 - 1, s = c * W / 2, k = round && Math.abs(s) > x0 ? Math.sqrt(Math.max(0, R * R - (Math.abs(s) - x0) ** 2)) : R; Q.forEach((q, j) => p.push(pt(s, q * k, i === 0 || i === nx || j === 0 || j === n - 1 ? -.02 : t))); } for (let i = 0; i < nx; i++) for (let j = 0; j < n - 1; j++) { const o = i * n + j; ix.push(o, o + n, o + 1, o + 1, o + n, o + n + 1); } mesh(p, ix, m); };
  sheet(w, h, .022, true, 22, sk); sheet(w * .3, h * .8, .034, false, 8, pad); const p = [], ix = []; for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { const o = p.length, s = k * w * (.22 + (i >> 1) * .07 + (i === 4 ? .035 : 0)), q = i === 4 ? 0 : h * (i % 2 ? .2 : -.2); for (let j = 0; j < 6; j++) p.push(pt(s + Math.cos(j * PI / 3) * h * .055, q + Math.sin(j * PI / 3) * h * .055, .026)); for (let j = 1; j < 5; j++) ix.push(o, o + j, o + j + 1); } mesh(p, ix, hole); return g;
}
const wornGeo = (sp, f) => { const H = frontOf(sp), g = group(); for (let i = 0; i < 3; i++) { const a = i % 2 ? .13 : -.13; g.add(stick(H, f ? .84 : .96, .22, .76 + i * .25, a, f ? .5 : .62), at(tapal(.64, .2, .05), 0, .68 + i * .25, -.812, 0, PI, a)); } return vcGeo(g); };

/* ---------- animation ---------- */
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), DOWN = V(0, -1, 0), v1 = V(0, 0, 0), v2 = V(0, 0, 0), v3 = V(0, 0, 0), v4 = V(0, 0, 0), sst = THREE.MathUtils.smoothstep, lp = THREE.MathUtils.lerp;
export function ik(ua, la, hd, S, H, pole) { // two-bone arm in the parent's space
  v1.copy(H).sub(S); let L = v1.length(); const mx = A1 + A2 - .004; v1.multiplyScalar(1 / (L || 1)); if (L > mx) L = mx; const k = (A1 * A1 - A2 * A2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, A1 * A1 - k * k)); v2.copy(pole).addScaledVector(v1, -pole.dot(v1)).normalize(); v3.copy(S).addScaledVector(v1, k).addScaledVector(v2, h); v4.copy(S).addScaledVector(v1, L);
  ua.position.copy(S); ua.quaternion.setFromUnitVectors(DOWN, v2.copy(v3).sub(S).normalize()); la.position.copy(v3); la.quaternion.setFromUnitVectors(DOWN, v2.copy(v4).sub(v3).normalize()); hd.position.copy(v4);
}
const SR = V(-SH.x, SH.y, 0), SL = V(SH.x, SH.y, 0), PR = V(-1, -1.1, -.5), PL = V(.75, -1, -.1), PRb = V(-.35, -.35, -1), PLb = V(.35, -.35, -1), PR2 = V(0, 0, 0), PL2 = V(0, 0, 0), hR = V(0, 0, 0), hL = V(0, 0, 0), wp = V(0, 0, 0);
/* a: {speed, dir (movement angle relative to facing, left positive), sprint, crouch, slide, air, climb, pitch, weapon, ads, reload 0..1, melee 0..1, heal 0..1, kick, dead} */
function animate(R, dt, t, a) {
  const b = R.bone, sm = R.sm, k = (n, x, r = 12) => sm[n] = (sm[n] ?? x) + (x - (sm[n] ?? x)) * (1 - Math.exp(-dt * r));
  const gun = a.weapon !== 'melee', run = k('run', a.air || a.slide || a.climb ? 0 : Math.min(1.35, a.speed / 14)), spr = k('spr', a.sprint ? 1 : 0, 10), cr = k('cr', a.crouch ? 1 : 0, 14), sl = k('sl', a.slide ? 1 : 0, 16), air = k('air', a.air ? 1 : 0, 14), cl = k('cl', a.climb ? 1 : 0, 18), ads = k('ads', a.ads ? 1 : 0, 14), dead = k('dead', a.dead ? 1 : 0, 7), fa = k('fa', a.fall ? 1 : 0, 7), ch = k('ch', a.chute ? 1 : 0, 7), ld = a.land || 0, trn = k('trn', Math.max(-1, Math.min(1, (a.turn || 0) * .16)) * run, 8), acc = k('acc', Math.max(-1, Math.min(1, (a.speed - (sm.v0 ?? a.speed)) / Math.max(dt, .004) / 90)), 9); sm.v0 = a.speed;
  let dir = a.speed > 1 ? a.dir : 0, rev = 1; if (Math.abs(dir) > 1.9) { dir -= Math.sign(dir) * PI; rev = -1; } const hy = k('hy', dir * .8 * Math.min(1, run), 10);
  R.ph += dt * a.speed * lp(.66, .56, spr) * rev; const p = R.ph, idle = Math.sin(t * 1.9 + R.v * 2) * .5 + .5, A = run * lp(.5, .82, spr) * (1 - cr * .35);
  // legs
  const T1 = [], K1 = []; for (let i = 0; i < 2; i++) {
    const q = p + i * PI, sn = Math.sin(q), cs = Math.cos(q); let th = -sn * A - .1 * run - .04, kn = .12 + run * .22 + Math.max(0, cs) * run * lp(1.05, 1.55, spr);
    th += cr * (i ? -1.18 : -.62); kn += cr * (i ? 1.55 : 1.35);
    th = lp(th, i ? -.95 : -.15, air); kn = lp(kn, i ? 1.35 : .75, air); th = lp(th, i ? -1.32 : -.72, sl); kn = lp(kn, i ? .2 : 2.05, sl); th = lp(th, i ? -1.5 : -.5, cl); kn = lp(kn, i ? 1.9 : .8, cl); th = lp(th, i ? -.15 : .1, dead); kn = lp(kn, i ? .5 : .25, dead); const fl = Math.sin(t * 7 + i * 2) * .07; th = lp(th, (i ? -.05 : .12) + fl, fa); kn = lp(kn, (i ? 1.0 : .6) + fl, fa); th = lp(th, (i ? -.55 : -.2) + fl * 1.4, ch); kn = lp(kn, (i ? .8 : .45) - fl, ch); if (ld) { th -= ld * .5; kn += ld * .95; } T1.push(th); K1.push(kn);
  }
  const hx = -.72 * sl + .16 * spr * run + 1.12 * fa - .12 * ch + acc * .13; const ext = [0, 1].map(i => L1 * Math.cos(T1[i] + hx) + L2 * Math.cos(T1[i] + K1[i] + hx)); let H = Math.max(...ext) + FT + .03; H = lp(H, .74, sl); H = lp(H, HIP - .25, Math.max(air, cl, fa, ch)); H += Math.abs(Math.cos(p)) * .17 * spr * run; H = k('H', H, 26);
  b.hips.position.y = lp(H, .42, dead); b.hips.position.z = 0; b.hips.rotation.set(hx, hy, Math.sin(p) * .05 * run + trn * .22);
  ['thR', 'thL'].forEach((n, i) => { b[n].rotation.set(T1[i], 0, (i ? 1 : -1) * (.06 + cr * .22 + sl * .12)); b[i ? 'knL' : 'knR'].rotation.x = K1[i]; });
  // torso
  const me = a.melee > 0 ? Math.sin(Math.min(1, a.melee * 1.25) * PI) : 0, sw = a.melee > 0 ? lp(1, -1, sst(a.melee, .18, .55)) * me : 0, bl = gun ? -.34 : 0;
  const lean = .06 + .16 * run * (1 - spr) * .4 + .2 * spr + .3 * cr + .62 * sl + .12 * air + .22 * ld + acc * .1 - .35 * fa - a.pitch * .45 * (1 - spr) * (1 - Math.max(fa, ch)); b.spine.position.set(0, .02, 0);
  b.spine.rotation.set(lean - hx * .55 + idle * .012, -hy * .9 + bl * (1 - spr) * (1 - sl * .5) + sw * .75 - Math.sin(p) * .16 * spr, 0);
  q1.copy(b.hips.quaternion).multiply(b.spine.quaternion).invert(); // from body space into the torso
  b.head.quaternion.setFromEuler(eu.set(-a.pitch * .85 + .1 * spr - (gun ? .02 : 0) + .1 * ads, a.dead ? .5 : 0, (gun ? .1 : 0) * (1 - spr) + ads * .1)); b.head.quaternion.premultiply(q3.copy(q1)); if (dead > .5) b.head.quaternion.set(.1, .2, .1, 1).normalize();
  // weapon placement in torso space
  const G = GUNS[a.weapon], rl = a.reload > 0 ? Math.sin(Math.min(1, a.reload) * PI) : 0, hl = a.heal > 0 ? Math.min(1, Math.sin(a.heal * PI) * 3) : 0, plt = a.healKind === 'plate', bob = Math.sin(p * 2) * .03 * run;
  let pit = -a.pitch, yaw = 0, rol = 0;
  if (gun) { wp.set(-.27, lp(1.02, 1.3, ads) + bob, lp(.52, .56, ads) - a.kick * .12); pit -= a.kick * .07; const u = Math.max(spr * (a.ads ? 0 : 1), cl); if (u > 0) { wp.lerp(v1.set(-.16 + Math.sin(p) * .1, .82 + Math.cos(p * 2) * .04, .5), u); pit = lp(pit, -.42, u); yaw = lp(0, 1.05 + Math.sin(p) * .12, u); } wp.y -= rl * .12 + hl * .25; pit -= rl * .25 - hl * .5; rol = rl * .45; yaw += rl * .25 + sl * .1; }
  else { wp.set(-.62 + Math.sin(p) * .06 * run, .72, .5 + idle * .02); pit = -.55; yaw = .25; if (spr) { const s1 = Math.sin(p) * spr; wp.lerp(v1.set(-.66, .5 + Math.abs(s1) * .2, .2 - s1 * .62), spr); pit = lp(pit, .35 + s1 * .35, spr); yaw = lp(yaw, .12, spr); } if (me) { wp.lerp(v1.set(-.35 + sw * -.5, 1.05, .95), me); pit = lp(pit, -a.pitch, me); yaw = lp(yaw, -sw * 1.15, me); rol = sw * .8; } wp.y += hl * -.1; }
  if (dead > .01) { wp.lerp(v1.set(-.7, .5, .5), dead); pit = lp(pit, .9, dead); }
  R.W.position.copy(wp); q2.setFromEuler(eu.set(pit, yaw, rol)); R.W.quaternion.copy(q1).multiply(q2); // aims true whatever the torso does
  const S = .84, loc = (o, x, y, z) => o.set(-x * S, y * S, -z * S).applyQuaternion(R.W.quaternion).add(R.W.position); // model is turned half way round
  if (gun) loc(hR, .02, -.2, .22); else loc(hR, 0, 0, 0);
  if (gun) { loc(hL, ...G.fore); if (rl) { loc(v1, 0, -.42, -.35); const c = a.reload; hL.lerp(c > .3 && c < .6 ? wp.set(.42, .35, .3) : v1, Math.min(1, rl * 1.6)); } } else { const s1 = Math.sin(p), rr2 = Math.min(1, run); hL.set(.86, -.16 + idle * .02, .14); hL.lerp(v1.set(.74, .28 + Math.abs(s1) * .12, .16 + s1 * .42), rr2); hL.lerp(v1.set(.66, .48 + Math.abs(s1) * .22, .16 + s1 * .64), spr); if (cr > .01) hL.lerp(v1.set(.62, .2, .5), cr * (1 - rr2)); hL.lerp(v1.set(.95, .55, -.25), me); }
  if (hl) hL.lerp(plt ? v1.set(.14, .72 + Math.min(2, R.n) * .25 + Math.sin(a.heal * 22) * .05 * sst(a.heal, .45, .6), .86 - sst(a.heal, .25, .55) * .2) : v1.set(.1, 1.66 + Math.sin(t * 9) * .03, .52), hl); if (cl > .02) { hL.lerp(v1.set(.42, 1.75, .75), cl); hR.lerp(v1.set(-.42, 1.75, .75), cl); } if (sl > .02 && !gun) hL.lerp(v1.set(1.15, .3, -.4), sl); if (air > .02 && !gun) hL.lerp(v1.set(1.05, 1.15, .2), air * .8); if (dead > .01) hL.lerp(v1.set(1.1, .7, .2), dead); if (fa > .01) { const w = Math.sin(t * 8) * .06; hL.lerp(v1.set(1.45, 1.75 + w, .3), fa); hR.lerp(v1.set(-1.45, 1.75 - w, .3), fa); } if (ch > .01) { hL.lerp(v1.set(.6, 2.55, .12), ch); hR.lerp(v1.set(-.6, 2.55, .12), ch); }
  k('hLx', hL.x, 30); k('hLy', hL.y, 30); k('hLz', hL.z, 30); if (!gun || rl || hl || cl > .02) hL.set(sm.hLx, sm.hLy, sm.hLz);
  const bk = gun ? 0 : Math.min(1, run) * (1 - me) * (1 - fa) * (1 - ch); PR2.copy(PR).lerp(PRb, bk); PL2.copy(PL).lerp(PLb, bk); ik(b.uaR, b.laR, b.hdR, SR, hR, PR2); ik(b.uaL, b.laL, b.hdL, SL, hL, PL2);
  b.hdR.quaternion.copy(R.W.quaternion).multiply(q2.setFromEuler(eu.set(gun ? .3 : 0, 0, gun ? -1.3 : -.4))); if (gun && !rl && !hl) b.hdL.quaternion.copy(R.W.quaternion).multiply(q2.setFromEuler(eu.set(0, PI, .5))); else b.hdL.quaternion.copy(b.laL.quaternion).multiply(q2.setFromEuler(eu.set(PI / 2, 0, 0)));
  R.plate.visible = !!(hl && plt); if (R.plate.visible) { R.plate.position.copy(hL); R.plate.position.x -= .1; R.plate.position.z -= .17; R.plate.rotation.z = R.n % 2 ? .13 : -.13; } // between the palm and the chest
  const mz = G ? G.muzzle : [0, 0, 0]; R.flash.position.set(-mz[0] * S, mz[1] * S, -mz[2] * S + .3); R.flash.visible = a.flash > 0; if (R.flash.visible) { const z = rnd(.8, 1.25); R.flash.scale.set(z, z, z); R.flash.children[0].rotation.z = rnd(6); }
  b.hips.rotation.x += -1.42 * dead; b.hips.position.z -= dead * .8;
}
let fm; export function flashMat() { return fm ||= Object.assign(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, color: new THREE.Color(5, 3.4, 1.6), map: T.tex(T.canvas(128, 128, g => { g.translate(64, 64); for (let i = 0; i < 7; i++) { g.rotate(PI * 2 / 7); const q = g.createLinearGradient(0, 0, 0, 60); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-9, 0); g.lineTo(0, 62 - (i % 2) * 24); g.lineTo(9, 0); g.fill(); } })) }), { userData: { noCast: true, ghost: true } }); }


/* ---------- first-person arms and weapons ---------- */
export function viewModel() {
  common(); const g = group(), skin = skinMat('#b87c50'), glove = new THREE.MeshStandardMaterial({ color: '#2c3a34', roughness: .9, normalMap: weave() }), W = group(), models = {}; g.add(W);
  const mkHand = () => { const hd = group(); hd.add(at(box(.24, .26, .34, glove, .09), 0, 0, 0)); for (let i = 0; i < 4; i++) { const z = -.125 + i * .083, p = [V(.09, .05, z), V(.115, .16, z), V(.02, .235, z), V(-.1, .19, z)]; hd.add(limb(p[0], p[1], .05, .047, glove, 12), limb(p[1], p[2], .047, .043, skin, 12), limb(p[2], p[3], .043, .038, skin, 12)); const n = ball(.028, mats.nail ||= plain('#e2ab8c', .3), 10); n.scale.set(1, .4, 1); hd.add(at(n, -.1, .225, z)); } hd.add(limb(V(.02, -.04, -.14), V(-.09, .06, -.24), .056, .05, glove, 12), limb(V(-.09, .06, -.24), V(-.13, .16, -.27), .046, .038, skin, 12)); return bake(hd); };
  const mkArm = () => { const a = group(); a.add(limb(V(0, -.2, 0), V(0, -.55, 0), .105, .15, skin, 22), limb(V(0, -.55, 0), V(0, -2.1, 0), .15, .23, skin, 22), at(cyl(.12, .115, .22, glove, 22), 0, -.16, 0)); [[.33, mats.pink], [.37, mats.yellow], [.41, mats.green]].forEach(([y, c]) => a.add(at(torus(.122, .014, c, 28, 2 * PI, 8), 0, -y, 0, PI / 2))); return bake(a); };
  const hR2 = mkHand(), hL2 = mkHand(), aR = mkArm(), aL = mkArm(); g.add(hR2, hL2, aR, aL);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(.95, .95), flashMat()); fl.visible = false; fl.userData.ghost = true; W.add(fl); let cur = '';
  const im = vcMat(.06), item = Object.fromEntries([['plate', tapal(.82, .28, .05), 0], ['candy', candy(), .45], ['lini', lini(), .75]].map(([k, o, y]) => { const q = new THREE.Mesh(vcGeo(o).translate(0, -y, 0), im); q.scale.setScalar(k === 'plate' ? 1 : .38); q.visible = false; g.add(q); return [k, q]; })); // what the left hand holds while healing
  const set = w => { if (cur === w) return; if (models[cur]) models[cur].visible = false; cur = w; if (!models[w]) { models[w] = bake(group(0, 0, 0, 0, MODEL[w]())); models[w].traverse(o => { if (o.isMesh) o.castShadow = false; }); W.add(models[w]); } models[w].visible = true; };
  const st = { bob: 0, sx: 0, sy: 0, spr: 0, ads: 0, air: 0 }, H = V(0, 0, 0), E = V(0, 0, 0);
  const place = (hd, ar, e) => { hd.position.copy(H); ar.position.copy(H); ar.quaternion.setFromUnitVectors(DOWN, v1.copy(e).sub(H).normalize()); };
  return { g, fl, set, sway(x, y) { st.sx += x * .0009; st.sy += y * .0009; }, update(dt, t, a) {
    set(a.weapon); const gun = a.weapon !== 'melee', G = GUNS[a.weapon], ez = 1 - Math.exp(-dt * 12); st.ads += ((a.ads ? 1 : 0) - st.ads) * ez; st.spr += ((a.sprint ? 1 : 0) - st.spr) * ez; st.air += ((a.air ? 1 : 0) - st.air) * ez; st.sx *= Math.exp(-dt * 9); st.sy *= Math.exp(-dt * 9); const run = Math.min(1.2, a.speed / 14) * (a.air ? 0 : 1); st.bob += dt * a.speed * .6;
    const bx = Math.cos(st.bob) * .05 * run, by = Math.abs(Math.sin(st.bob)) * .08 * run, m = 1 - st.ads, r = a.reload > 0 ? Math.sin(a.reload * PI) : 0, hl = a.heal > 0 ? Math.min(1, Math.sin(a.heal * PI) * 3) : 0, por = innerWidth < innerHeight ? .24 : 0, id = Math.sin(t * 1.6) * .008;
    if (gun) { W.position.set((G.vm[0] - por) * m - st.sx * m + bx * m, G.vm[1] * m - G.sight * st.ads + id * m - by * .5 * m + st.sy * m - r * .35 - hl * .5 + st.air * .06, G.vm[2] * m - 1.15 * st.ads + a.kick * .13 - st.spr * .1); W.rotation.set(a.kick * .045 * m - st.spr * .28 + r * .5, .055 * m + st.spr * .55 + st.sx * .6, st.spr * .15 - r * .5 + .02 * m + (a.slide ? .25 : 0)); }
    else { const me = a.melee > 0 ? Math.sin(Math.min(1, a.melee * 1.25) * PI) : 0, sw = a.melee > 0 ? lp(1, -1, sst(a.melee, .15, .5)) : 0; const sp = st.spr * (1 - me), s1 = Math.sin(st.bob); W.position.set(.72 - por + bx - me * .3 * (1 - sw), -.72 - by + id + me * .3 - sp * (.2 - s1 * .16), -1.25 - me * .75 + sp * s1 * .28); W.rotation.set(.35 - me * .3 + sp * (.35 + s1 * .2), .3 - me * sw * 1.1 + sp * .25, me * sw * .5); }
    const wl = (x, y, z) => H.set(x, y, z).applyEuler(W.rotation).add(W.position);
    if (gun) wl(.03, -.25, .28); else wl(0, 0, .05); place(hR2, aR, E.set(1.15 - por, -1.75, .1)); hR2.quaternion.copy(W.quaternion).multiply(q2.setFromEuler(eu.set(gun ? -.3 : 0, 0, gun ? PI / 2 + 1.35 : .5)));
    if (gun) { wl(...G.fore); if (r) { const c = a.reload; H.lerp(c > .3 && c < .6 ? v4.set(-.3, -1.5, -.9) : v4.copy(W.position).add(v2.set(-.05, -.6, -.2)), Math.min(1, r * 1.5)); } } else H.set(-.8 - bx, -1.75 + st.spr * (.5 + Math.max(0, Math.sin(st.bob)) * .42) - by, -1.05 - st.spr * Math.sin(st.bob) * .3); /* left hand is empty: out of view, or swinging in a sprint */ const pt = a.healKind === 'plate', on = pt ? sst(a.heal, .3, .55) : 0, rub = Math.sin(a.heal * (pt ? 26 : 34)); if (hl) H.lerp(pt ? v4.set(-.2 + on * .14, -.42 - on * .16 + rub * .025 * on, -.98 + on * .2) : a.healKind === 'lini' ? v4.set(-.16 + rub * .05, -.46, -.95) : v4.set(-.12, -.44 + rub * .035, -.92), hl);
    for (const k in item) { const q = item[k]; if (q.visible = hl > 0 && a.healKind === k) { q.position.copy(H).add(v4.set(.06, pt ? .17 : .27, pt ? -.12 : -.04)); q.rotation.set(pt ? -.25 - on * .5 : .1, pt ? 0 : .5, pt ? -.16 : .12); } } place(hL2, aL, E.set(-.5 + por * .5, -1.95, -.9)); hL2.quaternion.copy(W.quaternion).multiply(q2.setFromEuler(eu.set(0, .15, .15)));
    if (G) fl.position.set(G.muzzle[0], G.muzzle[1], G.muzzle[2] - .12); fl.visible = a.flash > 0; if (fl.visible) fl.rotation.z = rnd(6);
  } };
}
