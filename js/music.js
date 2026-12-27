// Musik: drei eigene, nahtlos geschleifte Titel; Ein/Aus wird gemerkt
export const TRACKS = [['Rebensaft Funk', 'music/funk.mp3', 53.3333333], ['Kappelberg Punk', 'music/punk.mp3', 44.6511628], ['Drei Riesen Drive', 'music/drive.mp3', 60.952381]];
const PRE = .5;
export class Music {
  constructor(snd) { this.snd = snd; this.on = true; this.i = 0; this.buf = {}; try { this.on = localStorage.getItem('beutelsbach-musik') !== 'aus'; this.i = (+localStorage.getItem('beutelsbach-titel') || 0) % TRACKS.length; } catch { } }
  get name() { return TRACKS[this.i][0]; }
  set(on) { this.on = on; try { localStorage.setItem('beutelsbach-musik', on ? 'an' : 'aus'); } catch { } if (!this.snd.on) return; if (on) this.start(); else this.stop(); }
  init() { const c = this.snd.c; if (this.g) return c; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 18000; this.f.Q.value = .5; this.g = c.createGain(); this.g.gain.value = .42; this.f.connect(this.g); this.g.connect(c.destination); return c; }
  stop() { const s = this.src; if (!s) return; this.src = null; const c = this.snd.c; s.e.gain.setTargetAtTime(0, c.currentTime, .08); s.stop(c.currentTime + .5); }
  async start(neu) { if (!this.on || !this.snd.on) return; const c = this.init(); if (this.src && !neu) return; const i = this.i, id = this.id = (this.id || 0) + 1; try { if (!this.buf[i]) { const r = await fetch(TRACKS[i][1]); if (!r.ok) throw new Error(r.status); this.buf = { [i]: await c.decodeAudioData(await r.arrayBuffer()) }; } } catch (e) { console.warn('Musik', e); return; } if (id !== this.id || !this.on) return; this.stop(); const s = c.createBufferSource(), e = c.createGain(); s.e = e; s.buffer = this.buf[i]; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + TRACKS[i][2]; s.connect(e); e.connect(this.f); s.start(0, PRE); this.src = s; this.cb?.(this.name); }
  next() { this.i = (this.i + 1) % TRACKS.length; try { localStorage.setItem('beutelsbach-titel', this.i); } catch { } if (this.on && this.snd.on) this.start(true); else this.cb?.(this.name); }
  update(dt, paused) { if (!this.f) return; const t = this.snd.c.currentTime; this.f.frequency.setTargetAtTime(paused ? 700 : this.tief ? 3800 : 18000, t, .15); this.g.gain.setTargetAtTime(paused ? .26 : .42, t, .2); }
}
