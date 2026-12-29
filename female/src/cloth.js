// ============================================================================
// cloth.js — 深色圓領 T 恤：由軀幹 SDF 射線投影出的參數化曲面，織紋與皺褶在 shader 內生成
// ============================================================================
const CLOTH_VS=/*glsl*/`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aU;layout(location=3)in vec3 aK;uniform mat4 uVP;uniform float uBodyBreath,uChild;
uniform float uJaw;
${PROPO}
#ifndef DEPTH
out vec3 vW,vN,vU;
#endif
void main(){vec3 p=aP;float k=1.-.0*uChild;{vec3 c=aK,p0=aK;c.y=-6.+(c.y+6.)*.765;c.x*=.722*mix(1.,.90,smoothstep(80.,190.,abs(p0.x)));c.z=-88.+(p0.z+88.)*.76;c+=normalize(aN)*1.2;p=mix(p,c,uChild);}p=propo(p);p.z+=uBodyBreath*1.3*smoothstep(-190.,-270.,p.y);p.y+=uBodyBreath*.7;gl_Position=uVP*vec4(p,1.);
#ifndef DEPTH
vW=p;vN=aN;vU=aU;
#endif
}`;
const CLOTH_FS=/*glsl*/`in vec3 vW,vN,vU;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;uniform float uWet,uFrost,uFadeY;uniform vec3 uCloth;uniform int uView,uView2;uniform float uWipe;
#define VW (gl_FragCoord.y>uWipe?uView:uView2)

${LIGHT}${NOISE}
float hC(vec3 p,vec3 u){float th=u.x,s=u.y;float ang=th*150.;                       // u.x 角度(rad) u.y 距領口 mm
 vec3 q=vec3(th*.42,s*.0022,.3);vec4 a=n3(q),b=n3(vec3(th*1.1+.2,s*.0045,.7)),c=n3(p*.0032);
 float w=smoothstep(12.,60.,s);float ra=a.r*1.3+.4*c.g,rb=b.g*1.4+.3*c.r;float f=(1.-sqrt(ra*ra+.045))*2.3+(1.-sqrt(rb*rb+.06))*.8;return f*w*1.05+c.b*3.2*w;}
void main(){vec3 n=normalize(vN),V=normalize(uCam-vW);float s=vU.y;vec3 dx=dFdx(vW),dy=dFdy(vW);
 float e=.8;vec3 T=normalize(cross(vec3(0,1,0),n)),B=cross(n,T);float R=max(40.,length(vW.xz-vec2(0.,-85.)));
 float h0=hC(vW,vU),h1=hC(vW+T*e,vU+vec3(e/R,0.,0.)),h2=hC(vW+B*e,vU+vec3(0.,-e*1.05,0.));vec2 g=vec2(h1-h0,h2-h0)/e;
 float band=smoothstep(19.6,19.,s)*smoothstep(-2.,0.,s);float px=length(dx)+length(dy);float fd=smoothstep(.46,.16,px);
 // 針織紋：V 字線圈
 vec2 k=vec2(vU.x*R/.95,s/.75);float kn=(abs(fract(k.x)-.5)*2.);float v=fract(k.y+kn*.55);float loop=smoothstep(.0,.35,v)*smoothstep(1.,.6,v)*smoothstep(1.,.65,kn)*.8;
 g.x+=band*cos(vU.x*430.)*.26*smoothstep(1.0,.35,px)+(1.-band)*(kn-.5)*.30*fd;g.y+=(1.-band)*(v-.5)*.35*fd;
 float seam=exp(-pow((s-20.2)/.9,2.));g.y+=(s-20.2)*seam*.7;float st=exp(-pow((s-23.5)/.45,2.))*smoothstep(.2,.5,abs(fract(vU.x*R/3.2)-.5));
 vec3 N=normalize(n-T*g.x-B*g.y);float fz=n3(vW*.09).r*.5+n3(vW*.31).g*.5;
 vec3 alb=uCloth*(1.+.35*fz)*(1.+.45*(loop-.4)*fd*(1.-band));{float X=vU.x*R;vec4 y1=n3(vec3(X*.085,s*.010,.13)),y2=n3(vec3(X*.034,s*.060,.57)),y3=n3(vW*.011);alb*=max(.35,1.+(1.-.6*band)*(.20*y1.r+.08*y2.g+.10*y3.b));   // 混紡紗線的直向色差與棉絮感
  float ov=smoothstep(20.4,20.9,s)*smoothstep(23.4,22.8,s),tk=smoothstep(.22,.5,abs(fract(X/1.9+s*.10)-.5)*2.);alb*=1.-ov*mix(.42,-.30,tk)*smoothstep(2.,.6,px);}
 alb*=1.-.55*seam;alb+=exp(-pow((s-27.)/.45,2.))*smoothstep(.2,.5,abs(fract(vU.x*R/3.2)-.5))*uCloth*.8*fd;float wn=n3(vW*.0042).g*.8+n3(vW*.013).r*.45+n3(vW*.045).b*.12,wm=uWet>.01?smoothstep(-.20,.26,wn+uWet*1.5-.95+.25*smoothstep(90.,20.,s)):0.;alb*=1.-.50*wm;
 float ao=smoothstep(-6.,3.,s)*.85+.15;ao*=mix(.45,1.,smoothstep(0.,70.,s+30.*abs(sin(vU.x*.5))));ao*=clamp(.62+h0*.13,.4,1.1);
 vec3 irr=ambient(N)*ao,sp=vec3(0.);float nv=max(dot(N,V),.04);
 for(int i=0;i<4;i++){if(dot(uLC[i],vec3(1.))<1e-4)continue;vec3 L=normalize(uLP[i]-vW);float nl=dot(N,L);float vs=i==2?1.:lightVis(i,vW,n,L,1.5).x*smoothstep(.02,.42,dot(n,L));irr+=uLC[i]*clamp((nl+.15)/1.15,0.,1.)*(i==0?mix(.13,1.,vs):vs)*mix(1.,ao,.5);
  if(nl>0.){vec3 h=normalize(L+V);float nh=max(dot(N,h),0.),sn=sqrt(max(0.,1.-nh*nh));float D=(2.+1./.45)*pow(sn,1./.45)/6.2832;sp+=uLC[i]*D/(4.*(nl+nv-nl*nv))*nl*vs*.021*(1.+.5*fz);sp+=uLC[i]*D_ggx(nh,mix(.55,.42,wm))*.016*nl*vs*(1.+.1*wm);}}
 if(uFrost>.01){float up=smoothstep(.05,.6,n.y+.2);vec4 sg=snowG(vW,n,uFrost*up*(.16+.62*smoothstep(.35,.8,.5+.5*n3(vW*.016).g)));alb=mix(alb,vec3(.86,.89,.93),sg.w);irr*=mix(1.,.62+.5*clamp(dot(sg.xyz,normalize(uLP[0]-vW)),0.,1.),sg.w);}
 if(VW==5){vec2 q=vec2(vU.x*24.,s/8.),f=abs(fract(q)-.5)/max(fwidth(q),1e-4);irr=vec3(.012)+vec3(.45,.5,.55)*max(clamp(1.1-f.x,0.,1.),clamp(1.1-f.y,0.,1.))*.5;alb=vec3(1.);sp*=0.;}if(VW==1){alb=vec3(.62,.62,.60);sp*=0.;}if(VW==2){irr=vec3(1.);sp*=0.;}if(VW==3){irr=N*.5+.5;alb=vec3(1.);sp*=0.;}
 float fo=smoothstep(uFadeY,uFadeY+70.,vW.y);   // 下緣淡入背景，拉遠時看不到裁切邊
 o0=vec4(irr*fo,0.);o1=vec4(alb*fo,fo);o2=vec4(sp*fo,1.);}`;
class Cloth{
 static progs(){return{p:new Prog('cloth',CLOTH_VS,CLOTH_FS),pd:new Prog('clothD','#define DEPTH\n'+CLOTH_VS,DEPTH_FS)};}
 constructor(){const NS=vnoise(11),B=sdfAt(58),torso=(x,y,z)=>B.body(x,y,z);const C=[0,-285+TORSO_UP,-86],nt=256,ns=110,P=[],U=[],I=[];
  // 領口：平滑的橢圓環，前低後高
  const collar=th=>{const c=Math.cos(th),q=Math.sin(th),r=1/Math.hypot(q/90,c/(c>0?70:67)),y=-169+TORSO_UP-34*c+1.0*Math.cos(2*th);return Math.atan2(r,y-C[1]);};
  const cache=[];for(let i=0;i<=nt;i++)cache.push(collar(-Math.PI+i/nt*2*Math.PI));
  const sm=cache.map((_,i)=>{let s=0;for(let k=-14;k<=14;k++)s+=cache[(i+k+nt)%nt]*(15-Math.abs(k));return s/225;});
  for(let j=0;j<=ns;j++)for(let i=0;i<=nt;i++){const th=-Math.PI+i/nt*2*Math.PI,ph0=sm[i%nt];const t=(j-4)/(ns-4),in_=j<4;const ph=in_?ph0:ph0+(2.05-ph0)*Math.pow(t,1.25);const d=[Math.sin(th)*Math.sin(ph),Math.cos(ph),Math.cos(th)*Math.sin(ph)];
   let r=20;for(let k=0;k<60;k++){const v=torso(Math.abs(C[0]+d[0]*r),C[1]+d[1]*r,C[2]+d[2]*r);if(v>-.05)break;r+=Math.max(.4,-v*.8);}
   const off=in_?[-5,-3,-.5,1.6][j]:2.6;P.push(C[0]+d[0]*(r+off),C[1]+d[1]*(r+off)-(in_?(3-j)*(3-j)*1.1:0),C[2]+d[2]*(r+off));U.push(th,0,0);}
  const W=nt+1;for(let it=0;it<10;it++){const c=P.slice();for(let j=0;j<=ns;j++)for(let i=0;i<nt;i++){const k=(j*W+i)*3,l=(j*W+(i+nt-1)%nt)*3,q=(j*W+(i+1)%nt)*3,u=(Math.max(4,j-1)*W+i)*3,v=(Math.min(ns,Math.max(4,j+1))*W+i)*3;for(let a=0;a<3;a++)P[k+a]=j<=4?.5*c[k+a]+.25*(c[l+a]+c[q+a]):.4*c[k+a]+.15*(c[l+a]+c[q+a]+c[u+a]+c[v+a]);}for(let j=0;j<=ns;j++)for(let a=0;a<3;a++)P[(j*W+nt)*3+a]=P[j*W*3+a];}
  // 布料繃緊跨過鎖骨與斜方肌間的凹陷：領口附近沿環向多次平滑，之後再推出皮膚外
  for(let j=0;j<50;j++){const nI=Math.round(170*Math.pow(1-Math.max(0,j-4)/46,2));for(let it=0;it<nI;it++){const c=P.slice(j*W*3,(j+1)*W*3);for(let i=0;i<nt;i++)for(let a=0;a<3;a++)P[(j*W+i)*3+a]=.5*c[i*3+a]+.25*(c[(i+nt-1)%nt*3+a]+c[(i+1)%nt*3+a]);for(let a=0;a<3;a++)P[(j*W+nt)*3+a]=P[j*W*3+a];}}
  {const g=[0,0,0,0];for(let rd=0;rd<7;rd++){if(rd)for(let j=0;j<44;j++)for(let it=0,ni=Math.round(16*(1-sstep(8,44,j)));it<ni;it++){const c=P.slice(j*W*3,(j+1)*W*3);for(let i=0;i<nt;i++)for(let a=0;a<3;a++)P[(j*W+i)*3+a]=.5*c[i*3+a]+.25*(c[(i+nt-1)%nt*3+a]+c[(i+1)%nt*3+a]);for(let a=0;a<3;a++)P[(j*W+nt)*3+a]=P[j*W*3+a];}
   for(let i=0;i<P.length/3;i++){const j=i/W|0,mn=j<8?1.7:2.4;for(let it=0;it<(j<3?0:4);it++){const k=i*3,d=B.d(P[k],P[k+1],P[k+2]);if(d>mn)break;B.grad(P[k],P[k+1],P[k+2],.5,g);const s=(mn-d)/Math.max(g[3],.5);for(let a=0;a<3;a++)P[k+a]+=g[a]*s;}}}}
  for(let i=0;i<W;i++){let s=0;for(let j=0;j<=ns;j++){const k=(j*W+i)*3;if(j<4)s=-(4-j)*1.2;else if(j===4)s=0;else s+=Math.hypot(P[k]-P[k-W*3],P[k+1]-P[k-W*3+1],P[k+2]-P[k-W*3+2]);U[k+1]=s;}}
  // 領口羅紋略微凸起
  for(let j=4;j<=ns;j++)for(let i=0;i<W;i++){const k=(j*W+i)*3,s=U[k+1];const b=1.3*(1-sstep(18,20,s))*sstep(-1,3,s);P[k+1]+=b;}
  // 幾何皺褶：肩線往外拉出的長褶，加上縫線旁的短抽皺
  for(let j=5;j<=ns;j++)for(let i=0;i<W;i++){const k=(j*W+i)*3,s=U[k+1],th=-Math.PI+(i%nt)/nt*2*Math.PI,cx=Math.cos(th)*2.6,cz=Math.sin(th)*2.6;if(s<19)continue;
   const rg=v=>{const q=Math.max(0,1-Math.abs(v)*2.6);return q*q;};const a=rg(NS(cx*1.15+3,cz*1.15,s*.0075)),b=rg(NS(cx*2.3+9,cz*2.3+4,s*.011+2)),pk=NS(cx*7.5+1,cz*7.5,s*.03+5);
   const w=sstep(24,80,s),h=(a*7.6+b*4.2)*w+pk*1.2*sstep(19,26,s)*sstep(62,30,s);const l=Math.hypot(P[k],P[k+2]+86)||1;P[k]+=P[k]/l*h*.6;P[k+2]+=(P[k+2]+86)/l*h*.8;P[k+1]+=h*.45*Math.abs(Math.sin(th));}
  for(let j=0;j<ns;j++)for(let i=0;i<nt;i++){const a=j*W+i;I.push(a,a+W,a+1,a+1,a+W,a+W+1);}
  const N=new Float32Array(P.length);for(let t=0;t<I.length;t+=3){const[a,b,c]=[I[t]*3,I[t+1]*3,I[t+2]*3];const u=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],v=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],n=V3.cross(u,v);for(const q of[a,b,c])for(let k=0;k<3;k++)N[q+k]+=n[k];}
  for(let j=0;j<=ns;j++){const a=j*W*3,b=(j*W+nt)*3;for(let k=0;k<3;k++)N[a+k]=N[b+k]=N[a+k]+N[b+k];}
  const PK=[];{const o=[0,0,0],e=[0,0,0];const P0=P.slice();for(let i=0;i<P.length;i+=3){const n=V3.norm([N[i],N[i+1],N[i+2]]),t1=V3.norm(V3.cross(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0])),t2=V3.cross(n,t1),p=P0.slice(i,i+3);PK.push(...femWarp(...p,o,KIDFEM));femWarp(...p,o);const a=V3.sub(femWarp(...V3.add(p,V3.mul(t1,.4)),e),o),b=V3.sub(femWarp(...V3.add(p,V3.mul(t2,.4)),e),o);let m=V3.norm(V3.cross(a,b));for(let k=0;k<3;k++){P[i+k]=o[k];N[i+k]=m[k];}}}
  this.yb=P[(ns*W+nt/2)*3+1];
  this.v=gl.createVertexArray();gl.bindVertexArray(this.v);[P,N,U,PK].forEach((d,i)=>{vbo(new Float32Array(d));gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0);});const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);this.n=I.length;gl.bindVertexArray(null);
  Object.assign(this,Cloth.progs());}
 fy(k){return mix(this.yb,-6+(this.yb+6)*.765,k)+3;}
 draw(U,sh){(sh?this.pd:this.p).use({uCloth:[.026,.036,.043],uFadeY:this.fy(U.uKid),...U,uChild:U.uKid});gl.bindVertexArray(this.v);gl.drawElements(gl.TRIANGLES,this.n,gl.UNSIGNED_INT,0);}
}
