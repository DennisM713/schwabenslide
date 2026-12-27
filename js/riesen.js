// Mammutbäume auf dem Schurwald: vor gut 150 Jahren gepflanzt, Standorte und Höhen aus dem Oberflächenmodell
import * as T from 'three';
import { rng } from './assets.js';
import { leafTex } from './textures.js';
export function makeRiesen(scene, world, list) {
  if (!list.length) return; const p = [], n = [], uv = [], c = [], ix = [], r = rng(77);
  // Normbaum 10 m hoch: dicker rotbrauner Stamm mit breitem Fuß, schmale kegelige Krone
  const ring = [[0, .36], [.25, .27], [.8, .215], [3, .17], [6, .115], [9.6, .02]], seg = 14; ring.forEach(([y, R], j) => { for (let i = 0; i <= seg; i++) { const a = i / seg * 6.283, w = 1 + (i % 2 ? .07 : -.05) * (j < 4 ? 1 : 0); p.push(Math.cos(a) * R * w, y, Math.sin(a) * R * w); n.push(Math.cos(a), .1, Math.sin(a)); uv.push(.03, .03); const q = i % 2 ? .8 : 1.15; c.push(2.3 * q, 1.05 * q, .68 * q); if (j && i < seg) { const k = (j - 1) * (seg + 1) + i, s = seg + 1; ix.push(k, k + s, k + 1, k + 1, k + s, k + s + 1); } } });
  const e = new T.Euler(), v = new T.Vector3(); for (let i = 0; i < 230; i++) { const t = Math.pow(i / 230, .85), y = 2.1 + t * 7.8, R = 1.22 * Math.pow(1 - t, .72) + .1, a = i * 2.4, d = R * (.3 + .65 * r()), k = p.length / 3, w = R * .75 + .35, h = .62; e.set(-.75 + r() * .4, -a + 1.57, 0); [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].forEach((q, m) => { v.set(q[0], q[1], 0).applyEuler(e); const x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d, l = Math.hypot(x, .35, z), f = .45 + .75 * Math.min(1, Math.hypot(x, z) / (R + .15)); p.push(x, v.y + y - d * .12, z); n.push(x / l, .35 / l, z / l); uv.push(...[[.08, 1], [1, 1], [1, .08], [.08, .08]][m]); c.push(f * .82, f, f * .72); }); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['color', c, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s)); g.setIndex(ix);
  const m = new T.MeshStandardMaterial({ map: leafTex(1), alphaTest: .4, vertexColors: true, side: T.DoubleSide, roughness: .9 }), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), grp = {};
  for (const [x, z, y, h] of list) (grp[Math.round(x / 200) + ',' + Math.round(z / 200)] ||= []).push([x, z, y, h]);
  for (const L of Object.values(grp)) { const I = new T.InstancedMesh(g, m, L.length); L.forEach(([x, z, y, h], i) => { const s = h / 10; M.compose(new T.Vector3(x, y - .15, z), q.setFromAxisAngle(up, i * 1.9), new T.Vector3(s, s, s)); I.setMatrixAt(i, M); I.setColorAt(i, new T.Color(.42, .50, .34)); world.pole(x, z, .235 * s, y + h * .4, 'baum'); }); I.castShadow = I.receiveShadow = true; I.computeBoundingSphere(); scene.add(I); }
}
