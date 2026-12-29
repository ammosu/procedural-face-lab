// ============================================================================
// render.js — 幾何載入、陰影、場景繪製、後製
// ============================================================================
const HW=Math.max(2,Math.min(16,(navigator.hardwareConcurrency||8)-2));
class Pool{constructor(n){const b=new Blob([document.getElementById('wsrc').textContent],{type:'text/javascript'}),u=URL.createObjectURL(b);this.w=[...Array(n)].map(()=>{const w=new Worker(u);w.idle=true;w.onmessage=e=>{w.idle=true;const c=w.cb;w.cb=null;c(e.data.r);this.pump();};w.onerror=e=>console.error('worker',e.message);return w;});this.q=[];}
 run(m,t){return new Promise(r=>{this.q.push([m,t,r]);this.pump();});}
 pump(){for(const w of this.w){if(!this.q.length)return;if(w.idle){const[m,t,r]=this.q.shift();w.idle=false;w.cb=r;w.postMessage(m,t||[]);}}}
 kill(){this.w.forEach(w=>w.terminate());}}
async function buildHead(q,fast,progress){
 const pool=new Pool(HW),hg=hairAxes(),HV=new Float32Array(hg.nx*hg.ny*hg.nz),hj=[];for(let j=0;j<hg.ny;j+=6)hj.push([j,Math.min(hg.ny,j+6)]); // 髮絲用的粗距離場與臉部獨立，排在同一批
 const ax=gridAxes(q),nh=ax.xp.length,nz=ax.Z.length,ny=ax.Y.length,V=new Float32Array(nh*ny*nz);
 const slabs=[];for(let j=0;j<ny;j+=6)slabs.push([j,Math.min(ny,j+6)]);let dn=0;
 await Promise.all(slabs.map(([j0,j1])=>pool.run({job:'slab',ax,j0,j1}).then(r=>{V.set(r,j0*nh*nz);progress(.45*(++dn)/slabs.length);})));
 const hf=Promise.all(hj.map(([j0,j1])=>pool.run({job:'slab',age:24,ax:hg.ax,j0,j1}).then(r=>HV.set(r,j0*hg.nx*hg.nz))));
 const M=surfaceNets(V,ax),A={};const ages=fast?[58,'r']:[...AGES,'r'];const nHalf=M.half.length/3;for(const a of ages)A[a]=new Float32Array(nHalf*8);
 const ch=1500,jobs=[];for(let i=0;i<nHalf;i+=ch)jobs.push(i);dn=0;
 await Promise.all(jobs.map(i=>pool.run({job:'verts',P:M.half.slice(i*3,(i+ch)*3),fast}).then(r=>{for(const a of ages)A[a].set(r[a],i*8);progress(.45+.5*(++dn)/jobs.length);})));
 for(const a of ages)A[a]=expand(A[a],M);smoothThick(A,M.I,ages);if(fast)for(const a of AGES)A[a]=A[58];
 await hf;
 return{n:M.n,I:M.I,A,pool,hg:new HairGrid({...hg,V:HV})};}
function lightVP(pos,ctr=[0,-45,-60],R=205){const d=V3.len(V3.sub(pos,ctr)),n=Math.max(20,d-R),f=d+R*1.6,fov=2*Math.asin(Math.min(.97,R/d));const up=Math.abs((pos[1]-ctr[1])/d)>.95?[0,0,1]:[0,1,0];return{m:M4.mul(M4.persp(fov,1,n,f),M4.look(pos,ctr,up)),nf:[n,f,.5/Math.tan(fov/2),0]};}
class Renderer{
 constructor(cv){this.cv=cv;gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});if(!gl)throw new Error('需要支援 WebGL2 的瀏覽器');
  if(!gl.getExtension('EXT_color_buffer_float'))throw new Error('需要 EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');gl.getExtension('EXT_float_blend');this.vaos={};this.sm=[];}
 setHead(G){this.G=G;this.vb={};for(const a of AGES)this.vb[a]=vbo(G.A[a]);const r=new Float32Array(G.n*6),b=G.A.r;for(let i=0;i<G.n;i++)for(let k=0;k<6;k++)r[i*6+k]=b[i*8+k];this.rest=vbo(r);this.ib=gl.createBuffer();this.vaos={};this.ibUp=false;this.nI=G.I.length;}
 headVAO(a,b){const k=a+'_'+b;if(this.vaos[k])return this.vaos[k];const v=gl.createVertexArray();gl.bindVertexArray(v);const at=(buf,l,n,st,off)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,off);};
  at(this.rest,0,3,24,0);at(this.rest,7,3,24,12);at(this.vb[a],1,3,32,0);at(this.vb[a],2,3,32,12);at(this.vb[a],3,2,32,24);at(this.vb[b],4,3,32,0);at(this.vb[b],5,3,32,12);at(this.vb[b],6,2,32,24);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ib);if(!this.ibUp){gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,this.G.I,gl.STATIC_DRAW);this.ibUp=true;}gl.bindVertexArray(null);return this.vaos[k]=v;}
 init(opt){ // 編譯 shader 並生成貼圖
  this.opt=opt;const D='#define DEPTH\n';this.P={skin:new Prog('skin',HEAD_VS,SKIN_FS),headD:new Prog('headD',D+HEAD_VS,DEPTH_FS),eye:new Prog('eye',EYE_VS,EYE_FS),eyeD:new Prog('eyeD',D+EYE_VS,DEPTH_FS),sss:new Prog('sss',FSQ,SSS_FS),comp:new Prog('comp',FSQ,COMP_FS),down:new Prog('down',FSQ,DOWN_FS),up:new Prog('up',FSQ,UP_FS),dof:new Prog('dof',FSQ,DOF_FS),final:new Prog('final',FSQ,FINAL_FS),copy:new Prog('copy',FSQ,COPY_FS),taa:new Prog('taa',FSQ,TAA_FS),glass:new Prog('glass',FSQ,GLASS_FS)};
  this.n3=makeNoise3();this.det=makeDetail(opt.detail||1024);
  this.sm=[2048,2048,2048].map(s=>fbo([],texDepth(s,s)));this.K=sssKernel();this.eyeMesh();}
 eyeMesh(){const P=[],I=[],nu=96,nv=72;for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){const a=Math.PI*Math.pow(j/nv,1.35)*.62,b=i/nu*2*Math.PI;let r=12.28;const c=Math.max(0,1-(a/.5)**2);r+=.62*Math.pow(c,.8)*(a<.5?1:0);P.push(Math.sin(a)*Math.cos(b)*r,Math.sin(a)*Math.sin(b)*r,Math.cos(a)*r);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*nu+i,b=j*nu+(i+1)%nu;I.push(a,a+nu,b,b,a+nu,b+nu);}
  this.ev=gl.createVertexArray();gl.bindVertexArray(this.ev);vbo(new Float32Array(P));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);this.eN=I.length;gl.bindVertexArray(null);}
 resize(w,h,ss){const W=Math.max(16,Math.round(w*ss)),H=Math.max(16,Math.round(h*ss));if(this.W===W&&this.H===H&&this.msn===this.opt.msaa)return;const oh=this.fr>0?this.tB:null;[this.ms,this.g,this.pA,this.pB,this.col,this.hms,this.hr,this.dofT,this.tA,oh?null:this.tB,...(this.bl||[])].forEach(freeFbo);this.W=W;this.H=H;this.msn=this.opt.msaa;const s=Math.min(this.opt.msaa,gl.getParameter(gl.MAX_SAMPLES));
  this.ms=fboMS(W,H,3,s);const d=texDepth(W,H);this.g=fbo([tex16(W,H),tex16(W,H),tex16(W,H)],d);this.pA=fbo([tex16(W,H)]);this.pB=fbo([tex16(W,H)]);this.col=fbo([tex16(W,H)]);this.hms=fboMS(W,H,1,s,this.ms.rb[3]);this.hr=fbo([tex16(W,H)]);this.dofT=fbo([tex16(W,H)]);this.tA=fbo([tex16(W,H)]);this.tB=fbo([tex16(W,H)]);this.fr=0;
  if(oh){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oh.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.tB.f);gl.blitFramebuffer(0,0,oh.w,oh.h,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.LINEAR);freeFbo(oh);this.fr=1;}   // 自動解析度切換時沿用舊歷史，避免閃一幀粗粒
  this.bl=[];let a=W,b=H;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);this.bl.push(fbo([tex16(a,b)]));}}
 drawHead(p,U){p.use(U);gl.bindVertexArray(this.hv);gl.drawElements(gl.TRIANGLES,this.nI,gl.UNSIGNED_INT,0);}
 drawEyes(p,U){for(const s of[-1,1]){p.use({...U,uSide:s,uGazeE:[U.uGaze[0]+s*(U.uVerge||0),U.uGaze[1]]});gl.bindVertexArray(this.ev);gl.drawElements(gl.TRIANGLES,this.eN,gl.UNSIGNED_SHORT,0);}}
 // 這一幀無法以剛體重投影解釋的變化量（表情、拉扯、光線、風…），用來降低歷史權重
 motion(U){const s=[...U.uMA.map(v=>v*4),...U.uMB.map(v=>v*4),...U.uMC.map(v=>v*4),...U.uMD.map(v=>v*4),U.uJaw*18,U.uSmile*8,U.uPucker*12,U.uWide*8,...U.uPullD,U.uRaise*6,U.uFrown*5,U.uSquint*3,U.uAge*2,U.uHairOn*9,U.uWind[3]*(this.fi&1?2:-2),U.uView,U.uWipe*.1,U.uLenS*4,...U.uLP[0].map(v=>v*.05),...U.uLP[3].map(v=>v*.05*(U.uLC[3][0]>.01?1:0)),U.uExp*20];
  const m=[0,0,0],p=this.pm;if(p)for(let i=0;i<s.length;i++)m[i<7?1:i<10?2:0]+=Math.abs(s[i]-p[i])*.5;this.pm=s;return m.map(v=>Number.isFinite(v)?v:9);}   // [全畫面, 下臉, 眉眼]：表情只降低動到的區域的歷史權重
 frame(U,cam,w,h){ // U：所有 uniform；cam：相機
  const O=this.opt;this.resize(w,h,O.ss);const{W,H}=this,P=this.P;gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.depthMask(true);
  let i=0;while(i<2&&U.uAge>AGES[i+1])i++;this.kA=AGES[i];this.kB=AGES[i+1];U.uMorph=(U.uAge-this.kA)/(this.kB-this.kA);this.hv=this.headVAO(this.kA,this.kB);
  const lv=[lightVP(U.uLP[0]),lightVP(U.uLP[1]),lightVP(U.uLP[3])];U.uSVP=lv.map(x=>x.m);U.uSNF=lv.map(x=>x.nf);U.uSM0=this.sm[0].depth;U.uSM1=this.sm[1].depth;U.uSM2=this.sm[2].depth;
  U.uN3=this.n3;U.uDet=this.det;U.uWr=this.atlas.wr;U.uCo=this.atlas.co;
  // 陰影
  for(let k=0;k<3;k++){const c=U.uLC[k===2?3:k];target(this.sm[k]);gl.clear(gl.DEPTH_BUFFER_BIT);if(c[0]+c[1]+c[2]<1e-4)continue;const S={...U,uVP:lv[k].m,uCam:U.uLP[k===2?3:k],uShadow:1};this.drawHead(P.headD,S);this.drawEyes(P.eyeD,S);if(this.hair&&!(U.uView===1&&!(U.uWipe>0)))this.hair.draw(this,S,{},k===2?2:1);this.extraShadow?.(S,k);}
  // 主幾何
  const asp=W/H,near=Math.max(5,cam.dist-420),far=cam.dist+900;const pj=M4.persp(cam.fov,asp,near,far);const V0=M4.mul(pj,cam.view),mot=this.motion(U);this.fi=((this.fi||0)+1)%16;U.uFr=this.taa===false?0:this.fi;if(this.taa!==false){const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=i/b|0;}return r-.5;};pj[8]+=hal(this.fi+1,2)*2/W;pj[9]+=hal(this.fi+1,3)*2/H;}U.uVP=M4.mul(pj,cam.view);U.uCam=cam.eye;U.uV=cam.view;const nf=[near,far,H*.5/Math.tan(cam.fov/2),0];U.uPxK=1/nf[2];this.pxmm=cam.dist/nf[2];
  target(this.ms);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.drawHead(P.skin,U);this.drawEyes(P.eye,U);this.extraOpaque?.(U);resolveMS(this.ms,this.g);
  gl.disable(gl.DEPTH_TEST);
  // 次表面散射
  let irr=this.g.cols[0];if(U.uSSS>0){for(const[d,s,t]of[[[1/W,0],irr,this.pA],[[0,1/H],this.pA.cols[0],this.pB]]){target(t);P.sss.use({uC:s,uD:this.g.depth,uDir:d,uNF:nf,uW:U.uSSS,uK:this.K});quad();}irr=this.pB.cols[0];}
  target(this.col);P.comp.use({uI:irr,uA:this.g.cols[1],uS:this.g.cols[2],uBg:U.uBg,uAspect:asp,uBgO:[0,0]});quad();
  // 毛髮（MSAA，獨立圖層）
  if(this.hair&&(U.uView===0||U.uView===4||U.uWipe>0&&(U.uView2===0||U.uView2===4))){target(this.hms);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);if(!this.hair.smask)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ZERO,gl.ZERO,gl.ZERO);this.hair.draw(this,U,U.lod||{vellus:1});if(U.uView===0&&this.mouth){gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);gl.depthMask(false);this.mouth.tear(U);gl.depthMask(true);}gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);resolveMS(this.hms,this.hr,false);
   target(this.col);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.SRC_ALPHA);P.copy.use({uC:this.hr.cols[0]});quad();gl.disable(gl.BLEND);
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.hms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.g.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.DEPTH_BUFFER_BIT,gl.NEAREST);}   // 髮絲深度也要給景深、水滴與 TAA 使用
  this.extraFx?.(U,nf);
  let c=this.col.cols[0];if(U.uAp>.01){target(this.dofT);P.dof.use({uC:c,uD:this.g.depth,uNF:nf,uFocus:cam.focus,uAp:U.uAp*nf[2]/2000,uPx:[1/W,1/H]});quad();c=this.dofT.cols[0];}
  if(this.taa!==false){const t=this.tA;target(t);P.taa.use({uC:c,uH:this.tB.cols[0],uPx:[1/W,1/H],uD:this.g.depth,uTan:[Math.tan(cam.fov/2)*asp,Math.tan(cam.fov/2)],uNF:nf,uV:cam.view,uCam:cam.eye,uQ:U.uHeadQ,uT:U.uHeadT,uQp:this.pq||U.uHeadQ,uTp:this.pt||U.uHeadT,uVPp:this.pvp||V0,uMo:[mot[1],mot[2]],uTW:this.fr++?.935*Math.exp(-mot[0]*.9):0});quad();this.pq=[...U.uHeadQ];this.pt=[...U.uHeadT];this.pvp=V0;this.tA=this.tB;this.tB=t;c=t.cols[0];}
  // 雪花沒有運動向量，放到 TAA 之後合成，才不會拖出重影
  if(this.airFx?.()){const t=c===this.dofT.cols[0]?this.pA:this.dofT;target(t);P.copy.use({uC:c});quad();this.airFx({...U,uVP:V0},nf,t);c=t.cols[0];}
  // 玻璃杯：折射已完成的畫面
  if(this.glass&&this.glass.v>.004){const t=c===this.dofT.cols[0]?this.pA:this.dofT;target(t);P.glass.use({...U,...this.glass.uniforms(cam),uC:c,uPx:[1/W,1/H],uTan:[Math.tan(cam.fov/2)*asp,Math.tan(cam.fov/2)],uV:cam.view,uVP:V0,uGT:[0,-46,-20]});quad();c=t.cols[0];}
  // 光暈
  let s=c,sw=W,sh=H;for(let k=0;k<this.bl.length;k++){const t=this.bl[k];target(t);P.down.use({uC:s,uPx:[1/sw,1/sh],uTh:k?0:.9});quad();s=t.cols[0];sw=t.w;sh=t.h;}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let k=this.bl.length-2;k>=0;k--){const t=this.bl[k];target(t);P.up.use({uC:this.bl[k+1].cols[0],uPx:[1/this.bl[k+1].w,1/this.bl[k+1].h]});quad();}gl.disable(gl.BLEND);
  target(null,w,h);P.final.use({...U,uC:c,uB:this.bl[0].cols[0],uPx:[1/W,1/H],uRH:H});quad();
 }
}
// Jimenez 可分離 SSS 核
function sssKernel(){const st=[.52,.40,.27],fo=[1,.34,.22],n=21,R=3,K=[];const g=(v,r,k)=>Math.exp(-((r/(.001+fo[k]))**2)/(2*v))/(2*Math.PI*v);const prof=(r,k)=>.100*g(.0484,r,k)+.118*g(.187,r,k)+.113*g(.567,r,k)+.358*g(1.99,r,k)+.078*g(7.41,r,k);
 const off=[...Array(n)].map((_,i)=>{const o=-R+2*R*i/(n-1);return Math.sign(o)*R*(o*o)/(R*R);});const w=off.map((o,i)=>{const a=i>0?Math.abs(o-off[i-1])/2:0,b=i<n-1?Math.abs(o-off[i+1])/2:0;return[0,1,2].map(k=>(a+b)*prof(o,k));});
 for(let k=0;k<3;k++){const s=w.reduce((a,b)=>a+b[k],0);w.forEach(q=>q[k]/=s);}const m=(n-1)/2;const o=[[...w[m].map((v,k)=>mix(1,v,st[k])),0]];for(let i=0;i<n;i++)if(i!==m)o.push([...w[i].map((v,k)=>v*st[k]),off[i]]);return o;}
