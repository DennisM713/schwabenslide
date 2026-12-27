// Windpark Goldboden bei Winterbach: drei Anlagen mit 131 m Rotor, weithin sichtbar über dem Schurwald
import * as T from 'three';
const NABE = 164, R = 65.5;
export function makeWind(scene, list) {
  const mat = new T.MeshStandardMaterial({ color: 0xdfe3e6, roughness: .55 }), turm = new T.CylinderGeometry(1.7, 4.2, NABE, 20, 1); turm.translate(0, NABE / 2, 0);
  const gondel = new T.BoxGeometry(4, 4, 12); gondel.translate(0, NABE + 1.4, 1.5); const nabe = new T.SphereGeometry(2.1, 14, 10);
  // Blatt: verwundenes, sich verjüngendes Profil
  const p = [], ix = [], n = 14; for (let i = 0; i <= n; i++) { const t = i / n, r = 1.6 + t * (R - 1.6), w = t < .06 ? 1.2 : 3.9 * Math.pow(1 - t, .75) + .35, a = .42 * (1 - t) * (1 - t), d = .5 * (1 - t) + .06; for (const [u, v] of [[-.32, 0], [.1, d], [.68, 0], [.1, -d]]) { const x = u * w, z = v; p.push(x * Math.cos(a) - z * Math.sin(a), r, x * Math.sin(a) + z * Math.cos(a)); } if (i < n) for (let k = 0; k < 4; k++) { const A = i * 4 + k, B = i * 4 + (k + 1) % 4; ix.push(A, B, A + 4, B, B + 4, A + 4); } }
  const blatt = new T.BufferGeometry(); blatt.setAttribute('position', new T.Float32BufferAttribute(p, 3)); blatt.setIndex(ix); blatt.computeVertexNormals(); const mb = mat.clone(); mb.side = T.DoubleSide;
  const rot = list.map(([x, z, y], i) => { const g = new T.Group(); g.position.set(x, y - 1, z); g.rotation.y = -.9; g.add(new T.Mesh(turm, mat), new T.Mesh(gondel, mat)); const q = new T.Group(); q.position.set(0, NABE + 1.4, -5.6); q.add(new T.Mesh(nabe, mat)); for (let k = 0; k < 3; k++) { const b = new T.Mesh(blatt, mb); b.rotation.z = k * 2.0944; q.add(b); } q.rotation.z = i * .7; g.add(q); scene.add(g); return q; });
  return dt => { rot.forEach((q, i) => { q.rotation.z -= dt * (.95 + i * .06); }); };
}
