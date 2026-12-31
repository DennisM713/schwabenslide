// Gegner im Rennen: drei bis fünf Skater fahren die Strecke mit, rempeln, geben Windschatten und zünden ihren Turbo
import * as T from 'three';
import { terrain, cellAt, surface } from './assets.js';
import { Rider, DECK } from './character.js';
import { STUFE, zeiten, ETAPPEN } from './race.js';
import { linie, punkt } from './geist.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), wr = a => Math.atan2(Math.sin(a), Math.cos(a));
// Figur in data/leute, Name, Farbe auf der Karte, Können (Zielzeit als Vielfaches der Goldzeit)
const FELD = [[6, 'Kalle', '#ff5a4a', .97], [0, 'Jule', '#ff8ad0', 1.06], [7, 'Mika', '#7fb2ff', 1.13], [11, 'Pauli', '#ffa040', 1.22], [3, 'Toni', '#c9b8ff', 1.32]];
const G0 = { hx: -.015, hy: .90, hz: -.01, hyaw: -1.12, cyaw: -.72, pitch: .16, bend: .08, roll: 0, lean: 0, head: -.1, nod: -.02, lx: -.004, ly: DECK, lz: .195, lyaw: -1.02, lp: 0, rx: 0, ry: DECK, rz: -.235, ryaw: -1.5, rp: 0, ax: .22, ay: -.36, az: .16, bx: .24, by: -.36, bz: .1 };
const POSEN = [{}, { hy: .74, pitch: .52, bend: .3, nod: -.16, ax: .18, ay: -.30, az: .24, bx: .2, by: -.30, bz: -.12 }, { hy: .70, pitch: .30, bend: .16, ax: .46, ay: .10, bx: .44, by: .08 }, { hy: .82, lean: .30, hx: .05, ax: .40, ay: -.05, bx: .30, by: -.25 }, { hy: .82, lean: -.30, hx: -.07, ax: .30, ay: -.25, bx: .42, by: -.05 }, { hy: .84, hyaw: -.5, cyaw: -.25, pitch: .30, lyaw: -.45, lz: .15, rx: -.20, ry: .10, rz: .18, ryaw: -.1, ay: -.25, az: .30, by: -.3, bz: -.25 }, { hy: .82, hyaw: -.45, cyaw: -.2, pitch: .36, lyaw: -.45, lz: .15, rx: -.20, ry: .05, rz: -.42, ryaw: -.1, rp: .5, ay: -.28, az: -.2, by: -.28, bz: .34 }, { hy: .80, pitch: -.12, bend: -.1, lean: .16, ax: .45, ay: .34, az: .05, bx: .45, by: .22, bz: .1 }];
export class Gegner {
  // on(e, a): 'rempel', 'schatten', 'turbo' (Ort)
  constructor(scene, menge, world, rider, race, on) {
    Object.assign(this, { scene, m: menge, w: world, race, on }); this.an = true; this.L = []; this.n = menge.wenig ? 3 : 5; this.schatten = 0; this.rider = rider; this.platz = 0;
    // Bretter: alle Teile des Spielerbretts als Vielfache
    const B = this.B = [], M = new T.Matrix4(); rider.board.g.updateMatrixWorld(true); M.copy(rider.board.g.matrixWorld).invert(); const T0 = new Map(); rider.board.g.traverse(o => { if (o.isMesh) (T0.get(o.material) || T0.set(o.material, []).get(o.material)).push([o.geometry, new T.Matrix4().multiplyMatrices(M, o.matrixWorld)]); });
    for (const [mat, Q] of T0) { const p = [], n = [], uv = [], ix = []; for (const [g, m] of Q) { const h = g.clone().applyMatrix4(m), k = p.length / 3, A = h.attributes; p.push(...A.position.array); n.push(...A.normal.array); uv.push(...(A.uv ? A.uv.array : new Array(A.position.count * 2).fill(0))); for (const i of h.index.array) ix.push(k + i); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const q = new T.InstancedMesh(g, mat.clone(), 5); q.material.defines = { ...mat.defines }; q.count = 0; q.frustumCulled = false; q.castShadow = !menge.wenig; q.visible = false; scene.add(q); B.push(q); }
  }
  bereit(FD) {
    const leer = new T.BufferGeometry(), stoff = new T.MeshBasicMaterial(), da = this.hal ||= new Set(), S = this.namen ||= {};
    for (const [f] of FD) { if (da.has(f)) continue; da.add(f); const F = this.m.F[f], N = this.rider.B.map(b => b.n), s = F.b[0][2] / this.rider.rest[0].y; this.m.haltung(f, POSEN.map(p => { const r = new Rider(leer, stoff, F.b.map((b, i) => ({ n: N[i], p: b[0], o: [b[1], b[2], b[3]] })), false), t = { ...G0, ...p }; for (const k of ['hx', 'hz', 'ax', 'ay', 'az', 'bx', 'by', 'bz', 'lz', 'rz']) t[k] *= s; t.hy = DECK + (t.hy - DECK) * s; r.pose(t, 1, 99, UP); return [r.Q, r.P]; })); }
    this.schild = FD.map(([, name, farbe]) => S[name] ||= (() => { const c = document.createElement('canvas'), x = c.getContext('2d'), F = '700 32px "Barlow Condensed",Arial'; x.font = F; const w = c.width = Math.max(160, Math.ceil(x.measureText(name).width / 32) * 32 + 32); c.height = 48; x.font = F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = 'rgba(20,14,12,.85)'; x.strokeText(name, w / 2, 25); x.fillStyle = farbe; x.fillText(name, w / 2, 25); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.visible = false; s.renderOrder = 7; s.breit = w / 160; this.scene.add(s); return s; })());
  }
  weg() { this.L = []; this.platz = 0; for (const s of Object.values(this.namen || {})) s.visible = false; for (const b of this.B) b.visible = false; }
  // Fahrplan: Tempo je Streckenpunkt aus Kurven und Gefälle, danach auf die Zielzeit gestreckt
  plan(id, P) {
    const c = this.plaene ||= {}; if (c[id]) return c[id]; const n = P.length, v = new Float32Array(n).fill(26), h = (a, b) => Math.atan2(P[b][0] - P[a][0], P[b][1] - P[a][1]); for (let i = 3; i < n - 4; i++) v[i] = Math.min(26, 6 + 7 / Math.max(.1, Math.abs(wr(h(i + 1, i + 4) - h(i - 3, i))))); for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 70)); for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 45)); let t = 0; for (let i = 0; i < n - 1; i++) t += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) / v[i]; return c[id] = { v, t };
  }
  // eigen: besonderes Feld (Platzhirsch oder Finale der Karriere), fährt auch bei ausgeschalteten Gegnern mit
  start(id, ab, eigen) {
    this.weg(); if ((!this.an && !eigen) || !this.m.fertig) return; const FD = eigen || FELD.slice(0, this.n); this.bereit(FD); const P = this.race.P, L = this.LI = linie(P), pl = this.pl = this.plan(id, P), s0 = ab ? L.s[Math.round(ETAPPEN[id][ab.e][1] * 200)] : 0, sk = this.race.sk; this.id = id; this.ab = !!ab;
    this.L = FD.map(([f, name, farbe, k], j) => { const T0 = zeiten(id)[0] * (k + (Math.random() - .5) * (eigen ? .02 : .05)); return { f, name, farbe, j, fak: pl.t / T0, s: s0 + 1.8 + Math.floor(j / 2) * 2.4 + (j % 2) * .8, q: j % 2 ? 1.35 : -1.35, zq: j % 2 ? 1.1 : -1.1, v: 0, y: sk.p.y, t: Math.random() * 9, p: [0, 0, 0], ps: 0, turbo: 4 + Math.random() * 9, tb: 0, ab: 0, hop: 0, stol: 0, nq: 1 + Math.random() * 4 }; }); this.ps = s0; this.fertigL = 0; this.schatten = 0; this.sp = s0;
  }
  // Lage des Spielers entlang der Strecke
  spieler() { const L = this.LI, p = this.race.sk.p, i = cl(this.race.k, 0, L.P.length - 2), [x, z, nx, nz] = punkt(L, L.s[i], 0), ex = p.x - x, ez = p.z - z; this.pq = ex * nx + ez * nz; return L.s[i] + cl(ex * nz - ez * nx, -8, 12); }
  pose(e, ziel, dt) { if (e.ps !== ziel) { if (e.p[2] >= 1 || e.p[2] <= 0) { e.p[0] = e.p[2] >= 1 ? e.p[1] : e.p[0]; e.p[1] = ziel; e.p[2] = .001; e.ps = ziel; } } if (e.p[2] > 0) e.p[2] = Math.min(1, e.p[2] + dt * 5.5); }
  update(dt, cam, fx) {
    if (!this.L.length) return; const R = this.race, sk = R.sk, L = this.LI; if (!R.state) { this.nach = (this.nach || 0) + dt; if (this.nach > 6) { this.weg(); this.nach = 0; return; } } else { this.nach = 0; this.sp = this.spieler(); }
    const los = R.state !== 1, sp = this.sp, M = this.m, W = this.w, yy = W.yy, n = L.P.length, hs = Math.hypot(sk.v.x, sk.v.z), m4 = new T.Matrix4(), q4 = new T.Quaternion(), eu = new T.Euler(), S1 = V(1, 1, 1); let nb = 0, vor = 0, zug = 0;
    for (const e of this.L) {
      e.t += dt; if (los && !e.ziel) {
        const i = Math.min(n - 1, Math.floor(e.s / 5)), rueck = sp - e.s, band = cl(rueck / 90, -1, 1) * (rueck > 0 ? .20 : [.2, .13, .07][STUFE.n]); let vz = this.pl.v[i] * e.fak * (1 + band); if (R.state === 0) vz *= .9; e.turbo -= dt; if (e.turbo < 0 && e.tb <= 0) { e.tb = 1.7; e.turbo = 9 + Math.random() * 10; if (Math.abs(rueck) < 60) this.on('turbo', e); } if (e.tb > 0) { e.tb -= dt; vz *= 1.32; } if (e.stol > 0) { e.stol -= dt; vz *= .45; }
        // Auch die anderen nutzen Windschatten
        for (const o of this.L) if (o !== e && o.s - e.s > 1.5 && o.s - e.s < 7 && Math.abs(o.q - e.q) < .9) vz *= 1.04; e.v += cl(vz - e.v, -16 * dt, (e.v < 9 ? 7.5 : 6) * dt); e.s += e.v * dt;
        if ((e.nq -= dt) < 0) { e.nq = 2 + Math.random() * 4; e.zq = (Math.random() - .5) * 2.7; if (Math.random() < .25 && e.v > 8) e.hop = .7; }
        for (const o of [...this.L, { s: sp, q: this.pq || 0 }]) if (o !== e && Math.abs(o.s - e.s) < 3.2 && Math.abs(o.q - e.q) < 1) e.zq = cl(e.q + (e.q >= o.q ? 1.2 : -1.2), -2, 2); e.q += cl(e.zq - e.q, -1.5 * dt, 1.5 * dt); if (e.s >= L.l - 1) { e.ziel = ++this.fertigL; e.zt = R.t; }
      } else if (e.ziel) { e.v = Math.max(0, e.v - 9 * dt); e.s = Math.min(L.l, e.s + e.v * dt); e.q += (((e.j % 2 ? 1 : -1) * 1.9) - e.q) * dt; }
      if (e.ziel || e.s > sp) vor++; e.hop = Math.max(0, e.hop - dt); const [x, z, nx, nz] = punkt(L, e.s, e.q); if (e.x !== undefined && Math.abs(e.q) > .5 && surface(x, z)[2] < .7) e.zq = 0; e.x = x; e.z = z; const d = Math.hypot(x - sk.p.x, z - sk.p.z), schild = this.schild[e.j]; if (d > 150 || !cellAt(x, z)) { e.y = null; schild.visible = false; e.da = false; continue; }
      const te = terrain(x, z); if (e.y === null || !e.da) { const dk = W.deckAt(x, z, 1e9); e.y = e.y !== null && Math.abs(e.y - te) < 3 ? e.y : dk > te && Math.abs(dk - sk.p.y) < Math.abs(te - sk.p.y) + (d > 60 ? 9 : 0) ? dk : te; } e.da = true; const g = Math.max(te, W.deckAt(x, z, e.y + .6)); e.y += (g - e.y) * (1 - Math.exp(-dt * 22)); const y = e.y + Math.sin((e.hop / .7) * Math.PI) * (e.hop > 0 ? .75 : 0);
      const [x2, z2] = punkt(L, e.s + 1.5, e.q), yaw = e.ziel && e.v < .3 ? e.yaw ?? 0 : Math.atan2(x2 - x || nz, z2 - z || -nx), dreh = e.yaw === undefined ? 0 : wr(yaw - e.yaw) / Math.max(dt, .004); e.yaw = yaw; e.leg = (e.leg || 0) + (cl(dreh * e.v * .06, -1, 1) - (e.leg || 0)) * (1 - Math.exp(-dt * 7));
      // Rempeln: beide werden zur Seite gedrückt, der Gegner verliert Tempo
      e.cd = Math.max(0, (e.cd || 0) - dt); if (los && R.state && d < .85 && Math.abs(y - sk.p.y) < 1.1 && !e.cd && /ground|air/.test(sk.mode)) { e.cd = 1.2; const s = (this.pq || 0) >= e.q ? 1 : -1, kraft = sk.nitro > 0 || hs > e.v + 2; sk.v.x += nx * s * (kraft ? 1.1 : 2.4); sk.v.z += nz * s * (kraft ? 1.1 : 2.4); e.q -= s * .5; e.zq = cl(e.q - s * 1.2, -2.2, 2.2); if (kraft) e.stol = 1.1; else e.v *= .85; this.on('rempel', { e, kraft }); }
      if (R.state === 2 && e.s - sp > 1.2 && e.s - sp < 9 && Math.abs((this.pq || 0) - e.q) < 1.15 && hs > 7 && Math.abs(y - sk.p.y) < 1.5) zug = 1;
      this.pose(e, e.stol > 0 ? 7 : e.hop > .1 ? 2 : !los || e.ziel ? 0 : e.v < 8 ? (Math.floor(e.t * 2.6 + e.j) % 2 ? 5 : 6) : e.leg > .28 ? 3 : e.leg < -.28 ? 4 : e.tb > 0 || e.v > 15 ? 1 : 0, dt); M.dazu({ f: e.f, x, y, z, b: e.y, yaw, p: e.p });
      if (e.tb > 0 && fx && d < 60) fx.add(x - Math.sin(yaw) * .42, y + .09, z - Math.cos(yaw) * .42, -Math.sin(yaw) * 1.5, .6, -Math.cos(yaw) * 1.5, 5, 2.2, .3, .12, .22, -2, .8);
      const [xa, za] = punkt(L, e.s + .6, e.q), [xb, zb] = punkt(L, e.s - .6, e.q), nick = cellAt(xa, za) && cellAt(xb, zb) ? Math.atan2(Math.max(terrain(xa, za), W.deckAt(xa, za, e.y + .8)) - Math.max(terrain(xb, zb), W.deckAt(xb, zb, e.y + .8)), 1.2) : 0; q4.setFromEuler(eu.set(-cl(nick, -.5, .5), yaw, -e.leg * .15, 'YXZ')); m4.compose(V(x, y, z), q4, S1); for (const b of this.B) b.setMatrixAt(nb, m4); nb++;
      const dc = Math.hypot(x - cam.position.x, z - cam.position.z); schild.visible = dc < 70 && dc > 2.5; if (schild.visible) { const g = cl(dc * .085, .62, 4); schild.position.set(x, y + 1.98 + g * .16, z); schild.scale.set(g * schild.breit, g * .3, 1); schild.material.opacity = cl((70 - dc) / 15, 0, 1) * cl((dc - 2.5) / 2, 0, 1); }
    }
    W.yy = yy; for (const b of this.B) { b.count = nb; b.visible = nb > 0; b.instanceMatrix.needsUpdate = true; } if (R.state === 2) this.platz = vor + 1;
    // Windschatten: zieht an und füllt den Turbo
    if (zug) { this.schatten += dt; if (sk.mode === 'ground' && hs < sk.tm[0] * 1.35) { sk.v.x += sk.v.x / hs * 4.2 * dt; sk.v.z += sk.v.z / hs * 4.2 * dt; } sk.fuel(.16 * dt); if (this.schatten > .7 && !(this.sw > 0)) { this.sw = 5; this.on('schatten'); } } else this.schatten = 0; this.sw = (this.sw || 0) - dt;
  }
}
