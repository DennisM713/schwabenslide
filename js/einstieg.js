// Einstieg: eine Minute zum Mitmachen. Jeder Schritt zählt erst, wenn man ihn selbst geschafft hat
import { terrain, cellAt } from './assets.js';
const $ = q => document.querySelector(q), KANTEN = [[-226, -38], [-243.7, -59]];
// Titel, Text am Handy, Text am Computer, Ziel
const SCHRITT = [['Lenken', 'Linken Daumen auflegen und nach links und rechts ziehen. Gas gibt das Brett von allein.', 'W gibt Gas. Mit A und D lenkst du nach links und rechts.', 2], ['Springen', 'Rechts auf „Sprung“ tippen. Zweimal!', 'Leertaste drücken. Zweimal!', 2], ['Trick', 'Rechts wischen oder springen und „Trick“ tippen.', 'Springen und in der Luft J oder K drücken.', 1], ['Sliden', 'Auf die Kante bei der Lichtsäule zufahren und kurz davor springen. Das Brett rastet von allein ein.', 'Auf die Kante bei der Lichtsäule zufahren und kurz davor springen. Das Brett rastet von allein ein.', 1], ['Turbo', '„Turbo“ tippen. Trauben und Tricks füllen ihn wieder auf.', 'Umschalt drücken. Trauben und Tricks füllen ihn wieder auf.', 1]];
export class Einstieg {
  constructor(sk, inp, mobil, fertig, ton) { Object.assign(this, { sk, inp, mobil, fertig, ton }); this.i = -1; $('#lweg').addEventListener('click', () => this.ende(false)); }
  get an() { return this.i >= 0; }
  start() { this.i = 0; this.n = 0; this.l = this.r = 0; this.frei = 0; document.body.classList.add('lehrt'); this.zeig(); }
  zeig() { const [t, m, c, z] = SCHRITT[this.i]; $('#ln').textContent = `${this.i + 1}. ${t}`; $('#lt').textContent = this.mobil ? m : c; $('#lp').replaceChildren(...SCHRITT.map((_, i) => { const e = document.createElement('i'); e.className = i < this.i ? 'da' : i === this.i ? 'jetzt' : ''; return e; })); $('#lz').textContent = z > 1 ? `${Math.min(z, Math.floor(this.n))}/${z}` : ''; for (const b of document.querySelectorAll('[data-pad]')) b.classList.toggle('zeig', this.mobil && b.dataset.pad === ['', 'jump', 'trick', 'jump', 'boost'][this.i]); }
  weiter() { this.ton('goal'); this.i++; this.n = 0; if (this.i >= SCHRITT.length) { this.ende(true); return; } if (this.i === 4) this.sk.meter = Math.max(2, this.sk.meter); this.pause = .7; this.zeig(); }
  ende(gut) { if (!this.an) return; this.i = -1; document.body.classList.remove('lehrt'); for (const b of document.querySelectorAll('[data-pad].zeig')) b.classList.remove('zeig'); this.fertig(gut); }
  ereignis(e, a) { if (!this.an || this.pause > 0) return; const k = this.i; if ((k === 1 && e === 'pop') || (k === 2 && e === 'flip') || (k === 3 && e === 'grind') || (k === 4 && e === 'boost' && !a)) { this.n++; if (this.n >= SCHRITT[k][3]) this.weiter(); else this.zeig(); } }
  // Säule an der nächsten Kante zeigen, solange das Sliden dran ist
  update(dt, S, yaw) {
    if (!this.an) return; if (this.pause > 0) this.pause -= dt; const s = this.sk, p = s.p; if (this.i === 0 && !(this.pause > 0)) { const q = this.inp.o.steer, alt = this.n; if (q < -.25 && s.speed > 1) this.l += dt; if (q > .25 && s.speed > 1) this.r += dt; this.n = (this.l > .5) + (this.r > .5); if (this.n !== alt) { if (this.n >= 2) this.weiter(); else this.zeig(); } }
    const ar = $('#lpf'); ar.hidden = this.i !== 3; if (this.i === 3) { const d = KANTEN.map(k => Math.hypot(k[0] - p.x, k[1] - p.z)), k = KANTEN[d[0] < d[1] ? 0 : 1]; if (cellAt(...k)) { S.visible = true; S.position.set(k[0], terrain(...k), k[1]); S.scale.set(.4, .5, .4); } ar.style.transform = `rotate(${-(Math.atan2(k[0] - p.x, k[1] - p.z) - yaw)}rad)`; }
  }
}
