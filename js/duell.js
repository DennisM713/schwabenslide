// Trick-Duell: abwechselnd einen Trick vormachen. Wer ihn nicht nachmacht, bekommt einen Buchstaben; wer S-K-A-T-E voll hat, verliert
import * as T from 'three';
import { terrain, cellAt, surface, inWorld } from './assets.js';
import { STUFE } from './race.js';
import { TRICKS } from './skater.js';
import { DOPPEL, flip } from './tricks.js';
const $ = q => document.querySelector(q), cl = (v, a, b) => v < a ? a : v > b ? b : v, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), wahl = a => a[Math.random() * a.length | 0], WORT = 'SKATE';
// Trick: [Schwierigkeit, am Computer, am Handy]; ohne Anleitung kann nur der Spieler ihn vorlegen
const NOCH = 'sofort noch mal';
export const KANN = {
  Kickflip: [1, 'J drücken', 'nach links wischen'], Heelflip: [1, 'K drücken', 'nach rechts wischen'], 'Pop Shuvit': [1, 'L drücken', 'nach unten wischen'], '360 Flip': [2, 'I drücken', 'nach oben wischen'],
  180: [2, 'springen und ganz einlenken', 'springen und ganz einlenken'], Indy: [2, 'springen, nach rechts lenken, G halten', 'springen, nach rechts lenken, Grab halten'], Melon: [2, 'springen, nach links lenken, G halten', 'springen, nach links lenken, Grab halten'],
  'Double Kickflip': [3, 'J drücken, ' + NOCH, 'nach links wischen, ' + NOCH], 'Double Heelflip': [3, 'K drücken, ' + NOCH, 'nach rechts wischen, ' + NOCH], '360 Shuvit': [3, 'L drücken, ' + NOCH, 'nach unten wischen, ' + NOCH], '720 Flip': [4, 'I drücken, ' + NOCH, 'nach oben wischen, ' + NOCH], 360: [4, 'Springen lang halten und ganz einlenken', 'Springen lang halten und ganz einlenken'],
  'Varial Heelflip': [2], Laserflip: [3], Nosegrab: [2], Tailgrab: [2], Manual: [1], 540: [5], 720: [6] };
// f: Figur, k: Können 0 bis 1, S: höchste Schwierigkeit, zwei: Anteil der Doppelaufgaben
export const DUELLE = [
  ['d1', 'Skatepark Benzach', 'Remstal', 3, 'Toni', '#c9b8ff', .52, 2, 0, 'Toni übt noch', 'Wer einen Trick nicht nachmacht, bekommt einen Buchstaben. Bei S-K-A-T-E ist Schluss.'],
  ['d2', 'Skatepark Schorndorf', 'Schorndorf', 0, 'Jule', '#ff8ad0', .58, 2, 0, 'Jule und die Grabs', 'Jule greift gern ans Brett. Halt dich fest!'],
  ['d3', 'Skatepool Waiblingen', 'Waiblingen', 11, 'Pauli', '#ffa040', .63, 3, 0, 'Pauli dreht auf', 'Pauli kennt die doppelten Flips. Du auch?'],
  ['d4', 'Skateplatz Donzdorf', 'Filstal', 7, 'Mika', '#7fb2ff', .68, 3, .3, 'Mika macht zwei auf einmal', 'Manchmal will Mika zwei Tricks in einer Combo sehen.'],
  ['d5', 'Skatepark Geislingen', 'Geislingen', 6, 'Kalle', '#ff5a4a', .73, 4, .3, 'Kalle, Chef im Park', 'Kalle steht fast alles. Leg was Schweres vor!'],
  ['d6', 'Skateplatz Leonhardsviertel', 'Stuttgart', 9, 'Alex', '#4fd0c0', .80, 4, .5, 'Duell unter der Brücke', 'Alex fährt hier jeden Tag. Das wird eng.']
].map(([id, ort, geb, f, name, farbe, k, S, zwei, n, t]) => ({ id, ort, geb, f, name, farbe, k, S, zwei, n, t }));
const SPRUCH = { zeig: ['Guck her!', 'Des machsch mir nach!', 'So goht des!', 'Jetzt pass uff!'], steht: ['Easy!', 'Hanne doch!', 'Koi Problem!'], sturz: ['Ohje!', 'Mei Knie!', 'Des zählt net!'], lob: ['Net schlecht!', 'Reschpekt!', 'Ha no!'], buchstabe: ['No oiner für di!', 'Des war nix!', 'Schad!'] };
const LAUF = 1.0, AUS = 1.15, TEMPO = 4.6;
export class Duell {
  // d: { sk, hud, auftrag, leute, gegner, on(e, a), warp, ziel(name), touch() }
  constructor(d) { Object.assign(this, d); const X = this.hud.x; if (!X.duell || typeof X.duell !== 'object') X.duell = {}; this.a = null; this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.Q2 = new T.Quaternion(); this.E = new T.Euler(); this.S1 = V(1, 1, 1); this.kopf = { f: 0 }; }
  hat(id) { return this.hud.x.duell[id]; }
  get fertig() { return DUELLE.filter(q => this.hat(q.id)).length; }
  get laeuft() { return !!this.a; }
  los(q) { const [, x, z, y] = this.ziel(q.ort); this.auftrag.ende(null); this.warp(x, z, q.n, () => { this.sk.place(x, z, y); this.stell(q); }); }
  stell(q) {
    this.raus(); const FD = [[q.f, q.name, q.farbe, 1]]; this.gegner.weg(); this.gegner.bereit(FD); this.schild = this.gegner.namen[q.name]; this.a = { q, ich: 0, er: 0, ph: 'pause', t: 3.2, dann: 'zeigt', war: new Set(), wo: null, dir: 1, i0: 0, ruhe: 0, y: 0 }; this.linie();
    this.o = { id: q.id, n: q.n, text: q.t, art: 'duell', p: { n: 1 }, P: [], lim: 1800, lohn: 60, duell: q, los: () => this.los(q), abschluss: (_, t) => this.geschafft(q, t), leiste: () => this.leiste(), uhr: () => this.a?.frist ? Math.max(0, this.a.t) : -1, grund: 'Zeit um' }; this.auftrag.start(this.o); $('#duell').hidden = false; $('#dname').textContent = q.name; this.buchstaben();
  }
  raus() { if (!this.a) return; this.a = null; if (this.schild) this.schild.visible = false; for (const b of this.gegner.B) b.visible = false; $('#duell').hidden = true; }
  geschafft(q, t) { const X = this.hud.x.duell, alt = X[q.id], n = this.a?.ich ?? 0, w = Math.round(t * 10) / 10; X[q.id] = alt ? Math.min(alt, w) : w; this.hud.goal('duell1'); if (!n) this.hud.goal('duell0'); const neu = !alt && this.fertig === DUELLE.length; if (neu) this.hud.goal('duellalle'); this.zeichne(); return { best: alt && w < alt, lohn: alt ? 15 : 60, text: `${this.fertig} von ${DUELLE.length} Duellen${neu ? ' · Neu in der Garderobe: Brett „S-K-A-T-E“' : ''}` }; }
  buchstaben() { const a = this.a; for (const [id, n] of [['#dich', a.ich], ['#der', a.er]]) $(id).replaceChildren(...[...WORT].map((c, i) => { const s = document.createElement('i'); s.textContent = c; s.className = i < n ? 'on' : ''; return s; })); }
  name(L) { return L.join(' und '); }
  leiste() { const a = this.a; if (!a) return ''; const q = a.q; if (a.ph === 'nach') { const f = L => L.map(n => KANN[n][this.touch() ? 2 : 1]).join('; '); return `${this.name(a.soll)}: ${f(a.soll)}`; } if (a.ph === 'vor') return 'Du legst vor: Zeig einen Trick!'; if (a.ph === 'zeigt') return `${q.name} macht vor: ${this.name(a.soll)}`; if (a.ph === 'gegner') return `${q.name} versucht: ${this.name(a.soll)}`; return a.info || q.name + ' fängt an'; }
  // Freie gerade Strecke für die Vorführung: möglichst vor dem Spieler, eben und mit Abstand zu Häusern
  linie() {
    const p = this.sk.p, a = this.a, L = (LAUF + AUS + 1.2) * TEMPO, W = this.sk.w; let b = null, bw = -1e9; for (let i = 0; i < 16; i++) for (const r of [6, 9, 13]) { const w = this.sk.yaw + i / 16 * Math.PI * 2, mx = p.x + Math.sin(w) * r, mz = p.z + Math.cos(w) * r; for (const e of [0, .8, -.8, Math.PI / 2]) { const y = w + Math.PI / 2 + e, dx = Math.sin(y), dz = Math.cos(y); let g = Math.cos(w - this.sk.yaw) * 1.5 - Math.abs(e) * .3, h = null, hh = null; for (let k = -L / 2; k <= L / 2; k += 1.1) { const x = mx + dx * k, z = mz + dz * k; if (!cellAt(x, z) || !inWorld(x, z, 5)) { g = -1e9; break; } const s = surface(x, z)[2], t = this.boden(x, z, p.y); if (s < 1) g -= 9; else if (s < 2) g -= 1; const v = V(x, 0, z); if (W.push(v, .45, t + .4)) g -= 6; if (h !== null) { g -= Math.abs(t - h) * 5; if (hh !== null) g -= Math.abs(t - 2 * h + hh) * 14; } hh = h; h = t; } if (g > bw) { bw = g; b = [mx - dx * L / 2, mz - dz * L / 2, dx, dz]; } } }
    if (b) { a.wo = b; a.guete = bw; const [x, z] = b, my = Math.atan2(b[2], b[3]), cx = x + b[2] * L / 2, cz = z + b[3] * L / 2; let s = Math.cos(my) * (p.x - cx) - Math.sin(my) * (p.z - cz) >= 0 ? -1 : 1; const frei = s => { let m = 9; for (const k of [2, 3.2, 4.4, 5.6]) { const v = V(cx + b[3] * s * k, 0, cz - b[2] * s * k); m = Math.min(m, surface(v.x, v.z)[2]); if (W.push(v, .7, p.y + .6)) m -= 2; } return m; }; if (frei(s) < .8 && frei(-s) > frei(s)) s = -s; a.seite = s; }
  }
  boden(x, z, y) { return Math.max(terrain(x, z), this.sk.w.deckAt(x, z, y + 1.5)); }
  // Was sich der Gegner ausdenkt: nichts doppelt, mit jedem Buchstaben etwas schwerer
  denk() { const a = this.a, q = a.q, max = Math.min(q.S, 1 + Math.floor((a.ich + a.er + a.war.size) / 2) + (q.S > 2 ? 1 : 0)), A = Object.keys(KANN).filter(n => KANN[n][1] && KANN[n][0] <= max && KANN[n][0] <= [3, 4, 4][STUFE.n]), L = A.filter(n => !a.war.has(n)), n = wahl(L.length ? L : A), soll = [n]; if (Math.random() < q.zwei * [.5, 1, 1.3][STUFE.n] && KANN[n][0] < 3) { const m = /^\d+$/.test(n) ? wahl(['Kickflip', 'Heelflip', 'Pop Shuvit']) : '180'; if (!/Indy|Melon/.test(n) && m !== n) soll.push(m); } for (const s of soll.slice(0, 1)) a.war.add(s); return soll; }
  schwer(L) { return L.reduce((s, n) => s + KANN[n][0], 0) + (L.length - 1) * .5; }
  steht(L, extra = 0) { const a = this.a; return Math.random() < cl(a.q.k + extra + [-.10, 0, .05][STUFE.n] - .15 * (this.schwer(L) - 1), .10, .97); }
  phase(p, t, m = {}) { const a = this.a; Object.assign(a, { ph: p, t, frist: 0 }, m); if (p === 'zeigt' || p === 'gegner') { a.lt = 0; a.dir = -a.dir; a.gut = p === 'zeigt' ? this.steht(a.soll, .32) : this.steht(a.soll); a.kam = null; document.body.classList.add('dschau'); } else document.body.classList.remove('dschau'); if (p === 'nach' || p === 'vor') { a.frist = 1; a.t0 = t; a.i0 = this.sk.combo.length; a.C = this.sk.combo; a.ruhe = 0; a.fiel = false; } }
  pause(info, dann, t = 1.7) { this.phase('pause', t, { info, dann }); }
  get zeigt() { return !!this.a && (this.a.ph === 'zeigt' || this.a.ph === 'gegner'); }
  // Solange vorgeführt wird, steht der Spieler still; ein Druck überspringt
  schau(dt, i) {
    if (!this.zeigt) return false; const a = this.a; if (this.auftrag.a?.q !== this.o) { this.raus(); return false; } a.lt += dt; const weg = a.lt > .9 && (i.jumpHit || i.boostHit || i.trick); i.jumpHit = i.boostHit = false; i.trick = null; const d = LAUF + this.flugzeit() + AUS; if (weg && a.lt < LAUF + this.flugzeit()) a.lt = LAUF + this.flugzeit(); if (!a.ton && a.lt > LAUF) { a.ton = 1; this.on('pop'); } if (a.ton === 1 && a.lt > LAUF + this.flugzeit()) { a.ton = 2; this.on(a.gut ? 'land' : 'sturz', a.pos); this.sagt(a.gut ? SPRUCH.steht : SPRUCH.sturz); } if (a.lt < d) return true; a.ton = 0;
    if (a.ph === 'zeigt') { if (a.gut) this.phase('nach', [24, 18, 14][STUFE.n] + (a.soll.length > 1 ? 6 : 0)); else this.pause(`${a.q.name} stürzt. Jetzt legst du vor!`, 'vor'); } else if (a.gut) { this.on('schade', `${a.q.name} steht den Trick`); this.pause(`${a.q.name} hat ihn. Weiter geht’s!`, 'zeigt'); } else { a.er++; this.buchstaben(); this.on('punkt', `${a.q.name} bekommt ein ${WORT[a.er - 1]}`); if (a.er >= 5) { this.auftrag.a.n = 1; return false; } this.pause(`${a.q.name} bekommt ein ${WORT[a.er - 1]}`, 'zeigt'); } return false;
  }
  sagt(L) { this.leute?.sag(this.kopf, wahl(L), 1.7); }
  flugzeit() { const s = this.a.soll; return s ? .84 + (this.schwer(s) > 3 ? .16 : 0) : .9; }
  // Neue Tricks des Spielers seit Beginn des Zugs, ohne Vorsilben
  neu() { const a = this.a, c = this.sk.combo; if (c !== a.C) { a.C = c; a.i0 = 0; } return [...new Set(c.slice(a.i0).map(n => n.replace(/^(FS|BS) /, '')).filter(n => KANN[n]))]; }
  update(dt) {
    const a = this.a; if (!a) return; const s = this.sk; if (this.auftrag.a?.q !== this.o) { this.raus(); document.body.classList.remove('dschau'); return; } if (this.zeigt) return; const am = s.mode === 'ground';
    if (a.ph === 'pause') { a.t -= dt; if (a.t <= 0 && am) { if (a.dann === 'zeigt') { a.soll = this.denk(); this.linie(); this.phase('zeigt', 0); this.sagt(SPRUCH.zeig); } else if (a.dann === 'gegner') this.phase('gegner', 0); else { this.phase('vor', [26, 20, 16][STUFE.n]); this.on('dran', 'Du legst vor!'); } } return; }
    a.t -= dt; if (s.mode === 'bail') { if (!a.fiel) { a.fiel = true; a.C = null; } } else if (a.fiel) { a.fiel = false; a.C = s.combo; a.i0 = s.combo.length; if (a.ph === 'vor') { this.pause('Gestürzt, der Zug ist weg', 'zeigt'); return; } if (STUFE.n > 0) { this.patzer(); return; } }
    const N = s.mode === 'bail' ? [] : this.neu(); a.ruhe = am && N.length ? a.ruhe + dt : 0;
    if (a.ph === 'nach') { if (am && a.soll.every(n => N.includes(n))) { this.on('gut', this.name(a.soll) + '!'); this.sagt(SPRUCH.lob); this.pause('Geschafft! Jetzt legst du vor', 'vor', 1.3); } else if (a.t <= 0 && am) this.patzer(); return; }
    if (a.ruhe > .12) { if (Object.keys(KANN).filter(n => KANN[n][1] && !a.war.has(n)).length < 4) a.war.clear(); const L = N.filter(n => !a.war.has(n)).sort((x, y) => KANN[y][0] - KANN[x][0]).slice(0, 2); a.i0 = s.combo.length; if (!L.length) { this.on('schade', 'Den hatten wir schon!'); return; } for (const n of L) a.war.add(n); a.soll = L; this.linie(); this.on('gut', this.name(L) + '!'); this.pause(`${a.q.name} muss nachmachen: ${this.name(L)}`, 'gegner', 1.2); } else if (a.t <= 0 && am) this.pause('Zu lang überlegt', 'zeigt');
  }
  patzer() { const a = this.a; a.ich++; this.buchstaben(); this.on('minus', `Du bekommst ein ${WORT[a.ich - 1]}`); this.sagt(SPRUCH.buchstabe); if (a.ich >= 5) { this.auftrag.ende(false, `${a.q.name} gewinnt das Duell`); this.raus(); return; } this.pause(`Du bekommst ein ${WORT[a.ich - 1]}`, 'zeigt'); }
  // Lage des Gegners zur Zeit t der Vorführung
  lage(t) { const a = this.a, [x, z, dx, dz] = a.wo, L = (LAUF + AUS + 1.2) * TEMPO, f = this.flugzeit(), brems = Math.max(0, t - LAUF - f), s = Math.min(t, LAUF + f) * TEMPO + (brems - Math.min(1.15, brems) ** 2 * .36) * TEMPO + .6, u = a.dir > 0 ? s : L - s; return [x + dx * u, z + dz * u, Math.atan2(dx * a.dir, dz * a.dir)]; }
  bild(M, cam, dt) {
    if (this.a && this.auftrag.a?.q !== this.o) { this.raus(); document.body.classList.remove('dschau'); } const a = this.a; if (!a || !a.wo) return; const zeig = this.zeigt, F = this.flugzeit(), t = zeig ? a.lt : LAUF + F + AUS, [x, z, yaw0] = zeig || a.kam ? this.lage(t) : [a.wo[0], a.wo[1], Math.atan2(this.sk.p.x - a.wo[0], this.sk.p.z - a.wo[1])]; if (!cellAt(x, z)) { this.schild.visible = false; for (const b of this.gegner.B) b.visible = false; return; }
    let yaw = yaw0, y = this.boden(x, z, a.py ?? this.sk.p.y), g = y, roll = 0, gier = 0, brettY = y, p = 0, weg = 0, kipp = 0; if (!zeig) { yaw = Math.atan2(this.sk.p.x - x, this.sk.p.z - z); } else {
      const u = cl((t - LAUF) / F, 0, 1), im = u > 0 && u < 1, S = a.soll; a.py = y; if (im) { const h = 4 * u * (1 - u) * (1.05 + (F - .84) * 2); y += h; brettY = y - .05; p = S.some(n => /Indy|Melon/.test(n)) && u > .2 && u < .8 ? 2 : 2; }
      const k = u * F, dk = Object.keys(TRICKS).find(k => S.includes(TRICKS[k][0])), dd = Object.keys(DOPPEL).find(k => S.includes(DOPPEL[k][0])), w = S.find(n => /^\d+$/.test(n)); if (im || u >= 1) { const d = dk ? TRICKS[dk] : dd ? DOPPEL[dd] : null; if (d) { const e = [d[0], d[1], d[2], Math.min(d[3], F * .8)]; [roll, gier] = flip({ t: cl(k - F * .08, 0, e[3]), d: e }); } if (w) yaw += Math.PI * w / 180 * (u * u * (3 - 2 * u)); if (S.includes('Indy')) kipp = .5 * Math.sin(u * Math.PI); if (S.includes('Melon')) kipp = -.5 * Math.sin(u * Math.PI); }
      if (t < LAUF) p = t < LAUF * .5 ? (Math.floor(t * 4) % 2 ? 5 : 6) : 1; if (u >= 1) { const n = t - LAUF - F; p = n < .25 ? 1 : 0; if (!a.gut) { weg = n; p = n < .5 ? 7 : 0; y = g; } }
    }
    a.pos = { x, y: g, z }; const E = this.pe ||= { p: [0, 0, 0], ps: 0 }; this.gegner.pose(E, p, dt); if (kipp && p === 2) E.p[2] = Math.max(E.p[2], .4); M.dazu({ f: a.q.f, x, y: y + (weg ? -.08 : 0), z, b: g, yaw, p: E.p }); Object.assign(this.kopf, { f: a.q.f, x, y, z, k: 'stehen' });
    // Brett: folgt den Füßen, nach einem Sturz rollt es allein weiter
    const fx = Math.sin(yaw0), fz = Math.cos(yaw0), s = weg ? Math.min(3.2, weg * 3.6) : 0, bx = x + fx * s, bz = z + fz * s; if (weg) brettY = this.boden(bx, bz, g); else if (!(t > LAUF && t < LAUF + F && zeig)) brettY = g; this.Q.setFromEuler(this.E.set(0, weg ? yaw0 + weg * 1.4 : yaw + gier, 0)); this.Q2.setFromEuler(this.E.set(0, 0, weg ? 0 : roll + kipp * .8)); this.Q.multiply(this.Q2); this.M.compose(V(bx, brettY + .08, bz).add(V(0, -.08, 0).applyQuaternion(this.Q)), this.Q, this.S1); for (const b of this.gegner.B) { b.setMatrixAt(0, this.M); b.count = 1; b.visible = true; b.instanceMatrix.needsUpdate = true; }
    const S = this.schild, dc = Math.hypot(x - cam.position.x, z - cam.position.z); S.visible = dc < 80 && dc > 2; if (S.visible) { const q = cl(dc * .085, .62, 4); S.position.set(x, y + 1.98 + q * .16, z); S.scale.set(q * S.breit, q * .3, 1); S.material.opacity = 1; }
  }
  // Kamera seitlich auf Kniehöhe, sie schwenkt mit
  kamera(cam) { const a = this.a, F = this.flugzeit(), [mx, mz] = this.lage(LAUF + F * .5), [x, z] = this.lage(Math.min(a.lt, LAUF + F + .8)), [, , dx, dz] = a.wo, s = a.seite, d = cam.aspect < 1 ? 7.6 : 5.4, y = this.boden(mx, mz, a.py ?? this.sk.p.y), cx = mx + dz * s * d, cz = mz - dx * s * d; cam.position.set(cx, Math.max(y + .95, cellAt(cx, cz) ? this.boden(cx, cz, y) + .5 : y), cz); a.kam = 1; cam.lookAt(mx + (x - mx) * .72, y + (cam.aspect < 1 ? 1.2 : 1.75), mz + (z - mz) * .72); const f = 52; if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } }
  zeichne() { for (const b of document.querySelectorAll('[data-duell]')) { const h = this.hat(b.dataset.duell); b.classList.toggle('hat', !!h); b.lastChild.textContent = h ? 'gewonnen' : ''; } $('#dz').textContent = `${this.fertig} von ${DUELLE.length} gewonnen`; }
}
