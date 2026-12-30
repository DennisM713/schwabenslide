// Bildschirm: echtes Vollbild, Querformat erzwingen, Berührungspunkte in Bühnenkoordinaten umrechnen
const D = document, R = D.documentElement, get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
export class Stage {
  constructor(el, mobile, onSize, onLeave) {
    this.el = el; this.mobile = mobile; this.onSize = onSize; this.w = innerWidth; this.h = innerHeight; this.turned = this.live = false; const f = get('beutelsbach-vollbild'); this.fs = f ? f === 'an' : mobile; this.turn = get('beutelsbach-quer') !== 'aus';
    const go = () => this.layout(), late = () => { go(); setTimeout(go, 150); setTimeout(go, 500); }; addEventListener('resize', late); addEventListener('orientationchange', late); screen.orientation?.addEventListener?.('change', late); this.ro = new ResizeObserver(go); this.ro.observe(R);
    let was = false; for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, () => { const n = this.full; if (n) this.ever = true; if (was && !n) onLeave(); was = n; late(); this.cb?.(); });
    // Wischen, Zoomen und langes Drücken gehören dem Spiel, nicht dem Browser
    const free = e => D.body.classList.contains('paused') || e.target.closest?.('#menu,#result,#karte,#fbild'); el.addEventListener('touchmove', e => { if (!free(e) && e.cancelable) e.preventDefault(); }, { passive: false }); el.addEventListener('touchstart', e => { if (!free(e) && !e.target.closest('#tb') && e.cancelable) e.preventDefault(); }, { passive: false });
    if (mobile) for (const e of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) D.addEventListener(e, x => { if (!x.target.closest?.('#url,#fbild')) x.preventDefault(); });
  }
  // Die Claude-App und iPhones bieten Seiten kein Vollbild an; dort bleibt deren Leiste stehen
  get can() { return !this.no && !!((R.requestFullscreen && D.fullscreenEnabled) || (R.webkitRequestFullscreen && D.webkitFullscreenEnabled)); }
  get full() { return !!(D.fullscreenElement || D.webkitFullscreenElement); }
  get upright() { return this.mobile && innerHeight > innerWidth * 1.05 && Math.min(innerWidth, innerHeight) < 620; }
  // Beim Losfahren aus einem Klick heraus aufrufen; meldet, ob das Handy noch hochkant ist
  start() { const up = this.turn && this.upright && !this.turned; if (this.fs) this.enter(); if (!this.live) { this.live = true; setTimeout(() => this.layout(), this.fs && this.can && this.upright ? 550 : 0); } return up; }
  enter() { if (this.full || !this.can) { this.lock(); return; } try { const p = R.requestFullscreen ? R.requestFullscreen({ navigationUI: 'hide' }) : R.webkitRequestFullscreen(); setTimeout(() => { if (!this.full && !this.ever) { this.no = true; this.cb?.(); } }, 2500); Promise.resolve(p).then(() => this.lock()).catch(() => { }); } catch { } }
  lock() { if (this.mobile && this.turn && this.full) try { screen.orientation?.lock?.('landscape')?.catch?.(() => { }); } catch { } }
  leave() { if (this.full) try { Promise.resolve((D.exitFullscreen || D.webkitExitFullscreen).call(D)).catch(() => { }); } catch { } }
  setFs(v) { this.fs = v; put('beutelsbach-vollbild', v ? 'an' : 'aus'); if (v) this.enter(); else this.leave(); }
  setTurn(v) { this.turn = v; put('beutelsbach-quer', v ? 'an' : 'aus'); if (v) this.lock(); else try { screen.orientation?.unlock?.(); } catch { } this.layout(); }
  // Bleibt der Bildschirm hochkant (Drehsperre), wird das Spiel selbst um 90 Grad gedreht
  layout() {
    const W = innerWidth, H = innerHeight, t = this.live && this.turn && this.upright, w = t ? H : W, h = t ? W : H; if (!W || !H || (w === this.w && h === this.h && t === this.turned && this.done)) return; this.done = true; this.w = w; this.h = h; this.turned = t; D.body.classList.toggle('turned', t);
    const s = this.el.style; if (t) { s.inset = 'auto'; s.left = s.top = '0'; s.width = w + 'px'; s.height = h + 'px'; s.transformOrigin = '0 0'; s.transform = `translateX(${W}px) rotate(90deg)`; } else s.inset = s.left = s.top = s.width = s.height = s.transform = s.transformOrigin = ''; this.onSize?.();
  }
  pt(e) { return this.turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]; }
}
