// Karaoke: hold the giant mic, sing a few lines, and the score tells you where everybody is.
import * as T from '../textures.js';
import { V } from '../kit.js';
import { ik } from '../figures.js';

const SONG = 3.5, REST = 45, BREAK = 6, NEAR = 5.5, KNOW = s => 5 + (s - 60) / 40 * 7, DISPLAY = '"Bowlby One",Impact,sans-serif', hyp = Math.hypot, PI = Math.PI;
const MIC = { x: -120, z: 62, s: Math.sin(2.2), c: Math.cos(2.2) }, HEAD = { x: MIC.x + MIC.s * 10, z: MIC.z + MIC.c * 10 };
const LINES = ['Sa ilalim ng sofa', 'ikaw ang hinahanap', 'wag ka nang magtago!'], NOTES = [[0, 392], [.28, 440], [.56, 523], [.98, 440], [1.22, 494], [1.5, 587], [1.78, 659], [2.2, 587], [2.44, 523], [2.68, 659], [2.96, 784]]; // seconds, pitch
const off = a => { const dx = a.x - MIC.x, dz = a.z - MIC.z, u = Math.abs(dx * MIC.c - dz * MIC.s) - 3, w = Math.abs(dx * MIC.s + dz * MIC.c) - 13; return hyp(Math.max(0, u), Math.max(0, w)); }; // distance to the side of the mic

// Little pictures that always face the camera, all in one draw call. They keep a smallest size on screen; with thru they show through walls.
export function marks(X, n, draw, { thru = true, h = 5.4, min = 24 } = {}) {
  const { THREE } = X, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), q = new Float32Array(n * 4); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('tint', new THREE.BufferAttribute(q, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !thru, uniforms: { map: { value: T.tex(T.canvas(128, 128, draw)) }, H: { value: 540 }, k: { value: new THREE.Vector2(h, min) } },
    vertexShader: 'attribute vec4 tint;varying vec4 c;uniform float H;uniform vec2 k;void main(){c=tint;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=max(k.y*H/540.,k.x*projectionMatrix[1][1]*H*.5/max(.5,-v.z))*min(1.,tint.a*2.);}',
    fragmentShader: 'varying vec4 c;uniform sampler2D map;void main(){vec4 t=texture2D(map,vec2(gl_PointCoord.x,1.-gl_PointCoord.y));t*=c;if(t.a<.02)discard;gl_FragColor=t;}' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = thru ? 20 : 5; o.visible = false; let i = 0; X.add(o);
  return { o, clear() { i = 0; }, put(x, y, z, r = 1, e = 1, b = 1, a = 1) { if (i >= n) return; p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; q[i * 4] = r; q[i * 4 + 1] = e; q[i * 4 + 2] = b; q[i++ * 4 + 3] = a; }, done() { o.visible = i > 0; if (!i) return; g.setDrawRange(0, i); g.attributes.position.needsUpdate = g.attributes.tint.needsUpdate = true; m.uniforms.H.value = X.R.domElement.height; } };
}

export default X => {
  const { THREE } = X; let rest = 0, who = null, t = 0, from = 0, n = 0, line = 0, fan = null, know = null, until = 0, span = 1, score = 0, tvT = 0, tvKey = '', pitch = 440, clock = 0; const tried = new Map();
  const person = marks(X, 10, g => { g.translate(64, 4); const body = () => { g.beginPath(); g.arc(0, 17, 13, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-19, 34, 38, 46, 12); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-16, 72, 13, 46, 6); g.roundRect(3, 72, 13, 46, 6); g.fill(); g.stroke(); }; g.fillStyle = 'rgba(255,70,40,.4)'; g.lineWidth = 9; g.strokeStyle = 'rgba(40,0,0,.75)'; body(); g.lineWidth = 5; g.strokeStyle = '#ff4a30'; body(); });
  const notes = marks(X, 12, g => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(44, 100, 22, 16, -.4, 0, 7); g.fill(); g.fillRect(57, 18, 9, 82); g.beginPath(); g.moveTo(62, 16); g.quadraticCurveTo(104, 36, 92, 72); g.quadraticCurveTo(90, 46, 62, 46); g.fill(); }, { thru: false, h: 2.1, min: 0 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, .16, 6, 48).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, .4), transparent: true, opacity: .6, depthWrite: false })); ring.position.set(HEAD.x, .3, HEAD.z); ring.visible = false; X.add(ring);
  const cv = T.label(512, 384, '#1b1464', () => {}), tx = T.tex(cv), tv = new THREE.Mesh(new THREE.PlaneGeometry(66, 49), new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(1.5, 1.5, 1.5) })); tv.position.set(-204.3, 88, 20); tv.rotation.y = PI / 2; tv.visible = false; X.add(tv);
  const screen = (top, big, low) => { const g = cv.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 384); q.addColorStop(0, '#d6336c'); q.addColorStop(1, '#1b1464'); g.fillStyle = q; g.fillRect(0, 0, 512, 384); T.fit(g, top, 256, 60, 460, 44, DISPLAY, '#fff', '#1b1035', 10); T.fit(g, big, 256, 190, 470, 130, DISPLAY, '#ffe14d', '#1b1035', 16); T.fit(g, low, 256, 320, 460, 46, DISPLAY, '#4de1ff', '#0b1030', 10); tx.needsUpdate = true; };
  // sounds: a wobbly singer over an oom-pah backing, and a fanfare
  X.addSound('kanta', (s, v, p, { tone, hiss }) => { for (let i = 0; i < 4; i++) { const f = pitch * (i % 2 ? 1.022 : .985); tone(s + i * .07, .1, f, f * (i % 2 ? .97 : 1.03), .3 * v, p, 'sawtooth'); } tone(s, .26, pitch, pitch * 1.01, .3 * v, p, 'triangle'); tone(s, .16, pitch / 4, pitch / 4.2, .4 * v, p); hiss(s + .14, .05, 6000, 5000, .14 * v, p, 2); });
  X.addSound('fanfare', (s, v, p, { tone, hiss }) => { [[0, 392], [.11, 392], [.22, 523], [.36, 659], [.5, 587], [.61, 659], [.72, 784]].forEach(([d, f]) => { tone(s + d, .2, f, f, .22 * v, p, 'square'); tone(s + d, .24, f / 2, f / 2, .25 * v, p, 'triangle'); }); for (const f of [523, 659, 784, 1047]) tone(s + .92, .9, f, f, .16 * v, p, 'triangle'); hiss(s + .92, .8, 7000, 4000, .3 * v, p, .6); });
  X.addSound('mikropono', (s, v, p, { tone }) => { tone(s, .35, 900, 2300, .1 * v, p); tone(s + .06, .3, 1800, 2350, .06 * v, p); });

  const told = (...c) => { X.$('toast').classList.remove('on'); X.caption(...c); }; // the caption sits where a toast would be
  const begin = a => { who = a; from = X.G.time; t = n = line = 0; fan = X.G.time + .4; a.slide = 0; X.sound('mikropono', a); };
  const stop = why => { const a = who; who = null; rest = BREAK; tvKey = ''; tvT = 0; if (a.isPlayer && a.alive && why) X.toast(why); };
  const end = () => { const G = X.G, a = who; who = null; rest = REST; score = 60 + Math.floor(Math.random() * 41); know = a; span = KNOW(score); until = G.time + span; tvT = 14; X.sound('fanfare', a); X.puff(a.x, a.y + 6, a.z, 14, '#ffd23c', 6); if (a.isPlayer) told('You know where everyone is', 'SCORE ' + score, 3); else if (X.me.alive) told(`${a.name} scored ${score}. They know where you are`, '', 3.5); };
  const nearest = a => { let b = null, d = 1e9; for (const o of X.G.actors) if (o !== a && o.alive && !o.air) { const q = hyp(o.x - a.x, o.z - a.z); if (q < d) { d = q; b = o; } } return b; };

  const bar = document.createElement('div'); bar.className = 'hud'; bar.id = 'sing'; bar.hidden = true; bar.innerHTML = '<p></p><div class="bar"><i></i></div>'; document.body.append(bar); const bt = bar.firstChild, bb = bar.lastChild.firstChild;

  return {
    rules: { begin, get who() { return who; }, get rest() { return rest; }, set rest(v) { rest = v; }, get score() { return score; }, get know() { return know; }, get left() { return X.G ? until - X.G.time : 0; }, off },
    reset() { who = know = fan = null; rest = tvT = clock = 0; tvKey = ''; tried.clear(); person.clear(); person.done(); notes.clear(); notes.done(); ring.visible = tv.visible = false; bar.hidden = true; },
    use(me) { if (who === me) return { label: 'Stop singing', run: () => stop('You let go of the mic') }; if (off(me) > NEAR - 1 || me.y > 7) return null; if (who) return { label: 'Mic is taken', run: () => X.toast(who ? who.name + ' is singing' : '') }; if (rest > 0) return { label: 'Mic rests ' + Math.ceil(rest) + ' s', run: () => X.toast('The mic is still warm') }; return { label: 'Hold the mic', run: a => { if (!who && rest <= 0) begin(a); } }; },
    pre(dt) {
      const G = X.G; if (rest > 0) rest -= dt; if (tvT > 0) tvT -= dt; if (!G || G.over) { if (who) stop(); return; } if (know && (G.time > until || !know.alive)) know = null;
      if (who) {
        const a = who; if (!a.alive || a.air || a.ride) return stop(); if (a.hurtT > from) return stop('They made you drop the mic'); if (a.stun > 0) return stop('You lost the tune'); if (off(a) > NEAR + 1) return stop('Too far from the mic'); if (a.in.fire || a.in.tap || a.melee > 0 || a.flash > 0 || a.reload || a.heal) return stop('You need both hands for the mic');
        t += dt; a.noise = G.time; if (n < NOTES.length && t > NOTES[n][0]) { pitch = NOTES[n++][1]; X.sound('kanta', a, .9); } line = Math.min(2, Math.floor(t / SONG * 3));
        if (fan && G.time > fan) { fan = null; if (!a.isPlayer && X.me.alive) told(a.name + ' is singing', '', 2.6); for (const b of G.actors) if (b.bot && b !== a && b.alive && !b.air && b.gun && !b.target && hyp(b.x - a.x, b.z - a.z) < 130 && Math.random() < .35) b.last = { x: a.x + Math.random() * 16 - 8, z: a.z + Math.random() * 16 - 8, t: G.time }; } // some of them come to complain
        if (t >= SONG) end();
      }
      if (know?.bot && !know.target && (clock -= dt) < 0) { clock = .8; const o = nearest(know); if (o) { if (know.why === 'hunt' && hyp(know.goal[0] - o.x, know.goal[1] - o.z) > 14) know.why = ''; know.last = { x: o.x, z: o.z, t: G.time }; } }
    },
    // a bot sings now and then, when it is close and nobody is around; the place to stand is beside the head of the mic
    bot(b, dt) {
      const G = X.G; if (who === b) { const I = b.in; I.f = I.s = 0; I.fire = I.tap = I.ads = I.sprint = false; const y = Math.atan2(b.x - HEAD.x, b.z - HEAD.z); b.yaw += Math.atan2(Math.sin(y - b.yaw), Math.cos(y - b.yaw)) * Math.min(1, dt * 6); b.pitch = 0; b.crouch = false; let q = tried.get(b); if ((q.see -= dt) < 0) { q.see = .4; for (const o of G.actors) if (o !== b && o.alive && !o.air && hyp(o.x - b.x, o.z - b.z) < 32 && !G.hidden(o) && G.see(b.x, b.y + 4, b.z, o.x, o.y + 3.5, o.z)) { stop(); b.last = { x: o.x, z: o.z, t: G.time }; b.think = 0; break; } } return who === b; }
      if (G.phase !== 'live') return false; let q = tried.get(b); if (!q) tried.set(b, q = { t: 1 + Math.random(), go: 0, see: 0 });
      if (q.go > 0) { q.go -= dt; if (who || rest > 0 || b.target || G.time - b.hurtT < 1 || b.stun > 0) { q.go = 0; if (b.force?.mic) b.force.until = 0; } else if (off(b) < NEAR - 1.5 && b.ground && hyp(b.x - q.x, b.z - q.z) < 3.5) { q.go = 0; q.see = .8; if (b.force?.mic) b.force.until = 0; begin(b); } return false; }
      if ((q.t -= dt) > 0) return false; q.t = 1; if (who || rest > 0 || G.time - G.t0 < 25 || b.target || b.force || b.ride || !b.gun || b.hp < 60 || G.time - b.hurtT < 8 || hyp(b.x - HEAD.x, b.z - HEAD.z) > 70 || Math.random() > .05) return false;
      const p = G.nearFree(MIC.x + MIC.s * 16, MIC.z + MIC.c * 16); q.x = p[0]; q.z = p[1]; q.go = 9; G.send(b, q.x, q.z, 9); b.force.mic = true; return false;
    },
    frame(dt, time) {
      const G = X.G, me = X.me, on = know === me && me.alive && !G.over, left = until - G.time; person.clear(); if (on) { const f = Math.min(1, left * 1.5) * (left < 2 && !X.calm ? .7 + .3 * Math.sin(left * 14) : 1); for (const a of G.actors) if (a !== me && a.alive && a.air !== 'seat') person.put(a.x, a.y + 2.6, a.z, 2, 1.7, 1.7, f); } person.done();
      notes.clear(); if (who) for (let i = 0; i < 9; i++) { const u = (time * .42 + i / 9) % 1, k = i % 3; notes.put(who.x + Math.sin(i * 2.4 + time) * (1.4 + u * 2.6), who.y + 4.5 + u * 9, who.z + Math.cos(i * 2.4 + time) * (1.4 + u * 2.6), k ? 2.6 : 3, k === 1 ? 1.1 : 2.2, k ? 2.2 : .5, Math.min(1, u * 5, (1 - u) * 2.5)); } notes.done();
      ring.visible = !who && rest <= 0 && G.phase !== 'lobby'; if (ring.visible) { const s = X.calm ? 1 : 1 + Math.sin(time * 2.6) * .07; ring.scale.set(s, 1, s); }
      const key = who ? who.name + line : tvT > 0 ? 'score' + score : ''; if (key !== tvKey) { tvKey = key; if (who) screen(who.isPlayer ? 'Now singing: You' : 'Now singing: ' + who.name, ['La la la', 'Ooh ooh', 'BIRIT!'][line], LINES[line]); else if (key) screen('SCORE', String(score), score > 89 ? 'Pang-contest!' : score > 74 ? 'Puwede na!' : 'Practice pa!'); } tv.visible = !!key; tv.material.color.setScalar(1.5 * (1 - (G.dark || 0)));
      bar.hidden = who !== me; if (who === me) { if (bt.textContent !== LINES[line]) bt.textContent = LINES[line]; bb.style.width = (t / SONG * 100).toFixed(1) + '%'; }
      if (who) { const f = who.fig, b = f.bone, w = Math.sin(time * 5.4); f.root.rotation.y = Math.atan2(HEAD.x - who.x, HEAD.z - who.z) + Math.sin(time * 2.7) * .25; b.spine.rotation.z += w * .13; b.spine.rotation.x -= .16; b.head.rotation.x -= .3 + (line > 1 ? .2 : 0); b.head.rotation.z += w * .16; ik(b.uaL, b.laL, b.hdL, SL, HL.set(1.35, 2.35 + w * .16, .45 + w * .2), PL); }
    },
    map(c) { const G = X.G, me = X.me; if (who && who !== me && me.alive) { c.strokeStyle = '#ffc93c'; c.lineWidth = 5; c.beginPath(); c.arc(who.x, who.z, 10 + (t * 22) % 18, 0, 7); c.stroke(); c.fillStyle = '#ff3b2e'; c.beginPath(); c.arc(who.x, who.z, 9, 0, 7); c.fill(); } if (know === me && me.alive) { c.fillStyle = '#ff3b2e'; c.strokeStyle = '#fff'; c.lineWidth = 3; for (const a of G.actors) if (a !== me && a.alive && a.air !== 'seat') { c.beginPath(); c.arc(a.x, a.z, 9, 0, 7); c.fill(); c.stroke(); } } else if (!who && rest <= 0) { c.fillStyle = '#ffc93c'; c.beginPath(); c.arc(HEAD.x, HEAD.z, 6, 0, 7); c.fill(); } }
  };
};
const SL = V(.6, 1.26, 0), PL = V(.9, -.6, -.1), HL = V(0, 0, 0);
