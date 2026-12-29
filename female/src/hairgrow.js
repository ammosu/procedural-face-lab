// ============================================================================
// hairgrow.js — 長髮的生長計算（純 CPU，可在 worker 執行，不佔用主執行緒）：髮際線表、髮流、碰撞、分束、遮蔽烘焙
// ============================================================================
const HTH=[[0,62],[9,62.5],[18,61],[27,57],[35,50.5],[43,42.5],[51,36],[60,24],[67,8],[72,-7],[77,-17],[86,-22],[91,-19],[94,0],[98,22],[108,24],[113,8],[119,-15],[128,-44],[140,-60],[180,-64]];
function hairlineY(th){th=Math.abs(th)*180/Math.PI;for(let i=0;i<HTH.length-1;i++)if(th<=HTH[i+1][0]){const t=(th-HTH[i][0])/(HTH[i+1][0]-HTH[i][0]);return mix(HTH[i][1],HTH[i+1][1],t*t*(3-2*t)*.5+t*.5);}return-64;}
// 到髮際線的近似垂直距離（鬢角處髮際線近乎直立，不能只看高度差）
function hairDist(y,th){const s=(hairlineY(th+.03)-hairlineY(th-.03))/.06/82;return(y-hairlineY(th))/Math.sqrt(1+s*s);}
function vnoise(seed){const r=rng(seed),N=32,g=new Float32Array(N*N*N);for(let i=0;i<g.length;i++)g[i]=r()*2-1;const at=(x,y,z)=>g[((x&31)*32+(y&31))*32+(z&31)];return(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);const L=(p,q,t)=>p+(q-p)*t;return L(L(L(at(i,j,k),at(i+1,j,k),a),L(at(i,j+1,k),at(i+1,j+1,k),a),b),L(L(at(i,j,k+1),at(i+1,j,k+1),a),L(at(i,j+1,k+1),at(i+1,j+1,k+1),a),b),c);};}
const LH={N:24,W:2040,PART:-15,CUT:-119,END:-186,COVER:34,OCC:.05};           // 每根控制點數、貼圖寬度、髮線 x、預設／最長髮尾高度
class HairGrid{ // 3 mm 均勻距離場（x 對稱）
 constructor(g){Object.assign(this,g);}
 at(x,y,z){x=Math.abs(x);const h=this.h,a=clamp(x/h,0,this.nx-1.01),b=clamp((y-this.y0)/h,0,this.ny-1.01),c=clamp((z-this.z0)/h,0,this.nz-1.01),i=a|0,j=b|0,k=c|0,u=a-i,v=b-j,w=c-k,V=this.V,nx=this.nx,s=nx*this.nz,p=j*s+k*nx+i;
  const L=q=>(V[q]*(1-u)+V[q+1]*u);return(L(p)*(1-w)+L(p+nx)*w)*(1-v)+(L(p+s)*(1-w)+L(p+s+nx)*w)*v;}
 // 覆蓋耳朵的一側改用平滑的包絡面，髮絲直接滑過整個耳廓，不會印出耳朵的形狀
 sd(x,y,z){const d=this.at(x,y,z);if(!this.cover){if(y>34||y<-60||Math.abs(x)<60)return d;
  // 露耳側：3 mm 網格留不住薄薄的耳殼，另以貼合耳平面的橢球補上，髮絲才會繞過耳朵而不穿出
  const px=Math.abs(x)-79,pz=z+88,w=px*.8678+pz*.4969,u=-px*.4969+pz*.8678;return Math.min(d,sdEll(u,y+11,w,0,0,1,23.5,38.5,11.5));}return smin(d,sdEll(Math.abs(x),y,z,64,-24,-90,31,84,45),18);}
 grad(p,o){const e=2.2;const[x,y,z]=p;let a=this.sd(x+e,y,z)-this.sd(x-e,y,z),b=this.sd(x,y+e,z)-this.sd(x,y-e,z),c=this.sd(x,y,z+e)-this.sd(x,y,z-e);const l=Math.hypot(a,b,c)||1;o[0]=a/l;o[1]=b/l;o[2]=c/l;return o;}}
const hairAxes=()=>{const h=3,r=(a,n)=>Float32Array.from({length:n},(_,i)=>a+i*h);return{h,nx:52,ny:136,nz:102,y0:-262,z0:-222,ax:{xp:r(0,52),Y:r(-262,136),Z:r(-222,102)}};};
const partX=z=>LH.PART*(1-.55*sstep(-40,-112,z))+1.6*Math.sin(z*.13); // 髮線往頭頂漸漸回到中央，且不是死板直線
function unwarp(q){const p=q.slice(),o=[0,0,0];for(let i=0;i<9;i++){femWarp(p[0],p[1],p[2],o);for(let k=0;k<3;k++)p[k]+=q[k]-o[k];}return p;}
// 臉部前緣：髮絲允許到達的最大 z；勾到耳後的一側必須從耳廓上方繞到後面
function faceEdge(x,y,tuck){const low=sstep(-48,-86,y),rim=sstep(20,64,Math.abs(x)),top=mix(22,6,rim);return tuck?mix(mix(top,-104,sstep(54,16,y)),-66,low):mix(mix(top,-20,sstep(58,4,y)),-10,low);}
// 勾到耳後的髮絲前後錯開，成為一片而不是全部擠過同一點
const earFan=(y,sd)=>30*sd*sstep(62,26,y)*sstep(-95,-30,y);
// 分工單位是「大束」：同一束的髮絲由同一個 worker 計算，亂數以髮絲／髮束編號為種子，因此結果與 worker 數量無關
// Q：{n, a:24 歲髮根位置, py:靜止高度, th:方位角}；w／W：第幾份／共幾份
function growLong(Q,g,w,W){
 let r=rng(2024);const ns=vnoise(17),N=LH.N,n=Q.n,ids=[],oA=[],oK=[],oS=[],oP=[],seedOf=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>1)||1;},pa=[],G3=[0,0,0],o=[0,0,0];
 // 依頭皮位置分束：同束髮絲往尾端逐漸靠攏
 const cells=new Map(),STEP=6.5;
 const march=(R0,side,seed,jit,tk=side<0)=>{const p=R0.slice(),P=[p.slice()],hi=sstep(-25,92,R0[1]),frontR=sstep(-45,5,R0[2])*sstep(20,50,R0[1]);
  const lay=1.6+6.6*hi*(.55+.45*seed)+3.6*hi*jit,tuck=tk;                              // 越高的髮根覆在越外層
  g.grad(p,G3);const bk=sstep(-38,-122,R0[2]),wr=V3.norm([R0[0]+4+side*5*sstep(-114,-100,R0[2]),0,Math.min(R0[2]+104,0)]);let d=V3.norm([mix(side,wr[0],bk),.10-.4*(1-hi)+.42*frontR,mix(-.42+.10*frontR,wr[2],bk)]);
  if(tuck&&R0[2]>-80&&R0[1]<60)d=V3.norm([side*.35,.05+.55*sstep(44,12,R0[1]),-1]);
  {const k=V3.dot(d,G3);d=V3.norm(V3.add(V3.sub(d,V3.mul(G3,k)),V3.mul(G3,(.56*hi+.16)*(1-.40*frontR))));}
  let s=0;for(let i=0;i<64;i++){
   const[x,y,z]=p,ax=Math.abs(x),gr=sstep(6,mix(80,58,bk),s)*mix(1,sstep(48,67,ax),sstep(-85,-50,z)*sstep(-10,20,y)),q0=g.sd(x,y,z);
   const cw=1-.93*gr;let t=[mix(side*(.75-.55*sstep(40,72,ax)),wr[0]*.8,bk)*cw,-.18-1.5*gr,mix(tuck?-.36-.30*frontR:-.24-.16*frontR,wr[2]*.8,bk)*cw];
   
   const zf=faceEdge(x,y,tuck)-(tuck?earFan(y,seed):0);
   const over=z-zf-6*(seed-.5);if(over>-10)t[2]-=(tuck?1.5:.85)*sstep(-10,16,over);
   if(tuck&&z>-104&&y<46)t[1]+=1.55*sstep(46,20,y)*sstep(-104,-92,z)*sstep(-24,-12,over);
   
   if(y<-118){const k=sstep(-118,-140,y),fw=clamp((z+(tuck?62:92))/10,-1,1);t[0]-=side*1.15*k;t[2]+=1.05*k*fw;}                 // 到肩膀時順著胸前或背後垂下，不沿肩線向外滑
   // 髮尾向內微彎，貼著頸部收
   if(y<-72){t[0]-=side*.55*sstep(-72,-108,y)*(1-sstep(-124,-140,y));}
   t[1]+=.62*frontR*sstep(64,44,ax)*sstep(-34,-6,z);t[2]-=.35*frontR*sstep(64,44,ax)*sstep(-34,-6,z);
   t[0]+=.13*ns(x*.03+2,y*.03,z*.03);t[2]+=.13*ns(x*.03,y*.03+5,z*.03);
   // 髮束自然貼著頭型：離頭皮太遠就往回收，低於耳垂後才改為垂直懸掛
   {const far=q0-lay-2;if(far>0&&y>-95){g.grad(p,G3);const k=Math.min(.95,far/11)*(g.cover?sstep(-35,15,y):sstep(-95,-45,y));for(let a=0;a<3;a++)t[a]-=G3[a]*k*(a===1?.3:1);}}
   t=V3.norm(t);const m=.40;d=V3.norm([mix(d[0],t[0],m),mix(d[1],t[1],m),mix(d[2],t[2],m)]);
   for(let k=0;k<3;k++)p[k]+=d[k]*STEP;s+=STEP;
   if(p[1]<R0[1]+4&&s>12){const ov=p[2]-zf-5*(seed-.5);if(ov>0){p[2]-=Math.min(ov*.5,5);if(d[2]>0)d[2]*=.3;}}
   const need=lay*sstep(0,mix(26,78,hi*sstep(34,6,Math.abs(R0[0]-partX(R0[2])))),s)+.6+(y<-140?3.4:0);
   for(let it=0;it<2;it++){const q=g.sd(p[0],p[1],p[2]);if(q<need){g.grad(p,G3);const k=Math.min(need-q,7);for(let a=0;a<3;a++)p[a]+=G3[a]*k;const c=V3.dot(d,G3);if(c<0)d=V3.norm(V3.sub(d,V3.mul(G3,c*.9)));}}
   P.push(p.slice());if(p[1]<LH.END)break;}
  return P;};
 const res=(P,m)=>{const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+V3.len(V3.sub(P[i],P[i-1])));const T=L[L.length-1],out=[];let k=0;for(let i=0;i<m;i++){const u=T*i/(m-1);while(k<L.length-2&&L[k+1]<u)k++;out.push(V3.mix(P[k],P[k+1],clamp((u-L[k])/(L[k+1]-L[k]||1),0,1)));}for(let it=0;it<5;it++){const c=out.map(v=>v.slice());for(let i=2;i<m-1;i++)for(let a=0;a<3;a++)out[i][a]=.5*c[i][a]+.25*(c[i-1][a]+c[i+1][a]);}return{p:out,L:T};};
 // 兩級髮束：大束（約 21 mm）決定走向與波浪，小束（約 7.5 mm）決定成綹與髮尾開衩
 const big=new Map();
 const keyOf=(p0,w,sd,tag)=>{const c=ns(p0[0]*.07+sd,p0[1]*.07,p0[2]*.07)*w*.55,e=ns(p0[0]*.07,p0[1]*.07+sd,p0[2]*.07+4)*w*.55;return tag+Math.floor((p0[0]+c)/w)+'_'+Math.floor((p0[1]+e)/w)+'_'+Math.floor((p0[2]+c)/w);};
 const cell=(key,M,mk)=>{let C=M.get(key);if(!C){r=rng(seedOf(key));M.set(key,C=mk());}return C;};
 for(let i=0;i<n;i++){const p0=unwarp([Q.a[i*3],Q.a[i*3+1],Q.a[i*3+2]]),q={},side=p0[0]>partX(p0[2])?1:-1;q.side=side;g.cover=side>0&&p0[1]>LH.COVER;const loose=side<0&&Math.hypot(p0[0]+63+2*ns(p0[1]*.2,3,1),(p0[1]-32)*.8)<6.8&&p0[2]>-68,tk=side<0&&!loose;const tag=side+'_'+g.cover+'_'+(loose?'L':'');
  const kB=keyOf(p0,21,3,tag);if(seedOf(kB)%W!==w)continue;const kC=kB+'|'+keyOf(p0,7.5,9,'');
  const B=cell(kB,big,()=>{const sd=r();return{seed:sd,ph:r()*6.283,amp:.45+.9*r(),wl:92+48*r(),cut:(r()-.5)*2,g:res(march(p0,side,sd,.6,tk),N)};});
  const C=cell(kC,cells,()=>{const sd=mix(B.seed,r(),.5);return{seed:sd,ph:(r()-.5)*1.5,amp:.7+.6*r(),cut:(r()-.5)*2,g:res(march(p0,side,sd,.5,tk),N)};});
  r=rng(2024+i*7919);const jit=r(),S=res(march(p0,side,mix(C.seed,r(),.35),jit,tk),N),fly=r()<.085?1:0,cl=(fly?.30:.70+.24*r())*(loose?.72:1),L=S.L,fr=r()*6.283,fa=(fly?9:loose?3.4:1.0)*(.3+r()),b1m=.30+.42*B.amp,r_=r();
  const hz=k=>{const s=Math.sin((i+1)*k)*43758.5453;return s-Math.floor(s);},wild=hz(12.9898)<.036&&!loose?1:0; // wild：離群飛散的細髮
  let pts=[];for(let k=0;k<N;k++){const t=k/(N-1),a=t*L;let v=V3.mix(S.p[k],V3.mix(C.g.p[k],B.g.p[k],b1m*sstep(50,230,a)),cl*sstep(8,95,a));
   const A=(2+12.5*B.amp*C.amp)*sstep(42,175,a),f=a/B.wl*6.283+B.ph+C.ph,rad=V3.norm([v[0],0,v[2]+82]),tan=[-rad[2],0,rad[0]],ff=fa*sstep(fly?4:16,fly?90:130,a);
   const u1=A*Math.sin(f)+ff*Math.sin(a*.035+fr),u2=A*.55*Math.cos(f+.6)+ff*.9*Math.cos(a*.029+fr*2.1)+((B.seed-.5)*(4.4+4.6*sstep(70,170,a))+(C.seed-.5)*3.2)*sstep(20,95,a)+(fly?3.5*r_*sstep(8,60,a):0);
   v=[v[0]+tan[0]*u1+rad[0]*u2,v[1],v[2]+tan[2]*u1+rad[2]*u2];
   if(k>1&&v[1]<p0[1]-3){const e=faceEdge(v[0],v[1],tk)+4*(q.jz??=r())+(tk?-earFan(v[1],.55*C.seed+.45*q.jz):((B.seed-.62)*30+(C.seed-.5)*12)*sstep(30,110,a));if(v[2]>e)v[2]=e+(v[2]-e)*.12;}
   if(k){for(let it=0;it<3;it++){const need=1.1*sstep(0,14,a)+(v[1]<-140?3:0)+1.9*sstep(-66,-44,v[2])*sstep(44,24,v[1]),q2=g.sd(v[0],v[1],v[2]);if(q2<need){g.grad(v,G3);v=V3.add(v,V3.mul(G3,Math.min(need-q2,9)));}}}
   pts.push(v);}
  for(let it=0,m=7+Math.round(19*sstep(-90,-115,p0[2])*sstep(62,38,p0[1]));it<m;it++){const c=pts.map(v=>v.slice());for(let k=2;k<N-1;k++)for(let a=0;a<3;a++)pts[k][a]=.5*c[k][a]+.25*(c[k-1][a]+c[k+1][a]);}
  if(loose)for(let k=1;k<N;k++){const a=k/(N-1)*L,v=pts[k],b=12*Math.sin(Math.min(1,a/170)*Math.PI)*(.75+.5*hz(3.71))-3*sstep(120,230,a),x=Math.sin(a*.034+.6)*3*sstep(20,90,a);const dv=(11*(hz(7.77)-.5)*sstep(8,130,a)+1.9*Math.sin(a*(.035+.03*hz(2.31))+6.28*hz(9.13))*sstep(10,60,a));pts[k]=[v[0]-side*(x*.3-.35*Math.abs(dv)),v[1],v[2]+b*.8+x+dv*.7+6*sstep(12,60,a)];const q3=pts[k],d3=g.at(...q3)-2-2.5*hz(4.47);if(d3>0&&q3[1]>-85){g.grad(q3,G3);pts[k]=V3.add(q3,V3.mul(G3,-.8*Math.min(d3,14)));}}
  if(loose)for(let it=0;it<5;it++){const c=pts.map(v=>v.slice());for(let k=2;k<N-1;k++)for(let a=0;a<3;a++)pts[k][a]=.5*c[k][a]+.25*(c[k-1][a]+c[k+1][a]);} // 耳前一綹：先往前彎再收回
  if(wild){const h=4+15*hz(78.233)**2,w1=.022+.03*hz(39.425),p1=hz(93.17)*6.283;for(let k=1;k<N;k++){const a=k/(N-1)*L,v=pts[k];g.grad(v,G3);const e=h*sstep(3,42,a)*(.62+.38*Math.sin(a*w1+p1)),n=V3.norm([G3[0],G3[1]*sstep(-20,40,v[1]),G3[2]+1e-4]);const tw=(hz(51.7)-.5)*14*sstep(10,120,a)*Math.sin(a*w1*.7+p1*2);pts[k]=[v[0]+n[0]*e-n[2]*tw,v[1]+n[1]*e,v[2]+n[2]*e+n[0]*tw];}
   for(let it=0;it<6;it++){const c=pts.map(v=>v.slice());for(let k=2;k<N-1;k++)for(let a=0;a<3;a++)pts[k][a]=.4*c[k][a]+.3*(c[k-1][a]+c[k+1][a]);}}
  for(let k=1;k<N;k++){const d=g.at(...pts[k]),nd=.7+2.1*sstep(-66,-44,pts[k][2])*sstep(44,24,pts[k][1]);if(d<nd&&d>-8){const cv=g.cover;g.cover=false;g.grad(pts[k],G3);g.cover=cv;pts[k]=V3.add(pts[k],V3.mul(G3,nd-d));}}
  // 髮長：大束／小束／單根三級落差，加上層次，髮尾不會齊平
  const cut=(loose?-6-30*Math.pow(hz(5.17),1.3):LH.CUT)+(loose?.3:1)*(B.cut*9+C.cut*7+(r()-.5)*7+(r()<.42?r()*r()*58:0))-5*sstep(-120,-20,p0[2]);let f0=1;for(let k=1;k<N;k++)if(pts[k][1]<cut&&k/(N-1)*L>30){const y0=pts[k-1][1],y1=pts[k][1];f0=(k-1+clamp((y0-cut)/(y0-y1||1),0,1))/(N-1);break;}
  // 單獨落在臉上的髮絲直接剔除，避免看起來像刮痕
  let drop=0;for(let k=2;k<N&&k/(N-1)<=f0;k++){const v=pts[k];if(g.at(v[0],v[1],v[2])<-4||side*v[0]<-22&&v[2]>-90||v[1]<36&&v[1]>-100&&v[2]>faceEdge(v[0],v[1],tk)+(wild?5:tk&&v[1]>0?30:22))drop=1;}
  const ear=side>0?0:1;                                           // 蓋住耳朵的一側不跟著耳廓縮小，避免髮面凹陷
  const kp=[];for(let k=0;k<N;k++){const v=pts[k];oP.push(v[0],v[1],v[2]);femWarp(v[0],v[1],v[2],o,1,ear);oA.push(o[0],o[1],o[2],0);kidShape(v[0],v[1],v[2],o,ear,v[1]<-60?1-.85*sstep(3,20,g.at(v[0],v[1],v[2])):1);kp.push([o[0],o[1],o[2]]);}
  // 兒童頸部較短，波浪會被直向壓扁成橫摺：下段只對兒童路徑再平滑
  for(let it=0;it<24;it++){const c=kp.map(v=>v.slice());for(let k=2;k<N-1;k++){const m=.5*sstep(70,140,k/(N-1)*L);for(let a=0;a<3;a+=2)kp[k][a]+=m*(.5*(c[k-1][a]+c[k+1][a])-c[k][a]);}for(let a=0;a<3;a+=2)kp[N-1][a]=mix(kp[N-1][a],kp[N-2][a]+.6*(kp[N-2][a]-kp[N-3][a]),.35);}
  for(const v of kp)oK.push(v[0],v[1],v[2],0);
  const hd=hairDist(Q.py[i],Q.th[i]);ids.push(i);oS.push(L,f0,r(),drop?0:(wild?.044:fly?.050:.058)+.038*r(),.6*B.seed+.4*C.seed,loose?2:wild,sstep(-1,11,hd),.6*ns(p0[0]*.05,p0[1]*.05,p0[2]*.05)+.4*(r()-.5));}
 return{ids:Uint32Array.from(ids),A:Float32Array.from(oA),K:Float32Array.from(oK),S:Float32Array.from(oS),P:Float32Array.from(oP)};}
// 合併各份結果並烘焙遮蔽
function mergeLong(n,parts){const N=LH.N,H=Math.ceil(n*N/LH.W)||1,TA=new Float32Array(LH.W*H*4),TK=new Float32Array(LH.W*H*4),st=new Float32Array(n*8),pts0=new Float32Array(n*N*3);
 for(const p of parts)for(let q=0;q<p.ids.length;q++){const i=p.ids[q];TA.set(p.A.subarray(q*N*4,(q+1)*N*4),i*N*4);TK.set(p.K.subarray(q*N*4,(q+1)*N*4),i*N*4);st.set(p.S.subarray(q*8,q*8+8),i*8);pts0.set(p.P.subarray(q*N*3,(q+1)*N*3),i*N*3);}
 // 自我遮蔽：把所有髮絲累積成 4 mm 的密度格，再從每個控制點往外側量光學厚度；髮束之間的縫隙與內層因此自然變暗
 {const h=4,nx=80,ny=84,nz=80,x0=-160,y0=-200,z0=-250,D=new Float32Array(nx*ny*nz),ix=(x,y,z)=>{const a=(x-x0)/h|0,b=(y-y0)/h|0,c=(z-z0)/h|0;return a<1||b<1||c<1||a>nx-2||b>ny-2||c>nz-2?-1:(b*nz+c)*nx+a;};
  for(let i=0;i<n;i++){const f0=st[i*8+1],w=st[i*8+3];if(!w)continue;const ds=st[i*8]/(N-1);for(let k=0;k<N-1&&k/(N-1)<f0;k++){const j=(i*N+k)*3;for(let u=0;u<3;u++){const f=(u+.5)/3,p=ix(mix(pts0[j],pts0[j+3],f),mix(pts0[j+1],pts0[j+4],f),mix(pts0[j+2],pts0[j+5],f));if(p>=0)D[p]+=w*ds/3;}}}
  const E=new Float32Array(D.length),K=[1,nx,nx*nz];for(let i=nx*nz+nx+1;i<D.length-nx*nz-nx-1;i++)E[i]=.4*D[i]+.1*(D[i-1]+D[i+1]+D[i-nx]+D[i+nx]+D[i-nx*nz]+D[i+nx*nz]);
  for(let i=0;i<n;i++)for(let k=0;k<N;k++){const j=(i*N+k)*3,x=pts0[j],y=pts0[j+1],z=pts0[j+2],l=Math.hypot(x,(z+82)*.95)||1,up=mix(.15,.95,sstep(20,85,y)),dx=x/l*(1-up*.7),dz=(z+82)/l*(1-up*.7);let s=0;for(let q=1;q<6;q++){const e=q*4.2,p=ix(x+dx*e,y+up*e,z+dz*e);if(p>=0)s+=E[p]*(1.2-q*.14);}TA[(i*N+k)*4+3]=Math.exp(-s*LH.OCC);}}
 return{n,H,TA,TK,st};}
