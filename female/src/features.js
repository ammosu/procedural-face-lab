// ============================================================================
// features.js — 皺紋流場、斑點、微血管的程式化分佈
// ============================================================================
class ZMap{ // 由靜止網格建立正面深度查表
 constructor(R,n){const W=this.W=161,H=this.H=345;const z=this.z=new Float32Array(W*H).fill(-999);for(let i=0;i<n;i++){const x=Math.round(R[i*8]+80),y=Math.round(R[i*8+1]+224),v=R[i*8+2];if(x<0||y<0||x>=W||y>=H||v<-95)continue;const nz=R[i*8+5];if(nz<.02)continue;const k=y*W+x;if(v>z[k])z[k]=v;}
  for(let it=0;it<6;it++){const c=z.slice();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const k=y*W+x;if(c[k]>-900)continue;let s=0,m=0;for(const q of[k-1,k+1,k-W,k+W])if(c[q]>-900){s+=c[q];m++;}if(m)z[k]=s/m;}}}
 at(x,y){const a=clamp(x+80,0,this.W-1.01),b=clamp(y+224,0,this.H-1.01),i=a|0,j=b|0,f=a-i,g=b-j,z=this.z,k=j*this.W+i;const v=(z[k]*(1-f)+z[k+1]*f)*(1-g)+(z[k+this.W]*(1-f)+z[k+this.W+1]*f)*g;return v<-150?-70:v;}
 p(x,y){return[x,y,this.at(x,y)];}}
// 皺紋走向場（與皮下肌肉收縮方向垂直）
function creaseDir(x,y){const s=x<0?-1:1,ax=Math.abs(x);let vx=0,vy=0;const add=(w,a,b)=>{const l=Math.hypot(a,b)||1;vx+=w*a/l;vy+=w*b/l;};
 const fore=sstep(18,34,y);add(fore*3,1,-.10*Math.sin(ax*.06));
 const ex=ax-32,ey=y,er=Math.hypot(ex,ey);const eye=Math.exp(-Math.pow((er-19)/11,2))*(1-fore);
 const out=sstep(6,16,ex);add(eye*2.4*(1-out),-ey,ex);add(eye*3*out,ex-2,ey*1.1);         // 眼周：同心；外側：放射（魚尾）
 const my=y+68.6,mr=Math.hypot(ax*.75,my);add(2.6*Math.exp(-Math.pow((mr-13)/9,2)),ax*.9+.1,my*1.4);    // 口周放射
 add(1.2*sstep(26,44,ax)*sstep(-12,-30,y),-.42,-1);                                          // 頰：斜向下
 add(1.6*sstep(-105,-122,y),1,.05);                                                          // 頸：水平
 add(.9*Math.exp(-Math.pow(ax/13,2))*sstep(-40,-20,y)*sstep(16,4,y),.8,.35);
 add(.25,1,-.3);return[vx*s,vy];}
function walk(Z,x,y,len,r,wob){const pts=[],n=Math.max(3,Math.ceil(len/1.6)),st=len/n;let a=0;let px=x,py=y,dx0=0,dy0=0;for(let i=0;i<=n;i++){pts.push(Z.p(px,py));let[dx,dy]=creaseDir(px,py);const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;if(dx*dx0+dy*dy0<0){dx=-dx;dy=-dy;}dx0=dx;dy0=dy;a+=(r()-.5)*wob;a*=.85;const c=Math.cos(a),s=Math.sin(a);const ux=dx*c-dy*s,uy=dx*s+dy*c,sl=clamp((Z.at(px+ux*1.5,py+uy*1.5)-Z.at(px-ux*1.5,py-uy*1.5))/3,-6,6),q=st/Math.sqrt(1+sl*sl);px+=ux*q;py+=uy*q;}return pts;}
function inOpen(x,y){const lx=Math.abs(x)-32;if(lx>-17&&lx<15&&y<lidUp(lx)+1&&y>lidLo(lx)-1)return true;return Math.abs(x)<30&&y<lipTop(Math.abs(x))+.6&&y>lipBot(Math.abs(x))-.6;}
function makeAtlas(Z,size){
 const r=rng(4242),W=new SegBatch(),seg=new Prog('seg',SEG_VS,SEG_FS);const J=(a)=>(r()-.5)*2*a;
 const wav=(pts,amp,n=20)=>{const c=crv(pts,n),k=r()*9;return c.map(([x,y],i)=>Z.p(x+J(amp*.25),y+Math.sin(i*.9+k)*amp*.5+J(amp*.45)));};
 const wvx=(pts,amp,n=20)=>{const c=crv(pts,n),k=r()*9;return c.map(([x,y],i)=>{const a=J(amp*.25),b=J(amp*.45);return Z.p(x+Math.sin(i*.42+k)*amp*.55+Math.sin(i*1.1+k*2)*amp*.2+b,y+a);});};   // 直向紋：左右起伏
 const both=(f)=>{f(1);f(-1);};
 // 額頭橫紋：R=中年, G=老年, B=挑眉／皺眉時加深, A=瞇眼／微笑時加深
 const fh=[[31,.50],[39,.85],[47,1],[55.5,.8],[64,.5],[72,.25]];
 for(const[y,a]of fh){const n=1+(r()*2.2|0);for(let i=0;i<n;i++){const x0=-44+i*88/n+J(7),x1=x0+88/n+6+J(9),d=J(1.6);W.line(wav([[x0,y-3+d],[x0*.68+x1*.32,y+.4+d+J(1.1)],[x0*.34+x1*.66,y+.2+J(1.1)+d],[x1,y-2.5+d+J(1)]],.13,30),.46+.30*r(),[1.0*a,1.1*a,1.0*a,0]);}
  for(let i=0;i<5;i++){const x=J(40),l=8+r()*22;W.line(wav([[x,y+J(1.6)+1],[x+l*.5,y+J(1.2)],[x+l,y+J(1.6)+.6]],.30,16),.28+.2*r(),[.36,.55,.4,0]);}}
 // 眉間直紋（左右刻意不同）
 W.line(wvx([[-10.2,11],[-7.6,18],[-6.2,26],[-6.9,36]],1.0,26),1.05,[.55,.50,1.25,0]);W.line(wvx([[8.6,12.5],[6.6,18],[5.9,24],[7.4,31]],.9,22),.9,[.42,.40,1.25,0]);W.line(wvx([[2.6,19],[3.3,23],[2.7,27.5]],.7),.5,[.16,.36,.9,0]);W.line(wvx([[-3.9,24],[-2.4,29],[-2.6,33]],.7),.42,[.12,.32,.8,0]);W.line(wvx([[13,18],[11.6,23],[11.9,28]],.7),.45,[.12,.40,.65,0]);W.line(wvx([[-14,17],[-12.2,21],[-12.4,25]],.7),.45,[.14,.42,.65,0]);
 for(const y of[9.4,6.6,4.4])W.line(wav([[-10+J(2),y+2.4+J(.8)],[-2,y+J(.6)],[4,y+J(.5)],[10+J(2),y+1.8+J(.8)]],.9),.5,[(y>8?.05:y>6?.20:.10)+.06*r(),.8,.5,.5]);
 both(s=>{const L=(p,r_,c,a=.6,n=16)=>W.line(wav(p.map(q=>[q[0]*s,q[1]]),a,n),r_,c);
  // 魚尾紋
  for(let i=0;i<9;i++){const a=.62-i*.17+J(.05),r0=16.5+J(1.6),l=9+r()*13;const p=[];for(let k=0;k<4;k++){const q=r0+l*k/3;p.push([32+Math.cos(a-k*.03)*q,Math.sin(a-k*.035)*q*1.05-1]);}L(p,.42+.3*r(),[.66*(.35+.65*r()),1.0,.1,1.1],.6);}
  // 下眼瞼細紋（同心弧）
  for(let i=0;i<11;i++){const s0=r()*2.2;L([[20.5+J(2.5)+i*2,-13-r()*7],[24.5+J(2)+i*2.1,-13.5-r()*6+s0],[30+J(3)+i*2,-10-r()*5+s0]],.24+.22*r(),[.42*r()+.12,.75,0,.7],.6);}
  for(let i=0;i<9;i++){const rr=10.8+i*1.35+J(1.),a0=Math.max(-2.62+rr*.022,-2.75+J(.7)+(i%3)*.45),a1=a0+.45+r()*.9,p=[];for(let k=0;k<5;k++){const a=mix(a0,Math.min(a1,-.18),k/4);p.push([32+Math.cos(a)*rr*(Math.cos(a)<0?.80:1.22),Math.sin(a)*rr*.86-.8]);}L(p,.30+.26*r(),[.45+.35*r(),.8,0,.85],.5);}
  // 雙眼皮褶（圖集解析度，補足網格細度）
  L([[17.4,2.1],[20.8,4.8],[25.4,6.4],[31,7.0],[37,6.4],[43,3.9],[47.8,.2],[52.5,-3.8]],.62,[1.5,1.5,0,1.1],.22,30);L([[21,8.6],[28,11.0],[36,10.8],[44,7.4],[50,2.0]],.42,[.28,.9,.2,.6],.4,24);L([[46,.6],[50,-1.8],[55,-5.4],[58,-9]],.6,[.95,1.1,0,1.1],.35,18);
  // 上眼瞼細紋
  for(let i=0;i<9;i++){const y=10+i*.9;L([[20+J(3),y-3],[30,y+1.2+J(1)],[42+J(3),y-2.5]],.28,[.22,.6,.3,.3],.5);}
  // 法令紋延伸、口角紋
  L([[23,-32],[26,-39],[29.4,-47],[33.8,-56],[36.6,-64],[36.6,-71]],1.1,[.55,1.15,0,.85],.7,24);
  L([[30.2,-67],[32.4,-70],[33.8,-76],[33,-83]],.8,[.15,1.1,.1,.3],.5);
  L([[38,-46],[41.5,-55],[42.5,-64],[40,-73]],.8,[.12,.9,0,.34],.9);L([[44,-42],[49,-54],[50,-66],[46,-79]],.9,[.05,.85,0,.14],1.1);L([[50,-34],[56,-48],[57,-62],[53,-76]],.9,[0,.7,0,.05],1.1);
  // 上唇直紋
  for(let i=0;i<9;i++){const x=2.5+i*2.6+J(.7);L([[x*1.10,lipTop(x)+7+J(2)],[x*1.03,lipTop(x)+3.4],[x,lipTop(x)+.2]],.42,[.10*r(),.55*(.4+.6*r()),0,0],.35);}
  for(let i=0;i<7;i++){const x=3+i*3+J(.7);L([[x*1.05,lipBot(x)-5+J(2)],[x,lipBot(x)-.2]],.42,[.05*r(),.42*r(),0,0],.35);}
  // 耳前紋
  for(let i=0;i<3;i++)L([[62+i*2.4,-2+J(4)],[63.5+i*2,-18],[62+i*2,-36+J(6)]],.55,[.06,.8,0,.06],.7);
 });
 // 頸紋
 for(const[y,a]of[[-122,.5],[-131,.9],[-143,.6],[-157,1],[-170,.7],[-182,.6]]){const t=J(3.5),c=J(10),f=x=>y-1+.0034*(x-c)*(x-c)+t*x/40;for(let x=-54+r()*8;x<50;){const e=Math.min(54,x+20+r()*30),m=(x+e)/2,o=J(1.6);W.line(wav([[x,f(x)+o+J(1)],[mix(x,m,.5),f(mix(x,m,.5))+o],[m,f(m)+o+J(.8)],[mix(m,e,.5),f(mix(m,e,.5))+o],[e,f(e)+o+J(1.4)]],1.1,18),.7+.4*r(),[.42*a*(.6+.6*r()),.85*a*(.55+.7*r()),0,0]);x=e-9+r()*13;}}
 for(let i=0;i<70;i++){const x=J(46),y=-116-r()*68;W.line(walk(Z,x,y,8+r()*18,r,.2),.35+.35*r(),[0,.16+.34*r(),0,0]);}
 // 流場細紋：上萬條短紋構成皮膚紋理走向
 let nm=0;for(let i=0;i<15000;i++){const x=J(66),y=-190+r()*270;if(inOpen(x,y))continue;const ax=Math.abs(x),er=Math.hypot(ax-32,y),near=Math.exp(-Math.pow((er-17)/9,2)),L=1.6+r()*5.5;const m=.5*(.05+.12*r()+.20*near*r());W.line(walk(Z,x,y,L,r,.35),.17+.15*r(),[m,.34*r()+.20*near,.05*(y>25),.07*near]);nm++;}
 // 額頭與顴骨上的小凹點：長度約 1 mm 的短弧，帶褐紅色
 const pits=[];for(let i=0;i<900;i++){const up=r()<.72,x=up?J(60):(r()<.5?-1:1)*(30+r()*34),y=up?18+r()*62:-34+r()*30;if(inOpen(x,y))continue;const n=Z.p(x,y);if(Math.sin(x*.19+y*.11)+Math.sin(y*.23-x*.07)+r()*2.4<.4)continue;const L=.5+1.1*r();W.line(walk(Z,x,y,L,r,1.1),.24+.20*r(),[0,.35+.6*r(),0,0]);pits.push([x,y,.22+.30*r()]);}
 // 唇紋
 for(let i=0;i<230;i++){const x=J(28),ax=Math.abs(x),up=r()<.42,a=lipLine(ax),b=up?lipTop(ax):lipBot(ax),t0=.02+r()*.35,t1=t0+.3+r()*.45;const f=x*.05;W.line(wav([[x,mix(a,b,t0)],[x+f*.5+J(.3),mix(a,b,(t0+t1)/2)],[x+f+J(.4),mix(a,b,Math.min(1,t1))]],.12,8),.17+.15*r(),[.10+.24*r(),.32+.30*r(),0,0]);}
 // 老年頰部交叉深紋
 for(let i=0;i<230;i++){const s=r()<.5?1:-1,x=s*(24+r()*40),y=-20-r()*82;if(inOpen(x,y))continue;W.line(walk(Z,x,y,7+r()*20,r,.22),.4+.35*r(),[0,.18+.34*r(),0,.14*r()]);}
 const wr=tex16(size,size,{mip:true,rep:true,aniso:true});W.draw(seg,0,wr,gl.MAX);
 // 顏色特徵：R 血色點／微血管、G 雀斑(中年)、B 老人斑、A 深色毛孔／粉刺
 const C=new SegBatch(),K=new SegBatch();let ns=0;
 const onSkin=()=>{for(;;){const x=J(72),y=-200+r()*300;if(!inOpen(x,y))return[x,y];}};
 for(let i=0;i<4200;i++){const[x,y]=onSkin(),ax=Math.abs(x);const w=.25+.75*sstep(-70,-20,y)+.5*sstep(20,60,y);if(r()>w*.8)continue;const q=r();C.dot(Z.p(x,y),.18+.75*q*q*q+.1*r(),[.10*r(),.14+.42*r()*r(),.12*r(),0],r(),r());ns++;}
 for(const[x,y,w]of pits)C.dot(Z.p(x,y),w,[.16+.30*r(),.10+.34*r(),0,0],r(),r());
 for(let i=0;i<46;i++){const x=(r()<.5?-1:1)*(22+r()*48),y=-60+r()*135;if(inOpen(x,y))continue;const R0=1.2+r()*3.4;for(let k=0;k<5;k++)C.dot(Z.p(x+J(R0*.7),y+J(R0*.7)),R0*(.4+.5*r()),[0,.05,.30+.35*r(),0],r(),r());}
 for(let i=0;i<420;i++){const[x,y]=onSkin();C.dot(Z.p(x,y),.3+.8*r(),[.20+.55*r()*r(),0,0,0],r(),r());}                        // 小紅點
 for(let i=0;i<2600;i++){const x=J(20),y=-46+r()*34;const n=Math.exp(-((Math.abs(x)/15)**2));if(r()>n)continue;C.dot(Z.p(x,y),.13+.10*r(),[0,0,0,.35+.5*r()],r(),r());}
 for(let i=0;i<5200;i++){const x=(r()<.5?-1:1)*(12+r()*34),y=-58+r()*48;if(inOpen(x,y))continue;C.dot(Z.p(x,y),.11+.09*r(),[0,0,0,.2+.3*r()],r(),r());}
 for(let i=0;i<340;i++){const s=r()<.5?-1:1,nose=r()<.45;let x=nose?s*(3+r()*10):s*(24+r()*30),y=nose?-22-r()*14:-14-r()*34;if(inOpen(x,y))continue;let a=r()*6.28;const p=[Z.p(x,y)];const n=4+(r()*8|0);for(let k=0;k<n;k++){a+=J(.8);x+=Math.cos(a)*.8;y+=Math.sin(a)*.8;p.push(Z.p(x,y));}const u=[];p.forEach(q=>u.push(q));for(let k=0;k<u.length-1;k++){const A=atlasUV(...u[k]),B=atlasUV(...u[k+1]);C.d.push(...A,...B,atlasMM(u[k][0],u[k][2]),.075+.07*r(),.5,.5,.22+.4*r(),0,0,0,0,0,0,0);}}
 const cs=Math.min(size,4096),co=tex(cs,cs,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,{mip:true,rep:true,aniso:true});C.draw(seg,1,co,gl.MAX);
 return{wr,co,stats:{creases:nm,spots:ns}};}
