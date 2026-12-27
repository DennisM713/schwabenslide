// Straßentunnel: Wände, Decke, Licht und Portale; obenauf liegt das Gelände mit seinem Luftbild
import * as T from 'three';
import { G } from './assets.js';
const V = (x, y, z) => new T.Vector3(x, y, z), WAND = [.62, .61, .57], DECKE = [.40, .39, .37], PORTAL = [.50, .48, .44], HELL = [5.5, 4.4, 2.6], KACHEL = [.80, .80, .76];
// Abstand eines Punkts zur Achse eines Tunnels
const achse = (P, x, z) => { let m = 1e9; for (let i = 0; i < P.length - 1; i++) { const a = P[i], dx = P[i + 1][0] - a[0], dz = P[i + 1][2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t)); } return m; };
export function tunnel(B, d, world) {
  const P = d.P, N = P.length, w = d.hw - 1.3, e = d.hw + 2.7, H = d.H, dir = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; });
  const at = (i, u, y) => V(P[i][0] - dir[i][1] * u, y, P[i][2] + dir[i][0] * u), up = V(0, 1, 0), conc = B.get('conc', 0, 0), matt = B.get('matt', 0, 0), licht = B.get('licht', 0, 0), erde = B.get('erde', 0, 0);
  let s = 0, naechst = 2; for (let i = 0; i < N - 1; i++) {
    const a = d.lo[i], b = d.lo[i + 1], l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][2] - P[i][2]);
    for (const q of [-1, 1]) { const n = V(dir[i][1] * q, 0, -dir[i][0] * q), f = (y0, y1, m, c) => { const r = [at(i, w * q, a + y0), at(i + 1, w * q, b + y0), at(i + 1, w * q, b + y1), at(i, w * q, a + y1)]; if (q > 0) r.reverse(); B.quad(m, r, n, c); }; f(-.4, 1, conc, WAND); f(1, 3.1, matt, KACHEL); f(3.1, H, conc, WAND); const A = at(i, w * q, 0), E = at(i + 1, w * q, 0); world.seg(A.x, A.z, E.x, E.z, Math.min(a, b) - 1.5, Math.min(a, b) + H, 'tunnel'); }
    B.quad(conc, [at(i, -w, a + H), at(i + 1, -w, b + H), at(i + 1, w, b + H), at(i, w, a + H)], V(0, -1, 0), DECKE);
    // Leuchtenbänder an der Decke
    for (; naechst < s + l; naechst += 8) { const t = (naechst - s) / l, y = a + (b - a) * t + H - .12; for (const u of [-w * .55, w * .55]) { const m = at(i, u, y).lerp(at(i + 1, u, y), t), k = V(dir[i][0], 0, dir[i][1]).multiplyScalar(1.3), g = V(-dir[i][1], 0, dir[i][0]).multiplyScalar(.13); B.quad(licht, [m.clone().sub(k).sub(g), m.clone().add(k).sub(g), m.clone().add(k).add(g), m.clone().sub(k).add(g)], V(0, -1, 0), HELL); } } s += l;
    // Gelände darüber, an den Seiten leicht unter die Umgebung gezogen
    for (let k = 0; k < 4; k++) { const u0 = -e + k * e / 2, u1 = u0 + e / 2, h = (j, c) => d.top[j][c] + (c === 0 || c === 4 ? -.12 : .05); B.quad(erde, [at(i, u0, h(i, k)), at(i, u1, h(i, k + 1)), at(i + 1, u1, h(i + 1, k + 1)), at(i + 1, u0, h(i + 1, k))], up, [1, 1, 1]); const m = (u0 + u1) / 2, x = at(i, m, (d.top[i][k] + d.top[i][k + 1]) / 2), y = at(i + 1, m, (d.top[i + 1][k] + d.top[i + 1][k + 1]) / 2); world.deck([[x.x, x.y, x.z], [y.x, y.y, y.z]], e / 4 + .06); }
  }
  // Portale: Stirnwand mit Blende
  for (const [i, r, da] of [[0, -1, d.a], [N - 1, 1, d.z]]) { if (!da) continue;
    const y = d.lo[i], n = V(dir[i][0] * r, 0, dir[i][1] * r), o = n.clone().multiplyScalar(.35), top = d.top[i], hoch = Math.max(...top) + .55, st = (u0, u1, y0, y1) => { const q = [at(i, u0, y0).add(o), at(i, u1, y0).add(o), at(i, u1, y1).add(o), at(i, u0, y1).add(o)]; if (r > 0) q.reverse(); B.quad(conc, q, n, PORTAL); }, dk = (u0, u1, z) => B.quad(conc, [at(i, u0, z).add(o), at(i, u1, z).add(o), at(i, u1, z).sub(o), at(i, u0, z).sub(o)], up, PORTAL);
    // Rahmen nur so breit, dass er nicht in die Nachbarröhre ragt
    const nb = G.w.lids.filter(o => o.tun && o !== d && Math.abs(o.P[0][0] - P[i][0]) + Math.abs(o.P[0][2] - P[i][2]) < 400 && achse(o.P, P[i][0], P[i][2]) > 3), E2 = [-1, 1].map(q => { let u = w; while (u < e) { const p = at(i, (u + .3) * q, 0), f = at(i, (u + .3) * q, 0).addScaledVector(n, 9); if (nb.some(o => Math.min(achse(o.P, p.x, p.z), achse(o.P, f.x, f.z)) < o.hw - .7)) break; u += .3; } return Math.min(u, e); });
    st(-E2[0], -w, y - 1, hoch); st(w, E2[1], y - 1, hoch); st(-w, w, y + H, hoch); dk(-e, e, hoch); for (const q of [-1, 1]) { const A = at(i, w * q, 0).add(o), E = at(i, E2[q > 0 ? 1 : 0] * q, 0).add(o); world.seg(A.x, A.z, E.x, E.z, y - 1.5, hoch, 'tunnel'); }
    const u = [at(i, -w, y + H).add(o), at(i, w, y + H).add(o), at(i, w, y + H).sub(o), at(i, -w, y + H).sub(o)]; B.quad(conc, u, V(0, -1, 0), PORTAL); for (const q of [-1, 1]) B.quad(conc, [at(i, w * q, y - .4).add(o), at(i, w * q, y - .4).sub(o), at(i, w * q, y + H).sub(o), at(i, w * q, y + H).add(o)], V(dir[i][1] * q, 0, -dir[i][0] * q), PORTAL);
    const Q = at(i, -e, 0), R = at(i, e, 0); world.seg(Q.x, Q.z, R.x, R.z, y + H, hoch + .5, 'tunnel');
  }
}
