// Lola is home: she walks through the sala, looks for the little people and throws her tsinelas. Late in the match she sweeps the edges of the room.
import { rnd } from '../kit.js';
import { isDark, isFree, cx, cz, cell, clearLine, floorY, GW, GH } from '../world.js';
import { LEAVES } from '../hiding.js';
import { plan, prepare, high, inFoot, DOOR } from './lola-walk.js';
import { makeLola } from './lola-model.js';
import { hush, talking, whenHeard } from '../sound.js';

const R = Math.random, PI = Math.PI, hyp = Math.hypot, rr = (a, b) => a + R() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (x, a = 0, b = 1) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k;
export const T = { // everything worth tuning
  warn: 3.4, pace: .8, sweepPace: .6, step: 60, spot: 30, see: .7, track: 30, lead: .4, aim: 1.5, throws: 6, each: 2, cool: .15, turn: 130, again: .35, core: 12, edge: 18, coreHit: 70, edgeHit: 32,
  stripe: 1.5, stroke: 1.15, broom: 12, half: 22, ring: 130, grace: 5, dust: 3, hide: .4, dodge: .3
};
const MID = [0, 20], AIR = .7, OUT = .45; // the middle of the floor; share of a step spent in the air; when the slipper leaves her hand
const WALKS = [[[-60, 132], [-74, 78], [-28, 60], [8, 26], [60, 24], [106, 62], [118, 95], [85, 130]], [[85, 130], [118, 92], [106, 60], [58, 28], [38, -34], [-6, 2], [-70, 18], [-74, 78], [-60, 132]], [[85, 130], [118, 92], [150, 45], [145, -35], [98, 6], [50, 30], [-24, 58], [-74, 78], [-60, 132]], [[-60, 132], [-114, 112], [-126, 52], [-106, 10], [-52, 8], [-30, 58], [-74, 78], [-60, 132]]];
const SWEEP = [[110, 130], [150, 47, -PI / 2], [150, -28, -.75], [60, -28], [-20, -2], [-112, 14, 1.35], [-112, 118, 2.3]];
const STROKES = [[[196, 90], [180, -40]], [[220, -92], [130, -108]], [[-153, 84], [-132, -14]], [[-189, 165], [-99, 151]]]; // lanes with nothing big in them, one for each stop

export default X => {
  prepare(X.bvh); const L = makeLola(X), routes = WALKS.map(plan), sweepRoute = plan(SWEEP), { bvh } = X, ME = { name: 'Lola', env: true, kills: 0, x: 0, z: 0 };
  const cover = []; for (let i = 0; i < GW * GH; i++) if (isFree(i) && isDark(cx(i), cz(i))) cover.push([cx(i), cz(i)]); for (const l of LEAVES) cover.push([l[0], l[1]]);
  const strokes = STROKES.map(([a, b]) => { // the broom hops over what stands in its way
    const dx = b[0] - a[0], dz = b[1] - a[1], len = hyp(dx, dz), ux = dx / len, uz = dz / len, n = 40, h = []; for (let i = 0; i <= n; i++) { let m = 0; for (let w = -10; w <= 10; w += 2.5) for (let l = -7; l <= 7; l += 3.5) m = Math.max(m, high(a[0] + dx * i / n + ux * l - uz * w, a[1] + dz * i / n + uz * l + ux * w)); h.push(m < 1.4 ? 0 : Math.min(48, m)); }
    const wide = h.map((_, i) => Math.max(...h.slice(Math.max(0, i - 2), i + 3))), y = wide.map((_, i) => { const s = wide.slice(Math.max(0, i - 2), i + 3); return s.reduce((p, q) => p + q, 0) / s.length; }); return { a, b, len, ux, uz, yaw: Math.atan2(-ux, -uz), y, n }; });
  let v = null, G = null, ring = 0, tick = 0, lying = [], dang = [], id = 0, said = 0;

  /* ---- sounds ---- */
  X.addSound('lstep', (t, v, p, { hiss, tone }) => { tone(t, .16, 74, 34, .95 * v, p); hiss(t, .09, 320, 90, .5 * v, p, .7, 'lowpass'); hiss(t + .11, .045, 1500, 700, .42 * v, p, 1.2); tone(t + .11, .05, 240, 120, .2 * v, p); });
  X.addSound('lwhoosh', (t, v, p, { hiss }) => { for (let i = 0; i < 4; i++) hiss(t + i * .2, .17, 380 + i * 90, 1100 + i * 160, (.22 + i * .13) * v, p, 1.3); });
  X.addSound('lslap', (t, v, p, { hiss, tone }) => { hiss(t, .07, 3200, 700, 1.3 * v, p, .5); tone(t, .2, 150, 40, 1.1 * v, p); hiss(t + .02, .22, 700, 160, .5 * v, p, .7, 'lowpass'); });
  X.addSound('lswish', (t, v, p, { hiss }) => { hiss(t, .95, 1700, 4200, .5 * v, p, .8); hiss(t + .05, .8, 5200, 2600, .3 * v, p, 1.4); });

  // what she says, see LINES in sound.js. One line at a time: a more important one cuts her off, a less important one is not said
  let rank = 0; const say = (n, at, r, cap) => { if (talking() && r <= rank) { if (r > 2) cap?.(); return false; } rank = r; X.sound(n, at, 2.4); if (cap) whenHeard(cap); return true; };
  new MutationObserver(() => { if (document.body.dataset.mode === 'pause' || document.body.dataset.mode === 'menu') hush(); }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });

  /* ---- who can be seen, who can be hit ---- */
  const open = (x, y, z, X1, Y1, Z1) => { const dx = X1 - x, dy = Y1 - y, dz = Z1 - z, d = hyp(dx, dy, dz) || 1; return !bvh.ray(x, y, z, dx / d, dy / d, dz / d, d, true) && !bvh.cloth.ray(x, y, z, dx / d, dy / d, dz / d, d, true); };
  const roofed = (a, h) => !open(a.x, a.y + 2, a.z, a.x, a.y + h, a.z), here = a => a.alive && !a.air;
  const plain = a => !G.hidden(a) && !roofed(a, 118) && open(a.x, a.y + (a.crouch ? 3 : 4.4), a.z, v.ex, v.ey, v.ez); // in the open, as she sees it
  const hit = (a, dmg, what, x, z) => { ME.x = x; ME.z = z; G.damage(a, dmg, ME, false, what); };
  const shake = (x, z, n) => { const m = X.me; if (m) X.shake(n / (1 + (hyp(m.x - x, m.z - z) / 48) ** 2)); }, tell = (a, small, big, s) => { if (a === X.me && a.alive) X.caption(small, big, s); }, onFloor = (x, z) => Math.max(0, bvh.ray(x, 120, z, 0, -1, 0, 130)?.y ?? 0);

  function begin(g, kind) {
    G = g; ME.kills = 0; const sweep = kind === 'sweep'; let S = sweepRoute; if (!sweep) { const near = r => G.actors.reduce((s, a) => s + (here(a) && r.some(p => p.z < 190 && hyp(p.x - a.x, p.z - a.z) < 60) ? a.isPlayer ? 2 : 1 : 0), 0), c = routes.slice().sort(() => R() - .5); S = near(c[0]) >= near(c[1]) ? c[0] : c[1]; }
    const foot = s => ({ x: s.x, z: s.z, yaw: s.yaw, lift: 0, u: 1, down: 9, rise: 0, from: s, to: s }), f = [S[0], S[1]].sort((a, b) => a.side - b.side).map(foot);
    v = { kind, S, i: 2, u: 1, t: 0, pace: sweep ? T.sweepPace : T.pace, foot: f, x: DOOR.x, z: 236, yaw: 0, look: false, gaze: { x: DOOR.x, z: 150 }, tx: DOOR.x, tz: 120, ex: 0, ey: 134, ez: 0, who: null, whoT: 0, seen: new Map(), hits: new Map(), throws: 0, cool: 1.5, th: null, st: null, stops: 0, broom: { x: DOOR.x, y: 14, z: 230, dx: 1, dz: 0 }, tap: 0, scan: 0, mad: 0, over: false }; dang.length = 0;
    X.caption(sweep ? 'She is going to sweep the edges. Go to the middle' : 'Hide or keep moving', sweep ? 'Lola has the broom' : 'Lola is coming', 3.6);
    for (const p of v.foot) { const q = { r: 5, get x() { return p.x; }, get z() { return p.z; }, y: 2, ray: (ox, oy, oz, dx, dy, dz, max) => leg(p, ox, oy, oz, dx, dy, dz, max), hurt: (d, by) => { if (!v || v.mad > 0) return; v.mad = 4; v.who = by; v.whoT = 3; v.tx = by.x; v.tz = by.z; say('lola-aray', p, 3, () => tell(by, 'You hit Lola. Now she is looking at you', 'Aray ko!', 2.4)); } }; (v.props ||= []).push(q); G.props.push(q); }
  }
  const leg = (f, ox, oy, oz, dx, dy, dz, max) => { const px = ox - f.x, pz = oz - f.z, a = dx * dx + dz * dz, b = px * dx + pz * dz, q = b * b - a * (px * px + pz * pz - 26); if (a < 1e-6 || q < 0) return null; const d = (-b - Math.sqrt(q)) / a; return d > 0 && d < max && oy + dy * d < 48 && oy + dy * d > f.lift ? { d } : null; };
  const end = () => { if (v && G) for (const p of v.props) { const i = G.props.indexOf(p); if (i >= 0) G.props.splice(i, 1); } v = null; dang.length = 0; };

  /* ---- walking ---- */
  function land(f, s) {
    f.x = s.x; f.z = s.z; f.yaw = s.yaw; f.lift = 0; f.u = 1; f.down = 0; f.rise = 0; const S = Math.sin(s.yaw), C = Math.cos(s.yaw), mx = s.x - S * 6, mz = s.z - C * 6; X.sound('lstep', { x: mx, z: mz }, .95); shake(mx, mz, .42); if (s.z > 192) return;
    for (let i = 0; i < 5; i++) { const q = i % 2 ? 1 : -1, l = 4 - i * 5; X.puff(s.x + C * 5 * q + S * l, .3, s.z - S * 5 * q + C * l, 3, '#cdb08a', 4); }
    for (const a of G.actors) if (here(a) && a.y < 6 && inFoot(s, a.x, a.z, .4)) { const q = C * (a.x - s.x) - S * (a.z - s.z) < 0 ? -1 : 1; hit(a, T.step, 'lolastep', mx, mz); if (a.alive) { G.throw(a, C * q * 30, 17, -S * q * 30); tell(a, 'Watch for the shadow of her foot', 'Naapakan!', 1.8); } }
  }
  function walk(dt) {
    const w = v, hold = w.th && w.th.t < .8 || w.st, S = w.S; for (const f of w.foot) if (f.u >= 1) f.down += dt;
    const next = S[w.i], stay = w.foot[next ? next.side < 0 ? 0 : 1 : 0], go = next && !hold && w.u > OUT; // the foot that moves next gets its heel up first
    const mover = w.u < 1 && next ? w.foot[next.side < 0 ? 0 : 1] : null;
    if (w.u < 1) {
      w.u += dt / w.pace; const k = Math.min(1, w.u / AIR); if (mover.u < 1) { const e = sm(clamp((k - .09) / .82, 0, 1)); // up first, then across, then straight down
        mover.u = Math.min(k, .9999); mover.x = mix(mover.from.x, next.x, e); mover.z = mix(mover.from.z, next.z, e); mover.yaw = mover.from.yaw + wrap(next.yaw - mover.from.yaw) * e; mover.lift = next.lift * Math.pow(Math.sin(PI * k), .5); if (k >= 1) land(mover, next); }
      const after = S[w.i + 1], o = after && w.foot[after.side < 0 ? 0 : 1]; if (o && o !== mover) o.rise = clamp(o.rise + (w.u > OUT && !hold && !next.stop ? dt / .3 : -dt / .2), 0, 1);
      if (w.u >= 1) { w.u = 1; if (next.stop) w.st = { k: next.stop - 1, t: 0, hit: new Set(), done: false }; w.i++; if (w.i >= S.length) { w.over = true; } }
    } else if (next && !hold) { stay.rise = Math.min(1, stay.rise + dt / .3); if (stay.rise >= 1) { stay.from = { x: stay.x, z: stay.z, yaw: stay.yaw }; stay.u = 0; w.u = 0; } } else if (hold) stay.rise = Math.max(0, stay.rise - dt / .2);
    // her body follows her feet
    const [a, b] = w.foot, m = w.u < 1 ? mover : null, o = m === a ? b : a; let tx = (a.x + b.x) / 2, tz = (a.z + b.z) / 2; if (m) { const n = w.S[w.i] || m, k = Math.min(1, w.u * 1.12); tx = mix((m.from.x + o.x) / 2, (n.x + o.x) / 2, k); tz = mix((m.from.z + o.z) / 2, (n.z + o.z) / 2, k); } const E = 1 - Math.exp(-dt * 9); w.x += (tx - w.x) * E; w.z += (tz - w.z) * E; w.yaw += wrap(a.yaw + wrap(b.yaw - a.yaw) / 2 - w.yaw) * (1 - Math.exp(-dt * 5));
    w.ex = w.x - Math.sin(w.yaw) * 14; w.ez = w.z - Math.cos(w.yaw) * 14;
  }
  const lands = n => v.S[v.i + n] ? (n + AIR - (v.u < 1 ? v.u : 0)) * v.pace + (v.u < 1 ? 0 : .3 * (1 - v.foot[v.S[v.i].side < 0 ? 0 : 1].rise)) + Math.max(0, T.warn - v.t) : 9; // seconds until that step comes down

  /* ---- looking and throwing ---- */
  function look(dt) {
    const w = v, g = w.gaze; w.look = w.z < 188 && w.S.length - w.i > 2; w.mad -= dt; w.cool -= dt; if (!w.look) return; w.whoT -= dt;
    if (w.th && !w.th.out) { w.tx = w.th.x; w.tz = w.th.z; w.whoT = 0; }
    else if (w.whoT <= 0 || w.who && !here(w.who)) { // pick somebody, or just look about
      let sum = .35; const o = G.actors.map(a => { if (!here(a)) return 0; const dx = a.x - w.x, dz = a.z - w.z, d = hyp(dx, dz); if (d > 220 || d < 12 || Math.abs(wrap(Math.atan2(-dx, -dz) - w.yaw)) > 2.3 || a.y > 60) return 0; const k = (a.isPlayer ? 1.5 : 1) * (G.time - a.noise < 2 ? 3 : 1) * (plain(a) ? 1 : .15) * [1, T.again, .05, 0][Math.min(3, w.hits.get(a) || 0)]; sum += k; return k; }); let q = R() * sum; w.who = null; for (let i = 0; i < o.length; i++) if ((q -= o[i]) < 0) { w.who = G.actors[i]; break; }
      if (w.who) { w.tx = w.who.x; w.tz = w.who.z; } else if (hyp(w.tx - g.x, w.tz - g.z) < 8) { const t = w.yaw + rr(-.9, .9), d = rr(50, 120); w.tx = clamp(w.x - Math.sin(t) * d, -225, 225); w.tz = clamp(w.z - Math.cos(t) * d, -175, 175); } w.whoT = w.who ? hyp(w.tx - g.x, w.tz - g.z) / T.turn + rr(.7, 1.2) : .4;
    } else if (w.who) { const dx = w.who.x - g.x, dz = w.who.z - g.z; if (hyp(dx, dz) < T.spot * 1.7) { w.tx = w.who.x; w.tz = w.who.z; } if ((w.seen.get(w.who) || 0) > .05) w.whoT = Math.max(w.whoT, .5); }
    const dx = w.tx - g.x, dz = w.tz - g.z, d = hyp(dx, dz), sp = Math.min(w.who && d < T.spot * .9 ? T.track : T.turn, d / dt); if (d > .1) { g.x += dx / d * sp * dt; g.z += dz / d * sp * dt; }
    w.scan -= dt; if (w.scan <= 0) { w.scan = .1; for (const a of G.actors) { let s = w.seen.get(a) || 0; s = here(a) && hyp(a.x - g.x, a.z - g.z) < T.spot && plain(a) ? Math.min(T.see, s + .1) : Math.max(0, s - .12); w.seen.set(a, s); if (s < .05 || w.th || w.cool > 0 || w.throws >= T.throws || (w.hits.get(a) || 0) >= T.each || w.i <= 3) continue; if (s >= T.see - .01) aim(a); else if (s < .3 && G.time > (w.hoy || 0) && say('lola-hoy', w, 1, () => tell(a, 'Lola is looking at you', 'Hoy! Huli ka!', 1.4))) w.hoy = G.time + 6; } }
  }
  function aim(a) { const w = v, k = T.lead, x = clamp(a.x + a.vx * k, -236, 236), z = clamp(a.z + a.vz * k, -186, 186); w.th = { a, t: 0, x, z, y: Math.max(floorY(x, z), Math.min(onFloor(x, z), a.y + .6)), yaw: rr(-3, 3), id: ++id, out: false }; w.throws++; w.hits.set(a, (w.hits.get(a) || 0) + 1); w.who = a; w.seen.set(a, 0); const odd = w.throws % 2, said = say(odd ? 'lola-tsinelas' : 'lola-lagot', w, 2); tell(a, said ? 'Lola sees you! Run, or get under something' : 'Run, or get under something', !said ? 'Lola sees you!' : odd ? 'Heto ang tsinelas ko!' : 'Lagot ka sa akin!', 1.6); }
  function slipper(dt) {
    const t = v.th; t.t += dt; if (!t.out && t.t >= OUT) { t.out = true; X.sound('lwhoosh', t, 1); } if (t.t < T.aim || t.down) { if (t.t > T.aim + .3) { v.th = null; v.cool = T.cool; } return; }
    t.down = true; X.sound('lslap', t, 1.2); shake(t.x, t.z, .6); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.3; X.puff(t.x + Math.cos(a) * 7, t.y + .4, t.z + Math.sin(a) * 9, 3, '#d9bd92', 8); } lying.push({ x: t.x, y: t.y, z: t.z, yaw: t.yaw, t: 0 }); if (lying.length > 6) lying.shift();
    for (const a of G.actors) { if (!here(a) || Math.abs(a.y - t.y) > 7) continue; const dx = a.x - t.x, dz = a.z - t.z, d = hyp(dx, dz); if (d > T.edge || roofed(a, 45)) continue; hit(a, d < T.core ? T.coreHit : T.edgeHit, 'lolaslip', t.x, t.z); if (a.alive) { const q = d > .5 ? Math.atan2(dz, dx) : rr(-PI, PI); G.throw(a, Math.cos(q) * 28, 19, Math.sin(q) * 28); } }
  }

  /* ---- sweeping ---- */
  const carry = q => { const w = v, s = Math.sin(w.yaw), c = Math.cos(w.yaw); q.x = w.x + c * 24 - s * 34; q.z = w.z - s * 24 - c * 34; q.y = 17; q.dx = c; q.dz = -s; return q; }, cq = {};
  function sweep(dt) {
    const w = v, b = w.broom, s = w.st; carry(cq); if (!s) { const E = 1 - Math.exp(-dt * 6); for (const k of ['x', 'y', 'z', 'dx', 'dz']) b[k] += (cq[k] - b[k]) * E; return; }
    const k = strokes[s.k]; s.t += dt; const u = (s.t - T.stripe) / T.stroke; if (u < 0) { if (!s.said) { s.said = true; if (s.k % 2) say('lola-tabi', w, 1, () => X.caption('Leave the striped floor before the broom comes', 'Tabi diyan!', 2.2)); } const e = sm(s.t, .1, T.stripe - .1), E = 1 - Math.exp(-dt * 9); b.x += (mix(cq.x, k.a[0], e) - b.x) * E; b.z += (mix(cq.z, k.a[1], e) - b.z) * E; b.y += (mix(16, k.y[0], sm(e, .6, 1)) - b.y) * E; b.dx += (k.ux - b.dx) * E; b.dz += (k.uz - b.dz) * E; return; }
    if (!s.go) { s.go = true; X.sound('lswish', { x: (k.a[0] + k.b[0]) / 2, z: (k.a[1] + k.b[1]) / 2 }, 1.1); }
    if (u <= 1) {
      const e = sm(u) * .6 + u * .4, i = Math.min(k.n - 1, Math.floor(e * k.n)); b.x = mix(k.a[0], k.b[0], e); b.z = mix(k.a[1], k.b[1], e); b.y = mix(k.y[i], k.y[i + 1], e * k.n - i); b.dx = k.ux; b.dz = k.uz; if (R() < dt * 40) X.puff(b.x + rr(-18, 18) * k.uz, b.y + .4, b.z - rr(-18, 18) * k.ux, 3, '#cdb08a', 9);
      for (const a of G.actors) { if (!here(a) || s.hit.has(a)) continue; const dx = a.x - b.x, dz = a.z - b.z, l = dx * k.ux + dz * k.uz, q = -dx * k.uz + dz * k.ux; if (Math.abs(q) > T.half || l < -7 || l > 8 || a.y < b.y - 14 || a.y > b.y + 28 || roofed(a, 45)) continue; s.hit.add(a); const mx = MID[0] - a.x, mz = MID[1] - a.z, m = hyp(mx, mz) || 1; hit(a, T.broom, 'lolasweep', b.x, b.z); if (a.alive) G.throw(a, mx / m * 34 + k.ux * 12, 20, mz / m * 34 + k.uz * 12); }
    } else if (u > 1.25) { w.st = null; w.stops++; if (w.stops === strokes.length) { ring = G.time; tick = T.grace; say('lola-malinis', w, 3, () => X.caption('The edges are full of dust now. Stay inside the dust line', 'Ayan! Malinis na!', 4)); } }
  }
  const far = a => hyp(a.x - MID[0], a.z - MID[1]);
  function dust(dt) { tick -= dt; if (tick > 0) return; tick = 1; for (const a of G.actors) if (here(a) && far(a) > T.ring) { hit(a, T.dust, 'loladust', a.x * 1.2, a.z * 1.2); if (a === X.me && G.time - said > 2.5) { said = G.time; tell(a, 'Too much dust here. Get to the middle', 'Alikabok!', 1.6); } } }

  /* ---- what the bots know: only what is drawn on the floor ---- */
  let due = 0; function dangers(dt) {
    if ((due -= dt) > 0) return; due = .05; dang.length = 0; if (!v) return; for (let n = 0; n < 3; n++) { const s = v.S[v.i + n], t = lands(n); if (s && t < 1.6 && s.z < 192) dang.push({ id: s, x: s.x - Math.sin(s.yaw) * 6, z: s.z - Math.cos(s.yaw) * 6, r: 13, t, f: s }); }
    if (v.th && !v.th.down) dang.push({ id: v.th, x: v.th.x, z: v.th.z, r: T.edge + 1.5, t: T.aim - v.th.t }); const k = coming(); if (k) dang.push({ id: k, k, t: 1 });
  }
  const coming = () => { if (!v || v.kind !== 'sweep') return null; if (v.st) return v.st.t < T.stripe + T.stroke ? strokes[v.st.k] : null; for (let n = 0; n < 3; n++) if (v.S[v.i + n]?.stop) return strokes[v.S[v.i + n].stop - 1]; return null; }; // the stripe shows two steps before she stops
  const inside = (d, x, z, m = 0) => { if (!d.k) return d.f ? inFoot(d.f, x, z, 1.5 + m) : hyp(x - d.x, z - d.z) < d.r + m; const k = d.k, dx = x - k.a[0], dz = z - k.a[1], l = dx * k.ux + dz * k.uz; return l > -8 && l < k.len + 8 && Math.abs(-dx * k.uz + dz * k.ux) < T.half + 2 + m; };
  function away(b, d) { // the nearest free floor outside it, rather straight on than turning back
    let best = null, bs = 1e9; const x0 = d.k ? b.x : d.x, z0 = d.k ? b.z : d.z; for (let i = 0; i < 12; i++) for (const r of d.k ? [20, 36, 52] : [d.r + 4, d.r + 10]) { const t = i / 12 * 2 * PI, x = x0 + Math.cos(t) * r, z = z0 + Math.sin(t) * r; if (Math.abs(x) > 238 || Math.abs(z) > 188 || !isFree(cell(x, z)) || dang.some(q => inside(q, x, z)) || !clearLine(b.x, b.z, x, z)) continue; const dx = x - b.x, dz = z - b.z, l = hyp(dx, dz), s = l - (dx * b.vx + dz * b.vz) / (l || 1) * .4 + (v?.kind === 'sweep' ? hyp(x - MID[0], z - MID[1]) * .3 : 0); if (s < bs) { bs = s; best = [x, z]; } } return best; }
  const inner = (b, r0 = 30, r1 = 92) => { for (let i = 0; i < 14; i++) { const t = Math.atan2(b.z - MID[1], b.x - MID[0]) + rr(-1, 1), r = rr(r0, r1), x = MID[0] + Math.cos(t) * r, z = MID[1] + Math.sin(t) * r; if (isFree(cell(x, z))) return [x, z]; } return G.nearFree(...MID); };
  const shelter = (b, max) => { let best = null, bs = max; for (const c of cover) { const d = hyp(c[0] - b.x, c[1] - b.z) + (d1(c) ? 60 : 0); if (d < bs) { bs = d; best = c; } } return best; }, d1 = c => G.actors.some(o => o.alive && o.lo?.at && hyp(o.lo.at[0] - c[0], o.lo.at[1] - c[1]) < 4);
  function bot(b, dt) {
    if (!v && !ring) { if (b.lo) { b.lo = null; if (b.crouch) b.crouch = false; } return false; } if (!b.alive || b.air) return false;
    const o = b.lo ||= { visit: null, wait: 0, plan: '', at: null, last: null, scan: R() * .1, run: null, in: 0, nerve: 0, out: 0 }, skill = clamp((b.skill - .92) / .38, 0, 1);
    if (v && o.visit !== v) { o.visit = v; o.at = null; o.last = null; o.wait = rr(.3, 2.6); o.plan = v.kind === 'sweep' ? 'in' : R() < (b.target ? T.hide * .3 : T.hide) ? 'hide' : ''; if (o.plan === 'in') o.wait = rr(.5, 7); } if (!v) { o.at = null; if (o.plan === 'hide') o.plan = ''; }
    // get away from what is about to land
    if (o.run && (o.run.wait -= dt) <= 0) { const p = away(b, o.run.d); if (p) { G.send(b, p[0], p[1], o.run.d.k ? 2.4 : 1); o.at = null; } o.run = null; }
    o.scan -= dt; if (o.scan <= 0) { o.scan = .09; for (const d of dang) if (d.id !== o.last && inside(d, b.x, b.z, 1)) { o.last = d.id; if (d.t > .25 && !roofed(b, 45) && R() < T.dodge + skill * .28) o.run = { d, wait: rr(.12, .42) }; break; }
      if (v && (v.seen.get(b) || 0) > .45 && G.time > o.nerve && !o.run && !o.at) { o.nerve = G.time + 3; if (R() < .55 + skill * .2) { const c = shelter(b, 34); if (c) { o.at = c; o.till = G.time + rr(3, 6); G.send(b, c[0], c[1], 3); } else { const t = Math.atan2(b.z - v.gaze.z, b.x - v.gaze.x) + rr(-.5, .5), p = G.nearFree(b.x + Math.cos(t) * 32, b.z + Math.sin(t) * 32); G.send(b, p[0], p[1], 1.5); } } } }
    if (o.plan && (o.wait -= dt) <= 0) { if (o.plan === 'hide') { const c = shelter(b, 85); if (c) { o.at = c; o.till = G.time + rr(12, 21); G.send(b, c[0], c[1], hyp(c[0] - b.x, c[1] - b.z) / 13 + 1.5); } } else if (far(b) > 112) { const p = inner(b); G.send(b, p[0], p[1], hyp(p[0] - b.x, p[1] - b.z) / 14 + 3); } o.plan = ''; }
    // the edges are closed: come in, and do not wander out again
    if (ring && (o.in -= dt) <= 0) { o.in = .3; const r = far(b), out = r > T.ring - 6; if (out && (!b.force || hyp(b.force.x - MID[0], b.force.z - MID[1]) > 118)) { const p = inner(b, 40, 105); G.send(b, p[0], p[1], r > T.ring + 25 ? hyp(p[0] - b.x, p[1] - b.z) / 13 + 2 : 1.6); if (b.lootT) { b.lootT.skip = b; b.lootT.skipT = G.time; b.lootT = null; } } }
    if (!o.at) return false; if (G.time - b.hurtT < .5 || G.time > o.till || ring) { o.at = null; b.crouch = false; return false; } if (hyp(b.x - o.at[0], b.z - o.at[1]) > 2.4) { if (!b.force) o.at = null; return false; }
    b.force = null; b.path = []; b.pi = 0; b.why = ''; b.target = null; b.crouch = true; const I = b.in; I.f = I.s = 0; I.fire = I.tap = I.ads = I.sprint = false; b.yaw += Math.sin(G.time * .7 + b.ph) * dt * .8; if (b.hp < 80 && !b.heal && (b.candy || b.lini)) G.heal(b); return true; // sit still under there
  }

  /* ---- hooks ---- */
  const start = k => g => begin(g, k), busy = k => ({ start: start(k), get busy() { return !!v && v.kind === k; } });
  function step(dt) {
    if (!X.G) return; G = X.G; for (const l of lying) l.t += dt; if (lying.length && lying[0].t > 24) lying.shift(); if (ring && !G.over) dust(dt); if (!v) return; const w = v; w.t += dt;
    if (w.t < T.warn) { w.tap -= dt; if (w.tap <= 0) { w.tap = w.pace; const k = w.t / T.warn, m = X.me; X.sound('lstep', { x: DOOR.x, z: 196 }, .25 + k * .6); shake(DOOR.x, 196, .1 + k * .3); X.puff(DOOR.x + rr(-25, 25), .3, 191, 5, '#cdb08a', 3); if (m?.alive && !m.air) for (let i = 0; i < 3; i++) X.puff(m.x + rr(-9, 9), m.y + .2, m.z + rr(-9, 9), 2, '#cdb08a', 2.2 * k + .5); } dangers(dt); return; }
    if (!w.said && w.z < 190) { w.said = 1; const c = w.kind === 'sweep' ? ['lola-walis', 'Lola is sweeping. Leave the striped floor before the broom comes', 'Magwawalis ako!'] : [['lola-kalat', 'Lola found the mess', 'Hay naku! Ang kalat!'], ['lola-sino', 'Lola wants to know who made this mess', 'Sino ang nagkalat?'], ['lola-ingay', 'Lola heard you all', 'Ang ingay ninyo!']][Math.floor(R() * 3)]; say(c[0], w, 3, () => X.caption(c[1], c[2], 2.8)); }
    walk(dt); if (w.kind === 'sweep') sweep(dt); else look(dt); if (w.th) slipper(dt); if (!w.bye && w.said && !w.st && !w.th && w.i >= w.S.length - 3 && say('lola-bulong', w, 0, w.kind === 'sweep' ? null : () => X.caption('Mga bata talaga…', '', 2))) w.bye = true; dangers(dt); if (w.over) { end(); }
  }
  // her feet are solid: people slide off them
  function pre(dt) { if (!v || !G || v.t < T.warn) return; for (const f of v.foot) if (f.lift < 4 && f.z < 200) for (const a of G.actors) if (here(a) && a.y < 7 && inFoot(f, a.x, a.z, .7)) { const s = Math.sin(f.yaw), c = Math.cos(f.yaw), u = c * (a.x - f.x) - s * (a.z - f.z) < 0 ? -1 : 1; G.push(a, c * u * 34, -s * u * 34); } }

  let tm = 0, warm = 8; const { S: P, C1, C2, o3 } = L;
  function frame(dt, t) {
    tm += dt; const beat = X.calm ? .8 : .72 + Math.sin(tm * 9) * .28; let n = 0; const put = (x, y, z, rx, ry, rz, s) => { o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz, 'YXZ'); o3.scale.setScalar(s); o3.updateMatrix(); L.slips.setMatrixAt(n++, o3.matrix); };
    for (const l of lying) put(l.x, l.y - .2 + (X.calm ? 0 : Math.max(0, .5 - l.t * 3) * Math.abs(Math.sin(l.t * 22))), l.z, 0, l.yaw, 0, clamp((24 - l.t) / .6, .01, 1));
    const w = v && v.t >= T.warn ? v : null; let k = 0; for (const m of [L.body, L.mark, L.shade, L.spot, L.cone, L.eye, L.strip, ...L.feet]) m.visible = false;
    if (v) for (let j = 0; j < 3; j++) { const s = v.S[v.i + j], q = lands(j); if (!s || q > 1.6 || s.z > 196) continue; const m = L.feet[k++], g = 1 - clamp(q / 1.6, 0, 1); L.lay(m, s.x - Math.sin(s.yaw) * 5.9, s.z - Math.cos(s.yaw) * 5.9, s.yaw, 29.3 * (.72 + .28 * sm(g)), 29.3 * (.72 + .28 * sm(g))); m.material.opacity = (.35 + .65 * g) * Math.min(1, g * 8); }
    if (w) {
      L.pose(w, dt); L.drapes(sm(48 - Math.abs(w.z - 197), 0, 34)); L.body.visible = true; L.body.position.y = 0;
      if (w.look && w.kind !== 'sweep') { const g = w.gaze, hot = Math.max(...w.seen.values(), 0), me = X.me, q = w.th && !w.th.down ? 1 : hot; L.lay(L.spot, g.x, g.z, 0, T.spot * 2.1, T.spot * 2.1); L.spot.material.color.lerpColors(C1, C2, q).multiplyScalar(w.th && !w.th.down ? .1 : .34 + .16 * q); const d = o3.position.set(g.x, 0, g.z).sub(P.eye), l = d.length(); L.cone.position.copy(P.eye); L.cone.quaternion.setFromUnitVectors(L.up.set(0, -1, 0), d.normalize()); L.cone.scale.set(T.spot, l, T.spot); L.cone.material.uniforms.c.value.lerpColors(C1, C2, q); L.cone.material.uniforms.k.value = .085 + .02 * q; L.cone.visible = true;
        let who = w.th && !w.th.down ? w.th.a : null, s = 1; if (!who && me && (w.seen.get(me) || 0) > .15) { who = me; s = .35 + .5 * w.seen.get(me); } if (who?.alive) { L.eye.visible = true; L.eye.position.set(who.x, who.y + 7.4, who.z); const z = 2.6 * s * (who === me ? 1 : 1.3); L.eye.scale.set(z, z, 1); L.eye.material.opacity = w.th ? beat : .85; } }
      if (w.th && !w.th.down) { const h = w.th, u = clamp((h.t - OUT) / (T.aim - OUT), 0, 1), g = h.t / T.aim; L.lay(L.mark, h.x, h.z, h.t * (X.calm ? 0 : .5), T.edge * 2.1, T.edge * 2.1, h.y); L.mark.material.opacity = beat; L.lay(L.shade, h.x, h.z, h.yaw, 29.3 * mix(1.7, 1, g), 29.3 * mix(1.7, 1, g), h.y); L.shade.material.opacity = .35 + .65 * g; if (h.out) { const a = h.from ||= P.hand.clone(), c = Math.sin(h.yaw), e = Math.cos(h.yaw), tx = h.x + c * 6, tz = h.z + e * 6; put(mix(a.x, tx, u), mix(a.y, h.y, u * u * .55 + u * .45) + Math.sin(PI * u) * 16, mix(a.z, tz, u), (1 - u) * -11, h.yaw + (1 - u) * 1.6, (1 - u) * .5, 1); } }
      const c = coming(); if (c) { const go = w.st ? w.st.t : 0; L.lay(L.strip, (c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2, c.yaw, T.half * 2, c.len + 14); L.strip.material.opacity = w.st && go > T.stripe ? 1 - clamp((go - T.stripe) / T.stroke, 0, 1) : beat; if (!X.calm) L.strip.material.map.offset.y = -tm * .25 % 1; }
    } else if (warm > 0) { L.body.visible = true; L.body.position.y = --warm ? -600 : 0; put(0, -600, 0, 0, 0, 0, 1); if (!warm) L.body.visible = false; } // under the floor for a few frames, so her shadow shaders are ready before she comes
    else L.drapes(X.calm ? 0 : .015 + Math.sin(tm * .8) * .012);
    L.slips.count = n; L.slips.visible = n > 0; if (n) L.slips.instanceMatrix.needsUpdate = true;
    const on = ring ? sm(G.time - ring, 0, 2.5) : v?.kind === 'sweep' ? .45 : 0, r = L.ring; r.visible = on > 0; L.band.visible = ring > 0; if (on) { L.band.material.opacity = on; r.position.set(MID[0], 0, MID[1]); r.scale.set(T.ring, ring ? 13 : 7, T.ring); const q = r.material.uniforms; q.t.value = X.calm ? 0 : tm; q.k.value = on * .85; q.on.value = ring ? 1 : 0; }
  }
  function map(c) {
    if (ring || v?.kind === 'sweep') { if (ring) { c.fillStyle = 'rgba(190,140,80,.5)'; c.beginPath(); c.rect(-250, -200, 500, 400); c.arc(MID[0], MID[1], T.ring, 0, 7, true); c.fill('evenodd'); } c.strokeStyle = '#ffd27a'; c.lineWidth = 6; if (!ring) c.setLineDash([16, 12]); c.beginPath(); c.arc(MID[0], MID[1], T.ring, 0, 7); c.stroke(); c.setLineDash([]); }
    if (!v) return; const k = coming(); if (k) { c.strokeStyle = 'rgba(255,196,84,.85)'; c.lineWidth = T.half * 2; c.beginPath(); c.moveTo(...k.a); c.lineTo(...k.b); c.stroke(); } if (v.look && v.kind !== 'sweep') { c.fillStyle = v.th ? 'rgba(255,90,48,.6)' : 'rgba(255,226,140,.6)'; c.beginPath(); c.moveTo(v.x, v.z); c.arc(v.gaze.x, v.gaze.z, T.spot, 0, 7); c.fill(); }
    c.fillStyle = '#c9a5ff'; c.strokeStyle = '#2a0d2e'; c.lineWidth = 4; for (const f of v.foot) { c.save(); c.translate(f.x, Math.min(192, f.z)); c.rotate(-f.yaw); c.beginPath(); c.ellipse(0, -6, 8, 17, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }
  }
  return {
    reset() { hush(); end(); ring = 0; tick = 0; lying = []; said = 0; L.hide(); }, start(g) { G = g; ring = 0; for (const a of g.actors) a.lo = null; }, pre, step, bot, frame, map, get v() { return v; }, get ring() { return ring; }, routes: [...routes, sweepRoute], strokes, T, L, lands,
    verbs: { lolastep: 'stepped on', lolaslip: 'gave the tsinelas to', lolasweep: 'swept away', loladust: 'buried in dust' }, events: { lola: busy('lola'), sweep: busy('sweep') }
  };
};
