// For phones: folds a baked room into a handful of meshes. Plain colours become vertex colours, and printed labels share one picture, so the phone draws ten things instead of a hundred.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { vcMat } from './guns.js';

const SIZE = 2048, PAD = 6, FLAGS = ['ghost', 'soft', 'cloth'], REST = new THREE.Material().onBeforeCompile;
const simple = m => m.type === 'MeshStandardMaterial' && !m.side && !m.transparent && !m.alphaTest && !m.vertexColors && !m.emissive.getHex() && m.envMapIntensity === 1 && m.onBeforeCompile === REST && !Object.keys(m).some(k => k !== 'map' && /[mM]ap$/.test(k) && m[k]) && !m.userData.hidden;
const label = (m, g) => { const t = m.map; if (!t.image?.getContext || t.repeat.x !== 1 || t.repeat.y !== 1 || t.offset.x || t.offset.y || t.rotation) return false; for (const v of g.attributes.uv.array) if (v < -.001 || v > 1.001) return false; return true; };

export function fold(S) {
  const plain = [], signs = [];
  for (const o of [...S.children]) { if (!o.isMesh || !simple(o.material)) continue; if (!o.material.map) plain.push(o); else if (label(o.material, o.geometry)) signs.push(o); }
  const pics = [...new Set(signs.map(o => o.material.map.image))].sort((a, b) => b.height - a.height), at = new Map(), c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d');
  for (let k = .75; ; k *= .92) { let x = 0, y = 0, row = 0, ok = true; at.clear(); for (const p of pics) { const w = Math.ceil(p.width * k), h = Math.ceil(p.height * k); if (x + w + PAD * 2 > SIZE) { x = 0; y += row; row = 0; } if (y + h + PAD * 2 > SIZE || w + PAD * 2 > SIZE) { ok = false; break; } at.set(p, [x + PAD, y + PAD, w, h]); x += w + PAD * 2; row = Math.max(row, h + PAD * 2); } if (ok) break; } // shrink all until everything fits
  for (const [p, [x, y, w, h]] of at) { g.drawImage(p, x - PAD, y - PAD, w + PAD * 2, h + PAD * 2); g.drawImage(p, x, y, w, h); } // a rim of the same picture, so neighbours never shine through
  const sheet = new THREE.CanvasTexture(c); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4;
  const join = (list, mat, print) => {
    const by = new Map(); for (const o of list) { const k = FLAGS.map(f => +!!o.userData[f]).join('') + +o.castShadow + +o.receiveShadow; if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
    for (const l of by.values()) {
      const m = new THREE.Mesh(mergeGeometries(l.map(o => { const q = o.geometry, n = q.attributes.position.count, M = o.material, col = new Float32Array(n * 3), rm = new Float32Array(n * 2), out = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { col[i * 3] = M.color.r; col[i * 3 + 1] = M.color.g; col[i * 3 + 2] = M.color.b; rm[i * 2] = M.roughness; rm[i * 2 + 1] = M.metalness; }
        out.setAttribute('position', q.attributes.position); out.setAttribute('normal', q.attributes.normal); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('rm', new THREE.BufferAttribute(rm, 2)); if (print) { const [x, y, w, h] = at.get(M.map.image), u = q.attributes.uv.array, v = new Float32Array(u.length); for (let i = 0; i < u.length; i += 2) { v[i] = (x + u[i] * w) / SIZE; v[i + 1] = 1 - (y + (1 - u[i + 1]) * h) / SIZE; } out.setAttribute('uv', new THREE.BufferAttribute(v, 2)); } return out; })), mat);
      m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; for (const f of FLAGS) if (l[0].userData[f]) m.userData[f] = true; S.add(m);
    }
    for (const o of list) { S.remove(o); if (print) o.material.map.dispose(); }
  };
  const a = vcMat(), b = vcMat(); b.map = sheet; b.customProgramCacheKey = () => 'sheet'; if (plain.length) join(plain, a); if (signs.length) join(signs, b, true);
}
