/* Armour, frame, muscle, cameras, and the motion they share. One body-wide deformation moves every part, so nothing comes loose. */
import * as THREE from '../../vendor/three.module.min.js';
const u = (value) => ({ value });
export const U = {
  uT: u(0),
  uF: u(new THREE.Vector2()),
  uCurl: u(0),
  uBreath: u(0),
  uBeat: u(0),
  uRouse: u(0),
  uOpen: u(0),
  uTouch: u(new THREE.Vector4(0, 0, 0, 0)),
  uShock: u(new THREE.Vector4(0, 0, 0, 99)),
  uGaze: u(new THREE.Vector3(0, 0, 12)),
  uBlink: u(0),
  tA: u(null),
  tB: u(null),
  tC: u(null),
};
const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1+3.)*.3+n3(p*4.3+7.)*.15;}`;
/* breath swells the trunk; limbs sway in a slow wave and curl on a true circular bend */
const BODY = `float servo(float x){float k=x/6.2832,f=fract(k);return smoothstep(.10,.22,f)-smoothstep(.60,.72,f);}
uniform float uT,uCurl,uBreath,uRouse,uOpen;uniform vec4 uTouch,uShock;
float bendK(vec3 p){return uCurl*(.30+.05*sin(p.y*.9))+(.016+.02*uRouse)*sin(uT*(.7+.5*uRouse)+p.y*.8)-.035*uRouse;}
float bendA(vec3 p){return bendK(p)*max(0.,abs(p.x)-1.15);}
float trunk(vec3 p){return smoothstep(4.2,1.6,p.y)*smoothstep(-4.6,-1.6,p.y)*smoothstep(2.3,.7,abs(p.x));}
vec3 breathe(vec3 p){float b=uBreath*trunk(p);p.z*=1.+.075*b;p.x*=1.+.03*b;return p;}
vec3 bodyP(vec3 p){p=breathe(p);float x=abs(p.x),s=max(0.,x-1.15),g=sign(p.x);p.y+=(.030+.03*uRouse)*sin(uT*(.6+.4*uRouse)-s*.95+p.y*.55)*s*s*.42+uRouse*.05*s*p.y*.12;float w=max(0.,-p.y-3.6);p.z+=.012*sin(uT*.8-w*.7)*w*w;p.x+=.010*sin(uT*.55-w*.6)*w*w;if(s<=0.)return p;float k=bendK(p),a=k*s,q=abs(k)<.0005?s:sin(a)/k,v=abs(k)<.0005?0.:(1.-cos(a))/k;return vec3(g*(1.15+q-p.z*sin(a)),p.y,v+p.z*cos(a));}
vec3 turnY(vec3 n,float a){float c=cos(a),s=sin(a);return vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);}
vec3 rodr(vec3 v,vec3 k,float a){float c=cos(a);return v*c+cross(k,v)*sin(a)+k*dot(k,v)*(1.-c);}
float shock(vec3 p){float d=distance(p,uShock.xyz)-uShock.w*7.;return exp(-d*d*1.6)*exp(-uShock.w*1.1);}`;
/* a plate: hinge flare, then lift, then the chest doors */
const PLATE = `attribute vec3 aPiv,aAx;attribute vec4 aPl;attribute float aEd;attribute vec2 aLo;varying vec2 vLo;varying float vEd,vTh;varying vec3 vAx,vPl;
float door(){float d=clamp(uOpen*1.5-.5*aPl.x,0.,1.);d=d*d*(3.-2.*d);return aPl.z*d*1.5;}
float flare(){float t=exp(-dot(aPiv-uTouch.xyz,aPiv-uTouch.xyz)*.75)*uTouch.w,b=servo(uT*(1.+1.3*uRouse)-aPl.y*.95+aPl.x*1.2),tw=smoothstep(.93,.96,sin(uT*.6+aPl.x*61.));return aPl.w*(.012+.075*b+uRouse*(.24+.16*b)+1.05*t+.10*tw+.65*shock(aPiv)+uOpen*.16);}
vec3 plateP(vec3 p){float a=flare();p=aPiv+rodr(p-aPiv,aAx,a);float e=door();if(e>0.){float g=sign(aPiv.x);vec3 c=vec3(g*1.78,0.,.12);p=c+turnY(p-c,-e*g);p.x+=g*.25*e;}return p;}`;
const FRAG = `#include <common>\nvarying float vAo,vA;varying vec3 vP,vO;uniform float uT,uBeat,uRouse,uOpen;uniform vec2 uF;\n${NOISE}\nvec3 rodr(vec3 v,vec3 k,float a){float c=cos(a);return v*c+cross(k,v)*sin(a)+k*dot(k,v)*(1.-c);}`;
function wear(m, key, { plate = false, muscle = false, rotor = false, color = '', normal = '', glow = '' }) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${BODY}\nvarying float vAo,vA;varying vec3 vP,vO;${plate ? PLATE + 'varying vec2 vU;' : 'attribute float ao;'}${rotor ? 'attribute vec4 aC;float spinA(){float k=uT*(.35+.5*uRouse)+aC.w,f=fract(k);return (aC.w>3.?-1.:1.)*(aC.x<0.?-1.:1.)*1.0472*(floor(k)+smoothstep(.55,.95,f))+uOpen*2.;}' : ''}${muscle ? 'attribute vec2 uvf;attribute vec4 aMu;varying vec2 vF;varying vec4 vM;' : ''}`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        plate
          ? 'vec3 objectNormal=turnY(rodr(normal,aAx,flare()),bendA(position)*sign(position.x)-door()*sign(aPiv.x));'
          : `vec3 objectNormal=normal;${rotor ? 'float rb=spinA();objectNormal.xy=mat2(cos(rb),sin(rb),-sin(rb),cos(rb))*objectNormal.xy;' : ''}objectNormal=turnY(objectNormal,bendA(position)*sign(position.x));`,
      )
      .replace(
        '#include <begin_vertex>',
        `vP=position;vO=normal;vA=bendA(position)*sign(position.x);${plate ? 'vAo=1.;vU=uv;vEd=aEd;vLo=aLo;vAx=aAx;vTh=flare();vPl=vec3(aPl.x,aPl.y,aPl.z);vA-=door()*sign(aPiv.x);vec3 transformed=bodyP(plateP(position));' : 'vAo=ao;vec3 q=position;'}${rotor ? 'float ra=spinA();q.xy=aC.xy+mat2(cos(ra),sin(ra),-sin(ra),cos(ra))*(q.xy-aC.xy);' : ''}${muscle ? 'vF=uvf;vM=aMu;float ct=.5+.5*sin(uT*(.9+1.6*uRouse)+aMu.y);float tt=exp(-dot(q-uTouch.xyz,q-uTouch.xyz)*.9)*uTouch.w;q+=normal*aMu.x*(.10+(.10+.22*uRouse)*ct+.4*tt+.35*shock(q));float cm=smoothstep(2.6,.9,q.y)*smoothstep(-2.4,-.6,q.y)*smoothstep(-.1,.35,q.z)*smoothstep(1.9,.2,abs(q.x))*step(.05,aMu.z);q.x+=sign(position.x)*uOpen*cm*.85;' : ''}${plate ? '' : 'vec3 transformed=bodyP(q);'}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        FRAG +
          (plate
            ? '\nuniform mat3 normalMatrix;uniform sampler2D tA,tB,tC;varying vec2 vU,vLo;varying float vEd,vTh;varying vec3 vAx,vPl;'
            : '') +
          (muscle ? '\nvarying vec2 vF;varying vec4 vM;' : ''),
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;')
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=metalness,aoB=vAo;vec3 em=vec3(0.);${color}`)
      .replace('#include <normal_fragment_maps>', normal)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em;')
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.indirectDiffuse*=aoB;reflectedLight.directDiffuse*=mix(.45,1.,aoB);reflectedLight.indirectSpecular*=mix(aoB*aoB,1.,.1);',
      );
  };
  m.customProgramCacheKey = () => key;
  return m;
}
const phys = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.5, metalness: 0, ...o });
/* uF.x = clay, uF.y = relic */
const PLATEC = `vec4 mA=texture2D(tA,vU),mB=texture2D(tB,vU),mC=texture2D(tC,vU);float bolt=step(50.,vEd),inn=step(vEd,-.01),mott=fb(vP*2.3+vPl.x*9.),fine=n3(vP*31.),wide=smoothstep(14.,22.,mB.a*48.);
float hol=mix(mB.b,1.,.45),lip=smoothstep(4.2,2.6,vEd)*(1.-inn),chan=smoothstep(6.3,7.,vEd)*smoothstep(11.4,10.7,vEd)*(1.-bolt),aa=fwidth(vLo.x)+fwidth(vLo.y);
float line=smoothstep(.55+aa*.6,.1,abs(vLo.x-9.*(vPl.x-.2)))*step(13.,vEd)*(1.-bolt)*.8;line=max(line,smoothstep(.55+aa*.6,.1,abs(vLo.y+7.))*step(13.,vEd)*step(.55,vPl.x)*(1.-bolt)*.8);
float wearA=fb(vP*7.+4.)*.6+n3(vP*47.)*.28,chip=smoothstep(.655,.68,wearA+smoothstep(2.6,.6,abs(vEd-3.4))*.24*n3(vP*5.)-.03)*(1.-inn),grime=smoothstep(.45,.85,fb(vP*vec3(5.,1.1,5.)+3.));
// paint: most plates pale, some graphite, a few signal orange
float kd=fract(vPl.x*17.31),gr=step(.70,kd)*(1.-step(.955,kd)),sig=step(.955,kd);vec3 c=mix(vec3(.62,.61,.58),vec3(.055,.058,.063),gr);c=mix(c,vec3(.62,.15,.025),sig);c*=.90+.16*mott;c=mix(c,c*vec3(.50,.43,.36),grime*.55);
// stencils: a row of coded blocks, and a hazard bar on some
vec2 q=vLo-vec2(-2.,4.);float st=step(.62,fract(vPl.x*7.7))*step(12.,vEd)*(1.-bolt)*smoothstep(.9,.35,aa);float code=step(abs(q.y),1.5)*step(abs(q.x),8.)*step(.42,h3(vec3(floor(q.x*1.25),floor(vPl.x*99.),3.)));vec2 hz=vLo-vec2(8.,-3.);float haz=step(.86,fract(vPl.x*5.3))*step(abs(hz.x),2.2)*step(abs(hz.y),10.);c=mix(c,mix(vec3(.05),vec3(.55),gr),code*st*.85);c=mix(c,mix(vec3(.60,.17,.02),vec3(.03),step(.5,fract((hz.x+hz.y)*.22))),haz*st);
vec3 metal=mix(vec3(.30,.29,.28),vec3(.46,.45,.43),fine);c=mix(c,metal,chip*.85);c*=1.-.6*line;c*=1.-.45*chan;c=mix(c,metal*.8,bolt);
vec3 cl=vec3(.40)*(.92+.12*mott)*(1.-.45*line)*(1.-.35*chan);
float pane=mA.b*wide*(1.-lip)*(1.-bolt),wire=mA.a*wide*(1.-bolt);vec3 cj=mix(vec3(.02,.20,.15),vec3(.26,.52,.45),smoothstep(.25,.8,fb(vP*1.7+vPl.x*5.)));vec3 r=mix(vec3(.74,.71,.65)*(.9+.15*mott)*(1.-.4*line),cj,pane*(1.-wire));r=mix(r,vec3(.80,.40,.24),max(max(wire,bolt),max(lip*.8,chan*.6)*step(.5,wide)));
diffuseColor.rgb=mix(mix(c,cl,uF.x),r,uF.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.052,.056),inn);
roughnessFactor=mix(mix(.50+.22*(fine-.5)+.2*grime+.06*gr,.72,uF.x),mix(.36,.26,pane),uF.y);roughnessFactor=mix(roughnessFactor,.45,inn);roughnessFactor=mix(roughnessFactor,.34,max(bolt,chip)*(1.-uF.x));metalnessFactor=mix(max(chip*.8,max(bolt,.25*gr))*(1.-uF.x),max(.9*max(wire,bolt),max(.45*pane,.8*lip*wide)),uF.y);metalnessFactor=mix(metalnessFactor,.6,inn);aoB=hol*mix(1.,.6,inn);`;
const PLATEN = `{vec3 o=normalize(vO);float sx=vP.x>0.?-1.:1.;vec2 g=(mC.rg-.5)*4.*uF.y*wide;g*=vec2(sx,-1.);float ws=fwidth(vP.x)+fwidth(vP.y);
vec2 px=dFdx(vP.xy),py=dFdy(vP.xy),de=vec2(dFdx(vEd),dFdy(vEd));float dt=px.x*py.y-px.y*py.x;vec2 ge=abs(dt)>1e-9?vec2(de.x*py.y-de.y*px.y,de.y*px.x-de.x*py.x)/dt/100.:vec2(0.);ge/=max(1.,length(ge));
float cut=(vEd>-.01&&vEd<50.)?1.45*step(vEd,3.4)-1.1*step(6.2,vEd)*step(vEd,7.2)+1.1*step(10.5,vEd)*step(vEd,11.5):0.;g+=ge*cut/.75*(1.-smoothstep(.03,.09,ws));
vec3 q=normalize(o/max(abs(o.z),.35)-vec3(g*.75,0.)*(1.-inn));q=normalize(q+(1.-inn)*(1.-smoothstep(.02,.07,ws))*.05*(vec3(n3(vP*37.),n3(vP*37.+31.),n3(vP*37.+57.))-.5));q=rodr(q,normalize(vAx),vTh);float c=cos(vA),s=sin(vA);normal=normalize(normalMatrix*vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c));if(!gl_FrontFacing)normal=-normal;}`;
const MUSC = `float a=vF.y*6.2832,L=vM.w,fi=n3(vec3(vF.x*L*2.2,sin(a)*7.,cos(a)*7.+vM.z*40.))*.55+n3(vec3(vF.x*L*5.,sin(a)*17.,cos(a)*17.+vM.z*70.))*.45,ten=max(smoothstep(.2,.03,vF.x),smoothstep(.8,.97,vF.x))*step(.05,vM.z);
vec3 c=mix(vec3(.13,.016,.018),vec3(.50,.10,.09),fi);c=mix(c,vec3(.56,.33,.36),smoothstep(.55,.9,vM.z)*.55*fi);c=mix(c,mix(vec3(.50,.36,.31),vec3(.78,.70,.62),fi),ten*.85);if(vM.z<.05)c=mix(vec3(.10,.008,.010),vec3(.32,.03,.03),fi);
vec3 cl=mix(vec3(.12),vec3(.30),fi);diffuseColor.rgb=mix(mix(c,cl,uF.x),mix(c,vec3(dot(c,vec3(.5)))*vec3(1.1,.75,.55),.35),uF.y);roughnessFactor=mix(.30+.3*(1.-fi),.66,uF.x);aoB=.35+.65*smoothstep(.15,.6,fi);
float dist=length(vP-vec3(0.,.15,0.)),pw=fract(uT*(.42+.35*uRouse)-dist*.16),pu=smoothstep(.86,.97,pw)*smoothstep(1.,.97,pw);em=vec3(1.4,.16,.02)*pu*(1.-smoothstep(.2,.5,fi))*(.35+.65*uRouse)*(1.-.6*uF.x)*exp(-dist*.13);`;
export const mat = {
  plate: wear(phys({ clearcoat: 0.08, clearcoatRoughness: 0.5, side: THREE.DoubleSide }), 'plate', {
    plate: true,
    color: PLATEC,
    normal: PLATEN,
  }),
  muscle: wear(phys({ clearcoat: 0.9, clearcoatRoughness: 0.25 }), 'muscle', { muscle: true, color: MUSC }),
  bone: wear(phys({ clearcoat: 0.2, clearcoatRoughness: 0.4 }), 'bone', {
    color:
      'float mott=fb(vP*3.),f=n3(vP*33.),chip=smoothstep(.70,.72,fb(vP*8.)*.65+f*.3);vec3 c=mix(vec3(.50,.49,.46),vec3(.62,.60,.57),mott);c=mix(c,vec3(.32),chip);diffuseColor.rgb=mix(c,vec3(.38),uF.x);roughnessFactor=.46+.15*(f-.5);metalnessFactor=chip*.7*(1.-uF.x);',
  }),
  frame: wear(new THREE.MeshStandardMaterial({ color: '#2b2d30', roughness: 0.46, metalness: 0.75 }), 'frame', {
    color:
      'float f=n3(vP*36.),g=fb(vP*3.);diffuseColor.rgb*=.7+.6*g;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.40,.37),smoothstep(.70,.74,g*.7+f*.3)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20),uF.x);metalnessFactor*=1.-.7*uF.x;',
  }),
  steel: wear(new THREE.MeshStandardMaterial({ color: '#77797c', roughness: 0.34, metalness: 1 }), 'steel', {
    color:
      'diffuseColor.rgb*=.7+.5*n3(vec3(vP.x*6.,vP.y*90.,vP.z*6.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.30,.18),uF.y*.6);metalnessFactor*=1.-.7*uF.x;',
  }),
  chrome: wear(new THREE.MeshStandardMaterial({ color: '#d5d6d6', roughness: 0.12, metalness: 1 }), 'chrome', {
    color:
      'roughnessFactor=mix(roughnessFactor,.6,uF.x);metalnessFactor*=1.-.7*uF.x;diffuseColor.rgb*=mix(1.,.5,uF.x);',
  }),
  rotor: wear(new THREE.MeshStandardMaterial({ color: '#a7a8a8', roughness: 0.3, metalness: 1 }), 'rotor', {
    rotor: true,
    color:
      'diffuseColor.rgb*=.75+.4*n3(vP*40.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.36,.2),uF.y*.6);metalnessFactor*=1.-.7*uF.x;',
  }),
  hose: wear(phys({ color: '#101011', roughness: 0.5, clearcoat: 0.4 }), 'hose', {
    color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16),uF.x);',
  }),
};
const LIT = `vec3 key=normalize(vec3(-.45,.72,.53));`;
export const heart = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: `${BODY}uniform float uBeat;attribute float ao;varying float vAo;varying vec3 vP,vN,vV;void main(){vP=position;vAo=ao;float b=uBeat*(.6+.4*smoothstep(-.6,.6,position.y));vec3 p=position*(1.+vec3(.10,.05,.10)*b)+vec3(0.,.15,.02);vec4 q=modelViewMatrix*vec4(bodyP(p),1.);vN=normalize(normalMatrix*normal);vV=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,
  fragmentShader: `varying float vAo;varying vec3 vP,vN,vV;uniform float uT,uBeat;uniform vec2 uF;${NOISE}void main(){${LIT}vec3 n=normalize(vN),v=normalize(vV);float f=fb(vP*3.2+vec3(0.,-uT*.08,0.)),ve=1.-smoothstep(.0,.075,abs(fb(vP*3.1+9.)-.5)),r=clamp(dot(n,v),0.,1.);vec3 c=mix(vec3(.22,.010,.008),vec3(1.5,.20,.03),smoothstep(.35,.75,f)*(.35+.65*uBeat));c+=vec3(2.6,.75,.14)*ve*(.25+.9*uBeat);c*=(.4+.7*r)*mix(.45,1.,vAo);float s=pow(clamp(dot(reflect(-v,n),key),0.,1.),50.);gl_FragColor=vec4(c+s*.8,1.);}`,
});
export const eye = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: `${BODY}attribute vec4 aC;varying vec3 vL,vC,vN,vV;varying float vI;void main(){vec3 c=aC.xyz;vI=floor(aC.w)+(c.x<0.?.5:0.);vL=normalize(position-c);vC=c;vec4 q=modelViewMatrix*vec4(bodyP(position),1.);float a=bendA(position)*sign(position.x);vN=normalize(normalMatrix*turnY(vL,a));vV=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,
  fragmentShader: `varying vec3 vL,vC,vN,vV;varying float vI;uniform float uT,uRouse,uBlink;uniform vec3 uGaze;uniform vec2 uF;${NOISE}
void main(){${LIT}vec3 l=normalize(vL),n=normalize(vN),v=normalize(vV);vec3 g=normalize(normalize(uGaze-vC)*.62+vec3(0.,0.,.85));vec3 ux=normalize(cross(vec3(0.,1.,0.),g)),uy=cross(g,ux);vec2 e=vec2(dot(l,ux),dot(l,uy));float r=length(e),fr=step(0.,dot(l,g)),a=atan(e.y,e.x);
float ap=mix(.20,.34,uRouse),ph=fract(uT*.13+vI*.37),bl=max(smoothstep(.965,.98,ph)*smoothstep(1.,.985,ph),uBlink);ap*=1.-.97*bl;
float seg=mod(a+r*1.9+uT*.05,1.0472)-.5236,hex=r*cos(seg)/cos(.5236),blade=smoothstep(.03,.0,abs(abs(seg)-.5236)*r),hole=smoothstep(ap+.015,ap-.015,hex)*fr;
vec3 c=vec3(.012,.013,.015);c=mix(c,mix(vec3(.10,.10,.105),vec3(.02),blade),smoothstep(.60,.585,r)*fr);c=mix(c,vec3(.9,.16,.02)*(.25+1.3*smoothstep(ap,0.,r))*(1.2+1.4*uRouse)+vec3(1.6,.9,.45)*smoothstep(.09,.03,r),hole);
c+=vec3(1.5,.30,.03)*smoothstep(.022,.006,abs(r-.66))*fr*(.6+.6*uRouse);float tk=step(.5,fract(a*5.7296))*smoothstep(.02,.005,abs(r-.76));c+=vec3(.20)*tk*fr;c+=vec3(.03,.03,.045)*pow(1.-clamp(dot(n,v),0.,1.),2.)*2.;float ld=0.;
vec3 h=reflect(-v,n);c+=smoothstep(.93,.97,dot(h,key))*1.2*(1.-.75*ld);gl_FragColor=vec4(c,1.);}`,
});
const shadow = (plate) => {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${BODY}${plate ? PLATE : ''}`)
      .replace('#include <begin_vertex>', `vec3 transformed=bodyP(${plate ? 'plateP(position)' : 'position'});`);
  };
  m.customProgramCacheKey = () => 'd' + plate;
  return m;
};
export const depthPlate = shadow(true),
  depthBody = shadow(false);
