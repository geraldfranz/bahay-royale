// Pulbos bomb: a bottle of baby powder. It pops into a cloud that nobody can see through, bots included.
// The cloud is real volume: drawn after the corner shading, at half size, and stopped by whatever the room has in front of it.
import { powder, vcGeo, vcMat } from '../guns.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const FUSE = .95, LIFE = 11, WIDE = 16, HIGH = 11.5, CLOUDS = 5, FLY = 6, THICK = .42, BLIND = 2, BALL = .5;
const { sin, cos, min, max, hypot, floor, sqrt, random: R } = Math;

export default function (X) {
  const { THREE } = X, clouds = [], fly = [], { clamp, smoothstep: soft } = THREE.MathUtils, V3 = (...a) => new THREE.Vector3(...a);
  X.addSound('toss', (t, v, p, { hiss }) => hiss(t, .18, 500, 1900, .3 * v, p, 1.2)); X.addSound('pulbos', (t, v, p, { hiss, tone }) => { tone(t, .12, 190, 60, .7 * v, p); hiss(t, .9, 1800, 260, .7 * v, p, .6, 'lowpass'); });

  /* ---- shape: the picture and the rules use the same one ---- */
  const power = c => min(1, c.t / .5) * soft(LIFE - c.t, 0, 3), thin = c => soft(LIFE - c.t, 0, 2), rad = c => 1 - Math.exp(-c.t * 4.5) * .9; // 0..1
  const dens = (c, x, y, z) => { const r = rad(c), h = (y - c.y) / (HIGH * r); return clamp(((1 - hypot((x - c.x) / (WIDE * r), h < 0 ? h * 2.2 : h, (z - c.z) / (WIDE * r))) * 3.2 - .45 - (1 - power(c)) * 1.7) * 1.8, 0, 1) * thin(c); };
  const inside = (x, y, z) => { let k = 0; for (const c of clouds) k = max(k, dens(c, x, y, z)); return k; };
  const mine = () => { const e = X.cam.position, a = X.me, g = a?.alive && !a.air ? hypot(a.x - e.x, a.y + 3.5 - e.y, a.z - e.z) : 0, k = inside(e.x, e.y, e.z); return g > 1.6 && g < 14 ? [max(k, inside(a.x, a.y + 3, a.z)), g] : [k, 0]; }; // for the player's own camera the clear part reaches to just past the character
  const depth = (ax, ay, az, bx, by, bz) => { // how much powder lies between a and b. Someone inside still sees what is close to them
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = hypot(dx, dy, dz) || 1, e = X.cam.position, [near, gap] = ax === e.x && az === e.z ? mine() : [inside(ax, ay, az), 0]; let s = 0;
    for (const c of clouds) { const m = ((c.x - ax) * dx + (c.y - ay) * dy + (c.z - az) * dz) / l, q = (c.x - ax) ** 2 + (c.y - ay) ** 2 + (c.z - az) ** 2 - m * m; if (q > WIDE * WIDE) continue; const w = sqrt(WIDE * WIDE - q), t0 = max(0, m - w), t1 = min(l, m + w), n = 10, st = (t1 - t0) / n; if (st <= 0) continue; for (let i = 0; i < n; i++) { const t = t0 + (i + .5) * st, k = t / l; s += dens(c, ax + dx * k, ay + dy * k, az + dz * k) * st * soft(t, near * (gap + 1), near * (gap + 7) + .01); } } return s * THICK; };
  const fog = (ax, ay, az, bx, by, bz) => clouds.length > 0 && (bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2 > 49 && depth(ax, ay, az, bx, by, bz) > BLIND;

  /* ---- looks ---- */
  const lump = (f, s = 32) => { // small round billows that repeat without a seam
    const P = Array.from({ length: f ** 3 * 3 }, R), o = new Float32Array(s ** 3); let k = 0; for (let z = 0; z < s; z++) for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const px = x / s * f, py = y / s * f, pz = z / s * f, ix = floor(px), iy = floor(py), iz = floor(pz); let d = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const i = (((iz + c + f) % f * f + (iy + b + f) % f) * f + (ix + a + f) % f) * 3, u = ix + a + P[i] - px, v = iy + b + P[i + 1] - py, w = iz + c + P[i + 2] - pz; d = min(d, u * u + v * v + w * w); } o[k++] = 1 - min(1, sqrt(d)); } return o; };
  const big = lump(4), fine = lump(8), tex = new THREE.Data3DTexture(Uint8Array.from(big, (v, i) => clamp((v * .68 + fine[i] * .32) * 1.35 - .12, 0, 1) * 255), 32, 32, 32); Object.assign(tex, { format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, unpackAlignment: 1, needsUpdate: true });
  const vec4s = () => Array.from({ length: CLOUDS }, () => new THREE.Vector4()), vs = 'uniform vec2 fv;uniform mat4 cw;varying vec2 u;varying vec3 d;void main(){u=uv;d=(cw*vec4(position.xy*fv,-1.,0.)).xyz;gl_Position=vec4(position.xy,1.,1.);}', LIN = 'uniform sampler2D dp;uniform vec2 nf;float lin(vec2 p){return nf.x*nf.y/(nf.y-textureLod(dp,p,0.).x*(nf.y-nf.x));}';
  const U = { dp: { value: null }, nf: { value: new THREE.Vector2() }, fv: { value: new THREE.Vector2() }, cw: { value: new THREE.Matrix4() } }, sun = X.W.sun, S = sun.position.clone().sub(sun.target.position).normalize();
  const vol = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, ns: { value: tex }, c: { value: vec4s() }, q: { value: vec4s() }, n: { value: 0 }, eye: { value: V3() }, S: { value: S }, near: { value: 0 }, gap: { value: 0 }, t: { value: 0 }, hi: { value: V3() }, lo: { value: V3() } }, vertexShader: vs,
    fragmentShader: `${LIN}varying vec2 u;varying vec3 d;uniform highp sampler3D ns;uniform vec4 c[${CLOUDS}],q[${CLOUDS}];uniform int n;uniform vec3 eye,S,hi,lo;uniform float near,gap,t;
    void main(){float dl=length(d),end=lin(u)*dl,T=1.,sh=0.,j=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));vec3 r=d/dl,C=vec3(0.);
    for(int i=0;i<${CLOUDS};i++){if(i>=n)break;vec3 R=vec3(c[i].w,q[i].x,c[i].w),o=(eye-c[i].xyz)/R,v=r/R,s=o+v*end,l=S/R;float k=q[i].y;
      sh=max(sh,k*.42*(1.-smoothstep(.35,1.05,length(s+l*max(0.,-dot(s,l)/dot(l,l))))));
      float A=dot(v,v),B=dot(o,v),D=B*B-A*(dot(o,o)-1.);if(D<=0.)continue;D=sqrt(D);float a=max(near*(gap+1.),(-B-D)/A),b=min(end,(D-B)/A),st=(b-a)/12.;if(st<=0.)continue;
      for(int m=0;m<12;m++){float w=a+(float(m)+.15+j*.7)*st;vec3 p=o+v*w;if(p.y<0.)p.y*=2.2;float e=1.-length(p);if(e<=0.)continue;vec3 h=(eye+r*w)*vec3(.043,.05,.043)+vec3(q[i].z,-t*.018,q[i].z+t*.011);float z=textureLod(ns,h,0.).r,f=clamp((e*3.2-(1.-z)*.9-(1.-k)*1.7)*1.8,0.,1.);if(f<=0.)continue;
        f=1.-exp(-f*st*${THICK}*q[i].w*smoothstep(near*(gap+1.),near*(gap+7.)+.01,w));C+=T*f*mix(lo,hi,clamp(dot(p,S)*.45+z*.3+.3+(z-textureLod(ns,h+S*.07,0.).r)*.9,0.,1.));T*=1.-f;if(T<.012){T=0.;break;}}
      if(T<=0.)break;}
    gl_FragColor=vec4(C,1.-T*(1.-sh));}` });
  const mixm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, cl: { value: null }, was: { value: null }, all: { value: 0 }, hs: { value: new THREE.Vector2() } }, vertexShader: vs,
    fragmentShader: `${LIN}varying vec2 u;uniform sampler2D cl,was;uniform float all;uniform vec2 hs;
    void main(){vec4 s=texture2D(cl,u);if(s.a>.003){float z=lin(u),W=0.;vec2 g=u*hs-.5,b=floor(g),f=g-b;s=vec4(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1)),p=(b+o+.5)/hs,m=mix(1.-f,f,o);float w=(m.x*m.y+.02)/(.03+abs(lin(p)-z)/z);s+=textureLod(cl,p,0.)*w;W+=w;}s/=W;}
    if(all>0.)s=vec4(s.rgb+texture2D(was,u).rgb*(1.-s.a),1.);else if(s.a<.003)discard;gl_FragColor=s;}` });
  const quad = new FullScreenQuad(vol), half = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), pass = new Pass(), fru = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(V3(), WIDE + 1), black = new THREE.DataTexture(new Uint8Array(4), 1, 1); const night = [V3(.02, .023, .034), V3(.007, .008, .013)]; black.needsUpdate = true; let comp = null, T = 0;
  pass.enabled = false; pass.setSize = (w, h) => { const k = max(2, sqrt(w * h / 240000)); half.setSize(Math.ceil(w / k), Math.ceil(h / k)); mixm.uniforms.hs.value.set(half.width, half.height); };
  pass.render = (R3, out, src) => {
    const cam = X.cam, v = vol.uniforms, w = mixm.uniforms, eye = v.eye.value.copy(cam.position), auto = R3.autoClear; fru.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const l = clouds.filter(c => fru.intersectsSphere((ball.center.set(c.x, c.y, c.z), ball))).sort((a, b) => hypot(a.x - eye.x, a.z - eye.z) - hypot(b.x - eye.x, b.z - eye.z)).slice(0, CLOUDS); pass.needsSwap = false; if (!l.length && !pass.warm) return;
    l.forEach((c, i) => { const r = rad(c); v.c.value[i].set(c.x, c.y, c.z, WIDE * r); v.q.value[i].set(HIGH * r, power(c), c.s, thin(c)); }); v.n.value = l.length; [v.near.value, v.gap.value] = mine(); v.t.value = T; const dk = X.G?.dark || 0; v.hi.value.set(.86, .77, .67).lerp(night[0], dk); v.lo.value.set(.3, .235, .2).lerp(night[1], dk);
    U.dp.value = comp.renderTarget2.depthTexture; U.nf.value.set(cam.near, cam.far); U.cw.value.copy(cam.matrixWorld); U.fv.value.set(cam.projectionMatrixInverse.elements[0], cam.projectionMatrixInverse.elements[5]);
    R3.autoClear = false; quad.material = vol; R3.setRenderTarget(half); quad.render(R3); const all = src === comp.renderTarget2; w.cl.value = half.texture; w.was.value = all ? src.texture : black; w.all.value = all ? 1 : 0; quad.material = mixm; R3.setRenderTarget(all ? out : src); quad.render(R3); pass.needsSwap = all; R3.autoClear = auto; // straight over the picture, or a copy when the picture shares its depth with us
  };
  const hook = () => { if (comp || !(comp = X.comp || window.bahay?.comp)) return; comp.insertPass(pass, comp.passes.findIndex(p => p.gtaoMaterial) + 1); pass.warm = true; pass.render(X.R, comp.renderTarget1, comp.renderTarget2); X.R.setRenderTarget(null); pass.warm = pass.needsSwap = false; }; // builds its shaders before the match
  const g0 = vcGeo(powder()).translate(0, -.75, 0), m0 = vcMat(.35), cans = Array.from({ length: FLY }, () => { const m = new THREE.Mesh(g0, m0); m.visible = false; m.castShadow = true; X.add(m); return m; });
  const haze = X.$('haze'); haze.style.background = 'radial-gradient(ellipse at 50% 45%,rgba(240,226,206,.25),rgba(244,232,214,1) 78%)';

  /* ---- rules ---- */
  const ray = (f, x, y, z, l) => X.bvh.ray(f.x, f.y, f.z, x, y, z, l, false), SIDES = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
  function toss(a, to) {
    const G = X.G; if (!a.alive || a.air || a.climb || a.ride || a.stun > 0 || G.phase === 'lobby' || G.over || (a.tossT || 0) > G.time) return; if (!a.smoke) { if (a.isPlayer) X.toast('No pulbos bomb left'); return; } if (fly.length >= FLY) return;
    const y = a.y + (a.slide > 0 ? 2 : a.crouch ? 2.8 : 4.4); if (to && (fog(a.x, y, a.z, to.x, (to.y ?? a.y) + 3, to.z) || !G.actors.some(o => o !== a && o.alive && !o.air && hypot(o.x - to.x, o.z - to.z) < 14))) return; // bots: only at somebody, and not into a cloud that is already there
    a.smoke--; a.tossT = G.time + .7; if (a.healKind !== 'plate') a.heal = 0; if (a.melee <= 0) { a.melee = .34; a.struck = true; } let vx, vy, vz;
    if (to) { const k = min(1, 34 / (hypot(to.x - a.x, to.z - a.z) || 1)) * .55; vx = (to.x - a.x) * k / .8; vz = (to.z - a.z) * k / .8; vy = 16; } else { const p = clamp(a.pitch + .2, -1.5, 1.1), v = 46; vx = -sin(a.yaw) * cos(p) * v + a.vx * .5; vz = -cos(a.yaw) * cos(p) * v + a.vz * .5; vy = sin(p) * v + 3; }
    const m = cans.find(q => !q.visible), f = { m, x: a.x, y, z: a.z, vx, vy, vz, t: 0, s: R() * 6, a: 0, w: 11, on: 0 }; m.visible = true; fly.push(f); X.sound('toss', a, .8);
  }
  function step(f, dt) { // a small ball: moves only as far as the way is clear, then keeps its sides off whatever is close
    f.t += dt; f.on -= dt; f.vy -= 60 * dt; f.a += f.w * dt; const l = hypot(f.vx, f.vy, f.vz) || 1, x = f.vx / l, y = f.vy / l, z = f.vz / l, h = ray(f, x, y, z, l * dt + BALL), go = h ? max(0, h.d - BALL) : l * dt, ox = f.x, oy = f.y, oz = f.z; let tight = false; f.x += x * go; f.y += y * go; f.z += z * go;
    if (h) { const d = f.vx * h.nx + f.vy * h.ny + f.vz * h.nz, k = d < 0 ? 1.4 : 0; f.vx = (f.vx - d * h.nx * k) * .66; f.vy = (f.vy - d * h.ny * k) * .66; f.vz = (f.vz - d * h.nz * k) * .66; f.w *= .7; if (l > 9) X.sound('land', f, .35); if (h.ny > .5) f.on = .2; }
    for (const [a, b, c] of SIDES) { const q = ray(f, a, b, c, BALL); if (!q) continue; const o = ray(f, -a, -b, -c, BALL * 2), k = min(BALL - q.d, o ? max(0, (o.d - q.d) / 2) : 9); if (o && o.d + q.d < .8) tight = true; f.x -= a * k; f.y -= b * k; f.z -= c * k; if (b < 0) f.on = .2; }
    f.x = clamp(f.x, -243, 243); f.y = max(f.y, .1); f.z = clamp(f.z, -193, 193); if (tight) { f.x = ox; f.y = oy; f.z = oz; f.vx *= -.4; f.vy *= -.4; f.vz *= -.4; f.on = .2; } // a gap it does not fit in: back out
    return f.t > FUSE && (f.on > 0 || f.t > 2.4);
  }
  function pop(f) { if (clouds.length >= CLOUDS) { const o = clouds[clouds.length - CLOUDS]; o.t = max(o.t, LIFE - 1.6); } /* too many: the oldest fades early */ clouds.push({ x: f.x, y: ray(f, 0, -1, 0, 300)?.y ?? 0, z: f.z, t: 0, s: R() * 9 }); X.sound('pulbos', f, 1); X.puff(f.x, f.y + .3, f.z, 14, '#fff', 9); }

  return {
    start(G) { hook(); G.toss = toss; G.fog = fog; G.inFog = a => inside(a.x, a.y + 3, a.z) > .6; },
    reset() { clouds.length = fly.length = 0; cans.forEach(m => m.visible = false); pass.enabled = false; haze.style.opacity = 0; },
    key(c) { if (c === 'Digit3' && X.G) { toss(X.me); return true; } },
    step(dt) { for (let i = fly.length - 1; i >= 0; i--) if (step(fly[i], dt)) { const f = fly[i]; fly.splice(i, 1); f.m.visible = false; pop(f); } for (let i = clouds.length - 1; i >= 0; i--) if ((clouds[i].t += dt) > LIFE) clouds.splice(i, 1); },
    frame(dt, t) {
      T = t; for (const f of fly) { f.m.position.set(f.x, f.y, f.z); f.m.rotation.set(f.a, f.s, f.a * .4); } pass.enabled = clouds.length > 0;
      const p = X.cam.position, h = clouds.length ? inside(p.x, p.y, p.z) : 0; haze.style.opacity = (h * .3).toFixed(2); haze.style.filter = `brightness(${(1 - .9 * (X.G?.dark || 0)).toFixed(2)})`;
      const me = X.me; if (me) { X.txt('ns', me.smoke || 0); X.$('hsmoke').classList.toggle('none', !me.smoke); }
    },
    map(g) { for (const c of clouds) { g.fillStyle = `rgba(255,250,240,${(.6 * power(c)).toFixed(2)})`; g.beginPath(); g.arc(c.x, c.z, rad(c) * WIDE * .85, 0, 7); g.fill(); } },
    clouds, fly, toss, depth, pass
  };
}
