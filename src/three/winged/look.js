/* Surfaces. One shader wears four finishes, mixed by uF: x bone, y armour, z copper and jade; what is left over is the blend of all three. */
import * as THREE from '../../vendor/three.module.min.js';
export const U = {
  uT: { value: 0 },
  uF: { value: new THREE.Vector3() },
  uFold: { value: 0 },
  uLive: { value: 1 },
  tA: { value: null },
  tB: { value: null },
  tC: { value: null },
  uTx: { value: new THREE.Vector2(1, 1) },
};
const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1+3.)*.3+n3(p*4.3+7.)*.15;}`;
/* The limbs curl round the body: a true circular bend, so nothing stretches. */
const BEND = `uniform float uFold,uT;
float bendK(vec3 p){return uFold*(.31+.04*sin(p.y*.9))+.007*sin(uT*.8+p.y*.55);}
float bendA(vec3 p){return bendK(p)*max(0.,abs(p.x)-1.15);}
vec3 bendP(vec3 p){float k=bendK(p),s=max(0.,abs(p.x)-1.15),a=k*s,g=sign(p.x);if(s<=0.)return p;float q=abs(k)<.0005?s:sin(a)/k,w=abs(k)<.0005?0.:(1.-cos(a))/k;return vec3(g*(1.15+q-p.z*sin(a)),p.y,w+p.z*cos(a));}
vec3 bendN(vec3 n,vec3 p){float a=bendA(p)*sign(p.x),c=cos(a),s=sin(a);return vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);}`;
const vert = (s, shell) => {
  s.vertexShader = s.vertexShader
    .replace(
      '#include <common>',
      `#include <common>\n${BEND}\nattribute float ao;varying float vAo,vA;varying vec3 vP,vO;${shell ? 'varying vec2 vU;' : ''}`,
    )
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=bendN(normal,position);')
    .replace(
      '#include <begin_vertex>',
      `vec3 transformed=bendP(position);vAo=ao;vP=position;vO=normal;vA=bendA(position)*sign(position.x);${shell ? 'vU=uv;' : ''}`,
    );
};
const PRE = `float ndv=0.;vec3 irid(float t){return .5+.5*cos(6.2832*(t+vec3(.12,.40,.56)));}`;
const FIN = (shell) => `
vec3 Vd=normalize(vViewPosition);vec3 Ng=normalize(vNormal);if(!gl_FrontFacing)Ng=-Ng;ndv=clamp(dot(Ng,Vd),0.,1.);
float blend=1.-uF.x-uF.y-uF.z,mott=fb(vP*3.1),fine=n3(vP*24.),tip=smoothstep(1.6,6.2,length(vP.xy*vec2(1.,.72)));
${shell ? 'float pane=mA.b*vAo,wire=mA.a*vAo,id=mB.r,edge=mB.g*32.,wide=smoothstep(15.,23.,mB.a*48.+7.*smoothstep(1.4,3.2,abs(vP.x))-3.),hol=mix(.42,mB.b,vAo);' : 'float pane=0.,wire=0.,id=.5,edge=9.,wide=0.,hol=vAo;'}
float rimw=smoothstep(4.2,1.2,edge)*${shell ? '1.' : '0.'},dirt=smoothstep(.9,.4,hol);
// bone
vec3 cB=mix(vec3(.70,.655,.59),vec3(.80,.775,.735),mott);cB*=1.-.12*smoothstep(.012,0.,abs(n3(vP*5.+3.)-.5))*step(.45,mott);cB*=1.-.14*smoothstep(.76,.92,n3(vP*62.));cB=mix(cB,cB*vec3(.52,.40,.31),dirt*.85);float rB=.42+.2*(fine-.5)+.2*dirt;
// verdigris copper, jade enamel
float ver=smoothstep(.40,.70,fb(vP*2.3+5.)+dirt*.35-rimw*.3);vec3 cC=mix(vec3(.80,.40,.24),vec3(.62,.34,.24),fine),cV=mix(vec3(.10,.30,.25),vec3(.30,.52,.45),mott);
vec3 cJ=mix(vec3(.03,.25,.19),vec3(.42,.66,.62),smoothstep(.25,.8,fb(vP*1.7+id*3.)));cJ=mix(cJ,irid(ndv*.55+id*.18+mott*.35)*vec3(.55,.85,.74)+.05,.4);cJ*=.62+.5*fine*.5+.2*id;
// painted armour, chipped to steel
float chip=smoothstep(.60,.645,fb(vP*9.+1.)*.72+n3(vP*38.)*.24+rimw*.13*n3(vP*5.)+wire*.04),grime=smoothstep(.35,.8,fb(vP*vec3(2.4,1.1,2.4)));vec3 cA=mix(vec3(.62,.60,.56),vec3(.42,.38,.32),grime*.8);cA*=.84+.3*fine;cA*=1.-.5*dirt;cA=mix(cA,vec3(.17,.15,.135),chip);cA=mix(cA,vec3(.035),wire*.92);cA=mix(cA,mix(vec3(.66,.17,.03),cA,chip*.8),step(.955,id)*pane*wide*(1.-wire));
vec3 kB=mix(cB,cB*.9,pane),kC=mix(mix(cC,cV,ver*.8),cJ,pane);kC=mix(kC,cC,wire);
float pw=pane*wide,gild=max(wire*wide,smoothstep(.62,.8,tip+.25*(mott-.5))*.85);vec3 kM=mix(cB*(1.-.38*wire*(1.-wide)),cJ,pw*(1.-wire));kM=mix(kM,cC,gild*(1.-pw*(1.-wire)));
diffuseColor.rgb=kM*blend+kB*uF.x+cA*uF.y+kC*uF.z;
float mM=mix(pw*.45,.95,gild),mC=mix(mix(.95,.35,ver),.55,pane);mC=mix(mC,1.,wire);
metalnessFactor=mM*blend+mC*uF.z+chip*.75*uF.y;
float rM=mix(mix(rB,.26,pw),.33,gild),rC=mix(mix(.34,.7,ver),.24,pane);
roughnessFactor=clamp(rM*blend+rB*uF.x+mix(.72,.42,chip)*uF.y+rC*uF.z+(fine-.5)*.12,.12,1.);float aoB=hol;`;
const wrap = (m, shell, key) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    vert(s, shell);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying float vAo,vA;varying vec3 vP,vO;uniform float uT,uLive;uniform vec3 uF;${shell ? 'uniform mat3 normalMatrix;uniform sampler2D tA,tB,tC;varying vec2 vU;' : ''}\n${NOISE}\n${PRE}`,
      )
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;`)
      .replace(
        '#include <metalnessmap_fragment>',
        `float metalnessFactor=metalness;${shell ? 'vec4 mA=texture2D(tA,vU),mB=texture2D(tB,vU),mC4=texture2D(tC,vU);' : ''}${key === 'hide' || key === 'bone' ? FIN(shell) : 'float aoB=vAo;'}${key === 'steel' ? 'float br=n3(vec3(vP.x*6.,vP.y*90.,vP.z*6.));diffuseColor.rgb*=.7+.5*br;roughnessFactor+=.2*(br-.5);' : ''}${key === 'copper' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.28),clamp(uF.x+uF.y,0.,1.));diffuseColor.rgb*=.7+.5*n3(vP*14.);' : ''}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        shell
          ? `{vec3 o=normalize(vO);float sx=vP.x>0.?-1.:1.;vec2 g=(mA.rg-.5)*4.+(mC4.rg-.5)*4.*mix(1.,-.8,uF.y);g*=vec2(1.,-1.)*vec2(sx,1.);vec3 q=normalize(o/max(abs(o.z),.35)-vec3(g*.75*vAo,0.));float e=.10*(1.-pane);q=normalize(q+e*(vec3(n3(vP*9.),n3(vP*9.+31.),n3(vP*9.+57.))-.5));float c=cos(vA),s=sin(vA);normal=normalize(normalMatrix*vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c));}`
          : '',
      )
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.indirectDiffuse*=aoB;reflectedLight.directDiffuse*=mix(.45,1.,aoB);reflectedLight.indirectSpecular*=mix(aoB*aoB,1.,.1);',
      );
  };
  m.customProgramCacheKey = () => key + shell;
  return m;
};
const phys = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.5, metalness: 0, ...o });
export const mat = {
  hide: wrap(phys({ clearcoat: 0.35, clearcoatRoughness: 0.3 }), true, 'hide'),
  bone: wrap(phys({ clearcoat: 0.3, clearcoatRoughness: 0.32 }), false, 'bone'),
  steel: wrap(new THREE.MeshStandardMaterial({ color: '#9b9da0', roughness: 0.32, metalness: 1 }), false, 'steel'),
  copper: wrap(new THREE.MeshStandardMaterial({ color: '#c8764a', roughness: 0.3, metalness: 1 }), false, 'copper'),
  cable: wrap(phys({ color: '#b5330c', roughness: 0.42, clearcoat: 0.5 }), false, 'cable'),
};
const FIRE = `float f=fb(vP*vec3(2.6,2.2,2.6)+vec3(0.,-uT*.12,uT*.05)),g=fb(vP*6.+f*2.-uT*.1);float hot=smoothstep(.35,.85,f*.6+g*.5);`;
export const core = new THREE.ShaderMaterial({
  uniforms: { uT: U.uT, uLive: U.uLive },
  vertexShader:
    'varying vec3 vP,vN,vV;void main(){vP=position;vec4 q=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
  fragmentShader: `varying vec3 vP,vN,vV;uniform float uT,uLive;${NOISE}void main(){${FIRE}float r=clamp(dot(normalize(vN),normalize(vV)),0.,1.);vec3 c=mix(vec3(.35,.012,.004),vec3(2.6,.42,.05),hot);c+=vec3(3.,1.3,.35)*pow(hot,4.);c*=.45+.75*r;float beat=.8+.2*sin(uT*1.6);c*=mix(.12,1.,uLive)*beat;float s=pow(clamp(dot(reflect(-normalize(vV),normalize(vN)),normalize(vec3(-.4,.7,.6))),0.,1.),60.);gl_FragColor=vec4(c+s*.8,1.);}`,
});
export const glass = new THREE.ShaderMaterial({
  uniforms: { uT: U.uT, uFold: U.uFold, uLive: U.uLive },
  vertexShader: `${BEND}varying vec3 vP,vN,vV;void main(){vP=position;vec4 q=modelViewMatrix*vec4(bendP(position),1.);vN=normalize(normalMatrix*bendN(normal,position));vV=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,
  fragmentShader: `varying vec3 vP,vN,vV;uniform float uT,uLive;${NOISE}void main(){vec3 n=normalize(vN),v=normalize(vV);float r=clamp(dot(n,v),0.,1.),f=fb(vP*9.+uT*.06);float wave=.65+.35*sin(uT*1.6-length(vP.xy)*1.4);vec3 c=mix(vec3(.10,.004,.002),vec3(1.5,.20,.03),smoothstep(.3,.7,f)*r)*mix(.2,1.,uLive*wave);vec3 h=reflect(-v,n);float s=smoothstep(.93,.97,dot(h,normalize(vec3(-.45,.72,.53))));c+=s*1.1+pow(1.-r,3.)*vec3(.22,.16,.14);gl_FragColor=vec4(c,1.);}`,
});
/** Shadows have to bend with the limbs. */
export const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
depth.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { uFold: U.uFold, uT: U.uT });
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\n' + BEND)
    .replace('#include <begin_vertex>', 'vec3 transformed=bendP(position);');
};
