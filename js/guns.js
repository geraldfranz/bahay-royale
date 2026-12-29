// Household arsenal and floor loot. Muzzles point to -z; the grip is the origin.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';
import { V, group, box, at, cyl, ball, lathe, torus, tube, limb } from './kit.js';
import { mats } from './sala.js';
import { staplerGun } from './figures.js';

const PI = Math.PI, m = mats;
export const GUNS = {
  rifle: { name: 'Stapler-47', ammo: 'Staples', auto: 1, cd: .105, dmg: 17, mag: 30, reload: 2, spread: .013, ads: .0032, kick: .8, range: 110, pellets: 1, fore: [-.02, -.11, -.95], muzzle: [0, .16, -2.05], sight: .66, vm: [.66, -.74, -1.95], color: '#ff5a4a', best: 48, fall: 110 },
  smg: { name: 'Tack-9', ammo: 'Thumbtacks', auto: 1, cd: .068, dmg: 11.5, mag: 32, reload: 1.6, spread: .024, ads: .011, kick: .5, range: 70, pellets: 1, fore: [-.02, -.16, -.62], muzzle: [0, .12, -1.25], sight: .46, vm: [.6, -.66, -1.6], color: '#3fd0c8', best: 24, fall: 55 },
  shotgun: { name: 'Boga-12', ammo: 'Munggo', auto: 0, cd: .82, dmg: 12.5, mag: 6, reload: 2.5, spread: .06, ads: .045, kick: 2.2, range: 34, pellets: 9, fore: [-.02, -.14, -1.15], muzzle: [0, .14, -2.3], sight: .5, vm: [.62, -.72, -1.75], color: '#ff9a2e', best: 13, fall: 26 },
  sniper: { name: 'Sumpit-1', ammo: 'Darts', auto: 0, cd: 1.35, dmg: 88, mag: 5, reload: 2.7, spread: .05, ads: .0004, kick: 2, range: 240, pellets: 1, fore: [-.02, -.12, -1.0], muzzle: [0, .14, -2.9], sight: .42, vm: [.62, -.7, -1.8], color: '#b98cff', best: 90, fall: 400, scope: 1 }
};
export const AMMO_CAP = { rifle: 180, smg: 192, shotgun: 36, sniper: 25 }, AMMO_BOX = { rifle: 60, smg: 64, shotgun: 12, sniper: 10 };

/* one shared material for everything untextured: colour, roughness and metalness live on the vertices */
export const vcMat = (rim = 0) => { const q = new THREE.MeshStandardMaterial({ vertexColors: true }); q.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rm;varying vec2 vRM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM=rm;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRM.y;').replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*${rim.toFixed(2)}*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2);\n#include <opaque_fragment>`); }; q.customProgramCacheKey = () => 'vc' + rim; return q; };
export function vcPart(o, inv) { // mesh -> plain geometry with vertex colours
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(M); g.clearGroups();
  if (M.determinant() < 0) for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k], z = a.itemSize, t = a.array; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < z; j++) { const u = t[(i + 1) * z + j]; t[(i + 1) * z + j] = t[(i + 2) * z + j]; t[(i + 2) * z + j] = u; } }
  const n = g.attributes.position.count, c = new Float32Array(n * 3), r = new Float32Array(n * 2), q = o.material; for (let i = 0; i < n; i++) { c.set([q.color.r, q.color.g, q.color.b], i * 3); r.set([q.roughness ?? .6, q.metalness ?? 0], i * 2); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('rm', new THREE.BufferAttribute(r, 2)); return g;
}
const FLAT = { pine: '#e3bd84', oak: '#b98149', narra: '#7a3a1c', straw: '#dcb45c', dark: '#4a2b1a' }; // textured woods become one plain colour on small models
const flat = q => { for (const k in FLAT) if (m[k] === q) return new THREE.MeshStandardMaterial({ color: FLAT[k], roughness: .7 }); };
export function vcGeo(root) { root.traverse(o => { if (o.isMesh && o.material.map) o.material = flat(o.material) || o.material; }); root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), l = []; root.traverse(o => { if (o.isMesh && !o.material.map && !(o.material.opacity < .2)) { const g = vcPart(o, inv); g.deleteAttribute('uv'); l.push(g); } }); return mergeVertices(mergeGeometries(l)); }

function smg() {
  const g = group(); g.add(at(box(.22, .24, 1.05, m.teal, .06), 0, .1, -.2), at(box(.1, .05, .95, m.chrome, .015), 0, .245, -.2), at(cyl(.085, .085, .42, m.black, 20), 0, .12, -.88, PI / 2), at(cyl(.11, .11, .14, m.yellow, 20), 0, .12, -1.12, PI / 2), at(cyl(.05, .05, .1, m.steel, 14), 0, .12, -1.2, PI / 2), at(box(.24, .1, .2, m.black, .03), 0, .06, .3));
  const d = group(0, -.24, -.34); d.add(at(cyl(.31, .31, .17, m.white, 30), 0, 0, 0, 0, 0, PI / 2)); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI, c = [m.red, m.yellow, m.blue, m.green, m.pink, m.orange, m.teal][i]; for (const s of [-1, 1]) d.add(at(cyl(.062, .062, .05, c, 12), s * .1, Math.sin(a) * .2, Math.cos(a) * .2, 0, 0, PI / 2)); } g.add(d);
  g.add(at(box(.15, .44, .21, m.pink, .05), 0, -.22, .24, -.3), at(box(.13, .3, .13, m.black, .04), 0, -.16, -.66), tube([[.06, .12, .34], [.06, .14, 1.0], [.06, -.12, 1.08], [-.06, -.12, 1.08], [-.06, .14, 1.0], [-.06, .12, .34]], .024, m.chrome, 40));
  g.add(at(torus(.1, .016, m.chrome, 28, 2 * PI, 8), 0, .46, .12), at(cyl(.014, .014, .12, m.chrome, 8), 0, .31, .12), at(cyl(.012, .014, .2, m.red, 8), 0, .34, -.62)); return g;
}
function boga() {
  const g = group(), p = m.orange; g.add(at(cyl(.115, .115, 1.7, p, 24), 0, .14, -1.42, PI / 2), at(cyl(.15, .15, .2, p, 24), 0, .14, -.62, PI / 2), at(cyl(.2, .2, .95, p, 26), 0, .1, -.12, PI / 2), at(cyl(.23, .23, .14, p, 26), 0, .1, .36, PI / 2), at(cyl(.14, .14, .16, p, 24), 0, .14, -2.22, PI / 2));
  for (const z of [-.5, .1, -1.95]) g.add(at(cyl(z < -1 ? .125 : .212, z < -1 ? .125 : .212, .11, m.black, 24), 0, z < -1 ? .14 : .1, z, PI / 2));
  g.add(at(cyl(.17, .17, .5, m.straw, 20), 0, .1, -1.15, PI / 2), at(cyl(.03, .03, .9, m.steel, 10), 0, -.03, -1.0, PI / 2), at(box(.14, .44, .22, m.pine, .05), 0, -.24, .24, -.3), at(box(.14, .26, .82, m.pine, .06), 0, .02, .8, .1), at(box(.16, .3, .08, m.rubber, .03), 0, -.02, 1.22, .1), at(box(.07, .1, .07, m.red, .02), 0, .33, .12), at(ball(.03, m.red, 10), 0, .3, -2.2)); return g;
}
function sumpit() {
  const g = group(); g.add(at(cyl(.07, .075, 2.6, m.pine, 20), 0, .14, -1.55, PI / 2)); for (const z of [-.5, -1.2, -1.9, -2.6]) g.add(at(torus(.075, .018, m.oak, 20, 2 * PI, 6), 0, .14, z)); g.add(at(cyl(.09, .09, .1, m.red, 18), 0, .14, -2.84, PI / 2), at(box(.17, .2, .85, m.dark, .05), 0, .08, -.05), at(box(.13, .44, .2, m.dark, .05), 0, -.22, .24, -.3));
  g.add(at(cyl(.1, .1, .95, m.yellow, 6), 0, .06, .82, PI / 2 + .06), at(cyl(.105, .105, .1, m.steel, 14), 0, .03, 1.24, PI / 2), at(cyl(.1, .1, .12, m.pink, 14), 0, .025, 1.34, PI / 2), at(box(.08, .24, .28, m.steel, .03), 0, -.12, -.4));
  g.add(at(cyl(.1, .1, .75, m.black, 20), 0, .42, -.12, PI / 2), at(cyl(.135, .1, .16, m.black, 20), 0, .42, -.55, -PI / 2), at(cyl(.12, .12, .14, m.black, 20), 0, .42, .3, PI / 2), at(cyl(.115, .115, .02, m.blue, 20), 0, .42, -.635, PI / 2), at(box(.06, .14, .1, m.steel, .02), 0, .28, .08), at(box(.06, .14, .1, m.steel, .02), 0, .28, -.32), at(cyl(.018, .018, .22, m.steel, 8), .15, .18, .15, 0, 0, PI / 2), at(ball(.035, m.black, 10), .26, .18, .15)); for (const s of [-1, 1]) g.add(limb(V(0, .06, -1.75), V(s * .22, -.42, -1.7), .018, .018, m.chrome, 6)); return g;
}
export function toothpick() { const g = group(); g.add(at(cyl(.085, .085, 1.9, m.pine, 14), 0, 0, -.65, PI / 2), at(cyl(.085, .01, .95, m.pine, 14), 0, 0, -2.07, -PI / 2), at(cyl(.085, .03, .2, m.pine, 14), 0, 0, .4, PI / 2)); for (let i = 0; i < 6; i++) g.add(at(torus(.092, .03, [m.red, m.pink][i % 2], 16, 2 * PI, 6), 0, 0, -.18 + i * .07)); return g; }
export const MODEL = { rifle: () => { const g = staplerGun(m.red); return g; }, smg, shotgun: boga, sniper: sumpit, melee: toothpick };

export const LOOT = { ammo: { r: 1 }, candy: { name: 'Candy', color: '#ff8fc0' }, lini: { name: 'Liniment', color: '#58e08a' }, plate: { name: 'Tapal', color: '#4aa8ff' }, smoke: { name: 'Pulbos bomb', color: '#fff3e0' } };
// tapal: a sticky plaster. One kind, worn up to three at a time
export const tapal = (w = 1.5, h = .5, d = .1) => { const g = group(), s = m.tapal ||= new THREE.MeshStandardMaterial({ color: '#de9a63', roughness: .75 }), p = m.tapal2 ||= new THREE.MeshStandardMaterial({ color: '#fbe9d2', roughness: .9 }), o = m.tapal3 ||= new THREE.MeshStandardMaterial({ color: '#9a5a33', roughness: .9 }), q = new THREE.Shape(), r = h * .46, x = w / 2 - r;
  q.absarc(x, 0, r, -PI / 2, PI / 2); q.absarc(-x, 0, r, PI / 2, PI * 1.5); q.closePath(); const e = Math.min(d * .3, h * .04), b = new THREE.Mesh(new THREE.ExtrudeGeometry(q, { depth: d - e * 2, curveSegments: 8, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 2 }).translate(0, 0, e - d / 2), s);
  g.add(b, at(box(w * .3, h * .82, d * 1.3, p, Math.min(.03, d * .3)), 0, 0, 0)); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) g.add(at(cyl(h * .05, h * .05, d * 1.08, o, 8), k * w * (.22 + (i >> 1) * .07 + (i === 4 ? .035 : 0)), i === 4 ? 0 : h * (i % 2 ? .2 : -.2), 0, PI / 2)); return g; };
export const powder = () => { const g = group(); g.add(lathe([[0, 0], [.36, 0], [.43, .03], [.46, .1], [.46, .2], [.44, .5], [.43, .62], [.44, .74], [.46, 1.04], [.45, 1.13], [.41, 1.21], [.34, 1.26], [.3, 1.28], [0, 1.28]], m.white, 28), lathe([[0, 1.27], [.33, 1.27], [.34, 1.29], [.34, 1.5], [.31, 1.55], [.24, 1.58], [0, 1.6]], m.pink, 24), lathe([[.455, .27], [.468, .28], [.445, .62], [.468, .96], [.455, .97]], m.pink, 28));
  for (const a of [0, PI]) { const f = group(0, .62, 0, a); for (let i = 0; i < 5; i++) { const k = i / 5 * 2 * PI, q = ball(.1, m.white, 10); q.scale.z = .5; f.add(at(q, Math.cos(k) * .125, Math.sin(k) * .125, .43)); } const c = ball(.065, m.yellow, 10); f.add(at(c, 0, 0, .46)); g.add(f); } return g; }; // baby powder: white bottle, pink band and cap, a flower on both sides
export const candy = () => { const c = group(); c.add(at(ball(.42, m.pink, 18), 0, .45, 0)); for (const s of [-1, 1]) c.add(at(cyl(.36, .06, .42, m.yellow, 10), s * .62, .45, 0, 0, 0, -s * PI / 2)); c.add(at(torus(.41, .05, m.white, 24, 2 * PI, 6), 0, .45, 0, 0, .6), at(torus(.41, .05, m.white, 24, 2 * PI, 6), 0, .45, 0, 0, -.6)); return c; };
export const lini = () => { const l = group(); l.add(at(lathe([[0, 0], [.36, 0], [.41, .03], [.42, .1], [.42, .94], [.4, 1.03], [.25, 1.19], [.2, 1.27], [.2, 1.38], [0, 1.38]], m.green, 24), 0, 0, 0), at(cyl(.24, .24, .3, m.white, 20), 0, 1.5, 0), at(cyl(.43, .43, .55, m.white, 24), 0, .52, 0), at(box(.3, .09, .04, m.red, .01), 0, .52, .43), at(box(.09, .3, .04, m.red, .01), 0, .52, .43)); return l; };
export function lootGeos() {
  const G = {}; for (const k of ['rifle', 'smg', 'shotgun', 'sniper']) { const h = group(); h.add(MODEL[k]()); h.scale.setScalar(1.15); G[k] = vcGeo(group(0, 0, 0, 0, h)); const c = new THREE.MeshStandardMaterial({ color: GUNS[k].color, roughness: .5 }), a = group(); a.add(at(box(1.3, .8, .9, c, .08), 0, .4, 0), at(box(1.34, .16, .94, m.white, .04), 0, .5, 0));
    for (let i = 0; i < 4; i++) { const x = -.42 + i * .28; a.add(k === 'rifle' ? at(box(.2, .1, .5, m.chrome, .02), x, .85, 0) : k === 'smg' ? at(cyl(.12, .12, .1, [m.red, m.yellow, m.blue, m.green][i], 14), x, .87, 0) : k === 'shotgun' ? at(ball(.12, m.green, 12), x, .86, (i % 2 - .5) * .2) : at(cyl(.02, .05, .7, m.pine, 8), x, .88, 0, PI / 2)); } G['ammo:' + k] = vcGeo(a); }
  G.candy = vcGeo(candy()); G.lini = vcGeo(lini());
  const pl = group(), ta = () => { const g = tapal(1.75, .62, .2); g.add(at(box(1.95, .8, .1, m.white, .04), 0, 0, 0)); return g; }; pl.add(at(ta(), 0, .72, 0, 0, 0, .7), at(ta(), 0, .72, 0, 0, PI / 2, .7)); G.plate = vcGeo(pl); /* two on their white paper, crossed, so one always faces you */ G.smoke = vcGeo(powder()); return G;
}
export const pinGeos = () => { const mk = (...k) => vcGeo(group(0, 0, 0, 0, ...k)); return {
  rifle: mk(at(box(.5, .05, .05, m.chrome), 0, 0, 0), at(box(.05, .05, .4, m.chrome), .225, 0, -.2), at(box(.05, .05, .4, m.chrome), -.225, 0, -.2)),
  smg: mk(at(cyl(.17, .17, .05, m.yellow, 12), 0, 0, .02, PI / 2), at(cyl(.02, .02, .3, m.chrome, 6), 0, 0, -.12, PI / 2)), shotgun: mk(ball(.1, m.green, 8)), sniper: mk(at(cyl(.03, .01, 1.1, m.pine, 6), 0, 0, .3, -PI / 2), at(cyl(.11, .02, .3, m.red, 8), 0, 0, .8, PI / 2)) }; };
