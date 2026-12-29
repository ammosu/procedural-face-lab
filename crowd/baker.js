
// Runs inside the original renderer. Extract its deformed vertices with transform feedback.
const EAR_CELL=1.6,LIP_CELL=1.55
window.baker=()=>{
 const a=window.__app,R=a.R,G=R.G;
 const tf=new Prog('geometry',HEAD_VS,'out vec4 c;void main(){c=vec4(1.);}');
 gl.transformFeedbackVaryings(tf.p,['vW'],gl.INTERLEAVED_ATTRIBS);gl.linkProgram(tf.p);tf.done();
 const buf=gl.createBuffer(), raw=new Float32Array(G.n*3)
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,raw.byteLength,gl.DYNAMIC_READ)
 const keys=new Map(),idx=[],map=new Int32Array(G.n),counts=[],base=G.A[58].slice()
 // 耳朵：形變場、法線修正、耳部毛髮跟隨
 const field=new EarField(base,8,G.n),normals=new EarNormals(G.I,field.id,G.n),H=R.hair.H,hairField=new EarField(H.st,18,H.n)
 field.link(normals.T);healEarBack(G,AGES,base,field.id,normals)
 const zone=new Float32Array(G.n),fine=new Uint8Array(G.n),back=new Float32Array(G.n).fill(1),S58=sdfAt(58).S
 {const L=[0,0,0],q={t:0}
  for(let i=0;i<G.n;i++){const x=Math.abs(base[i*8]),y=base[i*8+1],z=base[i*8+2]
   if(x<48||y<-100||y>65||z>-35||z<-160)continue
   const [u,v,w]=earLocal(x,y,z,S58,L);let d=pl2(EAROUT,u,v,q);if(inPoly(EAROUT,u,v))d=-d
   // 耳部圖塊的範圍；耳後需要較寬，蓋掉側面投影殘留的耳影
   zone[i]=u>4?sstep(11,3,d):sstep(20,12,d);if(zone[i]>0)fine[i]=1
   back[i]=1-sstep(-.8,.2,w-earTab(u,v)[0])*sstep(-1.5,-3.5,d)} // 耳殼正面永遠不取後側貼圖
  for(let m=0;m<field.id.length;m++)if(field.F[m].out<5&&field.F[m].bd>.8)fine[field.id[m]]=2}
 const order=[...Array(G.n).keys()].sort((a,b)=>(fine[b]>0)-(fine[a]>0)||a-b)
 let earN=0
 for(const i of order){
  const [x,y,z]=base.subarray(i*8,i*8+3)
  // 嘴唇外側用較細的分群，唇峰、唇珠與左右差異才留得住；口腔內壁不需要
  const lip=Math.abs(x)<35&&y>-83&&y<-56&&z+.0148*x*x>13
  const sz=fine[i]===2?EAR_CELL:fine[i]?4.2:lip?LIP_CELL:z>-8&&Math.abs(x)<54&&y>-99&&y<30?2.35:z>-90&&y>-116?3.85:6.8
  // 薄耳殼的正反面分開合併，否則會黏成一片
  const nx=base[i*8+3]*Math.sign(x)*.868+base[i*8+5]*.497
  const k=[sz,Math.round(x/sz),Math.round(y/sz),Math.round(z/sz),fine[i]===2?nx>0:0].join('/')
  if(!keys.has(k)){keys.set(k,counts.length);counts.push(0);if(fine[i])earN=counts.length}
  map[i]=keys.get(k);counts[map[i]]++
 }
 for(let i=0;i<G.I.length;i+=3){
  let x=map[G.I[i]],y=map[G.I[i+1]],z=map[G.I[i+2]]
  if(x!==y&&x!==z&&y!==z)idx.push(x,y,z)
 }
 const headN=keys.size
 // Cover both eye apertures with culled spherical caps behind the eyelids.
 for(let s=0;s<2;s++)for(let j=0;j<8;j++)for(let t=0;t<24;t++){
  let i=headN+s*216+j*24+t,k=i+(t===23?-23:1)
  idx.push(i,i+24,k,k,i+24,k+24)
 }
 const N=headN+432
 if(N>128*176)throw Error('LOD too large '+N) // engine.js 的幾何貼圖每人 128 × 176
 function pack(bytes){
 let b='';for(let i=0;i<bytes.length;i+=16384)b+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(b)}
 // 將此人的左右耳參數寫進目前年齡會用到的頂點緩衝
 const work=Object.fromEntries(AGES.map(g=>[g,{v:G.A[g].slice(),h:H.pos[g].slice()}]))
 function shapeEars(p){
  let i=0;while(i<2&&p.params.age>AGES[i+1])i++
  for(const g of [AGES[i],AGES[i+1]]){const {v,h}=work[g]
   field.apply(G.A[g],v,8,g,p.ear);normals.fix(G.A[g],v)
   gl.bindBuffer(gl.ARRAY_BUFFER,R.vb[g]);gl.bufferSubData(gl.ARRAY_BUFFER,0,v)
   hairField.apply(H.pos[g],h,3,g,p.ear)
   gl.bindBuffer(gl.ARRAY_BUFFER,R.hair.p[g]);gl.bufferSubData(gl.ARRAY_BUFFER,0,h)}
  gl.bindBuffer(gl.ARRAY_BUFFER,null)
  return work[AGES[i+1]].v
 }
 // 耳部相機：0、1 為外側，2、3 為後側（與 engine.js 的 EARVIEW 相同）
 const view=(k,x,y,z)=>{const s=k%2?1:-1,a=s*EARCAM.yaw[k>>1],c=Math.cos(a),n=Math.sin(a),px=x-s*EARCAM.x,pz=z-EARCAM.z
  const d=EARCAM.dist-(n*px+c*pz),f=EARCAM.dist/d;return [.5+(c*px-n*pz)*f/EARCAM.w,.5-(y-EARCAM.y)*f/EARCAM.h,d]}
 // 以高密度頂點做深度圖，判斷每個頂點從外側或後側是否看得見
 let lost=0
 function earWeights(nv){lost=0
  const vis=[0,1].map(()=>new Float32Array(G.n)),W=80,HH=110,out=new Float32Array(earN*2),cnt=new Float32Array(earN)
  for(let c=0;c<4;c++){const zb=new Float32Array(W*HH).fill(1e9),L=[]
   for(let i=0;i<G.n;i++){if((raw[i*3]>0)!==!!(c%2)||Math.abs(raw[i*3])<25)continue
    const [a,b,d]=view(c,raw[i*3],raw[i*3+1],raw[i*3+2]),x=Math.floor(a*W),y=Math.floor(b*HH);if(x<0||y<0||x>=W||y>=HH)continue
    if(fine[i])L.push(i,x,y,d);zb[y*W+x]=Math.min(zb[y*W+x],d)}
   for(let j=0;j<L.length;j+=4){let m=0;for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const X=L[j+1]+x,Y=L[j+2]+y;if(X<0||Y<0||X>=W||Y>=HH||L[j+3]<zb[Y*W+X]+2.4)m++}vis[c>>1][L[j]]=m/9}}
  for(let i=0;i<G.n;i++){if(!fine[i])continue
   const m=map[i],s=Math.sign(raw[i*3]),n=nv.subarray(i*8+3,i*8+6)
   const f=EARCAM.yaw.map(a=>Math.max(0,.08+s*Math.sin(a)*n[0]+Math.cos(a)*n[2]))
   const o=vis[0][i]*f[0]**2+.004,r=vis[1][i]*f[1]**2+(f[1]>f[0]?.02:.001)
   // 接近圖塊邊界時淡回一般投影，避免邊緣像素被拉長
   const t=r/(o+r)*back[i],edge=[0,2].map(k=>{const [a,b]=view((s>0?1:0)+k,raw[i*3],raw[i*3+1],raw[i*3+2]);return sstep(.01,.06,Math.min(a,1-a,b,1-b))}),E=mix(edge[0],edge[1],t)
   if(fine[i]===2&&E<.9)lost++
   out[m*2]+=zone[i]*E;out[m*2+1]+=t;cnt[m]++}
  return Int16Array.from({length:earN},(_,m)=>Math.round(127*out[m*2]/cnt[m])*128+Math.round(127*out[m*2+1]/cnt[m]))
 }
 window.earCheck=()=>{let neg=0,n=0;for(const i of normals.v){const d=[0,1,2].reduce((s,e)=>s+G.A[58][i*8+3+e]*normals.a[i*3+e],0);n++;if(d<0)neg++}return {n,neg}}
 window.mesh=nv=>{
  gl.bindBuffer(gl.ARRAY_BUFFER,null);tf.use(a.U);gl.bindVertexArray(R.hv);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf)
  gl.enable(gl.RASTERIZER_DISCARD);gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,G.n);gl.endTransformFeedback();gl.disable(gl.RASTERIZER_DISCARD)
  gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,raw);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null)
  const v=new Float32Array(N*3)
  for(let i=0;i<G.n;i++)for(let j=0;j<3;j++)v[map[i]*3+j]+=raw[i*3+j]/counts[map[i]]
  let off=headN*3
  for(let s of [-1,1])for(let j=0;j<=8;j++)for(let t=0;t<24;t++){
    const theta=t*Math.PI/12,r=j*1.88,dx=r*Math.cos(theta),dy=r*Math.sin(theta)

    // Approximate the displaced orbital center for each identity.
    let centre=window.person.dna
    v[off++]=s*(32+centre[2])*(1+centre[0])+dx*(1+centre[0])+.8
    v[off++]=dy+centre[11]*dx*s/14
    v[off++]=Math.sqrt(Math.max(0,12.5**2-r*r))-.6
  }
  if(v.some(x=>!Number.isFinite(x)||Math.abs(x)>500)||Math.max(...v.subarray(0,headN*3))<90)throw Error('invalid mesh '+window.person.id+' '+v.filter(x=>!Number.isFinite(x)||Math.abs(x)>500).length+' '+v.slice(0,6))
  const ew=earWeights(nv)
  const o=new Int16Array(N*3+earN);o.set(Int16Array.from(v,x=>Math.round(x*100)));o.set(ew,N*3)
  return {geo:pack(new Uint8Array(o.buffer)),miss:lost}
 }
 let old=R.frame.bind(R)
 R.frame=(u,...args)=>{
  let g=window.person.dna
  for(let i=0;i<4;i++)u['dna'+'ABCD'[i]]=g.slice(i*4,i*4+4)
  u.uBg=[.013,.018,.022]
  u.uLenB=[.5,1,1.75,3.8,1.1,2.7,.9][window.person.id%7];return old(u,...args)
 }
 window.bake=(p)=>{
  window.person=p
  const images=[],cv=document.createElement('canvas'),ctx=cv.getContext('2d')
  cv.width=1024;cv.height=1024
  Object.assign(a.S,a.PARAM,p.params,p.mouth,{dist:1550,tx:0,ty:-17,tz:-66,pitch:0,yaw:0,follow:0,fov:11.5,blinkL:.10,blinkR:.11,gazeX:0,gazeY:0,dof:0,vig:0,grain:.006,ss:1,keyI:.9,fillI:1.75,ambI:1.55,rimI:.42,headYaw:0,headPitch:0,headRoll:0})
  const nv=shapeEars(p)
  a.settle(10)
  ctx.drawImage(a.cv,0,0,512,640)
  const portrait=a.cv.toDataURL('image/webp',.94).split(',')[1]
  const {geo,miss}=window.mesh(nv)
  a.S.blinkL=a.S.blinkR=1;a.settle(5)
  ctx.drawImage(a.cv,0,0,512,640,0,640,256,320)
  a.S.blinkL=a.S.blinkR=0
  for(let [yaw,x,y] of [[-80,512,0],[80,768,0],[180,512,320]]){
   a.S.yaw=yaw;a.settle(4);ctx.drawImage(a.cv,x,y,256,320)
  }
  // 四張耳部特寫：左右耳的外側與後側
  Object.assign(a.S,{dist:EARCAM.dist,ty:EARCAM.y,tz:EARCAM.z,fov:2*Math.atan(EARCAM.h/2/EARCAM.dist)*180/Math.PI})
  a.S.exposure=p.params.exposure/mix(.86,1,sstep(1.4,4.6,a.S.fov))
  const cw=EARCAM.w/EARCAM.h/.8*512
  EARCAM.rect.forEach(([x,y,w,h],k)=>{const s=k%2?1:-1;a.S.tx=s*EARCAM.x;a.S.yaw=s*EARCAM.yaw[k>>1]*180/Math.PI;a.S.trans=k<2?1:.3;a.settle(7);ctx.drawImage(a.cv,256-cw/2,0,cw,640,x,y,w,h)})
  return {geo,miss,portrait,atlas:cv.toDataURL('image/webp',.91).split(',')[1],error:gl.getError()}
 }
 return {original:G.n,N,earN,triangles:idx.length/3,idx:pack(new Uint8Array(new Uint16Array(idx).buffer))}
}



