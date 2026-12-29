// 每人獨立的耳朵形變。以原作的耳部解剖座標（u 前、v 上、w 外）為基礎，
// 重塑外輪廓、耳輪、對耳輪、耳甲、耳屏與耳垂，並只改動耳朵，耳根平滑接回頭側。
const EC=[EAR.yaw,EAR.pitch,EAR.roll].map(a=>[Math.cos(a),Math.sin(a)])
function earLocal(x,y,z,S,o){
 const [[c1,s1],[c2,s2],[c3,s3]]=EC,px=x-EAR.o[0],py=y-EAR.o[1],pz=z-EAR.o[2]
 let w=px*c1+pz*s1,u=-px*s1+pz*c1,v=py,t=u*c2-v*s2;v=u*s2+v*c2;u=t
 t=v*c3-w*s3;w=v*s3+w*c3;v=t
 const e=S.earScale;u/=e;v/=e;w/=e;if(v<-14)v=-14+(v+14)/S.lobe
 o[0]=u;o[1]=v;o[2]=w;return o}
function earWorld(u,v,w,S,o){
 const [[c1,s1],[c2,s2],[c3,s3]]=EC,e=S.earScale
 if(v<-14)v=-14+(v+14)*S.lobe
 u*=e;v*=e;w*=e;let t=v*c3+w*s3;w=-v*s3+w*c3;v=t
 t=u*c2+v*s2;v=-u*s2+v*c2;u=t
 o[0]=w*c1-u*s1+EAR.o[0];o[1]=v+EAR.o[1];o[2]=w*s1+u*c1+EAR.o[2];return o}
// 中曲面各構造的高度分量，公式與 sdf.js 的 earMid 對應
function earParts(u,v,o){
 const q={t:0},da=pl2(EARANTI,u,v,q),at=q.t,ds=pl2(EARSUP,u,v,q),ts=q.t,di=pl2(EARINF,u,v,q),ti=q.t,dh=pl2(EARHELIX,u,v,q),ht=q.t
 const conch=Math.exp(-Math.pow(((u-3)/9.2)**2+((v+5.5)/11)**2,1.7)),cymba=Math.exp(-Math.pow(((u-1)/8)**2+((v-6)/5)**2,1.5))
 o[0]=6.6*G(da,3.3+2.7*(1-sstep(0,.3,at)))*(.35+.65*sstep(0,.4,at))*(1-.25*at)
 o[1]=3.6*G(ds,3.0+1.2*ts)*(1-G(da,5))*(1-.75*sstep(.45,1,ts))
 o[2]=3.8*G(di,2.4+.8*ti)*(1-G(da,5))*(1-.7*sstep(.5,1,ti))
 o[3]=-1.7*Math.exp(-(((u-3.5)/5)**2+((v-19)/4.2)**2))
 o[4]=-3.3*G(dh-5.2,2.2)*sstep(.18,.3,ht)*sstep(.90,.68,ht)
 o[5]=2.8*Math.exp(-(((u-1)/4.8)**2+((v+17)/5)**2))
 o[6]=-9.8*conch-4.8*cymba*(1-conch)
 return o}
const bump=(u,v,a,b,r)=>Math.exp(-((u-a)**2+(v-b)**2)/(r*r))
class EarField{
 // rest：58 歲靜止座標；先求出所有頂點不隨身分改變的權重
 constructor(rest,stride,n){
  const sdf=sdfAt(58),S=sdf.S,L=[0,0,0],q={t:0};this.sdf=sdf;this.id=[];this.F=[]
  for(let i=0;i<n;i++){
   const X=rest[i*stride],x=Math.abs(X),y=rest[i*stride+1],z=rest[i*stride+2]
   if(x<56||y<-85||y>50||z>-40||z<-140)continue
   const [u,v,w]=earLocal(x,y,z,S,L)
   if(Math.abs(u)>36||v>46||v<-50)continue
   let out=pl2(EAROUT,u,v,q);if(inPoly(EAROUT,u,v))out=-out
   const bd=sdf.body(x,y,z),near=sstep(11,2,out)
   const ks=sstep(.2,4.5,bd)*near,k=sstep(1.2,8.5,bd)*near
   if(ks<=0)continue
   const dh=pl2(EARHELIX,u,v,q),ht=q.t,c=EARHELIX,f=ht*(c.length-1),j=Math.min(c.length-2,f|0)
   const hr=mix(2,mix(3.1,1.1,sstep(.4,.95,ht)),sstep(0,.25,ht)),hw=mix(-4.6,mix(4.6,1.6,sstep(.55,.92,ht)),sstep(0,.24,ht))
   const wh=sstep(hr+3.6,hr+.4,Math.hypot(dh,(w-hw)*.92))
   this.id.push(i);this.F.push({X,s:X<0?-1:1,k,ks,ht,wh,hw,hu:mix(c[j][0],c[j+1][0],f-j),hv:mix(c[j][1],c[j+1][1],f-j),out,bd})
  }}
 // 把 base（stride 欄）中的耳部頂點依左右參數形變後寫入 dst；ao 欄位存在時一併調整
 apply(base,dst,stride,age,ear,offset=0){
  const S=sdfAt(age).S,L=[0,0,0],A=[],B=[],P=[0,0,0],push=this.nb?new Float32Array(this.id.length):null
  for(let m=0;m<this.id.length;m++){
   const i=this.id[m]*stride+offset,f=this.F[m],g=f.s<0?ear.right:ear.left,{k,ks}=f
   earLocal(Math.abs(base[i]),base[i+1],base[i+2],S,L)
   const u0=L[0],v0=L[1],w0=L[2],M=earTab(u0,v0)[0];let u=u0,v=v0,w=w0
   // --- 內部構造：對耳輪可前後移動，各分量獨立縮放 ---
   earParts(u,v,A);earParts(u-g.antiShift,v,B)
   const d=(B[0]*g.antihelix-A[0])+(B[1]*g.crusUp-A[1])+(B[2]*g.crusLow-A[2])+A[3]*(g.fossa-1)+A[4]*(g.scapha-1)+A[5]*(g.antitragus-1)+A[6]*(g.concha-1)
   const inner=sstep(1.5,-2.5,f.out)
   w+=d*k*inner
   // --- 耳輪：沿管狀中心線增減粗細，另可抬高、內捲；達爾文結節 ---
   const top=sstep(.12,.3,f.ht),h=f.wh*k
   const th=(g.helixThick-1)*h*(1-.35*sstep(.75,1,f.ht))
   u+=(u0-f.hu)*th;v+=(v0-f.hv)*th;w+=(w0-f.hw)*th+g.helixLift*h*top*sstep(.98,.7,f.ht)
   const dw=g.darwin*G(f.ht-.565,.05)*h;u+=2.3*dw;v-=1.3*dw;w+=1.1*dw
   // --- 耳屏 ---
   const tr=g.tragus*Math.exp(-((u0-9.8)**2+((v0+7.4)*.8)**2+(w0-.5)**2)/42)*ks;w+=tr*.85;u-=tr*.75
   // --- 外輪廓 ---
   const rim=ks*sstep(-13,-1,f.out)
   const t=(v0+33)/64,back=sstep(5,-7,u0-9)
   const Wd=g.width*(1+g.topWidth*sstep(.45,.95,t))*(1+g.lobeWidth*sstep(.34,.08,t))
   let du=(u-9)*(Wd-1)*back,dv=(v+4)*(g.height-1)
   const e1=g.corner*bump(u0,v0,-15.5,20.5,11);du-=.78*e1*rim;dv+=.62*e1*rim
   const e2=g.apex*bump(u0,v0,-9,30,10);du-=.45*e2*rim;dv+=.9*e2*rim
   du-=g.back*bump(u0,v0,-19,2,13)*rim
   // --- 耳垂：長度、厚度、游離或貼連、內外捲 ---
   const lb=sstep(-14,-31,v0),free=1-2*g.lobeAttach
   dv-=g.lobeLength*lb
   const nt=bump(u0,v0,10.5,-28,7),bk=bump(u0,v0,-5.5,-28,8.5),lo=bump(u0,v0,1,-33,8)
   if(free>0){du-=3*free*nt-1.2*free*bk;dv+=1.9*free*nt-1.2*free*lo;du-=1.8*free*bump(u0,v0,-4,-30,7)}
   else{du+=-3.2*free*nt;dv+=-(1.5*nt+3*bk+1.2*lo)*free}
   w+=((w0-M)*g.lobeThick*lb+g.lobeCurl*lb*lb*sstep(9,-2,u0)+(free>0?2.2*free:6*free)*nt)*k
   u+=du*ks;v+=dv*ks
   // --- 杯狀前傾與整體角度，樞軸在耳前附著緣 ---
   w+=g.cup*sstep(8,31,v0)**2*k
   const R=Math.PI/180;w+=(v+6)*Math.tan(g.flare*R)*k
   let a=g.protrude*R*k,x=u-11,y=w+6,ca=Math.cos(a),sa=Math.sin(a);u=11+x*ca+y*sa;w=-6-x*sa+y*ca
   a=g.tilt*R*ks;x=u-6;y=v+6;ca=Math.cos(a);sa=Math.sin(a);u=6+x*ca-y*sa;v=-6+x*sa+y*ca
   v+=g.rise*ks
   earWorld(u,v,w,S,P)
   // --- 防止貼頭的耳殼穿入顱側：保留殼厚與耳後溝 ---
   if(push&&k>.05&&P[1]>-75){const need=Math.min(f.bd,1.6+clamp(w0-M+2.2,0,5))*k
    let p=0;for(let r=0;r<3;r++){const b=this.sdf.body(P[0]+p*.95,P[1],P[2]-p*.2);if(b>=need)break;p+=need-b}
    push[m]=p}
   dst[i]=P[0]*f.s;dst[i+1]=P[1];dst[i+2]=P[2]
   if(stride===8)dst[i+6]=clamp(base[i+6]*Math.exp(clamp(.055*d*k*inner,-.5,.35)),0,1)
  }
  if(push){ // 推移量沿網格擴散，耳緣才不會出現鋸齒
   let a=push,b=new Float32Array(a.length)
   for(let it=0;it<24;it++){for(let m=0;m<a.length;m++){const N=this.nb[m];let s=0;for(const j of N)s+=a[j];s=N.length?s/N.length:a[m];b[m]=Math.max(it<16?push[m]*.85:0,mix(a[m],s,.6))}[a,b]=[b,a===push?new Float32Array(a.length):a]}
   for(let m=0;m<a.length;m++)if(a[m]>.001){const i=this.id[m]*stride+offset,s=this.F[m].s,p=a[m]*sstep(0,.3,this.F[m].k);dst[i]+=s*p*.95;dst[i+2]-=p*.2}
  }}
 link(T){const at=new Map(this.id.map((v,m)=>[v,m])),nb=this.id.map(()=>new Set())
  for(let t=0;t<T.length;t+=3)for(let e=0;e<3;e++){const m=at.get(T[t+e]);if(m===undefined)continue;for(let o=1;o<3;o++){const j=at.get(T[t+(e+o)%3]);if(j!==undefined)nb[m].add(j)}}
  this.nb=nb.map(s=>[...s])}
}
// 以三角形法線的變化修正原有平滑法線
class EarNormals{
 constructor(I,ids,n){const f=new Uint8Array(n);for(const i of ids)f[i]=1;this.T=[];const s=new Set()
  for(let t=0;t<I.length;t+=3)if(f[I[t]]||f[I[t+1]]||f[I[t+2]]){this.T.push(I[t],I[t+1],I[t+2]);s.add(I[t]).add(I[t+1]).add(I[t+2])}
  this.v=[...s];this.a=new Float32Array(n*3);this.b=new Float32Array(n*3)}
 sum(A,o){for(const i of this.v)o[i*3]=o[i*3+1]=o[i*3+2]=0
  const T=this.T;for(let t=0;t<T.length;t+=3){const a=T[t]*8,b=T[t+1]*8,c=T[t+2]*8
   const x=A[b]-A[a],y=A[b+1]-A[a+1],z=A[b+2]-A[a+2],p=A[c]-A[a],q=A[c+1]-A[a+1],r=A[c+2]-A[a+2],N=[z*q-y*r,x*r-z*p,y*p-x*q] // 原網格繞向朝內，取反
   for(let j=0;j<3;j++)for(let e=0;e<3;e++)o[T[t+j]*3+e]+=N[e]}
  for(const i of this.v){const l=Math.hypot(o[i*3],o[i*3+1],o[i*3+2])||1;for(let e=0;e<3;e++)o[i*3+e]/=l}}
 fix(base,dst){this.sum(base,this.a);this.sum(dst,this.b)
  for(const i of this.v){const N=[0,1,2].map(e=>base[i*8+3+e]+this.b[i*3+e]-this.a[i*3+e]);let l=Math.hypot(...N)
   if(l<.3){for(let e=0;e<3;e++)N[e]=this.b[i*3+e];l=1}
   for(let e=0;e<3;e++)dst[i*8+3+e]=N[e]/l}}
}
// 原模型耳背與耳根交接處有一道窄裂縫，外翻後會露出鋸齒；先把耳背谷地鬆弛成連續曲面。
function healEarBack(G,ages,rest,ids,normals){
 const sdf=sdfAt(58),L=[0,0,0],q={t:0},W=new Map()
 for(const i of ids){const x=Math.abs(rest[i*8]),y=rest[i*8+1],z=rest[i*8+2];earLocal(x,y,z,sdf.S,L)
  const [u,v,w]=L;let out=pl2(EAROUT,u,v,q);if(inPoly(EAROUT,u,v))out=-out
  const a=sstep(.2,-1.2,w-earTab(u,v)[0])*sstep(-.5,-4,out)*sstep(.1,1.2,sdf.body(x,y,z));if(a>.01)W.set(i,a)}
 const nb=new Map([...W.keys()].map(i=>[i,new Set()])),T=normals.T
 for(let t=0;t<T.length;t+=3)for(let e=0;e<3;e++){const s=nb.get(T[t+e]);if(s)s.add(T[t+(e+1)%3]).add(T[t+(e+2)%3])}
 const list=[...W].map(([i,a])=>[i,a*.6,[...nb.get(i)]]),old=ages.map(g=>G.A[g].slice())
 ages.forEach((g,n)=>{const A=G.A[g],B=new Float32Array(list.length*3)
  for(let it=0;it<45;it++){
   list.forEach(([i,a,N],m)=>{for(let e=0;e<3;e++){let s=0;for(const j of N)s+=A[j*8+e];B[m*3+e]=mix(A[i*8+e],s/N.length,a)}})
   list.forEach(([i],m)=>{for(let e=0;e<3;e++)A[i*8+e]=B[m*3+e]})}
  normals.fix(old[n],A)
  for(const [i,a] of W){const N=[0,1,2].map(e=>mix(A[i*8+3+e],normals.b[i*3+e],a)),l=Math.hypot(...N)||1;for(let e=0;e<3;e++)A[i*8+3+e]=N[e]/l;A[i*8+6]=Math.max(A[i*8+6],.4*a)}})
}
