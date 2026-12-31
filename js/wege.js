// Straßen: geglättete Linien mit eigenem Höhenprofil (data/s, gerechnet mit werkzeuge/geodaten/wege/). Je Kachel werden daraus ebene Fahrbahnen
// mit Bankett und Böschung geformt, saubere Fahrbahnränder mit gerundeten Einmündungen gezogen und die Bordsteine neu gelegt. Läuft im Worker.
const C = 256, SC = 384, Y0 = 240, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
// Paket einer Kachel lesen: Streifen (Punkte in m relativ zur Kachel) und neue Wegpunkte
function lesen(buf) {
  const v = new DataView(buf); let p = 0; const u8 = () => v.getUint8(p++), u16 = () => { const q = v.getUint16(p, true); p += 2; return q; }, i16 = (n, f, off = 0) => { const o = new Float32Array(n); let s = 0; for (let i = 0; i < n; i++) { s = s + u16() & 65535; o[i] = (s > 32767 ? s - 65536 : s) * f + off; } return o; }, h16 = n => { const o = new Float32Array(n); let s = 0; for (let i = 0; i < n; i++) { s = s + u16() & 65535; o[i] = s / 100 - 40; } return o; }, b8 = n => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = u8() / 40; return o; };
  const S = [], W = []; for (let k = u16(); k--;) { const n = u16(), a = u8(), art = a & 3, alt = u8() / 40; S.push({ n, art, nat: a >> 2 & 1, malen: a >> 3, alt, x: i16(n, .02), z: i16(n, .02), y: h16(n), w: b8(n), s: b8(n) }); } for (let k = u16(); k--;) { const n = u16(); W.push(n ? { n, x: i16(n, .02), z: i16(n, .02) } : null); } const l = u16(), neu = l ? JSON.parse(new TextDecoder().decode(new Uint8Array(buf, p, l))) : []; return { S, W, neu };
}
// Fahrbahn, Bankett und Böschung ins Höhenmodell; Wasser und Unterführungen bleiben, wie sie sind
function planum(S, h, veg) {
  const n = C * C, A = new Float32Array(n), B = new Float32Array(n), M = new Float32Array(n), Z = new Uint8Array(n);
  const trog = []; for (const q of S) for (let i = 0; i < q.n - 1; i++) {
    if (q.malen) break; if (q.art === 3) { trog.push(q); break; }
    const x0 = q.x[i], z0 = q.z[i], dx = q.x[i + 1] - x0, dz = q.z[i + 1] - z0, l2 = dx * dx + dz * dz || 1e-6, w0 = q.w[i] + q.s[i], w1 = q.w[i + 1] + q.s[i + 1], R = Math.max(w0, w1) + (q.art === 2 ? 0 : q.art ? 4.5 : 8), a0 = Math.max(0, Math.floor(Math.min(x0, x0 + dx) - R)), a1 = Math.min(C - 1, Math.ceil(Math.max(x0, x0 + dx) + R)), b0 = Math.max(0, Math.floor(Math.min(z0, z0 + dz) - R)), b1 = Math.min(C - 1, Math.ceil(Math.max(z0, z0 + dz) + R)), y0 = q.y[i], dy = q.y[i + 1] - y0, bk = q.art ? .25 : .9, rang = q.art ? 1 : 6 + w0 * w0 * 2;
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
      const X = a + .5 - x0, Y = b + .5 - z0, t = cl((X * dx + Y * dz) / l2, 0, 1), ex = X - dx * t, ez = Y - dz * t, d2 = ex * ex + ez * ez, w = w0 + (w1 - w0) * t; if (d2 > (w + 8) * (w + 8)) continue; const k = b * C + a; if (q.art === 2) { if (d2 < w * w) Z[k] = 1; continue; }
      const d = Math.sqrt(d2), e = d - w - bk, y = y0 + dy * t, L = cl(Math.abs(y - h[k]) * 1.5, 1.2, q.art ? 3.5 : 6.5), g = e <= 0 ? 1 : 1 - ss(e / L); if (g <= 0) continue; const s = .5 * w + .5, G = Math.exp(-d2 / (s * s)) * rang * (d < w ? 4 : 1) + 1e-30; A[k] += G; B[k] += G * y; if (g > M[k]) M[k] = g;
    }
  }
  for (let k = 0; k < n; k++) if (M[k] > 0 && !Z[k] && veg[k] !== 5) h[k] += (B[k] / A[k] - h[k]) * M[k];
  // Tröge der Unterführungen und Tunneleinfahrten ausheben
  for (const q of trog) for (let i = 0; i < q.n - 1; i++) { const x0 = q.x[i], z0 = q.z[i], dx = q.x[i + 1] - x0, dz = q.z[i + 1] - z0, l2 = dx * dx + dz * dz || 1e-6, w = q.w[i]; for (let b = Math.max(0, Math.floor(Math.min(z0, z0 + dz) - w)); b <= Math.min(C - 1, Math.ceil(Math.max(z0, z0 + dz) + w)); b++) for (let a = Math.max(0, Math.floor(Math.min(x0, x0 + dx) - w)); a <= Math.min(C - 1, Math.ceil(Math.max(x0, x0 + dx) + w)); a++) { const X = a + .5 - x0, Y = b + .5 - z0, t = (X * dx + Y * dz) / l2; if (t < 0 || t > 1) continue; const ex = X - dx * t, ez = Y - dz * t; if (ex * ex + ez * ez < w * w) { const k = b * C + a, y = q.y[i] + (q.y[i + 1] - q.y[i]) * t; if (h[k] > y) h[k] = y; } } }
}
// Vierter Kanal: 255 befestigt, 0 Schotter- oder Erdweg.
// Beläge: Abstand zum Fahrbahnrand und zum befestigten Rand, Ecken an Einmündungen ausgerundet; Plätze und Höfe bleiben aus der alten Karte
function belaege(S, s) {
  const n = SC * SC, c = new Float32Array(n).fill(30), p = new Float32Array(n).fill(30), g = new Float32Array(n), nt = new Float32Array(n), tc = new Float32Array(n), tp = new Float32Array(n), F = SC / C;
  for (const q of S) {
    if (q.art > 1) continue; let A0 = SC, A1 = -1, B0 = SC, B1 = -1; const box = [];
    for (let i = 0; i < q.n - 1; i++) { const R = Math.max(q.w[i] + q.s[i], q.w[i + 1] + q.s[i + 1]) + 4, a0 = Math.max(0, Math.floor((Math.min(q.x[i], q.x[i + 1]) - R) * F)), a1 = Math.min(SC - 1, Math.ceil((Math.max(q.x[i], q.x[i + 1]) + R) * F)), b0 = Math.max(0, Math.floor((Math.min(q.z[i], q.z[i + 1]) - R) * F)), b1 = Math.min(SC - 1, Math.ceil((Math.max(q.z[i], q.z[i + 1]) + R) * F)); if (a0 > a1 || b0 > b1) { box.push(null); continue; } box.push([a0, a1, b0, b1]); for (let b = b0; b <= b1; b++) { tc.fill(30, b * SC + a0, b * SC + a1 + 1); tp.fill(30, b * SC + a0, b * SC + a1 + 1); } A0 = Math.min(A0, a0); A1 = Math.max(A1, a1); B0 = Math.min(B0, b0); B1 = Math.max(B1, b1); }
    if (A1 < 0) continue;
    for (let i = 0; i < q.n - 1; i++) { const K = box[i]; if (!K) continue; const x0 = q.x[i], z0 = q.z[i], dx = q.x[i + 1] - x0, dz = q.z[i + 1] - z0, l2 = dx * dx + dz * dz || 1e-6, w0 = q.w[i], dw = q.w[i + 1] - w0, s0 = q.s[i], ds = q.s[i + 1] - s0; for (let b = K[2]; b <= K[3]; b++) for (let a = K[0]; a <= K[1]; a++) { const X = (a + .5) / F - x0, Y = (b + .5) / F - z0, t = cl((X * dx + Y * dz) / l2, 0, 1), ex = X - dx * t, ez = Y - dz * t, d = Math.sqrt(ex * ex + ez * ez) - w0 - dw * t, k = b * SC + a; if (d < tc[k]) tc[k] = d; const e = d - s0 - ds * t; if (e < tp[k]) tp[k] = e; } }
    const r = q.art ? .9 : 2.6; for (let i = 0; i < q.n - 1; i++) { const K = box[i]; if (!K) continue; for (let b = K[2]; b <= K[3]; b++) for (let k = b * SC + K[0], e = b * SC + K[1]; k <= e; k++) { const t = tc[k]; if (t === 30) continue; const u = tp[k]; tc[k] = 30; if (u < 1 && u <= p[k] + .05) nt[k] = q.nat; if (!q.art) { const o = c[k]; let m = t < o ? t : o; if (o < r && t < r && o > -.5 && t > -.5) m = Math.min(m, r - Math.hypot(r - o, r - t)); c[k] = m; } const o = p[k]; let m = u < o ? u : o; if (o < r && u < r && o > -.5 && u > -.5) m = Math.min(m, r - Math.hypot(r - o, r - u)); p[k] = m; if (q.alt > g[k] && t < q.alt + 1.5) g[k] = q.alt; } }
  }
  for (let k = 0; k < n; k++) {
    const j = k * 4, a = (s[j] - 128) / 16, b = (s[j + 1] - 128) / 16; let C_ = c[k], P = p[k]; C_ += (Math.min(C_, a) - C_) * cl((C_ - a - .65) * 3, 0, 1); P += (Math.min(P, b) - P) * cl((P - b - .65 - g[k]) * 3, 0, 1); if (P > C_) P = C_;
    s[j] = cl(Math.round(128 + C_ * 16), 0, 255); s[j + 1] = cl(Math.round(128 + P * 16), 0, 255); s[j + 3] = nt[k] && P < 1 ? 0 : 255; c[k] = C_; p[k] = P;
  }
  return [c, p];
}
// Bordsteine: Fahrbahnrand dort, wo daneben noch befestigt ist (Umrisslinie der Fahrbahn)
function borde([c, p], X, Z) {
  const N = SC - 1, E = new Map(), kn = (a, b, u) => { const v = u ? c[b * SC + a + SC] : c[b * SC + a + 1], o = c[b * SC + a], t = o / (o - v); return u ? [a, b + t] : [a + t, b]; }, id = (a, b, u) => (b * SC + a) * 2 + u, zu = (a, b) => { (E.get(a) || E.set(a, []).get(a)).push(b); };
  const pt = new Map(), P = (a, b, u) => { const k = id(a, b, u); if (!pt.has(k)) pt.set(k, kn(a, b, u)); return k; };
  for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const k = b * SC + a, m = (c[k] < 0 ? 1 : 0) | (c[k + 1] < 0 ? 2 : 0) | (c[k + SC + 1] < 0 ? 4 : 0) | (c[k + SC] < 0 ? 8 : 0); if (!m || m === 15 || p[k] > -.7) continue; const o = () => P(a, b, 0), u = () => P(a, b + 1, 0), l = () => P(a, b, 1), r = () => P(a + 1, b, 1), V = { 1: [l, o], 2: [o, r], 3: [l, r], 4: [r, u], 5: [l, o, r, u], 6: [o, u], 7: [l, u], 8: [u, l], 9: [u, o], 10: [o, r, u, l], 11: [u, r], 12: [r, l], 13: [r, o], 14: [o, l] }[m]; for (let i = 0; i < V.length; i += 2) { const x = V[i](), y = V[i + 1](); zu(x, y); zu(y, x); } }
  const da = new Set(), K = []; const lauf = s => { const L = [s]; da.add(s); for (let k = s; ;) { const w = E.get(k).find(q => !da.has(q)); if (w === undefined) break; da.add(w); L.push(w); k = w; } return L; };
  for (const [k, v] of E) if (!da.has(k) && v.length === 1) K.push(lauf(k)); for (const [k] of E) if (!da.has(k)) { const L = lauf(k); if (L.length > 3) L.push(k); K.push(L); }
  return K.filter(L => L.length > 5).map(L => { const q = L.map(k => pt.get(k)), o = [q[0]]; for (let i = 0, j = 1; j < q.length; j++) { const e = q.length - 1; if (j === e) { o.push(q[e]); break; } const [ax, az] = q[i], [bx, bz] = q[j + 1], l = Math.hypot(bx - ax, bz - az) || 1; let f = l > 9; for (let m = i + 1; m <= j && !f; m++) f = Math.abs((q[m][0] - ax) * (bz - az) - (q[m][1] - az) * (bx - ax)) / l > .09; if (f) { o.push(q[j]); i = j; } } return o.flatMap(([a, b]) => [Math.round(((a + .5) / 1.5 + X) * 100) / 10, Math.round(((b + .5) / 1.5 + Z) * 100) / 10]); });
}
// buf: Paket der Kachel; h Höhen, s Beläge (RGBA), f Merkmale, alles wird an Ort und Stelle geändert
export function wege(buf, X, Z, h, veg, s, f) {
  const { S, W, neu } = lesen(buf); if (f?.w) for (const q of neu) f.w.push([...q, [], 0, '']); if (h) planum(S, h, veg); let r = null; if (s) r = belaege(S, s); if (f?.w) { W.forEach((q, i) => { if (!q || !f.w[i]) return; const a = []; for (let k = 0; k < q.n; k++) a.push((q.x[k] + X) * 10, (q.z[k] + Z) * 10); f.w[i][3] = a; }); if (r) f.k = borde(r, X, Z); }
}
