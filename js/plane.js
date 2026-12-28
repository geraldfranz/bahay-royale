// The drop plane: a sheet of ruled pad paper folded into an eroplanong papel. The nose points to -z.
import * as THREE from 'three';
import * as T from './textures.js';
import { group } from './kit.js';

export function paperPlane() {
  const cv = T.canvas(1024, 1024, g => {
    g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, 1024, 1024); g.lineWidth = 3; g.strokeStyle = '#8fb4dd'; for (let y = 60; y < 1024; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
    g.strokeStyle = '#e06a6a'; g.lineWidth = 4; for (const x of [500, 524]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); }
    g.fillStyle = '#2b4fa8'; g.save(); g.translate(292, 925); g.font = '700 70px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.fillText('BAHAY AIR', 0, 0); g.restore(); g.save(); g.translate(738, 925); g.fillStyle = '#c4201d'; g.font = '700 64px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.fillText('Sampaguita', 0, 0); g.restore();
  });
  const m = new THREE.MeshStandardMaterial({ map: T.tex(cv), roughness: .85, side: 2, emissive: '#fff4dc', emissiveIntensity: .1 }), N = [0, 0, -20], L = [-16, 1.9, 16], R = [16, 1.9, 16], cl = [-1.1, 1.3, 16], cr = [1.1, 1.3, 16], K = [0, -6, 15], tris = [N, L, cl, N, cr, R, N, cl, K, N, K, cr], p = [], u = [];
  tris.forEach((v, i) => { p.push(...v); u.push(i < 6 ? v[0] / 34 + .5 : .5 + v[1] / 34, 1 - (v[2] + 20) / 37); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); const a = new THREE.Mesh(g, m); a.castShadow = a.receiveShadow = true; return group(0, 0, 0, 0, a);
}
