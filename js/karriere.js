// Karriere: Gebiete nacheinander mit Sternen freischalten. Freie Fahrt bleibt davon unberührt, beide teilen sich Medaillen, Aufträge und Pokale
import * as T from 'three';
import { G, C, SPERRE, gebiet, terrain, waysNear } from './assets.js';
import { RACES, zeiten, medaille } from './race.js';
import { AUFTRAEGE } from './auftrag.js';
import { grund } from './flugzeug.js';
import { gruppe, aufschlagen } from './menue.js';
import { strom, text, bytes } from './geist.js';
const $ = q => document.querySelector(q), cl = (v, a, b) => v < a ? a : v > b ? b : v;
// Gebiete: Nummer wie gebiet() in assets.js, nötige Sterne, was vorher offen sein muss, das Rennen gegen den Platzhirsch [Figur, Name, Farbe, Können], Blickpunkt der Kamerafahrt [x, z, Richtung, Umkreis]
export const GEBIETE = {
  rem: { i: 1, n: 'Remstal', s: 0 },
  scho: { i: 2, n: 'Schorndorf und Schurwald', k: 'Schorndorf', s: 10, nach: 'rem', r: 'abfahrt', h: [6, 'Rems-Rudi', '#ff5a4a', 1.2], t: 'Du willsch nach Schorndorf? Dann fahr erscht mal gega mi: von de Drei Riesa nab zom Marktplatz!', ort: [10040, -111, .15, 330], w: 'Brett „Fachwerk“' },
  waib: { i: 7, n: 'Waiblingen, Fellbach und Bad Cannstatt', k: 'Waiblingen', s: 16, nach: 'rem', r: 'ort', h: [9, 'Wasen-Walle', '#4fd0c0', 1.17], t: 'Du willsch uff de Wasen? Erscht zeigsch mir von Endersbach nach Großheppach, was dei Brettle kann!', ort: [-5449, -3055, 0, 380], w: 'Brett „Neckar“' },
  fils: { i: 3, n: 'Filstal', k: 'Filstal', s: 22, nach: 'scho', r: 'engel', h: [7, 'Fils-Fritz', '#7fb2ff', 1.15], t: 'Ins Filstal kommt net jeder. Vom Goldboden nab nach Winterbach: Wer zuerst unten isch, hat recht.', ort: [30999, 13031, -1.66, 380], w: 'Brett „Windräder“' },
  stgt: { i: 4, n: 'Stuttgart', k: 'Stuttgart', s: 22, nach: 'rem', r: 'burg', h: [0, 'Kessel-Kim', '#ff8ad0', 1.15], t: 'Im Kessel fahren wir schneller als hier auf dem Dorf. Beweis mir am Landgut Burg das Gegenteil!', ort: [-15404, 2985, 0, 430], w: 'Brett „Kesselnacht“' },
  kais: { i: 5, n: 'Kaiserberge', k: 'Kaiserberge', s: 35, nach: 'fils', r: 'staufen', h: [11, 'Staufer-Steff', '#ffa040', 1.11], t: 'Drei Berge, ein Chef, und des bin i. Schlag mi an der Burg Staufeneck, dann lass i di nauf.', ort: [24022, 6726, 0, 430], w: 'Brett „Drei Berge“' },
  geis: { i: 6, n: 'Geislingen und Bad Überkingen', k: 'Geislingen', s: 50, nach: 'fils', r: 'sied', h: [3, 'Steigen-Sascha', '#c9b8ff', 1.08], t: 'Bis hierher und net weiter! Wer nach Geislingen will, muss erscht an mir vorbei.', ort: [33487, 20919, 0, 420], w: 'Brett „Steige“' }
};
const FINALE = 65, NR = Object.fromEntries(Object.entries(GEBIETE).map(([k, g]) => [g.i, k]));
export { medaille };
const el = (e, t, c) => { const q = document.createElement(e); if (t) q.textContent = t; if (c) q.className = c; return q; };
const SCHLOSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7.5a5 5 0 0 1 10 0V10h1.5v11h-13V10zm2.4 0h5.2V7.5a2.6 2.6 0 0 0-5.2 0z" fill="currentColor"/></svg>';
export class Karriere {
  // o: { sk, hud, race, geist, auftrag, karte, world, scene, warp, startRace, snd, fx, play }
  constructor(o) {
    Object.assign(this, o); const X = this.hud.x; if (!X.kar || typeof X.kar !== 'object') X.kar = {}; const K = this.K = X.kar; K.an = !!K.an; K.offen = Array.isArray(K.offen) ? K.offen.filter(k => GEBIETE[k] || k === 'finale') : []; K.ruf = Array.isArray(K.ruf) ? K.ruf : [];
    this.zone = null; this.flug = null; this.nach = null; this.gast = null; this.letzt = null; this.duell = null; this.t = 0; this.bt = 0; this.stand = this.sterne; this.B = []; this.bau(); this.hud.kar = this; this.karte.kar = this;
    for (const b of document.querySelectorAll('[data-modus]')) b.addEventListener('click', () => this.setz(b.dataset.modus === 'kar')); this.regel();
  }
  get an() { return this.K.an; }
  // --- Sterne: Bronze 1, Silber 2, Gold 3, jeder Auftrag und jeder Pokal 1 ---
  get sterne() { const H = this.hud; let n = 0; for (const id in RACES) n += medaille(id, H.times[id], H.x.med?.[id]); for (const q of AUFTRAEGE) if (H.x.auf?.[q[0]]) n++; for (const q of G.sp.ziel) if (H.pokale.has(q[0])) n++; return n; }
  offen(k) { return k === 'rem' || this.K.offen.includes(k); }
  bereit(k) { const g = GEBIETE[k]; return !this.offen(k) && this.sterne >= g.s && this.offen(g.nach); }
  get finale() { return this.offen('geis') && this.sterne >= FINALE; }
  // Was fehlt noch? Kurzer Text für Schild, Karte und Menü
  fehlt(k) { const g = GEBIETE[k], n = g.s - this.sterne; return !this.offen(g.nach) ? `erst ${GEBIETE[g.nach].k}` : n > 0 ? `noch ${n} ${n === 1 ? 'Stern' : 'Sterne'}` : `${g.h[1]} wartet`; }
  zu(x, z) { if (!this.an) return null; const k = NR[gebiet(Math.floor(x / C), Math.floor(z / C))]; return k && !this.offen(k) ? k : null; }
  // Gesperrtes Rennen: Gebiet, 'finale' oder null
  rennenZu(id) { if (!this.an) return null; const P = G.w.routes[id]; if (id === 'geis') return this.finale ? null : 'finale'; return this.zu(P[0][0], P[0][1]); }
  satz(k) { if (k === 'finale') return this.offen('geis') ? `Das Finale beginnt mit ${FINALE} Sternen, du hast ${this.sterne}` : 'Das Finale kommt ganz zum Schluss, erst muss Geislingen offen sein'; const f = this.fehlt(k); return `${GEBIETE[k].n}: ${f}${/^erst/.test(f) ? ' öffnen' : ''}`; }
  // Schloss auf der Karte: Kennung, Name, was fehlt
  schild(i) { const k = NR[i]; return [k, GEBIETE[k].k, this.fehlt(k)]; }
  get bild() { return SCHLOSS; }
  // Abgelehnter Sprung: im Menü und auf der Karte bleibt man, wo man ist
  nein(k) { this.halt = performance.now(); this.snd.event('bump', 3, 'kante'); const t = this.satz(k); if (this.karte.open) this.karte.sag(t); else if (document.body.classList.contains('paused')) { const m = $('#kmsg'); m.textContent = t; aufschlagen('f-kar'); } else this.hud.toast('Gesperrt · ' + t, 3000); }
  get gehalten() { const h = this.halt; this.halt = 0; return h && performance.now() - h < 80; }
  // --- Sperren ein- und ausschalten ---
  regel() {
    const Z = this.an && !this.gast ? Object.keys(GEBIETE).filter(k => !this.offen(k)).map(k => GEBIETE[k].i) : []; SPERRE.f = Z.length ? (a, b) => Z.includes(gebiet(a, b)) : null; SPERRE.hit = 0; this.bp = null; this.karte.art = null; document.body.classList.toggle('karriere', this.an);
    for (const b of document.querySelectorAll('[data-modus]')) b.setAttribute('aria-pressed', (b.dataset.modus === 'kar') === this.an); this.schilder(); this.hud.goals(); this.hud.traubenstand(); this.zeichne();
  }
  setz(an) { if (an === this.an) return; this.K.an = an; this.gast = this.duell = this.nach = null; if (an && this.race.state) this.abbruch(); if (this.auftrag.k === 'hirsch') this.auftrag.karte(null); if (this.auftrag.a && this.zu(this.sk.p.x, this.sk.p.z)) this.auftrag.ende(null); this.regel(); this.hud.save(); if (an) { gruppe('spiel'); $('#f-kar').open = true; $('#kmsg').textContent = ''; } }
  // Nach Rennen, Auftrag und Pokal: neue Sterne melden, Platzhirsch ankündigen
  pruef() {
    const n = this.sterne, d = n - this.stand; this.stand = n; if (!this.an) return d; if (d > 0) { this.hud.pop(`+${d} ${d === 1 ? 'Stern' : 'Sterne'}`, 'gold'); this.schilder(); this.karte.art = null; this.hud.goals(); this.hud.traubenstand(); }
    for (const k in GEBIETE) if (k !== 'rem' && this.bereit(k) && !this.K.ruf.includes(k)) { this.K.ruf.push(k); (this.warte ||= []).push(k); this.hud.save(); } if (this.finale && !this.offen('finale') && !this.K.ruf.includes('finale')) { this.K.ruf.push('finale'); (this.warte ||= []).push('finale'); this.hud.save(); } return d;
  }
  // --- Rennen gegen den Platzhirsch und Finale gegen alle ---
  feld(k) { return k === 'finale' ? Object.values(GEBIETE).filter(g => g.h).map(g => g.h) : [GEBIETE[k].h]; }
  antreten(k) { if (k === 'finale') { if (this.finale) this.startRace('geis'); else this.nein(k); return; } if (!this.bereit(k)) { this.nein(k); return; } this.startRace(GEBIETE[k].r, null, { hirsch: k }); }
  abbruch() { this.race.stop(); this.race.gegner?.weg(); this.hud.result(null); }
  // Ergebnis eines Rennens; platz = 0 heißt: Figuren waren noch nicht geladen, dann zählt die Zeit
  ziel(a, platz) {
    const Z = [], n = medaille(a.id, a.t, this.hud.med(a)); if (!this.an) return Z; Z.push(['Sterne', '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n))]); const k = this.duell; if (k && GEBIETE[k]) { const g = GEBIETE[k], sieg = platz ? platz === 1 : a.t <= zeiten(a.id)[0] * g.h[3]; if (sieg) { this.oeffne(k); Z.push([g.h[1], 'geschlagen', 'gut']); Z.push([g.k, 'ist jetzt offen', 'gut']); } else Z.push([g.h[1], 'war schneller', 'schlecht']); }
    if (a.id === 'geis' && this.finale && !this.offen('finale')) { this.K.offen.push('finale'); this.nach = 'finale'; Z.push(['Karriere', 'Schwabenmeister!', 'gut']); this.hud.save(); this.regel(); } return Z;
  }
  oeffne(k) { if (this.offen(k)) return; this.K.offen.push(k); this.duell = null; this.nach = k; this.hud.save(); this.regel(); }
  // --- Kamerafahrt über das neue Gebiet ---
  rundblick(k) {
    this.nach = null; if (k === 'finale') { const p = this.sk.p; this.sk.v.set(0, 0, 0); this.los(k, p.x, p.z, 95, 'Finale geschafft', 'Schwabenmeister', 'Neu in der Garderobe: Meisterjacke und Leuchtspur „Goldstaub“'); return; } const g = GEBIETE[k], [x, z, y, r] = g.ort;
    this.warp(x, z, g.n, () => { this.sk.place(x, z, y); this.los(k, x, z, r, 'Neues Gebiet', g.n, 'Neu in der Garderobe: ' + g.w); }, true);
  }
  los(k, x, z, r, a, b, c) { this.flug = { k, t: 0, d: 10, x, z, r, y: terrain(x, z), a: this.sk.yaw + 2.2 }; const e = $('#ktitel'); e.replaceChildren(el('small', a), el('b', b), el('span', c)); document.body.classList.add('kflug'); this.snd.event('win'); }
  kamera(cam) { const f = this.flug, u = cl(f.t / f.d, 0, 1), e = u * u * (3 - 2 * u), a = f.a + e * 2.5, r = f.r * (1.3 - .55 * e), x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r, y = Math.max(f.y + r * (.62 - .12 * e), grund(x, z) + 26); cam.position.set(x, y, z); cam.lookAt(f.x, f.y + f.r * .05, f.z); }
  // true, solange die Fahrt läuft: Figur und Rennen stehen dann still
  schau(dt, i) { const f = this.flug; if (!f) return false; f.t += dt; const weg = f.t > 1.2 && (i.jumpHit || i.boostHit || i.trick); i.jumpHit = i.boostHit = false; i.trick = null; if (f.t < f.d && !weg) return true; this.flug = null; document.body.classList.remove('kflug'); this.fertig?.(); return false; }
  // --- Laufend: Grenze, Rückweg, Einladung ---
  update(dt) {
    const s = this.sk, p = s.p; if (!this.an) return; const R = this.race; if (this.duell && !R.state && $('#result').hidden) this.duell = null;
    if (this.gast) { if (R.state) this.gast.da = [p.x, p.z]; else if (this.gast.da && ($('#result').hidden || Math.hypot(p.x - this.gast.da[0], p.z - this.gast.da[1]) > 160)) { this.gast = null; this.regel(); } else return; if (this.gast) return; }
    if (this.nach && $('#result').hidden && !R.state) { this.rundblick(this.nach); return; }
    const k = G.tief ? null : this.zu(p.x, p.z); if (SPERRE.hit || (s.mode === 'flieger' && s.sperr)) { this.grenze(NR[SPERRE.hit || s.sperr]); SPERRE.hit = 0; } if (!k) { if (!G.tief && s.mode !== 'flieger' && (this.lt = (this.lt || 0) - dt) < 0) { this.lt = .5; this.letzt = [p.x, p.z, s.yaw]; } } else if (s.mode !== 'flieger' || !this.letzt || this.heim) { this.zurueck(k); return; }
    if ((this.bt -= dt) < 0) { this.bt = .4; this.zaeune(); } if (this.gt > 0) this.gt -= dt; if (this.auftrag.k !== 'hirsch') this.ht = 0; else if ((this.ht += dt) > 18) this.auftrag.karte(null);
    if (this.warte?.length && !R.state && !G.tief && $('#result').hidden && !this.auftrag.a && (!this.auftrag.k || this.auftrag.k === 'frage') && s.mode === 'ground' && (this.wt = (this.wt || 0) + dt) > 2.5) { this.wt = 0; const w = this.warte.shift(); if (w === 'finale') this.auftrag.karte('hirsch', 'Das Finale', 'Alle Platzhirsche warten am Bahnhof Beutelsbach: 44 Kilometer bis zum Sternplatz in Geislingen. Unterwegs wird dein Stand an jeder Etappe gemerkt.', '', 'Antreten', 'Später'); else { const g = GEBIETE[w]; this.auftrag.karte('hirsch', g.h[1] + ' fordert dich heraus', g.t, `Gewinnst du, öffnet sich: ${g.n}`, 'Antreten', 'Später'); } this.auftrag.hirsch = w; this.snd.event('goal'); }
  }
  // In ein gesperrtes Gebiet geraten, etwa nach einer Herausforderung: zurück an die letzte offene Stelle
  zurueck(k) { this.heim = false; let [x, z, y] = this.letzt || [-236, -52, .26]; if (this.flug) return; if (this.zu(x, z)) [x, z, y] = [-236, -52, .26]; this.hud.toast(`${GEBIETE[k].n} ist noch gesperrt`, 3000); if (Math.hypot(x - this.sk.p.x, z - this.sk.p.z) < 90) this.sk.place(x, z, y + Math.PI, 4); else this.warp(x, z, 'Zurück', () => this.sk.place(x, z, y), true); }
  grenze(k) {
    const s = this.sk, p = s.p, v = s.v; if (!GEBIETE[k]) return; if (/ground|air/.test(s.mode)) { let nx = 0, nz = 0; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = p.x + Math.sin(a) * 34, z = p.z + Math.cos(a) * 34; if (this.zu(x, z)) { nx -= Math.sin(a); nz -= Math.cos(a); } } const l = Math.hypot(nx, nz); if (l > .01) { nx /= l; nz /= l; const vn = v.x * nx + v.z * nz; if (vn < 1.5) { v.x += nx * (1.5 - vn * 1.25); v.z += nz * (1.5 - vn * 1.25); if (vn < -4) this.snd.event('bump', -vn, 'kante'); } } }
    if (!(this.gt > 0)) { this.gt = 4; this.hud.toast(`Hier geht es noch nicht weiter · ${this.satz(k)}`, 3200); }
  }
  // --- Baustellen: Absperrschranken quer über jeden Weg, der in ein gesperrtes Gebiet führt ---
  bau() {
    const P = [], N = [], F = [], I = [], q = (w, h, d, x, y, z, c) => { const g = new T.BoxGeometry(w, h, d).translate(x, y, z), k = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < 24; i++) F.push(...c); for (const i of g.index.array) I.push(k + i); }, R = [.72, .02, .02], W = [.86, .86, .84], S = [.16, .16, .17];
    for (const y of [.42, .98]) for (let i = 0; i < 8; i++) q(.25, .22, .035, -.875 + i * .25, y, 0, i % 2 ? R : W); for (const x of [-.86, .86]) { q(.05, 1.15, .05, x, .575, -.03, S); q(.18, .11, .74, x, .055, 0, S); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(F, 3)); g.setIndex(I); const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 }); m.defines = { ...m.defines, OHNE_W: '' }; const im = this.SCH = new T.InstancedMesh(g, m, 120);
    const lm = new T.MeshStandardMaterial({ color: 0xffa21c, emissive: 0xff7a00, emissiveIntensity: 3, roughness: .4 }); lm.defines = { ...lm.defines, OHNE_W: '' }; this.LA = new T.InstancedMesh(new T.CylinderGeometry(.085, .085, .07, 14).rotateX(Math.PI / 2).translate(0, 1.27, 0), lm, 120); for (const o of [im, this.LA]) { o.count = 0; o.frustumCulled = false; o.castShadow = o === im; this.scene.add(o); }
    this.SG = new T.PlaneGeometry(2.6, 1.3); this.PF = new T.InstancedMesh(new T.BoxGeometry(.07, 2.5, .07).translate(0, 1.25, 0), new T.MeshStandardMaterial({ color: 0x8a8d90, roughness: .5 }), 40); this.PF.material.defines = { ...this.PF.material.defines, OHNE_W: '' }; this.PF.count = 0; this.PF.frustumCulled = false; this.scene.add(this.PF); this.TA = {}; this.TF = [];
  }
  tafel(k) { let t = this.TA[k]; if (!t) { const c = document.createElement('canvas'); c.width = 768; c.height = 384; const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; const m = new T.MeshStandardMaterial({ map: x, roughness: .7, emissive: 0xffffff, emissiveMap: x, emissiveIntensity: .12 }); m.defines = { ...m.defines, OHNE_W: '' }; t = this.TA[k] = { c, x, m, s: '' }; } return t; }
  schilder() {
    for (const k in GEBIETE) { if (k === 'rem' || (!this.TA?.[k] && !this.an)) continue; const t = this.tafel(k), g = GEBIETE[k], s = this.fehlt(k); if (t.s === s) continue; t.s = s; const x = t.c.getContext('2d'); x.fillStyle = '#f2c200'; x.fillRect(0, 0, 768, 384); x.strokeStyle = '#141414'; x.lineWidth = 14; x.strokeRect(16, 16, 736, 352); x.fillStyle = '#141414'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 58px "Barlow Condensed",Arial'; x.fillText('Baustelle · Durchfahrt gesperrt', 384, 78, 690); x.font = '700 118px "Barlow Condensed",Arial'; x.fillText(g.k, 384, 186, 690); x.font = '700 84px "Barlow Condensed",Arial'; x.fillStyle = '#a3110b'; x.fillText(s, 384, 302, 690); t.x.needsUpdate = true; }
  }
  zaeune() {
    const p = this.sk.p; if (!SPERRE.f || G.tief) { if (this.SCH.count) this.weg(); return; } if (this.bp && Math.hypot(p.x - this.bp[0], p.z - this.bp[1]) < 50 && this.bn === G.slot?.filter?.(s => s?.f).length) return; this.bp = [p.x, p.z]; this.bn = G.slot?.filter?.(s => s?.f).length;
    // Schranke knapp hinter der Linie, an der man stehen bleibt (24 m vor der Kachelgrenze)
    const M = 22.4, zu = (x, z) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = Math.floor((x + i * M) / C), b = Math.floor((z + j * M) / C); if (SPERRE.f(a, b)) return gebiet(a, b); } return 0; }, L = []; const nah = (x, z) => { for (let i = 0; i < 9; i++) if (zu(x + (i % 3 - 1) * 330, z + (Math.floor(i / 3) - 1) * 330)) return true; return false; }; if (!nah(p.x, p.z)) { this.weg(); return; }
    for (const w of waysNear(p.x, p.z, 330)) { const a = w[3]; for (let i = 0; i < a.length - 2; i += 2) { const x0 = a[i] / 10, z0 = a[i + 1] / 10, x1 = a[i + 2] / 10, z1 = a[i + 3] / 10, l = Math.hypot(x1 - x0, z1 - z0); if (Math.hypot(x0 - p.x, z0 - p.z) > 420 + l || l < .1) continue; let A = zu(x0, z0); const n = Math.max(1, Math.ceil(l / 1.5)); for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n, B = zu(x, z); if (!A !== !B) { const d = Math.hypot(x - p.x, z - p.z); if (d < 340 && gebiet(Math.floor(x / C), Math.floor(z / C)) && !L.some(q => Math.hypot(q.x - x, q.z - z) < 5)) L.push({ x, z, d, g: A || B, a: Math.atan2(x1 - x0, z1 - z0) + (B ? 0 : Math.PI), w: Math.max(2.2, (w[2] || 1.5) * 2) }); } A = B; } } }
    L.sort((a, b) => a.d - b.d); const m = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), E = new T.Vector3(1, 1, 1), hoch = (x, z) => Math.max(terrain(x, z), this.world.deckAt(x, z, 1e9)); let n = 0, t = 0; this.TF.forEach(o => { o.visible = false; });
    for (const e of L.slice(0, 20)) { const c = Math.cos(e.a), s = Math.sin(e.a), N = Math.min(9, Math.ceil((e.w + 1) / 2)); q.setFromAxisAngle(Y, e.a); for (let i = 0; i < N && n < 120; i++) { const u = (i - (N - 1) / 2) * 2, x = e.x + c * u, z = e.z - s * u; m.compose(new T.Vector3(x, hoch(x, z), z), q, E); this.SCH.setMatrixAt(n, m); this.LA.setMatrixAt(n, m); n++; }
      // Hinweisschild hinter der Schranke, von beiden Seiten lesbar
      const x = e.x + s * .7, z = e.z + c * .7, y = hoch(x, z), T_ = this.tafel(NR[e.g]); for (const f of [0, 1]) { const o = this.TF[t * 2 + f] ||= (() => { const o = new T.Mesh(this.SG); o.castShadow = true; this.scene.add(o); return o; })(); o.material = T_.m; o.position.set(x - s * .05 * (f ? -1 : 1), y + 2.05, z - c * .05 * (f ? -1 : 1)); o.rotation.y = e.a + (f ? 0 : Math.PI); o.visible = true; } for (const u of [-1.1, 1.1]) { m.compose(new T.Vector3(x + c * u, y, z - s * u), q, E); this.PF.setMatrixAt(t * 2 + (u > 0 ? 1 : 0), m); } t++; }
    this.SCH.count = this.LA.count = n; this.PF.count = t * 2; for (const o of [this.SCH, this.LA, this.PF]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; } this.B = L;
  }
  weg() { for (const o of [this.SCH, this.LA, this.PF]) { o.count = 0; o.visible = false; } for (const o of this.TF) o.visible = false; this.B = []; }
  // --- Anzeige: Zeilen links oben, Reiter im Menü, Schlösser an den Knöpfen ---
  get naechstes() { const L = Object.keys(GEBIETE).filter(k => k !== 'rem' && !this.offen(k) && this.offen(GEBIETE[k].nach)); return L.find(k => this.bereit(k)) || L.sort((a, b) => GEBIETE[a].s - GEBIETE[b].s)[0] || (this.offen('finale') ? null : 'finale'); }
  zeilen() {
    const k = this.naechstes, n = this.sterne, s = k === 'finale' ? FINALE : k ? GEBIETE[k].s : 0, L = [], p = this.sk.p, H = this.hud, naeh = Q => Q.filter(q => !this.zu(q.x, q.z)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    if (!k) L.push('Du bist Schwabenmeister!'); else if (k === 'finale') L.push(this.finale ? 'Das Finale ist offen (Menü)' : `Noch ${FINALE - n} Sterne bis zum Finale`); else L.push(this.bereit(k) ? `${GEBIETE[k].h[1]} wartet auf dich (Menü)` : `Noch ${s - n} ${s - n === 1 ? 'Stern' : 'Sterne'} bis ${GEBIETE[k].k}`);
    const r = naeh(Object.keys(RACES).filter(id => id !== 'geis' && medaille(id, H.times[id], H.x.med?.[id]) < 3).map(id => ({ x: G.w.routes[id][0][0], z: G.w.routes[id][0][1], id }))), a = naeh((this.auftrag?.L || []).filter(q => !H.x.auf[q.id])); if (r) L.push(`Rennen „${RACES[r.id][0]}“: ${3 - medaille(r.id, H.times[r.id])} Sterne`.replace('1 Sterne', '1 Stern')); if (a) L.push(`Auftrag „${a.n}“: 1 Stern`); return [s ? `★ ${n}/${s}` : `★ ${n}`, L];
  }
  zeichne() {
    const n = this.sterne; $('#mk').textContent = `${n} Sterne`; const li = $('#kliste'); if (!li) return; li.replaceChildren(); for (const k of [...Object.keys(GEBIETE), 'finale']) { const g = GEBIETE[k], f = k === 'finale', auf = this.offen(k), z = el('li', '', auf ? 'auf' : 'zu'), i = el('i'), t = el('div'), jetzt = f ? this.finale && !auf : !auf && this.bereit(k); i.innerHTML = auf ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.6 18.2 3.8 12.4l2.1-2.1 3.7 3.7 8.5-8.5 2.1 2.1z" fill="currentColor"/></svg>' : SCHLOSS; t.append(el('b', f ? 'Finale: Beutelsbach – Geislingen' : g.n), el('span', auf ? f ? 'Schwabenmeister' : 'offen' : f ? jetzt ? '44 km gegen alle Platzhirsche' : !this.offen('geis') ? `erst Geislingen, dann ${FINALE} Sterne` : `noch ${FINALE - n} Sterne` : jetzt ? `${g.h[1]} fordert dich heraus` : this.offen(g.nach) ? `noch ${g.s - n} ${g.s - n === 1 ? 'Stern' : 'Sterne'} (${n} von ${g.s})` : `erst ${GEBIETE[g.nach].k}, dann ${g.s} Sterne`)); z.append(i, t); if (jetzt) { const b = el('button', 'Antreten'); b.type = 'button'; b.dataset.hirsch = k; b.addEventListener('click', () => { this.antreten(k); this.play(); }); z.append(b); } li.append(z); }
    for (const b of document.querySelectorAll('#places button,#races button,#auftr button,#ziele button,#wiesen button,#fluege button,#rund button,#fzkurs button,#feste button,#zmiss button,#jagden button,#duelle button')) { const k = !this.an ? null : b.dataset.race || b.id === 'weiter' ? this.rennenZu(b.dataset.race || 'geis') : b.xz ? this.zu(...b.xz) : null; b.classList.toggle('sperr', !!k); if (k) b.title = this.satz(k); else b.removeAttribute('title'); }
  }
}
// --- Spielstand als Code: verdichtet, mit Prüfsumme, ohne Geisterfahrten und Fotos ---
const KEY = 'beutelsbach-skate', ALT = 'beutelsbach-skate-vorher', summe = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
export async function codeAus() { const j = localStorage.getItem(KEY) || '{}'; return `SLS1.${summe(j)}.${text(await strom(new TextEncoder().encode(j), CompressionStream, 1e6))}`; }
// Nur bekannte Felder in der erwarteten Form übernehmen: ein fremder oder kaputter Code darf den Start nicht stören
const FORM = { runde: 0, weit: 0, blitz: 0, saeulen: [], knapp: 0, brett: false, kauf: [], aus: 0, kleid: {}, auf: {}, platz: {}, lehr: 0, unter: [], fl: [], ringe: {}, rund: {}, fz: {}, serie: {}, flug: 0, flugtip: 0, fliegtip: 0, falltip: 0, fan: {}, tricks: [], tag: {}, kar: {}, gold: false, med: {}, zm: {}, wo: [], wok: [] };
const art = v => v === null ? 'null' : Array.isArray(v) ? 'liste' : typeof v === 'boolean' ? 'number' : typeof v;
const rein = (v, t = 0) => typeof v === 'string' ? v.slice(0, 120) : typeof v === 'number' ? isFinite(v) ? v : 0 : typeof v === 'boolean' ? v : !v || t > 4 ? null : Array.isArray(v) ? v.slice(0, 4000).map(q => rein(q, t + 1)) : Object.fromEntries(Object.entries(v).filter(([k]) => !/^(__proto__|constructor|prototype)$/.test(k)).slice(0, 1000).map(([k, q]) => [k.slice(0, 60), rein(q, t + 1)]));
export async function codeEin(c) {
  const m = /^SLS1\.([0-9a-z]{1,8})\.([\w-]{4,60000})$/.exec(c.replace(/\s+/g, '')); if (!m) throw new Error('Das ist kein vollständiger Spielstand-Code.'); let j; try { j = new TextDecoder().decode(await strom(bytes(m[2]), DecompressionStream, 4e5)); } catch { throw new Error('Der Code ist beschädigt oder nicht vollständig.'); } if (summe(j) !== m[1]) throw new Error('Der Code ist beschädigt oder nicht vollständig.');
  let r; try { r = rein(JSON.parse(j)); } catch { r = null; } if (art(r) !== 'object') throw new Error('Der Code enthält keinen Spielstand.'); const o = {}; for (const k of ['done', 'orte', 'pokale', 'dach']) o[k] = Array.isArray(r[k]) ? r[k].filter(q => typeof q === 'string' || typeof q === 'number') : []; o.letters = (Array.isArray(r.letters) ? r.letters : []).filter(q => Number.isInteger(q) && q >= 0 && q < 11); o.times = {}; for (const k in RACES) if (r.times?.[k] > 5) o.times[k] = r.times[k]; for (const k of ['grapes', 'score']) o[k] = Math.max(0, Math.round(+r[k]) || 0); if (Array.isArray(r.split)) o.split = r.split.map(Number); if (art(r.stand) === 'object' && Array.isArray(r.stand.s)) o.stand = r.stand;
  o.x = {}; if (art(r.x) === 'object') for (const k in FORM) if (k in r.x && art(r.x[k]) === art(FORM[k])) o.x[k] = r.x[k]; return o;
}
export const uebernimm = o => { const a = localStorage.getItem(KEY); if (a) localStorage.setItem(ALT, a); localStorage.setItem(KEY, JSON.stringify(o)); };
export const gibtVorher = () => { try { return !!localStorage.getItem(ALT); } catch { return false; } };
export const zurueckVorher = () => { const a = localStorage.getItem(ALT), b = localStorage.getItem(KEY); if (!a) return; localStorage.setItem(KEY, a); if (b) localStorage.setItem(ALT, b); };
