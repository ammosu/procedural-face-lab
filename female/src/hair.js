// ============================================================================
// hair.js — 毛髮：每一根都是獨立的曲線（髮際細毛、眉毛、睫毛、汗毛；長髮見 longhair.js），以實例化三角帶繪製
// ============================================================================
const KIND={scalp:0,beard:1,brow:2,lash:3,vellus:4};
function buildHair(G,density=1){
 const A=G.A,R=A.r,I=G.I,r=rng(991),ns=vnoise(5),out={st:[],p8:[],p24:[],p58:[],p90:[]},cnt=[0,0,0,0,0];
 const J=a=>(r()-.5)*2*a;const nrm=V3.norm;
 const push=(k,rest,ages,n,D0,D1,len,w,loss,rnd,gb)=>{const s=out.st;s.push(rest[0],rest[1],rest[2],n[0],n[1],n[2],D0[0],D0[1],D0[2],D1[0],D1[1],D1[2],len,w,k,rnd,loss,gb);AGES.forEach((a,i)=>out['p'+a].push(...ages[i]));cnt[k]++;};
 const interp=(t,u,v)=>{const a=I[t]*8,b=I[t+1]*8,c=I[t+2]*8,w=1-u-v;const f=(B,o)=>[B[a+o]*w+B[b+o]*u+B[c+o]*v,B[a+o+1]*w+B[b+o+1]*u+B[c+o+1]*v,B[a+o+2]*w+B[b+o+2]*u+B[c+o+2]*v];return{p:AGES.map(q=>f(A[q],0)),n:nrm(f(R,3))};};
 const long=[];const buckets=[[],[],[],[],[]]; // 依種類分桶，確保可用 instance 範圍做 LOD
 for(let t=0;t<I.length;t+=3){const a=I[t]*8,b=I[t+1]*8,c=I[t+2]*8;const x=(R[a]+R[b]+R[c])/3,y=(R[a+1]+R[b+1]+R[c+1])/3,z=(R[a+2]+R[b+2]+R[c+2])/3;if(y<-165)continue;
  const ux=R[b]-R[a],uy=R[b+1]-R[a+1],uz=R[b+2]-R[a+2],vx=R[c]-R[a],vy=R[c+1]-R[a+1],vz=R[c+2]-R[a+2];const area=.5*Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);const ax=Math.abs(x);
  if(z>-20&&z<28&&y<-52&&y>-94&&ax<27&&(x/25.5)**2+((y+70.6)/18)**2+((z+2)/21)**2<1.03)continue; // 口腔內壁
  const nz=(R[a+5]+R[b+5]+R[c+5])/3,ny=(R[a+4]+R[b+4]+R[c+4])/3,ao=R[a+6];
  const isEar=ax>70&&z<-60&&z>-125&&y<29&&y>-66&&(R[a+7]<15||(ax-78)*.868+(z+88)*.497>-9&&Math.hypot((-(ax-78)*.497+(z+88)*.868+4+.12*(y+13))/17,(y+14)/33)<1);const th=Math.atan2(x,z+75),N1=ns(x*.09,y*.09,z*.09),N2=ns(x*.3+9,y*.3,z*.3);
  const kinds=[];if(ao<.12)continue;
  if(!isEar){const tm=sstep(.45,.9,Math.abs(th))*sstep(1.55,1.2,Math.abs(th));const d=hairDist(y,th)+N1*(3.2+2.5*tm)+N2*(2.2+2.2*tm);const fr=sstep(-40,0,z)*sstep(20,45,y);const ds=clamp((d+2+3*tm+5*fr)/(9+9*tm+13*fr),0,1);if(ds>0&&y>-66){const hd=hairDist(y,th);kinds.push([0,1.15*ds*ds*(3-2*ds)*Math.max(sstep(16,4,hd),x<0&&z>-100?1.25*sstep(40,20,y):0)]);if(hd>.5&&!(z>-82&&y<(x>0?16:4)))kinds.push([5,1.22*sstep(.5,9,hd)*(1+.5*sstep(14,2,Math.abs(x-partX(z)))*sstep(60,85,y))*(1+1.1*Math.exp(-((x+4)**2+(z+104)**2)/700)*sstep(60,85,y))]);}
  }
  if(y>-135&&z>-75&&ao>.25&&!(ax<30.5&&y<lipTop(ax)+.6&&y>lipBot(ax)-.6&&z>5)){const lx=ax-32;const e3=Math.hypot(lx,y,z);if(e3>14.6)kinds.push([4,.34*(.16+.84*sstep(19,31,e3))]);}
  if(isEar&&ao>.3)kinds.push([4,.5]);
  for(const[k,dn]of kinds){let m=area*dn*density;m=(m|0)+(r()<m-(m|0)?1:0);for(let q=0;q<m;q++){let u=r(),v=r();if(u+v>1){u=1-u;v=1-v;}const h=interp(t,u,v),p=h.p[2],n=h.n;if(k===5)long.push({p,a:h.p,n,th});else buckets[k].push([p,h.p,n,th]);}}}
 const rl=rng(4711);for(const b of[...buckets,long]){const q=b===long?rl:r;for(let i=b.length-1;i>0;i--){const j=q()*(i+1)|0;[b[i],b[j]]=[b[j],b[i]];}} // 洗牌 → 取前 N 根即可均勻降載
 const tang=(d,n)=>{const k=V3.dot(d,n);return nrm(V3.sub(d,V3.mul(n,k)));};
 const W=[9,86,-130];
 for(const[p,ages,n,th]of buckets[0]){const[x,y,z]=p;const sd_=x>partX(z)?1:-1;let t=nrm([sd_*.9,.15-.5*sstep(20,-20,y),-.75]);const sideW=sstep(45,72,Math.abs(x));const c1=ns(x*.16+3,y*.16,z*.16),c2=ns(x*.16,y*.16+7,z*.16),c3=ns(x*.42+1,y*.42,z*.42);t=nrm([t[0]*(1-.5*sideW)+J(.15)+c1*.42*(1-.5*sstep(50,85,y)),t[1]-.55*sideW-.15+J(.15)+c2*.42*(1-.5*sstep(50,85,y)),t[2]+.35+J(.15)+c3*.3]);t=tang(t,n);
  const nearEar=x<0?sstep(-46,-64,z)*sstep(16,2,y)*sstep(-100,-84,z):0;if(x<0&&y<34&&z>-100&&z<-30)t=tang(nrm([-.1+J(.12),.12-.55*sstep(8,-22,y)-1.5*nearEar+J(.12)+c2*.2,-1+.55*nearEar]),n);const lift=mix(.62,.40-.2*sstep(-20,10,y),sideW)+J(.16)+c3*.16;const D0=nrm(V3.add(V3.mul(n,lift),t)),D1=nrm(V3.add(V3.mul(n,lift*.55),V3.add(t,[J(.2),J(.2)-.1,J(.2)])));
  // 落髮年齡：前額髮線、鬢角凹陷、頭頂逐漸後退
  const dh=y-hairlineY(th),deg=Math.abs(th)*57.3;let loss=130;if(deg<64&&z>-60){const temple=Math.exp(-Math.pow((deg-33)/13,2));loss=14+dh*(1.42-.62*temple)+r()*24;loss=Math.max(loss,mix(6,60,sstep(12,-24,z+6*ns(x*.12,y*.12+4,z*.12)+3*c3))+r()*28);}
  const top=sstep(70,98,y);if(top>0)loss=Math.min(loss,mix(130,52+r()*r()*58,top));const crown=Math.hypot(x,y-92,z+122);if(crown<46)loss=Math.min(loss,48+crown*.55+r()*26);if(loss>90)loss=78+r()*70;
  const top2=sstep(50,85,y);push(0,p,ages,n,D0,D1,(3.2+7.5*r()*r())*(.45+.55*sstep(-4,8,hairDist(y,th)))*(1-.5*nearEar),.045+.030*r(),200,r(),top2*.25+.35*ns(x*.05,y*.05,z*.05)+.42*c3+.30*c1);}
 for(const[p,ages,n]of buckets[4]){let t=[p[0]*.012+J(.5),-.8+J(.4),J(.4)];if(p[1]>20)t=[p[0]*.02+J(.4),.2+J(.5),0];t=tang(t,n);push(4,p,ages,n,nrm(V3.add(V3.mul(n,.55),t)),nrm(V3.add(V3.mul(n,.15),t)),.7+1.3*r()*r(),.028+.014*r(),200,r(),0);}
 // --- 眉毛：以 (x,y) 查三角形 ---
 const bin=new Map();for(let t=0;t<I.length;t+=3){const a=I[t]*8;if(R[a+2]<-30||R[a+1]<1||R[a+1]>46)continue;const b=I[t+1]*8,c=I[t+2]*8;if((R[a+5]+R[b+5]+R[c+5])<.3)continue;const x0=Math.floor(Math.min(R[a],R[b],R[c])/2),x1=Math.floor(Math.max(R[a],R[b],R[c])/2),y0=Math.floor(Math.min(R[a+1],R[b+1],R[c+1])/2),y1=Math.floor(Math.max(R[a+1],R[b+1],R[c+1])/2);for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){const k=i*1000+j;(bin.get(k)||bin.set(k,[]).get(k)).push(t);}}
 const loc=(x,y)=>{const L=bin.get(Math.floor(x/2)*1000+Math.floor(y/2));if(!L)return null;let best=null;for(const t of L){const a=I[t]*8,b=I[t+1]*8,c=I[t+2]*8;const d=(R[b]-R[a])*(R[c+1]-R[a+1])-(R[c]-R[a])*(R[b+1]-R[a+1]);if(Math.abs(d)<1e-6)continue;const u=((x-R[a])*(R[c+1]-R[a+1])-(R[c]-R[a])*(y-R[a+1]))/d,v=((R[b]-R[a])*(y-R[a+1])-(x-R[a])*(R[b+1]-R[a+1]))/d;if(u<-.01||v<-.01||u+v>1.01)continue;const h=interp(t,u,v);if(!best||h.p[2][2]>best.p[2][2])best=h;}return best;};
 const bc=crv([[11.5,14.4],[20,16.8],[30,19.9],[41,22.0],[50,19.8],[58.5,14.4]],60);
 for(const s of[-1,1])for(let i=0;i<2050;i++){const u=Math.pow(r(),1.08),q=bc[Math.min(60,Math.round(u*60))],q2=bc[Math.min(60,Math.round(u*60)+1)],q1=bc[Math.max(0,Math.round(u*60)-1)];const wd=mix(7.6,5.6,u)*Math.pow(Math.max(0,Math.sin(Math.PI*clamp(u*.80+.15,0,1))),.42)*(1-.42*sstep(.68,1,u));let e=((r()+r()+r()+r())/2-1)*1.25;const stray=r()<.12;if(stray)e*=e<0?1.15:1.7;if(r()<.75*sstep(.72,1,u)||r()<.72*sstep(.26,0,u))continue;
  const tx=q2[0]-q1[0],ty=q2[1]-q1[1],tl=Math.hypot(tx,ty)||1;const x=q[0]-ty/tl*e*wd+J(.6),y=q[1]+tx/tl*e*wd+J(.5);if(y<lidUp(x-32)+5.4+1.2*r())continue;const h=loc(x*s,y);if(!h)continue;const n=h.n;
  // 眉頭朝上、眉身朝外，上緣向下、下緣向上收束
  const up=mix(1.25,-.12,sstep(0,.34,u))-e*.50*sstep(.12,.4,u);let t=nrm([s*(tx/tl+.05),ty/tl+up+J(.22),J(.1)]);const c0=ns(x*.5*s,y*.5,3);t=nrm([t[0]+c0*.25,t[1]+c0*.5,t[2]]);if(stray)t=nrm([t[0]+J(.6),t[1]+J(.7),0]);t=tang(t,n);const cl=J(.28)*(e<-.4?.4:1);
  const D0=nrm(V3.add(V3.mul(n,.42+.25*r()),t)),D1=nrm(V3.add(V3.mul(n,.10+J(.12)),V3.add(t,[s*.35,-.30*sstep(.1,.5,u)+cl,0])));push(2,h.p[2],h.p,n,D0,D1,(3.8+3.0*Math.sin(Math.PI*clamp(u*.8+.12,0,1)))*(.50+.46*r())*(stray?(e<0?.8:1.02+(r()<.16?.55:0)):1)*(1-.3*sstep(.75,1,u)),.042+.022*r(),Math.abs(e)*(stray?1.3:1),r(),.04+(stray?.4:0)+.35*sstep(.55,1,u));}
 // --- 睫毛 ---
 for(const s of[-1,1]){let cu=.1,cN=0,cJ=0,cL=1;for(let i=0;i<215;i++){if(cN<=0){cN=1+(r()*4.2|0);cu=.10+.89*(i+cN*.5+J(1.1))/215;cJ=J(.26);cL=.72+.42*r();}cN--;const du0=J(.0125),u=clamp(cu+du0,.10,.99),lx=mix(EYE.xi,EYE.xo,u),y=lidUp(lx)+.35+.5*r(),R0=14.0,z=Math.sqrt(Math.max(R0*R0-lx*lx-y*y,2));const p=[s*(32+lx),y,z],n=nrm([s*lx,y,z]);const fan=lx/15;const cl=cJ*.8-du0*9+J(.13);const D0=nrm([s*(fan*.55+cl*.6),-.12+J(.12),1]),D1=nrm([s*(fan*.95+cl),1.30+J(.30),.95]);push(3,p,[p,p,p,p],n,D0,D1,(6.3+4.0*Math.sin(Math.PI*Math.pow(u,1.25)*.9))*cL*(.62+.48*r()),.080+.036*r(),200,r(),-.5);}
  for(let i=0;i<58;i++){const u=.20+.77*((i+r()*.6+.9*ns(i*.9,s,2)+.5)/59),lx=mix(EYE.xi,EYE.xo,u),y=lidLo(lx)-1.35-.4*r(),R0=14.0,z=Math.sqrt(Math.max(R0*R0-lx*lx-y*y,2));const p=[s*(32+lx),y,z],n=nrm([s*lx,y,z]);const fan=lx/15;const cl=J(.3);push(3,p,[p,p,p,p],n,nrm([s*(fan*.6+cl*.5),-.25,1]),nrm([s*(fan*.9+cl),-1.0,.5]),(2.8+1.9*u)*(.5+.7*r()),.066,200,r(),-.4);}}
 const sum=[];let o=0;for(const k of[0,1,2,3,4]){sum.push([o,cnt[k]]);o+=cnt[k];} // 順序：0,1,4,2,3（依推入順序）
 return{long,n:o,st:new Float32Array(out.st),pos:{8:new Float32Array(out.p8),24:new Float32Array(out.p24),58:new Float32Array(out.p58),90:new Float32Array(out.p90)},cnt};}
const HAIR_VS=/*glsl*/`
layout(location=0)in vec3 aR;layout(location=1)in vec3 aN;layout(location=2)in vec3 aD0;layout(location=3)in vec3 aD1;layout(location=4)in vec4 aQ;layout(location=5)in vec2 aL;layout(location=6)in vec3 aPA;layout(location=7)in vec3 aPB;
uniform mat4 uVP;uniform vec3 uCam;uniform float uMorph,uAge,uPxK,uGray,uLenS,uLenB,uWMul,uSeg,uShadow,uHairOn,uBeardOn,uWetH,uFluff;uniform vec4 uWindH;
${DEFORM}
out vec3 vW,vT,vNr;out vec4 vI;flat out vec4 vK;out float vSide;
float hs(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){float t=float(gl_VertexID>>1)/uSeg,sd=float(gl_VertexID&1)*2.-1.;int k=int(aQ.z+.5);float rnd=aQ.w;
 float len=aQ.x;float vis=1.,cz=hs(rnd*17.3);if(k==0)cz=clamp(cz*.8+.1+aL.y*(.24+.14*smoothstep(-20.,40.,aR.z))*smoothstep(30.,55.,uAge),0.,1.);
 if(k==0){vis=smoothstep(-2.5,2.5,aL.x-uAge)*uHairOn*step(hs(rnd*6.3),1.-.52*smoothstep(62.,90.,uAge));len*=uLenS*mix(1.,.80,smoothstep(50.,26.,uAge))*(1.+.55*smoothstep(52.,22.,uAge)*smoothstep(50.,85.,aR.y))*(1.-.12*smoothstep(48.,22.,uAge)*smoothstep(-40.,20.,aR.z))*(1.-.30*smoothstep(22.,9.,uAge))*(1.-.26*smoothstep(40.,16.,uAge)*smoothstep(38.,-12.,aR.y))*(1.+uFluff*(hs(rnd)-.3))*(1.-smoothstep(60.,88.,uAge)*.18);}
 else if(k==1){vis=uBeardOn*step(hs(rnd*4.7),mix(1.,.15,smoothstep(62.,86.,uAge))*mix(.85,1.,smoothstep(22.,46.,uAge)));len*=uLenB*mix(.72,1.,smoothstep(20.,50.,uAge));}
 else if(k==2){vis=(1.-smoothstep(-.12,.12,aL.x-mix(.46,1.75,smoothstep(8.,60.,uAge))))*mix(.72,1.,step(hs(rnd*3.1),smoothstep(6.,20.,uAge)))*step(hs(rnd*7.7),mix(1.,.62,smoothstep(60.,90.,uAge)));len*=mix(.72,1.,smoothstep(8.,24.,uAge))*(1.+.55*smoothstep(50.,88.,uAge)*step(.72,hs(rnd*5.3)));}
 else if(k==3){len*=mix(1.04,.94,smoothstep(8.,40.,uAge))*mix(.86,1.,smoothstep(8.,18.,uAge))*(1.-.25*smoothstep(60.,90.,uAge));}
 if(vis<.02){gl_Position=vec4(2.,2.,2.,0.);vW=vT=vNr=vec3(0.);vI=vec4(0.);vK=vec4(0.);vSide=0.;return;}
 len*=mix(.35,1.,vis);
 vec3 p=mix(aPA,aPB,uMorph);vec3 w0,d0,d1,nr;
 if(k==0){w0=headXf(p,aR);vec4 q=uHeadQ;float lay=max(smoothstep(1.3,3.,uLenS),.85*smoothstep(40.,15.,uAge)*(.55+.45*hs(rnd*5.7)));vec3 cc=floor((aR+3.*vec3(sin(aR.y*.31),sin(aR.z*.27),sin(aR.x*.29))+2.6*(vec3(hs(rnd*3.7),hs(rnd*8.3),hs(rnd*15.1))-.5))/3.6);vec3 cd=(cc+.5)*3.6-(aR+3.*vec3(sin(aR.y*.31),sin(aR.z*.27),sin(aR.x*.29)));cd-=aN*dot(cd,aN);float ch=dot(cc,vec3(1.37,7.13,3.71));cz=mix(cz,hs(ch+3.3),.40*smoothstep(48.,20.,uAge));vec3 cj=(vec3(hs(ch),hs(ch+5.1),hs(ch+9.7))-.5)*max(smoothstep(48.,20.,uAge),1.15*uWetH);len*=mix(1.,.55+.6*hs(ch+2.3)+.25*hs(rnd*21.7),smoothstep(48.,20.,uAge));vec3 a0=normalize(aD0+cj*.35-aN*dot(aD0,aN)*.45*lay),a1=normalize(aD1+cj*.75-aN*dot(aD1,aN)*.95*lay+vec3(0.,-.22*lay,.12*lay*smoothstep(40.,80.,aR.y))+cd*(.22*smoothstep(46.,20.,uAge)+.42*uWetH));d0=rotQ(q,a0);d1=rotQ(q,a1);nr=rotQ(q,aN);if(uWetH>0.){d0=normalize(mix(d0,d0-nr*dot(d0,nr)*.55,uWetH));d1=normalize(mix(d1,d1-nr*(dot(d1,nr)*.8-.04)+rotQ(q,cross(aN,cross(vec3(0.,-.25,0.),aN))),uWetH));}}
 else{vec3 D0=aD0,D1=aD1;if(k==2){float yb=smoothstep(50.,22.,uAge),ib=exp(-pow((abs(aR.x)-19.)/10.,2.))*yb;D1+=vec3((hs(rnd*31.7)-.5)*.7*yb,ib*(.35+.75*hs(rnd*11.3))+(hs(rnd*3.3)-.5)*.45*yb,0.);D0.y+=.45*ib;len*=1.+.34*ib;}float rs=k==3?.15:.6;vec3 of[4]=vec3[4](vec3(0.),D0,D1,aN),dq[4];int dn=uAge<-1.?3:4;for(int i=0;i<dn;i++)dq[i]=deform(p+of[i],aR+of[i]*(i==3?.5:rs));w0=dq[0];d0=normalize(dq[1]-w0);d1=normalize(dq[2]-w0);nr=normalize(dq[3]-w0);if(k==3&&D1.y>0.){float bk=smoothstep(.35,1.,aR.x<0.?uBlink.x:uBlink.y);vec4 hq=uHeadQ;d0=normalize(mix(d0,rotQ(hq,normalize(vec3(D0.x*.8,-.95,.62))),bk*.9));d1=normalize(mix(d1,rotQ(hq,normalize(vec3(D1.x*1.1,-.55,.80))),bk*.9));}}
 float wl=uWindH.w*(k==0?1.:k==2?.35:.0);if(wl>0.){float f=sin(uTime*31.+dot(aR,vec3(.21,.17,.13))+rnd*2.5)*.35+.8;vec3 wv=uWindH.xyz-nr*min(dot(uWindH.xyz,nr),0.);d0=normalize(d0+wv*wl*f*.35);d1=normalize(d1+wv*wl*f*1.1+nr*.12);}
 float tt=t*t;vec3 c=w0+len*(d0*(t-.5*tt)+d1*.5*tt)-nr*.12;vec3 T=normalize(mix(d0,d1,t));
 vec3 V=uCam-c;float dist=length(V);V/=dist;vec3 S=normalize(cross(T,V));float px=dist*uPxK;
 float wd=aQ.y*uWMul*(k==3?mix(1.,.12,t*t)*(1.+.95*smoothstep(45.,14.,uAge)*smoothstep(4.,18.,uAge)):k==2?mix(1.,.10,t*t)*(1.+.22*smoothstep(50.,24.,uAge)):k==0?1.-.4*t*t*t:1.-.25*t);float w1=max(wd,px*.95);if(uShadow>0.)w1=max(wd*2.,.16);
 float g=clamp(uGray+aL.y*(k==0?.30+.18*smoothstep(-20.,40.,aR.z):.55)*smoothstep(.02,.45,uGray),0.,1.2)*smoothstep(25.,36.,uAge);float gray=step(hs(rnd*13.7+.3)+.002,(k==1?mix(g*g,1.,smoothstep(62.,84.,uAge)):g*g)*(k==2?mix(.17,.50,smoothstep(62.,88.,uAge)):k==3?0.:k==4?0.:1.));
 if(k==0)cz=min(1.6,cz*(1.+.9*smoothstep(26.,9.,uAge)*smoothstep(60.,5.,aR.y)));vW=c;vT=T;vNr=nr;vI=vec4(t,wd/w1,vis,float(k));vK=vec4(gray,hs(rnd*9.1),cz,0.);vSide=sd;
 gl_Position=uVP*vec4(c+S*sd*w1*.5,1.);}`;
const HAIR_FS=/*glsl*/`in vec3 vW,vT,vNr;in vec4 vI;flat in vec4 vK;in float vSide;
#ifdef LONGH
#define HLG true
in float vOc;
#else
const float vOc=1.;
#define HLG false
#endif
layout(location=0)out vec4 o0;uniform vec3 uHairC;uniform float uSmp;uniform float uWetH,uAge,uFrost;uniform int uView,uView2;uniform float uWipe;
#define VW (gl_FragCoord.y>uWipe?uView:uView2)

${LIGHT}
// 髮絲專用陰影：固定半徑 5 次取樣，以指數衰減近似光線穿過髮束的透射（比通用軟陰影便宜約 7 倍，也比較柔和）
float hairVis(sampler2D m,mat4 M,vec4 nf,vec3 w){vec4 c=M*vec4(w,1.);vec3 q=c.xyz/c.w*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;float ph=ign(gl_FragCoord.xy+uFr*5.588238+vK.y*61.)*6.2831853,sr=(HLG?8.:4.2)*nf.z/c.w,s=0.,ex=HLG?.115:.17;for(int i=0;i<5;i++){float d=linZ(textureLod(m,q.xy+vogel(i,5,ph)*sr,0.).r,nf);s+=exp(-max(0.,c.w-d-1.5)*ex);}return s*.2;}
void main(){int k=int(vI.w+.5);bool lg=k==5;if(lg)k=0;vec3 T=normalize(vT),V=normalize(uCam-vW),N=normalize(vNr);
 vec3 dark=uHairC*mix(.65,1.45,vK.y)*mix(vec3(1.),vec3(1.28,1.15,1.06),smoothstep(22.,8.,uAge)*smoothstep(.35,.10,uHairC.x))*mix(vec3(1.),vec3(1.10,.96,.90),smoothstep(46.,26.,uAge));float lt=smoothstep(.10,.35,uHairC.x);if(k==1)dark*=mix(mix(vec3(.62,.50,.42),vec3(.50,.47,.45),lt),mix(vec3(1.9,1.35,.95),vec3(1.25,1.18,1.1),lt),vK.z);if(k==2)dark*=mix(mix(vec3(.62,.46,.33),vec3(.46,.43,.40),lt),vec3(2.0,1.40,.92),vK.z*smoothstep(12.,60.,uAge))*mix(1.,.62,smoothstep(20.,8.,uAge));if(k==3)dark=vec3(.026,.018,.012)*(1.+1.8*smoothstep(18.,8.,uAge));if(k==0)dark*=lg?mix(.70,1.40,vK.z)*mix(.86,1.22,smoothstep(40.,230.,vK.w)):mix(.55,1.,vK.z);if(k==0&&!lg)dark*=1.+smoothstep(.45,1.,vI.x)*mix(.6,.35,max(smoothstep(24.,55.,uAge),smoothstep(.10,.35,uHairC.x)));vec3 white=mix(vec3(.40,.365,.325),vec3(1.,.95,.87),vK.z*vK.z);vec3 c=mix(dark,white,vK.x);if(k==4)c=vec3(.42,.32,.22);if(k<3)c*=mix(1.,k==0?.40:.62,uWetH);
 if(uFrost>.0&&k!=3&&k!=4)c=mix(c,vec3(.85,.88,.92),uFrost*step(vK.z,mix(.65,.34,smoothstep(50.,24.,uAge)))*smoothstep(mix(.2,.45,smoothstep(50.,24.,uAge)),1.,vI.x)*.8);
 float ao=lg?mix(.35,1.,smoothstep(0.,26.,vK.w))*mix(.34,1.18,vOc):k==0?mix(.10,1.,smoothstep(0.,.85,vI.x))*mix(.6,1.25,vK.z):k==3?1.:mix(.65,1.,vI.x);
 if(lg)ao=pow(ao,1.+.75*max(lt,vK.x*.45));vec3 aoC=vec3(ao);if(lg)aoC=mix(aoC,pow(aoC,vec3(.74,.84,1.0)),lt*(1.-vK.x));   // 淺色髮內部多重散射：暗處偏暖、不會發黑
 vec3 col=(ambient(normalize(N+.4*V))*1.0)*c*aoC;
 float gz=lg?mix(.38,1.,smoothstep(.02,.42,dot(N,V))):1.;   // 頭頂輪廓的掠射亮塊收斂
 for(int i=0;i<4;i++){if(dot(uLC[i],vec3(1.))<1e-4)continue;vec3 L=uLP[i]-vW;L=normalize(L);float tl=dot(T,L),tv=dot(T,V);float sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv));
  
  vec3 wo=lg?vW+N*1.2+L*1.5:vW+(k==0?N*2.2+L*3.5:k==2?N*1.4+L*4.5:N*.8+L*(i==3?2.:.5));float vs=i==0?hairVis(uSM0,uSVP[0],uSNF[0],wo):i==1?hairVis(uSM1,uSVP[1],uSNF[1],wo):i==3?hairVis(uSM2,uSVP[2],uSNF[2],wo):1.;
  float nl=dot(N,L);float wrap=clamp((nl+.45)/1.45,0.,1.);
  float dif=sl*.30*wrap;float jt=lg?(vK.y-.5)*.16*(1.-.7*uWetH):0.,tj=clamp(tl-.05*float(lg)+jt,-1.,1.);float cs=sqrt(max(0.,1.-tj*tj))*sv-tj*tv;float r1=pow(max(cs,0.),mix(70.,190.,uWetH));float ts=tl+.12+jt*.8,tvs=tv+.12;float cs2=sqrt(max(0.,1.-ts*ts))*sqrt(max(0.,1.-tvs*tvs))-ts*tvs;float r2=pow(max(cs2,0.),14.);
  float fw=pow(max(dot(-L,V),0.),4.)*.8;
  col+=uLC[i]*(lg?mix(vs,sqrt(vs),lt*.30*(1.-vK.x)):vs)*aoC*(c*dif*1.35+(k==3?.3:1.)*(lg?vec3(1.20,.96,.74)*1.5:vec3(1.))*vec3(.045*(k==0?mix(.85,1.,smoothstep(18.,50.,uAge)):1.)+.050*uWetH+.16*vK.x*(k==1?9.0*vK.z*vK.z*vK.z:3.4*vK.z*vK.z+.5*vK.z))*r1*wrap*gz+sqrt(c)*c*r2*(lg?.62:.40)*wrap+c*fw*.42*smoothstep(-.4,.3,nl+.3));}
 if(k==1)col*=1.+.9*vK.x*vK.z;if(k==0)col*=mix(1.15+.12*smoothstep(45.,20.,uAge),lg?1.25:2.05,vK.x);
 float a=vI.y*vI.z;if(k==4)a*=.55;if(k==3||k==2)a*=smoothstep(1.,.93,vI.x);
 if(VW!=0&&VW!=4)discard;
 if(!(dot(col,vec3(1.))<500.))col=vec3(0.);if(!(a>0.))discard;

#ifdef SMASK
 float sd=vK.y*37.+vK.z*91.+uFr*3.17;int m=0;for(int i=0;i<8;i++){vec3 q=fract(vec3(gl_FragCoord.xy,sd+float(i)*7.7)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);if(fract((q.x+q.y)*q.z)<a)m|=1<<i;}if(m==0)discard;gl_SampleMask[0]=m;a=1.;
#else
 {vec3 q=fract(vec3(gl_FragCoord.xy,vK.y*37.+vK.z*91.+uFr*3.17)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);a=clamp(a*(k==2?1.9:1.3)+(fract((q.x+q.y)*q.z)-.5)*.3,0.,1.);if(a<.02)discard;}   // 備援：逐根抖動，讓細毛能累積
#endif
 o0=vec4(clamp(col,0.,20.),clamp(a,0.,1.));}`;
class HairGPU{
 static progs(sm){return{prog:new Prog('hair',HAIR_VS,HAIR_FS,sm?'#extension GL_OES_sample_variables:require\n#define SMASK\n':''),progD:new Prog('hairD',HAIR_VS,'void main(){}')};}
 constructor(H){this.H=H;this.st=vbo(H.st);this.p={};for(const a of AGES)this.p[a]=vbo(H.pos[a]);this.va={};const sm=!!gl.getExtension('OES_sample_variables');this.smask=sm;const p=HairGPU.progs(sm);this.prog=p.prog;this.progD=p.progD;}
 vao(a,b,first){const k=a+'_'+b+'_'+first;if(this.va[k])return this.va[k];const v=gl.createVertexArray();gl.bindVertexArray(v);const at=(bf,l,n,st,off)=>{gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,off+first*st);gl.vertexAttribDivisor(l,1);};const s=72;at(this.st,0,3,s,0);at(this.st,1,3,s,12);at(this.st,2,3,s,24);at(this.st,3,3,s,36);at(this.st,4,4,s,48);at(this.st,5,2,s,64);at(this.p[a],6,3,12,0);at(this.p[b],7,3,12,0);return this.va[k]=v;}
 groups(){const c=this.H.cnt;return{scalp:[0,c[0]],beard:[c[0],c[1]],vellus:[c[0]+c[1],c[4]],brow:[c[0]+c[1]+c[4],c[2]],lash:[c[0]+c[1]+c[4]+c[2],c[3]]};}
 draw(R,U,lod,shadow){const p=shadow?this.progD:this.prog,g=this.groups();const go=(n,seg,f,wm=1)=>{const[o,c]=g[n],m=Math.floor(c*f);if(m<1)return;p.use({...U,uSeg:seg,uWMul:wm});gl.bindVertexArray(this.vao(R.kA,R.kB,o));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(seg+1)*2,m);};
  gl.disable(gl.CULL_FACE);if(shadow){this.long?.draw(R,U,true);if(shadow===2)return;go('lash',5,1);return;}
  if(U.uHairOn>.01)this.long?.draw(R,U,false);
  // 依畫面上每公釐的像素數降載：根數減少、寬度等比補回，遠看密度不變
  const pm=1/Math.max(1e-6,U.uPxK*1450),far=clamp((5.2-pm)/2.2,0,1),fs=1-.36*far;
  go('scalp',far>.5?3:4,lod.scalp??fs,1/fs);const fv=(lod.vellus||0)*(1-.7*far);if(fv>0)go('vellus',2,fv,1/(1-.7*far));go('brow',7,1);go('lash',9,1);}
}
