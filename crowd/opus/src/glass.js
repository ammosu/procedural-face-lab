// ============================================================================
// glass.js — 一杯水：逐像素解析光線追蹤（外壁、內壁、杯底、水面的折射與反射），直接折射後方已完成的畫面
// ============================================================================
const GLASS_FS=/*glsl*/`in vec2 vUv;layout(location=0)out vec4 o;uniform sampler2D uC;uniform vec2 uPx;uniform vec3 uCam,uGP,uGA,uGW,uGT,uGF;uniform vec4 uGD,uGR;uniform float uGV,uGK;uniform mat4 uVP,uV;uniform vec2 uTan;uniform vec3 uLP[4];uniform vec3 uLC[4];uniform vec3 uAmbU,uAmbD;uniform float uTime;
// 局部座標：y 沿杯軸。uGD=(杯底外徑, 杯高, 壁厚, 底厚)，uGR=(外徑斜率, 水位, 波紋, 未用)
float R0(float y){return uGD.x+uGR.x*y;}float R1(float y){return R0(y)-uGD.z*mix(1.9,1.,smoothstep(0.,uGD.w*2.6,y-uGD.w));}
vec3 gW;                                                                     // 水面法線（局部）
float wl(vec3 p){return dot(p-vec3(0.,uGR.y,0.),gW)+uGR.z*(sin(p.x*.21+uTime*9.)+sin(p.z*.26-uTime*7.3))*.5;}
int med(vec3 p){float r=length(p.xz);if(p.y<0.||p.y>uGD.y||r>R0(p.y))return 0;if(p.y>uGD.w&&r<R0(p.y)-uGD.z)return uGR.y>uGD.w+.5&&wl(p)<0.?2:0;return 1;}
float ior(int m){return m==0?1.:m==1?1.50:1.333;}
void cone(vec3 p,vec3 d,float a,inout float t,inout vec3 n,int id,inout int hit){ // r=a+k*y
 float k=uGR.x,q=a+k*p.y;float A=dot(d.xz,d.xz)-k*k*d.y*d.y,B=dot(p.xz,d.xz)-q*k*d.y,C=dot(p.xz,p.xz)-q*q;float D=B*B-A*C;if(D<0.||abs(A)<1e-6)return;D=sqrt(D);
 for(int s=0;s<2;s++){float u=(-B+(s==0?-D:D))/A;if(u<.02||u>t)continue;vec3 h=p+d*u;if(h.y<(id==1?uGD.w:0.)||h.y>uGD.y)continue;t=u;hit=id;n=normalize(vec3(h.x,-k*(a+k*h.y),h.z));}}
float box2(vec3 d,vec3 L,vec2 s,float e){vec3 l=normalize(L);float c=dot(d,l);if(c<=0.)return 0.;vec3 r=normalize(cross(vec3(0.,1.,0.),l)),u=cross(l,r);vec2 q=abs(vec2(dot(d,r),dot(d,u))/c);return smoothstep(s.x+e,s.x-e,q.x)*smoothstep(s.y+e,s.y-e,q.y);}
vec3 env(vec3 d,vec3 w){vec3 c=mix(uAmbD,uAmbU,smoothstep(-.4,.7,d.y))*1.2+uAmbU*3.*smoothstep(.15,.9,d.y);c+=uLC[0]*5.5*box2(d,uLP[0]-w,vec2(.17,.75),.03);c+=uLC[1]*4.*box2(d,uLP[1]-w,vec2(.09,.80),.02);c+=uLC[2]*5.*box2(d,uLP[2]-w,vec2(.30,.12),.08);c+=uLC[3]*2.5*pow(max(dot(d,normalize(uLP[3]-w)),0.),400.);return c;}
vec3 scene(vec3 w,vec3 d,mat3 M){ // 出射光線：與臉所在的平面相交後取樣畫面
 float f=dot(d,uGF);if(f>-.12)return env(d,w)*.8+uAmbU*.3;float t=dot(uGT-w,uGF)/f;vec3 p=w+d*max(t,0.);vec4 c=uVP*vec4(p,1.);if(c.w<1.)return uAmbU*.3;vec2 u=c.xy/c.w*.5+.5;vec2 q=abs(u-.5);float in_=smoothstep(.62,.48,max(q.x,q.y));u=1.-abs(1.-abs(u));return texture(uC,clamp(u,.002,.998)).rgb*mix(.55,1.,in_);}
vec4 trace(vec2 uv,mat3 M){
 vec3 dw=normalize(transpose(mat3(uV))*vec3((uv*2.-1.)*uTan,-1.));vec3 p=(uCam-uGP)*M,d=dw*M;p+=d*max(0.,-dot(p,d)-uGD.y*1.5);
 vec3 acc=vec3(0.),th=vec3(1.);int m=0;bool any_=false;
 for(int i=0;i<9;i++){float t=1e5;int hit=0;vec3 n=vec3(0.,1.,0.);
  cone(p,d,uGD.x,t,n,3,hit);cone(p,d,uGD.x-uGD.z,t,n,1,hit);
  if(abs(d.y)>1e-5){float u=-p.y/d.y;vec3 h=p+d*u;if(u>.02&&u<t&&length(h.xz)<uGD.x){t=u;hit=4;n=vec3(0.,1.,0.);}
   u=(uGD.w-p.y)/d.y;h=p+d*u;float ri=R0(uGD.w)-uGD.z;if(u>.02&&u<t&&length(h.xz)<ri){t=u;hit=5;float a=length(h.xz)/ri;n=normalize(vec3(-h.xz/ri*.35*a*a,1.).xzy);}
   u=(uGD.y-p.y)/d.y;h=p+d*u;float l=length(h.xz);if(u>.02&&u<t&&l<R0(uGD.y)&&l>R0(uGD.y)-uGD.z){t=u;hit=6;float a=(l-R0(uGD.y)+uGD.z*.5)/(uGD.z*.5);n=normalize(vec3(h.xz/l*a*1.1,1.).xzy);}}
  if(uGR.y>uGD.w+.5){float dn=dot(d,gW);if(abs(dn)>1e-5){float u=-dot(p-vec3(0.,uGR.y,0.),gW)/dn;vec3 h=p+d*u;if(u>.02&&u<t&&h.y>uGD.w&&h.y<uGD.y&&length(h.xz)<R0(h.y)-uGD.z){t=u;hit=7;vec2 e=vec2(cos(h.x*.21+uTime*9.)*.21,cos(h.z*.26-uTime*7.3)*.26)*uGR.z*.5;float me=exp(-(R0(h.y)-uGD.z-length(h.xz))/1.6)*.7;n=normalize(gW+vec3(e.x,0.,e.y)-vec3(h.x,0.,h.z)/max(length(h.xz),1.)*me);}}}
  if(hit==0)break;any_=true;
  vec3 h=p+d*t;if(m==1)th*=exp(-t*vec3(.0042,.0018,.0026));else if(m==2)th*=exp(-t*vec3(.0012,.0004,.0003));
  int m2=med(h+d*.06);if(m2==m){p=h+d*.03;continue;}
  float e=ior(m)/ior(m2);vec3 N=dot(n,d)>0.?-n:n;float ci=min(1.,-dot(N,d));float f0=(1.-e)/(1.+e);f0*=f0;float F=f0+(1.-f0)*pow(1.-ci,5.);vec3 rf=refract(d,N,e);
  if(dot(rf,rf)<.01){d=reflect(d,N);p=h+N*.03;continue;}
  if(m==0||m2==0){vec3 rl=M*reflect(d,N);if(i<6)acc+=th*F*env(rl,uGP+M*h)*(m==0?1.:.34);}
  th*=1.-F;d=rf;p=h+d*.03;m=m2;}
 if(!any_)return vec4(0.);
 return vec4(acc+th*scene(uGP+M*p,normalize(M*d),M),1.);}
void main(){vec3 c=texture(uC,vUv).rgb;vec4 b=uGK*vec4(1.);
 vec3 dw=normalize(transpose(mat3(uV))*vec3((vUv*2.-1.)*uTan,-1.));vec3 mid=uGP+uGA*uGD.y*.5,oc=uCam-mid;float bb=dot(oc,dw),R=uGD.y*.5+uGD.x*.72;if(uGV<.004||bb*bb-dot(oc,oc)+R*R<0.){o=vec4(c,1.);return;}
 vec3 x=normalize(cross(uGA,uGF)),z=cross(x,uGA);mat3 M=mat3(x,uGA,z);gW=normalize(uGW*M);
 vec4 s=vec4(0.);for(int i=0;i<8;i++){vec2 q=vec2((float(i)+.5)/8.-.5,fract(float(i)*.375+.0625)-.5)*1.25;vec4 r=trace(vUv+q*uPx,M);r.rgb=min(r.rgb,vec3(14.));s+=r.a>0.?r:vec4(c,0.);}
 o=vec4(mix(c,s.rgb*.125,uGV),1.);}`;
class Glass{ // 杯子的位置、傾斜、水面晃動與潑出動作
 constructor(){this.pos=new Spring3(150,20);this.tilt=new Spring(120,13);this.slX=new Spring(60,2.6);this.slZ=new Spring(60,2.6);this.v=0;this.fill=.74;this.t=-1;this.h=[innerWidth*.74,innerHeight*.62];this.a=[0,1,0];this.side=1;this.rip=0;}
 throwAt(cb){if(this.t>=0)return false;this.t=0;this.cb=cb;return true;}
 step(dt,app,on,S){const ax=app.axes(),k=clamp(S.fov/11,.42,1),z=330;this.k=k;this.v+=((on?1:0)-this.v)*Math.min(1,dt*7);if(!on&&this.v<.01){this.v=0;this.init=false;return;}
  const sc=app.screenTo(this.h[0],this.h[1],z),side=this.h[0]>=innerWidth*.5?1:-1;if(this.t<0)this.side=side;
  let tx=0,push=[0,0,0],th=0;
  if(this.t>=0){this.t+=dt;const t=this.t;th=t<.13?-.35*sstep(0,.13,t):t<.42?mix(-.35,1.28,sstep(.13,.24,t)):mix(1.28,0,sstep(.42,1.3,t));tx=th;const u=sstep(.10,.24,t)*(1-sstep(.38,.6,t)),aw=sstep(.36,.75,t)*(1-sstep(1.9,2.6,t));push=V3.add(V3.mul(ax.r,-this.side*22*u*k),V3.mul(ax.u,26*u*k));push=V3.add(push,V3.add(V3.mul(ax.r,this.side*150*aw*k),V3.mul(ax.u,-60*aw*k)));
   if((this.tilt.x>.95||t>.40)&&this.cb){const c=this.cb;this.cb=null;c(this.mouth());this.fill=0;}
   if(t>1.7){this.fill=Math.min(.74,this.fill+dt*.75);this.rip=1.2;if(this.fill>=.74)this.t=-1;}}
  const off=V3.add(V3.mul(ax.r,this.side*30*k),V3.mul(ax.u,-78*k));const tg=V3.add(V3.add(sc,off),push);if(!this.init){this.pos.s.forEach((s,i)=>{s.x=tg[i];s.v=0;});this.init=true;}
  this.pos.set(tg);const p0=this.pos.s.map(s=>s.v);this.p=this.pos.step(dt);const v=this.pos.s.map(s=>s.v),acc=V3.mul(V3.sub(v,p0),1/Math.max(dt,.004));
  const vr=V3.dot(v,ax.r);this.tilt.k=this.t>=0?420:120;this.tilt.d=this.t>=0?30:13;this.tilt.t=tx+clamp(-vr*this.side*.00035,-.22,.22);const a=this.tilt.step(dt);
  this.slX.t=clamp(-V3.dot(acc,ax.r)*.00006,-.4,.4);this.slZ.t=clamp(-V3.dot(acc,ax.u)*.00003,-.2,.2);this.slX.step(dt);this.slZ.step(dt);this.rip=Math.max(this.rip*Math.exp(-dt*1.6),clamp(V3.len(v)*.0012,0,.9));
  const c=Math.cos(a),s=Math.sin(a);const up=V3.norm(V3.add(V3.mul(ax.u,.96),V3.mul(ax.f,.16)));this.a=V3.norm(V3.add(V3.mul(up,c),V3.add(V3.mul(ax.r,-this.side*s*.8),V3.mul(ax.f,-Math.max(0,s)*.62))));
  this.w=V3.norm([ax.r[0]*this.slX.x+ax.u[0]*this.slZ.x*.3,1,ax.r[2]*this.slX.x+ax.u[2]*this.slZ.x*.3]);}
 mouth(){return V3.add(this.p,V3.mul(this.a,118*this.k));}
 uniforms(cam){const k=this.k,H=118*k;return{uGP:this.p,uGA:this.a,uGW:this.w,uGF:[cam.view[2],cam.view[6],cam.view[10]],uGD:[30*k,H,2.3*k,9*k],uGR:[.062,this.fill>.09?this.fill*H:0,this.rip*k,0],uGV:this.v,uGK:0};}
}
