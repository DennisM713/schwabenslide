// Verfolgungsjagd: ein Ordner auf dem Roller oder ein Wengerter auf dem Schlepper ist hinter dir her
import * as T from 'three';
import { terrain, cellAt, surface, waysNear, inWorld } from './assets.js';
import { STUFE } from './race.js';
import { traktor } from './modelle.js';
import { teil } from './park.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), $ = q => document.querySelector(q), cl = (v, a, b) => v < a ? a : v > b ? b : v, wr = a => Math.atan2(Math.sin(a), Math.cos(a)), wahl = a => a[Math.random() * a.length | 0];
// v: Tempo auf der Straße, gras: Anteil abseits davon, a: Beschleunigung, w: Lenken, r: halbe Breite, f: Figur, sitz: Höhe und Lage der Figur
const ART = {
  ordner: { n: 'Der Ordner', v: 1, gras: .8, a: 8, w: 3, r: .42, f: 4, sitz: [.30, -.22], kurz: 'Ordner', ruf: ['Halt! Stehen bleiben!', 'Des isch koi Skatepark!', 'Runter vom Brett!', 'I krieg di no!', 'Personalausweis!'], oben: ['Komm sofort do ra!', 'I ka warte!', 'Des Dach isch gsperrt!'], da: 'Hab i di!' },
  wengerter: { n: 'Der Wengerter', v: 1, gras: 1.05, a: 7.5, w: 2.3, r: .85, f: 8, sitz: [.72, -.86], kurz: 'Wengerter', wurf: 1, ruf: ['Raus aus meim Wengert!', 'Mei Trauba!', 'Du Lausbua, wart no!', 'Glei hanne di!', 'Des zahlsch du mir!'], oben: ['Komm do ra!', 'Schwätz net, komm ronter!', 'I hol d’Loiter!'], da: 'Jetzt aber!' } };
// art flucht: abhängen; holen: Beute einsammeln, während man verfolgt wird
export const JAGDEN = [
  ['j1', 'ordner', 'flucht', 'Marktplatz', 'Remstal', 'Skaten verboten', 'Der Ordner hat dich gesehen. Häng ihn ab! Über Dächer und Mauern kommt er mit dem Roller nicht hinterher.'],
  ['j2', 'wengerter', 'flucht', 'Roter Weg', 'Remstal', 'Raus aus dem Wengert', 'Der Wengerter ist sauer und fährt mit dem Schlepper mitten durch die Reben. Pass auf, er wirft mit Trauben!'],
  ['j3', 'wengerter', 'holen', 'Strümpfelbach', 'Remstal', 'Traubendiebe', 'Sechs Eimer Trauben, und der Wengerter will sie wiederhaben. Lass dich nicht erwischen!', 6],
  ['j4', 'ordner', 'flucht', 'Schorndorf Marktplatz', 'Schorndorf', 'Fachwerk und Fahrtwind', 'Enge Gassen, ein schneller Roller und ein Ordner mit schlechter Laune. Lauf!'],
  ['j5', 'ordner', 'holen', 'Waiblingen Marktplatz', 'Waiblingen', 'Das Brett ist beschlagnahmt', 'Der Ordner hat fünf Eimer mit euren Rollen und Achsen einkassiert. Hol sie zurück!', 5],
  ['j6', 'ordner', 'flucht', 'Schlossplatz', 'Stuttgart', 'Königstraße gesperrt', 'Hier ist Skaten streng verboten. Sagt der Ordner. Er ist schneller als sein Kollege in Beutelsbach.', 0, 1.06],
  ['j7', 'wengerter', 'flucht', 'Donzdorf Schloss', 'Filstal', 'Schlepper mit Turbo', 'Dieser Schlepper ist frisiert. Nutz Treppen, Geländer und Dächer, sonst hat er dich.', 0, 1.06],
  ['j8', 'ordner', 'holen', 'Geislingen Altstadt', 'Geislingen', 'Große Kehrwoche', 'Sieben Eimer stehen in der Altstadt im Weg. Der Ordner findet: Die bleiben da.', 7]
].map(([id, wer, art, ort, geb, n, t, zahl, k]) => ({ id, wer, art, ort, geb, n, t, zahl, k: k || 1 }));
const roller = () => teil(b => {
  const Q = new T.Quaternion(), M = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z), RO = [.52, .56, .58], SW = [.03, .032, .036], BL = [.05, .16, .45], LI = [1.6, 1.5, 1.2], K = (x0, x1, y0, y1, w, c, q = Q) => b.box('glow', V((x0 + x1) / 2, (y0 + y1) / 2, 0), V(x1 - x0, y1 - y0, w), q, c, .92);
  for (const x of [-.62, .66]) { b.geo('glow', new T.TorusGeometry(.17, .065, 10, 22), M(x, .235, 0), SW); b.geo('glow', new T.CylinderGeometry(.12, .12, .07, 16).rotateX(Math.PI / 2), M(x, .235, 0), RO); }
  K(-.80, -.12, .36, .70, .34, BL); K(-.78, -.02, .70, .80, .30, SW); K(-.2, .42, .26, .34, .30, SW); K(.40, .50, .30, .98, .40, BL, new T.Quaternion().setFromAxisAngle(V(0, 0, 1), .16)); K(.52, .80, .40, .47, .15, BL);
  b.tube('glow', V(.66, .24, .0), V(.40, 1.08, 0), .032, RO, 8); b.tube('glow', V(.38, 1.08, -.30), V(.38, 1.08, .30), .022, SW, 8); b.geo('glow', new T.SphereGeometry(.085, 14, 10), M(.47, 1.0, 0), LI); for (const s of [-1, 1]) { b.tube('glow', V(.38, 1.08, s * .24), V(.34, 1.27, s * .30), .010, SW, 6); b.box('glow', V(.34, 1.30, s * .31), V(.02, .08, .11), Q, RO); } K(-.95, -.78, .78, 1.06, .34, SW); b.geo('glow', new T.CylinderGeometry(.07, .08, .10, 14), M(-.86, 1.11, 0), [1.9, .75, .08]); K(-.84, -.80, .50, .56, .16, [1.5, .1, .06]);
});
export class Jagd {
  // d: { scene, sk, hud, auftrag, leute, mat, on(e, a), warp, ziel(name) → [n, x, z, yaw] }
  constructor(d) {
    Object.assign(this, d); this.a = null; const X = this.hud.x; if (!X.jagd || typeof X.jagd !== 'object') X.jagd = {}; this.q3 = new T.Quaternion(); this.eu = new T.Euler();
    this.G = {}; const S = this.wurf = new T.Mesh(new T.IcosahedronGeometry(.17, 1), new T.MeshStandardMaterial({ color: 0x3a0f4a, roughness: .45 })); S.visible = false; S.castShadow = true; this.scene.add(S);
  }
  modell(wer) { const G = this.G; if (!G[wer]) { const m = new T.Mesh(wer === 'ordner' ? roller() : traktor(), this.mat); m.castShadow = true; m.visible = false; this.scene.add(m); G[wer] = m; } return G[wer]; }
  hat(id) { return this.hud.x.jagd[id]; }
  get fertig() { return JAGDEN.filter(q => this.hat(q.id)).length; }
  los(q) { const [n, x, z, y] = this.ziel(q.ort); this.auftrag.ende(null); this.warp(x, z, q.n, () => { this.sk.place(x, z, y); this.stell(q); }); }
  stell(q) {
    this.raus(); const A = ART[q.wer], s = this.sk, p = s.p; let b = null, bw = -1e9; for (let i = 0; i < 24; i++) { const w = i / 24 * Math.PI * 2, x = p.x + Math.sin(w) * 13, z = p.z + Math.cos(w) * 13; if (!cellAt(x, z)) continue; const f = surface(x, z), g = Math.cos(wr(w - s.yaw - Math.PI)) * 3 + Math.min(2, f[2]) * 2 + (this.frei(x, z, p.x, p.z) ? 5 : 0) - Math.abs(terrain(x, z) - p.y) * .5; if (f[2] > 1.2 && g > bw) { bw = g; b = [x, z]; } } b ||= [p.x - Math.sin(s.yaw) * 8, p.z - Math.cos(s.yaw) * 8];
    const n = STUFE.n, m = this.modell(q.wer); this.a = { q, A, m, x: b[0], z: b[1], y: terrain(...b), yaw: Math.atan2(p.x - b[0], p.z - b[1]), v: 0, warte: .5, intro: 2.6, vk: A.v * q.k * (q.art === 'holen' ? .82 : 1) * [.88, .97, 1.04][n], T: [], tk: 0, geist: 0, steh: 0, weit: 0, voll: [8, 11, 14][n], leben: [4, 3, 2][n], griff: 0, stun: 0, tw: 5, rt: 1.2, neig: 0, t: 0 }; m.visible = true;
    const o = { id: q.id, n: q.n, text: q.t, art: q.art === 'holen' ? 'sammel' : 'jagd', p: { n: q.art === 'holen' ? q.zahl : 1, was: 'Eimer' }, P: [], F: [], lim: 600, lohn: 60, jagd: q, los: () => this.los(q), abschluss: (_, t) => this.geschafft(q, t), leiste: a => this.leiste(a), wo: () => this.a && [this.a.x, this.a.z], grund: 'Zeit um' };
    this.auftrag.start(o); this.o = o; if (q.art === 'holen') this.beute(); $('#jleiste').hidden = false; $('#jleiste').classList.toggle('holt', q.art === 'holen'); $('#jl').textContent = q.art === 'holen' ? 'So nah ist er dran' : 'Abgehängt';
  }
  raus() { const a = this.a; if (!a) return; this.a = null; document.body.classList.remove('dschau'); a.m.visible = false; this.wurf.visible = false; this.w = null; $('#jleiste').hidden = true; }
  geschafft(q, t) { const X = this.hud.x.jagd, alt = X[q.id], w = Math.round(t * 10) / 10; X[q.id] = alt ? Math.min(alt, w) : w; this.hud.goal('jagd1'); if (this.fertig === JAGDEN.length) this.hud.goal('jagdalle'); this.zeichne(); return { best: alt && w < alt, lohn: alt ? 10 : 60, text: `${this.fertig} von ${JAGDEN.length} Verfolgungsjagden${!alt && this.fertig === JAGDEN.length ? ' · Neu in der Garderobe: Brett „Blinklicht“' : ''}` }; }
  leiste(b) { const a = this.a; if (!a) return ''; const d = Math.hypot(a.x - this.sk.p.x, a.z - this.sk.p.z), n = a.leben; return `${a.q.art === 'holen' ? `Eimer ${b.n}/${a.q.zahl} · ` : ''}${a.A.kurz} ${d < 95 ? Math.round(d) + ' m' : 'weit weg'} · ${'♥'.repeat(n)}`; }
  // Freie Sicht am Boden: kein Haus dazwischen
  frei(x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / 1.6); for (let i = 1; i < n; i++) if (surface(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)[2] < .45) return false; return true; }
  // Nächster Eimer: auf einem Weg, ein Stück entfernt vom Spieler und nicht beim Verfolger
  beute() {
    const p = this.sk.p, a = this.a, L = []; for (const w of waysNear(p.x, p.z, 170)) { const q = w[3]; for (let i = 0; i < q.length - 2; i += 2) { const x = (q[i] + q[i + 2]) / 20, z = (q[i + 1] + q[i + 3]) / 20, d = Math.hypot(x - p.x, z - p.z); if (d < 55 || d > 150 || !cellAt(x, z) || !inWorld(x, z, 40)) continue; const f = surface(x, z); if (f[2] < 1.5 || Math.min(f[0], f[1]) > .4 || Math.abs(terrain(x, z) - p.y) > 24) continue; L.push([Math.abs(d - 85) + (Math.hypot(x - a.x, z - a.z) < 45 ? 60 : 0) + Math.random() * 40, x, z]); } }
    L.sort((u, v) => u[0] - v[0]); const q = L[0] || [0, p.x + Math.sin(this.sk.yaw) * 40, p.z + Math.cos(this.sk.yaw) * 40]; this.auftrag.a.F.push({ x: q[1], z: q[2], y: null, da: true });
  }
  sagt(L) { this.leute?.sag(this.kopf ||= { f: 0 }, wahl(L), 2.2); }
  update(dt) {
    const a = this.a; if (!a) return; const C = this.auftrag, b = C.a, s = this.sk, p = s.p, A = a.A, q = a.q; if (!b || b.q !== this.o) { this.raus(); return; } a.t += dt;
    if (q.art === 'holen' && b.n < q.zahl && !b.F.some(f => f.da)) { b.F.length = 0; this.beute(); }
    const da = cellAt(p.x, p.z), bo = da ? terrain(p.x, p.z) : p.y, hoch = p.y - bo > 2.4 || s.mode === 'schirm', dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz), hs = Math.hypot(s.v.x, s.v.z), L = a.T;
    // Spur des Spielers: ihr folgt der Verfolger, wenn ein Haus die Sicht versperrt
    if (!hoch && da && (!L.length || Math.hypot(L.at(-1)[0] - p.x, L.at(-1)[1] - p.z) > 2.5)) { L.push([p.x, p.z]); if (L.length > 260) { L.shift(); a.tk = Math.max(0, a.tk - 1); } }
    if (a.warte > 0) { a.warte -= dt; if (a.warte <= 0) { this.on('los', a); this.sagt(A.ruf); } this.setz(a, dt); return; }
    a.stun = Math.max(0, a.stun - dt); if ((a.st = (a.st || 0) - dt) <= 0) { a.st = .12; a.sicht = d < 75 && this.frei(a.x, a.z, p.x, p.z); if (a.sicht) a.tk = Math.max(0, L.length - 1); }
    let zx = p.x, zz = p.z; if (a.sicht || !L.length) { const vor = Math.min(.9, d / Math.max(8, a.v)) * .55; if (!hoch) { zx += s.v.x * vor; zz += s.v.z * vor; } } else { while (a.tk < L.length - 1 && Math.hypot(L[a.tk][0] - a.x, L[a.tk][1] - a.z) < 4.5) a.tk++; [zx, zz] = L[Math.min(a.tk, L.length - 1)]; }
    const wz = Math.atan2(zx - a.x, zz - a.z), err = wr(wz - a.yaw), f = surface(a.x, a.z), str = Math.min(f[0], f[1]) < .3, zd = Math.hypot(zx - a.x, zz - a.z); const grund = cl(s.tm[0], 13, 26); /* so schnell wie der Spieler ohne Turbo auf dieser Straße */ let vz = a.vk * grund * (str ? 1 : A.gras) * (d > 48 ? 1.42 : d > 28 ? 1.2 : 1) * (1 - .62 * Math.min(1, Math.abs(err) / 1.3)); if (hoch && zd < 7) vz = 0; if (d < 5 && !hoch) vz = Math.min(vz, hs + 2.6); if (a.stun > 0) vz = 0;
    a.v += cl(vz - a.v, -17 * dt, A.a * dt); const om = Math.min(A.w, 13 / Math.max(2, a.v)), dreh = cl(err * 4, -om, om); a.yaw = wr(a.yaw + dreh * dt * Math.min(1, .35 + a.v / 4)); a.neig += (cl(-dreh * a.v * .035, -.42, .42) - a.neig) * (1 - Math.exp(-dt * 7));
    let nx = a.x + Math.sin(a.yaw) * a.v * dt, nz = a.z + Math.cos(a.yaw) * a.v * dt; if (a.geist > 0) { /* festgefahren: ein Stück genau auf der Spur des Spielers */ a.geist -= dt; const z = L[Math.min(a.tk, L.length - 1)]; if (z) { const l = Math.hypot(z[0] - a.x, z[1] - a.z) || 1, w = Math.min(l, 9 * dt); nx = a.x + (z[0] - a.x) / l * w; nz = a.z + (z[1] - a.z) / l * w; a.v = 8; a.yaw = Math.atan2(z[0] - a.x, z[1] - a.z); } }
    else { const v = V(nx, 0, nz), h = s.w.push(v, A.r, a.y + .5); if (h) { nx = v.x; nz = v.z; a.v *= Math.exp(-dt * 3.5); } } if (!inWorld(nx, nz)) { nx = a.x; nz = a.z; a.v = 0; }
    const weg = Math.hypot(nx - a.x, nz - a.z); a.steh = vz > 3 && weg < dt * 1.6 && a.stun <= 0 ? a.steh + dt : Math.max(0, a.steh - dt * 2); if (a.steh > 1.1 && !hoch) { a.steh = 0; a.geist = 1.6; a.sicht = false; a.st = 1.7; let m = 1e9; L.forEach((k, i) => { const e = Math.hypot(k[0] - a.x, k[1] - a.z) - i * .02; if (e < m) { m = e; a.tk = i; } }); } a.x = nx; a.z = nz; this.setz(a, dt, weg);
    // Beim Einsammeln darf er nicht verloren gehen: weit hinten taucht er auf der Spur des Spielers wieder auf
    if (q.art === 'holen' && d > 105 && (a.fern = (a.fern || 0) + dt) > 3) { let i = L.length - 1; while (i > 0 && Math.hypot(L[i][0] - p.x, L[i][1] - p.z) < 65) i--; const e = L[i]; if (e && Math.hypot(e[0] - p.x, e[1] - p.z) >= 60 && cellAt(e[0], e[1])) { a.x = e[0]; a.z = e[1]; a.y = terrain(e[0], e[1]); a.tk = i; a.v = 8; a.yaw = Math.atan2(p.x - a.x, p.z - a.z); a.fern = 0; } } else if (d < 100) a.fern = 0;
    // Rufen, hupen, werfen
    if ((a.rt -= dt) <= 0) { a.rt = 4.5 + Math.random() * 4; if (d < 60) { if (Math.random() < .5) this.on('hupe', a); this.sagt(hoch ? A.oben : A.ruf); } } if (A.wurf) this.werfen(a, d, hoch, dt);
    // Abhängen: weit weg oder unerreichbar füllt die Leiste, Nähe leert sie
    const weit = d > 42 ? 1 : hoch && d > 7 || !a.sicht && d > 20 ? .8 : 0; a.weit = cl(a.weit + (weit ? weit * dt / a.voll : -dt * (d < 14 ? .16 : .06)), 0, 1); $('#jleiste i').style.transform = `scaleX(${q.art === 'flucht' ? a.weit : cl(1 - d / 60, 0, 1)})`; $('#jleiste').classList.toggle('nah', d < 12); const T = d < 12 && !hoch ? 'Dicht hinter dir!' : hoch ? 'Da kommt er nicht hin' : q.art === 'holen' ? 'So nah ist er dran' : 'Abgehängt'; if (T !== a.jt) $('#jl').textContent = a.jt = T;
    if (q.art === 'flucht' && a.weit >= 1) { b.n = 1; return; }
    // Erwischt: kurz zugreifen lassen, dann reißt man sich los oder es ist vorbei
    const nah = d < A.r + 1.15 && Math.abs(p.y - a.y) < 1.3 && a.stun <= 0 && s.mode !== 'grind'; a.griff = nah ? a.griff + dt * (s.mode === 'bail' ? 2 : 1) : Math.max(0, a.griff - dt); if (d < 3.2 && !nah && hs > 9 && (a.kn = (a.kn || 0) - dt) <= 0 && a.stun <= 0) { a.kn = 3; this.on('knapp'); } if (a.griff > .22) { a.griff = 0; a.leben--; this.sagt([A.da]); if (a.leben <= 0) { C.ende(false, `${A.n} hat dich erwischt`); this.raus(); return; } a.stun = 3.2; a.v = 0; a.weit *= .4; if (s.mode === 'ground' || s.mode === 'air') { const w = Math.max(hs, 12), e = hs > 2 ? [s.v.x / hs, s.v.z / hs] : [Math.sin(s.yaw), Math.cos(s.yaw)]; s.v.x = e[0] * w; s.v.z = e[1] * w; } s.fuel(.8); this.on('griff', a.leben); }
  }
  // Zum Auftakt zeigt die Kamera, wer da kommt; ein Druck überspringt
  get zeigt() { return this.a?.intro > 0; }
  schau(dt, i) { const a = this.a; if (!(a?.intro > 0)) return false; if (this.auftrag.a?.q !== this.o) { this.raus(); return false; } if (a.intro === 2.6) { this.on('hupe', a); this.sagt(a.A.ruf); } a.intro -= dt; a.t += dt; document.body.classList.toggle('dschau', a.intro > 0); a.v = 7; this.setz(a, dt); if (a.intro < 1.9 && (i.jumpHit || i.boostHit || i.trick)) { a.intro = 0; document.body.classList.remove('dschau'); } i.jumpHit = i.boostHit = false; i.trick = null; return a.intro > 0; }
  kamera(cam) { const a = this.a, k = a.q.wer === 'ordner' ? 1 : 1.5, w = a.yaw + .62 - a.intro * .12, d = (cam.aspect < 1 ? 5.2 : 3.7) * k, x = a.x + Math.sin(w) * d, z = a.z + Math.cos(w) * d; cam.position.set(x, Math.max(a.y + .95 * k, cellAt(x, z) ? terrain(x, z) + .4 : a.y), z); cam.lookAt(a.x, a.y + 1.25 * k, a.z); if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); } }
  setz(a, dt) {
    if (!cellAt(a.x, a.z)) return; const g = Math.max(terrain(a.x, a.z), s0(this.sk.w, a)), fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), h = (k) => { const x = a.x + fx * k, z = a.z + fz * k; return cellAt(x, z) ? terrain(x, z) : g; }; a.y += (g - a.y) * (1 - Math.exp(-dt * 16)); const nick = Math.atan2(h(.9) - h(-.9), 1.8), ro = a.q.wer === 'ordner' ? a.neig : a.neig * .15; a.nick = (a.nick || 0) + (nick - (a.nick || 0)) * (1 - Math.exp(-dt * 12)); a.m.position.set(a.x, a.y, a.z); a.m.quaternion.setFromEuler(this.eu.set(ro, a.yaw - Math.PI / 2, a.nick, 'YZX')); a.rm = Math.sin(a.t * 38) * .008 * Math.min(1, .3 + a.v / 12); a.m.position.y += a.rm;
  }
  werfen(a, d, hoch, dt) {
    const s = this.sk, p = s.p, w = this.w; if (w) { w.t += dt; w.vy -= 9.8 * dt; w.p.x += w.vx * dt; w.p.y += w.vy * dt; w.p.z += w.vz * dt; this.wurf.position.copy(w.p); this.wurf.rotation.x += dt * 9; if (Math.hypot(w.p.x - p.x, w.p.z - p.z) < .75 && Math.abs(w.p.y - p.y - .9) < 1.1) { this.on('treffer', w.p); s.v.x *= .55; s.v.z *= .55; this.w = null; } else if (w.t > 3 || cellAt(w.p.x, w.p.z) && w.p.y < terrain(w.p.x, w.p.z)) { this.on('daneben', w.p); this.w = null; } this.wurf.visible = !!this.w; return; }
    if ((a.tw -= dt) > 0 || d < 9 || d > 42 || !a.sicht || a.stun > 0) return; a.tw = [6, 4.4, 3.2][STUFE.n] + Math.random() * 2.5; const t = .35 + d / 26, st = [2.6, 1.7, 1.1][STUFE.n], zx = p.x + s.v.x * t + (Math.random() - .5) * st * 2, zz = p.z + s.v.z * t + (Math.random() - .5) * st * 2, y0 = a.y + 1.9; this.w = { p: V(a.x, y0, a.z), vx: (zx - a.x) / t, vz: (zz - a.z) / t, vy: (p.y + .8 - y0 + 4.9 * t * t) / t, t: 0 }; this.on('wurf', a);
  }
  // Fahrer auf den Sitz; läuft mit den übrigen Leuten in einem Bild
  bild(M) { const a = this.a; if (a && this.auftrag.a?.q !== this.o) this.raus(); if (!this.a || !cellAt(a.x, a.z)) return; const [h, l] = a.A.sitz, c = Math.cos(a.yaw), s = Math.sin(a.yaw), y = a.y + h + Math.sin(a.nick || 0) * l; M.dazu({ f: a.A.f, x: a.x + s * l, y, z: a.z + c * l, b: a.y, yaw: a.yaw, k: 'sitzen', t: a.t * .6 }); const k = this.kopf ||= {}; k.f = a.A.f; k.x = a.x + s * l; k.y = y; k.z = a.z + c * l; k.k = 'sitzen'; }
  zeichne() { for (const b of document.querySelectorAll('[data-jagd]')) { const h = this.hat(b.dataset.jagd); b.classList.toggle('hat', !!h); b.lastChild.textContent = h ? `${h.toFixed(1).replace('.', ',')} s` : ''; } $('#jz').textContent = `${this.fertig} von ${JAGDEN.length} geschafft`; }
}
const s0 = (w, a) => { const y = w.deckAt(a.x, a.z, a.y + .7); return y > a.y - 1.5 ? y : -1e9; };
