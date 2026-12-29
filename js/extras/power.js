// Power: the electric fan, the sun going down and the brownout. Shares G.dark (0..1) and gives the bots G.sight(target).
import { rnd } from '../kit.js';

const hyp = Math.hypot, sin = Math.sin, cos = Math.cos, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// Tunables. Wind speeds are units per second; people run at about 21.
const WARN = 1.5, BLOW = 14, WIND = { near: 9.5, far: 5.5, crouch: .35, slide: .5, jump: 1.5, air: 2.2 }, HEAD = { x: 98, y: 104, z: -92, mid: -.25, swing: .8, rate: .57, rest: .35 }, CORE = cos(.36), EDGE = cos(.62);
const DUSK = 95, FLICK = 1.3, OUT = 20, SIGHT = { fired: 1, lit: .8, off: .14 }, FLICKER = [1, .25, 1, .55, .1, .9, .15, .5];

export default X => {
  const { THREE, W, scene, cam, mats, calm } = X, head = W.hub.parent, tilt = head.rotation.x, B = X.bvh;
  let fanT = -1, yaw = HEAD.rest, blow = 0, humT = 0, spin = .8, ang = 0, outT = -1, hinted = false, turn = 0;

  /* ---- wind rules ---- */
  const w = { x: 0, z: 0, k: 0 }; // k: 0..1 how much of the stream reaches a point, before cover
  function wind(x, y, z) {
    const dx = x - HEAD.x, dy = y - HEAD.y, dz = z - HEAD.z, h = hyp(dx, dz) || 1, d = hyp(h, dy), c = ((dx * sin(yaw) + dz * cos(yaw)) * cos(tilt) - dy * sin(tilt)) / d; w.x = dx / h; w.z = dz / h; w.k = blow * smooth(EDGE, CORE, c); w.v = w.k * (WIND.near + (WIND.far - WIND.near) * clamp((d - 120) / 190)); return w;
  }
  const open = (x, y, z) => { const tx = HEAD.x + sin(yaw) * 14 - x, ty = HEAD.y - 5 - y, tz = HEAD.z + cos(yaw) * 14 - z, d = hyp(tx, ty, tz); return !B.ray(x, y, z, tx / d, ty / d, tz / d, d, true); };
  const lit = a => a.alive && !a.crouch && !a.air;

  addSounds();
  function addSounds() {
    X.addSound('fanclick', (t, v, p, { hiss, tone }) => { hiss(t, .03, 3200, 1800, .8 * v, p, 3); tone(t, .05, 900, 300, .4 * v, p, 'square'); for (let i = 0; i < 6; i++) { tone(t + .1 + i * .23, .6, 48 + i * 11, 54 + i * 11, v * (.06 + i * .05), p, 'triangle'); hiss(t + .1 + i * .23, .6, 220 + i * 90, 260 + i * 90, v * (.03 + i * .05), p, .7); } });
    X.addSound('fanhum', (t, v, p, { hiss, tone }) => { tone(t, 1.1, 118, 112, .26 * v, p, 'triangle'); hiss(t, 1.2, 760, 640, .34 * v, p, .5); hiss(t + .1, .9, 1700, 1200, .1 * v, p, .8); });
    X.addSound('powerdown', (t, v, p, { hiss, tone }) => { hiss(t, .06, 1800, 300, 1.1 * v, p, 1); tone(t, .16, 120, 40, 1 * v, p, 'square'); tone(t + .05, 1.5, 120, 24, .4 * v, p, 'sawtooth'); hiss(t + .05, 1.3, 900, 60, .3 * v, p, .6); });
    X.addSound('buzz', (t, v, p, { hiss, tone }) => { tone(t, .09, 120, 118, .3 * v, p, 'sawtooth'); hiss(t, .05, 5200, 3000, .25 * v, p, 4); });
    X.addSound('powerup', (t, v, p, { hiss, tone }) => { hiss(t, .05, 2600, 900, .8 * v, p, 2); tone(t, .9, 40, 120, .3 * v, p, 'sawtooth'); hiss(t, .9, 120, 1100, .25 * v, p, .7);
      for (let i = 0; i < 15; i++) { const q = t + .15 + rnd(.35), f = rnd(230, 560), z = p + rnd(-.5, .5); tone(q, .34, f, f * 1.5, .055 * v, clamp(z, -.9, .9), 'sawtooth'); tone(q + .28, rnd(.6, 1.2), f * 1.5, f * 1.15, .06 * v, clamp(z, -.9, .9), 'triangle'); } // "yehey!"
      hiss(t + .2, 1.9, 900, 1300, .42 * v, p, 1.1); hiss(t + .3, 1.6, 2100, 1700, .22 * v, p, 1.5); for (let i = 0; i < 22; i++) hiss(t + .5 + rnd(1.5), .035, rnd(1100, 2300), 900, .16 * v, clamp(p + rnd(-.6, .6), -.9, .9), 2); });
  }

  /* ---- what the wind carries ---- */
  const quads = (n, mat, col) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(n * 4), c = new Float32Array(n * 3), k = new THREE.Color(); for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) s[i * 4 + j] = rnd(); if (col) { k.set(col[Math.floor(rnd(col.length))]); k.toArray(c, i * 3); } } g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); g.setAttribute('c', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.userData.ghost = true; return X.add(m); };
  const U = { o: { value: new THREE.Vector3() }, q: { value: new THREE.Vector3() }, e: { value: new THREE.Vector3() }, d: { value: new THREE.Vector3(0, 0, 1) }, b: { value: 0 }, a: { value: 0 }, t: { value: 0 }, r: { value: 0 }, y: { value: 0 }, w: { value: 0 }, l: { value: 1 } };
  const smat = (vs, fs) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: U, vertexShader: 'attribute vec4 s;attribute vec3 c;uniform vec3 o,q,e,d;uniform float b,a,t,r,y,w,l;varying vec2 u;varying float f;varying vec3 k;' + vs, fragmentShader: 'varying vec2 u;varying float f;varying vec3 k;uniform float l;' + fs });
  // streaks close to the camera, wrapped round it
  const near = quads(110, smat(`void main(){vec3 B=vec3(80.,1.,80.),p=mod(s.xyz*B+o-e,B)-B*.5+e;p.y=b+.5+s.y*s.y*17.+sin(t*3.+s.w*40.)*.35;float D=length(p-e);vec3 h=normalize(cross(d,p-e));p+=d*position.x*(5.+s.w*8.)+h*position.y*(.03+.0024*D);u=vec2(position.x,position.y);f=a*smoothstep(40.,26.,D)*smoothstep(3.,8.,D);k=vec3(1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    'void main(){gl_FragColor=vec4(vec3(.95,.97,1.)*l,f*.6*max(0.,sin(u.x*3.14)*(1.-u.y*u.y)));}'));
  // paper, leaves and fluff
  const bits = quads(90, smat(`void main(){vec3 B=vec3(80.,1.,80.),p=mod(s.xyz*B+q-e,B)-B*.5+e;float g=t*(3.+s.w*5.)+s.x*50.;p.y=b+.35+abs(sin(t*(1.1+s.w)+s.z*30.))*(1.+s.y*9.);p.x+=sin(g*.4)*1.2;p.z+=cos(g*.35)*1.2;float D=length(p-e),z=.17+s.w*s.w*.36;vec3 m=vec3(cos(g),sin(g)*.7,sin(g*.8)),n=normalize(cross(m,vec3(.3,cos(g*.7),.5)));p+=normalize(m)*(position.x-.5)*z*2.4+n*position.y*z;u=vec2(position.x*2.-1.,position.y);f=a*smoothstep(40.,30.,D)*smoothstep(2.5,5.,D);k=c*(.6+.4*abs(n.y));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    'void main(){if(f<.03||abs(u.y)>1.-u.x*u.x*.75)discard;gl_FragColor=vec4(k*l,min(1.,f*1.3));}'), ['#fff7e2', '#fff7e2', '#f2dfb4', '#7fa04a', '#b98a3a', '#e9e4da']);
  // the stream itself, seen from across the room
  const flow = quads(200, smat(`vec3 at(float D){float Y=y-w*D/110.,A=(s.y-.5)*1.05,V=(s.z-.5)*.8+${tilt.toFixed(2)};vec3 p=vec3(${HEAD.x}.,${HEAD.y}.,${HEAD.z}.)+vec3(sin(Y+A)*cos(V),-sin(V),cos(Y+A)*cos(V))*(D+13.);p.y=max(p.y,1.2+s.w*7.);return p;}
    void main(){float D=fract(s.x+t*.36)*300.;vec3 p=at(D),n=at(D+24.),m=mix(p,n,position.x),z=cross(normalize(n-p),normalize(m-e));float E=length(m-e);m+=normalize(z)*position.y*(.06+E*.0019);u=vec2(position.x,position.y);k=vec3(1.);f=r*smoothstep(0.,20.,D)*smoothstep(300.,200.,D)*smoothstep(10.,40.,E);if(abs(m.x)>248.||m.z>198.)f=0.;gl_Position=projectionMatrix*viewMatrix*vec4(m,1.);}`,
    'void main(){gl_FragColor=vec4(vec3(.95,.97,1.)*l,f*.42*max(0.,sin(u.x*3.14)*(1.-u.y*u.y)));}'));

  /* ---- phone lights ---- */
  const spot = new THREE.SpotLight('#fff0d2', 0, 150, .5, .8, 1.25); X.add(spot.target); X.add(spot); // always visible at intensity 0, so no shader is ever rebuilt
  const add = (g, vs, fs) => { const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;varying float f;varying vec3 k;void main(){u=uv;k=instanceColor;f=1.;' + vs + '}', fragmentShader: 'varying vec2 u;varying float f;varying vec3 k;void main(){' + fs + '}' }), 10); for (let i = 0; i < 10; i++) m.setColorAt(i, new THREE.Color()); m.frustumCulled = false; m.visible = false; m.userData.ghost = true; return X.add(m); };
  const cone = add(new THREE.ConeGeometry(4.6, 15, 20, 1, true).translate(0, -7.5, 0).rotateX(Math.PI / 2), 'vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);f=pow(abs(dot(n,normalize(p.xyz))),1.4)*smoothstep(2.,9.,-p.z);gl_Position=projectionMatrix*p;', 'gl_FragColor=vec4(k*f*pow(max(u.y,0.),1.6)*.5,1.);');
  const pool = add(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), 'gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);', 'float r=length(u-.5)*2.;gl_FragColor=vec4(k*.3*pow(max(0.,1.-r),1.3),1.);'); pool.material.polygonOffset = true; pool.material.polygonOffsetFactor = -3;
  const glow = add(new THREE.PlaneGeometry(2, 2), 'vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*(1.1+.012*-p.z);p.z+=.5;gl_Position=projectionMatrix*p;', 'float r=length(u-.5)*2.;gl_FragColor=vec4(k*(pow(max(0.,1.-r),3.)*1.1+smoothstep(.2,.08,r)*2.),1.);');
  const o3 = new THREE.Object3D(), col = new THREE.Color(), TINT = ['#fff0d2', '#d6e6ff', '#ffe2b0', '#e4f2ff', '#fff6e6'].map(c => new THREE.Color(c)), mz = new THREE.Vector3(), at0 = new THREE.Vector3(), flashC = new THREE.Color('#ffb35c'); let warm = 3, ff = 0, torch = 0, see = 0, rayT = 0, lee = 1;

  /* ---- daylight ---- */
  const hemi = scene.children.find(o => o.isHemisphereLight); let screen = null, sky = null; W.S.traverse(o => { const m = o.material; if (m?.isMeshBasicMaterial && m.color.r > 2) sky = m; if (m?.emissiveMap && m.emissiveIntensity === 1.5) screen = m; });
  scene.traverse(o => { const m = o.material; if (m?.uniforms !== W.shaft && m?.uniforms !== W.dust || m.uniforms.g) return; m.uniforms.g = { value: new THREE.Vector3(1, 1, 1) }; m.fragmentShader = 'uniform vec3 g;' + m.fragmentShader.replace(',1.);}', ',1.);gl_FragColor.rgb*=g;}'); m.needsUpdate = true; });
  const rgb = c => new THREE.Color(c).toArray(), now = () => [...W.sun.color.toArray(), W.sun.intensity, ...hemi.color.toArray(), ...hemi.groundColor.toArray(), hemi.intensity, W.top.intensity, scene.environmentIntensity, X.exposure, W.shaft.k.value, 1, 1, 1, 1, ...mats.louvre.emissive.toArray(), mats.louvre.emissiveIntensity, mats.curtain.emissiveIntensity, ...(sky ? sky.color.toArray() : [0, 0, 0]), mats.bulb.emissiveIntensity, screen?.emissiveIntensity ?? 0];
  // sun, sky, ground, top bulb, reflections, exposure, shaft, shaft tint, bounce, louvre, curtain, outside, bulb, TV
  const key = (sun, si, sky, gr, hi, top, env, ex, k, tint, bo, lo, li, cu, bg, bulb = 5, tv = 1.5) => [...rgb(sun), si, ...rgb(sky), ...rgb(gr), hi, top, env, ex, k, ...tint, bo, ...rgb(lo), li, cu, ...bg, bulb, tv];
  const day = now(), DAY = [[0, day], [.1, day],
    [.5, key('#ff9a48', 15, '#ffe0c0', '#9c6048', .62, 1.2, 1.02, 1.08, .04, [1.1, .8, .5], .95, '#ffc27a', .4, .2, [2.7, 1.6, .75])],
    [.76, key('#ff5a20', 9, '#e8b8b8', '#8a5048', .52, 1.35, .8, 1.1, .036, [1.2, .5, .32], .85, '#ff8a4a', .36, .16, [1.9, .72, .42])],
    [1, key('#6f92e6', 2.2, '#8fa4e0', '#6e5a5c', .56, 1.8, .56, 1.14, .012, [.4, .75, 2.4], .85, '#5a7ad0', .16, .05, [.13, .19, .46])]];
  const NIGHT = key('#7f9ff2', 2.6, '#5272d0', '#28346c', .5, 0, .07, 1.2, .014, [.36, .7, 2.5], 0, '#4a68c8', .12, .03, [.05, .08, .24], 0, 0), S = new Float64Array(day.length);
  function light(k, d) { // k: how late it is, d: how dark the brownout makes it
    let i = 0; while (i < DAY.length - 2 && k > DAY[i + 1][0]) i++; const [a, p] = DAY[i], [b, q] = DAY[i + 1], u = clamp((k - a) / (b - a)); for (let j = 0; j < S.length; j++) { const v = p[j] + (q[j] - p[j]) * u; S[j] = v + (NIGHT[j] - v) * d; }
    W.sun.color.fromArray(S, 0); W.sun.intensity = S[3]; hemi.color.fromArray(S, 4); hemi.groundColor.fromArray(S, 7); hemi.intensity = S[10]; W.top.intensity = S[11]; scene.environmentIntensity = S[12]; X.exposure = S[13]; W.shaft.k.value = S[14]; W.shaft.g?.value.set(S[15], S[16], S[17]); W.dust.g?.value.set(S[15], S[16], S[17]).multiplyScalar(.35 + .65 * Math.min(1, S[14] / .034)); mats.louvre.emissive.fromArray(S, 19); mats.louvre.emissiveIntensity = S[22]; mats.curtain.emissiveIntensity = S[23]; sky?.color.fromArray(S, 24); mats.bulb.emissiveIntensity = S[27]; if (screen) screen.emissiveIntensity = S[28];
  }

  const bulbNow = () => outT < 0 ? 1 : outT < FLICK ? calm ? 1 - outT / FLICK : FLICKER[Math.floor(outT / FLICK * FLICKER.length)] : 0;
  return {
    reset() { fanT = outT = -1; blow = ff = torch = see = turn = 0; lee = 1; spin = .8; yaw = HEAD.rest; head.rotation.y = yaw; near.visible = bits.visible = flow.visible = cone.visible = pool.visible = glow.visible = false; spot.intensity = 0; if (X.G) { X.G.dark = 0; X.G.sight = null; } light(0, 0); },
    start(G) { G.dark = 0; G.sight = o => G.dark < .5 ? 1 : G.time - o.noise < 1.2 ? SIGHT.fired : lit(o) ? SIGHT.lit : SIGHT.off; const h = G.hidden; G.hidden = a => h(a) || G.dark > .5 && a.alive && !a.air && a.crouch && G.time - a.noise > .6; },
    pre(dt) {
      const G = X.G; if (fanT < 0 || !G) return; fanT += dt; const on = fanT > WARN && fanT < WARN + BLOW, f = Math.max(0, fanT - WARN), y0 = yaw; blow = clamp(blow + (on ? dt / .7 : -dt / 1.1));
      if (on) { yaw = HEAD.mid + HEAD.swing * sin(2.293 + f * HEAD.rate); humT -= dt; if (humT <= 0) { humT = .42; X.sound('fanhum', HEAD, .3 + .6 * blow); } } turn = (yaw - y0) / dt; if (!on && fanT > WARN && blow <= 0) { fanT = -1; return; }
      if (blow <= 0) return; const st = Math.round(G.time * 60), A = G.actors;
      for (let i = 0; i < A.length; i++) { const a = A[i]; if (!a.alive || a.air === 'seat' || a.climb || a.ride) { a.lee = 0; continue; } const y = a.y + 2.6; wind(a.x, y, a.z); if (w.k < .02) continue; if ((st + i) % 10 === 0 || a.lee === undefined) a.leeT = open(a.x, y, a.z) ? 1 : 0; a.lee = (a.lee || 0) + ((a.leeT || 0) - (a.lee || 0)) * Math.min(1, dt * 7);
        const m = w.v * a.lee * (a.air ? WIND.air : !a.ground ? WIND.jump : a.slide > 0 ? WIND.slide : a.crouch ? WIND.crouch : 1); G.push(a, w.x * m, w.z * m); } // the engine moves everyone with collision, in the air too
    },
    step(dt) {
      const G = X.G; if (outT < 0) return; const t0 = outT; outT += dt;
      if (outT < FLICK) { const n = FLICKER.length, i = Math.floor(outT / FLICK * n); if (i !== Math.floor(t0 / FLICK * n) && FLICKER[i] < .6) X.sound('buzz', { x: 20, z: 40 }, .8); G.dark = 0; }
      else if (outT < FLICK + OUT) { if (t0 < FLICK) { X.sound('powerdown', { x: 20, z: 40 }, 1); X.shake(.15); X.caption('Ay, brownout! Stay close to a light', 'BROWNOUT!', 3.4); } G.dark = Math.min(1, G.dark + dt / .3); if (!hinted && outT > FLICK + 5) { hinted = true; X.toast(X.touch ? 'Tap Slide to duck, switch your light off and hide' : 'Crouch to switch your light off and hide'); } }
      else { if (t0 < FLICK + OUT) { X.sound('powerup', { x: 20, z: 40 }, 1); X.caption('The power is back', 'May kuryente na!', 3); } G.dark = Math.max(0, G.dark - dt / (calm ? 1.2 : .16)); if (G.dark <= 0) outT = -1; }
    },
    frame(dt, t) {
      const G = X.G, me = X.me; if (!G) return; const dk = clamp(G.dark || 0), d = Math.max(dk, 1 - bulbNow() * (outT < FLICK + OUT ? 1 : 0) - (outT >= FLICK + OUT ? 1 : 0)), late = G.phase === 'lobby' ? 0 : clamp((G.time - G.t0) / DUSK), E = 1 - Math.exp(-dt * 5); light(late, d);
      // blades and head
      const want = dk > .1 ? 0 : fanT > .1 && fanT < WARN + BLOW ? 21 : .8; spin += (want - spin) * (1 - Math.exp(-dt * (want > spin ? 1.6 : .8))); ang -= spin * dt * (calm ? .15 : 1); W.hub.rotation.z = ang; head.rotation.y = yaw;
      // what the wind carries
      const bl = blow > .01, e = cam.position; near.visible = bits.visible = bl && see > .02; flow.visible = bl;
      if (bl) { wind(e.x, Math.max(2, e.y), e.z); if ((rayT -= dt) < 0) { rayT = .15; lee = open(e.x, e.y, e.z) ? 1 : 0; } see += (w.k * lee - see) * E; U.a.value = see; U.r.value = blow; U.t.value = t % 3600; U.e.value.copy(e); U.d.value.set(w.x, 0, w.z); U.b.value = me?.alive && !me.air ? me.y : Math.max(0, e.y - 5); U.y.value = yaw; U.w.value = turn; U.l.value = (1 - .25 * late) * (1 - .8 * d); const mv = (v, s) => { v.x = (v.x + w.x * s * dt) % 80; v.z = (v.z + w.z * s * dt) % 80; }; mv(U.o.value, calm ? 45 : 85); mv(U.q.value, calm ? 20 : 38); } else see = 0;
      // a shot lights up the room for a moment
      const b = W.bounce; if (d > .3) { let bd = 170, s = null; for (const a of G.actors) if (a.alive && a.flash > 0) { const q = hyp(a.x - e.x, a.z - e.z) * (a === me ? .1 : 1); if (q < bd) { bd = q; s = a; } } if (s) { ff = 1; s.fig.flash.getWorldPosition(mz); if (hyp(mz.x - s.x, mz.z - s.z) > 6) mz.set(s.x - sin(s.yaw) * 2, s.y + 3.6, s.z - cos(s.yaw) * 2); at0.copy(mz); at0.y += 1.2; } else ff *= Math.exp(-dt * 11); if (ff > .02) { b.position.copy(at0); b.color.copy(flashC); b.intensity = (calm ? 200 : 720) * ff * d; } else b.intensity = 0; } else { ff = 0; if (b.intensity > 300) b.intensity *= S[18]; }
      // phone lights
      const mine = me && lit(me) && dk > .3 && X.mode !== 'end' ? dk : 0; torch += (mine - torch) * (1 - Math.exp(-dt * 16)); spot.intensity = torch < .01 ? 0 : 620 * torch;
      if (torch > .01) { const L = X.look, cp = cos(L.pitch), rx = cos(L.yaw), rz = -sin(L.yaw); spot.position.set(me.x + rx * .9 - sin(L.yaw) * 1.2, me.y + 3.7, me.z + rz * .9 - cos(L.yaw) * 1.2); spot.target.position.set(spot.position.x - sin(L.yaw) * cp * 40, spot.position.y + sin(L.pitch - .1) * 40, spot.position.z - cos(L.yaw) * cp * 40); }
      let n = 0; if (dk > .02) for (let i = 0; i < G.actors.length && n < 10; i++) { const a = G.actors[i]; a.torch = (a.torch || 0) + ((lit(a) ? dk : 0) - (a.torch || 0)) * (1 - Math.exp(-dt * 14)); if (a.torch < .02 || !a.alive || a === me && !me.fig.root.visible) continue; const fx = -sin(a.face), fz = -cos(a.face), x = a.x + fx * 1.1 - fz * .8, z = a.z + fz * 1.1 + fx * .8, y = (a.sy ?? a.y) + 3.1; col.copy(TINT[i % 5]).multiplyScalar(a.torch * (a === me ? .3 : 1));
        o3.position.set(x, y, z); o3.rotation.set(-.16, a.face, 0, 'YXZ'); o3.scale.setScalar(1); o3.updateMatrix(); cone.setMatrixAt(n, o3.matrix); glow.setMatrixAt(n, o3.matrix); o3.position.set(a.x + fx * 11, (a.sy ?? a.y) + .1, a.z + fz * 11); o3.rotation.set(0, a.face, 0); o3.scale.set(5.2, 1, 9); o3.updateMatrix(); pool.setMatrixAt(n, o3.matrix); for (const m of [cone, glow, pool]) m.setColorAt(n, col); n++; }
      for (const m of [cone, glow, pool]) { m.visible = n > 0; m.count = n; if (n) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
      if (warm > 0) { warm--; U.a.value = U.r.value = 0; near.visible = bits.visible = flow.visible = true; o3.position.set(0, -50, 0); o3.updateMatrix(); for (const m of [cone, glow, pool]) { m.setMatrixAt(0, o3.matrix); m.visible = true; m.count = 1; } } // draw everything once in the lobby, so no shader is built in the middle of a fight
    },
    map(g) { if (blow < .05) return; g.translate(HEAD.x, HEAD.z); g.rotate(-yaw); g.fillStyle = `rgba(190,230,255,${.3 * blow})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(-170, 290); g.lineTo(170, 290); g.fill(); },
    events: {
      fan: { get busy() { return fanT >= 0; }, start(G) { if (outT >= 0) return; fanT = 0; blow = 0; humT = 0; for (const a of G.actors) a.lee = undefined; X.sound('fanclick', HEAD, 1); X.caption('Someone turned on the fan', 'Kapit lang!', 3); } },
      brownout: { get busy() { return outT >= 0; }, start() { if (fanT >= 0) fanT = Math.max(fanT, WARN + BLOW); outT = 0; } }
    }
  };
};
