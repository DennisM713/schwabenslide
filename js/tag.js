// Kurs des Tages: aus dem Datum entsteht für alle dieselbe Strecke, das Ergebnis reist als Link zu Freunden
import { RACES, PAR, STUFE } from './race.js';
import { text, bytes, SEITE } from './geist.js';
const $ = q => document.querySelector(q), KEY = 'beutelsbach-tag', OHNE = ['geis', 'b29', 'b10'], MED = [18000, 10000];
// Feste Liste: später ergänzte Rennen kommen nicht dazu, sonst hätte eine alte Fassung einen anderen Kurs
const ALLE = Object.keys(RACES).slice(0, 44).filter(k => !OHNE.includes(k));
export const heute = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const datum = n => new Date(n * 864e5).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', timeZone: 'UTC' }), zahl = n => Math.round(n).toLocaleString('de-DE');
const fmt = t => { const m = Math.floor(t / 60), s = (t - m * 60).toFixed(2).padStart(5, '0').replace('.', ','); return m + ':' + s; };
const name = n => String(n).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14);
// Würfel mit dem Tag als Anfangswert
const wurf = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function kurs(nr, R) {
  // Reihum durch eine gemischte Liste, damit sich kein Kurs vor sechs Wochen wiederholt
  const runde = Math.floor(nr / ALLE.length), m = wurf(runde * 7919 + 13), L = [...ALLE]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(m() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } const r = wurf(nr * 101 + 5), id = L[nr % L.length], A = R[id], n = Math.min(A.length, 150 + Math.floor(r() * 60)), k = Math.floor(r() * (A.length - n + 1));
  return { nr, id, k, P: A.slice(k, k + n), art: nr % 3 === 2 ? 'tricks' : 'zeit', par: PAR[id].map(t => Math.round(t * n / A.length + 2)) };
}
// #tag.<Tag>.<Wert>.<Name>[.<Fahrt>]
export function tagAus(hash) {
  const m = /^#tag\.(\d{5})\.(\d{1,8})\.([\w-]{1,80})(?:\.([\w-]{12,9000}))?$/.exec(hash || ''); if (!m) return null; const nr = +m[1], h = heute(); if (nr > h + 1 || nr < h - 400 || !+m[2]) return null; let n = ''; try { n = name(new TextDecoder().decode(bytes(m[3]))); } catch { } return { nr, w: +m[2], n: n || 'Freund', g: m[4] || '' };
}
export class Tageskurs {
  // d: { R: Strecken, race, geist, gegner, hud, start(), touch }
  constructor(d) {
    Object.assign(this, d); this.D = { n: '', T: {} }; try { const q = JSON.parse(localStorage.getItem(KEY) || '{}'); if (q && typeof q === 'object') { this.D.n = name(q.n || ''); for (const k in q.T || {}) { const t = q.T[k]; if (+k > heute() - 60 && t && typeof t === 'object') this.D.T[k] = { b: +t.b || 0, v: +t.v || 0, L: (Array.isArray(t.L) ? t.L : []).filter(e => e && +e.w > 0).slice(0, 20).map(e => ({ n: name(e.n) || 'Freund', w: +e.w })) }; } this.D.z = +q.z || 0; } } catch { }
    for (const o of [RACES, PAR, this.R]) Object.defineProperty(o, 'tag', { value: null, writable: true, enumerable: false, configurable: true });
    this.waehle(heute()); $('#tagja').addEventListener('click', () => { if (this.nr !== heute() && !this.gast) this.waehle(heute()); this.start(); }); $('#tagheute').addEventListener('click', () => { this.gast = null; this.geist.duell = null; this.waehle(heute()); }); $('#tagteil').addEventListener('click', e => this.teilen(e.currentTarget)); const N = $('#tagname'); N.value = this.D.n; N.addEventListener('change', () => { this.D.n = N.value = name(N.value); this.sichern(); this.teil = null; }); N.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') N.blur(); });
  }
  sichern() { const T = this.D.T, K = Object.keys(T).sort((a, b) => b - a); for (const k of K.slice(14)) delete T[k]; try { localStorage.setItem(KEY, JSON.stringify(this.D)); } catch { } }
  get stand() { return this.D.T[this.nr] ||= { b: 0, v: 0, L: [] }; }
  wert(w) { return this.K.art === 'zeit' ? fmt(w / 100) : zahl(w) + ' Punkte'; }
  waehle(nr) {
    const neu = nr !== this.nr; this.nr = this.geist.w.tag = nr; const K = this.K = kurs(nr, this.R), [n, s] = RACES[K.id]; RACES.tag = ['Kurs des Tages', `${datum(nr)}: ${n}, ${(K.P.length * 5 / 1000).toFixed(1).replace('.', ',')} km`]; PAR.tag = K.par; STUFE.tag = K.id; this.R.tag = K.P; this.ort = s; if (neu) { delete this.race.pl?.tag; delete this.gegner.plaene?.tag; if (this.geist.lager.tag && this.geist.lager.tag.d !== nr) delete this.geist.lager.tag; const b = this.stand.b; if (b && K.art === 'zeit') this.hud.times.tag = b / 100; else delete this.hud.times.tag; } this.zeichne();
  }
  // Ergebnis eines Freundes aus dem Link
  nimm(q) { this.gast = q; this.waehle(q.nr); const L = this.stand.L, a = L.find(e => e.n === q.n), z = this.K.art === 'zeit'; if (!a) { if (L.length < 20) L.push({ n: q.n, w: q.w }); } else if (z ? q.w < a.w : q.w > a.w) a.w = q.w; this.sichern(); if (z) this.geist.duell = { id: 'tag', t: q.w / 100, g: q.g }; this.zeichne(); }
  // Im Ziel: liefert Zeilen für die Ergebnistafel
  ziel(a) {
    const K = this.K, S = this.stand, z = K.art === 'zeit', w = z ? Math.ceil(a.t * 100 - 1e-6) : Math.max(1, Math.round(a.score - a.bonus)), neu = !S.b || (z ? w < S.b : w > S.b), X = []; if (!S.v && this.nr === heute()) this.D.z = (this.D.z || 0) + 1; S.v++; if (neu) S.b = w; this.sichern();
    if (!z) { a.punkte = w; a.medal = w >= MED[0] ? 'Gold' : w >= MED[1] ? 'Silber' : 'Bronze'; X.push(['Trickpunkte', zahl(w) + (neu ? ' – Bestwert' : '')]); if (!neu) X.push(['Dein Bestwert', zahl(S.b)]); X.push(['Gold ab', zahl(MED[0])]); } if (S.L.length) { const L = this.tafel(), i = L.findIndex(e => e.ich); X.push(['Unter Freunden', `Platz ${i + 1} von ${L.length}`, i ? 'schlecht' : 'gut']); } this.zeichne(); return X;
  }
  tafel() { const S = this.stand, z = this.K.art === 'zeit', L = S.L.map(e => ({ ...e })); if (S.b) L.push({ n: this.D.n || 'Du', w: S.b, ich: true }); return L.sort((a, b) => z ? a.w - b.w : b.w - a.w); }
  link() { const S = this.stand; if (!S.b) return null; const hier = location.hostname.endsWith('.github.io') ? location.origin + location.pathname : SEITE, e = this.K.art === 'zeit' && this.geist.lager.tag, g = e && e.d === this.nr && Math.ceil(e.t * 100 - 1e-6) === S.b ? '.' + e.k : ''; return { url: `${hier}#tag.${this.nr}.${S.b}.${text(new TextEncoder().encode(this.D.n))}${g}`, text: `Schwabenslide, Kurs des Tages vom ${datum(this.nr)}: ${this.wert(S.b)}. Schaffst du mehr?`.replace('Schaffst du mehr?', this.K.art === 'zeit' ? 'Bist du schneller?' : 'Schaffst du mehr?') }; }
  async teilen(b) {
    const t = this.link(); if (!t) return; if (navigator.share && this.touch) try { await navigator.share({ title: 'Schwabenslide', text: t.text, url: t.url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(t.text + '\n' + t.url); b.textContent = 'Link kopiert'; } catch { const e = $('#taglink'); e.value = t.url; e.hidden = false; e.focus(); e.select(); b.textContent = 'Link unten kopieren'; } setTimeout(() => { b.textContent = 'Ergebnis teilen'; }, 2500);
  }
  zeichne() {
    const K = this.K, S = this.stand, z = K.art === 'zeit', h = this.nr === heute(); $('#mtag').textContent = !h ? datum(this.nr) : S.b ? 'Heute: ' + this.wert(S.b) : z ? 'Heute: wer ist am schnellsten?' : 'Heute: wer macht die meisten Punkte?';
    $('#tagtitel').textContent = `${datum(this.nr)}: ${RACES[K.id][0]}`; $('#tagart').textContent = `${(K.P.length * 5 / 1000).toFixed(1).replace('.', ',')} km auf der Strecke ${this.ort}. ` + (z ? 'Es zählt nur die Zeit.' : 'Es zählen nur die Punkte, die du bis ins Ziel machst.'); $('#tagheute').hidden = h; $('#tagteil').hidden = !S.b; $('#taglink').hidden = true; $('#tagzahl').textContent = this.D.z ? `An ${this.D.z} ${this.D.z === 1 ? 'Tag' : 'Tagen'} mitgemacht` : '';
    $('#tagtafel').replaceChildren(...this.tafel().map((e, i) => { const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = `${i + 1}. ${e.n}`; b.textContent = this.wert(e.w); if (e.ich) d.className = 'ich'; d.append(a, b); return d; }));
  }
}
