// Muning's body: one smooth skinned mesh grown from soft shapes, fur painted in the shader, and a rig posed by code with paws that stay where they are planted.
import * as THREE from 'three';
import { rnd, lite } from '../kit.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, hyp = Math.hypot, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
/* ---- bones: every one is a direct child of the root, with no turn at rest ---- */
const B = {}, REST = []; const bone = (n, x, y, z) => { B[n] = REST.length; REST.push(new V3(x, y, z)); };
const SZ = [12, 4.5, -3, -10.5], MZ = .75; SZ.forEach((z, i) => bone('s' + i, 0, [17.3, 17.2, 17, 16.8][i], z)); bone('neck', 0, 19.4, -13.4); bone('head', 0, 23, -18.6);
const HIP = [3.7, 17, 12.2], KNEE = [4.2, 10.6, 7.6], HOCK = [3.8, 6, 15.4], HTOE = [3.8, 1.3, 12.2], SHO = [3.4, 17.5, -10.6], ELB = [3.6, 11.4, -7.2], WRI = [3.2, 3.6, -9.6], FTOE = [3.2, 1.3, -11];
for (const [s, k] of [[-1, 'L'], [1, 'R']]) { const b = (n, p) => bone(n + k, p[0] * s, p[1], p[2]); b('thigh', HIP); b('shin', KNEE); b('meta', HOCK); b('hpaw', HTOE); b('arm', SHO); b('fore', ELB); b('fpaw', WRI); bone('ear' + k, s * 2.9, 28.3, -20.6); }
const TN = 10, TL = 2.9, TB = [0, 19.2, 17.2]; for (let i = 0; i < TN; i++) bone('t' + i, 0, TB[1], TB[2] + i * TL); const NK = new V3(0, 21.3, -16.2), BELL = [0, 18.4, -20.2]; bone('bell', ...BELL);

/* ---- the shape, as distances to soft shapes; x is mirrored ---- */
const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; };
const ell = (x, y, z, cx, cy, cz, a, b, c) => { x -= cx; y -= cy; z -= cz; const p = hyp(x / a, y / b, z / c), q = hyp(x / a / a, y / b / b, z / c / c) || 1e-6; return p * (p - 1) / q; };
const cone = (x, y, z, a, b, r, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return hyp(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - r - (s - r) * t; };
const D = new Float32Array(9); // distance to each group: torso, neck, head, thigh, shin, meta + paw, arm, forearm, front paw
function shape(x, y, z) {
  x = Math.abs(x);
  let t = ell(x, y, z, 0, 17.2, 12, 5, 5.7, 6.8); t = smin(t, ell(x, y, z, 0, 16.9, 3, 4.9, 5.3, 9.5), 3); t = smin(t, ell(x, y, z, 0, 16.7, -6, 5, 6.5, 8.4), 3); t = smin(t, ell(x, y, z, 0, 16.6, -12.2, 4.1, 5.4, 4.6), 2.5); D[0] = t;
  D[1] = cone(x, y, z, [0, 18.8, -12.6], [0, 23.6, -19], 4.7, 3.9);
  let h = ell(x, y, z, 0, 25.7, -21.2, 5.15, 4.5, 4.7); h = smin(h, ell(x, y, z, 2.7, 23.9, -22.6, 2.6, 2.3, 2.5), 1.6); h = smin(h, cone(x, y, z, [0, 26.6, -24.3], [0, 24.6, -26.3], 1.5, .95), 1.1); h = smin(h, ell(x, y, z, 1, 23.5, -25.9, 1.45, 1.2, 1.4), .8); h = smin(h, ell(x, y, z, 0, 22.2, -25.1, 1.25, 1, 1.3), .7); D[2] = h;
  D[3] = smin(cone(x, y, z, HIP, KNEE, 4.4, 2.7), ell(x, y, z, 3.6, 14.5, 10.5, 3, 5.4, 4.8), 1.5); D[4] = cone(x, y, z, KNEE, HOCK, 2.6, 1.35);
  let p = cone(x, y, z, HOCK, HTOE, 1.3, 1.25); p = smin(p, ell(x, y, z, 3.8, 1.35, 11, 1.75, 1.3, 2.4), .8); for (const [a, b] of [[-1.15, 9.5], [-.4, 8.9], [.4, 8.9], [1.15, 9.5]]) p = smin(p, ell(x, y, z, 3.8 + a, .95, b, .62, .85, .95), .3); D[5] = p;
  D[6] = smin(cone(x, y, z, [3.1, 19.6, -9], SHO, 2.6, 3.1), cone(x, y, z, SHO, ELB, 3, 2.05), 1.2); D[7] = cone(x, y, z, ELB, WRI, 2, 1.35);
  p = cone(x, y, z, WRI, [3.2, 1.6, -10.6], 1.35, 1.3); p = smin(p, ell(x, y, z, 3.2, 1.4, -11.4, 1.85, 1.38, 2.2), .8); for (const [a, b] of [[-1.2, -12.9], [-.42, -13.6], [.42, -13.6], [1.2, -12.9]]) p = smin(p, ell(x, y, z, 3.2 + a, 1, b, .64, .9, .95), .3); D[8] = p;
  let hl = smin(smin(D[3], D[4], 1.6), D[5], .8), fl = smin(smin(D[6], D[7], 1), D[8], .8);
  return smin(smin(smin(smin(D[0], D[1], 3), D[2], 1.4), hl, 3.4), fl, 1.8);
}
function build() {
  const [h, nx, ny, nz] = lite ? [.8, 25, 41, 73] : [.56, 35, 57, 101], x0 = -(nx - 1) / 2 * h, y0 = -.35, z0 = -29, F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), half = (nx - 1) / 2;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = half; i < nx; i++) { const v = shape(x0 + i * h, y0 + j * h, z0 + k * h); F[id(i, j, k)] = F[id(nx - 1 - i, j, k)] = v; }
  const pos = [], nor = [], si = [], sw = [], col = [], idx = [], at = new Int32Array(F.length).fill(-1), E = [[0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 1, 0], [1, 0, 0, 1, 0, 1], [0, 1, 0, 1, 1, 0], [0, 1, 0, 0, 1, 1], [0, 0, 1, 1, 0, 1], [0, 0, 1, 0, 1, 1], [1, 1, 0, 1, 1, 1], [1, 0, 1, 1, 1, 1], [0, 1, 1, 1, 1, 1]], W = new Float32Array(REST.length);
  const vert = (p, n, w, c) => { pos.push(...p); nor.push(...n); const o = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = o.reduce((q, e) => q + e[1], 0); for (let i = 0; i < 4; i++) { si.push(o[i]?.[0] ?? 0); sw.push((o[i]?.[1] ?? 0) / s); } col.push(...c); return pos.length / 3 - 1; };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b, c, d, e, f] of E) { const p = F[id(i + a, j + b, k + c)], q = F[id(i + d, j + e, k + f)]; if (p < 0 === q < 0) continue; const t = p / (p - q); X += a + (d - a) * t; Y += b + (e - b) * t; Z += c + (f - c) * t; n++; } if (!n) continue;
    let x = x0 + (i + X / n) * h, y = y0 + (j + Y / n) * h, z = z0 + (k + Z / n) * h, gx, gy, gz; for (let r = 0; r < 2; r++) { const e = .12, v = shape(x, y, z); gx = shape(x + e, y, z) - shape(x - e, y, z); gy = shape(x, y + e, z) - shape(x, y - e, z); gz = shape(x, y, z + e) - shape(x, y, z - e); const l = hyp(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; const m = clamp(v, -.3, .3); x -= gx * m; y -= gy * m; z -= gz * m; }
    shape(x, y, z); const w = [], S = x < 0 ? 'L' : 'R', g = i => Math.exp(-Math.max(D[i], -.6) * 1.7), u = clamp((12 - z) / 7.5, 0, 3), s = Math.min(2, Math.floor(u)), f = smooth(u - s), T = g(0); w.push([B['s' + s], T * (1 - f)], [B['s' + (s + 1)], T * f], [B.neck, g(1)], [B.head, g(2) * 1.6]); ['thigh', 'shin', 'meta', 'arm', 'fore', 'fpaw'].forEach((b, q) => { const v = g(3 + q); if (b === 'meta') { const t = clamp((y - 1.2) / 2, 0, 1); w.push([B['meta' + S], v * t], [B['hpaw' + S], v * (1 - t)]); } else w.push([B[b + S], v]); });
    const leg = Math.max(g(3) * .5, g(4), g(5), g(6) * .4, g(7), g(8)); at[id(i, j, k)] = vert([x, y, z], [gx, gy, gz], w, [clamp(leg, 0, 1), clamp(g(2), 0, 1), clamp(g(3) * 1.2, 0, 1), 0]);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[id(i, j, k)] < 0; for (const [d, q] of [[[1, 0, 0], [[0, 0, 0], [0, -1, 0], [0, -1, -1], [0, 0, -1]]], [[0, 1, 0], [[0, 0, 0], [0, 0, -1], [-1, 0, -1], [-1, 0, 0]]], [[0, 0, 1], [[0, 0, 0], [-1, 0, 0], [-1, -1, 0], [0, -1, 0]]]]) { if (a === F[id(i + d[0], j + d[1], k + d[2])] < 0) continue; const v = q.map(e => at[id(i + e[0], j + e[1], k + e[2])]); if (v.some(e => e < 0)) continue; if (a) idx.push(v[0], v[1], v[2], v[0], v[2], v[3]); else idx.push(v[0], v[2], v[1], v[0], v[3], v[2]); } }
  // the parts that are too thin or too sharp for the soft body
  const add = (g, b, c, kind) => { const p = g.attributes.position, n = g.attributes.normal, o = pos.length / 3, k = new THREE.Color(c); for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)]; vert(q, [n.getX(i), n.getY(i), n.getZ(i)], typeof b === 'function' ? b(...q) : [[b, 1]], [k.r, k.g, k.b, kind]); } if (g.index) for (const i of g.index.array) idx.push(o + i); else for (let i = 0; i < p.count; i++) idx.push(o + i); };
  { // tail
    const R = 34, M = 14, p = [], n = [], ix = [], L = TN * TL - .6; for (let r = 0; r <= R; r++) { const t = r / R, e = t > .93 ? Math.sqrt(Math.max(0, 1 - ((t - .93) / .07) ** 2)) : 1, q = mix(2.1, 1.35, Math.min(1, t * 2.2)) * (1 + .12 * Math.sin(t * PI)) * e, dn = t > .93 ? (t - .93) / .07 : 0; for (let m = 0; m < M; m++) { const a = m / M * 2 * PI; p.push(Math.cos(a) * q, TB[1] + Math.sin(a) * q, TB[2] - 1.6 + t * (L + 1.6)); n.push(Math.cos(a) * (1 - dn), Math.sin(a) * (1 - dn), dn); if (r < R) { const i = r * M + m, j = r * M + (m + 1) % M; ix.push(i, j, j + M, i, j + M, i + M); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); const o = pos.length / 3; add(g, (x, y, z) => { const u = clamp((z - TB[2]) / TL, 0, TN - 1), i = Math.min(TN - 2, Math.floor(u)), f = u - i, r = clamp((TB[2] + .8 - z) / 2.4, 0, 1); return [[B['t' + i], (1 - f) * (1 - r)], [B['t' + (i + 1)], f * (1 - r)], [B.s0, r]]; }, '#000', 0); for (let i = o; i < pos.length / 3; i++) col[i * 4] = col[i * 4 + 1] = 0;
  }
  for (const s of [-1, 1]) { // ears: a cupped leaf, fur outside and pink inside
    for (const side of [0, 1]) { const U = 10, Vn = 9, p = [], ix = []; for (let v = 0; v <= Vn; v++) for (let u = 0; u <= U; u++) { const a = u / U * 2 - 1, t = v / Vn, w = 2.65 * Math.pow(1 - t, .58), x = a * w, y = t * 4.4 * (1 - .08 * a * a), z = -(a * a * 2.3 * (1 - t * .75)) + t * .5 + (side ? 0 : .42 * (1 - a * a * a * a) * (1 - t * t)); const e = new V3(x, y, z).applyEuler(new THREE.Euler(-.1, s * -.78, s * -.3, 'ZYX')); p.push(e.x + s * 3, e.y + 28, e.z - 20.4); }
      for (let v = 0; v < Vn; v++) for (let u = 0; u < U; u++) { const i = v * (U + 1) + u, q = [i, i + 1, i + U + 2, i, i + U + 2, i + U + 1]; if (side) q.reverse(); ix.push(...q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = pos.length / 3; add(g, B['ear' + (s < 0 ? 'L' : 'R')], '#cf8640', 1); if (!side) continue; const k0 = new THREE.Color('#cf8640'), k1 = new THREE.Color('#d98f7c'), k2 = new THREE.Color('#9c4a3c'); for (let i = o, q = 0; i < pos.length / 3; i++, q++) { const a = Math.abs(q % (U + 1) / U * 2 - 1), t = Math.floor(q / (U + 1)) / Vn, e = clamp((Math.max(a, t * 1.02) - .55) / .3, 0, 1), k = k2.clone().lerp(k1, clamp(t * 1.6 + a * .5, 0, 1)).lerp(k0, e); col.splice(i * 4, 3, k.r, k.g, k.b); } } }
  const ball = (x, y, z, a, b, c, n = 12) => new THREE.SphereGeometry(1, n, n * .7 | 0).scale(a, b, c).translate(x, y, z);
  { const g = ball(0, 0, 0, .72, .5, .5, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (.62 + .42 * clamp(p.getY(i) / .5 + .4, -.6, 1))); g.translate(0, 24.55, -27.15); add(g, B.head, '#d8707a', 1); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = new V3(s * (1.7 + (i % 3) * .25), 23.75 - (i / 3 | 0) * .55, -26.6 + (i % 3) * .35), d = new V3(s * (5.6 + rnd(1.4)), .9 - (i / 3 | 0) * 1.5 + (i % 3) * .35, .6 + (i % 3) * 1.1), c = new THREE.CatmullRomCurve3([a, a.clone().addScaledVector(d, .5).add(new V3(0, .3, 0)), a.clone().add(d).add(new V3(0, -.5, 0))]), g = new THREE.TubeGeometry(c, 7, .045, 3); const p = g.attributes.position; add(g, B.head, '#fffaf0', 1); }
  { const q = new Q4().setFromUnitVectors(new V3(0, 0, 1), new V3(0, 4.8, -6.4).normalize()), g = new THREE.TorusGeometry(4.75, .5, 8, 40).scale(1, 1, 1.5).applyQuaternion(q).translate(NK.x, NK.y, NK.z); add(g, B.neck, '#c3151b', 1.5); }
  add(ball(BELL[0], BELL[1] - 1.05, BELL[2], 1.05, 1.05, 1.05, 16), B.bell, '#f0b43c', 2); add(new THREE.TorusGeometry(1.07, .13, 6, 24).rotateX(PI / 2).translate(BELL[0], BELL[1] - 1.1, BELL[2]), B.bell, '#c98a20', 2); add(ball(BELL[0], BELL[1] - 1.75, BELL[2] - .55, .34, .34, .34, 8), B.bell, '#2a1a08', 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); return g;
}

/* ---- fur: strands from a drawn texture, stripes and white parts worked out at each pixel ---- */
function strands() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round';
  for (let i = 0; i < 5200; i++) { const x = rnd(256), y = rnd(256), l = rnd(9, 26), a = rnd(-.22, .22), v = rnd() < .5 ? rnd(30, 110) : rnd(145, 235); g.strokeStyle = `rgba(${v},${v},${v},.34)`; g.lineWidth = rnd(.7, 1.9); for (const ox of [0, -256]) for (const oy of [0, -256]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + l, y + oy + a * l); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const FUR = `
vec3 r=vR,q=vNr;float ax=abs(r.x),K=vC.a;vec3 w3=q*q;float s1=texture2D(uF,vec2(r.z*.05,r.y*.075)).r,s2=texture2D(uF,vec2(r.z*.05,r.x*.075+.3)).r,s3=texture2D(uF,vec2(r.y*.06,r.x*.075)).r,st=(s1*w3.x+s2*w3.y+s3*w3.z)/(w3.x+w3.y+w3.z),big=texture2D(uF,r.zy*.009+r.x*.013).r-.5;
if(K<.5){float leg=smoothstep(.45,.9,vC.r)*step(r.y,13.5),hd=smoothstep(.35,.75,vC.g),tl=smoothstep(18.2,20.,r.z)*(1.-leg),n=(st-.5)*1.6+big*2.2,body=(1.-leg)*(1.-hd)*(1.-tl);
 vec3 lo=vec3(.62,.245,.055),hi=vec3(.36,.105,.018),c=mix(vec3(.70,.33,.10),lo,smoothstep(12.,20.,r.y+n));
 float a=sin(r.z*1.02+1.5*sin(r.y*.42+1.)+big*2.6+.25*ax),b=smoothstep(.18,.62,a+n*.35)*smoothstep(11.5,15.,r.y+n)*body;
 b=max(b,body*smoothstep(1.5,.7,ax+n*.5)*smoothstep(19.,21.,r.y));
 b=max(b,tl*smoothstep(-.1,.35,sin(r.z*1.32+.6)+n*.35));b=max(b,leg*smoothstep(.15,.6,sin(r.y*1.55+.35*r.z)+n*.35)*.85);
 float fm=smoothstep(26.9,28.,r.y)*smoothstep(-19.5,-22.,r.z),m1=smoothstep(.45,.2,abs(abs(ax-1.25-(r.y-27.2)*.12)-.0)),m2=smoothstep(.4,.18,abs(ax-2.75+(r.y-27.)*.18)),m0=smoothstep(.38,.15,ax)*smoothstep(27.6,28.4,r.y);
 float hb=max(max(m1,m2),m0)*fm;hb=max(hb,smoothstep(.25,.6,sin(ax*2.4+.4))*smoothstep(-21.5,-19.8,r.z)*smoothstep(26.,28.,r.y));
 hb=max(hb,smoothstep(3.2,3.7,ax)*smoothstep(.3,.65,sin((r.y+(r.z+23.)*.35)*2.9))*smoothstep(-24.8,-23.6,r.z)*smoothstep(27.4,26.6,r.y)*smoothstep(21.8,22.6,r.y));b=max(b*(1.-hd),hb*hd);
 c=mix(c,hi,b*.92);
 float wh=smoothstep(.0,1.,(1.-leg)*(1.-tl)*(1.-hd)*max(smoothstep(13.4,11.8,r.y+n*1.6+vC.b*3.5*smoothstep(1.5,3.,ax)),smoothstep(-14.4,-16.2,r.z+n*.8)*smoothstep(21.5,19.5,r.y+n)));
 wh=max(wh,leg*smoothstep(5.2,4.,r.y+n*1.2+step(r.z,0.)*.0));wh=max(wh,smoothstep(42.4,43.4,r.z+n*.6));
 float mz=length(vec3(r.x*.92,(r.y-23.1)*1.05,(r.z+26.2)*.8));wh=max(wh,hd*smoothstep(2.9,2.25,mz+n*.25));wh=max(wh,hd*smoothstep(23.2,22.2,r.y+n*.4));wh=max(wh,hd*smoothstep(.62,.3,ax+max(0.,r.y-26.)*.22)*smoothstep(-24.2,-25.,r.z)*smoothstep(28.4,27.,r.y));
 c=mix(c,vec3(.63,.56,.46),wh);
 float ey=length(vec3(ax-2.2,r.y-25.95,(r.z+24.9)*.55));c=mix(c,vec3(.74,.50,.27),hd*smoothstep(2.35,1.75,ey)*.75*(1.-wh*.5));c=mix(c,vec3(.10,.05,.03),hd*smoothstep(.0,.5,lid)*smoothstep(1.56,1.42,length(vec3(ax-2.2,(r.y-25.95)*1.04,(r.z+24.9)*.4))));
 if(r.z<-26.&&hd>.5){float ln=smoothstep(.13,.05,ax)*step(r.y,24.3)*step(23.25,r.y);float my=23.05+.28*cos((ax-.0)*2.6)-.05;ln=max(ln,smoothstep(.13,.05,abs(r.y-my))*step(ax,1.75));c=mix(c,vec3(.23,.09,.07),ln*.9);vec2 d=fract(vec2(ax*1.9+.1,r.y*1.9))-.5;c=mix(c,vec3(.35,.2,.13),smoothstep(.2,.1,length(d))*step(.95,ax)*step(ax,2.2)*step(23.2,r.y)*step(r.y,24.3)*.6);}
 float toe=0.;if(r.y<1.9){float tz=r.z<0.?ax-3.2:ax-3.8,fz=r.z<0.?-r.z-12.1:10.2-r.z;toe=max(smoothstep(.12,.04,abs(tz)),smoothstep(.12,.04,abs(abs(tz)-.8)))*smoothstep(0.,.9,fz);}c=mix(c,c*.35,toe*.8);
 diffuseColor.rgb=c*(.45+1.1*st);
}else diffuseColor.rgb=vC.rgb*(K<1.3?.7+.6*st:1.);`;

export function makeCat() {
  const root = new THREE.Group(), bones = REST.map(p => { const b = new THREE.Bone(); b.position.copy(p); root.add(b); return b; }), uF = { value: strands() };
  const mat = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0 }); mat.onBeforeCompile = s => {
    s.uniforms.uF = uF; s.uniforms.lid = eu.lid; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC;varying vec4 vC;varying vec3 vR,vNr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;vR=position;vNr=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uF;uniform float lid;varying vec4 vC;varying vec3 vR,vNr;').replace('#include <color_fragment>', FUR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=K<1.4?.92:K<1.8?.5:.2;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=K>1.8?1.:0.;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(K<1.4){normal=normalize(normal+(vec3(s1,s2,s3)-.5)*.42);float fr=1.-abs(dot(normal,normalize(vViewPosition)));diffuseColor.rgb*=.82+fr*fr*.5;}');
  };
  const skin = new THREE.SkinnedMesh(build(), mat); skin.castShadow = skin.receiveShadow = true; root.updateMatrixWorld(true); root.add(skin); skin.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); skin.boundingSphere = new THREE.Sphere(new V3(0, 13, 0), 48);
  // eyes: lids, iris and slit are all drawn on two balls
  const eg = new THREE.BufferGeometry(), ep = [], en = [], el = [], ei = []; for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(1.5, 28, 20), p = g.attributes.position, o = ep.length / 3; for (let i = 0; i < p.count; i++) { const v = new V3(p.getX(i), p.getY(i), p.getZ(i)); en.push(...v.clone().divideScalar(1.5)); ep.push(v.x + s * 2.2, v.y + 25.95 - REST[B.head].y, v.z - 24.72 - REST[B.head].z); const l = v.clone().divideScalar(1.5).applyAxisAngle(new V3(0, 1, 0), s * -.0).applyAxisAngle(new V3(0, 1, 0), s * .3); el.push(l.x, l.y, l.z, s); } for (const i of g.index.array) ei.push(o + i); }
  eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); eg.setAttribute('normal', new THREE.Float32BufferAttribute(en, 3)); eg.setAttribute('aE', new THREE.Float32BufferAttribute(el, 4)); eg.setIndex(ei);
  const eu = { lid: { value: 1 }, pup: { value: .4 }, gaze: { value: new THREE.Vector2() }, glow: { value: 0 }, mood: { value: 0 } }, em = new THREE.MeshStandardMaterial({ roughness: .12 }); em.onBeforeCompile = s => {
    Object.assign(s.uniforms, eu); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aE;varying vec4 vE;uniform float lid;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=aE;transformed.z+=.62*(1.-smoothstep(0.,.35,lid));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lid,pup,glow,mood;uniform vec2 gaze;varying vec4 vE;').replace('#include <color_fragment>', `vec3 e=normalize(vE.xyz);vec2 g=e.xy-gaze*.3;float d=length(g),in1=-e.x*vE.w;
 vec3 c=mix(vec3(.80,.52,.07),vec3(.27,.46,.09),smoothstep(.25,.8,d));c*=.82+.3*sin(atan(g.y,g.x)*34.)*smoothstep(.15,.5,d);c=mix(c,vec3(.05,.035,.02),smoothstep(.74,.86,d));
 float w=mix(.1,.56,pup),hh=mix(.7,.6,pup),pu=smoothstep(1.08,.92,length(g/vec2(w*sqrt(max(0.,1.-g.y*g.y/(hh*hh*1.3))+.02),hh)));c=mix(c,vec3(.012,.01,.012),pu);
 float top=mix(-.34,.66,lid)-in1*mood*lid+e.x*e.x*mix(.42,-.2,min(1.,lid*2.)),bot=mix(-.36,-.72,lid)+e.x*e.x*mix(.42,.0,min(1.,lid*2.)),L=max(smoothstep(top-.015,top+.015,e.y),smoothstep(bot+.015,bot-.015,e.y)),edge=max(smoothstep(.17,.07,abs(e.y-top-.05)),smoothstep(.1,.04,abs(e.y-bot+.03)));
 c=mix(c,mix(vec3(.46,.17,.045)*(.72+.4*fract(sin(floor(e.x*26.+e.y*3.)*12.9)*43.7)),vec3(.05,.02,.015),edge),L);float sp=(1.-L)*(smoothstep(.17,.13,length(e.xy-vec2(-.26,.34)))+.55*smoothstep(.08,.05,length(e.xy-vec2(.22,-.2))));diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.1,.9,L);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(sp)*1.3+c*(1.-L)*(.05+glow*(1.6-pu*1.2));');
  };
  const eyes = new THREE.Mesh(eg, em); bones[B.head].add(eyes);

  /* ---- posing ---- */
  const q1 = new Q4(), q2 = new Q4(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), m4 = new THREE.Matrix4(), va = new V3(), vb = new V3(), vc = new V3(), vx = new V3(), vy = new V3(), vz = new V3(), X1 = new V3(1, 0, 0), Y1 = new V3(0, 1, 0);
  const frame = (d, pole, out) => { vy.copy(d).normalize(); vx.crossVectors(vy, pole).normalize(); vz.crossVectors(vx, vy); return out.setFromRotationMatrix(m4.makeBasis(vx, vy, vz)); };
  const rest = {}; const seg = (n, a, b, pole) => { const d = new V3(...b).sub(new V3(...a)); rest[n] = { l: d.length(), q: frame(d, pole, new Q4()).clone().invert() }; };
  const POLE_H = new V3(0, 0, -1), POLE_F = new V3(0, 0, 1);
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) { const f = p => [p[0] * s, p[1], p[2]]; seg('thigh' + k, f(HIP), f(KNEE), POLE_H); seg('shin' + k, f(KNEE), f(HOCK), POLE_H); seg('meta' + k, f(HOCK), f(HTOE), POLE_H); seg('arm' + k, f(SHO), f(ELB), POLE_F); seg('fore' + k, f(ELB), f(WRI), POLE_F); seg('fpaw' + k, f(WRI), f(FTOE), POLE_F); }
  const aim = (n, a, b, pole) => { const o = bones[B[n]]; o.position.copy(a); o.quaternion.copy(frame(va.subVectors(b, a), pole, q1)).multiply(rest[n].q); };
  const J = new V3(), A = new V3(), Kn = new V3(), T = new V3(), dir = new V3(), pol = new V3();
  function limb(J, A, l1, l2, pole, out) { dir.subVectors(A, J); let d = dir.length(); const m = (l1 + l2) * .995; if (d > m) { A.copy(J).addScaledVector(dir, m / d); d = m; } d = Math.max(d, Math.abs(l1 - l2) + .3); dir.normalize(); const x = (l1 * l1 - l2 * l2 + d * d) / 2 / d, h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); pol.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize(); out.copy(J).addScaledVector(dir, x).addScaledVector(pol, h); }

  // my: height of the middle, pit: chest up, arch: back up, bend: side curl, head offset and turn, feet for lying down (fx fz hx hz), tuck: 1 = use those, flat: heel down, tail base pitch, vertical and side curl, sway
  const P = { my: 17, mz: 0, pit: 0, arch: 0, bend: 0, roll: 0, hx: 0, hy: 0, hz: 0, hyaw: 0, hpit: 0, hroll: 0, ear: 0, earT: 0, lid: .92, sm: -.1, pup: .55, tp: .5, tb: .06, ts: 0, sw: .1, sf: 1.6, puff: 1, tuck: 0, fx: 3.2, fy: 0, fz: -11, hfx: 3.8, hfy: 0, hfz: 12.2, flat: 0, br: .015, bf: 1.8, wig: 0, sc: 1 }, POSES = {
    stand: {}, walk: { hy: -.8, hz: -.6, hpit: -.05, tp: .55, sw: .12, sf: 2.4 }, trot: { my: 16.4, hy: -2.2, hz: -1.4, tp: .1, tb: .03, sf: 5, pup: .5 }, run: { my: 15.2, hy: -3.4, hz: -1.8, tp: .05, tb: .02, sf: 7, ear: .35, pup: .6 },
    stalk: { my: 12.3, pit: -.06, hy: -4.8, hz: -2, hpit: .06, tp: -.45, tb: .09, sw: .07, sf: 2.2, pup: .8, sm: .2, sc: 2, flat: .25 },
    wiggle: { my: 10.4, pit: -.16, hy: -4.4, hz: -1.6, hpit: .1, tp: -.35, tb: .05, sw: .22, sf: 9, pup: 1, sm: .16, wig: 1, flat: .5, sc: 1.6 },
    leapUp: { my: 16, pit: .34, arch: -.1, hy: -2, hz: -2, hpit: .1, tp: -.1, tb: .02, sw: .02, pup: 1, tuck: 1, fx: 3, fy: 9, fz: -24, hfx: 3.8, hfy: 3, hfz: 25, ear: .3 }, leapDn: { my: 15, pit: -.3, arch: .12, hy: -1, hz: -2, tp: .35, tb: .05, sw: .02, pup: 1, tuck: 1, fx: 2.6, fy: 1, fz: -20, hfx: 4, hfy: 7, hfz: 14, ear: .25 },
    land: { my: 11.5, pit: -.2, hy: -3.6, hz: -1.5, tp: .3, pup: .9, flat: .4 }, wind: { my: 14.6, pit: .1, hy: -1.4, hz: 1.2, hpit: -.2, tp: .1, sw: .3, sf: 7, pup: .85, sm: .2, ear: .25, flat: .3 }, swat: { my: 14, pit: -.12, hy: -3, hz: -2, hpit: -.25, tp: .2, sw: .2, sf: 7, pup: .8, sm: .2, ear: .2, flat: .3 },
    sit: { my: 13, mz: 1, pit: .74, arch: .13, hy: .4, hz: 1.4, tp: -.9, tb: 0, ts: .3, sw: .05, sf: 1.2, pup: .3, tuck: 1, fx: 2.3, fz: -7.6, hfx: 5, hfz: 1.6, flat: 1 },
    sleep: { my: 6.5, pit: -.05, arch: .06, bend: .46, roll: .16, hx: 1.4, hy: -8.4, hz: .4, hyaw: .35, hpit: .06, hroll: .22, ear: .12, lid: 0, tp: -1.1, tb: 0, ts: .33, sw: .0, sf: .5, tuck: 1, fx: 1.9, fz: -20.5, hfx: 5.8, hfz: 3.4, flat: 1, br: .035, bf: .42 },
    stretch: { my: 12.2, mz: 1.5, pit: -.5, arch: -.22, hy: 1.4, hz: 1.6, hpit: .3, ear: .3, lid: .25, tp: 1.15, tb: .07, sw: .05, tuck: 1, fx: 3.6, fz: -25.5, hfx: 4, hfz: 11.6 }, yawn: { my: 17.4, arch: .24, hy: -2.6, hz: .4, hpit: -.2, ear: .3, lid: .5, tp: .9, tb: .1 },
    hiss: { my: 17.8, arch: .34, pit: .02, hy: -4.6, hz: .5, hpit: .16, ear: 1, lid: .8, sm: .34, tp: 1.25, tb: -.05, sw: .06, sf: 8, puff: 1.9, pup: .95 }, slip: { my: 8.6, pit: -.04, hy: -7.4, hz: -2, tp: -.1, tb: .02, ear: .8, flat: .8, sc: 1.6 }
  };
  const KEYS = Object.keys(P), cur = { ...P }, tgt = { ...P };
  // paws: walking order is hind left, front left, hind right, front right; running puts both fronts and both hinds together
  const feet = [['H', -1, 0, 0], ['F', -1, .25, .52], ['H', 1, .5, .08], ['F', 1, .75, .6]].map(([k, s, a, b]) => ({ f: k === 'F', s, a, b, x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, st: -1, T: .2, last: 0, mx: 0, my: 0, mz: 0, lift: 0 }));
  const S = { ph: 0, blink: 2, bl: 0, tw: 3, twE: 0, twS: 1, x: 0, z: 0, yaw: 0, v: 0, w: 0, fresh: true, bell: 0, bv: 0, fl: 0 };
  function update(dt, t, c) { // c: { x, y, z, yaw, pose, rate, ground(x, z), look:[yaw, pitch], flinch, paw:{ s, w, x, y, z }, glow, stir, calm }
    root.position.set(c.x, c.y, c.z); root.rotation.y = c.yaw; const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), fresh = S.fresh; if (fresh) { S.x = c.x; S.z = c.z; S.yaw = c.yaw; S.v = S.w = 0; }
    const dx = c.x - S.x, dz = c.z - S.z, mv = dt > 0 ? (-sy * dx - cy * dz) / dt : 0, k6 = 1 - Math.exp(-dt * 10); S.v += (clamp(mv, -80, 130) - S.v) * k6; S.w += (clamp(wrap(c.yaw - S.yaw) / Math.max(dt, .001), -6, 6) - S.w) * k6; S.x = c.x; S.z = c.z; S.yaw = c.yaw;
    Object.assign(tgt, P, POSES[c.pose]); const r = fresh ? 1 : 1 - Math.exp(-dt * (c.rate || 7)); for (const k of KEYS) cur[k] += (tgt[k] - cur[k]) * r; const p = cur, run = clamp((Math.abs(S.v) - 26) / 22, 0, 1), go = clamp(Math.abs(S.v) / 8, 0, 1);
    // little living things
    S.blink -= dt; if (S.blink < 0) { S.blink = rnd(1.8, 5.5); S.bl = 1; } S.bl = Math.max(0, S.bl - dt * 6.5); S.tw -= dt; if (S.tw < 0) { S.tw = rnd(1.4, 5); S.twE = 1; S.twS = rnd() < .5 ? 0 : 1; } S.twE = Math.max(0, S.twE - dt * 4.5); S.fl = c.flinch || 0; const fl = S.fl, br = Math.sin(t * p.bf * 2 * PI) * p.br;
    // spine
    const bend = p.bend + clamp(S.w * .075, -.24, .24) * (1 - p.tuck), gal = run * Math.sin(S.ph * 2 * PI + .6), arch = p.arch + gal * .13 + fl * .1, pit = p.pit + gal * .09, bob = (Math.sin(S.ph * 4 * PI) * .3 * (1 - run) + Math.sin(S.ph * 2 * PI + 1.8) * 1.6 * run) * go * (1 - p.tuck), wg = p.wig * Math.sin(t * 19) * (c.calm ? .5 : 1), my = p.my + bob - fl * 2.2 + (p.br > .03 ? br * 9 : 0);
    const nod = []; for (let i = 0; i < 4; i++) nod.push([pit + (1.5 - i) * arch, (i - 1.5) * bend]); // pitch and turn at each joint, hips first
    const pp = [new V3(), new V3(), new V3(), new V3()]; const st = (o, a, h, s) => { const P1 = (nod[a][0] + nod[a + 1][0]) / 2, Y = (nod[a][1] + nod[a + 1][1]) / 2; o.x += -Math.sin(Y) * Math.cos(P1) * h * s; o.y += Math.sin(P1) * h * s; o.z += -Math.cos(Y) * Math.cos(P1) * h * s; };
    pp[1].set(0, my, MZ + p.mz); st(pp[1], 1, 3.75, -1); pp[2].set(0, my, MZ + p.mz); st(pp[2], 1, 3.75, 1); pp[0].copy(pp[1]); st(pp[0], 0, 7.5, -1); pp[3].copy(pp[2]); st(pp[3], 2, 7.5, 1); pp[0].x += wg * 1.25; pp[1].x += wg * .5;
    for (let i = 0; i < 4; i++) { const b = bones[i]; b.position.copy(pp[i]); b.position.y += REST[i].y - 17.05; b.quaternion.setFromEuler(eul.set(nod[i][0], nod[i][1], p.roll + (i === 0 ? wg * .07 : 0) + (i === 0 ? 1 : -1) * Math.sin(S.ph * 2 * PI) * .05 * go * (1 - run))); const e = i > 0 ? br : br * .5; b.scale.set(1 + e, 1 + e * .8, 1); }
    // neck and head: the head is placed from the chest, but keeps its own balance
    const ch = bones[3], cyw = nod[3][1]; vb.set(p.hx, 6.2 + p.hy, -8.1 + p.hz).applyQuaternion(q2.setFromEuler(eul.set(nod[3][0] * .45, cyw, 0))); const hd = bones[B.head], nb = bones[B.neck]; hd.position.copy(ch.position).add(vb); hd.position.y += -bob * .6 + Math.sin(S.ph * 4 * PI) * .25 * go; hd.position.z += Math.sin(S.ph * 4 * PI + 1) * .35 * go * (1 - run); hd.position.y = Math.max(hd.position.y, 2.4 - c.y * 0);
    const ly = clamp(c.look?.[0] || 0, -1.15, 1.15), lp = clamp(c.look?.[1] || 0, -.75, .5), k = c.look ? 1 : 0; S.ly = fresh ? 0 : S.ly + (ly * k - S.ly) * (1 - Math.exp(-dt * 7)); S.lp = fresh ? 0 : S.lp + (lp * k - S.lp) * (1 - Math.exp(-dt * 7));
    hd.quaternion.setFromEuler(eul.set(p.hpit + S.lp - fl * .3, p.hyaw + cyw * .8 + S.ly, p.hroll + S.ly * -.12 + fl * .25)); vb.set(0, REST[B.neck].y - REST[3].y, REST[B.neck].z - REST[3].z).applyQuaternion(ch.quaternion).add(ch.position); nb.position.copy(vb); va.subVectors(hd.position, vb); { const l = va.length(); q1.setFromUnitVectors(vc.set(0, 3.6, -5.2).normalize(), va.normalize()); q2.setFromEuler(eul.set(0, S.ly * .5, 0)); nb.quaternion.copy(q1).multiply(q2); nb.position.addScaledVector(va, (l - 6.32) * .5); }
    for (const [n, s, i] of [['earL', -1, 0], ['earR', 1, 1]]) { const e = bones[B[n]], back = p.ear + fl * .9 + (S.twS === i ? Math.sin(S.twE * PI) * .28 : 0) + (c.stir > .25 && i ? Math.sin(t * 9) * .08 : 0), o = c.stir > .25 && i ? -.35 : 0; e.position.copy(vb.set(REST[B[n]].x, REST[B[n]].y - REST[B.head].y, REST[B[n]].z - REST[B.head].z).applyQuaternion(hd.quaternion)).add(hd.position); e.quaternion.copy(hd.quaternion).multiply(q1.setFromEuler(eul.set(back * .95, s * back * -.55 + o, s * back * -.55))); }
    // paws on the ground
    const duty = mix(.64, .4, run), stride = mix(clamp(9 + Math.abs(S.v) * .55, 11, 24), 46, run), v = Math.abs(S.v), adv = (v + Math.abs(S.w) * 5) * dt / stride; S.ph = (S.ph + adv) % 1; const stepping = feet.some(f => f.st >= 0), rate = adv / Math.max(dt, .001);
    for (const f of feet) {
      const b = f.f ? bones[3] : bones[0], rx = f.s * (f.f ? FTOE[0] : HTOE[0]) * mix(1, .72, clamp(v / 30, 0, 1)), rz = f.f ? FTOE[2] + (pp[3].z + 10.5) * .8 : HTOE[2] + (pp[0].z - 12) * .8, mx = rx + b.position.x * .9, hx = c.x + mx * cy + rz * sy, hz = c.z - mx * sy + rz * cy, lead = clamp(S.v / Math.max(rate, .4) * duty * .5, -15, 21), ex = hx - sy * lead + cy * S.w * .5, ez = hz - cy * lead - sy * S.w * .5;
      if (fresh || hyp(f.x - hx, f.z - hz) > 34) { f.x = hx; f.z = hz; f.y = c.ground(hx, hz); f.st = -1; }
      const ph = (S.ph + mix(f.a, f.b, run)) % 1, far = hyp(f.x - hx, f.z - hz), idle = v < 2.5 && Math.abs(S.w) < .4;
      if (f.st < 0 && p.tuck < .5) { if (!idle && ph > duty && f.last <= duty || far > (idle ? stepping ? 99 : 2.2 : 17)) { f.st = 0; f.lx = f.x; f.ly = f.y; f.lz = f.z; f.T = idle ? .2 : clamp((1 - duty) / Math.max(rate, .5), .09, .4); f.big = idle ? 1.4 : mix(p.my < 13.5 ? 1.7 : 2.5, 4.5, run); } } f.last = ph;
      if (f.st >= 0) { f.st += dt / f.T; const u = Math.min(1, f.st), e = smooth(u), gx = idle ? hx : ex, gz = idle ? hz : ez; f.x = mix(f.lx, gx, e); f.z = mix(f.lz, gz, e); f.g = c.ground(f.x, f.z); f.y = Math.max(mix(f.ly, c.ground(gx, gz), e), f.g * Math.sin(u * PI)) + Math.sin(u * PI) * f.big; f.lift = Math.sin(u * PI); if (f.st >= 1) { f.st = -1; f.y = c.ground(f.x, f.z); f.lift = 0; } } else f.lift = 0;
      // into the cat's own space, mixed with a lying or flying pose
      const wx = f.x - c.x, wz = f.z - c.z, px = f.s * (f.f ? p.fx : p.hfx), py = f.f ? p.fy : p.hfy, pz = f.f ? p.fz : p.hfz; f.mx = wx * cy - wz * sy; f.mz = wx * sy + wz * cy; f.my = f.y - c.y;
      if (p.tuck > .002) { let qx = px, qz = pz; if (p.bend) { const q = (f.f ? 1 : -1) * p.bend * 1.1, cc = Math.cos(q), ss = Math.sin(q), oz = f.f ? -6 : 6; const zz = pz - oz; qx = px * cc + zz * ss; qz = oz - px * ss + zz * cc; } f.mx = mix(f.mx, qx, p.tuck); f.my = mix(f.my, py, p.tuck); f.mz = mix(f.mz, qz, p.tuck); if (p.tuck > .5) { f.x = c.x + f.mx * cy + f.mz * sy; f.z = c.z - f.mx * sy + f.mz * cy; f.y = c.ground(f.x, f.z); f.st = -1; } }
      const pw = c.paw && f.f && c.paw.s === f.s ? c.paw.w : 0; if (pw > 0) { f.mx = mix(f.mx, c.paw.x, pw); f.my = mix(f.my, c.paw.y, pw); f.mz = mix(f.mz, c.paw.z, pw); }
      // joints
      const s = f.s, n = s < 0 ? 'L' : 'R'; T.set(f.mx, f.my + 1.3, f.mz);
      if (f.f) {
        const off = f.mz - (FTOE[2] + (pp[3].z + 10.5)), sc = p.sc * (1 - p.tuck); J.set(s * SHO[0], SHO[1] - REST[3].y, SHO[2] - REST[3].z).applyQuaternion(ch.quaternion).add(ch.position); J.y += sc * (f.st < 0 ? .75 - Math.abs(off) * .05 : -.35) * go + pw * 1.6; J.z += clamp(off * .16, -1.6, 1.6) - pw * 1.2;
        const tau = clamp(.42 - off * .05 + f.lift * -.75 + p.flat * .5, -1.1, 1.45) * (1 - pw) + pw * 1.25; A.set(T.x, T.y + Math.cos(tau) * 2.35, T.z + Math.sin(tau) * 2.35); if (A.y < 1.2) A.y = 1.2; vb.set(s * (.15 + p.tuck * .3 + pw * .5), 0, 1); limb(J, A, rest['arm' + n].l, rest['fore' + n].l, vb, Kn); if (Kn.y < 1.6) Kn.y = 1.6; aim('arm' + n, J, Kn, vb); aim('fore' + n, Kn, A, vb);
        const fp = bones[B['fpaw' + n]]; fp.position.copy(A); vc.set(T.x - A.x, T.y - A.y, T.z - A.z); if (vc.lengthSq() < .1) vc.set(0, -1, -.4); fp.quaternion.setFromEuler(eul.set(-(f.lift * .7) + pw * .9 + (.55 - Math.atan2(A.z - T.z, A.y - T.y)) * .0, Math.atan2(-(f.mx - s * 3.2) * .0, 1) + (p.tuck ? nod[3][1] * p.tuck : 0), 0)); vb.set(s * 0, 1.3 - WRI[1], FTOE[2] - WRI[2]).applyQuaternion(fp.quaternion); fp.position.copy(T).sub(vb); if (pw < .5 && p.tuck < .99) fp.position.lerp(A, .0);
      } else {
        const off = f.mz - (HTOE[2] + (pp[0].z - 12)); J.set(s * HIP[0], HIP[1] - REST[0].y, HIP[2] - REST[0].z).applyQuaternion(bones[0].quaternion).add(bones[0].position); const tau = clamp(mix(.6 - off * .055 + f.lift * -.3, 1.42, p.flat * (p.tuck > .5 ? 1 : .6)), -.55, 1.45), ml = rest['meta' + n].l; A.set(T.x, T.y + Math.cos(tau) * ml, T.z + Math.sin(tau) * ml); vb.set(s * (.18 + p.tuck * p.flat * .55), .12, -1); limb(J, A, rest['thigh' + n].l, rest['shin' + n].l, vb, Kn); aim('thigh' + n, J, Kn, vb); aim('shin' + n, Kn, A, vb); aim('meta' + n, A, T, POLE_H);
        const hp = bones[B['hpaw' + n]]; hp.position.copy(T); hp.quaternion.setFromEuler(eul.set(-(f.lift * .8) - clamp(p.hfy * .12, 0, .8) * p.tuck, p.tuck ? nod[0][1] * p.tuck : 0, 0));
      }
    }
    // tail: a chain that swings late, and rests on the floor
    { const hb = bones[0]; vb.set(0, TB[1] - REST[0].y, TB[2] - REST[0].z).applyQuaternion(hb.quaternion).add(hb.position); let ya = nod[0][1], pa = p.tp + (1 - p.tuck) * nod[0][0] * -.4 - .15 * run; const sway = p.sw * (1 + fl * 2); for (let i = 0; i < TN; i++) { const e = bones[B['t' + i]], lag = t * p.sf - i * .5; ya += p.ts + Math.sin(lag) * sway * (.35 + i * .14) - S.w * .02; pa += p.tb + (i > 5 ? Math.sin(lag * 1.3 + 1) * sway * .5 : 0); e.position.copy(vb); const dx = Math.sin(ya) * Math.cos(pa), dz = Math.cos(ya) * Math.cos(pa); let dy = Math.sin(pa); const fy = 1.35 + (i < 2 ? .5 : 0); if (vb.y + dy * TL < fy) { dy = clamp((fy - vb.y) / TL, -1, 1); pa = 0; } e.quaternion.setFromEuler(eul.set(-Math.asin(dy), Math.atan2(dx, dz), 0)); const h = Math.sqrt(Math.max(0, 1 - dy * dy)), hh = hyp(dx, dz) || 1; vb.x += dx / hh * h * TL; vb.y += dy * TL; vb.z += dz / hh * h * TL; const pf = p.puff * (i > 1 ? 1 : .5 + .5 / p.puff); e.scale.set(pf, pf, 1); } }
    // bell on its ring
    { const b = bones[B.bell]; b.position.copy(vb.set(BELL[0] - REST[B.neck].x, BELL[1] - REST[B.neck].y, BELL[2] - REST[B.neck].z).applyQuaternion(nb.quaternion)).add(nb.position); if (b.position.y < 2.2) b.position.y = 2.2; S.bv += (-S.bell * 160 - S.bv * 5 + (S.w * 6 + Math.cos(S.ph * 4 * PI) * go * 22)) * Math.min(dt, .03); S.bell += S.bv * Math.min(dt, .03); b.quaternion.setFromEuler(eul.set(0, 0, clamp(S.bell, -.9, .9))); }
    // eyes
    const op = clamp(p.lid - (p.lid > .3 ? Math.sin(S.bl * PI) : 0) - fl * .5 + (c.stir > .55 && p.lid < .2 ? .38 : 0), 0, 1); eu.lid.value = op; eu.mood.value = p.sm; eu.pup.value = clamp(p.pup + (c.glow || 0) * .3, 0, 1); eu.gaze.value.set(clamp((ly - S.ly) * -.8, -.5, .5), 0); eu.glow.value = c.glow || 0; S.fresh = false; root.updateMatrixWorld(true);
  }
  return { root, skin, eyes, update, POSES, B, bones, snap() { S.fresh = true; }, get phase() { return S.ph; }, tris: (skin.geometry.index.count + eg.index.count) / 3 };
}
