// Wiederholung: merkt sich die letzten Sekunden und zeigt sie in Zeitlupe aus mehreren Kameras
import * as T from 'three';
const $ = q => document.querySelector(q), cl = (v, a, b) => v < a ? a : v > b ? b : v, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), wr = a => Math.atan2(Math.sin(a), Math.cos(a));
const HZ = 60, LANG = 13, KAM = { auto: 'Wechselnd', seite: 'Von der Seite', vorn: 'Von vorn', boden: 'Am Boden', drohne: 'Von oben' }, TEMPO = [['Zeitlupe', .3], ['Halbes Tempo', .5], ['Normales Tempo', 1]];
export class Wiederholung {
  // d: { sk, cam, zug, kappe, modell(), boden(x, z), tief(), fertig(spiel), melde(an), foto() }
  constructor(d) {
    Object.assign(this, d); this.an = false; this.halt = false; this.R = []; this.n = 0; this.t = 0; this.acc = 0; this.hoch = null; this.luft = 0; this.k = 'auto'; this.ti = 0; const r = this.sk.r, B = this.B = r.P.length; this.max = HZ * LANG; this.F = 7 * (B + 3) + 3; this.D = new Float32Array(this.max * this.F); this.O = new Float64Array(this.max * 3);
    const c = (q, f) => $(q).addEventListener('click', f); c('#wzu', () => this.ende()); c('#wneu', () => { this.u = this.a; this.schnitte(); }); c('#wkam', () => { const L = Object.keys(KAM); this.k = L[(L.indexOf(this.k) + 1) % L.length]; this.ck = null; this.zeige(); }); c('#wtempo', () => { this.ti = (this.ti + 1) % TEMPO.length; this.zeige(); }); c('#wfoto', () => this.foto());
  }
  get voll() { return this.R.length > 1 ? this.R.at(-1).t - this.R[0].t : 0; }
  leeren() { this.n = 0; this.R.length = 0; this.hoch = null; this.luft = 0; this.melde(false); }
  // --- Aufnehmen: Lage von Figur, Knochen, Brett und Fahrzeug, dazu die Züge in der Nähe ---
  merke(dt) {
    const s = this.sk; if (s.mode === 'flieger' || s.mode === 'schirm') { if (this.n) this.leeren(); return; } this.acc += dt; this.t += dt; const luft = s.mode === 'air'; if (luft) { this.luft += dt; this.hm = Math.max(this.hm ?? -1e9, s.p.y); } else { if (this.luft > 1.25 && s.mode !== 'bail') this.merk(this.luft * 2); this.luft = 0; this.hm = undefined; }
    if (this.hoch && this.t > this.hoch.t + 7) { this.hoch = null; this.melde(false); } if (this.acc < 1 / HZ - .002) return; this.acc = Math.min(this.acc - 1 / HZ, 1 / HZ);
    const r = s.r, g = r.root, p = g.position, L = this.R.at(-1); if (L && Math.hypot(p.x - L.x, p.y - L.y, p.z - L.z) > 14) this.leeren(); const i = this.i = this.n ? (this.i + 1) % this.max : 0; this.n = Math.min(this.max, this.n + 1);
    this.O[i * 3] = p.x; this.O[i * 3 + 1] = p.y; this.O[i * 3 + 2] = p.z; const D = this.D; let o = i * this.F; const q7 = (P, Q) => { D[o++] = P.x; D[o++] = P.y; D[o++] = P.z; D[o++] = Q.x; D[o++] = Q.y; D[o++] = Q.z; D[o++] = Q.w; }; q7(V(), g.quaternion); for (let b = 0; b < this.B; b++) q7(r.P[b], r.Q[b]); const bd = r.board; q7(bd.g.position, bd.g.quaternion); const m = this.modell(); if (m) q7(m.position, m.quaternion); else o += 7; D[o++] = bd.body.rotation.x; D[o++] = bd.body.rotation.y; D[o++] = bd.body.rotation.z;
    const Z = []; if (this.zug.an) for (const k in this.zug.L) { const L = this.zug.L[k]; if (L.an) for (const z of L.z) if (z.fern < 320) Z.push([z, z.s, L]); } this.R.push({ i, t: this.t, x: p.x, y: p.y, z: p.z, luft: luft || s.mode === 'grind' || s.mode === 'wand' || s.mode === 'rohr', m, Z: Z.length ? Z : null, fade: s.mode === 'bail' ? s.fade : 0 }); if (this.R.length > this.max) this.R.shift();
  }
  // Ein Höhepunkt: den Knopf eine Weile anbieten. w: Gewicht
  merk(w) { if (this.an || this.voll < 2) return; if (this.hoch && this.hoch.w > w && this.t < this.hoch.t + 2.5) return; this.hoch = { t: this.t, w }; this.melde(true); }
  // --- Abspielen ---
  start(spiel) {
    if (this.an || this.voll < 1.5) return false; const N = this.R.length, H = this.hz = (N - 1) / this.voll, e = this.hoch ? cl(N - Math.round((this.t - this.hoch.t - .9) * H), Math.min(N, Math.ceil(H * 1.5)), N) : N; this.a = Math.max(0, e - Math.round(6.5 * H)); this.b = e - 1; this.u = this.a; this.spiel = spiel; this.an = true; this.halt = false; const s = this.sk; this.alt = { p: s.p.clone(), v: s.v.clone(), fade: s.fade, Z: [...new Set(this.R.flatMap(q => q.Z ? q.Z.map(z => z[0]) : []))].map(z => [z, z.s]) }; this.melde(false); this.schnitte(); this.zeige(); document.body.classList.add('wieder'); $('#wzu').focus({ preventScroll: true }); this.setze(); return true;
  }
  ende() { if (!this.an) return; this.an = false; const s = this.sk, A = this.alt; s.p.copy(A.p); s.v.copy(A.v); for (const [z, q] of A.Z) if (z.L.z.includes(z)) { z.s = q; this.zug.lage(z); } document.body.classList.remove('wieder'); if (this.spiel) this.hoch = null; this.fertig(this.spiel); }
  zeige() { $('#wkam').textContent = 'Kamera: ' + KAM[this.k]; $('#wtempo').textContent = TEMPO[this.ti][0]; }
  // Schnittplan: ein Schnitt vor dem Sprung, einer in der Luft, einer zur Landung
  schnitte() {
    let l = [0, 0], v = -1; for (let i = this.a; i <= this.b + 1; i++) { const f = i <= this.b && this.R[i].luft; if (f && v < 0) v = i; else if (!f && v >= 0) { if (i - v > l[1] - l[0]) l = [v, i]; v = -1; } } const S = this.S = [], n = this.b - this.a, W = this.reihe = ((this.reihe ?? -1) + 1) % 3, art = [['boden', 'seite', 'drohne', 'vorn'], ['seite', 'boden', 'vorn', 'drohne'], ['vorn', 'drohne', 'boden', 'seite']][W];
    if (l[1] - l[0] > this.hz * .5) { const m = (l[0] + l[1]) / 2; for (const [i, k] of [[this.a, 0], [l[0] - this.hz * .5, 1], [m, 2], [l[1] + this.hz * .15, 3]]) if (!S.length || i - S.at(-1)[0] > this.hz * .45) S.push([Math.max(this.a, i), art[k]]); } else for (let j = 0; j < 4; j++) S.push([this.a + n * j / 4, art[j]]); this.ck = null;
  }
  tempo(q) { const v = TEMPO[this.ti][1]; return v < 1 && !q.luft ? Math.min(1, v * 1.9) : v; }
  setze() {
    const i = cl(Math.floor(this.u), this.a, this.b), f = cl(this.u - i, 0, 1), A = this.R[i], B = this.R[Math.min(this.b, i + 1)], s = this.sk, r = s.r, D = this.D, g = r.root, Oa = this.O, qa = this.qa ||= new T.Quaternion(), qb = this.qb ||= new T.Quaternion(); let a = A.i * this.F, b = B.i * this.F; const nah = (x, y) => x + (y - x) * f;
    g.position.set(nah(A.x, B.x), nah(A.y, B.y), nah(A.z, B.z)); const q7 = (P, Q) => { P?.set(nah(D[a], D[b]), nah(D[a + 1], D[b + 1]), nah(D[a + 2], D[b + 2])); qa.set(D[a + 3], D[a + 4], D[a + 5], D[a + 6]); qb.set(D[b + 3], D[b + 4], D[b + 5], D[b + 6]); Q.copy(qa).slerp(qb, f); a += 7; b += 7; }; q7(null, g.quaternion); for (let k = 0; k < this.B; k++) q7(r.P[k], r.Q[k]); r.bones.forEach((o, k) => { o.position.copy(r.P[k]); o.quaternion.copy(r.Q[k]); }); const bd = r.board; q7(bd.g.position, bd.g.quaternion); if (A.m && A.m === this.modell()) q7(A.m.position, A.m.quaternion); else { a += 7; b += 7; } const w = (x, y) => x + wr(y - x) * f; bd.body.rotation.set(w(D[a], D[b]), w(D[a + 1], D[b + 1]), w(D[a + 2], D[b + 2]), 'YXZ');
    s.p.copy(g.position); { const h = 1 / Math.max(.004, B.t - A.t); s.v.set((B.x - A.x) * h, (B.y - A.y) * h, (B.z - A.z) * h); } if (A.Z) for (const [z, q, L] of A.Z) { const o = B.Z?.find(e => e[0] === z); if (z.L !== L || !L.z.includes(z)) continue; z.s = o ? nah(q, o[1]) : q; this.zug.lage(z); } this.jetzt = A;
  }
  // Je Bild: weiterspulen; dt in Sekunden
  bild(dt) {
    if (!this.halt) { const i = cl(Math.floor(this.u), this.a, this.b - 1), q = this.R[i]; this.u += dt * this.tempo(q) / Math.max(.004, this.R[i + 1].t - q.t); if (this.u >= this.b + this.hz * .25) { this.u = this.a; this.schnitte(); } } this.setze(); this.kappe.update(0, this.sk); $('#wbar i').style.transform = `scaleX(${cl((this.u - this.a) / (this.b - this.a), 0, 1)})`;
  }
  // Fahrtrichtung, über eine gute halbe Sekunde gemittelt
  richtung(i) { i = Math.round(i); const n = Math.round(this.hz * .3), A = this.R[cl(i - n, this.a, this.b)], B = this.R[cl(i + n, this.a, this.b)], x = B.x - A.x, z = B.z - A.z; if (Math.hypot(x, z) > .5) return Math.atan2(x, z); const q = this.sk.r.root.quaternion; return Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)); }
  frei(z, x, y, h) { const W = this.sk.w; W.yy = z.y + .5; return W.ray(z.x, z.z, x, y, z.y, h) >= 1; }
  kamera(dt) {
    const c = this.cam, s = this.sk, z = (this.z ||= V()).set(s.p.x, s.p.y + .85, s.p.z), S = this.S.findLast(q => q[0] <= this.u) || this.S[0], art = this.k === 'auto' ? S[1] : this.k, id = this.k === 'auto' ? S : this.k, y = this.richtung(this.u); let neu = id !== this.ck; if (neu) { this.ck = id; this.seite = 0; this.yw = y; this.o = 0; this.fest = null; } this.yw += wr(y - this.yw) * (1 - Math.exp(-dt * 2.2)); this.o += dt; const P = this.P ||= V(), tief = this.tief(), b = (x, w) => { const h = this.boden(x, w); return isFinite(h) ? h : z.y - .85; }; let F = 46;
    // Welche Seite ist frei? Sonst die mit mehr Platz
    if (!this.seite) { this.seite = 1; for (const e of [1, -1]) { const x = z.x + Math.cos(y) * e * 4, w = z.z - Math.sin(y) * e * 4; if (this.frei(z, x, w, z.y + .3)) { this.seite = e; break; } } } const e = this.seite, sn = Math.sin(this.yw), cs = Math.cos(this.yw);
    if (art === 'boden') { if (!this.fest || z.distanceTo(this.fest) > 26) { const j = Math.min(this.b, Math.round(this.u + this.hz * .8)), Q = this.R[j], yy = this.richtung(j); let g = null; for (const [o, l] of [[e, 4.4], [-e, 4.4], [e, 2.6], [-e, 2.6], [e, 1.6]]) { const x = Q.x + Math.cos(yy) * o * l, w = Q.z - Math.sin(yy) * o * l, h = Math.max(b(x, w) + .55, Q.y - 2.5); if (this.frei(z, x, w, h) && this.frei({ x: Q.x, y: Q.y + .8, z: Q.z }, x, w, h)) { g = V(x, h, w); break; } } this.fest = g || V(z.x + cs * e * 2.2, z.y - .2, z.z - sn * e * 2.2); neu = true; } P.copy(this.fest); F = cl(2 * Math.atan(1.75 / Math.max(2, P.distanceTo(z))) * 57.3, 13, 58); }
    else if (art === 'vorn') P.set(z.x + sn * 3.5 + cs * e * 1.1, z.y - .35, z.z + cs * 3.5 - sn * e * 1.1); else if (art === 'drohne') { const w = this.yw + Math.PI + e * (.5 + this.o * .28), d = 5.2; P.set(z.x + Math.sin(w) * d, z.y + 3.4, z.z + Math.cos(w) * d); F = 50; } else { P.set(z.x + cs * e * 3.3 + sn * .9, z.y + .05, z.z - sn * e * 3.3 + cs * .9); }
    if (art !== 'boden') { const W = s.w; W.yy = z.y + .5; const t = W.ray(z.x, z.z, P.x, P.z, z.y, P.y); if (t < 1) { const k = Math.max(.3, t - .08); P.x = z.x + (P.x - z.x) * k; P.z = z.z + (P.z - z.z) * k; } } if (tief) { tief.heran?.(P, s.p); const o = tief.oben?.(P.x, P.z); if (isFinite(o)) P.y = Math.min(P.y, o - .3); } const h = b(P.x, P.z) + .22; if (P.y < h) P.y = h;
    const L = this.bl ||= V(); if (neu) { c.position.copy(P); L.copy(z); } else { const k = 1 - Math.exp(-dt * 11); if (art === 'boden') c.position.copy(P); else { c.position.x += (P.x - c.position.x) * k; c.position.y += (P.y - c.position.y) * k; c.position.z += (P.z - c.position.z) * k; if (c.position.distanceTo(P) > 1.2) c.position.lerp(P, .5); } L.lerp(z, 1 - Math.exp(-dt * 16)); if (L.distanceTo(z) > .5) L.lerp(z, .4); } c.up.set(0, 1, 0); c.lookAt(L); if (c.aspect < 1) F = Math.min(75, F / Math.max(.55, c.aspect)); if (neu) c.fov = F; else c.fov += (F - c.fov) * (1 - Math.exp(-dt * 6)); c.updateProjectionMatrix();
  }
}
