// Every surface is painted in code: no image files.
import * as THREE from 'three';
import { rnd, pick } from './kit.js';

export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d', { willReadFrequently: true }), w, h); return c;
}
export function tex(c, rx = 1, ry = 1, data = false) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function normalMap(c, k = 2, rx = 1, ry = 1) {
  const w = c.width, h = c.height, s = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer), e = k / 255, Q = new Float64Array(130051);
  const o = canvas(w, h, g => {
    const im = g.createImageData(w, h), d = im.data;
    for (let y = 0, i = 0; y < h; y++) {
      const r = y * w, u = ((y + h - 1) % h) * w - r, v = ((y + 1) % h) * w - r;
      let l = s[r + w - 1] & 255, m = s[r] & 255;
      for (let x = 0, j = r; x < w; x++, j++, i += 4) {
        const n = s[x === w - 1 ? r : j + 1] & 255, a = l - n, b = (s[j + v] & 255) - (s[j + u] & 255), z = a * a + b * b, dx = a * e, dy = b * e;
        const q = Q[z] || (Q[z] = 127.5 / Math.sqrt(dx * dx + dy * dy + 1)); l = m; m = n;
        d[i] = dx * q + 127.5; d[i + 1] = dy * q + 127.5; d[i + 2] = q + 127.5; d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
  });
  return tex(o, rx, ry, true);
}

function board(w, h, base) {
  const col = canvas(w, h, g => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const y = rnd(h), q = rnd(20, 90), gr = g.createLinearGradient(0, y - q, 0, y + q), a = pick(['255,170,90', '40,14,4']);
      gr.addColorStop(0, `rgba(${a},0)`); gr.addColorStop(.5, `rgba(${a},${rnd(.05, .16)})`); gr.addColorStop(1, `rgba(${a},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    const kx = rnd(w), ky = rnd(h), kk = rnd() < .45 ? rnd(14, 34) : 0;
    for (let i = 0; i < 120; i++) {
      const y0 = (i / 120 + rnd(.01)) * h, a = rnd(1, 5), f = rnd(.002, .007), p = rnd(9);
      g.beginPath();
      for (let x = 0; x <= w; x += 12) {
        let y = y0 + Math.sin(x * f + p) * a;
        if (kk) { const dx = (x - kx) / 90, dy = y - ky; y += Math.sign(dy || 1) * kk * Math.exp(-dx * dx) * Math.exp(-Math.abs(dy) / 45); }
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = rnd() < .75 ? `rgba(38,12,2,${rnd(.05, .3)})` : `rgba(255,190,120,${rnd(.03, .12)})`;
      g.lineWidth = rnd(.6, 2.6); g.stroke();
    }
    if (kk) { g.fillStyle = 'rgba(30,9,2,.6)'; g.beginPath(); g.ellipse(kx, ky, kk * .8, kk * .4, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(25,8,1,.35)';
    for (let i = 0; i < w * .7; i++) g.fillRect(rnd(w), rnd(h), rnd(4, 22), 1);
  });
  return col;
}

export function planks(S, rows, bases) {
  const h = S / rows, bump = canvas(S, S, g => { g.fillStyle = '#ccc'; g.fillRect(0, 0, S, S); }), b = bump.getContext('2d');
  const col = canvas(S, S, g => {
    for (let r = 0; r < rows; r++) {
      const o = Math.floor(rnd(S / 2));
      for (let j = 0; j < 2; j++) {
        const x = o + j * S / 2, bd = board(S / 2, Math.ceil(h), pick(bases));
        for (const q of [x, x - S]) {
          g.drawImage(bd, q, r * h);
          b.globalAlpha = .1; b.drawImage(bd, q, r * h); b.globalAlpha = 1;
          for (const [c, a] of [[g, 'rgba(16,5,1,.92)'], [b, '#000']]) { c.fillStyle = a; c.fillRect(q - 2, r * h, 4, h); }
        }
      }
      for (const [c, a] of [[g, 'rgba(16,5,1,.92)'], [b, '#000']]) { c.fillStyle = a; c.fillRect(0, r * h - 2, S, 4); }
    }
  });
  return { col, bump };
}
export const wood = base => board(1024, 512, base);

export const fibre = () => canvas(512, 512, g => {
  g.fillStyle = '#828282'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) {
    const v = rnd() < .5 ? 30 : 235; g.fillStyle = `rgba(${v},${v},${v},${rnd(.04, .17)})`;
    const x = rnd(512), y = rnd(512), l = rnd(12, 110); g.fillRect(x, y, l, rnd(.6, 2)); g.fillRect(x - 512, y, l, 1.4);
  }
});
export const grain = (n = 14000, S = 512, a = .13) => canvas(S, S, g => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) { const v = rnd() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${rnd(a)})`; const s = rnd(1, 5); g.fillRect(rnd(S), rnd(S), s, s); }
});
export const wrinkles = () => canvas(512, 512, g => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); g.filter = 'blur(2px)';
  for (let i = 0; i < 90; i++) {
    const x = rnd(512), y = rnd(512), a = rnd(6.3), l = rnd(50, 210);
    g.strokeStyle = rnd() < .5 ? `rgba(255,255,255,${rnd(.2, .6)})` : `rgba(0,0,0,${rnd(.2, .6)})`; g.lineWidth = rnd(1.5, 8);
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a + .5) * l * .5, y + oy + Math.sin(a + .5) * l * .5, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke();
    }
  }
});

export function flower(g, x, y, r, petal, heart, n = 5) {
  g.save(); g.translate(x, y); g.rotate(rnd(6)); g.fillStyle = petal;
  for (let i = 0; i < n; i++) { g.rotate(Math.PI * 2 / n); g.beginPath(); g.ellipse(0, r * .55, r * .36, r * .55, 0, 0, 7); g.fill(); }
  g.fillStyle = heart; g.beginPath(); g.arc(0, 0, r * .27, 0, 7); g.fill(); g.restore();
}
export const floral = (bg, petals, leaf, heart, n = 26, S = 512, R = [22, 48]) => canvas(S, S, g => {
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) {
    const x = rnd(S), y = rnd(S), r = rnd(...R), c = pick(petals), a = rnd(6);
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x + ox < -80 || x + ox > S + 80 || y + oy < -80 || y + oy > S + 80) continue;
      g.fillStyle = leaf; for (const k of [0, 2.3, 4.1]) { g.beginPath(); g.ellipse(x + ox + Math.cos(a + k) * r, y + oy + Math.sin(a + k) * r, r * .55, r * .2, a + k, 0, 7); g.fill(); }
      flower(g, x + ox, y + oy, r, c, heart);
    }
  }
});
// Basahan: the round rag rug found in front of every Filipino door.
export const ragRug = () => canvas(1024, 1024, g => {
  const cs = ['#c8322b', '#f0b323', '#1f7a5c', '#f3e9d6', '#2b56a0', '#e2703a', '#8c2b63', '#3aa7a0'];
  g.fillStyle = '#7b2a24'; g.fillRect(0, 0, 1024, 1024);
  for (let r = 508, i = 0; r > 6; r -= 11, i++) {
    const c = cs[(i * 3 + (i >> 2)) % cs.length], n = Math.max(8, Math.round(r / 2.5));
    for (let j = 0; j < n; j++) {
      const a = j / n * Math.PI * 2 + i * .2;
      g.save(); g.translate(512 + Math.cos(a) * r, 512 + Math.sin(a) * r); g.rotate(a + .55);
      g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 6.4, 17, 0, 0, 7); g.fill();
      g.fillStyle = `rgba(0,0,0,${rnd(.08, .35)})`; g.beginPath(); g.ellipse(3, 0, 2.4, 13, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(-3, -9, 1.6, 18); g.restore();
    }
  }
});
export const doily = () => canvas(512, 512, g => {
  g.translate(256, 256); g.strokeStyle = '#fff'; g.lineCap = 'round';
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
  [22, 60, 104, 150, 196].forEach((r, i) => ring(r, 8 - i * .5));
  for (let k = 0; k < 4; k++) {
    const r0 = [22, 60, 104, 150][k], r1 = [60, 104, 150, 196][k], n = [12, 24, 36, 48][k]; g.lineWidth = 5;
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = a + 3.1416 / n; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(b) * r1, Math.sin(b) * r1); g.lineTo(Math.cos(a + 6.2832 / n) * r0, Math.sin(a + 6.2832 / n) * r0); g.stroke(); }
  }
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; g.lineWidth = 7; g.beginPath(); g.arc(Math.cos(a) * 212, Math.sin(a) * 212, 25, a - 1.9, a + 1.9); g.stroke(); }
});
export function label(w, h, bg, draw) { return canvas(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); }); }
export function fit(g, s, x, y, maxW, px, font, fill, stroke, sw = 0) {
  g.font = `${px}px ${font}`; const m = g.measureText(s).width; if (m > maxW) g.font = `${px * maxW / m}px ${font}`;
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = sw; g.strokeStyle = stroke; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
}
export const cardboard = () => canvas(1024, 1024, g => {
  g.fillStyle = '#b98652'; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 7) { g.fillStyle = `rgba(70,36,10,${rnd(.03, .1)})`; g.fillRect(0, y, 1024, 3); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${pick(['60,30,8', '255,220,170'])},${rnd(.12)})`; g.fillRect(rnd(1024), rnd(1024), rnd(2, 16), 1.5); }
});
export const garden = () => canvas(1024, 768, g => {
  const s = g.createLinearGradient(0, 0, 0, 768); s.addColorStop(0, '#ffe9b8'); s.addColorStop(.45, '#fff3d2'); s.addColorStop(1, '#d8e6a0');
  g.fillStyle = s; g.fillRect(0, 0, 1024, 768); g.filter = 'blur(14px)';
  for (let i = 0; i < 260; i++) { g.fillStyle = `hsla(${rnd(70, 118)},${rnd(35, 60)}%,${rnd(26, 58)}%,.75)`; const y = 768 - Math.pow(rnd(), 1.6) * 520; g.beginPath(); g.ellipse(rnd(1024), y, rnd(16, 70), rnd(8, 26), rnd(6), 0, 7); g.fill(); }
});
