// Parachutes from around the house: a vendor's umbrella, a sando bag, a banana leaf, a banig, a kulambo, a salakot and fiesta banderitas.
// The origin is where the hands hold on. Everything is built once and shared: one canopy and one set of cords per look.
import * as THREE from 'three';
import * as T from './textures.js';
import { V, group, at, ball, torus, tube, rnd } from './kit.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, HAND = .6, luck = Math.random; // the page's own dice: drawing never touches the dice the rules use
const M = (c, r = .7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), WOOD = M('#9a6232', .6), STEEL = M('#4a4f55', .4, .5), ABACA = M('#b8965a', .9), GOLD = M('#e0aa45', .3, .7), WHITE = M('#cfc7b4', .85);
const cloth = (cv, o = {}) => { const map = T.tex(cv); return new THREE.MeshStandardMaterial({ map, color: '#a2a2a2', side: 2, roughness: .85, emissive: '#fff', emissiveMap: map, emissiveIntensity: .2, ...o }); }; // the glow stands in for daylight coming through
const rod = (a, b, r, m, r2 = r, n = 6) => { a = V(...a); b = V(...b); const d = b.clone().sub(a), q = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, d.length(), n), m); q.position.copy(a).addScaledVector(d, .5); q.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return q; };
const cord = (e, p, m = ABACA, r = .055) => rod([e * HAND, 0, 0], p, r, m, r, 5), knots = (g, m = ABACA) => { for (const e of [-1, 1]) g.add(at(torus(.16, .06, m, 12, 2 * PI, 5), e * HAND, -.04, 0, 0, PI / 2)); return g; };
function sheet(nu, nv, f, uv = (u, v) => [u, v]) { // a grid bent into any shape
  const p = [], t = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); t.push(...uv(i / nu, j / nv)); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function join(list) { let n = 0; const p = [], q = [], t = [], ix = []; for (const g of list) { p.push(...g.attributes.position.array); q.push(...g.attributes.normal.array); t.push(...g.attributes.uv.array); for (const i of g.index.array) ix.push(i + n); n += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); return g; }

/* ---------- 1. the street vendor's umbrella ---------- */
const UR = 4.3, UT = 5.9, UH = 2.2, UA = 1.25, spoke = (a, v, d = 0) => { const q = v * UA; return [cos(a) * (UR * sin(q) / sin(UA) - d * v), UT - UH * (1 - cos(q)) / (1 - cos(UA)) - d, sin(a) * (UR * sin(q) / sin(UA) - d * v)]; };
const PANELS = [['#e3262e', '#ff8a1f', '#ffd21f', '#21a453', '#23b5d3', '#1f5fd6', '#7b3fb5', '#ff5fa2'], ['#e3262e', '#ffd21f', '#1f5fd6', '#21a453'], ['#ff4f98', '#fff1d6', '#16aaa4', '#ffd21f'], ['#e3262e', '#fff3e0'], ['#1f5fd6', '#ffd21f'], ['#21a453', '#ff8a1f', '#fff1d6', '#7b3fb5'], ['#7b3fb5', '#ff5fa2', '#ffb21f', '#23b5d3']];
let umbG;
function umbrellaTop() {
  if (umbG) return umbG; const l = []; for (let i = 0; i < 8; i++) {
    const a = i * PI / 4 + PI / 8, b = a + PI / 4, P = (u, v) => { const p = spoke(a, v), q = spoke(b, v), s = sin(u * PI), k = 1 - .05 * s * v ** 5; return [(p[0] + (q[0] - p[0]) * u) * k, p[1] + s * v * .2, (p[2] + (q[2] - p[2]) * u) * k]; };
    l.push(sheet(8, 8, P, (u, v) => [(i + .01 + u * .98) / 8, 1 - v * .8]), sheet(24, 2, (u, v) => { const p = P(u, 1), h = .3 + .5 * Math.sqrt(1 - (2 * (u * 2 % 1) - 1) ** 2), k = 1 + .02 * v; return [p[0] * k, p[1] - h * v, p[2] * k]; }, (u, v) => [(i + .01 + u * .98) / 8, .2 - v * .2]));
  } return umbG = join(l);
}
const umbrellaCloth = c => cloth(T.canvas(1024, 256, g => { for (let i = 0; i < 8; i++) { g.fillStyle = c[i % c.length]; g.fillRect(i * 128, 0, 128, 205); g.fillStyle = c[(i + 1) % c.length]; g.fillRect(i * 128, 205, 128, 51); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(i * 128, 0, 3, 256); g.fillRect(i * 128 + 125, 0, 3, 256); } g.fillStyle = '#fff8e8'; g.fillRect(0, 198, 1024, 9); g.fillRect(0, 243, 1024, 13); }), { roughness: .6 });
function umbrellaFrame(low = -.2) {
  const g = group(), hub = 3.7; g.add(rod([0, low, 0], [0, UT + .3, 0], .13, WOOD, .11, 8), at(ball(.2, WOOD, 8), 0, UT + .35, 0), rod([0, hub - .2, 0], [0, hub + .25, 0], .24, STEEL, .24, 8));
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, p = [.03, .35, .68, 1].map(v => spoke(a, v, .07)); for (let k = 0; k < 3; k++) g.add(rod(p[k], p[k + 1], .06, STEEL, .06, 5)); g.add(rod([cos(a) * .2, hub, sin(a) * .2], spoke(a, .58, .1), .05, STEEL, .05, 5), at(ball(.1, GOLD, 5), ...spoke(a, 1.01, .02))); } return g;
}
// For things other than people: the whole umbrella as ordinary meshes, its pole ending at y = low.
export const vendorUmbrella = (set = 0, low = 0) => { const g = umbrellaFrame(low); g.add(new THREE.Mesh(umbrellaTop(), umbrellaCloth(PANELS[set]))); return g; };
const umbrella = c => ({ geo: umbrellaTop, mat: () => umbrellaCloth(c), lines() { const g = umbrellaFrame(); g.add(rod([-1.05, 0, 0], [1.05, 0, 0], .1, WOOD, .1, 8)); for (const r of [-.35, .35]) g.add(at(torus(.15, .045, ABACA, 10, 2 * PI, 5), 0, 0, 0, 0, PI / 2 + r)); return g; } });

/* ---------- 2. the sando bag ---------- */
function bagTop() {
  const pr = []; for (let k = 0; k <= 16; k++) { const u = k / 16, a = u * PI * .5; pr.push(new THREE.Vector2(Math.max(.001, sin(a) ** .8 * 3.1 - (u > .9 ? (u - .9) * 3 : 0)), 3.6 * cos(a) - (u > .85 ? (u - .85) * 3 : 0))); }
  const d = new THREE.LatheGeometry(pr, 48), P = d.attributes.position; for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k), an = Math.atan2(z, x), q = 1 + sin(an * 9) * .035 + sin(an * 5 + y) * .03; P.setXYZ(k, x * q, y + 3.3 + sin(an * 7) * .06, z * q * .82); } d.computeVertexNormals();
  const l = [d]; for (const e of [-1, 1]) for (const q of [-1, 1]) l.push(tube([[e * HAND, -.1, 0], [e * 1.0, 1.1, q * .3], [e * 2.1, 2.3, q * .9], [e * 2.75, 3.1, q * .7]], .07, null, 14).geometry); return join(l);
}
const bag = (c, s) => ({ geo: bagTop, mat: () => new THREE.MeshStandardMaterial({ color: c, map: T.tex(T.canvas(512, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 256); if (s) { g.fillStyle = s; for (let k = 0; k < 16; k += 2) g.fillRect(k * 32, 0, 20, 256); } })), roughness: .32, side: 2, transparent: true, opacity: .93, forceSinglePass: true, emissive: c, emissiveIntensity: .12 }) });

/* ---------- 3. the banana leaf ---------- */
const TEAR = [[-.78, .3, 1], [-.52, .62, -1], [-.4, .45, 1], [-.12, .75, 1], [-.05, .4, -1], [.17, .66, -1], [.3, .5, 1], [.47, .72, -1], [.6, .62, 1], [.76, .4, -1]];
const leafY = s => 5.3 - 1.9 * s * s, leafW = s => 2.55 * Math.max(0, sin(PI * ((s + 1) / 2) ** .8)) ** .5;
function leafAt(s, t) { let k = 1, d = 0; TEAR.forEach(([q, h, e], i) => { if (e * t > 0) { k = Math.min(k, 1 - h * Math.max(0, 1 - abs(s - q) / .045)); d += sin(i * 2.3) * Math.max(0, 1 - abs(s - q - .09) / .11); } }); const w = leafW(s) * k, y = leafY(s); return [s * 5.4, y - (abs(t) ** 1.5 * 1.25 + abs(t) * d * .45) * w / 2.55 + .05 * abs(t) * sin(s * 40) + t * w * .24, t * w]; }
const leafTop = () => sheet(120, 8, (u, v) => leafAt(u * 2 - 1, v * 2 - 1));
const leafMat = (a, b, vein, old) => () => cloth(T.canvas(1024, 512, g => {
  const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, a); q.addColorStop(.42, b); q.addColorStop(.58, b); q.addColorStop(1, a); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); g.lineWidth = 3; for (let x = -60; x < 1090; x += 13) for (const e of [-1, 1]) { g.strokeStyle = (x / 13 | 0) % 3 ? 'rgba(10,50,15,.28)' : vein; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + 26, 256 + e * 60, x + 34, 256 + e * 256); g.stroke(); }
  g.fillStyle = old; for (let i = 0; i < 26; i++) { const x = rnd(1024), e = i % 2 * 512; g.beginPath(); g.ellipse(x, e, rnd(8, 30), rnd(6, 22), 0, 0, 7); g.fill(); } g.fillStyle = '#d9e48a'; g.fillRect(0, 246, 1024, 20);
}), { roughness: .5, emissiveIntensity: .26 });
const RIB = M('#c5d670', .5), leaf = (...c) => ({ geo: leafTop, mat: leafMat(...c), lines() { const g = group(), p = []; for (let i = 0; i <= 10; i++) { const s = i / 5 - 1; p.push([s * 5.4, leafY(s) - .06, 0]); } p.unshift([-6.5, 2.75, .1]); for (let i = 0; i < p.length - 1; i++) g.add(rod(p[i], p[i + 1], .17 - i * .012, RIB, .158 - i * .012, 6)); for (const e of [-1, 1]) { g.add(cord(e, [e * 3.4, leafY(.63) - .1, 0])); for (const q of [-1, 1]) g.add(cord(e, leafAt(e * .3, q * .8))); } return knots(g); } });

/* ---------- 4. the banig ---------- */
const matAt = (x, z) => [x * 4, 5.2 - 1.7 * x * x - .9 * z * z + .6 * z + .07 * sin(x * 11 + z * 4), z * 2.9];
const banigTop = () => sheet(28, 16, (u, v) => matAt(u * 2 - 1, v * 2 - 1));
const banigMat = c => () => cloth(T.canvas(1024, 768, g => { for (let y = 0; y < 48; y++) for (let x = 0; x < 64; x++) { // one strip of buri leaf at a time
  const ed = Math.min(x, y, 63 - x, 47 - y), d = abs((x % 16) - 7.5) + abs((y % 16) - 7.5); g.fillStyle = ed < 1 ? c[1] : ed < 2 ? c[0] : ed < 3 ? c[2] : ed < 4 ? c[0] : d < 3 ? c[4] : d < 5 ? c[1] : d < 6.5 ? c[0] : d < 9 ? c[2] : d < 10.5 ? c[0] : c[3]; g.fillRect(x * 16, y * 16, 16, 16); g.fillStyle = (x + y) % 2 ? 'rgba(40,15,0,.2)' : 'rgba(255,250,220,.16)'; g.fillRect(x * 16, y * 16, 16, 16); g.fillStyle = 'rgba(40,15,0,.34)'; if ((x + y) % 2) g.fillRect(x * 16, y * 16, 16, 2); else g.fillRect(x * 16, y * 16, 2, 16); } }), { roughness: .75 });
const banig = c => ({ geo: banigTop, mat: banigMat(c), lines() { const g = group(); for (const e of [-1, 1]) for (const q of [-1, 0, 1]) { const p = matAt(e * .97, q * .97); g.add(cord(e, p), at(ball(.15, ABACA, 6), ...p)); } return knots(g); } });

/* ---------- 5. the kulambo ---------- */
const box4 = (a, p = .45) => [Math.sign(cos(a)) * abs(cos(a)) ** p, Math.sign(sin(a)) * abs(sin(a)) ** p], KX = 3.5, KZ = 2.6, KY = 3.1, KH = 3;
const netAt = (a, w) => { const [x, z] = box4(a), k = 1 + .13 * sin(w * 2.4) + .035 * sin(a * 18) * w; return [x * KX * k, KY + KH * (1 - w) - .12 * w * abs(sin(a * 9)), z * KZ * k]; };
const netTop = () => join([sheet(48, 5, (u, v) => { const [x, z] = box4(u * 2 * PI); return [x * KX * v, KY + KH + .55 * (1 - v * v), z * KZ * v]; }, (u, v) => { const [x, z] = box4(u * 2 * PI); return [x * v * KX * 1.4, z * v * KZ * 1.4]; }), sheet(72, 8, (u, v) => netAt(u * 2 * PI, v), (u, v) => [Math.round(12.2 * 1.4) * u, v * KH * 1.4])]);
const netMat = c => () => cloth(T.canvas(64, 64, g => { const s = a => c + Math.round(a * 255).toString(16); g.fillStyle = s(.22); g.fillRect(0, 0, 64, 64); g.fillStyle = s(.75); for (const i of [0, 32]) { g.fillRect(i, 0, 5, 64); g.fillRect(0, i, 64, 5); } }), { transparent: true, emissiveIntensity: .22 });
const kulambo = (c, trim) => ({ cast: false, geo: netTop, mat: netMat(c), lines() {
  const g = group(), t = M(trim, .7), ring = (w, r) => { let o = netAt(0, w); for (let i = 1; i <= 40; i++) { const p = netAt(i / 20 * PI, w); g.add(rod(o, p, r, t, r, 5)); o = p; } }; ring(0, .1); ring(1, .17);
  for (const e of [-1, 1]) for (const q of [-1, 1]) { const a = Math.atan2(q, e), hi = netAt(a, 0), lo = netAt(a, 1); g.add(rod(hi, lo, .07, t, .07, 5), rod(hi, [hi[0] + e * .5, hi[1] + .9, hi[2] + q * .4], .05, WHITE, .04, 5), at(torus(.17, .05, WHITE, 10, 2 * PI, 5), hi[0] + e * .55, hi[1] + 1.05, hi[2] + q * .44), cord(e, lo, WHITE)); } return knots(g, WHITE); } });

/* ---------- 6. the giant salakot ---------- */
const hatAt = (a, v) => { const r = 4.35 * v; return [cos(a) * r, 6.75 - 3.35 * v ** .82 + .25 * v ** 6, sin(a) * r]; };
const hatTop = () => sheet(48, 14, (u, v) => hatAt(u * 2 * PI, .02 + v * .98), (u, v) => [u, 1 - v]);
const hatMat = (straw, nito, red) => () => cloth(T.canvas(1024, 512, g => {
  g.fillStyle = straw; g.fillRect(0, 0, 1024, 512); for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { g.fillStyle = (x + (y >> 1)) % 2 ? 'rgba(90,45,5,.26)' : 'rgba(255,240,190,.2)'; g.fillRect(x * 16, y * 16, 15, 15); }
  g.fillStyle = nito; for (const [y, h] of [[196, 14], [218, 6], [350, 14], [372, 6], [474, 38]]) g.fillRect(0, y, 1024, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? red : nito; g.beginPath(); g.moveTo(i * 64, 10); g.lineTo(i * 64 + 64, 10); g.lineTo(i * 64 + 32, 186); g.fill(); g.fillStyle = red; g.beginPath(); g.moveTo(i * 64 + 32, 236); g.lineTo(i * 64 + 56, 287); g.lineTo(i * 64 + 32, 338); g.lineTo(i * 64 + 8, 287); g.fill(); g.fillStyle = nito; g.beginPath(); g.moveTo(i * 64, 466); g.lineTo(i * 64 + 64, 466); g.lineTo(i * 64 + 32, 398); g.fill(); } g.fillStyle = '#ffdf8a'; g.fillRect(0, 484, 1024, 6);
}), { roughness: .55 });
const salakot = (...c) => ({ geo: hatTop, mat: hatMat(...c), lines() {
  const g = group(), t = M(c[2], .8), n = M(c[1], .7); g.add(at(ball(.26, GOLD, 10), 0, 6.8, 0), rod([0, 6.9, 0], [0, 7.7, 0], .13, GOLD, .02, 8), at(torus(4.35, .11, n, 40, 2 * PI, 5), 0, 3.65, 0, PI / 2), at(torus(1.5, .17, t, 24, 2 * PI, 6), 0, 4.35, 0, PI / 2));
  for (let i = 0; i < 12; i++) { const a = i * PI / 6, p = [.1, .4, .7, .98].map(v => { const q = hatAt(a, v); q[1] -= .1; return q; }); for (let k = 0; k < 3; k++) g.add(rod(p[k], p[k + 1], .06, WOOD, .06, 5)); if (i % 3 === 0) g.add(rod([cos(a) * 1.5, 4.35, sin(a) * 1.5], [cos(a) * 1.5, 5.2, sin(a) * 1.5], .05, WOOD, .05, 5)); }
  for (const e of [-1, 1]) { g.add(cord(e, [e * 1.5, 4.35, 0], t, .1)); for (const q of [-1, 1]) g.add(cord(e, hatAt(e * .6 * q + (e < 0 ? PI : 0), .97))); } return knots(g, t); } });

/* ---------- 7. fiesta banderitas ---------- */
const RING = [[.9, 6.35], [2.0, 5.75], [3.1, 4.85], [4.1, 3.65]], ringAt = (k, a) => { const f = (a / (PI / 4) % 1 + 1) % 1; return [cos(a) * RING[k][0], RING[k][1] - .28 * sin(f * PI) * (k / 3 + .2), sin(a) * RING[k][0]]; };
function flags() {
  const p = [], t = [], ix = []; let c = 0; RING.forEach(([r], k) => { const n = [8, 16, 24, 32][k], w = 2 * PI * r / n * .44, h = [1.15, 1.3, 1.35, 1.1][k], out = k === 3 ? .12 : .62; for (let i = 0; i < n; i++) {
    const a = (i + .5) / n * 2 * PI, m = ringAt(k, a), tx = -sin(a), tz = cos(a), f = c++ * 3 % 8, b = p.length / 3, fl = .12 * sin(i * 2.4 + k); for (const [s, d] of [[-1, 0], [1, 0], [-.55, .45], [.55, .45], [0, 1]]) { const o = out * h * d + (d > 0 && d < 1 ? .1 + fl : 0); p.push(m[0] + tx * w * s + cos(a) * o, m[1] - h * d * (k === 3 ? 1 : .8), m[2] + tz * w * s + sin(a) * o); t.push((f + .5 + s * .3) / 8, d > .9 ? .1 : .9 - d * .5); } ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const banderitas = c => ({ geo: flags, mat: () => cloth(T.canvas(256, 32, g => c.forEach((q, i) => { g.fillStyle = q; g.fillRect(i * 32, 0, 32, 32); })), { roughness: .5, emissiveIntensity: .3 }), lines() {
  const g = group(); g.add(at(ball(.3, GOLD, 10), 0, 6.75, 0)); for (let k = 0; k < 4; k++) for (let i = 0; i < 32; i++) g.add(rod(ringAt(k, i * PI / 16 + 1e-4), ringAt(k, (i + 1) * PI / 16 - 1e-4), .045, WHITE, .045, 4));
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, q = [[0, 6.7, 0], ...RING.map((_, k) => ringAt(k, a))]; for (let k = 0; k < 4; k++) g.add(rod(q[k], q[k + 1], .05, WHITE, .05, 4)); const e = i === 2 ? 1 : i === 6 ? -1 : Math.sign(cos(a)); g.add(cord(e, q[4], WHITE, .045)); } return knots(g, WHITE); } });

const KIND = {
  umbrella: PANELS.map(umbrella), bag: [bag('#e23b2e'), bag('#2f73d8'), bag('#2fa35a'), bag('#f2f2ea', '#d3281f'), bag('#ffb21f')], leaf: [leaf('#2f8f35', '#63b83f', 'rgba(200,235,120,.45)', '#b98a3a'), leaf('#8fae2e', '#bcd04a', 'rgba(250,250,170,.5)', '#9a6326')],
  banig: [banig(['#f0dca8', '#d81e6a', '#1d9a55', '#6a34a8', '#ffc21f']), banig(['#f0dca8', '#1f5fd6', '#e3262e', '#16908a', '#ffc21f']), banig(['#f0dca8', '#7b3fb5', '#ff7a1f', '#c2185b', '#8fd14a'])],
  kulambo: [kulambo('#4fb4f2', '#1b4fb0'), kulambo('#ff7fb4', '#b81d66'), kulambo('#6fdc8c', '#157a45')], salakot: [salakot('#e2b565', '#5a2f12', '#c4201d'), salakot('#edd08c', '#1c3f34', '#e07a1c')],
  banderitas: [banderitas(['#e3262e', '#ffd21f', '#1f5fd6', '#21a453', '#ff5fa2', '#fff6e6', '#ff8a1f', '#23b5d3']), banderitas(['#ffd21f', '#e3262e', '#fff6e6', '#1f5fd6', '#ffd21f', '#e3262e', '#fff6e6', '#1f5fd6'])]
};
export const CHUTES = Object.keys(KIND), UMBRELLA = .45; // the vendor's umbrella is the common one, the others share the rest

let looks = null; const inAir = new Map(); // look -> how many people have it this match
function build(vcGeo) { const geo = {}, line = {}; looks = CHUTES.flatMap(k => KIND[k].map((l, i) => ({ kind: k, id: k + i, geo: geo[k] ||= l.geo(), mat: l.mat(), lines: !l.lines ? null : k === 'kulambo' || k === 'salakot' ? vcGeo(l.lines()) : line[k] ||= vcGeo(l.lines()), cast: l.cast !== false }))); }
const count = l => inAir.get(l) || 0, least = list => { const n = Math.min(...list.map(count)), a = list.filter(l => count(l) === n); return a[Math.floor(luck() * a.length)]; };
function draw() { // a fair draw that avoids what others already picked: no two alike among ten, and at most two of a kind besides umbrellas
  const of = k => looks.filter(l => l.kind === k), free = of('umbrella').filter(l => !count(l)); if (free.length && luck() < UMBRELLA) return least(free);
  const ks = CHUTES.slice(1).map(k => { const l = of(k); return [l, [1, .15][l.reduce((s, q) => s + count(q), 0)] || 0]; }); let r = luck() * ks.reduce((s, q) => s + q[1], 0); for (const [l, w] of ks) if (w && (r -= w) <= 0) return least(l); return least(looks);
}
// One parachute holder per person. set(open 0..1, t) every frame; set(0, 0) puts it away, and the next match draws again.
export function chute(root, vcGeo, lineMat) {
  const first = !looks; if (first) build(vcGeo); const g = group(0, 4.97, .17), top = new THREE.Mesh(looks[0].geo, looks[0].mat), lines = new THREE.Mesh(looks[0].lines, lineMat), ph = luck() * 6; g.add(top, lines); g.visible = false; root.add(g); lines.castShadow = false; let look = null;
  if (first) { const w = group(0, -6, 0); w.scale.setScalar(.01); for (const l of looks) for (const [q, m] of [[l.geo, l.mat], [l.lines, lineMat]]) { if (!q) continue; const o = new THREE.Mesh(q, m); o.castShadow = l.cast; o.frustumCulled = false; o.onAfterRender = () => { o.visible = false; }; w.add(o); } root.add(w); } // drawn once under the floor on the loading screen, so nothing is uploaded in mid-air
  const use = l => { if (look) inAir.set(look, count(look) - 1); look = l; if (!l) return; inAir.set(l, count(l) + 1); top.geometry = l.geo; top.material = l.mat; top.userData.cs = l.cast; top.castShadow = l.cast && api.near(); lines.visible = !!l.lines; if (l.lines) lines.geometry = l.lines; };
  const api = { g, near: () => true, get kind() { return look?.kind ?? null; }, get id() { return look?.id ?? null; }, set kind(k) { use(k ? looks.find(l => l.id === k) || least(looks.filter(l => l.kind === k)) || null : null); },
    set(o, t) { g.visible = o > .01; if (!g.visible) { if (t === 0) use(null); return; } if (!look) use(draw()); const p = o + sin(o * PI) * .1; g.scale.set(.25 + .75 * p, .5 + .5 * p, .25 + .75 * p); g.rotation.set(sin(t * 1.7 + ph) * .055, sin(t * .9 + ph) * .05, sin(t * 1.3 + ph * 2) * .065); const b = 1 + sin(t * 3.1 + ph) * .012; top.scale.set(b, 1, b); } };
  return api;
}
