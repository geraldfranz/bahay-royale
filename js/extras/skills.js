// One skill for every character: Tsismis, Pito, Crossover, Suki and the Tito joke. Player and bots use the same code.
import { AMMO_CAP, AMMO_BOX } from '../guns.js';
import { HEAL } from '../game.js';
import { pushOut, clearLine } from '../world.js';
import { marks } from './karaoke.js';

const R = Math.random, hyp = Math.hypot, PI = Math.PI, pick = a => a[Math.floor(R() * a.length)];
export const SKILLS = {
  marites: { name: 'Tsismis', cd: 32, line: 'hear everyone nearby, even through walls' },
  guard: { name: 'Pito', cd: 32, line: 'a whistle that freezes those who see you' },
  jepoy: { name: 'Crossover', cd: 25, line: 'a quick dash the way you are moving' },
  nena: { name: 'Suki', cd: 34, line: 'one useful item, free from the store' },
  tito: { name: 'Tito joke', cd: 32, line: 'they laugh, walk slowly and cannot fire' }
};
const HEAR = 90, HEAR_T = 6, WHISTLE = 22, STUN = 1.2, STUN_ME = .8, DASH = 14, DASH_T = .24, LAUGH = 25, LAUGH_T = 2, LAUGH_ME = 1.5, WIND = .5, BOT_CD = 1.2; // WIND: a bot breathes in first, so you can get away
const JOKES = ['What do you call a tiny pusa? Pusit!', 'Why is the bentilador so popular? It has many fans.', 'Why did the tsinelas cry? Its partner left.', 'Why is the sofa so calm? It sleeps on every problem.'];
const GIFTS = { candy: ['Suki, here is a candy. No change today.', 'Candy for my favorite suki!'], lini: ['Liniment, suki. Rub it in well.', 'This fixes everything, suki.'], ammo: ['Fresh ammo, suki. Just arrived!', 'Ammo refill, suki discount!'], plate: ['A tapal, suki. Stick it on.', 'Bawal utang, but this tapal is free.'] };

export default X => {
  const { THREE } = X, S = new Map(), st = a => { let s = S.get(a); if (!s) S.set(a, s = { cd: 0, max: 1, hear: 0, dash: 0, dx: 0, dz: 0, wind: 0, laugh: 0, dizzy: 0, t: R(), tick: 0 }); return s; }, of = a => SKILLS[a.fig?.id];
  const text = (s, px, fill, line) => g => { g.font = `${px}px "Bowlby One",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = line; g.strokeText(s, 64, 66); g.fillStyle = fill; g.fillText(s, 64, 66); };
  const bubble = marks(X, 10, g => { g.fillStyle = '#fff6e6'; g.strokeStyle = '#7d1f16'; g.lineWidth = 7; g.beginPath(); g.moveTo(46, 84); g.lineTo(40, 118); g.lineTo(70, 88); g.ellipse(64, 50, 56, 40, 0, 1.4, 1.9 + PI * 2 - .1); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#d3281f'; for (const x of [40, 64, 88]) { g.beginPath(); g.arc(x, 50, 8, 0, 7); g.fill(); } }, { h: 3, min: 34 });
  const ha = marks(X, 20, text('HA!', 50, '#ffe14d', '#5a1a10'), { thru: false, h: 2, min: 0 }), star = marks(X, 27, g => { g.translate(64, 64); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 24 : 58, a = i * PI / 5 - PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#a8620d'; g.stroke(); g.fillStyle = '#ffd94a'; g.fill(); }, { thru: false, h: .9, min: 0 });
  // rings: a low glowing wall that runs outward along the floor
  const wall = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, .5, 0), rings = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(wall, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float a;void main(){float y=clamp(1.-u.y,0.,1.);gl_FragColor=vec4(c*(.75+.25*step(.5,fract(u.x*32.)))*a*(y*y+smoothstep(.88,1.,y)),1.);}' })); m.visible = false; X.add(m); return { m, t: 1, d: 1, r: 1, x: 0, y: 0, z: 0, who: null }; }); let rn = 0;
  const ring = (a, r, d, col, who = null) => { const q = rings[rn++ % rings.length]; Object.assign(q, { t: 0, d, r, x: a.x, y: a.y, z: a.z, who }); q.m.material.uniforms.c.value.set(col).multiplyScalar(1.2); };
  X.addSound('pito', (s, v, p, { tone, hiss }) => { for (let i = 0; i < 13; i++) tone(s + i * .032, .05, i % 2 ? 2950 : 2500, i % 2 ? 2700 : 2800, .3 * v, p, 'square'); hiss(s, .42, 3200, 3000, .3 * v, p, 3); });
  X.addSound('hinga', (s, v, p, { hiss }) => hiss(s, .45, 500, 2600, .5 * v, p, 1.2));
  X.addSound('tawa', (s, v, p, { tone, hiss }) => { for (let i = 0; i < 6; i++) { const d = s + i * .15, f = 330 - i * 16; tone(d, .1, f * 1.15, f * .8, .3 * v, p, 'sawtooth'); hiss(d, .07, 1400, 900, .3 * v, p, 1.5); } });
  X.addSound('joke', (s, v, p, { tone, hiss }) => { tone(s, .07, 210, 150, .5 * v, p); tone(s + .16, .07, 170, 110, .5 * v, p); hiss(s + .34, .3, 7500, 5500, .35 * v, p, .8); });
  X.addSound('crossover', (s, v, p, { tone, hiss }) => { tone(s, .07, 1500, 2600, .16 * v, p, 'triangle'); tone(s + .08, .06, 2100, 2900, .13 * v, p, 'triangle'); hiss(s, .24, 900, 2800, .4 * v, p, 1); });
  X.addSound('suki', (s, v, p, { tone, hiss }) => { tone(s, .1, 1568, 1568, .2 * v, p, 'triangle'); tone(s + .09, .3, 2093, 2093, .2 * v, p, 'triangle'); hiss(s + .02, .05, 5200, 4200, .3 * v, p, 5); });
  X.addSound('tsismis', (s, v, p, { hiss }) => { for (let i = 0; i < 5; i++) hiss(s + i * .11, .08, 5200 - (i % 2) * 1600, 3200, .3 * v, p, 2.4); });

  const dist = (a, b) => hyp(a.x - b.x, a.z - b.z), foes = (a, r, f) => { let n = 0; for (const o of X.G.actors) if (o !== a && o.alive && !o.air && Math.abs(o.y - a.y) < 14 && dist(a, o) < r) n += f(o) ? 1 : 0; return n; };
  const inSight = (a, o) => X.G.reach(a.x, a.y + 4.3, a.z, o.x, o.y + 3.6, o.z) || X.G.reach(a.x, a.y + 4.3, a.z, o.x, o.y + 1.8, o.z);
  const told = (...c) => { X.$('toast').classList.remove('on'); X.caption(...c); }; // the caption sits where a toast would be
  const blast = {
    guard(a) { const G = X.G; a.noise = G.time; X.sound('pito', a); ring(a, WHISTLE, .4, '#ff5a3c'); ring(a, WHISTLE * .7, .4, '#fff1d0'); const n = foes(a, WHISTLE, o => { if (!inSight(a, o)) return false; const sec = o.isPlayer ? STUN_ME : STUN; G.stun(o, sec); st(o).dizzy = sec; if (o.isPlayer) told(a.name + ' whistled at you', 'PRRRT!', 1.1); return true; }); if (a.isPlayer) X.toast(n ? 'PRRRT! ' + n + (n > 1 ? ' are frozen' : ' is frozen') : 'PRRRT! Nobody saw it'); },
    tito(a) { const G = X.G, j = pick(JOKES); a.noise = G.time; X.sound('joke', a); ring(a, LAUGH, .6, '#ffc93c'); const n = foes(a, LAUGH, o => { const s = st(o); s.laugh = o.isPlayer ? LAUGH_ME : LAUGH_T; s.tick = .3; o.slide = 0; o.melee = 0; if (o.isPlayer) told(a.name + ': ' + j, 'HAHAHA', 1.9); return true; }); if (a.isPlayer) X.toast(n ? j : j + ' ...Nobody laughed'); }
  };
  const cast = {
    marites(a, s) { s.hear = HEAR_T; X.sound('tsismis', a, .8); if (a.isPlayer) X.toast('Tsismis! You hear them all'); else if (X.me.alive && dist(a, X.me) < HEAR) X.toast(a.name + ' heard where you are'); },
    guard(a, s) { if (a.isPlayer) return blast.guard(a); s.wind = WIND; ring(a, 3, WIND, '#ff5a3c', a); X.sound('hinga', a); },
    tito(a, s) { if (a.isPlayer) return blast.tito(a); s.wind = WIND; ring(a, 3, WIND, '#ffc93c', a); X.sound('hinga', a); },
    jepoy(a, s, x, z) { if (x === undefined) { x = a.wx || 0; z = a.wz || 0; if (hyp(x, z) < .1) { x = -Math.sin(a.yaw); z = -Math.cos(a.yaw); } } const l = hyp(x, z); s.dash = DASH_T; s.dx = x / l; s.dz = z / l; a.slide = 0; a.heal = 0; a.crouch = false; X.sound('crossover', a); X.puff(a.x, a.y + .5, a.z, 14, '#e8d3ab', 5); },
    nena(a, s) {
      const g = a.gun?.id, w = []; if (a.candy < HEAL.candy.cap) w.push(['candy', a.hp < 75 && !a.candy ? 4 : 1.5]); if (a.lini < HEAL.lini.cap) w.push(['lini', a.hp < 50 && !a.lini ? 3 : .7]); if (a.plate < HEAL.plate.cap) w.push(['plate', a.plate ? 1 : 2]); if (g && a.res[g] < AMMO_CAP[g]) w.push(['ammo', a.res[g] < AMMO_BOX[g] ? 4 : 1]); if (!w.length) { if (a.isPlayer) X.toast('Your bag is full, suki'); return false; }
      let r = R() * w.reduce((n, q) => n + q[1], 0), k = w[0][0]; for (const q of w) { k = q[0]; if ((r -= q[1]) < 0) break; } if (k === 'ammo') a.res[g] = Math.min(AMMO_CAP[g], a.res[g] + AMMO_BOX[g]); else a[k]++; s.gift = k; X.sound('suki', a); X.puff(a.x, a.y + 5, a.z, 12, { candy: '#ff9fca', lini: '#6fe79d', plate: '#6cc7ff', ammo: '#ffc93c' }[k], 4); if (a.isPlayer) X.toast(pick(GIFTS[k])); }
  };
  const ready = a => { const G = X.G; return G && G.phase !== 'lobby' && !G.over && a.alive && !a.air && !a.climb && !a.ride && !(a.stun > 0) && !!of(a); };
  const use = (a, x, z) => { const s = st(a), k = of(a); if (!ready(a)) return false; if (s.cd > 0) { if (a.isPlayer) X.toast(`${k.name} is ready in ${Math.ceil(s.cd)} s`); return false; } if (cast[a.fig.id](a, s, x, z) === false) return false; s.cd = s.max = k.cd * (a.isPlayer ? 1 : BOT_CD); return true; };

  function think(b, s) { // about four times a second
    const G = X.G, e = b.target, d = e ? dist(b, e) : 1e9, id = b.fig.id, busy = b.force?.until > G.time, hot = G.time - b.hurtT < .7; if (s.cd > 0 || G.phase !== 'live' || !ready(b)) return;
    if (id === 'guard') { if (d < WHISTLE - 5 && b.vis > .3 && R() < .3) use(b); }
    else if (id === 'tito') { if ((d < LAUGH - 6 && b.vis > .3 || hot && b.hurtBy?.alive && dist(b, b.hurtBy) < LAUGH - 4) && R() < .3) use(b); }
    else if (id === 'nena') { const g = b.gun?.id; if (!e && R() < .3 && (b.hp < 70 && !b.candy && !b.lini || g && b.res[g] < AMMO_BOX[g] * .5 || b.armor < 40 && !b.plate)) use(b); }
    else if (id === 'marites') { if (!e && !busy && b.gun && b.hp > 55 && G.time - G.t0 > 30 && !b.last && R() < .15) use(b); }
    else if (id === 'jepoy') { if (!e || busy || !b.ground || R() > .45) return; const dx = (e.x - b.x) / d, dz = (e.z - b.z) / d; if (hot && b.gun) { const q = b.sd || 1; for (const k of [q, -q]) { const x = -dz * k, z = dx * k; if (clearLine(b.x, b.z, b.x + x * DASH, b.z + z * DASH)) return use(b, x, z); } } else if (!b.gun && d > 8 && d < 22 && e.slot !== 'gun' && clearLine(b.x, b.z, e.x, e.z)) use(b, dx, dz); }
  }

  const btn = X.$('bskill'), chip = X.$('skill'), line = X.$('skl'), tell = () => { const k = SKILLS[document.querySelector('#who [aria-pressed=true]')?.dataset.i]; if (line) line.textContent = k ? `${k.name}: ${k.line}` : ''; }; let shown = '';
  X.$('who')?.addEventListener('click', tell); tell(); const tap = () => { if (X.me?.alive) use(X.me); }; if (btn) X.tb('bskill', tap); if (chip) X.tb('skill', tap);

  return {
    rules: { st, use, think, SKILLS },
    reset() { S.clear(); shown = ''; for (const q of rings) { q.t = q.d; q.who = null; q.m.visible = false; } for (const m of [bubble, ha, star]) { m.clear(); m.done(); } },
    key(c) { if (c !== 'KeyG' || !X.me) return false; tap(); return true; },
    pre(dt) {
      const G = X.G; if (!G || G.phase === 'lobby') return; for (const a of G.actors) {
        const s = st(a); if (s.cd > 0) s.cd -= dt; if (!a.alive || a.air) { s.hear = s.dash = s.wind = s.laugh = s.dizzy = 0; continue; } if (s.dizzy > 0) s.dizzy -= dt;
        if (s.wind > 0) { if (a.stun > 0) s.wind = 0; else if ((s.wind -= dt) <= 0) blast[a.fig.id](a); }
        if (s.laugh > 0) { s.laugh -= dt; a.cd = Math.max(a.cd, .08); a.slide = 0; const v = hyp(a.vx, a.vz); if (v > 7) { a.vx *= 7 / v; a.vz *= 7 / v; } if ((s.tick -= dt) < 0) { s.tick = 1.3; X.sound('tawa', a, .8); } } // no shots, slow feet
        if (s.dash > 0) { if (a.ride || a.climb || a.stun > 0) s.dash = 0; else { const q = Math.min(dt, s.dash), l = DASH / DASH_T * q, n = Math.ceil(l / .45), h = a.crouch ? 3.35 : 4.95; s.dash -= dt; for (let i = 0; i < n; i++) { a.x += s.dx * l / n; a.z += s.dz * l / n; pushOut(a, .62, h); } const sp = s.dash > 0 ? 0 : 18; a.vx = s.dx * sp; a.vz = s.dz * sp; if (a.vy < 0) a.vy = 0; } }
        if (s.hear > 0) { s.hear -= dt; if (a.bot && !a.target && (s.ear = (s.ear || 0) - dt) < 0) { s.ear = 1; let b = null, d = HEAR; for (const o of G.actors) if (o !== a && o.alive && !o.air) { const q = dist(a, o); if (q < d) { d = q; b = o; } } if (b) { if (a.why === 'hunt' && hyp(a.goal[0] - b.x, a.goal[1] - b.z) > 14) a.why = ''; a.last = { x: b.x, z: b.z, t: G.time }; } } }
        if (a.bot && (s.t -= dt) < 0) { s.t = .2 + R() * .12; think(a, s); }
      }
    },
    frame(dt, time) {
      const G = X.G, me = X.me, m = st(me); bubble.clear(); ha.clear(); star.clear();
      if (m.hear > 0 && me.alive) { const f = Math.min(1, m.hear * 2); let i = 0; for (const o of G.actors) { i++; if (o !== me && o.alive && o.air !== 'seat' && dist(o, me) < HEAR) bubble.put(o.x, o.y + 6.6 + (X.calm ? 0 : Math.sin(time * 5 + i) * .25), o.z, 1.3, 1.3, 1.3, f); } }
      for (const a of G.actors) { const s = S.get(a); if (!s || !a.alive) continue; const b = a.fig.bone;
        if (s.laugh > 0) { for (let i = 0; i < 2; i++) { const u = (time * 1.1 + i * .5) % 1; ha.put(a.x + (i ? 1.3 : -1.3), a.y + 5 + u * 2.4, a.z, 1.5, 1.5, 1.5, Math.min(1, (1 - u) * 2.5)); } const w = Math.sin(time * 24); b.spine.rotation.x += .3 + w * .09; b.head.rotation.x += w * .1 - .25; }
        if (s.dizzy > 0) { for (let i = 0; i < 3; i++) { const u = time * 5 + i * PI * 2 / 3; star.put(a.x + Math.cos(u) * 1.1, a.y + 5.4, a.z + Math.sin(u) * 1.1, 1.8, 1.8, 1.8); } b.spine.rotation.z += Math.sin(time * 9) * .12; }
        if (s.dash > 0) { b.spine.rotation.x += .5; X.puff(a.x, a.y + .4, a.z, 2, '#e8d3ab', 2); } }
      bubble.done(); ha.done(); star.done();
      for (const q of rings) { if (q.t >= q.d) { q.m.visible = false; continue; } q.t += dt; const u = Math.min(1, q.t / q.d), r = q.r * (1 - (1 - u) * (1 - u)); if (q.who) { q.x = q.who.x; q.z = q.who.z; q.y = q.who.y; } q.m.visible = true; q.m.position.set(q.x, q.y + .1, q.z); q.m.scale.set(r, q.who ? 2 + u * 3 : 3.2, r); q.m.material.uniforms.a.value = q.who ? .4 + u : Math.min(1, (1 - u) * 2.2); }
      const k = of(me), c = Math.ceil(m.cd), sig = me.fig.id + c; if (k && sig !== shown) { shown = sig; const on = c <= 0, p = on ? '0%' : (m.cd / m.max * 100).toFixed(0) + '%'; for (const e of [btn, chip]) if (e) { e.classList.toggle('wait', !on); e.style.setProperty('--cd', p); } if (btn) { btn.textContent = on ? 'Skill' : c; btn.setAttribute('aria-label', k.name + (on ? ', ready' : ', ' + c + ' seconds')); } X.txt('skt', on ? 'Ready' : c); X.txt('skn', k.name); }
    },
    map(c) { const m = X.me && S.get(X.me); if (!m || !(m.hear > 0) || !X.me.alive) return; c.fillStyle = '#fff6e6'; c.strokeStyle = '#d3281f'; c.lineWidth = 4; for (const o of X.G.actors) if (o !== X.me && o.alive && o.air !== 'seat' && dist(o, X.me) < HEAR) { c.beginPath(); c.ellipse(o.x, o.z - 5, 13, 9, 0, .9, 2.1 + PI * 2 - .3); c.lineTo(o.x - 4, o.z + 13); c.closePath(); c.fill(); c.stroke(); } }
  };
};
