// Musik: acht eigene Titel, die sich von selbst abwechseln; Ein/Aus und Titel werden gemerkt. Quellen: werkzeuge/musik
import { holen } from './assets.js';
// Name, Datei, Grundton der passenden Durtonart (0 = C), danach stimmen sich die Traubentöne
export const TRACKS = [['Rebensaft Funk', 'funk', 7], ['Kuchalb Surf', 'surf', 7], ['Turbo Trollinger', 'house', 10], ['Schurwald Ska', 'ska', 5], ['Filstal Breaks', 'breaks', 9], ['Kappelberg Punk', 'punk', 2], ['Besen-Polka', 'polka', 0], ['Drei Riesen Drive', 'drive', 0]];
const AUS = 2.0, KEY = 'beutelsbach-titel';   // Sekunden Ausklang, in die der nächste Titel hineinläuft
export class Music {
  constructor(snd) { this.snd = snd; this.on = true; this.i = 0; this.buf = new Map(); this.ende = 0; try { this.on = localStorage.getItem('beutelsbach-musik') !== 'aus'; const q = localStorage.getItem(KEY); this.i = q === null ? 0 : ((+q || 0) + 1) % TRACKS.length; } catch { } }
  get name() { return TRACKS[this.i][0]; }
  set(on) { this.on = on; try { localStorage.setItem('beutelsbach-musik', on ? 'an' : 'aus'); } catch { } if (!this.snd.on) return; if (on) this.start(); else this.stop(); }
  init() { const c = this.snd.c; if (this.g) return c; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 18000; this.f.Q.value = .5; this.g = c.createGain(); this.g.gain.value = .42; this.f.connect(this.g); this.g.connect(c.destination); return c; }
  // Fertig geladene Titel: nur der laufende und der nächste bleiben im Speicher
  lade(i) { let p = this.buf.get(i); if (!p) { p = holen(`data/musik/${TRACKS[i][1]}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => this.snd.c.decodeAudioData(b)); this.buf.set(i, p); p.catch(() => this.buf.get(i) === p && this.buf.delete(i)); } return p; }
  stop(t = .08) { this.id = (this.id || 0) + 1; const s = this.src; if (!s) return; this.src = null; const c = this.snd.c; s.e.gain.setTargetAtTime(0, c.currentTime, t); s.stop(c.currentTime + t * 7); }
  async start(neu, sanft) {
    if (!this.on || !this.snd.on) return; const c = this.init(); if (this.src && !neu) return; const i = this.i, id = this.id = (this.id || 0) + 1; let b;
    try { b = await this.lade(i); } catch (e) { console.warn('Musik', TRACKS[i][0], e); if (id === this.id && (this.fehl = (this.fehl || 0) + 1) < TRACKS.length) { this.i = (i + 1) % TRACKS.length; return this.start(true, sanft); } this.fehl = 0; return; }
    if (id !== this.id || !this.on) return; this.fehl = 0; if (!sanft) this.stop(); const s = c.createBufferSource(), e = c.createGain(); s.e = e; s.buffer = b; s.connect(e); e.connect(this.f); s.start(); this.src = s; this.ende = c.currentTime + b.duration - AUS; this.snd.ton = TRACKS[i][2];
    try { localStorage.setItem(KEY, i); } catch { } for (const k of this.buf.keys()) if (k !== i) this.buf.delete(k); this.vor = false; this.cb?.(this.name);
  }
  next(sanft) { this.i = (this.i + 1) % TRACKS.length; if (this.on && this.snd.on) this.start(true, sanft); else { try { localStorage.setItem(KEY, this.i); } catch { } this.cb?.(this.name); } }
  update(dt, paused) {
    if (!this.f) return; const t = this.snd.c.currentTime; this.f.frequency.setTargetAtTime(paused ? 700 : this.tief ? 3800 : 18000, t, .15); this.g.gain.setTargetAtTime(paused ? .26 : .42, t, .2);
    if (!this.src) return; if (!this.vor && t > this.ende - 25) { this.vor = true; this.lade((this.i + 1) % TRACKS.length).catch(() => { }); } if (t > this.ende) { this.ende = Infinity; this.next(true); }
  }
}
