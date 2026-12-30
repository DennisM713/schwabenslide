// Jahreszeiten: Farben für Wiesen, Wald, Laub und Reben; der Schnee selbst kommt aus gfx.js und wetter.js
import { LICHT } from './gfx.js';
export const JAHR = { auto: 'Nach Datum', fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter' };
const NR = { sommer: 0, fruehling: 1, herbst: 2, winter: 3 };
// Sonnenbahn: Deklination in Grad
export const DEK = { sommer: 18, fruehling: 13, herbst: 3, winter: -7 };
export const jetzt = w => w !== 'auto' ? w : ['winter', 'winter', 'fruehling', 'fruehling', 'fruehling', 'sommer', 'sommer', 'sommer', 'herbst', 'herbst', 'herbst', 'winter'][new Date().getMonth()];
export const setzeJahr = z => { const n = NR[z]; LICHT.uJahr.value.set(n === 1 ? 1 : 0, n === 2 ? 1 : 0, n === 3 ? 1 : 0, 0); };
// Ferne Landschaft: dunkles Grün im Luftbild ist Wald. J = uJahr (Frühling, Herbst, Winter)
export const FERNJAHR = /* glsl */`
float jh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
float jn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(jh(i),jh(i+vec2(1,0)),f.x),mix(jh(i+vec2(0,1)),jh(i+vec2(1,1)),f.x),f.y);}
vec3 jLaub(float t){ return t<.5?mix(vec3(.30,.33,.07),vec3(.80,.50,.07),t*2.):mix(vec3(.80,.50,.07),vec3(.62,.19,.05),t*2.-1.); }
vec3 fernJahr(vec3 c,vec3 o,float gr,vec2 xz,vec4 J){ if(J.x+J.y+J.z<.01) return c; float L=dot(c,vec3(.3,.59,.11)), w=gr*smoothstep(.125,.075,dot(o,vec3(.3,.59,.11))), t=clamp(jn(xz*.06)*.65+jn(xz*.013+9.)*.55-.08,0.,1.);
 c=mix(c,L*vec3(1.22,1.02,.42),J.y*gr*(1.-w)*.40); c=mix(c,jLaub(t)*L*2.5,J.y*w*smoothstep(.12,.30,t)*.85);
 c=mix(c,L*vec3(1.12,1.0,.70),J.z*gr*(1.-w)*.60); c=mix(c,L*vec3(1.45,1.22,1.02),J.z*w*smoothstep(.2,.45,t)*.85);
 c*=mix(vec3(1.),vec3(1.02,1.16,.72),J.x*gr*.6); return c; }`;
// Laub im Material: jr = Zufall je Baum, art 0 Laubbaum, 1 Nadelbaum, 2 niedriger Baum, 3 Rebe
export const LAUB = art => /* glsl */`
 if(uJahr.x+uJahr.y>.01){ float jl=smoothstep(.004,.022,sampledDiffuseColor.g-sampledDiffuseColor.r), ja=${art}, jL=dot(diffuseColor.rgb,vec3(.3,.59,.11)); vec3 jc=diffuseColor.rgb;
  if(ja>2.5){ vec3 q=vJ<.42?mix(vec3(.92,.62,.06),vec3(.80,.70,.12),fract(vJ*17.)):vJ<.68?mix(vec3(.80,.24,.04),vec3(.62,.10,.04),fract(vJ*23.)):vJ<.86?vec3(.78,.44,.07):vec3(.42,.46,.09); jc=mix(jc,q*jL*2.5,uJahr.y*.92); jc*=mix(vec3(1.),vec3(1.25,1.28,.62),uJahr.x); }
  else if(ja<.5||ja>1.5){ vec3 q=vJ<.16?vec3(.36,.42,.10):vJ<.50?vec3(.86,.58,.06):vJ<.78?vec3(.84,.38,.05):vec3(.62,.15,.04); jc=mix(jc,q*jL*2.5,uJahr.y*(vJ<.16?.5:.92)); float jb=step(ja>1.5?.45:.88,vJ); jc=mix(jc*mix(vec3(1.),vec3(1.22,1.26,.62),uJahr.x),(vJ>.75?vec3(1.,.66,.74):vec3(1.,.96,.93))*(.20+jL*3.6),uJahr.x*jb*.88); }
  diffuseColor.rgb=mix(diffuseColor.rgb,jc,jl); }`;
