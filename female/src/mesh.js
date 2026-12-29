// ============================================================================
// mesh.js — 非均勻網格 + surface nets 取面、Newton 投影、年齡對應、AO／厚度烘焙（在 worker 平行執行）
// ============================================================================
function axis(segs){ // [[起點,間距],...,[終點]] 間距平滑過渡
 const out=[segs[0][0]];const end=segs[segs.length-1][0];const st=x=>{for(let i=segs.length-2;i>=0;i--)if(x>=segs[i][0]){const n=segs[i+1],w=6,s0=segs[i][1],s1=n[1]??s0;return mix(s0,s1,clamp((x-n[0]+w)/w,0,1)*.999);}return segs[0][1];};
 let x=out[0];while(x<end){x+=st(x);out.push(x);}return new Float32Array(out);}
function gridAxes(q){ // q：品質倍率（越小越細）
 const xp=axis([[.3*q,.62*q],[52,1.0*q],[66,1.0*q],[104]]),X=new Float32Array(xp.length*2);for(let i=0;i<xp.length;i++){X[xp.length-1-i]=-xp[i];X[xp.length+i]=xp[i];}
 return{X,xp,Y:axis([[-222,2.6*q],[-122,1.0*q],[-84,.52*q],[-56,.7*q],[-15,.48*q],[15,.85*q],[34,1.7*q],[121]]),Z:axis([[-182,2.4*q],[-122,1.15*q],[-64,1.4*q],[-10,.72*q],[50]])};}
function evalSlab(sdf,ax,j0,j1){ // 稀疏計算：先以區塊中心剔除
 const{xp,Y,Z}=ax,nx=xp.length,nz=Z.length,ny=j1-j0,V=new Float32Array(nx*ny*nz),B=6;
 for(let j=0;j<ny;j+=B)for(let k=0;k<nz;k+=B)for(let i=0;i<nx;i+=B){const i1=Math.min(nx,i+B),jj=Math.min(ny,j+B),k1=Math.min(nz,k+B);
  const cx=(xp[i]+xp[i1-1])/2,cy=(Y[j0+j]+Y[j0+jj-1])/2,cz=(Z[k]+Z[k1-1])/2,R=Math.hypot(xp[i1-1]-cx,Y[j0+jj-1]-cy,Z[k1-1]-cz)+1.4;
  const d=sdf.d(cx,cy,cz);if(Math.abs(d)>R*1.7+1.5){for(let b=j;b<jj;b++)for(let c=k;c<k1;c++)V.fill(d,(b*nz+c)*nx+i,(b*nz+c)*nx+i1);continue;}
  for(let b=j;b<jj;b++)for(let c=k;c<k1;c++)for(let a=i;a<i1;a++)V[(b*nz+c)*nx+a]=sdf.d(xp[a],Y[j0+b],Z[c]);}
 return V;}
function relax(P,I,it){const n=P.length/3,A=new Float32Array(n*3),C=new Uint8Array(n);while(it--){A.fill(0);C.fill(0);for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const a=I[t+e],b=I[t+(e+1)%3];A[a*3]+=P[b*3];A[a*3+1]+=P[b*3+1];A[a*3+2]+=P[b*3+2];C[a]++;}for(let i=0;i<n;i++)if(C[i])for(let k=0;k<3;k++)P[i*3+k]=mix(P[i*3+k],A[i*3+k]/C[i],.5);}}
function surfaceNets(V,ax){
 const{X,Y,Z}=ax,h=ax.xp.length,nx=X.length,ny=Y.length,nz=Z.length,val=(i,j,k)=>V[(j*nz+k)*h+(i>=h?i-h:h-1-i)];
 const P=[],idx=[],key=[];let prev=null;const row=nx*nz;let cur;const map=new Int32Array(row*2).fill(-1);const c=new Float32Array(8);
 for(let j=0;j<ny-1;j++){const o=(j&1)*row,op=((j+1)&1)*row;map.fill(-1,o,o+row);
  for(let k=0;k<nz-1;k++)for(let i=0;i<nx-1;i++){
   let m=0;for(let q=0;q<8;q++){const v=val(i+(q&1),j+((q>>1)&1),k+(q>>2));c[q]=v;if(v<0)m|=1<<q;}if(m===0||m===255)continue;
   let sx=0,sy=0,sz=0,n=0;const E=(a,b,ax_)=>{const s=c[a]<0,t=c[b]<0;if(s===t)return;const f=c[a]/(c[a]-c[b]);let x=a&1,y=(a>>1)&1,z=a>>2;if(ax_===0)x=f;else if(ax_===1)y=f;else z=f;sx+=x;sy+=y;sz+=z;n++;};
   E(0,1,0);E(2,3,0);E(4,5,0);E(6,7,0);E(0,2,1);E(1,3,1);E(4,6,1);E(5,7,1);E(0,4,2);E(1,5,2);E(2,6,2);E(3,7,2);
   const id=P.length/3;key.push((j*nz+k)*nx+i);map[o+k*nx+i]=id;P.push(mix(X[i],X[i+1],sx/n),mix(Y[j],Y[j+1],sy/n),mix(Z[k],Z[k+1],sz/n));
   const s0=c[0]<0;const quad=(a,b,d,e,f)=>{if(a<0||b<0||d<0||e<0)return;if(f)idx.push(a,b,d,a,d,e);else idx.push(a,d,b,a,e,d);};
   if(j>0&&k>0&&s0!==(c[1]<0))quad(id,map[op+k*nx+i],map[op+(k-1)*nx+i],map[o+(k-1)*nx+i],!s0);
   if(i>0&&k>0&&s0!==(c[2]<0))quad(id,map[o+(k-1)*nx+i],map[o+(k-1)*nx+i-1],map[o+k*nx+i-1],!s0);
   if(i>0&&j>0&&s0!==(c[4]<0))quad(id,map[o+k*nx+i-1],map[op+k*nx+i-1],map[op+k*nx+i],!s0);
  }}
 // 對稱：只需處理 x>=0 的頂點，其餘由鏡射取得
 const n=key.length,at=new Map();relax(P,idx,2);for(let i=0;i<n;i++)if(P[i*3]>=0)at.set(key[i],i);
 const half=[],slot=new Int32Array(n),mir=new Uint8Array(n),hs=new Map();
 for(let i=0;i<n;i++)if(P[i*3]>=0){hs.set(i,half.length/3);slot[i]=half.length/3;half.push(P[i*3],P[i*3+1],P[i*3+2]);}
 for(let i=0;i<n;i++)if(P[i*3]<0){const k=key[i],c=k%nx,q=at.get(k-c+(nx-2-c));if(q===undefined){slot[i]=half.length/3;half.push(-P[i*3],P[i*3+1],P[i*3+2]);}else slot[i]=hs.get(q);mir[i]=1;}
 return{n,half:new Float32Array(half),slot,mir,I:new Uint32Array(idx)};}
// 兒童比例（以 24 歲形狀做空間扭曲：臉部短小、鼻小、顱頂相對大、頸細）
function childWarp(x,y,z,o,nw=1){
 const ax=Math.abs(x),front=sstep(-60,-5,z);
 // 臉下半部縮短
 let ny=y<-6?-6+(y+6)*mix(1,.765,sstep(-6,-40,y)):y; if(y>12)ny=12+(y-12)*1.02;
 ny-=3.0*Math.exp(-(((y+99)/13)**2))*sstep(-45,0,z)*sstep(58,30,ax);let nx=x,nz=z;
 // 鼻：變小、變短、鼻樑低
 const nm=Math.exp(-Math.pow(Math.abs(x)/21,2.6))*sstep(12,-8,y)*sstep(-54,-42,y)*sstep(6,16,z);
 nz-=nm*mix(5.6,7.6,sstep(-4,-34,y))*sstep(10,40,z)*1.15; nx*=1-.09*nm; ny+=nm*sstep(-14,-36,y)*.4;
 // 額頭飽滿、眉弓平
 nz+=2.9*sstep(6,56,y)*front*sstep(100,55,y); nz-=1.5*Math.exp(-((y-17)**2)/130)*front;nz+=1.5*Math.exp(-((y-8)**2)/40-((ax-20)**2)/90)*front;
 ny-=3.2*Math.exp(-(((y-21)/8)**2))*front*sstep(62,48,ax)*mix(.55,1.1,sstep(18,46,ax));
 // 下顎變窄變小、下巴後縮、臉頰豐滿
 const jaw=sstep(-26,-98,y);nx*=1-.215*jaw;nx*=1+.045*Math.exp(-(((y+64)/24)**2))*sstep(34,56,ax);nz+=.6*sstep(-76,-94,y)*sstep(44,16,ax)*front;
 const ck=Math.exp(-((ax-35)**2)/680-((y+46)**2)/900)*front;nz+=2.6*ck;const c2=Math.exp(-((ax-41)**2)/420-((y+69)**2)/760)*front;nz+=1.2*c2;nx+=Math.sign(x)*(.4*c2+.2*Math.exp(-(((y+70)/17)**2))*sstep(34,60,ax)*front);nx*=1-.035*Math.exp(-(((y+18)/20)**2))*sstep(45,65,ax);
 // 嘴較窄
 nx*=1-.17*Math.exp(-Math.pow(ax/50,3)-Math.pow((y+69.6)/20,2))*front;
 // 頸部細
 const nk=nw*sstep(-88,-126,y);nx*=1-.24*nk*mix(1,.70,sstep(-130,-158,y));nz=mix(nz,-88+(nz+88)*.76,nk);
 // 嘴
 const mm=Math.exp(-((y+68.6)**2)/160)*sstep(8,20,z)*sstep(40,22,ax);nx*=1-.05*mm;ny=mix(ny,ny+(y+68.6)*.34,mm*.8);
 o[0]=nx;o[1]=ny;o[2]=nz;return o;}
// 女性骨相：頭部、頸肩、衣服與頭髮共用的平滑空間變形（眼球周圍保持不動，表情權重仍以靜止座標計算）
// 下頜角收窄、下巴變小、中下臉縮短、鼻樑與鼻翼變細、眉弓後退而額頭飽滿、頸部細長、肩膀較窄、耳朵較小且貼近頭側
// 原則：每一項都是大尺度、低斜率的平滑函數（位移／範圍 < 0.3），互不堆疊出折線；耳朵只在耳廓本身縮小，不影響顱側。
const spls=(x,w)=>.5*(x+Math.sqrt(x*x+w*w));                       // 平滑的 max(x,0)
function femWarp(x,y,z,o,k=1,ear=1){
 const s=x<0?-1:1,g=(v,c,r)=>Math.exp(-(((v-c)/r)**2)),front=sstep(-60,-5,z);let ax=Math.abs(x),nx=ax,ny=y,nz=z;
 const eye=g(ax,32,21)*g(y,0,14)*sstep(-20,-4,z),free=1-eye;
 // 頸：以頸軸為中心縮小；頦下前方逐漸放開，讓下巴→頦下→頸前是一條連續弧線
 const nk=sstep(-88,-140,y)*(1-.9*sstep(-50,-4,z)*sstep(-150,-118,y)),sh=sstep(-150,-215,y);
 // 寬度：顱側略收，顴骨以下往下巴平順收窄
 const low=sstep(-8,-104,y)*(1-sstep(-112,-150,y));
 nx-=.036*ax*sstep(26,70,ax)*(1-sh);
 nx*=1-.175*low*sstep(8,54,ax)-.135*nk*(1-sh)-.12*sh;
 nx-=3.7*g(y,-76,30)*sstep(38,66,ax)*sstep(-100,-50,z)*sstep(12,-24,z);            // 下頜角、咬肌較薄
 nx*=1-.115*g(y,-104,20)*sstep(-46,-6,z)*Math.exp(-Math.pow(ax/40,4));                // 頦部較窄
 nz=mix(nz,-90+(nz+90)*.89,nk*(1-sh));nz-=5*sh*sstep(-60,0,z);
 nz+=.085*spls(-84-z,24)*(1-sstep(-60,-120,y));                                    // 後腦較小
 // 高度：中下臉略短；頂部略低
 ny+=.030*Math.min(spls(-22-y,16),84)+4.2*sstep(-70,-114,y);ny-=4*sstep(40,112,y);
 // 額頭飽滿、眉弓平順
 nz+=(2.0*g(y,46,22)-3.4*g(y,19,11)*g(ax,0,60))*front*free;
 nz+=1.3*g(ax,42,18)*g(y,-32,17)*front;nx+=(.5*g(y,-18,14)*sstep(-70,-30,z)+2.0*g(y,-31,11)*g(z,-20,24))*sstep(44,60,ax);                                                // 蘋果肌
 // 鼻：樑與翼收窄，鼻尖略短、微翹
 const nw=Math.exp(-Math.pow(ax/26,4)),nm=Math.exp(-Math.pow(ax/23,3))*sstep(18,-8,y)*sstep(-55,-43,y)*sstep(2,16,z);
 nx*=1-.30*nw*sstep(18,-8,y)*sstep(-55,-43,y)*sstep(2,14,z)*mix(.55,1,sstep(-8,-32,y));nz-=nm*sstep(22,42,z)*mix(1.4,4.6,sstep(-4,-36,y));ny+=nm*sstep(16,36,z)*2.5*sstep(-14,-38,y);
 nz-=.7*Math.exp(-ax*ax/70)*g(y,-13,11)*front;
 // 鼻尖上轉、鼻小柱不下垂；鼻翼上半收平，不再像一顆圓球
 {const t=Math.exp(-Math.pow(ax/13,4))*sstep(17,40,z)*sstep(-20,-40,y);ny+=1.3*t;nz-=.9*t*sstep(-36,-46,y);ny-=1.9*g(ax,9.8,5)*g(y,-38.5,5.5)*sstep(10,20,z);const w=g(ax,18,6)*sstep(2,14,z);nz-=.6*g(y,-32,9)*w;nx-=1.1*g(y,-31,10)*w;nz+=.75*g(ax,10,5)*g(y,-32,11)*sstep(4,18,z);}
 // 口周：法令內側的隆起收平，頰前方略補
 nz+=(-.8*g(ax,22,11)*g(y,-57,9)+3.7*g(ax,29,11)*g(y,-47,13)+1.9*g(ax,25,7)*g(y,-41,10)+1.5*g(ax,34,8)*g(y,-58,11)+1.5*g(ax,43,13)*g(y,-55,15)+1.7*g(ax,36,15)*g(y,-64,16))*front;
 // 嘴：略窄、唇較豐滿
 {ny+=(y+69.3)*mix(.24,.46,sstep(-70,-67,y))*Math.exp(-Math.pow(ax/29,4))*front*g(y,-69.3,10.5);nx*=1-.085*Math.exp(-Math.pow(ax/40,4))*g(y,-69,17)*front;nz+=.5*Math.exp(-Math.pow(ax/24,2))*g(y,-70,9)*front;}
 // 顴下頰面補飽，避免頂光下整片陷入陰影
 {const c=g(y,-52,21)*sstep(34,52,ax)*sstep(-78,-48,z);nx+=2.6*c;nz+=1.2*c*front;}
 // 側面輪廓：唇略前、人中微凹、頦唇溝柔和、頦前點退到下唇之後，頦底略短
 nz+=(1.5*Math.exp(-Math.pow(ax/19,2))*g(y,-65,5.5)+.7*Math.exp(-Math.pow(ax/17,2))*g(y,-75,5)-.7*Math.exp(-Math.pow(ax/9,2))*g(y,-54,5)-3.4*Math.exp(-Math.pow(ax/30,2))*sstep(-84,-104,y)*sstep(-136,-116,y))*front;
 ny+=2.2*Math.exp(-Math.pow(ax/34,2))*sstep(-92,-114,y)*sstep(-140,-118,y)*front;
 // 耳朵縮小、貼近頭側
 {const e=ear*sstep(73,85,ax)*g(y,-12,60);nx-=ear*.24*spls(ax-77,5)*g(y,-12,62)*sstep(-20,-55,z);ny+=e*(-12-y)*.09;nz+=e*(-84-z)*.09;}
 o[0]=s*mix(ax,nx,k);o[1]=mix(y,ny,k);o[2]=mix(z,nz,k);return o;}
// 對頂點陣列（位置+法線）套用變形，以切線有限差分重建法線
function warpAttr(c,fn){const o=[0,0,0],q=[0,0,0],r=[0,0,0];
 for(let i=0;i<c.length;i+=8){const x=c[i],y=c[i+1],z=c[i+2],nx=c[i+3],ny=c[i+4],nz=c[i+5],s=nz>=0?1:-1,a=-1/(s+nz),bb=nx*ny*a,e=.4;
  fn(x,y,z,o);fn(x+e*(1+s*nx*nx*a),y+e*s*bb,z-e*s*nx,q);fn(x+e*bb,y+e*(s+ny*ny*a),z-e*ny,r);
  const ax=q[0]-o[0],ay=q[1]-o[1],az=q[2]-o[2],bx=r[0]-o[0],by=r[1]-o[1],bz=r[2]-o[2];let mx=ay*bz-az*by,my=az*bx-ax*bz,mz=ax*by-ay*bx;const l=Math.hypot(mx,my,mz)||1;
  c[i]=o[0];c[i+1]=o[1];c[i+2]=o[2];c[i+3]=mx/l;c[i+4]=my/l;c[i+5]=mz/l;}return c;}
const KIDFEM=.30;                                              // 兒童只套用少量性別差異
const kidShape=(x,y,z,o,ear=1,nw=1)=>{femWarp(x,y,z,o,KIDFEM,ear);return childWarp(o[0],o[1],o[2],o,nw);};
const _g=[0,0,0,0];
function projectTo(sdf,P,it){for(let i=0;i<P.length;i+=3){for(let k=0;k<it;k++){const x=P[i],y=P[i+1],z=P[i+2],d=sdf.d(x,y,z);if(Math.abs(d)<.004)break;sdf.grad(x,y,z,.18,_g);const s=clamp(d/Math.max(_g[3],.45),-1.6,1.6);P[i]-=_g[0]*s;P[i+1]-=_g[1]*s;P[i+2]-=_g[2]*s;}}return P;}
// 以固定方向集做錐形 AO；回傳 [法線3, ao, 厚度]
const AODIR=(()=>{const a=[];for(let i=0;i<10;i++){const z=1-(i+.5)/10*.93,r=Math.sqrt(1-z*z),t=i*2.399963;a.push([r*Math.cos(t),r*Math.sin(t),z]);}return a;})();
function attribs(sdf,P,doAO){const n=P.length/3,out=new Float32Array(n*8),g=[0,0,0,0];
 for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];sdf.grad(x,y,z,.3,g);const nx=g[0],ny=g[1],nz=g[2];let ao=1,th=30;
  if(doAO){const s=nz>=0?1:-1,a=-1/(s+nz),b=nx*ny*a,t1=[1+s*nx*nx*a,s*b,-s*nx],t2=[b,s+ny*ny*a,-ny];let sum=0,ws=0;
   for(const q of AODIR){const dx=q[0]*t1[0]+q[1]*t2[0]+q[2]*nx,dy=q[0]*t1[1]+q[1]*t2[1]+q[2]*ny,dz=q[0]*t1[2]+q[1]*t2[2]+q[2]*nz;let v=1,t=.9;for(let k=0;k<5&&v>.02;k++){const d=sdf.d(x+dx*t,y+dy*t,z+dz*t);v=Math.min(v,clamp(.5+d/(t*.62),0,1));t*=2.3;}sum+=v*q[2];ws+=q[2];}
   ao=sum/ws; // 沿 -n 的厚度
   th=26;for(let t=1.2,k=0;k<9;k++){const d=sdf.d(x-nx*t,y-ny*t,z-nz*t);if(d>-.05&&t>1.5){th=t;break;}t+=Math.max(.8,-d*.9);if(t>26)break;}}
  out.set([x,y,z,nx,ny,nz,ao,th],i*8);}
 return out;}
const _S={};const sdfAt=a=>_S[a]||(_S[a]=new HeadSDF(a));
const b2=A=>{const r=A[58].slice();warpAttr(A[58],femWarp);return r;};
function processChunk(P0,fast){ // 基準 58 歲 → 各年齡
 const A={};const b=projectTo(sdfAt(58),P0.slice(),3);A[58]=attribs(sdfAt(58),b,true);if(fast){A.r=b2(A);return A;}
 const go=(q,a,b,n)=>projectTo(sdfAt(b),earWarp(q.slice(),sdfAt(a).S,sdfAt(b).S),n);
 let p=go(b,58,74,3);p=go(p,74,90,4);A[90]=attribs(sdfAt(90),p,true);
 p=go(b,58,42,3);p=go(p,42,24,4);A[24]=attribs(sdfAt(24),p,true);
 let k8=go(p,24,16,3);k8=go(k8,16,8,4);const c=attribs(sdfAt(8),k8,false);for(let i=0;i<c.length;i+=8){c[i+6]=Math.min(1,A[24][i+6]*1.06);c[i+7]=A[24][i+7];}
 A.r=A[58].slice();for(const q of[24,58,90])warpAttr(A[q],femWarp);A[8]=warpAttr(c,kidShape);return A;}
// 耳朵的厚度逐頂點量測會有階梯，沿網格平滑後透光才會柔和
function smoothThick(A,I,ages){const R=A.r,T=[];for(let t=0;t<I.length;t+=3){const a=I[t]*8;if(Math.abs(R[a])>62&&R[a+1]<34&&R[a+1]>-56&&R[a+2]<-40&&R[a+2]>-125)T.push(I[t],I[t+1],I[t+2]);}
 const id=new Map(),v=[];for(let i=0;i<T.length;i++){let k=id.get(T[i]);if(k===undefined){k=v.length;id.set(T[i],k);v.push(T[i]);}T[i]=k;}
 const n=v.length,s=new Float32Array(n),w=new Float32Array(n);for(const g of ages){const a=A[g],x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=Math.min(a[v[i]*8+7],13);
  for(let it=0;it<14;it++){s.fill(0);w.fill(0);for(let t=0;t<T.length;t+=3){const p=T[t],q=T[t+1],r=T[t+2],m=x[p]+x[q]+x[r];s[p]+=m;s[q]+=m;s[r]+=m;w[p]+=3;w[q]+=3;w[r]+=3;}for(let i=0;i<n;i++)x[i]=s[i]/w[i];}
  for(let i=0;i<n;i++)a[v[i]*8+7]=x[i]+13*sstep(7.5,12.6,x[i]);}}
// 將半側結果展開成整顆頭
function expand(A,M){const o=new Float32Array(M.n*8);for(let i=0;i<M.n;i++){const s=M.slot[i]*8,f=M.mir[i]?-1:1;for(let k=0;k<8;k++)o[i*8+k]=A[s+k];o[i*8]*=f;o[i*8+3]*=f;}return o;}
