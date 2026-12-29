// Extras: things that only happen in this house. Each feature is one file that returns hooks; this file runs them and decides when the big events happen.
// Hooks, all optional: reset() start(G) phase(p) pre(dt) step(dt) bot(b, dt) control(I, dt) camera(cam, dt) frame(dt, t) map(ctx) key(code) use(me) verbs{} events{}
const NAMES = ['lola', 'power', 'karaoke', 'skills', 'cat', 'jeep', 'smoke', 'win'];
// Seconds after the plane takes off, and what may happen then. One big event at a time; a late one waits its turn.
const PLAN = [[38, 'fan'], [62, 'lola'], [104, 'brownout'], [140, 'lola'], [172, 'fan'], [196, 'sweep']];

export async function makeExtras(X) {
  const only = new URLSearchParams(location.search).get('only'), list = [];
  for (const n of NAMES) { if (only !== null && !only.split(',').includes(n)) continue; try { const f = (await import(`./${n}.js`)).default(X); f.name = n; list.push(f); Object.assign(X.verbs, f.verbs); } catch (e) { console.error('extra "' + n + '" did not load', e); } }
  const all = (h, ...a) => { for (const f of list) f[h]?.(...a); }, some = (h, ...a) => { for (const f of list) { const r = f[h]?.(...a); if (r) return r; } return null; };
  const events = {}; for (const f of list) Object.assign(events, f.events); let next = 0, at = 0, current = '';
  const fire = n => { const e = events[n]; if (!e || !X.G) return false; current = n; e.start(X.G); return true; };
  const later = () => { while (next < PLAN.length && !events[PLAN[next][1]]) next++; at = next < PLAN.length ? PLAN[next][0] + (Math.random() - .5) * 10 : 1e9; };
  return {
    list, events, fire, all, some, get current() { return current; },
    reset() { current = ''; next = 0; later(); all('reset'); }, start(G) { all('start', G); },
    pre(dt) { all('pre', dt); },
    step(dt) { const G = X.G; all('step', dt); if (current && !events[current].busy) current = ''; if (G.phase === 'live' && !G.over && !current && G.time - G.t0 > at) { fire(PLAN[next][1]); next++; later(); } }
  };
}
