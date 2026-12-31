// Echte Gebäude (LoD2): nah mit Fassaden und Luftbilddächern, fern als vereinfachte Körper
import * as T from 'three';
import { CX0, CZ0, NX, NZ, C, REG } from './assets.js';
import { ORTHO, HASH, bindOrtho } from './gfx.js';
// Fernkörper entpacken: 14 Byte je Haus, Lage ab der Nordwestecke (ox, oz)
export function* liste(b, ox, oz) { const d = new DataView(b.buffer, b.byteOffset), N = b.length / 14 | 0; for (let i = 0; i < N; i++) { const o = i * 14, u = k => d.getUint16(o + k, true); yield [u(0) / 10 + ox, u(4) / 100 + 200 - 240, u(2) / 10 + oz, u(6) / 20, u(8) / 20, b[o + 10] / 5, b[o + 11] / 5, b[o + 12] * Math.PI / 256, b[o + 13]]; } }
export class Buildings {
  constructor(scene, facade, world, lod) { this.s = scene; this.w = world; this.mats(facade); this.far(lod); }
  mats(facade) {
  const [fA, fM] = facade, wm = new T.MeshStandardMaterial({ roughness: .9 }), rm = new T.MeshStandardMaterial({ roughness: .85 });
    wm.onBeforeCompile = s => { bindOrtho(s); s.uniforms.uFA = { value: fA }; s.uniforms.uFM = { value: fM };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW,aI; attribute vec3 aC; varying vec4 vW; flat varying vec2 vWf; flat varying vec4 vI; varying vec3 vC,vPw; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=aW; vWf=aW.zw; vI=aI*vec4(.005,1./65535.,1.,1.); vC=aC; vPw=position; vNw=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uFA,uFM,uDetail; varying vec4 vW; flat varying vec2 vWf; flat varying vec4 vI; varying vec3 vC,vPw,vNw; vec4 fm; float isG; vec2 pn; uniform float uFen; vec3 nl;` + HASH)
        .replace('#include <map_fragment>', /* glsl */`
        float u=vW.x,v=vW.y,wl=vWf.x,ev=vWf.y,pk=vI.x,sd=vI.y; int st=int(vI.z+.5); bool door=vI.w>.5; float L=0.; vec2 f=vec2(.5),gx=vec2(0.),gy=vec2(0.); vec3 tint=vC*vC; float D=length(vViewPosition); if(st==6) ev=max(ev,pk-.6); // 6 = Prachtbau: gleichmäßige Fensterreihen bis unters Dach; 7 = Burgmauer aus Bruchstein, ohne Fenster
        float tw=st==3?4.6:st==2?3.6:st==6?3.3:2.9, n=max(1.,floor(wl/tw+.5)), cw=wl/n, i=clamp(floor(u/cw),0.,n-1.); float sh0=st==3?max(ev,1.):st==2?3.4:st==6?4.3:2.8, ns=max(1.,floor(ev/sh0+.5)), sh=ev/ns, j; f.x=u/cw-i;
        if(v<ev){j=floor(v/sh);f.y=v/sh-j;}else{sh=min(2.6,max(pk-ev,1.));j=ns+floor((v-ev)/sh);f.y=(v-ev)/sh-(j-ns);}
        float gab=v<ev?1.:step(abs((i+.5)*cw-wl*.5)+cw*.36,wl*.5*(1.-((j-ns+.85)*sh)/max(pk-ev,.1))); float h=h1(vec2(i+sd*171.,j*7.+sd*331.)), hw=h1(vec2(wl*3.1,sd*77.));
        if(st==0||st==5){ float vr=floor(sd*3.)+1.; if(j>=0.&&wl>2.2&&sh>2.0){ L=h<(door?.86:mix(.35,.75,hw))?vr:0.; if(vr==2.&&j==1.&&door&&h<.4)L=13.; if(door&&j==0.&&i==floor(n*.5))L=4.; } L*=gab; if(st==5&&(j>=1.||v>ev)){ L=(h<.5&&gab>.5&&wl>2.2)?8.:h<.78?9.:10.; } }
        else if(st==6){ if(wl>1.1&&ev>3.&&v<ev) L=door&&wl>2.&&j==0.&&i==floor(n*.5)?4.:2.; }
        else if(st==1){ if(door&&wl<9.&&ev>1.8){L=5.;} }
        else if(st==4){ if(j>=1.||v>ev)L=12.; else L=door&&i==floor(n*.5)?5.:h<.25?2.:0.; }
        else if(st==2){ L=v>ev?0.:j==0.?(door?(i==floor(n*.5)?4.:6.):h<.6?11.:0.):(h<.9?(sd<.55?11.:2.):0.); if(wl<2.4)L=0.; if(ev<4.2&&!door)L=h<.4?11.:0.; }
        else if(st==3){ L=0.; if(v<ev&&wl>3.2){ float top=min(ev-.6,ev>18.?ev-1.:7.6), hgt=ev>18.?3.4:min(5.,ev*.62); f.y=(v-(top-hgt))/hgt; L=(f.y>0.&&f.y<1.)?7.:0.; sh=hgt; } if(door&&i==floor(n*.5)&&v<3.2){L=4.;f.y=v/3.2;sh=3.2;} }
        nl=vec3(i,j,st==3?1.:0.); vec2 cu=vec2(u/cw,-v/sh); vec3 tc=vec3(clamp(f.x,.004,.996),clamp(1.-f.y,.004,.996),L); gx=dFdx(cu);gy=dFdy(cu);
        vec4 pl=texture(uDetail,vec3(u*.45,v*.45,st==3||st==7?5.:6.)); vec3 wall=tint*pl.b*2.; float big=fbm(vec2(u*.35+sd*90.,v*.5)); wall*=.86+.26*big; wall*=mix(vec3(.80,.77,.72),vec3(1.),smoothstep(.1,1.6,v+big*.8)); wall*=1.-.22*smoothstep(.55,.0,ev-v)*step(v,ev);
        isG=0.; fm=vec4(.5,.5,.9,0.); pn=(pl.rg*2.-1.)*smoothstep(40.,4.,D)*(st==3||st==7?1.:.45); vec3 col;
        if(st==10){ col=tint; fm.b=.75; } else { if((st==0||st==5||st==2||st==6)&&v<.42&&v>-.02) wall=vec3(.20,.195,.185)*pl.b*2.; if(v<=0.) wall=vec3(.15,.145,.135);
          vec4 t=textureGrad(uFA,tc,gx,gy); fm=textureGrad(uFM,tc,gx,gy); fm.b=mix(fm.b,.92,t.a); isG=fm.a*(1.-t.a); pn=mix(fm.rg*2.-1.,pn,t.a*step(L,.5)+t.a*.3); col=mix(t.rgb,wall,t.a); float gh=h1(vec2(i,j)+sd*50.); col=mix(col,col*(.5+gh),isG*.8); }
        diffuseColor.rgb=col;`)
        .replace('#include <emissivemap_fragment>', 'if(uFen>.004){ float a=h1(nl.xy*vec2(3.1,1.7)+vI.y*vec2(91.,57.)), b=h1(nl.yx+vI.y*31.); totalEmissiveRadiance+=isG*mix(vec3(1.,.50,.19),vec3(1.,.82,.56),b*b)*step(a,uFen*(nl.z>.5?1.6:1.))*(.7+1.1*b); if(nl.z>.5) totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.70,.40)*uFen*1.3*smoothstep(34.,0.,vW.y)*(.45+.55*smoothstep(0.,2.,vW.y)); }')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(max(fm.b,.35),.07,smoothstep(.55,.95,isG));').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=isG*.35;')
        .replace('#include <normal_fragment_maps>', `vec3 rt=vec3(vNw.z,0.,-vNw.x); vec3 wn=normalize(vNw+rt*pn.x*.9-vec3(0.,1.,0.)*pn.y*.9); if(st==10)wn=normalize(vNw); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`)
        .replace('#include <aomap_fragment>', `float aoo=mix(.62,1.,smoothstep(0.,2.4,vW.y)); if(vI.z>9.5) aoo=.8; reflectedLight.indirectDiffuse*=aoo; `); };
    rm.onBeforeCompile = s => { bindOrtho(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aR; varying vec4 vR; varying vec3 vPw,vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR; vPw=position; vNw=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uDetail; varying vec4 vR; varying vec3 vPw,vNw; vec4 dd; float nr;' + HASH + ORTHO)
        .replace('#include <map_fragment>', `vec3 o=ortho(vPw.xz); /* Turmhelme: das Luftbild würde an steilen Flächen verschmieren */ o=mix(o,vR.w<.5?vec3(.25,.105,.065):vec3(.105,.115,.125),smoothstep(.5,.3,vNw.y)); nr=smoothstep(110.,15.,length(vViewPosition)); dd=texture(uDetail,vec3(vR.x*.27,vR.y*.36,floor(vR.z+.5))); float w=fbm(vR.xy*.8+vR.w*40.); diffuseColor.rgb=o*.92*mix(1.,dd.b*2.,.25+.6*nr)*(.86+.3*w);`)
        .replace('#include <normal_fragment_maps>', `vec3 al=normalize(vec3(-vNw.z,0.,vNw.x)+vec3(1e-4,0.,0.)); vec3 dw=cross(al,vNw); vec2 q=(dd.rg*2.-1.)*nr*.8; normal=normalize((viewMatrix*vec4(normalize(vNw+al*q.x-dw*q.y*sign(dw.y)*-1.),0.)).xyz);`); };
    wm.shadowSide = rm.shadowSide = T.DoubleSide; this.wm = wm; this.rm = rm;
  }
  *on(c, b) { // eine Kachel aufbauen
    const A = (a, n, k) => new T.BufferAttribute(a, n, k), mk = (g, ix, m) => { if (!ix.length) return; g.setIndex(A(ix, 1)); g.boundingSphere = null; g.computeBoundingSphere(); const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.matrixAutoUpdate = false; this.s.add(q); c.bm.push(q); }; c.bm = [];
    let g = new T.BufferGeometry(); g.setAttribute('position', A(b.wp, 3)); g.setAttribute('normal', A(b.wn, 4, true)); g.setAttribute('aW', A(b.wa, 4)); g.setAttribute('aI', A(b.wb, 4)); g.setAttribute('aC', A(b.wc, 4, true)); mk(g, b.wi, this.wm); yield;
    g = new T.BufferGeometry(); g.setAttribute('position', A(b.rp, 3)); g.setAttribute('normal', A(b.rn, 4, true)); g.setAttribute('aR', A(b.ra, 4)); mk(g, b.ri, this.rm); c.seg = b.seg; c.rf = b.rf; c.rr = b.rr; c.kp = b.kp; this.state(c, 255);
  }
  off(c) { for (const m of c.bm || []) { this.s.remove(m); m.geometry.dispose(); } c.bm = null; c.seg = c.rf = c.rr = c.kp = null; this.state(c, 0); }
  state(c, v) { this.cs.image.data[(c.cz - CZ0) * NX + c.cx - CX0] = v; this.cs.needsUpdate = true; }
  // Ferne Häuser: ein Körper mit Satteldach, je Haus skaliert; verschwindet, sobald die Kachel genau aufgebaut ist
  far(L) { // L: je Gebiet eine Liste, Lagen ab dessen Nordwestecke
    this.cs = new T.DataTexture(new Uint8Array(NX * NZ), NX, NZ, T.RedFormat, T.UnsignedByteType); this.cs.unpackAlignment = 1; this.cs.needsUpdate = true; const p = [], n = [], ix = [], add = (P, N, r) => { const k = p.length / 3; for (const q of P) { p.push(...q); n.push(...N); } ix.push(...r.map(v => v + k)); }, Q = [0, 1, 2, 0, 2, 3];
    for (const s of [-1, 1]) { add([[-s, 0, s], [s, 0, s], [s, 1, s], [-s, 1, s]], [0, 0, s], Q); add([[s, 0, s], [s, 0, -s], [s, 1, -s], [s, 2, 0], [s, 1, s]], [s, 0, 0], [0, 1, 2, 0, 2, 4, 2, 3, 4]); add([[-s, 1, s], [s, 1, s], [s, 2, 0], [-s, 2, 0]], [0, 2, s], Q); }
    const m = new T.MeshStandardMaterial({ roughness: .9 }); m.onBeforeCompile = s => { bindOrtho(s); s.uniforms.uCell = { value: this.cs };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; attribute vec4 aS; attribute vec2 aY; uniform sampler2D uCell; varying vec3 vPw,vT; varying vec4 vF; varying float vH;')
        .replace('#include <beginnormal_vertex>', `float ca=cos(aY.x),sa=sin(aY.x); vec3 on=normal.y>.5?normalize(vec3(0.,aS.y,normal.z*(aS.w-aS.z)+.0001)):normal; on=vec3(on.x*ca-on.z*sa,on.y,on.x*sa+on.z*ca); vec3 objectNormal=on;`)
        .replace('#include <begin_vertex>', `vec3 q=vec3(position.x*aS.x,position.y<.5?-1.:position.y<1.5?aS.z:aS.w,position.z*aS.y); vec3 transformed=vec3(q.x*ca-q.z*sa,q.y,q.x*sa+q.z*ca)+aP; float hd=textureLod(uCell,(aP.xz-vec2(${CX0 * C}.,${CZ0 * C}.))/vec2(${NX * C}.,${NZ * C}.),0.).r; if(hd>.5) transformed=vec3(0.,-900.,0.);
          vPw=transformed; vH=fract(aP.x*.0137+aP.z*.0291); vF=vec4(abs(normal.z)>.5?q.x+aS.x:q.z+aS.y,q.y,aS.z,normal.y>.5?1.:0.); float h=fract(aY.y*.37); vT=aY.y>199.5?vec3(.70,.60,.40):h<.25?vec3(.80,.76,.68):h<.5?vec3(.78,.68,.52):h<.75?vec3(.84,.81,.76):vec3(.66,.60,.52);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; varying vec3 vPw,vT; varying vec4 vF; varying float vH; uniform float uFen; float fq;' + HASH + ORTHO)
        .replace('#include <map_fragment>', `vec3 col; fq=0.; if(vF.w>.5) col=orthoFar(vPw.xz)*.92; else { vec2 w=fract(vec2(vF.x/2.9,vF.y/2.8)); float f=step(abs(w.x-.5),.21)*step(abs(w.y-.55),.27)*step(vF.y,vF.z-.2); if(uFen>.004) fq=mix(f*step(h1(floor(vec2(vF.x/2.9,vF.y/2.8))+vH*77.),uFen)*1.25,(.10+1.1*step(.62,vH))*uFen,smoothstep(350.,900.,length(vViewPosition))); col=vT*.86*mix(1.,.30,f*smoothstep(900.,250.,length(vViewPosition))+.18*smoothstep(250.,900.,length(vViewPosition))); } diffuseColor.rgb=col;`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.60,.26)*fq*(.7+.6*vH);'); };
    this.fk = { p: new T.Float32BufferAttribute(p, 3), n: new T.Float32BufferAttribute(n, 3), ix, m }; const S = 1024, bl = new Map(); L.forEach((b, r) => { const R = REG[r]; for (const q of liste(b, R.x, R.z)) { const k = Math.floor(q[0] / S) + ',' + Math.floor(q[2] / S); let c = bl.get(k); if (!c) bl.set(k, c = []); c.push(q); } });
    for (const c of bl.values()) this.koerper(c);
  }
  weg(m) { this.s.remove(m); m.geometry.deleteAttribute('position'); m.geometry.deleteAttribute('normal'); m.geometry.dispose(); } // gemeinsame Puffer bleiben erhalten
  // Eine Gruppe ferner Häuser als ein Zeichenaufruf; q = [x, y, z, halbe Länge, halbe Breite, Traufe, First, Winkel, Farbe]
  koerper(L) {
    if (!L.length) return null; const N = L.length, P = new Float32Array(N * 3), S = new Float32Array(N * 4), Y = new Float32Array(N * 2), B = new T.Box3(), v = new T.Vector3(); L.forEach((q, i) => { P.set([q[0], q[1], q[2]], i * 3); S.set([q[3], q[4], q[5], q[6]], i * 4); Y.set([q[7], q[8]], i * 2); B.expandByPoint(v.set(q[0], q[1], q[2])); });
    const g = new T.InstancedBufferGeometry(), f = this.fk; g.setAttribute('position', f.p); g.setAttribute('normal', f.n); g.setIndex(f.ix); for (const [a, d, s] of [['aP', P, 3], ['aS', S, 4], ['aY', Y, 2]]) g.setAttribute(a, new T.InstancedBufferAttribute(d, s)); g.instanceCount = N; g.boundingSphere = B.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += 40; const me = new T.Mesh(g, f.m); me.matrixAutoUpdate = false; this.s.add(me); return me;
  }
}
