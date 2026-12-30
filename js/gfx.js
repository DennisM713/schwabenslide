// Renderer-Grundlagen: Himmel, Licht, Dunst, Luftbildkacheln, Nachbearbeitung
import * as T from 'three';
import { REG, N, holen } from './assets.js';
const az = 109 * Math.PI / 180, el = 38 * Math.PI / 180;
export const SUN = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
export const U = { time: { value: 0 }, tiles: { value: null }, base: { value: null }, base2: { value: null }, loaded: { value: new Float32Array(N * N) }, win: { value: new T.Vector2(1e6, 1e6) }, surf: { value: null }, hmap: { value: null }, nmap: { value: null }, detail: { value: null }, sun: { value: SUN }, eye: { value: new T.Vector3() }, org: { value: new T.Vector3() }, fern: { value: null }, fernH: { value: null }, blk: { value: null } };
// Licht und Wetter: von wetter.js je Bild gesetzt, gilt für alle Materialien. Startwerte = Vormittag bei klarem Himmel
export const NL = 8; // so viele Laternen beleuchten gleichzeitig die Umgebung
export const LICHT = { uSonne: { value: SUN.clone() }, uStreu: { value: new T.Color(1.05, .903, .714) }, uStreuK: { value: .45 }, uUml: { value: new T.Color(1, 1, 1) }, uWet: { value: new T.Vector4(0, 0, -999, 0) }, uJahr: { value: new T.Vector4(0, 0, 0, 0) }, uNeb: { value: new T.Vector3(0, 45, 0) }, uNacht: { value: 0 }, uFen: { value: 0 }, uLN: { value: 0 }, uL: { value: Array.from({ length: NL }, () => new T.Vector4()) }, uLF: { value: new T.Color(1, .60, .27) }, uKopf: { value: new T.Vector4() }, uKopfD: { value: new T.Vector3(0, 0, -1) } };
export const TAG = { uS: SUN.clone(), uM: new T.Vector3(0, -1, 0), uZen: new T.Color(.095, .25, .60), uHor: new T.Color(.60, .74, .90), uDun: new T.Color(.80, .85, .90), uGl: new T.Color(1, .72, .42), uAb: new T.Color(0, 0, 0), uWf: new T.Color(1.02, 1, .98), uDeck: 0, uStern: 0, uHell: 1, uTr: 0, uFc: new T.Color(.397, .521, .672) };
export const HIMMEL = Object.fromEntries(Object.entries(TAG).map(([k, v]) => [k, { value: v.clone ? v.clone() : v }]));
// Jedes Material bekommt diese Größen mit; der Programmschlüssel bleibt der des eigentlichen Umbaus
{ const leer = s => { Object.assign(s.uniforms, LICHT); }; Object.defineProperty(T.Material.prototype, 'onBeforeCompile', { configurable: true, get() { return this._umbau || leer; }, set(f) { const w = (s, r) => { Object.assign(s.uniforms, LICHT); f.call(this, s, r); }; w.toString = () => f.toString(); this._umbau = w; } }); }
{ const K = T.ShaderChunk; K.envmap_physical_pars_fragment = '#ifdef USE_ENVMAP\nuniform vec3 uUml;\n#endif\n' + K.envmap_physical_pars_fragment.replaceAll('* envMapIntensity;', '* envMapIntensity * uUml;');
  K.lights_physical_pars_fragment = `uniform vec4 uWet,uJahr; uniform float uNacht; uniform int uLN; uniform vec4 uL[${NL}],uKopf; uniform vec3 uLF,uKopfD;\n` + K.lights_physical_pars_fragment;
  // Schnee auf allem, was nach oben zeigt (ab der Schneegrenze uWet.z), und Nässe: dunkler und glänzender
  K.lights_physical_fragment = `#if defined(USE_FOG)&&!defined(OHNE_W)
   if(uWet.x+uWet.y>.004){ vec3 wn=(vec4(normal,0.)*viewMatrix).xyz; float wy=vFogW.y+cameraPosition.y, so=uWet.x*smoothstep(uWet.z-16.,uWet.z+16.,wy), nk=uWet.y*clamp(wn.y*1.3+.4,0.,1.), pf=0.;
   #ifdef W_BODEN
    if(uJahr.z>.01) so=max(so,uWet.x*uJahr.z*(1.-aw)*smoothstep(.57,.66,vn(xz*.055)*.55+big*.5+smoothstep(uWet.z-170.,uWet.z,wy)*.30));
    so*=mix(1.,.16+.62*smoothstep(.34,.66,big),aw)*(1.-wt); pf=aw*smoothstep(.47,.60,vn(xz*.23+5.)*.6+big*.4); nk*=1.-wt;
   #endif
   #ifdef OHNE_S
    so=0.;
   #endif
   float sk=so*smoothstep(.22,.62,wn.y); nk*=1.-sk; diffuseColor.rgb=mix(diffuseColor.rgb*(1.-nk*(.34+.22*pf)),vec3(.80,.845,.91),sk*.95); roughnessFactor=mix(mix(roughnessFactor,min(roughnessFactor,mix(.38,.09,pf)),nk),.88,sk); }
  #endif\n` + K.lights_physical_fragment;
  // Nachts: die nächsten Laternen und der Lichtkegel des Skaters
  K.lights_fragment_end += `\n#ifdef STANDARD
   if(uNacht>.01){ vec3 P=-vViewPosition, V=normalize(vViewPosition); float g=1.-material.roughness, e=6.+130.*g*g*g;
    for(int i=0;i<${NL};i++){ if(i>=uLN) break; vec3 l=uL[i].xyz-P; float d2=dot(l,l); if(d2>1400.) continue; l*=inversesqrt(d2); float f=1.-d2/1400., a=uL[i].w*f*f/(1.+d2*.045), nl=dot(normal,l); reflectedLight.directDiffuse+=uLF*a*(max(nl,0.)*.86+.07)*material.diffuseColor; reflectedLight.directSpecular+=uLF*a*pow(max(dot(normal,normalize(l+V)),0.),e)*g*g*max(nl,0.)*1.6; }
    if(uKopf.w>.01){ vec3 l=P-uKopf.xyz; float d=length(l)+1e-3; l/=d; float a=uKopf.w*smoothstep(.70,.97,dot(l,uKopfD))/(1.+d*d*.010)*smoothstep(70.,18.,d); reflectedLight.directDiffuse+=vec3(1.,.93,.80)*a*(max(-dot(normal,l),0.)*.72+.28)*material.diffuseColor; } }
  #endif`; }
const [A, B] = REG;
// Blöcke von 1 km entlang der Strecke: uBlk nennt je Platz (Blocknummer modulo 8) Lage und Ebene im Bildstapel uFern
export const BLK = 1024, FERN = /* glsl */`uniform highp sampler2D uBlk;
float ebene(vec2 xz){ vec2 t=floor(xz/1024.); vec4 b=texelFetch(uBlk,ivec2(t)&7,0); return b.z>.5&&b.x==t.x&&b.y==t.y?b.z-1.:-1.; }`;
export const ORTHO = FERN + /* glsl */`
uniform highp sampler2DArray uTiles,uFern; uniform sampler2D uBase,uBase2; uniform float uLoaded[${N * N}]; uniform vec2 uWin;
vec3 orthoFar(vec2 xz){ vec2 s=vec2(${A.w}.,${A.h}.), a=(xz-vec2(${A.x}.,${A.z}.))/s, gx=dFdx(xz), gy=dFdy(xz); if(a.x>0.&&a.y>0.&&a.x<1.&&a.y<1.) return textureGrad(uBase,a,gx/s,gy/s).rgb; s=vec2(${B.w}.,${B.h}.); a=(xz-vec2(${B.x}.,${B.z}.))/s; if(a.x>0.&&a.y>0.&&a.x<1.&&a.y<1.) return textureGrad(uBase2,a,gx/s,gy/s).rgb;
 float l=ebene(xz); if(l<0.) return vec3(.115,.150,.062); return textureGrad(uFern,vec3((fract(xz/1024.)*1024.+4.)/1032.,l),gx/1032.,gy/1032.).rgb; }
vec3 ortho(vec2 xz){
  vec2 q=xz/256.; vec3 b=orthoFar(xz); vec2 t=floor(q), w=t-uWin;
  if(w.x<0.||w.y<0.||w.x>${N - 1}.5||w.y>${N - 1}.5) return b;
  int k=int(mod(t.y,${N}.)*${N}.+mod(t.x,${N}.)+.5); float L=uLoaded[k]; if(L<.01) return b;
  vec2 s=vec2(${(1016 / 1024).toFixed(8)});
  return mix(b,textureGrad(uTiles,vec3(${(4 / 1024).toFixed(8)}+fract(q)*s,float(k)),dFdx(q)*s,dFdy(q)*s).rgb,L);
}`;
export const HASH = /* glsl */`
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;
export function bindOrtho(s) { s.uniforms.uTiles = U.tiles; s.uniforms.uBase = U.base; s.uniforms.uBase2 = U.base2; s.uniforms.uFern = U.fern; s.uniforms.uBlk = U.blk; s.uniforms.uLoaded = U.loaded; s.uniforms.uWin = U.win; s.uniforms.uSurf = U.surf; s.uniforms.uDetail = U.detail; s.uniforms.uTime = U.time; }
// Wandernder Nullpunkt: 30 km vom Ursprung reicht die Genauigkeit der Grafikkarte nicht mehr. Die Szene wird deshalb um U.org verschoben und erst in Weltlage, dann in Kameralage gerechnet
T.ShaderChunk.project_vertex = T.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', 'mvPosition = viewMatrix * ( modelMatrix * mvPosition );');
export function nullpunkt(scene, p) { const o = U.org.value, f = (v, a) => Math.abs(p.x) < 8000 && Math.abs(p.z) < 8000 ? 0 : Math.abs(v - a) > 1300 ? Math.round(v / 1600) * 1600 : a; o.set(f(p.x, o.x), 0, f(p.z, o.z)); scene.position.set(-o.x, 0, -o.z); }
// Luftperspektive: Dunst mit Sonnenstreuung
T.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogW;\n#endif`;
T.ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vFogDepth=-mvPosition.z; vFogW=(inverse(viewMatrix)*mvPosition).xyz-cameraPosition;\n#endif`;
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor,uSonne,uStreu,uNeb; uniform float uStreuK; varying float vFogDepth; varying vec3 vFogW;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear,fogFar;\n #endif\n#endif`;
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 { float d=length(vFogW); vec3 r=vFogW/max(d,1e-3); float s=pow(max(dot(r,uSonne),0.),6.), o=d*fogDensity*(1.-.35*clamp(cameraPosition.y/160.,0.,1.));
 if(uNeb.x>0.){ float k=vFogW.y/uNeb.y; o+=uNeb.x*d*exp(-max(cameraPosition.y-uNeb.z,-30.)/uNeb.y)*(abs(k)>.001?(1.-exp(-max(k,-6.)))/k:1.); }
 float f=1.-exp(-o); vec3 c=mix(fogColor,uStreu,s*uStreuK);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,c,f*.93); }\n#endif`;
const skyFrag = HASH + /* glsl */`
varying vec3 vD; uniform vec3 uS,uM,uZen,uHor,uDun,uGl,uAb,uWf,uFc; uniform float uTime,uDisc,uDeck,uStern,uHell,uTr;
void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); float s=max(dot(d,uS),0.), off=1.;
 vec3 c=mix(uHor,uZen,1.-exp(-y*3.6)); c=mix(c,uDun,exp(-y*9.)*.75);
 float az=dot(normalize(d.xz+1e-4),normalize(uS.xz+1e-4)); c+=uAb*exp(-y*5.5)*pow(.5+.5*az,2.2);
 c+=uGl*(pow(s,8.)*.16+pow(s,64.)*.35);
 if(uStern>.01&&d.y>0.){ vec3 q=d*150., g=floor(q), f=fract(q)-.5; float h=h1(g.xy+g.z*17.31); if(h>.985) c+=vec3(.85,.92,1.1)*uStern*smoothstep(.30,.02,length(f))*(h-.985)*90.*(.65+.35*sin(uTime*2.5+h*4000.))*smoothstep(0.,.25,d.y);
  float m=dot(d,uM); c+=vec3(.42,.52,.75)*uStern*(pow(max(m,0.),260.)*.35+pow(max(m,0.),18.)*.05); if(m>.9994){ vec3 r=normalize(cross(uM,vec3(0.,1.,0.))), t=cross(r,uM); vec2 p=vec2(dot(d,r),dot(d,t))*46.; c=mix(c,vec3(1.25,1.22,1.1)*(1.-.42*smoothstep(.40,.72,fbm(p*1.7+3.))),smoothstep(.99958,.99970,m)*min(1.,uStern*1.4)); } }
 if(d.y>.015){ vec2 p=d.xz/(d.y+.12)*1.15+uTime*.0016; float n=fbm(p*1.3+fbm(p*2.6)*.55); float w=fbm(p*vec2(.35,1.4)+40.);
  float cu=smoothstep(.50-.40*uDeck,.74-.36*uDeck,n)*smoothstep(.015,.16-.08*uDeck,d.y); float lit=clamp(.62+1.9*(n-fbm((p+uS.xz*.09)*1.3+fbm(p*2.6)*.55)),.35,1.15);
  c=mix(c,uWf*mix(lit,.62+.5*n,uDeck*.8)+vec3(.10,.07,.03)*uGl.r*pow(s,4.),cu*(.9+.1*uDeck)); off=1.-cu*.96; c=mix(c,uWf*vec3(.93,.97,1.02),smoothstep(.55,.9,w)*.3*(1.-cu)*smoothstep(.02,.3,d.y)); }
 c+=uDisc*mix(uGl*1.6,(uGl*.6+vec3(.4,.42,.42))*22.,smoothstep(.62,1.,uHell))*smoothstep(.99955,.99985,s)*off*(1.-uDeck)*step(-.02,d.y); if(d.y<0.) c=mix(c,vec3(.33,.37,.27)*uHell,smoothstep(0.,-.12,d.y)); if(uTr>0.) c=mix(c,uFc,1.-exp(-uTr/max(d.y,.02)));
 if(uDisc<.5){ float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l)*vec3(1.05,1.,.93),c,.38)*1.12; if(d.y<.05) c=mix(c,vec3(.40,.37,.30),smoothstep(.05,-.1,d.y)); }
 gl_FragColor=vec4(c*1.12,1.); }`;
export function makeSky(renderer, scene) {
  const mk = disc => new T.Mesh(new T.SphereGeometry(1, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    uniforms: { ...(disc ? HIMMEL : Object.fromEntries(Object.entries(TAG).map(([k, v]) => [k, { value: v }]))), uTime: U.time, uDisc: { value: disc } },
    vertexShader: `varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position=p.xyww;}`, fragmentShader: skyFrag }));
  const sky = mk(1); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const es = new T.Scene(); const m = mk(0); m.material.vertexShader = `varying vec3 vD; void main(){vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`; m.scale.setScalar(10); es.add(m);
  const pg = new T.PMREMGenerator(renderer); scene.environment = pg.fromScene(es, 0.02, .1, 100).texture; scene.environmentIntensity = .95; pg.dispose();
  scene.fog = new T.FogExp2(0xa9bfd6, .00030);
  const sun = new T.DirectionalLight(0xffeed2, 4.1); sun.castShadow = true; scene.add(sun, sun.target);
  return { sky, sun };
}
export function setShadow(sun, size, r) { sun.shadow.mapSize.set(size, size); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 420; c.updateProjectionMatrix(); sun.shadow.bias = -.00018; sun.shadow.normalBias = .035; sun.shadow.radius = 2.2; if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } sun.userData = { size, r }; }
const _v = new T.Vector3(), _q = new T.Matrix4(), _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3();
export function moveSun(sun, p) { // auf Texel rasten, damit Schatten nicht flimmern
  const { size, r } = sun.userData, t = 2 * r / size; _q.lookAt(SUN, _v.set(0, 0, 0), new T.Vector3(0, 1, 0)); _q.extractBasis(_a, _b, _c);
  const x = Math.round(p.dot(_a) / t) * t, y = Math.round(p.dot(_b) / t) * t, z = p.dot(_c);
  sun.target.position.set(0, 0, 0).addScaledVector(_a, x).addScaledVector(_b, y).addScaledVector(_c, z); sun.position.copy(sun.target.position).addScaledVector(SUN, 210); sun.target.updateMatrixWorld();
}
// Speicher auf der Grafikkarte: Luftbild als Textur-Array, Höhen, Normalen und Belag als Ringtexturen
export function initRing(renderer, res, WIN, SW) {
  const an = renderer.capabilities.getMaxAnisotropy(), empty = (t, o) => { Object.assign(t, o); t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); return t; };
  U.tiles.value = empty(new T.DataArrayTexture(null, res, res, N * N), { format: T.RGBAFormat, type: T.UnsignedByteType, colorSpace: T.SRGBColorSpace, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: Math.min(8, an) });
  U.hmap.value = empty(new T.DataTexture(null, WIN, WIN, T.RedFormat, T.FloatType), { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const o = { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping };
  U.nmap.value = empty(new T.DataTexture(null, WIN, WIN), { ...o, anisotropy: Math.min(4, an) }); U.surf.value = empty(new T.DataTexture(null, SW, SW), { ...o, anisotropy: Math.min(8, an) });
  const gl = renderer.getContext(); for (const [t, l] of [[U.nmap.value, 8], [U.surf.value, 7]]) { renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, l); }
}
const unpackGL = gl => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); };
export function putRing(renderer, tex, x, y, n, levels, float) {
  const gl = renderer.getContext(); renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(tex).__webglTexture); unpackGL(gl);
  levels.forEach((d, l) => gl.texSubImage2D(gl.TEXTURE_2D, l, x >> l, y >> l, n >> l, n >> l, float ? gl.RED : gl.RGBA, float ? gl.FLOAT : gl.UNSIGNED_BYTE, d));
}
export function putImg(renderer, tex, x, y, w, h, im) { const gl = renderer.getContext(); renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(tex).__webglTexture); unpackGL(gl); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, im); }
export function putTile(renderer, k, res, im) { const gl = renderer.getContext(); renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(U.tiles.value).__webglTexture); unpackGL(gl); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, res, res, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); }
export function mipTiles(renderer) { const gl = renderer.getContext(); renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(U.tiles.value).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
// Bildstapel und Höhen der Blöcke entlang der Strecke
export function initFern(renderer, res, n) {
  const leer = (t, o) => { Object.assign(t, o); t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); return t; };
  U.fern.value = leer(new T.DataArrayTexture(null, res, res, n), { format: T.RGBAFormat, type: T.UnsignedByteType, colorSpace: T.SRGBColorSpace, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: 4 });
  U.fernH.value = leer(new T.DataArrayTexture(null, 129, 129, n), { format: T.RedFormat, type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const b = U.blk.value = new T.DataTexture(new Float32Array(256), 8, 8, T.RGBAFormat, T.FloatType); b.needsUpdate = true;
}
export function putFern(renderer, l, ims, h) { // ims = Bild in allen Verkleinerungsstufen
  const gl = renderer.getContext(), auf = t => { renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(t).__webglTexture); unpackGL(gl); };
  auf(U.fernH.value); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, l, 129, 129, 1, gl.RED, gl.FLOAT, h); auf(U.fern.value); ims.forEach((m, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, i, 0, 0, l, m.width, m.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, m)); renderer.state.unbindTexture?.();
}
export async function tex(url, srgb = true, rep = false) {
  const r = await holen(url), im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), t = new T.Texture(im); t.flipY = false; if (srgb) t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// HDR-Ziel, Bloom, Tonemapping, Farbkorrektur
export class Post {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.tri = new T.Mesh(new T.PlaneGeometry(2, 2)); this.tri.frustumCulled = false; this.samples = 4;
    const V = `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`, m = (f, u) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: `varying vec2 vUv;` + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.down = m(`uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=min(texture2D(t,vUv+vec2(i,j)*p).rgb,vec3(14.));c/=9.;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*mix(1.,smoothstep(1.0,2.6,l),k),1.);}`, { t: { value: null }, p: { value: new T.Vector2() }, k: { value: 0 } });
    this.blur = m(`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,vUv).rgb*.227;float w[4];w[0]=.195;w[1]=.122;w[2]=.054;w[3]=.016;for(int i=0;i<4;i++){vec2 o=p*(float(i)+1.);c+=(texture2D(t,vUv+o).rgb+texture2D(t,vUv-o).rgb)*w[i];}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, p: { value: new T.Vector2() } });
    this.fin = m(`uniform sampler2D t,b1,b2;uniform vec2 p;uniform float sp,time,fade,ex;uniform vec4 look;
      vec3 agx(vec3 c){const mat3 a=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
       c=a*c;c=clamp(log2(max(c,1e-6)),-12.47393,4.026069);c=(c+12.47393)/16.5;vec3 x=c*c,x4=x*x;c=15.5*x4*x-40.14*x4*c+31.96*x4-6.868*x*c+.4298*x+.1191*c-.00232;
       float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.20))*1.06;l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.24;
       const mat3 q=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return clamp(q*c,0.,1.);}
      void main(){vec2 d=vUv-.5;float r=dot(d,d);vec3 c=texture2D(t,vUv).rgb;
       vec3 n=(texture2D(t,vUv+vec2(p.x,0.)).rgb+texture2D(t,vUv-vec2(p.x,0.)).rgb+texture2D(t,vUv+vec2(0.,p.y)).rgb+texture2D(t,vUv-vec2(0.,p.y)).rgb)*.25;c=max(c+clamp(c-n,-.25,.25)*.45,0.);
       if(sp>.01){vec3 s=c;for(int i=1;i<6;i++)s+=texture2D(t,vUv-d*float(i)*.012*sp).rgb;c=mix(c,s/6.,smoothstep(.06,.4,r)*.85);}
       c+=texture2D(b1,vUv).rgb*.10+texture2D(b2,vUv).rgb*.09; c*=ex; c=agx(c); c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,look.x);c=(c-.46)*look.y+.46;c*=vec3(1.+look.z,1.+look.z*.25,1.-look.z*1.4);c*=1.-r*look.w; c=clamp(c,0.,1.); c*=1.-r*.28; c+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.011; gl_FragColor=vec4(c*(1.-fade),1.);}`,
      { t: { value: null }, b1: { value: null }, b2: { value: null }, p: { value: new T.Vector2() }, sp: { value: 0 }, time: U.time, fade: { value: 0 }, ex: { value: 1.22 }, look: { value: new T.Vector4(1, 1, 0, 0) } });
  }
  size(w, h) {
    for (const k of ['a', 'b', 'c', 'd', 'e', 'f']) this[k]?.dispose(); const o = { type: T.HalfFloatType, depthBuffer: false }, q = (d) => new T.WebGLRenderTarget(Math.max(1, w / d | 0), Math.max(1, h / d | 0), o);
    this.a = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: this.samples }); this.b = q(4); this.c = q(4); this.d = q(16); this.e = q(16);
  }
  pass(m, dst, s) { this.tri.material = m; for (const k in s) { const u = m.uniforms[k]; if (u.value?.copy && s[k].isVector2) u.value.copy(s[k]); else u.value = s[k]; } this.r.setRenderTarget(dst); this.r.render(this.tri, this.cam); }
  render(scene, cam, sp, fade) { const o = U.org.value; U.eye.value.copy(cam.position); cam.position.sub(o); cam.updateMatrixWorld(); this.vor?.(cam); this.bild(scene, cam, sp, fade); cam.position.add(o); cam.updateMatrixWorld(); }
  bild(scene, cam, sp, fade) {
    const v = (x, y) => new T.Vector2(x, y), { a, b, c, d, e } = this; this.r.setRenderTarget(a); this.r.render(scene, cam); const ar = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
    if (this.lite) { this.pass(this.fin, null, { t: a.texture, b1: this.blk ||= (() => { const t = new T.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; })(), b2: this.blk, p: v(1 / a.width, 1 / a.height), sp, fade }); this.r.shadowMap.autoUpdate = ar; return; }
    this.pass(this.down, b, { t: a.texture, p: v(1.3 / a.width, 1.3 / a.height), k: 1 }); this.pass(this.blur, c, { t: b.texture, p: v(1.3 / b.width, 0) }); this.pass(this.blur, b, { t: c.texture, p: v(0, 1.3 / b.height) });
    this.pass(this.down, d, { t: b.texture, p: v(1.3 / b.width, 1.3 / b.height), k: 0 }); this.pass(this.blur, e, { t: d.texture, p: v(1.3 / d.width, 0) }); this.pass(this.blur, d, { t: e.texture, p: v(0, 1.3 / d.height) });
    this.pass(this.fin, null, { t: a.texture, b1: b.texture, b2: d.texture, p: v(1 / a.width, 1 / a.height), sp, fade }); this.r.shadowMap.autoUpdate = ar;
  }
}
