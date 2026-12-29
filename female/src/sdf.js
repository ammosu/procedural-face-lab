// ============================================================================
// sdf.js — 頭部的隱式曲面（signed distance field）。全部以程式定義，沒有任何外部模型或掃描資料。
// 1) 顱面主體：解剖定位點 → 球面 RBF 插值成 r(方向)  2) 頸部放樣  3) 鼻、唇、眼瞼、耳等器官
// 4) 筆刷（strokes）：法令紋、眼袋、眉弓等  5) 開口：眼裂、口裂、鼻孔
// ============================================================================
const SC=[0,0,-75];                                       // 球面參數化中心
// [x,y,z, 老化位移(dx,dy,dz), 年輕位移(dx,dy,dz)]，x>=0 自動鏡射
const HEADPTS=[
 // 正中線
 [0,113,-82],[0,109,-48],[0,96,-14],[0,78,7],[0,59,17],[0,41,21.5],[0,25,23.2],[0,12,21.3],[0,4,18.2],[0,-12,16.0],[0,-28,18.5],[0,-42,25],[0,-54,26.6],[0,-64.5,26.4],
 [0,-74.5,24.6],[0,-84,22,0,0,-1],[0,-94,25],[0,-103.5,25,0,0,1],[0,-113,18],[0,-118,5],[0,-114,-14,0,-2,0],[0,-107,-34,0,-4,0],
 [0,105,-120],[0,81,-155],[0,50,-172],[0,20,-174],[0,-10,-166],[0,-40,-150],
 [15,59,15.8],[15,41,20.2],[16,23,23.0],[14,10,15.6],[14.5,-12,15],[17,-28,17.5],[16,-42,21],[16,-52,23.4],[16,-64.5,23.4],[15,-74.5,21.8],[15,-84,19.4],[15,-94,22],[14,-102,21.4],[12,-112.5,14.5],
 [30,93,-14],[30,77,3],[30,59,11.6],[30,41,16],[30,22.5,20.6],[30,11.5,14.2,0,0,-1.5],[30,0,6.5,0,0,-2],[30,-14,8,0,0,-1.5],[30,-26,12.8,0,-1,-1],[31,-40,14.6,0,-1,-2.5,0,0,.6],[31,-54,13.8,0,0,-2.5],[30,-66,13.4,0,0,-1.5],[30,-78,11.4],[29,-90,10],[27,-100,6.5],[24,-109,0,0,-1.5,0],
 [41,90,-24],[46,73,-8],[46,56,1],[46,39,6.5],[46,21,12.4],[46,10,9.2,0,0,-1],[46,0,1.0,0,0,-1],[46,-12,3.6],[46,-24,6.8],[46,-36,7.4,0,0,-2,0,0,.8],[47,-50,5.6,0,0,-4,0,0,.6],[47,-64,2.8,0,0,-3],[45.5,-78,-.4],[44,-90,-4.8],[40.5,-102,-11.5,0,-1.5,0],
 [55,71,-27],[60,53,-17],[60,37,-11,-1,0,-1],[60,22,-6.5],[59,8,-9,-1,0,-1],[60,-5,-9],[62.5,-18,-7],[61,-30,-9.5,-1,0,-1],[60.8,-44,-11,-2.5,0,-2.5],[59.4,-58,-15,-2,0,-2.5],[57.0,-72,-20],[54.4,-87,-26,1,-1,0],[48.5,-98,-32,1,-2,0],
 [66.5,60,-50],[70.5,40,-42,-2,0,-1],[69,20,-33,-3,0,-1],[67.8,4,-31,-2,0,-1],[71.2,-14,-29],[69.8,-28,-31,-1,0,0],[69,-44,-36,-2.5,0,-1],[66.6,-60,-41,-1.5,0,0],[64.4,-75,-48],[60.5,-82,-56,1,-1,0],[49,-92,-58,1,-2,0],
 [76.5,50,-85],[77,25,-80],[75.5,0,-70],[71.8,-20,-65],[71,-40,-68],[70,-58,-73],
 [77.5,45,-110],[75.5,15,-115],[70,-15,-112],[61,-40,-105],
 [67,45,-140],[64,10,-143],[55,-20,-138],[40,50,-166],[40,15,-167],[36,-15,-158],
 [40,105,-76],[58.5,89,-80],[69.5,71,-85],[33,101,-42],[51,85,-46],[37,99,-116],[58,81,-122],[35,77,-152],
 [20,-111,-20,0,-2,0],[35,-101,-38,0,-2,0],[40,-96,-62],[0,-99,-62],[20,-90,-110],[0,-80,-130]];
// 正面輪廓比例：顱頂較寬、下半臉收窄（只作用在側面的定位點，臉中央不變）
const WIDTH=[[-130,1],[-108,.965],[-96,.945],[-83,.935],[-70,.94],[-58,.943],[-45,.96],[-25,.985],[0,1],[45,1.0],[58,1.012],[70,1.02],[83,1.035],[96,1.09],[113,1.1]];
for(const p of HEADPTS){const y=p[1];let i=0;while(i<WIDTH.length-2&&WIDTH[i+1][0]<y)i++;const a=WIDTH[i],b=WIDTH[i+1],f=mix(a[1],b[1],clamp((y-a[0])/(b[0]-a[0]),0,1));p[0]*=1+(f-1)*sstep(18,50,p[0]);if(y>98)p[1]+=2.6*sstep(98,108,y);}
class RadialHead{ // 在單位球上做 |d|^3 RBF 插值，得到平滑的 r(方向)
 constructor(old,young,kid=0){
  const P=[];for(const q of HEADPTS){const o=[q[3]||0,q[4]||0,q[5]||0],yv=[q[6]||0,q[7]||0,q[8]||0];const p=[0,1,2].map(i=>q[i]+o[i]*old+yv[i]*young);if(kid&&p[2]>-40){const g=(cy,sy,a)=>a*Math.exp(-(((p[1]-cy)/sy)**2));p[2]+=kid*(g(20,12,-1.0)+g(46,16,.9));}P.push(p);if(q[0]>0)P.push([-p[0],p[1],p[2]]);}
  const n=P.length,D=[],R=[];for(const p of P){const v=[p[0]-SC[0],p[1]-SC[1],p[2]-SC[2]],l=Math.hypot(...v);D.push(v.map(a=>a/l));R.push(l);}
  const m=n+4,A=Array.from({length:m},()=>new Float64Array(m+1));
  for(let i=0;i<n;i++){for(let j=0;j<n;j++){const d=Math.hypot(D[i][0]-D[j][0],D[i][1]-D[j][1],D[i][2]-D[j][2]);A[i][j]=d*d*d;}A[i][i]+=.00003;A[i][n]=A[n][i]=1;for(let k=0;k<3;k++)A[i][n+1+k]=A[n+1+k][i]=D[i][k];A[i][m]=R[i];}
  for(let c=0;c<m;c++){let b=c;for(let r=c+1;r<m;r++)if(Math.abs(A[r][c])>Math.abs(A[b][c]))b=r;[A[c],A[b]]=[A[b],A[c]];const pc=A[c],iv=1/pc[c];for(let r=c+1;r<m;r++){const f=A[r][c]*iv;if(f)for(let k=c;k<=m;k++)A[r][k]-=f*pc[k];}}
  const w=new Float64Array(m);for(let i=m-1;i>=0;i--){let s=A[i][m];for(let k=i+1;k<m;k++)s-=A[i][k]*w[k];w[i]=s/A[i][i];}
  const W=this.W=181,H=this.H=121,F=new Float64Array(n*4);for(let i=0;i<n;i++){F[i*4]=D[i][0];F[i*4+1]=D[i][1];F[i*4+2]=D[i][2];F[i*4+3]=w[i];}this.t=new Float32Array(W*H);                    // theta 0..pi（對稱），phi 0..pi
  for(let y=0;y<H;y++){const ph=y/(H-1)*Math.PI,sp=Math.sin(ph),cp=Math.cos(ph);for(let x=0;x<W;x++){const th=x/(W-1)*Math.PI,dx=Math.sin(th)*sp,dz=Math.cos(th)*sp;let s=w[n]+w[n+1]*dx+w[n+2]*cp+w[n+3]*dz;for(let i=0;i<n*4;i+=4){const a=dx-F[i],b=cp-F[i+1],c=dz-F[i+2],d2=a*a+b*b+c*c;s+=F[i+3]*d2*Math.sqrt(d2);}this.t[y*W+x]=s;}}
  const K=this.k=new Float32Array(W*H),t=this.t;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const r=t[y*W+x],gy=(t[Math.min(H-1,y+2)*W+x]-t[Math.max(0,y-2)*W+x])*(H-1)/Math.PI/4,gx=(t[y*W+Math.min(W-1,x+2)]-t[y*W+Math.max(0,x-2)])*(W-1)/Math.PI/4/Math.max(.2,Math.sin(y/(H-1)*Math.PI));K[y*W+x]=1/Math.sqrt(1+(gx*gx+gy*gy)/(r*r));}
 }
 d(x,y,z){ // 近似距離
  x=Math.abs(x);y-=SC[1];z-=SC[2];const l=Math.sqrt(x*x+y*y+z*z)+1e-6,W=this.W,H=this.H,t=this.t;
  const u=Math.atan2(x,z)/Math.PI*(W-1),v=Math.acos(clamp(y/l,-1,1))/Math.PI*(H-1);
  const iu=Math.min(W-2,u|0),iv=Math.min(H-2,v|0),f=u-iu,g=v-iv;
  const f2=f*f,f3=f2*f,g2=g*g,g3=g2*g,a0=-.5*f3+f2-.5*f,a1=1.5*f3-2.5*f2+1,a2=-1.5*f3+2*f2+.5*f,a3=.5*f3-.5*f2,b0=-.5*g3+g2-.5*g,b1=1.5*g3-2.5*g2+1,b2=-1.5*g3+2*g2+.5*g,b3=.5*g3-.5*g2;
  const x0=iu>0?iu-1:1,x3=iu+2<W?iu+2:W-2;let r=0,ru=0;
  for(let k=-1;k<3;k++){const yy=clamp(iv+k,0,H-1)*W,s=t[yy+x0]*a0+t[yy+iu]*a1+t[yy+iu+1]*a2+t[yy+x3]*a3;r+=s*(k<0?b0:k===0?b1:k===1?b2:b3);}
  const K=this.k,q=iv*W+iu;return (l-r)*((K[q]*(1-f)+K[q+1]*f)*(1-g)+(K[q+W]*(1-f)+K[q+W+1]*f)*g);}
}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*h*k/6;};
const smax=(a,b,k)=>-smin(-a,-b,k);
function sdEll(x,y,z,cx,cy,cz,a,b,c){x-=cx;y-=cy;z-=cz;const k0=Math.sqrt(x*x/(a*a)+y*y/(b*b)+z*z/(c*c)),k1=Math.sqrt(x*x/(a*a*a*a)+y*y/(b*b*b*b)+z*z/(c*c*c*c));return k1<1e-9?-Math.min(a,b,c):k0*(k0-1)/k1;}
function el2(a,b,r,s){const k0=Math.sqrt(a*a/(r*r)+b*b/(s*s)),k1=Math.sqrt(a*a/(r*r*r*r)+b*b/(s*s*s*s))+1e-6;return k0*(k0-1)/k1;}
// 傾斜橢球：先繞 z 再繞 y、x 旋轉
function mkEll(c,r,ry=0,rx=0,rz=0){const cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx),cz=Math.cos(rz),sz=Math.sin(rz);return(x,y,z)=>{x-=c[0];y-=c[1];z-=c[2];let a=x*cz+y*sz,b=-x*sz+y*cz;x=a;y=b;a=x*cy-z*sy;b=x*sy+z*cy;x=a;z=b;a=y*cx+z*sx;b=-y*sx+z*cx;return sdEll(x,a,b,0,0,0,r[0],r[1],r[2]);};}
function sdCap(x,y,z,a,b,ra,rb){const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];const h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-mix(ra,rb,h);}
// 筆刷：沿 3D 折線的高斯剖面位移，amp>0 凸起、<0 凹陷
class Stroke{
 constructor(pts,r,amp,o={}){this.s=crv(pts,o.n||Math.max(6,pts.length*4));this.r=r;this.amp=amp;this.t0=Math.max(1e-4,o.t0??.18);this.t1=Math.max(1e-4,o.t1??.18);const c=[0,1,2].map(i=>this.s.reduce((a,p)=>a+p[i],0)/this.s.length);this.c=c;this.R=Math.max(...this.s.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])))+r*2.6;this.R2=this.R*this.R;const N=this.s.length-1,F=this.F=new Float64Array(N*7);for(let i=0;i<N;i++){const a=this.s[i],b=this.s[i+1];for(let j=0;j<3;j++){F[i*7+j]=a[j];F[i*7+3+j]=b[j]-a[j];}F[i*7+6]=1/(F[i*7+3]**2+F[i*7+4]**2+F[i*7+5]**2+1e-9);}}
 f(x,y,z){const c=this.c,dx=x-c[0],dy=y-c[1],dz=z-c[2];if(dx*dx+dy*dy+dz*dz>this.R2)return 0;const s=this.s,N=s.length-1;let best=1e9,bt=0;
  const F=this.F;for(let i=0;i<N;i++){const k=i*7,bx=F[k+3],by=F[k+4],bz=F[k+5],px=x-F[k],py=y-F[k+1],pz=z-F[k+2];let h=(px*bx+py*by+pz*bz)*F[k+6];h=h<0?0:h>1?1:h;const ex=px-bx*h,ey=py-by*h,ez=pz-bz*h,d=ex*ex+ey*ey+ez*ez;if(d<best){best=d;bt=(i+h)/N;}}
  const q=best/(this.r*this.r);if(q>6.8)return 0;return this.amp*Math.exp(-q)*sstep(0,this.t0,bt+.001)*sstep(0,this.t1,1-bt+.001);}
}
// 耳朵：在耳平面局部座標 (u 前, v 上, w 外) 以高度場 + 管狀耳輪構成
const EAR={o:[78.0,-13,-88],yaw:.52,roll:.13,pitch:-.12};
const EAROUT=crv([[13,-2],[14.5,9],[12.5,20],[6,28.5],[-3,31.5],[-12,28.5],[-18,20],[-19.5,9],[-17.5,-2],[-13.5,-12],[-9,-21],[-4,-29],[2,-33],[8,-31],[11,-24],[12,-13],[13,-2]],96);
const EARHELIX=crv([[4,-1.5],[9,3.5],[13,10],[12.5,19],[7,27],[-2.5,30],[-11,27],[-16.6,19],[-18,9],[-16,-2],[-12.6,-12],[-9.4,-20],[-5.4,-27],[-.5,-30.5]],72);
const EARANTI=crv([[2,-19],[-4,-17],[-8.6,-9.5],[-10.2,0],[-8.6,8],[-6.5,14]],30);
const EARSUP=crv([[-8.6,8],[-6.4,15],[-2,21.5]],14), EARINF=crv([[-8.8,7],[-3,11.5],[5,13]],14);
function pl2(P,u,v,o){let b=1e9,bt=0;const N=P.length-1;for(let i=0;i<N;i++){const a=P[i],c=P[i+1],bx=c[0]-a[0],by=c[1]-a[1],px=u-a[0],py=v-a[1],h=clamp((px*bx+py*by)/(bx*bx+by*by+1e-9),0,1),ex=px-bx*h,ey=py-by*h,d=ex*ex+ey*ey;if(d<b){b=d;bt=(i+h)/N;}}o.t=bt;return Math.sqrt(b);}
const inPoly=(P,u,v)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>v)!==(b[1]>v)&&u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const G=(d,r)=>Math.exp(-d*d/(r*r));
// 耳部 2D 資料表（0.5 mm），[中曲面高度, 外輪廓距離, 耳輪距離, 耳輪參數]
const ET={u0:-34,v0:-52,nu:132,nv:200,h:.5};
function earMid(u,v){const o={t:0};let out=pl2(EAROUT,u,v,o);if(inPoly(EAROUT,u,v))out=-out;
 const dh=pl2(EARHELIX,u,v,o),ht=o.t;const da=pl2(EARANTI,u,v,o),at=o.t,ds=pl2(EARSUP,u,v,o),ts=o.t,di=pl2(EARINF,u,v,o),ti=o.t;
 // 中曲面高度：外緣外翻、耳甲腔下陷、對耳輪隆起
 const conch=Math.exp(-Math.pow(((u-3)/9.2)**2+((v+5.5)/11)**2,1.7)), cymba=Math.exp(-Math.pow(((u-1)/8)**2+((v-6)/5)**2,1.5));
 let M=2.2-9.8*conch-4.8*cymba*(1-conch)+1.0*sstep(4,20,-u);
 M+=6.6*G(da,3.3+2.7*(1-sstep(0,.3,at)))*(.35+.65*sstep(0,.4,at))*(1-.25*at)+3.6*G(ds,3.0+1.2*ts)*(1-G(da,5))*(1-.75*sstep(.45,1,ts))+3.8*G(di,2.4+.8*ti)*(1-G(da,5))*(1-.7*sstep(.5,1,ti));
 M+=-1.7*Math.exp(-(((u-3.5)/5)**2+((v-19)/4.2)**2));      // 三角窩
 M+=-3.3*G(dh-5.2,2.2)*sstep(.18,.3,ht)*sstep(.90,.68,ht);   // 舟狀窩
 M+=2.8*Math.exp(-(((u-1)/4.8)**2+((v+17)/5)**2));       // 對耳屏
 return[M,out,dh,ht];}
let _et=null;const _e4=[0,0,0,0,1];
function earTab(u,v){if(!_et){const N=ET.nu,tt=new Float32Array(N*ET.nv*4);for(let j=0;j<ET.nv;j++)for(let i=0;i<ET.nu;i++)tt.set(earMid(ET.u0+i*ET.h,ET.v0+j*ET.h),(j*N+i)*4);
  // 第 5 欄：薄殼沿 w 方向的厚度倍率（坡度越陡越厚，避免殼面變薄破洞）
  _et=new Float32Array(N*ET.nv*5);for(let j=0;j<ET.nv;j++)for(let i=0;i<N;i++){const p=j*N+i,m=(a,b)=>tt[(clamp(j+b,0,ET.nv-1)*N+clamp(i+a,0,N-1))*4],gx=(m(1,0)-m(-1,0))/(2*ET.h),gy=(m(0,1)-m(0,-1))/(2*ET.h);for(let k=0;k<4;k++)_et[p*5+k]=tt[p*4+k];_et[p*5+4]=Math.min(2.4,Math.sqrt(1+gx*gx+gy*gy));}}
 const a=clamp((u-ET.u0)/ET.h,0,ET.nu-1.001),b=clamp((v-ET.v0)/ET.h,0,ET.nv-1.001),i=a|0,j=b|0,f=a-i,g=b-j,p=(j*ET.nu+i)*5,q=p+ET.nu*5;
 for(let k=0;k<5;k++)_e4[k]=(_et[p+k]*(1-f)+_et[p+5+k]*f)*(1-g)+(_et[q+k]*(1-f)+_et[q+5+k]*f)*g;return _e4;}
function sdEar(x,y,z,S){
 let px=x-EAR.o[0],py=y-EAR.o[1],pz=z-EAR.o[2];
 const c1=Math.cos(EAR.yaw),s1=Math.sin(EAR.yaw);          // 耳平面朝外前方張開
 let w=px*c1+pz*s1,u=-px*s1+pz*c1,v=py;
 const c2=Math.cos(EAR.pitch),s2=Math.sin(EAR.pitch);let u2=u*c2-v*s2;v=u*s2+v*c2;u=u2; // 後仰
 const c3=Math.cos(EAR.roll),s3=Math.sin(EAR.roll);const v2=v*c3-w*s3;w=v*s3+w*c3;v=v2;
 const e=S.earScale;u/=e;v/=e;w/=e;v=v<-14?-14+(v+14)/S.lobe:v;
 const bd=Math.hypot(Math.max(Math.abs(u)-22,0),Math.max(Math.abs(v)-39,0),Math.max(Math.abs(w)-17,0));if(bd>8)return bd;
 const e4=earTab(u,v),M=e4[0],out=e4[1],dh=e4[2],ht=e4[3];
 const T=mix(1.55,2.7,sstep(-17,-25,v));
 let d=smax((Math.abs(w-M)-T*e4[4])*.72/e4[4]**.6,out+1.4,2.6);
 // 耳輪：捲曲邊緣
 const hr=mix(2.0,mix(3.1,1.1,sstep(.40,.95,ht)),sstep(0,.25,ht)),hw=mix(-4.6,mix(4.6,1.6,sstep(.55,.92,ht)),sstep(0,.24,ht));
 d=smin(d,Math.sqrt(dh*dh+(w-hw)*(w-hw)*.85)-hr,2.2);
 // 耳屏
 d=smin(d,sdEll(u,v,w,10.6,-7.6,-.6,4.4,5.6,4.6),4.5);
 // 耳垂
 d=smin(d,sdEll(u,v,w,2.8,-24.5,1.2,7.0,8.6,2.5),9);d=smin(d,sdEll(u,v,w,8.5,-21,-3.5,4.5,8.5,5),8);
 // 耳根連接到頭側
 d=smin(d,sdEll(u,v,w,6,0,-12,11,22,10),7);
 // 外耳道
 d=smax(d,-(sdEll(u,v,w,8.6,-6.6,-9.5,4.2,5.4,7.5)),4.6);d=smin(d,sdEll(u,v,w,12.2,-8.0,-.4,4.4,5.2,3.4),3.5);
 return d*e;}
// 年齡變化時耳朵以解析映射移動（投影會讓薄耳垂塌掉）
function earWarp(P,S0,S1){const c1=Math.cos(EAR.yaw),s1=Math.sin(EAR.yaw),c2=Math.cos(EAR.pitch),s2=Math.sin(EAR.pitch),c3=Math.cos(EAR.roll),s3=Math.sin(EAR.roll);
 for(let i=0;i<P.length;i+=3){if(P[i]<62||P[i+1]<-80||P[i+1]>40||P[i+2]>-50||P[i+2]<-130)continue;const px=P[i]-EAR.o[0],py=P[i+1]-EAR.o[1],pz=P[i+2]-EAR.o[2];let w=px*c1+pz*s1,u=-px*s1+pz*c1,v=py;let u2=u*c2-v*s2;v=u*s2+v*c2;u=u2;let v2=v*c3-w*s3;w=v*s3+w*c3;v=v2;
  const k=sstep(-9,-3,w)*sstep(30,22,Math.abs(u));if(k<=0)continue;const a=S0.earScale,b=S1.earScale;let U=u/a*b,W=w/a*b,V=v/a;V=V<-14?-14+(V+14)/S0.lobe:V;V=V<-14?-14+(V+14)*S1.lobe:V;V*=b;u=mix(u,U,k);v=mix(v,V,k);w=mix(w,W,k);
  v2=v*c3+w*s3;w=-v*s3+w*c3;v=v2;u2=u*c2+v*s2;v=-u*s2+v*c2;u=u2;P[i]=w*c1-u*s1+EAR.o[0];P[i+1]=v+EAR.o[1];P[i+2]=w*s1+u*c1+EAR.o[2];}return P;}
// ---------------------------------------------------------------------------
// 每個年齡層的形狀參數
function ageShape(age){const old=sstep(58,90,age)*1.0,young=1-sstep(24,58,age),kid=1-sstep(8,24,age);
 return{age,old,young,kid,mid:1-young,earScale:.98+.06*old-.04*young,lobe:1+.28*old-.08*young};}
// 軀幹：斜方肌、鎖骨、肩、胸（皮膚與上衣共用）
const TORSO_UP=13;                                       // 肩膀整體上移，讓頸部露出長度接近真人
function torso(x,y,z){y-=TORSO_UP;let d=sdCap(x,y,z,[26,-146,-116],[150,-219,-102],27,28);d=smin(d,sdCap(x,y,z,[0,-232,-90],[150,-248,-98],50,46),24);d=smin(d,sdEll(x,y,z,176,-246,-100,50,48,50),40);d=smin(d,sdEll(x,y,z,0,-335,-84,172,142,96),46);d=smin(d,sdCap(x,y,z,[18,-198,-45],[128,-187,-86],7.5,11),34);d=smin(d,sdCap(x,y,z,[205,-262,-100],[232,-440,-92],48,42),30);return d;}
class HeadSDF{
 constructor(age){const S=this.S=ageShape(age),{old,young,mid}=S;const kid=S.kid;this.rad=new RadialHead(old,young,kid);
  this.noseT=mkEll([0,-35.5-1.5*old+1.2*kid-.3*(1-young),33.6-.4*old-1.3*(1-young)-1.6*kid],[10.7-.7*young+1.9*kid+.15*(1-young),10.1-.4*young+.5*kid+.2*(1-young),11.0+.4*old-.8*kid+.5*(1-young)],0,-.06);
  this.ala=mkEll([13.1-1.0*kid+.3*young,-36.5-.5*old+1.2*kid-.5*(1-young),23.4-.8*kid],[5.2+.2*kid-.4*young,8.6-1.0*kid-.9*young,10.6-.2*kid-.4*young],.36,-.12,-.18);
  this.nost=mkEll([9.3-1.0*kid,-43.9+2.1*kid+.2*young+.7*mid,29.6-1.9*kid-.7*young+.6*mid],[3.8-1.3*kid-.4*young+.1*mid,4.3-.8*kid-.2*young+.2*mid,6.3-1.4*kid-.4*young],.30,.42,-.30);
  this.strokes=[];this.cells=new Map();this.build();}
 add(pts,r,amp,o){if(Math.abs(amp)<.02)return;this.strokes.push(new Stroke(pts,r,amp,o));}
 zOf(x,y){let z=70;for(let i=0;i<90;i++){const d=this.body(x,y,z);if(d<.03)break;z-=d*.75;}return z;}
 on(L){return L.map(p=>p.length>2?p:[p[0],p[1],this.zOf(p[0],p[1])]);}
 build(){const {old,young,mid,kid}=this.S,ad=1-kid,s=(L,r,a,o)=>this.add(this.on(L),r,a,o);const list=[];const S=(...a)=>list.push(a);
  // 眉弓與眉間
  S([[9,16.6],[18,18.8],[30,20.3],[43,19.8],[54,12.6]],7.8,(1.3+.5*old-.7*young)*(1-.8*kid),{t0:0,t1:.3});
  S([[12,17],[11,22],[9.5,28]],5,.35*mid+.3*old,{t0:0,t1:.4});
  S([[0,17],[0,27]],4.5,.25*(1-.9*kid),{t0:.3,t1:.4});S([[-8,10.4],[-3,8.2],[3,8.0],[8,10.0]],3.4,-.25*mid-.5*old,{t0:.5,t1:.5});
  // 額結節、顳線；太陽穴微凹
  S([[61,30],[65,12],[66,-8]],17,(-.3*mid-.9*old)*ad,{t0:.5,t1:.5});
  S([[24,48],[34,52]],15,1.0,{t0:0,t1:0});S([[50,18],[55,32],[55,48],[51,64]],13,.55+.7*old,{t0:.4,t1:.4});
  // 上眼瞼：眶上脂肪墊與雙眼皮褶
  S([[18,11.6],[25,13.4],[33,13.8],[41,11.6],[48,6.0],[54,-.6]],6.4,(1.7+1.1*mid+.8*old-.6*young)*(1-.8*kid),{t0:.3,t1:.3});
  S([[18.4,3.4-.4*mid],[21.6,6.5-.8*mid],[27,8.3-1.0*mid],[33,8.7-1.1*mid],[39,7.7-1.1*mid],[44.4,4.6-.9*mid],[49.6,.6-.6*mid]],1.4,-1.05*(1-.5*kid),{t0:.5,t1:.25});
  S([[21,8.0],[28,10.2],[35,10.2],[42,7.8],[47.5,4.2],[51,.8]],3.3,1.1*mid,{t0:.4,t1:.4});   // 上眼皮垂墜的皮褶
  S([[14,5],[16,12.5],[20,18]],6,(-.35-1.4*old)*(1-.8*kid),{t0:.3,t1:.4}); // 內眥上方凹陷
  S([[15,9],[19.5,11],[25,12]],5.6,1.35*mid*(1-.6*old),{t0:.5,t1:.6});S([[13.5,10],[16,13],[19,15]],5.8,1.3*mid*(1-old),{t0:0,t1:0});S([[39,-11],[45,-9.4]],4.5,.8*kid,{t0:0,t1:0});
  // 下眼瞼：瞼袋、淚溝、頰瞼溝
  S([[19.5,-9.4],[26,-12.6],[34,-13.4],[42,-11],[47,-7]],3.5,.7+.7*mid+1.6*old,{t0:.25,t1:.25});
  S([[17,-7],[21.5,-14.6],[28,-18.6],[37,-19],[45,-15.6],[51,-10]],2.3,-.65*mid-1.2*old-.2*ad,{t0:.2,t1:.35});
  S([[19,-6.6],[26,-8.9],[34,-9.3],[42,-6.8]],.95,-.15*mid-.4*old,{t0:.3,t1:.3});
  // 魚尾紋
  S([[48,-1.5],[53,-2.5],[59,-5]],1.3,-.32*mid-.7*old,{t0:.2,t1:.5});S([[48.5,1.2],[54,3],[59,6]],1.3,-.2*mid-.7*old,{t0:.25,t1:.5});S([[47.5,-4],[52,-8],[56,-13]],1.4,-.2*mid-.7*old,{t0:.25,t1:.5});
  // 顴骨、蘋果肌
  S([[38,-25],[48,-23],[58,-19],[66,-14]],10.5,(1.0+1.0*old)*ad,{t0:0,t1:0});
  S([[23,-29],[28,-32],[34,-34]],10.5,2.1+.5*young-1.7*kid-1.0*old,{t0:0,t1:0});
  // 法令紋：內凹＋外側頰脂肪
  S([[23,-30],[26.4,-36.6],[30,-44],[33.8,-53],[36.4,-62],[37,-70.5]],7.0,-.85*mid-2.0*old-.25*ad,{t0:.42,t1:.55});
  S([[25,-31],[31,-39],[36,-48],[40.5,-58],[42.5,-68],[43,-78]],8.6,1.3*mid+1.7*old+.25*ad+.5*kid,{t0:.3,t1:.62});
  // 口角：木偶紋與口角小結
  S([[31.2,-71.6],[33,-77],[33,-83],[31,-90]],2.8+.9*(1-old),-.2*mid-1.4*old,{t0:.2,t1:.5});
  S([[34.6,-68.6],[35.4,-74.6]],8,.3,{t0:0,t1:0});S([[28.8,-69.4],[31.8,-70.2]],6.4,-.14*(1-.6*kid),{t0:0,t1:.7});
  // 嘴邊肉（下頜肉垂）
  S([[37,-83],[43,-90],[47,-94]],8.8,.45*mid+2.6*old,{t0:0,t1:0});
  S([[29,-94],[30,-100],[29,-106]],4,-.25*mid-.9*old,{t0:.4,t1:.4});
  S([[46,-40],[50,-52],[50,-64]],12,-.4*mid-1.8*old+1.9*young-.2*kid,{t0:0,t1:0});S([[45,-38],[50,-54],[50,-66]],19,1.5*kid,{t0:0,t1:0});       // 頰凹
  S([[60,-52],[60,-64],[57,-76]],9,-.2*ad-.3*kid,{t0:0,t1:0});                              // 咬肌
  // 老年：頰部大尺度垂褶
  S([[55,-20],[51,-32],[46,-45],[43.5,-58]],5.4,-1.25*old,{t0:.4,t1:.4});
  S([[47,-19],[44,-31],[39.5,-43]],7.4,1.6*old,{t0:.2,t1:.4});
  S([[60,-34],[56.5,-50],[51.5,-64],[48,-77]],5.2,-1.05*old,{t0:.4,t1:.4});S([[54,-42],[50,-56],[46,-68]],6.6,1.25*old,{t0:.3,t1:.4});
  S([[36.6,-70],[38.4,-80],[37,-93]],3.2,-1.6*old,{t0:.3,t1:.4});
  // 人中
  S([[4.4,-46],[4.9,-53],[5.4,-60.5]],2.2,(.5-.25*old)*(1-.65*kid),{t0:.5,t1:.4});S([[0,-44],[0,-52],[0,-60]],3.5+.8*kid,(-.80+.35*old)*(1-.6*kid),{t0:.6,t1:.3});
  // 頦唇溝與下巴
  S([[-13,-82.8],[-6,-84.7],[0,-85.1],[6,-84.7],[13,-82.8]],4.2,(-1.55-.4*mid)*(1-.3*kid),{t0:.4,t1:.4});
  S([[-9,-96],[0,-97.5],[9,-96]],9,.9+.5*young,{t0:0,t1:0});S([[0,-97],[0,-104]],3.4,0,{t0:0,t1:0});
  S([[-15,-81],[0,-82],[15,-81]],8,1.1*kid,{t0:.4,t1:.4});   // 兒童下巴兩側補圓
  // 鼻翼溝
  S([[16.0,-25.4,24.0],[17.8,-27.2,22.2],[19.8,-30.9,20],[20.6,-36.4,18.2],[18.6,-41,19.4]],2.4,-1.4*(1-.75*kid)+.35*young*(1-kid),{t0:.4,t1:.25});
  // 下顎骨下緣→下頜角→升支後緣：骨緣微隆、頜下與耳下凹陷，讓下臉與頸部有連續的分界
  S([[31,-114,-26],[42,-109,-44],[54,-100,-60],[60,-86,-74],[62,-69,-83],[63,-56,-88]],9.5,(-3.7+.6*old)*(1-.55*kid),{t0:.22,t1:.55});
  S([[45,-98,-34],[53,-92,-49],[60,-81,-62],[65,-65,-69]],7.5,(1.25-.6*old)*(1-.8*kid),{t0:.4,t1:.45});
  // 頸部：胸鎖乳突肌、喉結、頸紋、老年頸闊肌帶
  S([[64,-50,-104],[56,-85,-86],[41,-122,-62],[25,-150],[14,-170],[8,-184]],7.9,(2.15+1.3*mid+1.45*old)*(1-.85*kid),{t0:.25,t1:.12});
  S([[0,-172],[0,-184]],9.5,-1.5*(1-.5*kid),{t0:0,t1:0});S([[13,-188],[34,-183],[62,-176],[92,-172]],5.6,(2.6+1.2*old)*(1-.6*kid),{t0:.15,t1:.4});S([[36,-168],[58,-163]],11,-1.0*(1-.6*kid),{t0:.4,t1:.4});   // 胸骨上切跡、鎖骨、鎖骨上窩
  S([[0,-128],[0,-136],[0,-146]],8,.35*ad,{t0:0,t1:0});
  S([[8,-121],[9.5,-132],[14.5,-147],[16,-160],[21,-178]],6.2,1.7*old,{t0:.4,t1:.5});S([[27,-118],[29,-134],[36,-152],[43,-170]],6.5,1.3*old,{t0:.4,t1:.5});
  S([[20,-130],[24,-155],[24,-178]],7,(-.8-.8*mid-1.8*old)*(1-.8*kid),{t0:.3,t1:.3});
  S([[-34,-124],[-15,-128],[0,-129.5],[15,-128],[34,-124]],2.4,-.6*mid-.7*old,{t0:.45,t1:.45});
  S([[-38,-150],[-18,-155],[0,-157],[18,-155],[38,-150]],2.4,-.55*mid-.7*old,{t0:.45,t1:.45});
  const L=list.map(a=>[this.on(a[0]),a[1],a[2],a[3]]);for(const a of L)this.add(...a);
 }
 neck(x,y,z){ // 橢圓截面放樣
  const t=clamp((-y-60)/140,-.3,1.3);const cz=mix(-84,-96,t),hw=52.5+3*Math.max(0,t-.2),hz=mix(57,56,t)+0*t;
  const zf=(z-cz),a=hw,b=zf>0?hz-1.5*this.S.old:hz*.93;const q=Math.sqrt((x*x)/(a*a)+(zf*zf)/(b*b));const g=Math.sqrt(x*x/(a*a*a*a)+zf*zf/(b*b*b*b))+1e-6;return q*(q-1)/g*.93;}
 body(x,y,z){ // 不含筆刷與開口
  x=Math.abs(x);let d=this.rad.d(x,y,z);
  if(y<4)d=smin(d,Math.max(this.neck(x,y,z),(y+44)*.62),mix(mix(2,24,sstep(-60,-100,y))+26*sstep(20,50,x)*sstep(-55,-85,y),34,sstep(-70,-115,z)));
  if(y<-73)d=smin(d,torso(x,y,z),36);
  // 鼻
  if(z>-12&&x<36&&y>-62&&y<34){
   const {old,young}=this.S;
   let n=sdCap(x,y,z,[0,9,11.6-2.6*this.S.kid],[0,-26.8-1.5*old,32.6-.6*old-3.0*this.S.kid],7.2+1.6*this.S.kid,8.4+.8*this.S.kid);
   n=smin(n,sdEll(x,y,z,0,-9,19.8,5.6,9.5,6.6),4);
   n=smin(n,sdCap(x,y,z,[3.4+.5*this.S.mid,3,6],[7.6+.6*this.S.mid,-25,21.5-.5*this.S.mid],7+.3*this.S.mid,9.4+.2*this.S.mid),12.6+.2*this.S.mid-1.5*this.S.kid);
   n=smin(n,this.noseT(x,y,z),8);n=smin(n,sdEll(x,y,z,0,-41.9-1.2*old+2.7*this.S.kid+.9*this.S.mid,33.6-1.2*this.S.kid,5.9,4.5,8.2),4+3*this.S.kid);
   n=smin(n,this.ala(x,y,z)+1.1*young*(1-this.S.kid)+1.7*this.S.kid,12.+4.5*young+1.*this.S.kid);
   n=smin(n,sdCap(x,y,z,[5.5,-35.5-.6*old+1.0*this.S.kid,32.5-2.4*this.S.kid],[13.2-.7*this.S.kid,-37.0-.5*old+1.4*this.S.kid,25.4-1.*this.S.kid],5.0,4.4+.6*this.S.kid),7.5+1.*this.S.kid);   // 鼻尖到鼻翼的軟組織
   n=smin(n,sdCap(x,y,z,[0,-37.6-1.2*old,33],[0,-40.6,24],3.6,4.6),4.5);
   d=smin(d,n,10);}
  // 眼瞼：貼著眼球的球殼
  const lx=x-EYE.x;if(z>-8&&Math.abs(lx)<24&&Math.abs(y)<22){const e=Math.sqrt(lx*lx+y*y+z*z)-(EYE.r+(y>lidLo(lx)+3?2.05:1.75));d=smin(d,e,y<0?mix(4.8,7.4,sstep(0,-6,y)):4.8);
   d=smin(d,sdEll(lx,y,z,-13.6,-1,6.0,5.5,5.5,4.6),4);}
  // 唇
  if(y<-50&&y>-92&&x<38&&z>0){d=smin(d,this.lips(x,y,z),mix(3.0,6.2,sstep(-70,-75,y))+2.6*sstep(18,27,x)*sstep(36.5,29,x));}
  return d;}
 lips(x,y,z){const {old,young}=this.S,w=MOUTH.w,t=clamp(x/w,0,1),ll=lipLine(x),thin=1-.28*old+.05*young-.15*this.S.kid;
  const arc=28.2-.0148*x*x-.6*old, e=1-Math.pow(t,2.6);
  // 上唇：較薄、向前下斜；下唇：飽滿並在中線兩側最厚
  const hu=(lipTop(x)-ll)*thin,hl=(ll-lipBot(x))*thin;
  const uy=ll+hu*.62,uz=arc-4.0,ru0=Math.max(hu*.72,1.1),ru1=3.7*Math.sqrt(e)+1.0;
  const ly=ll-hl*.44,lz=arc-6.0,rl0=Math.max(hl*.62,1.1),rl1=(5.3+.7*Math.exp(-(x-7)*(x-7)/40))*Math.sqrt(e)+1.0;
  
  let u=el2(y-uy,z-uz-(ll-y)*.30,ru0,ru1)*.85,l=el2(y-ly,z-lz,rl0,rl1)*.85;
  u=smin(u,sdEll(x,y,z,0,ll+2.1,arc-3.7,8.4,2.7,4.4),3.4);      // 唇珠
  const cap=(x-w-1.2)*.40;return smax(Math.min(u,l),cap,8.5);}
 near(x,y,z){const k=((x+8)/8|0)+((y+240)/8|0)*32+((z+240)/8|0)*4096;let L=this.cells.get(k);if(!L){const cx=((x+8)/8|0)*8-4,cy=((y+240)/8|0)*8-236,cz=((z+240)/8|0)*8-236;L=this.strokes.filter(s=>Math.hypot(cx-s.c[0],cy-s.c[1],cz-s.c[2])<s.R+7);this.cells.set(k,L);}return L;}
 d(x,y,z,lite){x=Math.abs(x);let d=this.body(x,y,z);
  if(d>14&&!(x>55&&z<-55))return d-5;
  const S=this.near(x,y,z);let b=0;for(let i=0;i<S.length;i++)b+=S[i].f(x,y,z);
  if(z>-12){ // 顏面開口附近讓筆刷漸弱
   const lx=x-EYE.x;if(Math.abs(lx)<22&&Math.abs(y)<12){const m=Math.max(lidLo(lx)-y,y-lidUp(lx),(lx-EYE.xo)*.7,(EYE.xi-lx)*.7);b*=sstep(.2,2.6,m)*.999+.001;}}
  d-=b;
  if(z>-4){const lx=x-EYE.x;if(Math.abs(lx)<19&&Math.abs(y)<16)d=smin(d,Math.sqrt(lx*lx+y*y+z*z)-14.15,1.1);} // 眼瞼最小厚度，避免褶線切穿
  if(x>56&&y>-74&&y<42&&z<-50&&z>-130)d=smin(d,sdEar(x,y,z,this.S),3.2);
  if(z>-14){
   // 鼻孔
   if(x<20&&y<-28&&y>-56){d=smax(d,-this.nost(x,y,z),1.9);}
   // 眼裂
   const lx=x-EYE.x;if(Math.abs(lx)<22&&Math.abs(y)<16&&z>-6){
    const ctr=(lidUp(lx)+lidLo(lx))*.5;const g=(y>ctr?y-lidUp(lx):lidLo(lx)-.72*mix(.12,1,sstep(-15.6,-10.5,lx))*clamp(Math.sqrt(lx*lx+y*y+z*z)-EYE.r-.15,0,2.2)-y);const gx=Math.max(EYE.xi-1.4-lx,lx-EYE.xo);
    let conj=Math.sqrt(lx*lx+y*y+z*z)-(EYE.r-1.1);
    conj=smin(conj,sdEll(lx,y,z,-13.9,-1.7,3.0,4.2,3.2,4.3),3.2);                   // 淚阜與半月皺襞
    d=smax(d,-Math.max(smax(g*.86,gx,1.2),-conj),1.5);}
   // 口裂與口腔
   if(y<-48&&y>-95&&x<34){const ll=lipLine(x);
    const slit=smax(Math.abs(y-ll)-mix(.55,.12,sstep(14,28,x)),(x-MOUTH.w+.8),1.5)*1;
    const cav=sdEll(x,y,z,0,-70.6,-2,24.5,17,20);
    const teethFront=z-(28.2-.0148*x*x-13);
    d=smax(d,-Math.max(slit,-(z-2)),1.7);d=smax(d,-cav,2);}
  }
  return d;}
 grad(x,y,z,h,o){const a=this.d(x+h,y-h,z-h),b=this.d(x-h,y-h,z+h),c=this.d(x-h,y+h,z-h),e=this.d(x+h,y+h,z+h);let gx=a-b-c+e,gy=-a-b+c+e,gz=-a+b-c+e;const l=Math.hypot(gx,gy,gz)+1e-9;o[0]=gx/l;o[1]=gy/l;o[2]=gz/l;o[3]=l/(4*h);return o;}
}
