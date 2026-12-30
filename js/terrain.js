// Gelände: Höhenmodell als Textur, LOD-Kacheln, Asphalt/Gras/Pflaster im Shader, Umland, Grashalme
import * as T from 'three';
import { G, C as CELL, N, WIN, M, REG, WEG, rng } from './assets.js';
import { U, ORTHO, FERN, HASH, bindOrtho } from './gfx.js';
import { FERNJAHR } from './jahr.js';
const C = 64;
export class Terrain {
  constructor(scene) {
    const mat = this.mat = new T.MeshStandardMaterial({ roughness: 1 }); mat.defines = { W_BODEN: '' }; // Pfützen und geräumte Fahrbahn, siehe gfx.js
    mat.onBeforeCompile = s => {
      bindOrtho(s); s.uniforms.uH = U.hmap; s.uniforms.uN = U.nmap; s.uniforms.uOrg = U.org;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aOff; uniform highp sampler2D uH; uniform vec3 uOrg; varying vec2 vXZ,vXR; varying float vHo;
        float hh(vec2 p){return texelFetch(uH,ivec2(floor(p))&${M},0).r;}`)
        .replace('#include <begin_vertex>', `vec3 transformed=vec3(min(position.x+aOff.x,aOff.z),0.,min(position.z+aOff.y,aOff.w)); transformed.y=hh(transformed.xz)+position.y; vHo=transformed.y; vXZ=transformed.xz; vXR=transformed.xz-uOrg.xz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2D uSurf,uN; uniform sampler2DArray uDetail; uniform float uTime; varying vec2 vXZ,vXR; varying float vHo; vec3 gN; float gR;` + HASH + ORTHO + FERNJAHR)
        .replace('#include <map_fragment>', /* glsl */`
        vec2 xz=vXZ, xr=vXR; vec2 guv=xz/${WIN}.; vec3 o=ortho(xz); vec4 sf=texture2D(uSurf,guv); vec4 nm=texture2D(uN,guv);
        float dist=length(vViewPosition), nr=smoothstep(130.,12.,dist), nr2=smoothstep(420.,60.,dist);
        float dC=(sf.r*255.-128.)/16., dP=(sf.g*255.-128.)/16., bd=sf.b*8., e=max(fwidth(dC),.02);
        float aw=smoothstep(e,-e,dC), pw=smoothstep(e,-e,dP)*(1.-aw), nat=1.-aw-pw;
        float lum=dot(o,vec3(.3,.59,.11)), gg=2.*o.g-o.r-o.b, green=smoothstep(.0,.07,gg); float stadt=step(xz.x,-13000.)*nat*(1.-smoothstep(-.02,.02,(o.g-o.r)/(o.r+o.g+o.b+.01)))*smoothstep(.10,.20,lum); pw+=stadt; nat-=stadt; float big=fbm(xz*.35), mid=vn(xz*2.3);
        vec4 d0=texture(uDetail,vec3(xr*.62,0.)), d0b=texture(uDetail,vec3(xr.yx*.17+.3,0.)), d1=texture(uDetail,vec3(xr*.5,1.)), d2=texture(uDetail,vec3(xr*.9+.12*vn(xz*3.),2.)), d2b=texture(uDetail,vec3(xr.yx*.13,2.)), d3=texture(uDetail,vec3(xr*.5,3.));
        // Fahrbahn: Ton aus dem Luftbild, Struktur prozedural
        vec3 ac=mix(vec3(lum),o,.30); float bright=smoothstep(.34,.62,lum); ac=mix(vec3(.158,.156,.152),vec3(.37,.352,.318),bright)*(.72+.6*lum);
        float cr=abs(fbm(xz*.55+7.)-.5); float crack=smoothstep(.007,.0,cr)*smoothstep(.62,.78,vn(xz*.09))*nr; float patch_=step(.80,vn(floor(xz*vec2(.16,.11))+3.))*(1.-bright);
        ac*=mix(1.,d0.b*2.*(.75+.5*d0b.b),.35+.65*nr)*(.9+.24*(big-.4)); ac*=1.-.22*crack; ac*=1.-.18*patch_; ac*=1.-.30*smoothstep(-.45,-.02,dC)*nr2;
        vec3 pc=mix(vec3(lum),o,.45)*vec3(1.0,.98,.95)*.62*mix(1.,d1.b*2.,.25+.75*nr);
        vec3 gc=o*mix(vec3(1.),vec3(1.05,1.06,.68),green)*1.12; gc*=mix(1.,mix(d3.b,d2.b,green)*2.,.30+.5*nr)*(.86+.3*d2b.b)*(.9+.22*(mid-.5)*nr);
        if(uJahr.x+uJahr.y+uJahr.z>.01){ float vg=nm.b*5.1, wein=smoothstep(1.55,1.8,vg)*smoothstep(2.45,2.2,vg), wald=smoothstep(2.55,2.8,vg)*smoothstep(3.45,3.2,vg), L=dot(gc,vec3(.3,.59,.11)), wi=green*(1.-wein)*(1.-wald), ph=h1(floor(mat2(.8,.6,-.6,.8)*xz/46.)), fl=vn(xr*3.1);
         gc=mix(gc,L*vec3(1.22,1.04,.45),uJahr.y*wi*(.30+.35*big)); vec3 we=ph<.45?vec3(.92,.64,.09):ph<.70?vec3(.80,.27,.06):ph<.86?vec3(.78,.46,.08):vec3(.44,.47,.11); gc=mix(gc,we*L*2.1,uJahr.y*wein*(.35+.5*green)*smoothstep(25.,170.,dist)); vec3 li=mix(vec3(.30,.17,.06),vec3(.44,.25,.06),fl)*(.55+.9*d2.b); gc=mix(gc,li*(.45+1.6*L),uJahr.y*wald*(.55+.4*mid)); gc=mix(gc,li*1.2,uJahr.y*wi*step(.80,vn(xr*6.3))*smoothstep(.35,.6,big)*nr*.8);
         gc=mix(gc,L*vec3(1.13,1.0,.68),uJahr.z*(wi+wein)*.55); gc=mix(gc,L*vec3(1.45,1.2,.95),uJahr.z*wald*.8);
         gc*=mix(vec3(1.),vec3(1.04,1.18,.70),uJahr.x*max(wi,wein*.8)*.65); float bt=h1(floor(xr*6.)); gc=mix(gc,bt>.988?vec3(.85,.86,.80):vec3(.86,.66,.04),uJahr.x*wi*step(.965,bt)*smoothstep(.40,.60,vn(xz*.07))*nr); }
        // Albtrauf: steile Hänge sind Kalkfels mit Bankung und Klüften
        vec2 fn=nm.rg*2.-1.; float fels=step(26000.,xz.x)*nat*smoothstep(.70,.54,sqrt(max(0.,1.-dot(fn,fn)))+(mid-.5)*.12); vec4 df=vec4(.5);
        if(fels>.01){ vec2 fp=abs(fn.x)>abs(fn.y)?vec2(xr.y,vHo):vec2(xr.x,vHo); df=texture(uDetail,vec3(fp*.42,3.)); vec4 dg=texture(uDetail,vec3(fp*.11+.37,3.)); float wv=fbm(xz*.13)*3.2, hs=(vHo+wv)*.62, ba=vn(vec2(floor(hs)*7.3,3.)), fu=smoothstep(.0,.10,fract(hs))*smoothstep(1.,.86,fract(hs)), q=(xz.x+xz.y*.7), kl=vn(vec2(q*.55+vn(vec2(vHo*.5,q*.2))*1.4,vHo*.10)), k2=vn(vec2(q*2.1,floor(hs)*3.7)), gr=fbm(vec2(q*.45,vHo*.9)); vec3 fc=mix(vec3(.27,.25,.205),vec3(.47,.45,.39),clamp(ba*.45+gr*.95-.25,0.,1.))*(.55+.8*df.b)*(.62+.38*fu)*(.45+.55*smoothstep(.10,.34,kl))*(.78+.22*smoothstep(.1,.3,k2)); fc=mix(fc,vec3(.20,.185,.16),smoothstep(.55,.8,vn(vec2(q*.3,vHo*.07+9.)))*.55); fc=mix(fc,vec3(.095,.125,.05),smoothstep(.56,.76,fbm(xz*.31+vHo*.12)+.18*green)*.8); gc=mix(gc,fc,fels); }
        vec3 col=ac*aw+pc*pw+gc*nat; col*=mix(.50,1.,smoothstep(0.,1.5,bd)); 
        { vec2 lb=floor(xr*8.); float lh=h1(lb); col=mix(col,jLaub(.45+.5*h1(lb+7.))*.55,uJahr.y*(aw+pw)*step(.982-.05*smoothstep(-1.6,-.1,dC),lh)*smoothstep(.36,.56,big)*nr*step(length(fract(xr*8.)-.5),.43)); } float verge=smoothstep(.55,.05,min(dC,dP))*nat; col=mix(col,vec3(.21,.185,.145)*(.7+.6*d3.b),verge*.55*nr2);
        float wt=smoothstep(4.15,4.65,nm.b*5.1)*nat; vec2 wr=vec2(vn(xz*1.7+uTime*.7)-vn(xz*1.7-uTime*.6+9.),vn(xz*1.5+uTime*.5+4.)-vn(xz*1.9-uTime*.8))*.5+vec2(vn(xz*.5+uTime*.3)-.5,vn(xz*.45-uTime*.25)-.5)*.35; col=mix(col,mix(vec3(.030,.045,.030),o*.35,.35),wt); diffuseColor.rgb=col;
        vec2 dn=(d0.rg*2.-1.)*aw*.75+(d1.rg*2.-1.)*pw+(mix(d3.rg,d2.rg,green)*2.-1.)*nat*mix(.9,.45,green); vec2 n2=nm.rg*2.-1.; dn=mix(dn,(df.rg*2.-1.)*1.5,fels); n2+=dn*nr*.62*(1.-wt); n2=mix(n2,wr*.16*smoothstep(260.,20.,dist),wt); gN=normalize(vec3(n2.x,sqrt(max(1.-dot(n2,n2),.05)),n2.y)); gR=mix(.97,mix(d0.a,d1.a,pw/(aw+pw+.001)),clamp(aw+pw,0.,1.)); gR=mix(gR,.62,aw*(1.-bright)*smoothstep(.55,.75,big)*.5); gR=mix(gR,.07,wt);`)
        .replace('#include <normal_fragment_begin>', `vec3 normal=normalize((viewMatrix*vec4(gN,0.)).xyz); vec3 nonPerturbedNormal=normal;`).replace('#include <normal_fragment_maps>', '')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;');
    };
    this.lod = [1, 2, 4, 8, 16].map(st => {
      const n = C / st, p = [], ix = [], N = n + 3; // Rand = Schürze
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = Math.min(n, Math.max(0, i - 1)), b = Math.min(n, Math.max(0, j - 1)), sk = i === 0 || j === 0 || i === N - 1 || j === N - 1; p.push(a * st, sk ? -1.2 * st - .3 : 0, b * st); }
      for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; ix.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
      const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(p.length).fill(1), 3)); g.setIndex(ix);
      const off = new T.InstancedBufferAttribute(new Float32Array(N * N * 16 * 4), 4); off.setUsage(T.DynamicDrawUsage); g.setAttribute('aOff', off); g.instanceCount = 0;
      const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; scene.add(m); return { g, off, m };
    });
    this.fr = new T.Frustum(); this.pm = new T.Matrix4(); this.bx = new T.Box3(); this.surround(scene);
  }
  // Fernes Gelände: 8-m-Raster beider Gebiete, im Wald auf Kronenhöhe
  surround(scene) {
    this.mc = []; this.mid = REG.map((R, r) => {
      const w = R.nx * 32 + 1, h = R.nz * 32 + 1, H = G.mid[r], mt = new T.DataTexture(H, w, h, T.RedFormat, T.FloatType); mt.needsUpdate = true;
      const mm = new T.MeshStandardMaterial({ roughness: 1 }); mm.onBeforeCompile = s => { bindOrtho(s); s.uniforms.uM = { value: mt }; s.uniforms.uO = { value: new T.Vector4(R.x, R.z, w - 1, h - 1) };
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aOff; uniform highp sampler2D uM; uniform vec4 uO; varying vec2 vXZ; varying vec3 vNw; float mh(ivec2 p){return texelFetch(uM,clamp(p,ivec2(0),ivec2(uO.zw)),0).r;}`)
          .replace('#include <begin_vertex>', `vec3 transformed=vec3(position.x+aOff.x,0.,position.z+aOff.y); ivec2 q=ivec2(floor((transformed.xz-uO.xy)/8.+.5)); transformed.y=mh(q)+position.y; vXZ=transformed.xz; vNw=normalize(vec3(mh(q-ivec2(1,0))-mh(q+ivec2(1,0)),16.,mh(q-ivec2(0,1))-mh(q+ivec2(0,1))));`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; varying vec2 vXZ; varying vec3 vNw;' + ORTHO + FERNJAHR).replace('#include <map_fragment>', 'vec3 o=orthoFar(vXZ); float green=smoothstep(.0,.07,(2.*o.g-o.r-o.b)); diffuseColor.rgb=o*mix(vec3(1.),vec3(1.05,1.06,.68),green)*1.06; diffuseColor.rgb=fernJahr(diffuseColor.rgb,o,green,vXZ,uJahr);')
          .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(normalize(vNw),0.)).xyz); vec3 nonPerturbedNormal=normal;').replace('#include <normal_fragment_maps>', ''); };
      for (let j = 0; j < R.nz; j++) for (let i = 0; i < R.nx; i++) { const cx = R.cx + i, cz = R.cz + j; if (REG.findIndex(q => cx >= q.cx && cz >= q.cz && cx < q.cx + q.nx && cz < q.cz + q.nz) !== r) continue; let lo = 1e9, hi = -1e9; for (let b = 0; b <= 32; b += 2) for (let a = 0; a <= 32; a += 2) { const q = H[(j * 32 + b) * w + i * 32 + a]; if (q < lo) lo = q; if (q > hi) hi = q; } const x = cx * CELL, z = cz * CELL; this.mc.push({ r, x, z, cx, cz, b: new T.Box3(new T.Vector3(x, lo - 6, z), new T.Vector3(x + CELL, hi + 6, z + CELL)) }); }
      return [8, 16, 32].map(st => { const n = CELL / st, p = [], ix = [], K = n + 3; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const a = Math.min(n, Math.max(0, i - 1)), b = Math.min(n, Math.max(0, j - 1)), sk = i === 0 || j === 0 || i === K - 1 || j === K - 1; p.push(a * st, sk ? -16 : 0, b * st); } for (let j = 0; j < K - 1; j++) for (let i = 0; i < K - 1; i++) { const a = j * K + i; ix.push(a, a + K, a + 1, a + 1, a + K, a + K + 1); }
        const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(p.length).fill(1), 3)); g.setIndex(ix); const off = new T.InstancedBufferAttribute(new Float32Array(R.nx * R.nz * 2), 2); off.setUsage(T.DynamicDrawUsage); g.setAttribute('aOff', off); g.instanceCount = 0; const m = new T.Mesh(g, mm); m.frustumCulled = false; scene.add(m); return { g, off, m }; });
    });
    const fm = new T.MeshStandardMaterial({ roughness: 1 });
    fm.onBeforeCompile = s => { s.uniforms.uBlk = U.blk; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT; varying vec3 vP;' + FERN).replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; if(aT>0.&&ebene(position.xz)>=0.) transformed.y-=aT;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uFen; float tnn;' + HASH).replace('#include <map_fragment>', `vec2 q=vP.xz; float f=smoothstep(.44,.52,fbm(q*.0011)+clamp((vP.y-60.)*.0011,-.12,.16)); vec2 c=floor(q*mat2(.8,.6,-.6,.8)*vec2(.0045,.0075)); tnn=0.; float t=h1(c); vec3 fld=mix(vec3(.17,.24,.085),vec3(.36,.31,.17),step(.6,t))*(.8+.4*h1(c+5.)); vec3 wd=vec3(.045,.085,.032)*(.7+.7*vn(q*.03)); float tn=smoothstep(.58,.64,fbm(q*.0008+31.))*step(vP.y,70.); fld=mix(fld,fld.g*vec3(1.35,1.05,.45),uJahr.y*.5); wd=mix(wd,wd.g*mix(vec3(1.3,1.05,.35),vec3(1.9,.95,.25),vn(q*.012)),uJahr.y*.75); fld=mix(fld,fld.g*vec3(1.15,1.,.7),uJahr.z*.6); wd=mix(wd,wd.g*vec3(1.35,1.15,.95),uJahr.z*.7); vec3 twn=mix(vec3(.33,.20,.15),vec3(.30,.31,.29),step(.5,h1(floor(q*.05))));tnn=tn*(1.-f); diffuseColor.rgb=mix(mix(fld,wd,f),twn,tnn*.8);`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.62,.28)*tnn*uFen*(.03+.55*step(.90,h1(floor(vP.xz*.022)))*smoothstep(14000.,3000.,length(vViewPosition)));'); };
    // 128-m-Raster für die ganze Umgebung; aT = so weit weicht es zurück, wo die Fernsicht der Strecke geladen ist
    const w = G.farW, hh = G.farH, st = 128, x0 = -188.5 * 128, z0 = -124.5 * 128, drin = (x, z) => REG.some(R => x > R.x && x < R.x + R.w && z > R.z && z < R.z + R.h), ganz = (x, z) => { for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) if (!drin(x + i * st, z + j * st)) return false; return true; };
    const weg = (x, z) => { const i = Math.floor(x / 1024), j = Math.floor(z / 1024), m = WEG.blk.get(i + ',' + j); return m !== undefined && (m >> (Math.floor((z - j * 1024) / CELL) * 4 + Math.floor((x - i * 1024) / CELL)) & 1); };
    const H = (i, j) => G.far[Math.max(0, Math.min(hh - 1, j)) * w + Math.max(0, Math.min(w - 1, i))], K = 32;
    for (let bj = 0; bj < hh - 1; bj += K) for (let bi = 0; bi < w - 1; bi += K) {
      const nx = Math.min(K, w - 1 - bi) + 1, nz = Math.min(K, hh - 1 - bj) + 1, p = new Float32Array(nx * nz * 3), nn = new Float32Array(nx * nz * 3), t = new Float32Array(nx * nz), ix = [];
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i, x = x0 + (bi + i) * st, z = z0 + (bj + j) * st; p.set([x, H(bi + i, bj + j) - (drin(x, z) ? 16 : 0), z], a * 3); const u = H(bi + i - 1, bj + j) - H(bi + i + 1, bj + j), v = H(bi + i, bj + j - 1) - H(bi + i, bj + j + 1), l = Math.hypot(u, 2 * st, v); nn.set([u / l, 2 * st / l, v / l], a * 3); if (weg(x, z)) t[a] = weg(x - st, z) && weg(x + st, z) && weg(x, z - st) && weg(x, z + st) ? 70 : 22; }
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { if (ganz(x0 + (bi + i) * st, z0 + (bj + j) * st)) continue; const a = j * nx + i; ix.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
      if (!ix.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setAttribute('aT', new T.BufferAttribute(t, 1)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius += 70; const m = new T.Mesh(g, fm); m.matrixAutoUpdate = false; scene.add(m);
    }
  }
  update(cam, cells) {
    this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const c = [0, 0, 0, 0, 0], d3 = this.mid.map(() => [0, 0, 0]), p = cam.position, B = this.bx, ok = (x, z) => { const s = G.slot[(z & 7) << 3 | x & 7]; return s && s.ready && s.cx === x && s.cz === z; };
    for (const k of cells) { if (!k.ready) continue; B.min.set(k.x, -60, k.z); B.max.set(k.x + CELL, 640, k.z + CELL); if (!this.fr.intersectsBox(B)) continue; const mx = ok(k.cx + 1, k.cz) ? 1e9 : k.x + CELL - .5, mz = ok(k.cx, k.cz + 1) ? 1e9 : k.z + CELL - .5, dg = ok(k.cx + 1, k.cz + 1);
      for (let q = 0; q < 16; q++) { const x = k.x + (q & 3) * C, z = k.z + (q >> 2) * C; B.min.set(x, k.bb[q * 2] - 4, z); B.max.set(x + C, k.bb[q * 2 + 1] + 4, z + C); if (!this.fr.intersectsBox(B)) continue; const d = B.distanceToPoint(p), l = d < 45 ? 0 : d < 150 ? 1 : d < 380 ? 2 : d < 900 ? 3 : 4, a = this.lod[l].off.array, i = c[l]++ * 4; a[i] = x + .5; a[i + 1] = z + .5; a[i + 2] = mx; a[i + 3] = !dg && q === 15 && mz > 1e8 && mx > 1e8 ? k.z + CELL - .5 : mz; } }
    for (const k of this.mc) { if (ok(k.cx, k.cz) || !this.fr.intersectsBox(k.b)) continue; const d = k.b.distanceToPoint(p), l = d < 900 ? 0 : d < 2200 ? 1 : 2, a = this.mid[k.r][l].off.array, i = d3[k.r][l]++ * 2; a[i] = k.x; a[i + 1] = k.z; }
    this.fern?.draw(this.fr, p, ok); const up = (l, n, s) => { l.g.instanceCount = n; l.m.visible = n > 0; l.off.clearUpdateRanges(); l.off.addUpdateRange(0, n * s); l.off.needsUpdate = true; }; this.lod.forEach((l, i) => up(l, c[i], 4)); this.mid.forEach((q, r) => q.forEach((l, i) => up(l, d3[r][i], 2)));
  }
}
export function makeGrass(scene, count) { // Halme folgen der Kamera, Platzierung komplett im Shader
  const S = 36, r = rng(3), g = new T.InstancedBufferGeometry(), p = [], ix = []; for (let b = 0; b < 7; b++) { const a = b * 1.7 + .3, c = Math.cos(a), s = Math.sin(a), ox = (r() - .5) * .34, oz = (r() - .5) * .34, h = .7 + r() * .5, k = p.length / 3; p.push(ox - c * .014, 0, oz - s * .014, ox + c * .014, 0, oz + s * .014, ox + s * .05 - c * .009, h * .6, oz + c * .05 - s * .009, ox + s * .05 + c * .009, h * .6, oz + c * .05 + s * .009, ox + s * .16, h, oz + c * .16); ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); const o = new Float32Array(count * 4); for (let i = 0; i < count; i++) { o[i * 4] = r() * S; o[i * 4 + 1] = r() * S; o[i * 4 + 2] = r() * 6.28; o[i * 4 + 3] = r(); } g.setAttribute('aO', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
  const m = new T.MeshStandardMaterial({ roughness: .8, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uH = U.hmap; s.uniforms.uSurf = U.surf; s.uniforms.uBase = U.base; s.uniforms.uBase2 = U.base2; s.uniforms.uTime = U.time; s.uniforms.uN = U.nmap; s.uniforms.uFern = U.fern; s.uniforms.uBlk = U.blk; s.uniforms.uEye = U.eye; s.uniforms.uOrg = U.org;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; attribute vec4 aO; uniform highp sampler2D uH; uniform sampler2D uSurf,uBase,uBase2,uN; uniform sampler2DArray uFern; uniform float uTime; uniform vec3 uEye,uOrg; uniform vec4 uJahr,uWet; varying vec3 vC; ${FERN}
      float hh(vec2 p){p-=.5;vec2 i=floor(p),f=p-i;ivec2 k=ivec2(i);
#define HT(a,b) texelFetch(uH,(k+ivec2(a,b))&${M},0).r
return mix(mix(HT(0,0),HT(1,0),f.x),mix(HT(0,1),HT(1,1),f.x),f.y);}`)
      .replace('#include <begin_vertex>', `vec2 q=aO.xy+${S}.*floor((uEye.xz-aO.xy)/${S}.+.5); vec2 uv1=q/${WIN}.; vec4 sf=textureLod(uSurf,uv1,0.); vec2 b1=(q-vec2(${REG[0].x}.,${REG[0].z}.))/vec2(${REG[0].w}.,${REG[0].h}.); vec2 b2=(q-vec2(${REG[1].x}.,${REG[1].z}.))/vec2(${REG[1].w}.,${REG[1].h}.); float bl=ebene(q); vec3 bc=b1.x>0.&&b1.x<1.&&b1.y>0.&&b1.y<1.?textureLod(uBase,b1,0.).rgb:b2.x>0.&&b2.x<1.&&b2.y>0.&&b2.y<1.?textureLod(uBase2,b2,0.).rgb:bl<0.?vec3(0.):textureLod(uFern,vec3((fract(q/1024.)*1024.+4.)/1032.,bl),0.).rgb; float vg=textureLod(uN,uv1,0.).b*5.1;
        float gr=2.*bc.g-bc.r-bc.b, e=min(sf.r,sf.g)*255.-128., k=smoothstep(.02,.09,gr)*step(4.,e)*step(.09,sf.b)*step(.5,vg)*(1.-smoothstep(${S * .3},${S * .49},length(q-uEye.xz)))*step(vg,4.2);
        float c=cos(aO.z),s=sin(aO.z),H=(.05+.12*aO.w*aO.w)*k*(1.+.5*step(1.5,vg)); vec3 transformed=vec3(position.x*c-position.z*s,position.y*H,position.x*s+position.z*c); transformed.xz*=.45+.9*k; transformed.x+=sin(uTime*1.7+q.x*.6+q.y*.4)*.03*position.y*k; transformed+=vec3(q.x-uOrg.x,hh(q)-.01,q.y-uOrg.z); vC=bc*mix(.55,1.5,position.y)*(.75+.5*aO.w)*vec3(1.1,1.08,.70)*step(.01,k); { float L=dot(vC,vec3(.3,.59,.11)); vC=mix(vC,L*vec3(1.35,1.08,.45),uJahr.y*(.25+.5*aO.w)); vC=mix(vC,L*vec3(1.35,1.12,.70),uJahr.z*.7); vC*=mix(vec3(1.),vec3(1.05,1.18,.72),uJahr.x*.7); transformed.y-=.12*uJahr.z*uWet.x*smoothstep(uWet.z-16.,uWet.z+16.,hh(q)); } if(k<.01) transformed=vec3(0.,-500.,0.);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;').replace('#include <map_fragment>', 'diffuseColor.rgb=vC*1.15;'); };
  const me = new T.Mesh(g, m); me.frustumCulled = false; me.receiveShadow = true; scene.add(me); return me;
}
