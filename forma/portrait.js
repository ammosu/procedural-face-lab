import * as T from "three";
const R = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  }),
  canvas = R.domElement,
  S = new T.Scene(),
  C = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 50),
  H = new T.Group();
document.body.append(canvas);
S.add(H);
C.position.z = 8;
const { sin, cos, exp, sqrt, abs, pow, max, min, PI } = Math,
  V = T.Vector3,
  clamp = (x, a = 0, b = 1) => max(a, min(b, x)),
  g = (x) => exp(-x * x),
  mix = (a, b, k) => a + (b - a) * k;
let seed = 88;
function scatter(i, salt) {
  let v = (i + salt) | 0;
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b);
  return (v ^ (v >>> 16)) >>> 0;
}
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const pixels = new Uint8Array(512 * 512);
for (let i = 0; i < pixels.length; i++) pixels[i] = rand() * 256;
const tex = new T.DataTexture(pixels, 512, 512, T.RedFormat);
tex.wrapS = tex.wrapT = T.RepeatWrapping;
tex.magFilter = T.LinearFilter;
tex.minFilter = T.LinearMipMapLinearFilter;
tex.generateMipmaps = true;
tex.needsUpdate = true;
// Coefficients are factors relative to the sculpted default.
const P = {
  socket: 1,
  brow: 1,
  bridge: 1,
  tip: 1,
  alar: 1,
  lip: 1,
  crease: 1,
  bag: 1,
  zygo: 1,
  jaw: 1,
  temple: 1,
  chin: 1,
  width: 1,
  eye: 1,
  ridge: 1,
  pores: 1,
  grain: 1,
  blush: 1,
  shine: 1,
  fill: 1,
  key: 1,
  beard: 1,
  wrinkle: 1,
  freckle: 1,
  iris: 1,
  scalp: 1,
  neck: 1,
  lipWidth: 1,
  vermilion: 1,
  browRise: 1,
  arch: 1,
  mandible: 1,
  tipSize: 1,
  wing: 1,
  nostril: 1,
  orbit: 1,
  pad: 1,
  lid: 1,
  eyeTilt: 1,
  ageFold: 1,
  keyY: 1,
  keyX: 1,
  sun: 1,
  stubble: 1,
  red: 1,
  irisSize: 1,
  hairline: 1,
  cheekHue: 1,
  neckShade: 1,
  hairLift: 1,
  hairLength: 1,
  templeFade: 1,
  cartilage: 1,
  earHeight: 1,
  earDepth: 1,
  lobe: 1,
  transmit: 1,
  hollow: 1,
  cheekShape: 1,
  noseForward: 1,
  noseHeight: 1,
  jawAngle: 1,
  chinDepth: 1,
  lipDepth: 1,
  philtrum: 1,
  eyeCorner: 1,
  irisFibers: 1,
  irisShade: 1,
  eyewhite: 1,
  underEye: 1,
  lidFold: 1,
  lipColor: 1,
  micro: 1,
  relief: 1,
  anisotropy: 1,
  capillary: 1,
  glint: 1,
  browDensity: 1,
  flush: 1,
  ...{
    socket: 0.88675,
    brow: 0.66733,
    bridge: 1.29305,
    tip: 0.85306,
    alar: 0.98416,
    lip: 1.32944,
    crease: 1.52716,
    bag: 1.32069,
    zygo: 1.0639,
    jaw: 0.96756,
    temple: 1.00309,
    chin: 1.2747,
    width: 0.93977,
    eye: 1.14453,
    ridge: 0.87828,
    pores: 1.31751,
    grain: 1.07861,
    blush: 0.58059,
    shine: 1.36203,
    fill: 1.01592,
    key: 1.07642,
    beard: 1.40771,
    wrinkle: 0.92419,
    freckle: 0.85725,
    iris: 0.77965,
    scalp: 1.09019,
    neck: 0.98767,
    lipWidth: 0.92141,
    vermilion: 1.03398,
    browRise: 0.94645,
    arch: 0.72322,
    mandible: 0.95277,
    tipSize: 0.84905,
    wing: 1.12086,
    nostril: 1.09173,
    orbit: 0.88259,
    pad: 1.33764,
    lid: 1.2502,
    eyeTilt: 1.00383,
    ageFold: 0.95139,
    keyY: 1.13293,
    keyX: 1.13597,
    sun: 1.58953,
    stubble: 0.25125,
    red: 1.04099,
    irisSize: 1.03078,
    hairline: 1.06873,
    cheekHue: 0.49852,
    neckShade: 0.78733,
    hairLift: 0.77687,
    hairLength: 0.98013,
    templeFade: 1.04307,
    cartilage: 1.25529,
    earHeight: 1.073,
    earDepth: 1.21906,
    lobe: 1.31,
    transmit: 0.49,
    hollow: 0.91356,
    cheekShape: 1.07394,
    noseForward: 1.08464,
    noseHeight: 0.941,
    jawAngle: 0.97799,
    chinDepth: 1.1017,
    lipDepth: 1.10911,
    philtrum: 0.98256,
    eyeCorner: 0.78129,
    irisFibers: 0.73776,
    irisShade: 0.73,
    eyewhite: 0.81054,
    underEye: 1.24,
    lidFold: 1.07399,
    lipColor: 1.02741,
    micro: 1.24927,
    relief: 1.25,
    anisotropy: 1.14396,
    capillary: 0.88113,
    glint: 0.77,
    browDensity: 0.89941,
    flush: 1.0176,
  },
}; // A tileable height field with follicles and cell boundaries. RG store derivatives.
function dermis() {
  const size = 512,
    count = 53,
    dist = new Float32Array(size * size),
    rgba = new Uint8Array(size * size * 4);
  const centers = Array.from({ length: count * count }, () => [
    0.08 + 0.84 * rand(),
    0.08 + 0.84 * rand(),
    rand(),
  ]);
  for (let i = 0; i < size * size; i++) {
    let u = ((i % size) * count) / size,
      v = ((i >> 9) * count) / size,
      x = Math.floor(u),
      y = Math.floor(v);
    let first = 5,
      second = 6,
      pit = 0;
    for (let j = y - 1; j <= y + 1; j++)
      for (let k = x - 1; k <= x + 1; k++) {
        let pt = centers[((j + count) % count) * count + ((k + count) % count)];
        let d = (u - k - pt[0]) ** 2 + (v - j - pt[1]) ** 2;
        if (d < first) {
          second = first;
          first = d;
          pit = pt[2];
        } else second = min(second, d);
      }
    let valley = exp(-13 * (second - first));
    dist[i] =
      0.45 -
      0.33 * first -
      0.18 * valley -
      0.49 * exp(-first * 42) * pit ** 4 +
      0.071 * rand();
  }
  for (let i = 0; i < dist.length; i++) {
    let x = i % 512,
      y = i >> 9;
    rgba[4 * i] =
      255 *
      clamp(
        0.5 +
          1.8 *
            (dist[512 * y + ((x + 511) % 512)] -
              dist[512 * y + ((x + 1) % 512)]),
      );
    rgba[4 * i + 1] =
      255 *
      clamp(
        0.5 +
          1.8 *
            (dist[(i + dist.length - 512) % dist.length] -
              dist[(i + 512) % dist.length]),
      );
    rgba[4 * i + 2] = 255 * clamp(dist[i] + 0.119);
    rgba[4 * i + 3] = 255 * rand();
  }
  let d = new T.DataTexture(rgba, 512, 512);
  d.wrapS = d.wrapT = T.RepeatWrapping;
  d.magFilter = T.LinearFilter;
  d.minFilter = T.LinearMipmapLinearFilter;
  d.generateMipmaps = true;
  d.needsUpdate = true;
  return d;
}
const lightCam = new T.OrthographicCamera(-2.13, 2.13, 2.13, -2.13, 0.2, 12);
const shadowMap = new T.WebGLRenderTarget(1536, 1536, {
  depthTexture: new T.DepthTexture(1536, 1536),
});
const uni = {};
for (const key in P) uni["F_" + key] = { value: P[key] };
for (let [k, v] of Object.entries({
  look: new T.Vector2(),
  elapsed: 10,
  idle: 0,
  aperture: 0.36,
  depthTex: shadowMap.depthTexture,
  sunM: new T.Matrix4(),
  grain: tex,
  derm: dermis(),
  hit: new V(4, 4, 4),
  pull: new V(),
  lamp: new V(-0.84 * P.keyX, 0.53 * P.keyY, 0.78),
  heat: 0,
  old: 0,
  young: 0,
  wet: 0,
  mode: 0,
  smile: 0,
}))
  uni[k] = { value: v };
const vertexShader = `
uniform mat4 sunM;varying vec3 sunPos;uniform vec3 hit,pull;
uniform float smile,young,old,elapsed,idle,F_lipWidth,heat;
varying vec3 oral;
float bell(float t){return exp(-t*t);}
attribute vec3 tint;
attribute float fade;
varying float opacity;
varying vec3 p,n,c;
void main(){
 p=position;c=tint;opacity=fade;
 vec3 a=p-hit;
 float w=exp(-dot(a,a)*14.);
 vec3 b=p-vec3(.37,-.65,1.);
 vec3 b2=b+vec3(.74,0.,0.);
 float m1=exp(-dot(b,b)*13.),m2=exp(-dot(b2,b2)*13.);
 float m=m1+m2;
 vec3 offset=vec3(smoothstep(-.23,.23,p.x)*.061,.079,.021)*smile;
 vec3 q=p+w*pull+m*offset;
 float front=smoothstep(.52,.78,p.z);
 vec2 cheek=vec2((abs(p.x)-.51)*3.72,(p.y+.143)*5.18);
 float lift=exp(-dot(cheek,cheek))*smile*front;
 q.y+=.065*lift; q.z+=.027*lift;
 float outer=smoothstep(.08,.36,abs(p.x));
 float mouth=exp(-pow(abs((p.y+.657)*7.9),2.))*exp(-pow(abs(p.x*2.48),4.))*front;
 q.y+=mouth*(.013*outer*smile-.0045*cos(idle*2.27));
 vec2 arch=vec2((abs(p.x)-.38)*3.2,(p.y-.39)*8.);
 float browArea=exp(-dot(arch,arch))*front;
 q.y+=browArea*(.006*sin(1.83*idle+p.x*.89)+.012*smile+.009*sin(idle*.83)*sign(p.x));
 q.y+=mouth*.014*smile*sign(p.x)*outer;
 q.z+=mouth*.006*sin(2.27*idle);

 q.y+=young*( -.146*min(q.y-.17,0.)*(1.-smoothstep(1.30,1.87,-p.y))-.04)+old*.054*min(q.y,0.);
 q.x*=1.-young*.071*smoothstep(.36,1.32,-p.y)+old*.034*smoothstep(.51,1.2,-p.y);
 float shock=exp(-pow(abs((elapsed-.34)*3.8),2.));
 // Stretch the oral fissure between the lips with the lower jaw.
 float dx=abs(p.x)/(.47+.53*F_lipWidth);
 float seam=p.y+.657-.007*bell((dx-.102)/.103)+.002*bell(dx/.058)-.028*bell((dx-.346)/.104)-.002*sin(9.*p.x+.35)+.002*sin(39.*p.x)*bell(dx/.26)+old*.041*bell((dx-.35)/.14)-.007*dx;
 float flinch=bell((elapsed-.384)*3.03);
 float breath=bell((elapsed-.812)*2.82);
 float part=.109*flinch+.039*breath+.035*smile+.041*max(0.,heat)+.011*max(0.,-heat);
 float gap=part*exp(-pow(dx/.271,4.))*smoothstep(.62,.79,p.z);
 float lower=1.-smoothstep(-.009,.01,seam);
 q.y-=lower*gap*.862;
 q.y+=gap*.138;
 q.y-=.34*part*bell((p.y+1.05)*4.15)*bell(p.x*2.6)*front;
 q.z-=.027*flinch*bell((p.y+1.08)*4.)*front;
 q.y+=.046*flinch*browArea;
 q.y-=.024*flinch*bell((p.y-.381)*9.)*bell(p.x*4.)*front;
 oral=vec3(seam+(1.-lower)*gap,gap,dx);

 q.x+=.011*sin(p.y*5.)+.002*p.y;
 q.x*=1.-.019*exp(-pow(abs((p.y+.454)*5.4),2.));
 q.y+=.005*sin(p.x*4.)*exp(-pow(abs(p.y-.72)*3.,2.));
 q.x*=1.+(.068+.071*old)*smoothstep(.19,.69,p.z)*exp(-pow(abs((p.y+1.06)*5.5),2.));
 q.x*=1.-.031*young*exp(-pow(abs((p.y+.84)*4.5),2.));
 q.y+=.008*exp(-pow(abs((p.y+.56)*7.),2.))*exp(-pow(abs((p.x+.26)*5.),2.));
 q.y+=.018*young*exp(-pow(abs((p.y+.65)*5.),2.));
 q.y+=.005*sin(6.1*p.x+.26)*exp(-pow(abs((p.y+.6)*3.),2.));
 q.z+=.011*sin(p.x*4.)*exp(-pow(abs((p.y+.163)*3.),2.));
 q.y-=.071*exp(-pow(abs((p.y-.18)*1.36),2.));
 q.y-=.065*exp(-pow(abs((p.y+.64)*2.5),2.));
 q.y+=.011*exp(-pow(abs((p.y+1.34)*5.),2.));
 q.z+=.008*sin(9.*p.x+1.3)*sin(7.*p.y+2.7)*smoothstep(.4,.9,p.z);
 q.y+=.004*sin(p.x*5.3)*cos(p.y*4.6);
 n=normalMatrix*(normal+28.*w*a*dot(normal,pull)+26.*(m1*b+m2*b2)*dot(normal,offset));
 sunPos=(sunM*modelMatrix*vec4(q,1.)).xyz*.5+.5;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
}`;
function material(skin = 0) {
  return new T.ShaderMaterial({
    uniforms: uni,
    vertexShader,
    side: T.DoubleSide,
    fragmentShader: `
varying vec3 p,n,c;
varying vec3 sunPos;
uniform sampler2D depthTex;
float lightBlocked(float nl){
 if(sunPos.x<0.||sunPos.y<0.||sunPos.x>1.||sunPos.y>1.)return 0.;
 float bias=.00089+.00113*(1.-max(0.,nl));
 float occlusion=0.;
 vec2 dir=vec2(.833,.552);
 for(int j=0;j<16;j++){
  float radius=sqrt(float(j)+.5)*.00158;
  dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  float gap=sunPos.z-textureLod(depthTex,sunPos.xy+radius*dir,0.).x;
  occlusion+=smoothstep(bias,bias+.0031,gap);
 }
 return occlusion/16.*(.13+.87*smoothstep(-.23,.52,nl));
}
uniform vec3 lamp;varying vec3 oral;
#define P_iris F_iris
varying float opacity;
uniform sampler2D grain,derm;
${Object.entries(P)
  .map(([k, v]) => "uniform float F_" + k + ";")
  .join("\n")}
uniform float young,heat,old,wet,mode,elapsed;
uniform vec2 look;uniform float aperture;
float noise(vec2 a){return texture2D(grain,a/512.).r-.5;}
float G(float a);
float randomCell(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1093,.0931,.1059));
 v+=dot(v,v.yzx+31.271);
 return fract((v.x+v.y)*v.z);
}
vec3 droplet(vec2 uv,float age,float strength,float seed){
 uv.x+=.073*sin(uv.y*1.479+uv.x*.25+seed);
 float lane=floor(uv.x);
 float progress=randomCell(vec2(lane,seed));
 uv.y+=progress*7.+age*age*(.087+.32*progress);
 vec2 id=floor(uv);
 vec2 jitter=vec2(randomCell(id+seed),randomCell(id+453.1))-.5;
 float k=randomCell(id+23.+seed);
 float rad=.037+.181*k*k;
 vec2 diff=fract(uv)-.5-jitter*(.94-2.*rad);
 diff.x+=.027*sin(9.*diff.y+seed+k);
 vec2 dist=diff/(rad*max(.07,strength));
 float visible=smoothstep(.32,.481,k);
 float mask=(1.-smoothstep(.63,1.,length(dist)))*visible;
 float trail=G(diff.x*39.)*smoothstep(.0,.17,diff.y)*smoothstep(.0,.8,age)*max(0.,1.-diff.y*1.8)*k;
 float sparkle=.81*G(length(dist-vec2(-.33,.39))*4.)+.49*G(length(dist+vec2(-.12,.43))*3.)-.107;
 return vec3(dist*mask,mask*sparkle+.085*trail)*smoothstep(.0,.19,strength);
}
float G(float a){return exp(-a*a);}
void main(){
 vec3 N=normalize(n);if(N.z<0.) N=-N;
 vec3 L=normalize(lamp),V=vec3(0,0,1);
 vec3 base=c;
 float gloss=.12,bead=0.;
 ${
   skin === 1
     ? `
 float x=abs(p.x),y=p.y;
 vec2 uv=vec2(p.x+.308*sign(p.x)*(.96-p.z)*smoothstep(.62,.992,abs(p.x)),p.y-.086*p.z);
 vec2 jitter=vec2(noise(uv*26.),noise(uv*19.-28.))*0.006;
 vec4 cell=texture2D(derm,(uv+jitter)*vec2(1.395,1.76));
 vec4 subcell=texture2D(derm,mat2(.8,.6,-.6,.8)*uv*4.37);
 vec4 tissue=texture2D(derm,(uv+.37*jitter)*vec2(.541,1.08*F_anisotropy));
 float cheek=G((x-.548)*3.43)*G((y+.156)*4.);
 float front=smoothstep(.42,.89,p.z+.28*x);
 float lips=G((y+.665)*11.)*G(x*3.8)*front;
 float beard=(1.-young)*front*(1.-G((y+.65)*9.2)*G(x*3.29))*smoothstep(.52,.79,-y+.47*x);
 float mott=noise(uv*17.)*.072+noise(uv*54.)*.064+noise(uv*118.)*.065;
 float pore=noise(uv*272.)+.37*noise(p.yz*321.),micro=noise(uv*573.);
 float spot=(1.-.85*young)*F_freckle*(smoothstep(.266,.472,noise(uv*71.))*(.063+old*.079)+smoothstep(.281,.51,noise(uv*31.))*.137*old);
 float pigment=(cell.b-.506)*.374+(subcell.b-.51)*.184+(tissue.b-.52)*(.104+.24*old);
 base*=1.+F_grain*(1.-.54*young)*(mott+.164*pore+.116*micro+pigment)-spot;
 base*=vec3(1.,1.018,1.017)+F_blush*vec3(.041,-.097,-.06)*(F_cheekHue*cheek+max(heat,0.)*1.5)+vec3(-.185,-.062,.115)*max(-heat,0.);
 base*=1.-F_beard*beard*(vec3(.169,.112,.095)+.439*smoothstep(.168,.465,pore))*(1.-.55*old);
 float speck=noise(uv*41.+33.)+.5*noise(uv*101.);
 base*=1.+F_flush*vec3(.036,-.076,-.053)*speck;
 float rough=(.306+.13*old-.103*young)*F_pores*(.43+.57*F_relief);
 vec2 microN=cell.rg-.5+.66*(subcell.rg-.5)+F_micro*(.48+.74*old)*(tissue.rg-.5);
 vec2 bumps=vec2(pore+micro,noise(uv*364.+5.)+noise(uv*723.));
 N=normalize(N+rough*vec3(microN+.41*bumps,0.));
 if((wet>0. || heat>.68) && p.z>.35){
    float strength=max(wet,.44*smoothstep(.68,1.,heat));
    float age=min(elapsed,5.);
    vec2 waterUV=p.xy+vec2(.103,-.057)*p.z;
    vec3 drops= droplet(waterUV*vec2(9.,5.),age,strength,13.21)+
                droplet(waterUV*vec2(17.,14.),age*.43,strength*.81,2.53);
    N=normalize(N+vec3(drops.xy,0.));bead=drops.z;
 }
 base*=1.-.23*G((y+.659)*81.)*G(x*3.9)*G((elapsed-.34)*3.8);
 float shadow=G((x-.435)*3.7)*G((y-.23)*7.)*smoothstep(.42,.74,p.z);
 base*=1.-.182*shadow;
 base*=1.-.134*G((x-.434)*4.4)*G((y-.405)*14.)*front;
 base*=1.-.117*G((y+.419)*14.)*G(x*4.33)*front;
 base*=1.-.088*G((y+.836)*10.)*G(x*3.13)*front;
 base*=1.- .127*G((x-.72)*6.1)*G((y+.437)*5.32)*front;
 base*=1.-.072*G((x-.813)*6.)*G((y-.428)*5.);
 float ear=smoothstep(.917,1.128,x)*G(y*2.2)*G(p.z*3.);
 float scatter=(.37+.63*F_transmit)*ear*(.24+.79*max(0.,-dot(L,N))+.72*max(0.,sign(p.x)*L.x));
 base+=vec3(.153,.043,.019)*scatter;
 bead+=.082*scatter;
 base+=vec3(.168,.029,.012)*ear*max(0.,-L.z+.24);

 float fuzz=noise(uv*880.);
 float groove=noise(uv*vec2(129.,34.)+.62*vec2(micro,pore));
 base*=1.+.114*lips*groove;
 float lower=G((y+.745)*23.)*G(x*4.)*front;
 base+=vec3(.066,.044,.036)*lower*(1.+groove);
 float fine=G((y-.08)*4.2)*G((x-.51)*3.)*front;
 base*=1.+.041*fine*noise(uv*vec2(43.,473.));
 base*=1.+fuzz*.071;
 gloss=F_shine*(.119+.042*cheek+.043*lips+wet*.42+max(0.,heat)*.16)*(.84+pore*.99+micro*.544)*(.58+.42*front);
 `
     : skin === 2
       ? `
 vec2 e=(p.xy-vec2(sign(p.x)*.422,.176)-look)/(.087*F_irisSize+.004*young);
 float r=length(e),phi=atan(e.y,e.x);
 float f=noise(vec2(phi*18.,r*3.));
 float radial=r+.024*f+.009*sin(phi*15.)+.014*sin(phi*35.)+.024*noise(e*16.);
 float fl=phi+.012*sin(radial*19.+phi*5.)+.008*f+.003*noise(vec2(phi*11.,r*27.));
 float streak=noise(vec2(fl*44.,radial*3.))+.53*noise(vec2(fl*115.,radial*7.))+.31*noise(vec2(fl*201.,radial*13.));
 vec3 iris=mix(vec3(.452,.316,.175),vec3(.289,.343,.293),smoothstep(.426,.657,radial+.074*f));
 iris*=1.+.282*noise(vec2(fl*33.,radial*19.))+.39*noise(vec2(fl*82.,radial*27.));
 iris*=(.72+.28*F_irisShade)*(.56+.44*P_iris)*(1.14+(.71+.29*F_irisFibers)*streak*1.36-.2*e.y+.19*G((radial-.63)*37.));
 iris*=1.-.68*smoothstep(.806,1.,radial);
 iris=mix(vec3(.024,.019,.018),iris,smoothstep(aperture-.011,aperture+.009,r));
 float sh=.982-.591*pow(c.y,2.)-.35*pow(abs(c.x),2.);
 float car=smoothstep(.681,.96,-c.x+.035*sin(c.y*6.2));
 vec2 vein=vec2(e.x,e.y+.08*sin(e.x*6.)+.07*noise(e*8.));
 float blood=F_capillary*smoothstep(.936,1.49,abs(e.x))*(G(noise(vein*vec2(4.,20.))*17.)+.63*G(noise(vein*vec2(9.,38.))*12.));
 vec3 white=mix((.62+.38*F_eyewhite)*vec3(.854,.772,.695),vec3(.797,.347,.311),car)-blood*vec3(.012,.153,.117);
 base=mix(iris,white,smoothstep(.941,1.053,r))*sh;
 base*=1.-.21*G((c.y-.942)*8.);
 base+=vec3(.2,.165,.131)*G((c.x+.807)*32.)*G((c.y-.17)*15.);
 base-=vec3(.012,.069,.054)*smoothstep(1.03,1.91,abs(e.x))*G(noise(vein*vec2(4.9,13.1)+4.)*22.);
 vec2 ref=e-vec2(.519*L.x,.582*L.y);
 ref.x+=.36*ref.y;
 float pane=(1.-smoothstep(.174,.212,abs(ref.x)))*(1.-smoothstep(.141,.174,abs(ref.y)));
 float refl=(.69+.31*F_glint)*pane*(.544+.125*sin(69.*ref.x))+.21*G(length(ref)*5.)+.27*G(length(e-vec2(.34,.26))*19.);
 float line=c.y-.038-.026*cos(c.x*8.)-.047*G((c.x+.71)*11.);
 bead=refl+.09*G((e.y-.11)*5.)*G(e.x*1.2)+(.207+.47*G((c.x+.7)*8.))*G(line*48.);
 gloss=.04;
`
       : "gloss=.008;"
 }
 vec3 h=normalize(L+V);
 float d=dot(N,L);
 float block=mode>1.5?0.:lightBlocked(dot(normalize(n),L)*sign(n.z));
 gloss*=1.-.87*block;
 vec3 light=F_fill*vec3(.25,.246,.263)+F_key*vec3(.822,.814,.801)*max(0.,(d+.32)/1.32);
 float rim=max(0.,dot(N,normalize(vec3(.85,.65,-.43))));
 light*=1.-(.32+.68*F_sun)*vec3(.241,.299,.334)*block;
 vec3 col=base*light+gloss*pow(max(0.,dot(N,h)),43.+wet*51.)+vec3(.9,.87,.83)*rim*rim*(mix(.12,.73,smoothstep(-1.55,-1.25,p.y)));
 ${skin === 3 ? "col=c*(.53+.51*max(0.,d))+.11*rim*rim;" : ""}
 col+=bead;
 ${
   skin === 1
     ? `
 if(oral.y>.001 && oral.z<.407 && p.z>.64){
    float edge=min(oral.x,oral.y-oral.x);
    float inside=smoothstep(-.003,.007,edge)*smoothstep(.001,.016,oral.y);
    float root=oral.z/.112+.35*oral.z;
    float f=fract(root);
    float height=.031-.009*pow(abs(f*2.-1.),4.)-.02*oral.z;
    float dentin=(1.-smoothstep(height-.003,height+.004,oral.y-oral.x))*smoothstep(.005,.024,oral.y);
    float shade=.327+.177*sin(f*3.14159);
    vec3 tooth=vec3(.864,.774,.645)*shade*(1.-smoothstep(.15,.304,oral.z));
    vec3 deep=mix(vec3(.051,.012,.016),vec3(.257,.077,.081),G((oral.x-.014)*38.)*G(oral.z*5.));
    col=mix(col,mix(deep,tooth,dentin)*(.71+.29*light),inside);
 }
 `
     : ""
 }

 col+=base*vec3(.18,.093,.081)*max(0.,-d);
 col+=.048*base*vec3(1.,.69,.51)*max(0.,-N.y);
 col+=.067*base*vec3(.84,.87,.95)*max(0.,N.x);
 col+=.023*noise(gl_FragCoord.xy);

 if(mode>.5)col=light*.79;
 if(mode>1.5)col=vec3(.78, .89,.94)*(.42+.56*N.z);
 gl_FragColor=vec4(col,${skin === 1 ? "opacity" : skin === 3 ? "(.51+.278*smoothstep(.46,.84,p.y))" : "1."});
}`,
  });
}
const lids = material(1);
lids.transparent = true;
lids.depthWrite = false;
const fibers = material(3);
fibers.transparent = true;
fibers.depthWrite = false;
fibers.opacity = 0.79;
const flesh = material(1),
  hair = material(),
  eye = material(2);
let A = 36,
  O = 0,
  K = 0,
  adult = 1,
  wire = false;
function grid(parent, U, W, fn, mat = flesh) {
  let geo = new T.BufferGeometry(),
    pos = new Float32Array((U + 1) * (W + 1) * 3),
    color = new Float32Array(pos.length),
    ix = [];
  for (let j = 0; j < W; j++)
    for (let i = 0; i < U; i++) {
      let a = j * (U + 1) + i,
        b = a + U + 1;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
  geo.setIndex(ix);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  geo.setAttribute("tint", new T.BufferAttribute(color, 3));
  let fade = new Float32Array(pos.length / 3).fill(1);
  if (mat === lids)
    for (let j = 0; j <= W; j++)
      for (let i = 0; i <= U; i++) {
        let d = clamp((1 - j / W) * 2.6) * clamp(min(i, U - i) / 8);
        fade[j * (U + 1) + i] = d * d * (3 - 2 * d);
      }
  geo.setAttribute("fade", new T.BufferAttribute(fade, 1));
  function update() {
    let k = 0;
    for (let j = 0; j <= W; j++)
      for (let i = 0; i <= U; i++) {
        let [x, y, z, r, b, d] = fn(i / U, j / W);
        pos[k] = x;
        color[k++] = r;
        pos[k] = y;
        color[k++] = b;
        pos[k] = z;
        color[k++] = d;
      }
    geo.attributes.position.needsUpdate =
      geo.attributes.tint.needsUpdate = true;
    geo.computeVertexNormals();
  }
  update();
  let mesh = new T.Mesh(geo, mat);
  parent.add(mesh);
  mesh.frustumCulled = false;
  return update;
}
const shape = [
  [-1.39, 0.042, 0.57, 0.55],
  [-1.34, 0.289, 0.82, 0.15],
  [-1.22, 0.511, 0.965, -0.26],
  [-1.03, 0.716, 0.968, -0.62],
  [-0.77, 0.828, 0.976, -0.89],
  [-0.4, 0.907, 0.989, -1.08],
  [-0.12, 0.953, 0.987, -1.16],
  [0.2, 0.949, 0.942, -1.21],
  [0.56, 0.949, 0.99, -1.18],
  [0.92, 0.903, 0.93, -1.07],
  [1.21, 0.76, 0.77, -0.91],
  [1.44, 0.54, 0.49, -0.61],
  [1.56, 0.22, 0.18, -0.29],
  [1.58, 0.002, -0.055, -0.055],
];
function profile(y) {
  let i = 0;
  while (i < shape.length - 2 && shape[i + 1][0] < y) i++;
  const a = shape[i],
    b = shape[i + 1],
    l = shape[max(0, i - 1)],
    r = shape[min(i + 2, shape.length - 1)],
    h = b[0] - a[0],
    t = clamp((y - a[0]) / h);
  return [1, 2, 3].map(
    (k) =>
      mix(a[k], b[k], t * t * (3 - 2 * t)) +
      h *
        t *
        (1 - t) *
        (((1 - t) * (b[k] - l[k])) / (b[0] - l[0]) -
          (t * (r[k] - a[k])) / (r[0] - a[0])),
  );
}
function skin(x, y, z, s = 1, r = 0) {
  return [
    x,
    y,
    z,
    (0.811 * P.red + r) * s,
    (0.567 - r * 0.45) * s,
    (0.487 - r * 0.28) * s,
  ];
}
function face(u, y) {
  let x = abs(u),
    e = x - 0.425,
    f = y - 0.17 - 0.06 * e,
    ao = 1,
    z = 0,
    r = 0;
  z +=
    (0.34 + 0.66 * P.brow) *
      (0.107 + 0.046 * O) *
      g(e / 0.333) *
      g((f - 0.244 - 0.071 * sin(6 * e) + 0.37 * e * e) / 0.138) -
    P.socket * 0.17 * g(e / 0.33) * g(f / 0.172);
  z +=
    P.cheekShape *
      P.zygo *
      0.097 *
      g((x - 0.54) / 0.322) *
      g((y + 0.106 - 0.29 * e) / 0.209) -
    P.hollow *
      (0.034 + 0.081 * O - 0.029 * K) *
      g((x - 0.647) / 0.178) *
      g((y + 0.52) / 0.245) +
    K * 0.074 * g(e / 0.37) * g((y + 0.32) / 0.32);
  ao -=
    P.orbit * (0.307 - 0.139 * K) * g(e / 0.36) * g((f - 0.055) / 0.163) +
    0.097 * g(e / 0.28) * g((f + 0.15) / 0.07);
  const nose = (0.39 + 0.61 * P.noseForward) * (1 - 0.275 * K + 0.091 * O);
  let tip =
    y + 0.285 * (0.62 + 0.38 * P.noseHeight) + 0.033 * O - 0.005 * sin(26 * u);
  let nx = abs(u + 0.008 * g(tip / 0.19)),
    wing = nx - 0.186 * P.wing - 0.021 * O;
  let sh = nx - 0.243 - 0.016 * O + 0.75 * (tip + 0.016) ** 2;
  z +=
    nose *
    ((0.44 + 0.56 * P.bridge) *
      (0.204 * g(nx / (0.119 + 0.036 * g(y / 0.26))) * g((y + 0.074) / 0.438) +
        0.056 * g(nx / 0.209) * g((y + 0.15) / 0.235)) +
      P.tip *
        (0.182 * g(nx / (0.142 * (0.54 + 0.46 * P.tipSize))) * g(tip / 0.123) +
          0.068 * g(nx / 0.063) * g((tip + 0.094) / 0.054)) +
      P.alar * 0.19 * g(wing / 0.08) * g((tip + 0.043) / 0.094));
  let hole =
    g((wing + 0.055) / (0.042 * P.nostril)) *
    g((tip + 0.099 - 0.101 * wing + 1.65 * wing * wing) / 0.029);
  let alarFold = g(sh / 0.018) * g((tip + 0.039) / 0.084);
  z -=
    0.068 * hole +
    0.018 * alarFold +
    0.024 * g(nx / 0.248) * g((tip + 0.136) / 0.033);
  z +=
    0.024 * g((wing - 0.021) / 0.033) * g((tip + 0.056) / 0.06) +
    0.034 * g(nx / 0.105) * g((tip + 0.038) / 0.068);
  ao -=
    0.89 * hole +
    0.339 * g(nx / 0.237) * g((tip + 0.113) / 0.051) +
    0.24 * alarFold;
  r += 0.041 * g(nx / 0.28) * g(tip / 0.176);
  z +=
    0.067 * P.philtrum * g(x / 0.372) * g((y + 0.6) / 0.23) -
    0.016 * g(x / 0.039) * g((y + 0.508) / 0.088) +
    0.012 * g((x - 0.064) / 0.036) * g((y + 0.53) / 0.066);
  const rawX = x;
  x = rawX / (0.47 + 0.53 * P.lipWidth);
  let lip =
      y +
      0.657 -
      0.007 * g((x - 0.102) / 0.103) +
      0.002 * g(x / 0.058) +
      -0.028 * g((x - 0.346) / 0.104) -
      0.002 * sin(9 * u + 0.35) +
      0.002 * sin(39 * u) * g(x / 0.26) +
      O * 0.041 * g((x - 0.35) / 0.14) -
      0.007 * x,
    w = exp(-pow(x / 0.359, 6)),
    th = (0.54 + 0.46 * P.lip) * (1.09 - 0.291 * O) + 0.15 * K;
  z +=
    w *
      (P.lipDepth *
        0.041 *
        g((lip - 0.035 * th) / ((0.046 + 0.013 * g((x - 0.07) / 0.058)) * th)) +
        P.lipDepth * 0.064 * g((lip + 0.046 * th) / (0.069 * th)) -
        0.017 * g(lip / 0.016)) -
    0.022 * g((x - 0.348) / 0.049) * g(lip / 0.052);
  ao -=
    0.612 * exp(-pow(x / 0.386, 10)) * g(lip / 0.012) +
    0.25 * g((x - 0.35) / 0.04) * g(lip / 0.031) +
    0.091 * g(x / 0.24) * g((lip + 0.14) / 0.054);
  let verm = w * exp(-pow(abs(lip + 0.006) / (0.084 * th), 3.7));
  r += P.lipColor * P.vermilion * 0.143 * verm;
  ao -= 0.137 * verm + 0.057 * g((lip - 0.027) / 0.029) * w;
  x = rawX;
  z +=
    P.chinDepth * P.chin * 0.072 * g(x / 0.321) * g((y + 1.064) / 0.167) -
    0.026 * g(x / 0.272) * g((y + 0.821) / 0.082);
  // Nasolabial fold, buccal pad, corner dimples and mandibular plane.
  let age = clamp((A - 20) / 67),
    mature = clamp((A - 12) / 26);
  let fold =
    x -
    0.251 +
    0.66 * (y + 0.36) +
    0.64 * (y + 0.36) ** 2 -
    0.013 * sin(15 * y + u * 2) * O;
  let line =
    g(fold / (0.029 + 0.007 * O)) * g((y + 0.537) / (0.189 + 0.119 * O));
  let pad = g((fold - 0.089) / 0.087) * g((y + 0.416) / 0.223);
  z +=
    (0.38 + 0.62 * P.crease) *
    ((0.018 * P.pad + 0.036 * O) * pad - (0.012 + 0.026 * O) * line) *
    mature;
  ao -= (0.41 + 0.59 * P.crease) * (0.061 + 0.171 * O) * line * mature;
  let bag = f + 0.162 - 1.11 * e * e - 0.046 * e + 0.007 * sin(37 * u);
  let rim = g(bag / 0.018) * g(e / 0.214);
  z +=
    P.underEye *
    P.bag *
    ((0.014 + 0.043 * O) * g((bag - 0.052) / 0.054) * g(e / 0.203) -
      (0.009 + 0.021 * O) * rim);
  ao -= rim * (0.055 + 0.156 * O);
  let malar =
    x -
    0.276 +
    1.285 * (y + 0.063) -
    0.023 * sin(12 * y) +
    0.018 * cos(26 * x + 3 * u);
  z +=
    O *
    (0.029 * g((malar - 0.091) / 0.09) - 0.021 * g(malar / 0.053)) *
    g((x - 0.462) / 0.178);
  ao -= 0.063 * O * g(malar / 0.038) * g((x - 0.462) / 0.178);
  let jowl = x - 0.384 + 0.25 * (y + 0.722) + 0.017 * sin(y * 24 + u);
  z +=
    P.ageFold *
    O *
    (0.037 * g((jowl - 0.078) / 0.072) - 0.043 * g(jowl / 0.029)) *
    g((y + 0.833) / 0.163);
  ao -= 0.168 * O * g(jowl / 0.021) * g((y + 0.819) / 0.153);
  let crease = 0,
    bank = 0;
  function groove(d, w, l) {
    let a = d / w;
    if (abs(a) > 5) return;
    crease += g(a) * l;
    bank += (g((a - 1.68) / 1.63) + 0.39 * g((a + 1.63) / 1.32)) * l;
  }
  if (y > 0.26) {
    for (let i = 0; i < 5; i++) {
      let d =
        y -
        0.552 -
        i * 0.092 -
        0.113 * x * x -
        0.028 * sin(6 * u + i * 0.56) +
        0.009 * cos(16 * u + i) +
        0.006 * sin(29 * u - i) +
        0.003 * cos(52 * u + i * 7);
      groove(
        d,
        0.009 + 0.002 * sin(i),
        g((u - 0.1 * sin(i)) / 0.55) *
          (0.66 + 0.31 * sin(i * 4 + u * 11)) *
          (i == 0 ? 0.41 : 1),
      );
    }
    groove(
      x - 0.082 + 0.165 * (y - 0.445) + 0.012 * sin(y * 23 + u * 8),
      0.018,
      1.12 * g((y - 0.435) / 0.141),
    );
    groove(
      x - 0.145 + 0.39 * (y - 0.424) + 0.009 * cos(21 * y),
      0.012,
      0.61 * g((y - 0.444) / 0.106),
    );
  }
  if (y > -0.4 && y < 0.49) {
    for (let i = -2; i <= 2; i++)
      groove(
        f - 0.248 * i * (e - 0.234) - 0.011 * sin(27 * u + i * 4),
        0.008,
        g((e - 0.345) / 0.101) * (0.6 + 0.23 * cos(u * 25 + i)),
      );
    for (let i = 1; i < 4; i++)
      groove(
        bag + 0.031 * i + 0.012 * cos(e * 21 + i * 1.3),
        0.008,
        0.42 * g(e / 0.215),
      );
  }
  if (y < -0.37) {
    for (let i = 1; i < 4; i++) {
      groove(
        jowl + 0.043 * i + 0.029 * sin(12 * y + i + u),
        0.011,
        0.61 * g((y + 0.907) / 0.101),
      );
      groove(
        y + 0.807 + 0.06 * i - 0.137 * x + 0.018 * sin(16 * x + i * 3),
        0.009,
        0.37 * g(x / 0.24),
      );
    }
    groove(
      fold - 0.056 + 0.012 * sin(31 * y + u),
      0.008,
      0.58 * g((y + 0.629) / 0.164),
    );
  }
  z += P.ridge * age * P.wrinkle * (bank * 0.0078 - crease * 0.0138);
  ao -= crease * age * 0.126;
  z +=
    (0.0023 + 0.0038 * O) *
    sin(17 * u + cos(y * 21)) *
    cos(31 * y + sin(24 * u));
  z += 0.0018 * sin(105 * u + 0.44 * sin(21 * y)) * g(lip / 0.081) * w;
  return [z, max(0.075, ao), r];
}
function head(angle, y, pr = profile(y)) {
  let [w, F, B] = pr,
    t = cos(angle),
    u = w * sin(angle),
    x =
      u *
      (1 +
        (P.jawAngle - 1) * g((y + 0.89) / 0.24) +
        (P.mandible - 1) * g((y + 1.088) / 0.194) +
        (P.jaw - 1) * g((y + 0.88) / 0.39) +
        (P.temple - 1) * g((y - 0.63) / 0.47) +
        K * 0.05 * g((y + 0.42) / 0.4) +
        O * (-0.047 * g((y + 0.758) / 0.307) + 0.011 * g((y + 0.97) / 0.146))),
    z = (F + B) / 2 + ((F - B) / 2) * t * (1 + 0.256 * (1 - t * t) * max(t, 0));
  let [d, s, r] = t > 0 ? face(u, y) : [0, 1, 0],
    m = clamp(t * 3);
  let hairline =
    1.161 * P.hairline +
    0.024 * sin(6 * angle) +
    0.012 * cos(25 * angle) +
    0.479 * O +
    0.137 * O * cos(angle) -
    1.013 * P.templeFade * clamp((abs(angle) - 0.71) / 0.812) +
    0.041 * g((abs(angle) - 1.327) / 0.136);
  s *=
    1 -
    (0.811 - 0.331 * O) *
      clamp((y - hairline + 0.061) * 6.34) *
      clamp((1 - O * 1.336 * g(angle / 1.25)) * 4);
  const notch =
    g((z - 0.041) / 0.257) *
    g((y + 0.086) / 0.338) *
    g((abs(angle) - PI * 0.5) / 0.416);
  x *= 1 - 0.081 * notch;
  return skin(
    x,
    y,
    z + m * d,
    mix(1, s, max(m, clamp((y - hairline) * 6))) * (0.97 + 0.03 * t),
    r,
  );
}
function front(x, y) {
  let pr = profile(y);
  return head(Math.asin(clamp(x / pr[0], -0.999, 0.999)), y, pr)[2];
}
const base = new T.Group();
H.add(base);
let blink = 0,
  gazeX = 0,
  gazeY = 0,
  updates = [];

function eyes(side) {
  let width = P.width * (0.201 + 0.019 * K - 0.006 * O);
  function edge(t, top) {
    let a = max(0, 1 - t * t) ** 0.72,
      b =
        0.169 +
        0.015 * P.eyeTilt * t -
        P.eyeCorner * 0.016 * g((t + 0.827) / 0.207) +
        0.003 * side;
    return (
      b +
      a *
        ((0.69 + 0.31 * P.eye) *
          (top
            ? 0.045 - 0.013 * t - 0.016 * g((t + 0.846) / 0.199)
            : -0.053 - 0.012 * t + 0.003 * O) *
          (1 + 0.11 * K - 0.105 * O) *
          (1 - blink) -
          0.026 * blink -
          0.003 * t)
    );
  }
  function cornea(t, y) {
    return (
      0.936 - 0.083 * t - 0.114 * t * t - 1.93 * (y - 0.171) ** 2 + 0.013 * K
    );
  }
  updates.push(
    grid(
      base,
      88,
      32,
      (u, v) => {
        let t = u * 2 - 1,
          x = 0.425 + t * width,
          y = mix(edge(t, false), edge(t, true), v),
          z = cornea(t, y);
        return [x * side, y, z, t, v, 1];
      },
      eye,
    ),
  );
  // Tapered lashes follow the lid positions through a blink.
  for (let upper of [true, false]) {
    let roots = [];
    for (let i = 0; i < (upper ? 101 : 51); i++) {
      let t = -0.78 + rand() * 1.695;
      roots.push([
        t,
        (upper ? 0.065 : 0.055) * (0.38 + 0.904 * rand()) * (1 - 0.54 * t * t),
        rand() * 0.031 - 0.016,
        rand() * 0.17 + (upper ? 0.085 : 0.228),
      ]);
    }
    const geo = new T.BufferGeometry(),
      pos = new Float32Array(roots.length * 14 * 3),
      ix = [],
      color = [],
      norm = [];
    roots.forEach(([t, l, j, col], i) => {
      for (let k = 0; k <= 6; k++) {
        for (let m = 0; m < 2; m++) {
          color.push(col, col * 0.77, col * 0.61);
          norm.push(0, 0, 1);
        }
        if (k < 6) {
          let f = i * 14 + k * 2;
          ix.push(f, f + 1, f + 2, f + 1, f + 2, f + 3);
        }
      }
    });
    geo.setIndex(ix);
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    geo.setAttribute("tint", new T.Float32BufferAttribute(color, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
    const lashes = new T.Mesh(geo, hair);
    lashes.frustumCulled = false;
    lashes.visible = uni.mode.value === 0;
    base.add(lashes);
    function curl() {
      let i = 0;
      for (let [t, l, j, col] of roots) {
        let y = edge(t, upper),
          z = cornea(t, y);
        for (let k = 0; k <= 6; k++) {
          let q = k / 6;
          for (let dir of [-1, 1]) {
            pos[i++] =
              side *
              (0.425 +
                t * width +
                (j + l * (0.26 + 0.49 * t)) * q +
                dir * (upper ? 0.00105 : 0.00073) * (1 - q * q));
            pos[i++] =
              y +
              (upper ? 1 : -1) * (0.004 + l * (q * q * 1.12 - 0.399 * q)) -
              blink * l * q * 0.55;
            pos[i++] = z + 0.011 + l * (q * 1.5 - 0.71 * q * q);
          }
        }
      }
      geo.attributes.position.needsUpdate = true;
    }
    curl();
    updates.push(curl);
  }
  for (let top of [true, false]) {
    updates.push(
      grid(
        base,
        78,
        20,
        (u, v) => {
          let t = u * 2 - 1,
            y0 = edge(t, top),
            x0 = 0.425 + width * t,
            x = x0 + t * 0.074 * v,
            y =
              y0 +
              (top ? 1 : -1) *
                v *
                (P.lid * (0.118 + 0.039 * (1 - t * t) + 0.018 * O));
          let z =
            mix(
              cornea(t, y0) + 0.002,
              front(x, y) - 0.006,
              v * v * (3 - 2 * v),
            ) +
            (0.026 + 0.009 * O) * sin(v * PI) +
            (0.011 + 0.004 * O) * g((v - 0.09) / 0.088) -
            (top ? 0.019 : 0.004) * g((v - 0.368 - 0.052 * t) / 0.07);
          let s =
            0.89 -
            P.lidFold *
              0.418 *
              g((v - 0.383 - 0.066 * t - 0.013 * sin(t * 12)) / 0.044) *
              (top ? 1 : 0.18) -
            (top ? 0.51 : 0.24) * g(v / 0.066) +
            0.096 * g((v - 0.16) / 0.08);
          let [, ao, red] = face(x, y);
          return skin(
            x * side,
            y,
            z,
            mix(s, ao, clamp((v - 0.37) * 1.8)),
            mix(top ? 0.041 : 0.077, red, v),
          );
        },
        lids,
      ),
    );
  }
}
// Blend two calibrated sets over the early-adult to mature transition.
const earlier = {
    socket: 0.8978,
    brow: 0.76,
    bridge: 1.22,
    tip: 0.81159,
    alar: 0.99152,
    lip: 1.34,
    crease: 1.39,
    bag: 1.29132,
    zygo: 0.98595,
    jaw: 0.97221,
    temple: 0.98983,
    chin: 1.24645,
    width: 0.947,
    eye: 1.11437,
    ridge: 0.90395,
    pores: 1.38,
    grain: 1.07221,
    blush: 0.66,
    shine: 1.36929,
    fill: 1.08239,
    key: 1.03706,
    beard: 1.38,
    wrinkle: 0.91097,
    freckle: 0.90617,
    iris: 0.81,
    scalp: 1.05868,
    neck: 0.98734,
    lipWidth: 0.92439,
    vermilion: 1.03609,
    browRise: 0.94181,
    arch: 0.80732,
    mandible: 0.944,
    tipSize: 0.86257,
    wing: 1.089,
    nostril: 1.06743,
    orbit: 0.89973,
    pad: 1.33,
    lid: 1.18,
    eyeTilt: 0.92981,
    ageFold: 0.91351,
    keyY: 1.00813,
    keyX: 1.02677,
    sun: 1.43,
    stubble: 0.44124,
    red: 1.03815,
    irisSize: 1.02791,
    hairline: 1.051,
    cheekHue: 0.62298,
    neckShade: 0.847,
  },
  mature = { ...P };
// Use a less dense preview only while the user is dragging the age slider.
let scrubbing = false;
function finishScrub() {
  if (scrubbing) {
    scrubbing = false;
    dirty = true;
  }
}
function rebuild() {
  let h = clamp((A - 23) / 28);
  h = h * h * (3 - 2 * h);
  for (const name in mature) {
    P[name] = mix(earlier[name] ?? 1, mature[name], h);
    uni["F_" + name].value = P[name];
  }
  if (!lit) uni.lamp.value.set(-0.84 * P.keyX, 0.53 * P.keyY, 0.78);
  seed = 321;
  updates = [];
  base.traverse((o) => o.geometry?.dispose());
  base.clear();
  O = clamp((A - 33) / 57);
  K = clamp((23 - A) / 15);
  adult = clamp((A - 14) / 8);
  uni.old.value = O;
  uni.young.value = K;
  let rowY, rowProfile;
  grid(
    base,
    wire ? 116 : scrubbing ? 186 : 510,
    wire ? 94 : scrubbing ? 182 : 439,
    (u, v) => {
      let y = -1.39 + 2.97 * v;
      if (y !== rowY) {
        rowY = y;
        rowProfile = profile(y);
      }
      return head((u - 0.5) * PI * 2, y, rowProfile);
    },
  );
  grid(base, 96, 55, (u, v) => {
    let a = (u - 0.5) * 2 * PI,
      y = -2.6 + 1.86 * v,
      w =
        (0.5 + 0.5 * P.neck) * 0.699 -
        0.09 * K +
        0.157 * g((y + 2.212) / 0.408) +
        0.011 * g((y + 0.89) / 0.38);
    return skin(
      w * sin(a),
      y,
      -0.17 +
        cos(a) *
          (w +
            0.065 +
            (0.008 + 0.019 * O) * cos(a * 8 + y * 2) +
            O * 0.014 * cos(a * 19 + sin(5 * y)) +
            0.029 * g((y + 1.58) / 0.193) * g(sin(a) / 0.184) +
            0.038 * g((abs(sin(a)) - 0.54 - 0.41 * (y + 1.61)) / 0.123)),
      P.neckShade * (0.531 + 0.559 * clamp((-y - 1.088) * 1.491)),
    );
  });
  grid(
    base,
    240,
    68,
    (u, v) => {
      let a = (u - 0.5) * 2 * PI,
        t = v * 2.3,
        w = 0.713 + t,
        y =
          -1.61 -
          0.19 * t -
          0.24 * t * t -
          0.429 * cos(a) * exp(-2.47 * t) +
          0.069 * g((t - 0.11) / 0.053) +
          0.003 * cos(203 * a) * g((t - 0.09) / 0.072);
      let b =
        1.203 +
        0.15 * sin(a * 34 + t) * sin(a * 7) +
        0.08 * sin(a * 63) +
        0.292 * g((t - 0.08) / 0.05) +
        0.119 * sin(107 * a) * g((t - 0.072) / 0.058);
      return [
        w * sin(a),
        y,
        -0.15 + (1.024 + t * 0.405) * cos(a),
        0.086 * b,
        0.091 * b,
        0.104 * b,
      ];
    },
    hair,
  );
  // Rounded rib binding across the neck opening.
  grid(
    base,
    288,
    16,
    (u, v) => {
      let a = (u - 0.5) * PI * 2,
        b = v * PI * 2;
      let q = 0.831 + 0.068 * cos(b),
        d = 1.112 + 0.087 * cos(b);
      let x = q * sin(a),
        y = -1.649 - 0.387 * cos(a) + 0.064 * sin(b) + 0.013 * cos(3 * a);
      let rib =
        1.12 + 0.129 * cos(a * 137) + 0.1 * cos(8 * b) - 0.11 * sin(15 * a);
      return [x, y, d * cos(a) - 0.15, 0.094 * rib, 0.101 * rib, 0.119 * rib];
    },
    hair,
  );
  let pts = [],
    cols = [];
  function strand(arr, col) {
    for (let j = 1; j < arr.length; j++) {
      pts.push(...arr[j - 1], ...arr[j]);
      cols.push(...col, ...col);
    }
  }
  for (let side of [-1, 1]) {
    seed = side === 1 ? 8701 : 334;
    eyes(side);
    grid(base, 100, 76, (u, t) => {
      let v = sin(t * PI),
        back = t > 0.5;
      let a = u * PI * 2,
        ca = cos(a),
        sa = sin(a),
        h = v * sa,
        l = v * ca,
        x =
          1.001 +
          0.181 * l * (1 + 0.057 * h) +
          0.052 * h -
          0.013 * g((h + 0.44) / 0.24) +
          0.021 * g((h + 0.64) / 0.282),
        y =
          -0.109 +
          (0.57 + 0.43 * P.earHeight) * (0.374 + 0.018 * O) * h +
          0.021 * l;
      let helix =
        g((v - 0.838) / 0.094) * (0.84 + 0.21 * sa) * clamp(1.34 + 1.6 * h);
      let concha = g((l + 0.109) / 0.336) * g((h + 0.043) / 0.343);
      let tragus = g((l + 0.448) / 0.196) * g((h + 0.079) / 0.151);
      let ridge =
        g((l - 0.313 + 0.62 * (h + 0.17) ** 2) / 0.148) *
        g((h - 0.042) / 0.527);
      let fork = g((h - 0.223 + 0.39 * l) / 0.105) * g(l / 0.322);
      let lob = g(l / 0.642) * g((h + 0.707) / 0.305);
      let edge = 0.077 - 0.143 * P.earDepth * l - 0.023 * h;
      if (back)
        return skin(
          (x - 0.109 * sqrt(max(0, 1 - v * v))) * side,
          y,
          edge - 0.151 * sqrt(max(0, 1 - v * v)),
          0.783,
          0.056,
        );
      let depth =
        (0.45 + 0.55 * P.cartilage) *
        (0.119 * helix +
          0.099 * ridge +
          0.078 * fork -
          0.057 * concha +
          0.149 * tragus +
          0.126 * (0.44 + 0.56 * P.lobe) * lob) *
        clamp((1 - v) * 21);
      return skin(
        (x +
          0.022 * helix +
          0.053 * tragus +
          0.029 * lob +
          0.028 * ridge +
          0.017 * fork) *
          side,
        y,
        edge + depth + 0.028 * sqrt(max(0, 1 - v * v)),
        0.7 +
          0.217 * helix +
          0.225 * ridge +
          0.16 * lob -
          0.465 * concha +
          0.164 * tragus,
        0.096 + 0.063 * concha,
      );
    });
    for (let i = 0; i < P.browDensity * 561 - 254 * K; i++) {
      let t = rand(),
        x = 0.158 + 0.557 * t + 0.092 * (rand() - 0.5),
        y =
          0.383 * P.browRise +
          side * 0.003 +
          P.arch * 0.065 * sin(t * PI * 0.864) +
          0.006 * sin(16 * t + side * 2) -
          0.054 * t +
          0.094 * (rand() + rand() - 1) * (1.23 - 0.846 * t);
      let l = 0.05 + 0.074 * rand(),
        col = 0.123 + 0.217 * rand() + O * 0.507 * rand();
      strand(
        [0, 0.16, 0.33, 0.5, 0.67, 0.84, 1].map((q) => {
          let X = x + l * q * (0.47 + t * 0.54),
            Y =
              y +
              q *
                (0.039 -
                  0.074 * t +
                  0.021 * sin(65 * t + side) +
                  0.004 * side) +
              0.011 * sin(q * PI);
          return [side * X, Y, front(X, Y) + 0.002 + 0.007 * sin(q * PI)];
        }),
        [col, col * 0.82, col * 0.69],
      );
    }
  }
  let grey = clamp((A - 32) / 38);
  for (let i = 0; i < (scrubbing ? 12300 : 21800); i++) {
    seed = scatter(i, 3249);
    let a = (rand() - 0.5) * PI * 2,
      t = abs(a),
      low =
        1.161 * P.hairline +
        0.024 * sin(6 * a) +
        0.012 * cos(25 * a) +
        0.479 * O +
        0.137 * O * cos(a) -
        1.013 * P.templeFade * clamp((t - 0.71) / 0.812) +
        0.041 * g((t - 1.327) / 0.136) +
        0.239 * rand() * rand() -
        0.073 * rand();
    if (rand() < O * 1.336 * g(t / 1.25)) continue;
    if (low > 1.577) continue;
    let y = mix(low, 1.578, pow(rand(), 1.23)),
      p = head(a, y),
      k =
        P.scalp * (rand() * 0.185 + 0.055) +
        (rand() < grey ? rand() * 0.426 + 0.098 : 0);
    let l =
        P.hairLength *
        (0.047 + rand() * 0.143) *
        (1 - 0.44 * O) *
        (0.55 + 0.46 * g(t / 1.3)),
      dx =
        l *
        (-0.24 +
          rand() * 1.31 -
          0.61 +
          sin(a) * 0.34 +
          0.37 * sin(14 * a + 10 * y)),
      dy = l * (cos(a) * 0.32 - 0.667 + rand() * 0.486 + 0.1 * cos(19 * a)),
      dz = l * (0.23 + rand() * 0.45) * cos(a);
    strand(
      (scrubbing
        ? [0, 0.36, 0.72, 1]
        : [0, 0.18, 0.36, 0.54, 0.72, 0.9, 1]
      ).map((q) => [
        p[0] + dx * q + sin(a) * 0.014 * sin(q * PI),
        y + dy * q - 0.016 * q * q + P.hairLift * 0.028 * sin(q * PI),
        p[2] + dz * q + 0.025 * P.hairLift * cos(a) * sin(q * PI),
      ]),
      [k, k * (0.75 + 0.21 * grey), k * (0.56 + 0.36 * grey)],
    );
  }
  for (let i = 0; i < (0.6 + 0.4 * P.stubble) * 20500 * adult; i++) {
    seed = scatter(i, 10437);
    let x = (rand() - 0.5) * 1.69,
      X = abs(x),
      y = -0.201 - rand() * 1.155,
      pr = profile(y);
    if (X > pr[0] * 0.97) continue;
    let rim =
      clamp((-y - 0.926 + X * 0.795) * 4.23) *
      clamp((X - 0.253) * 5.6) *
      clamp((0.92 - X) * 6);
    let jaw =
      clamp((-y - 0.792) * 6.8) * clamp((-0.007 - y - 0.809 + X * 0.092) * 7);
    let stash =
      g((y + 0.541 + 0.076 * X) / 0.059) *
      g(X / 0.329) *
      (0.64 + 0.31 * g((X - 0.132) / 0.103));
    let patch = g(X / 0.137) * g((y + 0.796) / 0.041);
    if (
      (abs(y + 0.658) < 0.084 && X < 0.36) ||
      rand() > max(rim, jaw, stash, patch) * 0.87
    )
      continue;
    let [root, _, z] = head(Math.asin(x / pr[0]), y, pr),
      k = 0.402 + rand() * 0.198 + grey * rand() * 0.235,
      l = rand() * 0.015 + 0.006;
    strand(
      [
        [root, y, z],
        [
          root + x * 0.007 + (rand() - 0.5) * 0.009,
          y - l,
          z + 0.005 + rand() * 0.004,
        ],
      ],
      [k, k * 0.782, k * 0.721],
    );
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("tint", new T.Float32BufferAttribute(cols, 3));
  geo.setAttribute(
    "normal",
    new T.Float32BufferAttribute(
      pts.map((q, i) => (i % 3 === 0 ? q : i % 3 === 2 ? 0.82 : q * 0.38)),
      3,
    ),
  );
  let lines = new T.LineSegments(geo, fibers);
  lines.visible = !wire && uni.mode.value === 0;
  base.add(lines);
}

const $ = (q) => document.querySelector(q);
let frozen = null,
  cut = 0.5;
const split = new T.Scene(),
  overlay = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ depthTest: false, depthWrite: false }),
  ),
  flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
flat.position.z = 1;
split.add(overlay);
const caster = new T.ShaderMaterial({
  uniforms: uni,
  vertexShader,
  side: T.DoubleSide,
  fragmentShader: "void main(){gl_FragColor=vec4(1.);} ",
});
function render() {
  if (!wire) {
    lightCam.position
      .copy(uni.lamp.value)
      .normalize()
      .multiplyScalar(6)
      .add(H.position);
    lightCam.lookAt(H.position);
    lightCam.updateMatrixWorld();
    uni.sunM.value.multiplyMatrices(
      lightCam.projectionMatrix,
      lightCam.matrixWorldInverse,
    );
    const wet = drops.visible,
      background = S.background;
    drops.visible = false;
    S.background = null;
    S.overrideMaterial = caster;
    R.setRenderTarget(shadowMap);
    R.render(S, lightCam);
    R.setRenderTarget(null);
    S.overrideMaterial = null;
    S.background = background;
    drops.visible = wet;
  }
  R.render(S, C);
  if (!frozen) return;
  R.setScissorTest(true);
  R.setScissor(0, 0, Math.round(innerWidth * cut), innerHeight);
  R.autoClear = false;
  R.clear();
  R.render(split, flat);
  R.autoClear = true;
  R.setScissorTest(false);
}
let zoom = 1,
  yaw = -0.166,
  pitch = 0.024,
  tx = 0,
  ty = 0,
  drag = null,
  aim = new V(),
  speed = new V(),
  last = 0,
  splash = -10,
  smiling = false,
  lit = 0,
  dirty = true,
  freeze = false;
function resize() {
  let aspect = innerWidth / innerHeight,
    h = max(2.19, 1.54 / aspect) / zoom;
  R.setPixelRatio(min(2, devicePixelRatio));
  R.setSize(innerWidth, innerHeight);
  Object.assign(C, {
    left: -h * aspect,
    right: h * aspect,
    top: h,
    bottom: -h,
  });
  C.updateProjectionMatrix();
}
onresize = () => {
  if (frozen) $("#compare").click();
  resize();
};
resize();
let drops = new T.InstancedMesh(
  new T.SphereGeometry(1, 8, 6),
  new T.MeshPhongMaterial({
    color: 0xb2e6fc,
    transparent: true,
    opacity: 0.31,
    shininess: 80,
    specular: 0xffffff,
  }),
  330,
);
let sun = new T.DirectionalLight(0xffffff, 3);
sun.position.set(-3, 4, 2);
S.add(drops, sun, new T.AmbientLight(0xffffff, 0.65));
drops.visible = false;
let water = [],
  dummy = new T.Object3D();
function pour() {
  splash = performance.now() / 1000;
  water = Array.from({ length: 330 }, () => [
    rand() * 6.283,
    rand(),
    rand(),
    rand(),
  ]);
  drops.visible = true;
}
function buttons(id, label, path, fn) {
  let el = document.createElement("button");
  el.id = id;
  el.title = label;
  el.setAttribute("aria-label", label);
  el.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="' +
    path +
    '"/></svg><span>' +
    label +
    "</span>";
  $(id === "save" ? "body" : "nav").append(el);
  el.onclick = () => fn(el);
}
buttons(
  "water",
  "潑水",
  "M12 2Q20 12 20 15A8 8 0 1 1 4 15Q4 12 12 2 M8 15Q8 18 11 19",
  pour,
);
buttons(
  "smile",
  "微笑",
  "M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0 M7 14Q12 21 17 14 M8 8v1 M16 8v1",
  (el) => el.classList.toggle("on", (smiling = !smiling)),
);
buttons(
  "light",
  "燈光",
  "M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  (el) => {
    lit = (lit + 1) % 3;
    uni.lamp.value.set(
      ...[
        [-0.84 * P.keyX, 0.53 * P.keyY, 0.78],
        [1, 0.28, 0.19],
        [-1, 0.12, -0.05],
      ][lit],
    );
    el.classList.toggle("on", !!lit);
  },
);
buttons(
  "mesh",
  "結構",
  "M12 2l10 6v9l-10 5-10-5V8z M2 8l10 6 10-6M12 14v8M12 2v12",
  (el) => {
    let m = (uni.mode.value = (uni.mode.value + 1) % 3);
    wire = m === 2;
    for (let mat of [eye, hair, flesh, lids]) mat.wireframe = wire;
    el.classList.toggle("on", !!m);
    el.querySelector("span").textContent = ["結構", "石膏", "線框"][m];
    dirty = true;
  },
);
let divider = document.createElement("div");
divider.id = "divider";
document.body.append(divider);
divider.onpointerdown = (e) => divider.setPointerCapture(e.pointerId);
divider.onpointermove = (e) => {
  if (divider.hasPointerCapture(e.pointerId)) {
    cut = clamp(e.clientX / innerWidth, 0.07, 0.93);
    divider.style.left = cut * 100 + "%";
  }
};
buttons("compare", "對照", "M12 2v20M8 5H3v14h5M16 5h5v14h-5", (el) => {
  if (frozen) {
    frozen.dispose();
    frozen = null;
    divider.style.display = "none";
    el.classList.remove("on");
    return;
  }
  let snap = document.createElement("canvas");
  snap.width = canvas.width;
  snap.height = canvas.height;
  snap.getContext("2d").drawImage(canvas, 0, 0);
  frozen = new T.CanvasTexture(snap);
  frozen.colorSpace = T.SRGBColorSpace;
  overlay.material.map = frozen;
  overlay.material.transparent = true;
  overlay.material.needsUpdate = true;
  cut = 0.5;
  divider.style.left = "50%";
  divider.style.display = "block";
  divider.dataset.label = A + " 歲";
  el.classList.add("on");
});
buttons("reset", "重設", "M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6", () => {
  if (frozen) $("#compare").click();
  yaw = pitch = tx = ty = 0;
  zoom = 1;
  resize();
  $("#temp").value = 0;
  $("#age").value = 36;
  $("#age").oninput();
  while (lit) $("#light").click();
  while (uni.mode.value) $("#mesh").click();
  if (smiling) $("#smile").click();
  splash = -10;
  aim.set(0, 0, 0);
});
buttons(
  "save",
  "拍照",
  "M3 7h5l2-3h4l2 3h5v13H3z M8 13a4 4 0 1 0 8 0a4 4 0 1 0 -8 0",
  () => {
    let a = document.createElement("a");
    S.background = new T.Color("#242c31");
    render();
    a.href = canvas.toDataURL();
    S.background = null;
    a.download = "Forma-" + A + ".png";
    a.click();
  },
);
$("#age").addEventListener("pointerdown", () => {
  scrubbing = true;
});
for (const action of ["pointerup", "pointercancel", "blur"])
  window.addEventListener(action, finishScrub, true);
$("#age").oninput = () => {
  A = +$("#age").value;
  $("output").textContent = A;
  dirty = true;
};
let ray = new T.Raycaster(),
  mouse = new T.Vector2();
function point(e) {
  mouse.set(
    (2 * e.clientX) / innerWidth - 1,
    1 - (2 * e.clientY) / innerHeight,
  );
  ray.setFromCamera(mouse, C);
}
canvas.onpointerdown = (e) => {
  point(e);
  canvas.setPointerCapture(e.pointerId);
  let obj = ray.intersectObject(base.children[0])[0],
    grab = obj && e.button === 0 && !e.shiftKey;
  if (grab) {
    speed.set(0, 0, 0);
    uni.pull.value.set(0, 0, 0);
    uni.hit.value.copy(H.worldToLocal(obj.point));
  }
  drag = { grab, x: e.clientX, y: e.clientY, yaw, pitch };
};
canvas.onpointermove = (e) => {
  point(e);
  if (!drag) return;
  let dx = ((e.clientX - drag.x) * 2 * C.top) / innerHeight,
    dy = ((drag.y - e.clientY) * 2 * C.top) / innerHeight;
  if (drag.grab)
    aim
      .set(dx, dy, Math.hypot(dx, dy) * 0.39)
      .applyQuaternion(H.quaternion.clone().invert())
      .clampLength(0, 0.58);
  else {
    yaw = clamp(drag.yaw + dx, -1.42, 1.42);
    pitch = clamp(drag.pitch - dy, -0.62, 0.62);
  }
};
canvas.onlostpointercapture = () => {
  drag = null;
  aim.set(0, 0, 0);
};
canvas.ondblclick = (e) => {
  point(e);
  if (zoom > 1.15) {
    zoom = 1;
    tx = ty = 0;
    resize();
    return;
  }
  let before = C.top;
  zoom = 2.65;
  resize();
  tx -= (mouse.x * (before - C.top) * innerWidth) / innerHeight;
  ty -= mouse.y * (before - C.top);
};
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onwheel = (e) => {
  let prev = C.top;
  zoom = clamp(zoom * exp(-e.deltaY * 0.001), 0.82, 4);
  resize();
  tx -= ((prev - C.top) * mouse.x * innerWidth) / innerHeight;
  ty -= (prev - C.top) * mouse.y;
  if (zoom <= 1) tx = ty = 0;
};
function draw(ms) {
  let t = ms / 1000,
    dt = min(0.05, t - last);
  last = t;
  if (dirty) {
    rebuild();
    dirty = false;
  }
  uni.idle.value = t;
  uni.aperture.value = mix(
    uni.aperture.value,
    (lit === 2 ? 0.438 : lit === 1 ? 0.393 : 0.351) + 0.009 * sin(0.92 * t),
    min(1, dt * 4),
  );
  let w = t - splash,
    heat = (uni.heat.value = +$("#temp").value / 100);
  uni.wet.value = clamp(1 - w / 5);
  let flinch = g((w - 0.17) / 0.19);
  H.rotation.set(
    pitch - 0.221 * flinch + 0.009 * sin(t * 1.44),
    yaw + 0.021 * sin(t * 0.83) + 0.011 * sin(t * 0.47),
    0.009 * cos(t * 0.79) - 0.011 * sin(0.413 * t),
  );
  H.position.set(
    tx + 0.009 * sin(44 * t) * max(0, -heat),
    ty + 0.206 + 0.012 * sin(1.84 * t),
    -0.2 * flinch,
  );
  let b = max(
    max(
      g(((t % 13.71) - 3.53) / 0.078),
      g(((t % 13.71) - 7.84) / 0.083),
      0.86 * g(((t % 13.71) - 8.19) / 0.071),
      g(((t % 13.71) - 12.84) / 0.086),
    ),
    clamp(1.94 * g((w - 0.287) / 0.347) + 0.54 * g((w - 0.774) / 0.097)),
    0.18 * abs(heat),
  );
  uni.elapsed.value = w;
  uni.look.value.lerp(
    new T.Vector2(
      mouse.x * 0.049 -
        0.042 * yaw +
        0.004 * Math.tanh(11 * sin(1.518 * t)) +
        0.0016 * sin(3.17 * t),
      mouse.y * 0.026 +
        0.003 * Math.tanh(8 * sin(1.151 * t)) +
        0.0014 * cos(2 * t) +
        0.034 * pitch,
    ),
    min(1, dt * 14),
  );
  b = max(b, 0.176 * uni.smile.value);
  if (abs(b - blink) > 0.002) {
    blink = b;
    for (let update of updates) update();
  }
  uni.smile.value = mix(uni.smile.value, Number(smiling), min(1, dt * 7));
  for (let i = 0; i < 5; i++) {
    let h = dt / 5;
    speed
      .addScaledVector(aim, h * 420)
      .addScaledVector(uni.pull.value, -h * 420)
      .multiplyScalar(exp(-h * (drag ? 28 : 15)));
    uni.pull.value.addScaledVector(speed, h);
  }
  if (w < 2) {
    water.forEach(([a, r, q, j], i) => {
      let d = (0.21 + w * 2.47) * r,
        l = 0.003 + 0.017 * j * j;
      dummy.position.set(
        cos(a) * d,
        0.19 + sin(a) * d + (1.17 + 0.71 * j) * w - 4.42 * w * w,
        1.32 + w * q * 2,
      );
      dummy.scale.set(l, l * (1 + w * 1.8), l);
      dummy.updateMatrix();
      drops.setMatrixAt(i, dummy.matrix);
    });
    drops.instanceMatrix.needsUpdate = true;
  } else drops.visible = false;
  render();
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
