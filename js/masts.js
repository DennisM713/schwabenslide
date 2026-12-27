// Die beiden 380-kV-Trassen durchs Remstal: Standorte aus OpenStreetMap, Gittermasten und Seile prozedural
import * as T from 'three';
const ARMS = [[[.60, 11, 2], [.75, 14, 2], [.89, 9, 2]], [[.52, 10, 2], [.66, 14, 4], [.86, 9, 2]]];
export function makeMasts(scene, world, masts) {
  const LINES = masts.map(m => ({ arms: ARMS[m.t], p: m.p }));
  const M = [], C = [], up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), d = new T.Vector3(), s = new T.Vector3(), c = new T.Vector3();
  const bar = (a, b, t) => { d.subVectors(b, a); const l = d.length(); if (l < .01) return; q.setFromUnitVectors(up, d.divideScalar(l)); M.push(new T.Matrix4().compose(c.addVectors(a, b).multiplyScalar(.5), q, s.set(t, l, t))); };
  for (const L of LINES) {
    const N = L.p.length, tw = L.p.map(([x, z, yb, H], i) => {
      const a = L.p[Math.max(0, i - 1)], b = L.p[Math.min(N - 1, i + 1)], ang = Math.atan2(b[0] - a[0], b[1] - a[1]), ca = Math.cos(ang), sa = Math.sin(ang), y0 = yb - .4;
      // u quer zur Leitung, w längs
      const P = (u, y, w) => new T.Vector3(x + u * ca + w * sa, y0 + y, z - u * sa + w * ca), W = f => f < .58 ? 4.1 + (1.25 - 4.1) * f / .58 : 1.25 + (.35 - 1.25) * (f - .58) / .42;
      const F = []; let f = 0; while (f < .985) { F.push(f); f += Math.max(.035, W(f) * 2.1 / H); } F.push(1); const K = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
      for (let k = 0; k + 1 < F.length; k++) { const a0 = W(F[k]), a1 = W(F[k + 1]), h0 = F[k] * H, h1 = F[k + 1] * H, th = k < 5 ? .13 : .09; for (let j = 0; j < 4; j++) { const [p, r] = K[j], [p2, r2] = K[(j + 1) % 4]; bar(P(p * a0, h0, r * a0), P(p * a1, h1, r * a1), k < 5 ? .26 : .18); bar(P(p * a0, h0, r * a0), P(p2 * a1, h1, r2 * a1), th); bar(P(p2 * a0, h0, r2 * a0), P(p * a1, h1, r * a1), th); bar(P(p * a1, h1, r * a1), P(p2 * a1, h1, r2 * a1), th); } }
      const at = []; for (const [fh, len, n] of L.arms) { const y = fh * H, w = W(fh), t = 2.1, w2 = W(fh + t / H); for (const e of [1, -1]) {
        const tip = P(e * len, y + .25, 0); for (const r of [1, -1]) { bar(P(e * w, y, r * w), tip, .15); bar(P(e * w2, y + t, r * w2), tip, .13); for (let g = 1; g < 4; g++) { const v = g / 4, m = (k, o) => P(e * (w + (len - w) * k), y + .25 * k + o * t * (1 - k), r * w * (1 - k)); bar(m(v, 0), m(v, 1), .07); bar(m(v, 1), m(v - .25, 0), .07); } } for (let g = 1; g < 4; g++) { const v = g / 4; bar(P(e * (w + (len - w) * v), y + .25 * v, w * (1 - v)), P(e * (w + (len - w) * v), y + .25 * v, -w * (1 - v)), .07); }
        for (const u of n === 4 ? [len - .3, len * .52] : [len - .3]) { const o = P(e * u, y + .2, 0), k = o.clone(); k.y -= 3.6; bar(o, k, .16); at.push(k); } } }
      at.push(P(0, H, 0)); for (const [p, r] of K) { const v = P(p * W(0), 0, r * W(0)); world.pole(v.x, v.z, .3, y0 + 8, 'mast'); } return at; });
    for (let i = 0; i + 1 < N; i++) for (let k = 0; k < tw[i].length; k++) { const a = tw[i][k], b = tw[i + 1][k], span = a.distanceTo(b), sag = span * span / 11000; let o = null; for (let j = 0; j <= 18; j++) { const t = j / 18, v = new T.Vector3().lerpVectors(a, b, t); v.y -= 4 * sag * t * (1 - t); if (o) C.push(o.x, o.y, o.z, v.x, v.y, v.z); o = v; } }
  }
  const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0x8b918f, roughness: .6, metalness: .35 }), M.length); M.forEach((x, i) => m.setMatrixAt(i, x)); // ferne Streben nie dünner als etwa ein halbes Pixel, sonst zerfallen die Masten in Punkte
  m.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat th=length(instanceMatrix[0].xyz);if(th>.1)transformed.xz*=max(1.,length((modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz)*.0011/th);'); }; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(C, 3)); const lm = new T.LineBasicMaterial({ color: 0x2c3033, transparent: true, opacity: .55, depthWrite: false }); lm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vD;').replace('#include <project_vertex>', '#include <project_vertex>\nvD=length(mvPosition.xyz);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=smoothstep(1100.,250.,vD);'); }; const l = new T.LineSegments(g, lm); l.matrixAutoUpdate = false; l.frustumCulled = false; scene.add(l); return M.length;
}
