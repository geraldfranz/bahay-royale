// "Byaheng Kusina": a small wind-up jeepney that anyone can drive. The big one in the middle of the room stays what it is, a landmark and a hiding place.
import { jeepneyModel, mats } from '../sala.js';
import { group, box, at, cyl, torus, ball, bake } from '../kit.js';
import { isFree, cell, cx, cz, clearLine, nearestFree, pushOut, floorY, XL, ZL } from '../world.js';

const PI = Math.PI, hyp = Math.hypot, R = Math.random, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rr = (a, b) => a + R() * (b - a);
const K = .6, HOME = [-39, 140, 4.9]; // model scale; where it is parked at the start: x, z, heading
const TOP = 42, BACK = 15, GAS = 30, BRAKE = 62, GRIP = 5.5, AXLES = 12, WIND = 14, REWIND = 2.5; // units a second, and seconds
const HW = 4.1, FR = 10, BK = 12.4, SEAT = [-2, 3.9, .1]; // half width, nose, tail, driver's seat (right, up, forward)
const HIT = 18, HURT = [35, 80], CIRCLES = [5.9, 1.2, -3.5, -8.3], TURN = 45; // running over starts at this speed; the hull as circles along its length; how hard it is to twist
// tin that stops staples: x0 y0 f0 x1 y1 f1 (right, up, forward). The sides are open above the wall, so a driver's head and shoulders can be hit.
const TIN = [[-4.1, 1.2, -11, 4.1, 2.6, 10], [-3, 2.6, 2.9, 3, 5.5, 8.9], [-4.3, 1.2, 3, -3, 4.2, 8.6], [3, 1.2, 3, 4.3, 4.2, 8.6], [-4.1, 2.2, -9.9, -3.6, 5.6, 2.7], [3.6, 2.2, -9.9, 4.1, 5.6, 2.7], [-4, 2.2, 2.3, 4, 5.6, 2.9], [-4.4, 9, -11.2, 4.4, 9.9, 4], [-3.8, 9.9, 3.2, 3.8, 11.5, 4]];

export default X => {
  const { THREE, touch, calm } = X, J = { x: HOME[0], y: 0, z: HOME[1], h: HOME[2], vx: 0, vz: 0, st: 0, w: 0, wind: 1, driver: null, last: null, gas: 0, roll: 0, pit: 0, hop: 0, honk: -9, hornT: -9, jam: 0, lootT: 0, winder: null, press: false, tips: 0 };
  let ch = 1, sh = 0; const face = () => { ch = Math.cos(J.h); sh = Math.sin(J.h); }, wx = (r, f) => J.x + ch * r - sh * f, wz = (r, f) => J.z - sh * r - ch * f, right = (x, z) => (x - J.x) * ch - (z - J.z) * sh, ahead = (x, z) => -(x - J.x) * sh - (z - J.z) * ch;
  const speed = () => hyp(J.vx, J.vz), gap = (x, z) => { const a = Math.abs(right(x, z)) - HW, f = ahead(x, z); return Math.max(a, f - FR, -BK - f); }; // below zero: inside the hull

  /* ---- looks ---- */
  const lamps = new THREE.MeshStandardMaterial({ color: '#fff8e2', emissive: '#ffe9b0', emissiveIntensity: .15, roughness: .1 }), root = group(), tilt = group(), body = jeepneyModel({ paint: mats.blue, colour: '#1d55a8', edge: '#0c2450', third: '#c4201d', route: 'KUSINA • SALA • BALKON', name: 'BYAHENG KUSINA', lamps, loose: true }), c = mats.chrome;
  body.add(at(box(5.2, 3.4, 4, mats.blue, .5), 3.2, 4.9, -.3), at(box(5.2, 4.6, .8, mats.blue, .4), 3.2, 8, -2.4), at(torus(1.7, .2, mats.black, 28, 2 * PI, 8), 3.3, 9.7, 2.4, -.5), at(cyl(.16, .16, 2.4, c, 10), 3.3, 9.2, 3.3, -1.1), at(box(12.6, 3.2, .7, mats.blue, .2), 0, 5.2, -16.5), at(box(5, 3.6, 1.6, c, .5), 0, 5.4, -17.3)); // seat, steering wheel, tailgate with the spring box
  const key = group(0, 5.8, -18); for (const s of [-1, 1]) key.add(at(torus(1.7, .5, mats.gold, 30, 2 * PI, 12), s * 1.9, 0, -2.6)); key.add(at(cyl(.55, .55, 3.2, mats.gold, 18), 0, 0, -1, PI / 2), at(ball(.8, mats.gold, 16), 0, 0, -2.6));
  const one = group(0, 0, 0, 0, at(torus(2.05, .95, mats.rubber, 30, 2 * PI, 12), 0, 0, 0, 0, PI / 2), at(cyl(1.5, 1.5, 1.3, c, 22), 0, 0, 0, 0, 0, PI / 2), at(ball(.65, mats.red, 12), .7, 0, 0), at(ball(.65, mats.red, 12), -.7, 0, 0)); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) one.add(at(box(.1, 2.2, .3, mats.red, 0), s * .66, 0, 0, i * PI / 5)); bake(one);
  bake(body); bake(key); for (const m of [...body.children, ...one.children]) m.castShadow = [mats.blue, mats.iron, mats.yellow, mats.rubber].includes(m.material); const wheels = one.children.map(m => { const w = new THREE.InstancedMesh(m.geometry, m.material, 4); w.castShadow = m.castShadow; w.receiveShadow = true; return w; }), o3 = new THREE.Object3D(); let spin = 0, turnKey = 0;
  const setWheels = () => { for (let i = 0; i < 4; i++) { o3.position.set(i % 2 ? 6.1 : -6.1, 3, i < 2 ? 9.6 : -10.5); o3.rotation.set(spin, i < 2 ? -J.st * .5 : 0, 0, 'YXZ'); o3.updateMatrix(); for (const w of wheels) w.setMatrixAt(i, o3.matrix); } for (const w of wheels) w.instanceMatrix.needsUpdate = true; }; setWheels(); wheels.forEach(w => w.computeBoundingSphere());
  const glowT = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 64, height: 128 })); { const g = glowT.image.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 64, 128); for (const x of [20, 44]) { const q = g.createRadialGradient(x, 128, 0, x, 128, 118); q.addColorStop(0, 'rgba(255,214,140,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.beginPath(); g.moveTo(x - 4, 128); g.lineTo(x - 19, 0); g.lineTo(x + 19, 0); g.lineTo(x + 4, 128); g.fill(); } }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(26, 44).rotateX(-PI / 2).rotateY(PI).translate(0, .5, 40), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.userData.ghost = true;
  tilt.add(body, key, ...wheels); root.add(tilt, glow); root.scale.setScalar(K); root.visible = false; X.add(root);
  if (X.touch) { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.filter = 'blur(6px)'; q.fillStyle = '#000'; q.fillRect(13, 11, 38, 42); const m = new THREE.Mesh(new THREE.PlaneGeometry(32 / K, 52 / K).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.y = .06; root.add(m); } // phones keep only the room's shadows, so the jeepney brings its own
  const bar = document.createElement('div'); bar.className = 'hud'; bar.id = 'jeepw'; bar.hidden = true; bar.innerHTML = '<style>#jeepw{left:50%;bottom:18px;width:180px;margin-left:-90px;text-align:center;text-shadow:0 1px 4px #000}#jeepw i{background:var(--sun)}#jeepw i.low{background:#ff4a36}@media(orientation:portrait){#jeepw{top:58%;bottom:auto}}</style><p>Winding</p><div class="bar"><i></i></div>'; document.body.append(bar); const barI = bar.querySelector('i'); let barV = -1;

  /* ---- sounds ---- */
  X.addSound('jeepgo', (t, v, p, { hiss, tone }) => { const k = Math.min(1, speed() / TOP); tone(t, .11, 70 + 120 * k, 62 + 112 * k, .2 * v, p, 'sawtooth'); hiss(t, .03, 2400 + 1900 * k, 1700 + 1400 * k, .3 * v, p, 6); hiss(t + .04, .03, 3000 + 1900 * k, 2100 + 1400 * k, .2 * v, p, 7); });
  X.addSound('jeephorn', (t, v, p, { tone }) => [[0, 370, .1], [.15, 370, .12], [.36, 466, .08], [.46, 415, .08], [.56, 554, .24]].forEach(([d, f, l]) => { tone(t + d, l, f, f * .99, .2 * v, p, 'square'); tone(t + d, l, f * 1.26, f * 1.25, .16 * v, p, 'square'); tone(t + d, l, f / 2, f / 2, .3 * v, p, 'triangle'); }));
  X.addSound('jeepthud', (t, v, p, { hiss, tone }) => { tone(t, .16, 120, 42, .8 * v, p); hiss(t, .09, 1100, 260, .5 * v, p, .8); hiss(t + .05, .16, 3600, 2500, .16 * v, p, 6); });
  X.addSound('jeephit', (t, v, p, { hiss, tone }) => { tone(t, .22, 190, 50, .9 * v, p, 'triangle'); hiss(t, .12, 800, 240, .7 * v, p, .8); tone(t + .1, .22, 240, 520, .22 * v, p, 'triangle'); });
  X.addSound('jeepkey', (t, v, p, { hiss, tone }) => { hiss(t, .035, 2600, 1500, .45 * v, p, 5); tone(t, .04, 300 + 340 * J.wind, 240 + 300 * J.wind, .2 * v, p, 'square'); });
  X.addSound('jeeptin', (t, v, p, { hiss, tone }) => { tone(t, .1, 1500, 1200, .16 * v, p, 'triangle'); hiss(t, .05, 4200, 2400, .3 * v, p, 5); });

  /* ---- driving ---- */
  const solid = c => c.y1 > 1.6 && c.y0 < 16, near = []; let nn = 0, cX = 0, cZ = 0, cr = 0, cu = 0; // near: colliders around the hull. cX cZ: way out of the deepest contact, cr cu: where it touches, from the middle
  const gather = () => { nn = 0; for (const c of X.colliders) { const r = c.hx + c.hz + 19; if (Math.abs(c.x - J.x) < r && Math.abs(c.z - J.z) < r && solid(c)) near[nn++] = c; } };
  function deepest() {
    let best = 0; for (const f of CIRCLES) {
      const rx = -sh * f, rz = -ch * f, px = J.x + rx, pz = J.z + rz, ax = Math.abs(px) - (XL - 3), az = Math.abs(pz) - (ZL - 3); if (ax > best) { best = ax; cX = -Math.sign(px); cZ = 0; cr = rx; cu = rz; } if (az > best) { best = az; cX = 0; cZ = -Math.sign(pz); cr = rx; cu = rz; }
      for (let i = 0; i < nn; i++) { const c = near[i], dx = px - c.x, dz = pz - c.z, a = dx * c.c - dz * c.s, b = dx * c.s + dz * c.c; let ea = a - clamp(a, -c.hx, c.hx), eb = b - clamp(b, -c.hz, c.hz); const q = ea * ea + eb * eb; if (q >= HW * HW) continue; let d; if (q > 1e-9) { const m = Math.sqrt(q); d = HW - m; ea /= m; eb /= m; } else { const oa = c.hx - Math.abs(a), ob = c.hz - Math.abs(b); if (oa < ob) { ea = Math.sign(a || 1); eb = 0; d = HW + oa; } else { ea = 0; eb = Math.sign(b || 1); d = HW + ob; } } if (d > best) { best = d; cX = ea * c.c + eb * c.s; cZ = -ea * c.s + eb * c.c; cr = rx; cu = rz; } }
    } return best;
  }
  function move(dt) { // small steps from one good place to the next: when no good place is found, it stays where it was
    const n = Math.max(1, Math.ceil((speed() + Math.abs(J.w) * 12) * dt / .7)), t = dt / n; let bang = 0, d = 0;
    for (let k = 0; k < n; k++) {
      const x = J.x, z = J.z, h = J.h; J.x += J.vx * t; J.z += J.vz * t; J.h += J.w * t; face();
      for (let i = 0; i < 8; i++) { d = deepest(); if (d < .01) break; const q = cu * cX - cr * cZ, l = d / (1 + q * q / TURN); J.x += cX * l; J.z += cZ * l; J.h += q / TURN * l; face(); const vn = J.vx * cX + J.vz * cZ; if (vn < 0) { bang = Math.max(bang, -vn); J.vx -= cX * vn * 1.22; J.vz -= cZ * vn * 1.22; } }
      if (d) { J.vx *= 1 - t * .9; J.vz *= 1 - t * .9; } // scraping along
      if (d >= .01 && deepest() > .1) { J.x = x; J.z = z; J.h = h; face(); J.vx *= -.2; J.vz *= -.2; J.w = 0; bang = Math.max(bang, 6); break; }
    }
    if (bang > 9) { X.sound('jeepthud', J, Math.min(1, bang / 30)); J.hop = Math.max(J.hop, Math.min(1, bang / 34)); X.puff(wx(0, FR), 3, wz(0, FR), 6, '#e9d3ac', 5); if (J.driver?.isPlayer) X.shake(Math.min(.4, bang / 90)); }
  }
  function drive(dt, f, s) {
    const d = J.driver; let vf = -(J.vx * sh + J.vz * ch), vr = J.vx * ch - J.vz * sh; const on = d && J.wind > 0, pow = Math.min(1, .35 + J.wind * 5), old = vf; J.gas = on ? Math.abs(f) : 0;
    if (f > .05 && (on || vf < -1)) { if (vf < 0) vf = Math.min(0, vf + BRAKE * dt) + .01; else if (vf < TOP * pow * f) vf = Math.min(TOP * pow * f, vf + GAS * pow * (1.15 - vf / TOP * .75) * dt); else vf -= 14 * dt; }
    else if (f < -.05 && (on || vf > 1)) { if (vf > 0) vf = Math.max(0, vf - BRAKE * -f * dt) - .01; else vf = Math.max(BACK * f, vf - GAS * dt); }
    else { const k = (d ? 9 : 15) + Math.abs(vf) * .12; vf = Math.abs(vf) < k * dt ? 0 : vf - Math.sign(vf) * k * dt; }
    if (on) J.wind = Math.max(0, J.wind - dt / WIND * (Math.abs(f) > .05 ? 1 : Math.abs(vf) > 3 ? .4 : 0)); if (on && !J.wind && d.isPlayer) X.toast('The spring ran down. Get off and turn the key');
    J.st += (s - J.st) * (1 - Math.exp(-dt * 9)); const k = Math.abs(vf) / TOP; J.w = -vf / AXLES * Math.tan(J.st * (.62 - .24 * k)); vr *= Math.exp(-dt * GRIP); J.vx = -sh * vf + ch * vr; J.vz = -ch * vf - sh * vr;
    if (!vf && Math.abs(vr) < .2) J.vx = J.vz = J.w = 0; const x = J.x, z = J.z; if (J.vx || J.vz) { gather(); move(dt); }
    // wedged with the pedal down: hop a little to one side, but only to a place that is free
    if (on && Math.abs(f) > .3 && hyp(J.x - x, J.z - z) < 2.5 * dt) { J.jam += dt; if (J.jam > .7) { J.jam = .3; gather(); const h = J.h, X0 = J.x, Z0 = J.z; for (let i = 0; i < 10; i++) { const a = rr(-.9, .9), b = -Math.sign(f) * rr(.1, 1); J.h = h + rr(-.16, .16); J.x = X0 + ch * a - sh * b; J.z = Z0 - sh * a - ch * b; face(); if (deepest() < .02) { J.hop = Math.max(J.hop, .5); break; } J.x = X0; J.z = Z0; J.h = h; face(); } } } else J.jam = Math.max(0, J.jam - dt * 2);
    const g = (floorY(wx(0, 6), wz(0, 6)) + floorY(wx(0, -6), wz(0, -6))) / 2; J.y += (g - J.y) * (1 - Math.exp(-dt * 14)); J.pitT = (floorY(wx(0, 6), wz(0, 6)) - floorY(wx(0, -6), wz(0, -6))) / 12 + clamp((vf - old) / dt, -60, 40) * .0011; J.rollT = clamp(-J.w * vf * .0026, -.11, .11); J.vf = vf;
  }
  const sit = a => { a.x = wx(SEAT[0], SEAT[2]); a.z = wz(SEAT[0], SEAT[2]); a.y = J.y + SEAT[1]; };
  const ride = { off: a => leave(a), step(a, dt) { const I = a.in; drive(dt, clamp(I.f, -1, 1), clamp(I.s, -1, 1)); sit(a); a.vx = J.vx; a.vz = J.vz; a.vy = 0; a.px = a.pz = 0; a.ground = true; a.crouch = true; a.sprint = false; a.spr = a.push = a.landT = 0; a.fireHold = I.fire && a.slot === 'gun' ? .4 : Math.max(0, (a.fireHold || 0) - dt); if (speed() > 10) a.noise = X.G.time; } };

  /* ---- getting on and off ---- */
  const DOORS = [[-HW - 1.6, .5], [HW + 1.6, .5], [-HW - 1.6, -7], [HW + 1.6, -7], [0, -BK - 2], [-HW - 1.6, 7], [HW + 1.6, 7], [0, FR + 1.8]];
  const fits = (x, z) => { if (Math.abs(x) > XL - 1 || Math.abs(z) > ZL - 1 || !isFree(cell(x, z))) return false; for (const c of X.colliders) { if (c.y1 <= 1.35 || c.y0 >= 5) continue; const dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.c - dz * c.s) < c.hx + .66 && Math.abs(dx * c.s + dz * c.c) < c.hz + .66) return false; } return true; };
  function beside() { // free floor next to it: a door that is not blocked, or else the nearest free floor outside the hull
    for (const [r, f] of DOORS) { const x = wx(r, f), z = wz(r, f); if (fits(x, z) && X.G.reach(wx(0, clamp(f, -6, 5)), 4, wz(0, clamp(f, -6, 5)), x, 3, z)) return [x, z]; }
    for (let r = 8; r < 90; r += 4) for (let i = 0; i < 16; i++) { const k = nearestFree(J.x + Math.cos(i * PI / 8) * r, J.z + Math.sin(i * PI / 8) * r), x = cx(k), z = cz(k); if (gap(x, z) > .8 && fits(x, z)) return [x, z]; } return X.G.nearFree(0, 100);
  }
  const mount = a => { if (J.driver || a.ride || !a.alive || a.air || a.stun > 0) return false; J.driver = J.last = a; J.winder = null; Object.assign(a, { ride, slide: 0, climb: null, heal: 0, crouch: true, force: null, vy: 0 }); sit(a); X.sound('jeepkey', J, .8); if (a.isPlayer) { a.camD = 24; a.camH = 11; free = 0; if (J.tips++ < 2) X.caption(touch ? 'The stick drives and steers. Jump honks' : 'W gas, S brake and reverse, A and D steer, Space honks', '', 5); } return true; };
  function leave(a) { // also when the driver dies or something else takes them away
    const own = a.ride === ride; J.driver = null; J.gas = 0; a.camD = a.camH = 0; if (!own) return; a.ride = null; const [x, z] = beside(); a.x = x; a.z = z; a.y = floorY(x, z); a.vx = J.vx * .4; a.vz = J.vz * .4; a.vy = 0; a.crouch = false; a.ground = true; a.jeepT = X.G.time + 1.2; if (a.bot) { a.path = []; a.pi = 0; a.why = ''; a.goalWait = null; }
  }
  const honk = a => { const t = X.G.time; if (t - J.hornT < .9) return; J.hornT = t; J.honk = t + 1.6; a.noise = t; X.sound('jeephorn', J, 1); };

  /* ---- people around it ---- */
  function people(dt) {
    const G = X.G, sp = speed(); for (const a of G.actors) {
      if (!a.alive || a.air || a.ride || a.y > J.y + 10) continue; const r = right(a.x, a.z), f = ahead(a.x, a.z), g = gap(a.x, a.z); if (g > 1.6) continue;
      if (sp > HIT && a.y < J.y + 7 && g < 1.2 && !(a.jeepT > G.time) && (a.x - J.x) * J.vx + (a.z - J.z) * J.vz > 0) {
        const by = J.driver || J.last || { name: 'Lola', env: true, kills: 0, x: J.x, z: J.z }, side = Math.sign(r || R() - .5), dmg = HURT[0] + (HURT[1] - HURT[0]) * clamp((sp - HIT) / (TOP - HIT), 0, 1); a.jeepT = G.time + 1; X.sound('jeephit', a, 1); X.puff(a.x, a.y + 2, a.z, 10, '#fff1c8', 7); G.throw(a, J.vx * .75 + ch * side * 15, 15 + sp * .12, J.vz * .75 - sh * side * 15); J.vx *= .84; J.vz *= .84; J.hop = Math.max(J.hop, .5); if (by.isPlayer || a.isPlayer) X.shake(.35); G.damage(a, dmg, by, false, 'jeep'); if (plan.b === by) plan.t = 0; continue;
      }
      if (g >= .62 || a.jeepX > G.time) continue; const k = 45 * dt, ds = HW + .62 - Math.abs(r), df = FR + .62 - f, db = f + BK + .62; let m = 1e9, tx = 0, tz = 0; // out through the nearest side that leads to free floor
      for (let i = 0; i < 4; i++) { const d = i < 2 ? (i ? 2 * (HW + .62) - ds : ds) : i < 3 ? df : db; if (d >= m) continue; const s = (r < 0 ? -1 : 1) * (i ? -1 : 1), nx = i < 2 ? ch * s : i < 3 ? -sh : sh, nz = i < 2 ? -sh * s : i < 3 ? -ch : ch; if (!isFree(cell(a.x + nx * (d + .3), a.z + nz * (d + .3)))) continue; m = d; tx = nx; tz = nz; }
      if (m < 1e9) { m = Math.min(m, k); a.x += tx * m; a.z += tz * m; pushOut(a, .62, a.crouch ? 3.35 : 4.95); }
    }
  }
  // Lola's feet kick it aside, and Muning is too big to drive through
  const big = [], bump = (x, z, r, cat) => big.push({ x, z, r, cat }); let bumpT = 0;
  function giants(dt) {
    const G = X.G; big.length = 0; bumpT -= dt; for (const f of G.hook?.list || []) { if (f.name === 'lola' && f.v && f.v.t >= f.T.warn) for (const q of f.v.foot) if (q.lift < 12 && q.z < 200) for (const o of [1, 11]) bump(q.x - Math.sin(q.yaw) * o, q.z - Math.cos(q.yaw) * o, 6); if (f.name === 'cat' && !['off', 'gone', 'leap'].includes(f.S.st)) for (const o of [10, 0, -10]) bump(f.S.x - Math.sin(f.S.yaw) * o, f.S.z - Math.cos(f.S.yaw) * o, 6, 1); }
    for (const b of big) {
      const r = clamp(right(b.x, b.z), -HW, HW), f = clamp(ahead(b.x, b.z), -BK, FR), d = hyp(b.x - wx(r, f), b.z - wz(r, f)); if (d >= b.r) continue; let nx = J.x - b.x, nz = J.z - b.z; const l = hyp(nx, nz) || 1; nx /= l; nz /= l; const vn = J.vx * nx + J.vz * nz, kick = Math.max(17, -vn * .25);
      if (vn < -12) { X.sound('jeepthud', J, .8); J.hop = Math.max(J.hop, .6); if (J.driver?.isPlayer) X.shake(.3); } if (b.cat && bumpT <= 0 && J.driver && vn < -6) { bumpT = 1; G.props.find(p => p.cat)?.hurt(8, J.driver); } if (vn < kick) { J.vx += nx * (kick - vn); J.vz += nz * (kick - vn); }
      const x = J.x, z = J.z, m = Math.min(b.r - d, 40 * dt); J.x += nx * m; J.z += nz * m; face(); gather(); if (deepest() > .1) { J.x = x; J.z = z; } if (J.driver) sit(J.driver);
    }
  }
  function tidy() { // nothing may be lost under a parked jeepney
    const G = X.G; for (let i = G.loot.length - 1; i >= 0; i--) { const l = G.loot[i]; if (l.y > 3 || gap(l.x, l.z) > .9) continue; const { id, kind, x, y, z, gone, by, byT, skip, skipT, ...o } = l; let p = null; for (let k = 0; k < 14 && !p; k++) { const s = k % 2 ? 1 : -1, f = clamp(ahead(x, z), -9, 8) + (k >> 1) * 1.7 * (k & 2 ? 1 : -1), q = HW + 1.8 + (k >> 2) * .5; if (fits(wx(s * q, f), wz(s * q, f))) p = [wx(s * q, f), wz(s * q, f)]; } p ||= beside(); l.gone = true; G.loot.splice(i, 1); G.on.gone(l); G.drop(kind, p[0], 0, p[1], o); }
  }

  /* ---- bots: jump aside, walk round it, and now and then take it for a ride ---- */
  const plan = { b: null, on: false, t: 0, next: 0, e: null, look: 0, ok: true };
  const walk = (b, x, z, run) => { const I = b.in, sy = Math.sin(b.yaw), cy = Math.cos(b.yaw), l = hyp(x, z) || 1; x /= l; z /= l; I.f = -sy * x - cy * z; I.s = cy * x - sy * z; I.sprint = run && I.f > .6; };
  function cuts(r0, f0, r1, f1, m) { let a = 0, b = 1; const dr = r1 - r0, df = f1 - f0; for (let i = 0; i < 2; i++) { const o = i ? f0 : r0, d = i ? df : dr, lo = i ? -BK - m : -HW - m, hi = i ? FR + m : HW + m; if (Math.abs(d) < 1e-6) { if (o <= lo || o >= hi) return false; continue; } const p = (lo - o) / d, q = (hi - o) / d; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } return a < b; }
  function round(b, dt) { // the parked jeepney is not on the bots' map, so take them past its corners
    const G = X.G, I = b.in; if (hyp(I.f, I.s) < .1) { b.jeepN = 0; return; } const sy = Math.sin(b.yaw), cy = Math.cos(b.yaw), L = hyp(I.f, I.s), dx = (-sy * I.f + cy * I.s) / L, dz = (-cy * I.f - sy * I.s) / L, r = right(b.x, b.z), f = ahead(b.x, b.z), m = Math.min(.9, gap(b.x, b.z) - .05); let tx = b.x + dx * 14, tz = b.z + dz * 14;
    if (b.pi < b.path.length) { let p = b.path[b.pi]; const q = hyp(p[0] - b.x, p[1] - b.z) || 1; if (((p[0] - b.x) * dx + (p[1] - b.z) * dz) / q > .7) { while (gap(p[0], p[1]) < 1.7) { if (b.pi < b.path.length - 1) p = b.path[++b.pi]; else { if (b.lootT) { b.lootT.skip = b; b.lootT.skipT = G.time; b.lootT = null; } b.path = []; b.pi = 0; if (b.why === 'force') b.force = null; if (!b.target) b.last = null; b.why = ''; I.f = I.s = 0; return; } } tx = p[0]; tz = p[1]; } }
    const tr = right(tx, tz), tf = ahead(tx, tz); if (!cuts(r, f, tr, tf, m)) { b.jeepN = Math.max(0, (b.jeepN || 0) - dt); return; } let best = -1, bs = 1e9; for (let i = 0; i < 4; i++) { const qr = (HW + 2.1) * (i & 1 ? 1 : -1), qf = i & 2 ? FR + 2.1 : -BK - 2.1, x = wx(qr, qf), z = wz(qr, qf); if (!isFree(cell(x, z)) || cuts(r, f, qr, qf, m) || !clearLine(b.x, b.z, x, z)) continue; const s = hyp(qr - r, qf - f) + hyp(tr - qr, tf - qf) + (cuts(qr, qf, tr, tf, .9) ? 14 : 0) - (b.jeepC === i ? 5 : 0); if (s < bs) { bs = s; best = i; } }
    b.jeepC = best; if (best < 0) { b.jeepN = (b.jeepN || 0) + dt; if (b.jeepN > 1.2) { b.jeepN = 0; b.jeepX = G.time + 2.5; } return; } // no way round: climb through, the sides are open
    const qr = (HW + 2.1) * (best & 1 ? 1 : -1), qf = best & 2 ? FR + 2.1 : -BK - 2.1; walk(b, wx(qr, qf) - b.x, wz(qr, qf) - b.z, I.sprint || !b.target);
  }
  function dodge(b, dt, sp) {
    const G = X.G, mx = J.vx / sp, mz = J.vz / sp, dx = b.x - J.x, dz = b.z - J.z, al = dx * mx + dz * mz - FR, sd = -dx * mz + dz * mx; if (al < -8 || al > sp * 1.25 || Math.abs(sd) > 7) return false;
    if (!(b.jeepU > G.time)) { b.jeepU = G.time + 1.7; b.jeepW = G.time + rr(.25, .6); b.jeepG = J.honk > G.time || R() < .62; let s = sd < 0 ? -1 : 1; if (!isFree(cell(b.x - mz * s * 6, b.z + mx * s * 6)) && isFree(cell(b.x + mz * s * 6, b.z - mx * s * 6))) s = -s; b.jeepS = s; }
    if (!b.jeepG || G.time < b.jeepW || b.climb) return false; G.think(b, dt); const s = b.jeepS, x = -mz * s, z = mx * s, I = b.in; I.fire = I.ads = false; b.crouch = false; b.yaw += clamp(wrap(Math.atan2(-x, -z) - b.yaw), -11 * dt, 11 * dt); walk(b, x, z, true); if (al < sp * .3 && Math.abs(sd) < 5.6 && b.ground) G.jump(b); return true;
  }
  function wide(x0, z0, x1, z1) { const d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d / 4); for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (Math.abs(x) > XL - 6 || Math.abs(z) > ZL - 6) return false; for (const c of X.colliders) { if (!solid(c)) continue; const dx = x - c.x, dz = z - c.z, a = Math.abs(dx * c.c - dz * c.s) - c.hx, b = Math.abs(dx * c.s + dz * c.c) - c.hz; if (a < 4.7 && b < 4.7 && (a < 0 || b < 0 || a * a + b * b < 22)) return false; } } return true; }
  const drop = () => { if (plan.b && !plan.on && plan.b.why === 'force') plan.b.force = null; plan.b = plan.e = null; plan.on = false; plan.next = X.G.time + rr(20, 34); };
  function wish() { // someone idle and close by, and an enemy straight ahead with nothing in between
    const G = X.G; plan.next = G.time + 1.5; if (G.phase !== 'live' || J.driver || J.wind < .5 || speed() > .5 || G.time - G.t0 < 30) return; for (const b of G.actors) { if (!b.bot || !b.alive || b.air || b.ride || b.target || b.stun > 0 || b.force || b.hp < 45 || hyp(b.x - J.x, b.z - J.z) > 75) continue; for (const e of G.actors) { if (e === b || !e.alive || e.air || e.ride || e.y > 3 || G.hidden(e)) continue; const d = hyp(e.x - J.x, e.z - J.z); if (d < 45 || d > 170 || Math.abs(wrap(Math.atan2(J.x - e.x, J.z - e.z) - J.h)) > .85) continue; const l = Math.min(1, 60 / d); if (!wide(J.x, J.z, J.x + (e.x - J.x) * l, J.z + (e.z - J.z) * l)) continue; const p = beside(); Object.assign(plan, { b, e, on: false, t: G.time + 8 }); G.send(b, p[0], p[1], 8); return; } }
  }
  function pilot(b, dt) {
    const G = X.G, I = b.in, e = plan.e; if (!plan.on) { if (G.time > plan.t || J.driver || b.target && b.hurtBy === b.target || !b.alive) { drop(); return false; } if (gap(b.x, b.z) > 2.6) return false; if (!mount(b)) { drop(); return false; } plan.on = true; plan.t = G.time + 6; plan.look = 0; plan.ok = true; honk(b); }
    const sp = speed(), dx = e.x - J.x, dz = e.z - J.z, off = wrap(Math.atan2(-dx, -dz) - J.h); I.fire = I.ads = I.tap = I.sprint = false; if (G.time > plan.look) { plan.look = G.time + .12; const q = 12 + sp * .15 + sp * sp / 120; plan.ok = wide(J.x, J.z, wx(0, q), wz(0, q)); } if (!plan.ok || !e.alive || e.ride || Math.abs(off) > 1.2 || J.wind <= 0) plan.t = 0; b.yaw += clamp(wrap(J.h - b.yaw), -9 * dt, 9 * dt); b.pitch *= .9; I.s = clamp(-off * 3, -1, 1);
    if (G.time > plan.t) { I.f = sp > 3 && J.vf > 0 ? -1 : 0; I.s = 0; if (sp < 8) { leave(b); drop(); } return true; } I.f = 1; if (hyp(dx, dz) < 75) honk(b); return true;
  }

  /* ---- staples against tin ---- */
  const prop = { r: 5, get x() { return J.x; }, get y() { return J.y; }, get z() { return J.z; }, hurt(dmg) { X.sound('jeeptin', J, .8); if (J.driver || speed() > 3) J.wind = Math.max(0, J.wind - dmg * .0012); }, // shots knock some winding out of the spring
    ray(ox, oy, oz, dx, dy, dz, max) {
      const mx = J.x - ox, my = J.y + 6 - oy, mz = J.z - oz, t = mx * dx + my * dy + mz * dz, q = mx * mx + my * my + mz * mz; if (q - t * t > 210 || t < -15 || t - 15 > max) return null;
      const r = -mx * ch + mz * sh, f = mx * sh + mz * ch, u = oy - J.y, a = dx * ch - dz * sh, b = -dx * sh - dz * ch; if (Math.abs(r) < HW && f > -BK && f < 3 && u > 2.6 && u < 24) return null; // from the driver's seat, or from the camera above it
      let best = max; for (const B of TIN) { let t0 = 0, t1 = best; for (let i = 0; i < 3 && t0 < t1; i++) { const o = i ? i > 1 ? f : u : r, d = (i ? i > 1 ? b : dy : a) || 1e-9, p = (B[i] - o) / d, s = (B[i + 3] - o) / d; t0 = Math.max(t0, Math.min(p, s)); t1 = Math.min(t1, Math.max(p, s)); } if (t0 < t1 && t0 > 0) best = t0; } return best < max ? { d: best } : null;
    } };

  /* ---- hooks ---- */
  const place = () => { Object.assign(J, { x: HOME[0], z: HOME[1], h: HOME[2], y: 0, vx: 0, vz: 0, vf: 0, st: 0, w: 0, wind: 1, driver: null, last: null, gas: 0, roll: 0, pit: 0, rollT: 0, pitT: 0, hop: 0, honk: -9, hornT: -9, jam: 0, lootT: 0, winder: null }); face(); Object.assign(plan, { b: null, e: null, on: false, t: 0, next: 0 }); }; place();
  const holding = () => X.keys.KeyF || X.keys.KeyE || J.press; let free = 0, seen = 0, whirr = 0, tick = 0;
  X.tb('prompt', () => { J.press = true; }, () => { J.press = false; }); X.tb('bjump', () => { if (J.driver && J.driver === X.me) honk(X.me); });
  return {
    J, verbs: { jeep: 'ran over' },
    reset() { place(); J.press = false; root.visible = false; bar.hidden = true; }, start(G) { place(); G.props.push(prop); root.visible = true; }, phase(p) { if (p === 'plane') tidy(); },
    step(dt) {
      const G = X.G, d = J.driver; if (d && (!d.alive || d.ride !== ride)) { leave(d); if (plan.b === d) drop(); } if (!J.driver && speed() > 0) drive(dt, 0, 0); if (J.driver) { const a = J.driver; a.speed = a.dir = 0; if (!(a.fireHold > 0) && !a.ads && !(a.melee > 0)) a.face = J.h; } giants(dt); people(dt);
      const w = J.winder; if (w) { if (!w.alive || w.ride || J.driver || !holding() || J.wind >= 1 || hyp(w.x - wx(0, -BK), w.z - wz(0, -BK)) > 5.5) { if (J.wind >= 1) X.toast('Wound up. Sakay na!'); J.winder = null; } else { J.wind = Math.min(1, J.wind + dt / REWIND); w.heal = w.reload = 0; if ((tick -= dt) < 0) { tick = .11; X.sound('jeepkey', J, .7); } } }
      if (!J.driver && speed() < .1 && (J.lootT -= dt) < 0) { J.lootT = 1; if (G.phase !== 'lobby') tidy(); } if (!plan.b && G.time > plan.next) wish(); else if (plan.b && !plan.on && (!plan.b.alive || G.time > plan.t + 1)) drop();
    },
    bot(b, dt) { const G = X.G; if (plan.b === b && pilot(b, dt)) return true; if (b.ride) return false; const sp = speed(), d = hyp(b.x - J.x, b.z - J.z); if (sp > 12) return d < 80 && b.y < 6 && dodge(b, dt, sp); if (d > 32 || b.y > 6 || b.climb || b.jeepX > G.time) return false; G.think(b, dt); round(b, dt); return true; },
    control(I, dt) { const me = X.me, L = X.look; if (me?.ride !== ride) return; if (Math.abs(wrap(L.yaw - seen)) > .0008 || I.fire || I.ads) free = X.G.time + 1.2; if (X.G.time > free && J.vf > 3) L.yaw += wrap(J.h - L.yaw) * (1 - Math.exp(-dt * 2.4)); seen = L.yaw; },
    key(code) { if (code !== 'Space' || !J.driver || J.driver !== X.me) return false; honk(X.me); return true; },
    use(me) {
      if (me.ride) return me.ride === ride ? { label: J.wind > 0 ? 'Get off' : 'Get off and wind it up', run: leave, first: true } : null; if (J.driver || me.y > J.y + 3 || !me.ground || speed() > 6 || gap(me.x, me.z) > 3.4) return null;
      const back = ahead(me.x, me.z) < -BK + 1.5 && Math.abs(right(me.x, me.z)) < 5.5; if (back && J.wind < .97) return { label: J.winder === me ? 'Winding…' : 'Hold to turn the key', first: J.winder === me, run: a => { J.winder = a; tick = 0; } }; if (J.wind > .03) return { label: 'Drive the jeepney', run: mount }; return { label: 'The key is at the back', run: () => X.toast('Turn the big key at the back to wind it up') };
    },
    frame(dt, t) {
      const sp = speed(), d = J.driver, e = r => 1 - Math.exp(-dt * r); J.roll += ((calm ? 0 : J.rollT) - J.roll) * e(7); J.pit += ((calm ? J.pitT * .4 : J.pitT) - J.pit) * e(8); J.hop *= Math.exp(-dt * 7); root.position.set(J.x, J.y, J.z); root.rotation.y = J.h + PI; const b = calm || !d ? 0 : Math.sin(t * 38) * .012 * (.4 + J.gas); tilt.rotation.set(-J.pit, 0, J.roll + b * .5 + (calm ? 0 : Math.sin(t * 30) * J.hop * .05)); tilt.position.y = calm ? 0 : Math.abs(b) * 4 + J.hop * Math.abs(Math.sin(t * 22)) * 1.3;
      spin += (J.vf || 0) * dt / (3 * K); setWheels(); turnKey += dt * (J.winder ? -5 : d && J.wind > 0 ? 1 + J.gas * 5 : sp > 1 ? 1 : 0); key.rotation.z = turnKey; const lit = d ? J.wind > 0 ? 1 : .3 : 0; lamps.emissiveIntensity += ((lit ? 3.4 * lit : .15) - lamps.emissiveIntensity) * e(8); glow.material.opacity = clamp(lamps.emissiveIntensity / 3.4 - .06, 0, 1); glow.visible = glow.material.opacity > .01;
      if (X.mode !== 'pause' && (d && J.wind > 0 || sp > 2) && (whirr -= dt) < 0) { const k = Math.min(1, sp / TOP); whirr = .125 - .06 * k; X.sound('jeepgo', J, d ? .45 + .55 * k : .5 * k); }
      const show = d && d === X.me || J.winder; bar.hidden = !show; if (show && Math.abs(J.wind - barV) > .004) { barV = J.wind; barI.style.width = (J.wind * 100).toFixed(1) + '%'; barI.className = J.wind < .22 ? 'low' : ''; }
    },
    map(g) { if (!root.visible) return; g.translate(J.x, J.z); g.rotate(-J.h); g.fillStyle = '#12305f'; g.fillRect(-10, -17, 20, 34); g.fillStyle = '#4f9bff'; g.fillRect(-7.5, -14.5, 15, 29); g.fillStyle = '#ffc93c'; g.fillRect(-7.5, -8, 15, 5); g.fillStyle = '#fff'; g.fillRect(-7, -17, 4, 4); g.fillRect(3, -17, 4, 4); }
  };
};
