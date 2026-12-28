// Collision, ray casts and navigation for the room.
import { colliders } from './sala.js';

/* ---- triangle BVH: exact hits for staples, sight lines and the camera ---- */
export function makeBVH(arrays) {
  const n9 = arrays.reduce((a, b) => a + b.length, 0), T = new Float32Array(n9); let k = 0; for (const a of arrays) { T.set(a, k); k += a.length; }
  const N = n9 / 9, id = new Uint32Array(N), C = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { id[i] = i; for (let a = 0; a < 3; a++) C[i * 3 + a] = (T[i * 9 + a] + T[i * 9 + 3 + a] + T[i * 9 + 6 + a]) / 3; }
  const LEAF = 6, B = new Float32Array(Math.ceil(N / LEAF * 4 + 8) * 6), L = new Int32Array(B.length / 6 * 2); let nodes = 1; const st = [[0, 0, N]];
  while (st.length) {
    const [nd, s, e] = st.pop(), o = nd * 6; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = s; i < e; i++) { const t = id[i] * 9; for (let v = 0; v < 9; v += 3) { const x = T[t + v], y = T[t + v + 1], z = T[t + v + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } for (let a = 0; a < 3; a++) { const c = C[id[i] * 3 + a]; if (c < lo[a]) lo[a] = c; if (c > hi[a]) hi[a] = c; } }
    B[o] = x0; B[o + 1] = y0; B[o + 2] = z0; B[o + 3] = x1; B[o + 4] = y1; B[o + 5] = z1;
    if (e - s <= LEAF) { L[nd * 2] = -s - 1; L[nd * 2 + 1] = e; continue; }
    const d = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], ax = d.indexOf(Math.max(...d)), mid = (s + e) >> 1;
    let l = s, r = e - 1; while (l < r) { const pv = C[id[(l + r) >> 1] * 3 + ax]; let i = l, j = r; while (i <= j) { while (C[id[i] * 3 + ax] < pv) i++; while (C[id[j] * 3 + ax] > pv) j--; if (i <= j) { const q = id[i]; id[i] = id[j]; id[j] = q; i++; j--; } } if (mid <= j) r = j; else if (mid >= i) l = i; else break; }
    const a = nodes++, b = nodes++; L[nd * 2] = a; L[nd * 2 + 1] = b; st.push([a, s, mid], [b, mid, e]);
  }
  const S = new Int32Array(64);
  return { tris: N, ray(ox, oy, oz, dx, dy, dz, max = 900, any = false) {
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); let sp = 0, best = max, hit = -1; S[sp++] = 0;
    while (sp) {
      const nd = S[--sp], o = nd * 6; let a = (B[o] - ox) * ix, b = (B[o + 3] - ox) * ix, t0 = Math.min(a, b), t1 = Math.max(a, b); a = (B[o + 1] - oy) * iy; b = (B[o + 4] - oy) * iy; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); a = (B[o + 2] - oz) * iz; b = (B[o + 5] - oz) * iz; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); if (t1 < Math.max(t0, 0) || t0 > best) continue;
      const c = L[nd * 2]; if (c >= 0) { const d = ax3(c); if (d) { S[sp++] = c; S[sp++] = L[nd * 2 + 1]; } else { S[sp++] = L[nd * 2 + 1]; S[sp++] = c; } continue; }
      for (let i = -c - 1, e = L[nd * 2 + 1]; i < e; i++) {
        const t = id[i] * 9, axx = T[t], ay = T[t + 1], az = T[t + 2], ex = T[t + 3] - axx, ey = T[t + 4] - ay, ez = T[t + 5] - az, fx = T[t + 6] - axx, fy = T[t + 7] - ay, fz = T[t + 8] - az;
        const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (Math.abs(det) < 1e-10) continue; const q = 1 / det;
        const sx = ox - axx, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * q; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) * q; if (v < 0 || u + v > 1) continue;
        const d = (fx * qx + fy * qy + fz * qz) * q; if (d > .005 && d < best) { best = d; hit = t; if (any) return { d }; }
      }
    }
    function ax3(c) { const o = c * 6; return ((B[o] + B[o + 3]) / 2 - ox) * dx + ((B[o + 1] + B[o + 4]) / 2 - oy) * dy + ((B[o + 2] + B[o + 5]) / 2 - oz) * dz > 0 ? 0 : 1; }
    if (hit < 0) return null; const ex = T[hit + 3] - T[hit], ey = T[hit + 4] - T[hit + 1], ez = T[hit + 5] - T[hit + 2], fx = T[hit + 6] - T[hit], fy = T[hit + 7] - T[hit + 1], fz = T[hit + 8] - T[hit + 2]; let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const m = Math.hypot(nx, ny, nz) || 1, s = nx * dx + ny * dy + nz * dz > 0 ? -1 / m : 1 / m;
    return { d: best, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best, nx: nx * s, ny: ny * s, nz: nz * s };
  } };
}

/* ---- capsule against the box colliders ---- */
export const STEP = 1.35, XL = 243, ZL = 193;
const local = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return [dx * c.c - dz * c.s, dx * c.s + dz * c.c]; };
export const floorY = (x, z) => { const d = Math.hypot(x - 74, z - 74); return d < 48 ? .9 : d < 49.2 ? (49.2 - d) * .75 : 0; }; // the rag rug is thick at this scale
export function pushOut(p, r, h) { // moves p out of walls, returns the ground height under it
  let g = floorY(p.x, p.z);
  for (let it = 0; it < 2; it++) for (const c of colliders) {
    const R = c.hx + c.hz + r; if (Math.abs(p.x - c.x) > R || Math.abs(p.z - c.z) > R || p.y + h <= c.y0 + .05) continue;
    const [a, b] = local(c, p.x, p.z), ox = c.hx + r - Math.abs(a), oz = c.hz + r - Math.abs(b); if (ox <= 0 || oz <= 0) continue;
    if (c.y1 <= p.y + STEP) { if (ox > r * .35 && oz > r * .35 || c.y1 <= p.y + .02) g = Math.max(g, c.y1); continue; }
    let na = a, nb = b; if (ox < oz) na = Math.sign(a || 1) * (c.hx + r); else nb = Math.sign(b || 1) * (c.hz + r); p.x = c.x + na * c.c + nb * c.s; p.z = c.z - na * c.s + nb * c.c;
  }
  p.x = Math.max(-XL, Math.min(XL, p.x)); p.z = Math.max(-ZL, Math.min(ZL, p.z)); return g;
}
export function ceiling(p, r, h) { let m = 1e9; for (const c of colliders) { if (c.y0 < p.y + h - .8) continue; const [a, b] = local(c, p.x, p.z); if (Math.abs(a) < c.hx + r * .7 && Math.abs(b) < c.hz + r * .7) m = Math.min(m, c.y0); } return m; }
export function ledge(p, dx, dz, lo, hi, h) { // top of something climbable just ahead
  const x = p.x + dx * 1.5, z = p.z + dz * 1.5; let top = -1;
  for (const c of colliders) { const [a, b] = local(c, x, z); if (Math.abs(a) < c.hx + .1 && Math.abs(b) < c.hz + .1 && c.y0 < p.y + h && c.y1 > p.y + lo && c.y1 <= p.y + hi) top = Math.max(top, c.y1); }
  if (top < 0) return null; const q = { x: p.x + dx * 1.9, y: top + .02, z: p.z + dz * 1.9 };
  for (const c of colliders) { if (c.y1 <= top + .1 || c.y0 >= top + h) continue; for (const [X, Z] of [[q.x, q.z], [p.x, p.z]]) { const [a, b] = local(c, X, Z); if (Math.abs(a) < c.hx + .3 && Math.abs(b) < c.hz + .3) return null; } } return q;
}

/* ---- floor navigation grid with A* ---- */
export const CS = 2.5, GW = 200, GH = 160;
const blocked = new Uint8Array(GW * GH), near = new Uint8Array(GW * GH), g = new Float32Array(GW * GH), from = new Int32Array(GW * GH), seen = new Uint32Array(GW * GH), done = new Uint32Array(GW * GH); let gen = 0;
export const cell = (x, z) => Math.max(0, Math.min(GW - 1, Math.floor((x + 250) / CS))) + Math.max(0, Math.min(GH - 1, Math.floor((z + 200) / CS))) * GW;
export const cx = i => (i % GW + .5) * CS - 250, cz = i => (Math.floor(i / GW) + .5) * CS - 200;
export const isFree = i => !blocked[i]; export const coverCells = [];
export function buildNav() {
  for (let i = 0; i < GW * GH; i++) { const x = cx(i), z = cz(i); if (Math.abs(x) > XL - 1 || Math.abs(z) > ZL - 1) { blocked[i] = 1; continue; } for (const c of colliders) { if (c.y1 <= STEP || c.y0 >= 4.9) continue; const [a, b] = local(c, x, z); if (Math.abs(a) < c.hx + .95 && Math.abs(b) < c.hz + .95) { blocked[i] = 1; break; } } }
  // keep only the area connected to the middle of the floor
  const reach = new Uint8Array(GW * GH), q = [nearestFree(0, 100)]; reach[q[0]] = 1; while (q.length) { const i = q.pop(); for (const d of [1, -1, GW, -GW]) { const j = i + d; if (!blocked[j] && !reach[j]) { reach[j] = 1; q.push(j); } } } for (let i = 0; i < blocked.length; i++) if (!reach[i]) blocked[i] = 1;
  for (let i = GW; i < GW * (GH - 1); i++) if (!blocked[i]) { let n = 0; for (const d of [1, -1, GW, -GW, GW + 1, GW - 1, -GW + 1, -GW - 1]) n += blocked[i + d]; near[i] = n; if (n) coverCells.push(i); }
}
// floor that lies in the dark under something low
const shade = new Uint8Array(GW * GH);
export const isDark = (x, z) => !!shade[cell(x, z)];
export function buildShade(...bvhs) { for (let i = 0; i < GW * GH; i++) { const x = cx(i), z = cz(i); shade[i] = bvhs.some(b => b.ray(x, 1.6, z, 0, 1, 0, 48, true)) ? 1 : 0; } }
export function nearestFree(x, z) { const i = cell(x, z); if (!blocked[i]) return i; for (let r = 1; r < 24; r++) { let b = -1, bd = 1e9; for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const X = i % GW + dx, Z = Math.floor(i / GW) + dz; if (X < 0 || Z < 0 || X >= GW || Z >= GH) continue; const j = X + Z * GW; if (!blocked[j] && dx * dx + dz * dz < bd) { bd = dx * dx + dz * dz; b = j; } } if (b >= 0) return b; } return i; }
export function clearLine(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 1.2); for (let i = 1; i <= n; i++) if (blocked[cell(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)]) return false; return true; }
const heap = [], hk = new Float32Array(GW * GH);
const push = i => { let k = heap.push(i) - 1; while (k) { const p = (k - 1) >> 1; if (hk[heap[p]] <= hk[i]) break; heap[k] = heap[p]; k = p; } heap[k] = i; };
const pop = () => { const r = heap[0], x = heap.pop(); if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && hk[heap[c + 1]] < hk[heap[c]]) c++; if (hk[heap[c]] >= hk[x]) break; heap[k] = heap[c]; k = c; } heap[k] = x; } return r; };
export function findPath(x0, z0, x1, z1) {
  const s = nearestFree(x0, z0), e = nearestFree(x1, z1), ex = e % GW, ez = Math.floor(e / GW); if (clearLine(x0, z0, x1, z1)) return [[x1, z1]]; gen++; heap.length = 0; g[s] = 0; seen[s] = gen; from[s] = -1; hk[s] = 0; push(s); let n = 0;
  while (heap.length && n++ < 26000) {
    const i = pop(); if (done[i] === gen) continue; done[i] = gen; if (i === e) break;
    for (let k = 0; k < 8; k++) { const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dz = [0, 0, 1, -1, 1, -1, 1, -1][k], j = i + dx + dz * GW; if (j < 0 || j >= GW * GH || blocked[j] || done[j] === gen) continue; if (k > 3 && (blocked[i + dx] || blocked[i + dz * GW])) continue; const c = g[i] + (k > 3 ? 1.414 : 1) + near[j] * .06; if (seen[j] !== gen || c < g[j]) { seen[j] = gen; g[j] = c; from[j] = i; const X = Math.abs(j % GW - ex), Z = Math.abs(Math.floor(j / GW) - ez); hk[j] = c + (X + Z - .586 * Math.min(X, Z)) * 1.02; push(j); } }
  }
  if (done[e] !== gen) return null; const raw = []; for (let i = e; i >= 0; i = from[i]) raw.push([cx(i), cz(i)]); raw.reverse(); const out = []; let a = [x0, z0], i = 0;
  while (i < raw.length - 1) { let j = Math.min(raw.length - 1, i + 26); while (j > i + 1 && !clearLine(a[0], a[1], raw[j][0], raw[j][1])) j--; out.push(raw[j]); a = raw[j]; i = j; } return out.length ? out : [[x1, z1]];
}
