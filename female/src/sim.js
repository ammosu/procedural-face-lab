// ============================================================================
// sim.js — 行為模擬：眨眼、視線、呼吸、情緒反應、捏臉彈簧、潑水、溫度、風、說話
// ============================================================================
class Spring{constructor(k,d,v=0){this.k=k;this.d=d;this.x=v;this.v=0;this.t=v;}step(dt){const n=Math.max(1,Math.ceil(dt/.006)),h=dt/n;for(let i=0;i<n;i++){this.v+=((this.t-this.x)*this.k-this.v*this.d)*h;this.x+=this.v*h;}return this.x;}}
class Spring3{constructor(k,d){this.s=[0,1,2].map(()=>new Spring(k,d));}set(v){this.s.forEach((s,i)=>s.t=v[i]);}step(dt){return this.s.map(s=>s.step(dt));}}
// 華語母音的口形與共振峰（Hz）
const VOW={a:{f:[800,1250,2600],jaw:.62,wide:.15,pucker:0},o:{f:[520,900,2500],jaw:.48,wide:0,pucker:.65},e:{f:[500,1350,2500],jaw:.44,wide:.25,pucker:0},i:{f:[300,2200,3000],jaw:.21,wide:.75,pucker:0},u:{f:[340,760,2400],jaw:.20,wide:0,pucker:1},v:{f:[290,1900,2400],jaw:.17,wide:0,pucker:.85},r:{f:[380,1500,2000],jaw:.24,wide:.3,pucker:.1},n:{f:[270,1300,2300],jaw:.17,wide:.2,pucker:0},m:{f:[250,1000,2200],jaw:0,wide:0,pucker:0}};
// 句子：[字幕, [[子音類型, 母音序列, 聲調], ...]]  聲調 0 表示停頓
const LINES=[
 ['你好。',[['n','i',3],['h','ao',3]]],
 ['我不是真的。',[['w','uo',3],['b','u',2],['s','r',4],['z','en',1],['d','e',5]]],
 ['但請對我好一點。',[['d','an',4],['q','in',3],['d','ue',4],['w','uo',3],['h','ao',3],['y','i',4],['d','ian',3]]],
 ['沒有照片，沒有掃描，只有數學。',[['m','ei',2],['y','ou',3],['z','ao',4],['p','ian',4],['',' ',0],['m','ei',2],['y','ou',3],['s','ao',3],['m','ao',2],['',' ',0],['z','r',3],['y','ou',3],['s','u',4],['x','ve',2]]],
 ['別捏了，會痛。',[['b','ie',2],['n','ie',1],['l','e',5],['',' ',0],['h','ue',4],['t','on',4]]],
 ['今天有點冷。',[['j','in',1],['t','ian',1],['y','ou',3],['d','ian',3],['l','en',3]]],
 ['呼，好熱。',[['h','u',1],['',' ',0],['h','ao',3],['r','e',4]]],
 ['水是哪裡來的？',[['s','ue',3],['s','r',4],['n','a',3],['l','i',3],['l','ai',2],['d','e',5]]]];
class Sim{
 constructor(app){this.D=[];this.app=app;const r=this.r=rng(31);this.t=0;this.nextBlink=1.6;this.blinkT=-1;this.blinkDur=.2;this.gx=new Spring(260,30);this.gy=new Spring(260,30);this.hy=new Spring(26,8.6);this.hp=new Spring(26,8.6);this.hr=new Spring(22,7);this.hx=new Spring3(70,9);
  this.pull=new Spring3(210,9.5);this.pulling=false;this.pullR=0;this.mood={};this.e={};for(const k of['squint','raise','frown','jaw','smile','pucker','wide','sneer','press','close','puff','asym'])this.e[k]=new Spring(90,17);
  this.sacT=.8;this.sx=0;this.sy=0;this.hits=[0,1,2,3].map(()=>({p:[0,0,0],a:new Spring(420,15),heat:0}));this.hi=0;this.P=[];this.breathPh=0;this.flinch=0;this.recover=0;this.temp=0;this.talkQ=null;this.shake=0;this.wetT=0;this.ptr=[0,0];this.ptrT=-9;this.idleLook=[0,0];this.tool='hand';this.dryer=0;this.dryerOn=false;this.torch=0;this.torchPos=[85,25,160];this.auto=true;this.noteT=0;this.react=0;}
 // ---- 觸發事件 ----
 hit(p,a=3){const h=this.hits[this.hi++%4];h.p=p;h.a.v+=a*26;h.heat=1;}
 startPull(p){this.pullP=p;this.pulling=true;this.pull.s.forEach(s=>{s.k=520;s.d=40;});this.pullR=this.nearNose(p)?19:p[1]<-84&&p[2]>-30?34:p[1]>16?32:Math.abs(p[0])>74?19:24;this.pullK=p[1]>16?.38:p[1]<-84&&p[2]>-30?.55:Math.abs(p[0])>74?1.1:1;this.pullMark=p;}
 nearNose(p){return Math.abs(p[0])<15&&p[1]<-14&&p[1]>-50&&p[2]>14;}
 movePull(d){const pp=this.pullP;if(pp&&Math.abs(pp[0])<32&&pp[2]>0&&!this.nearNose(pp)&&pp[1]<-42&&pp[1]>-83&&1){const up=pp[1]>-69.3;d=[d[0],up===d[1]<0?d[1]*.22:up?Math.min(d[1],22)*.75:d[1],d[2]];}   // 唇不會越過唇縫蓋住另一片唇
  const l=V3.len(d),m=26*this.pullK*Math.tanh(l/36);this.pull.set(l>0?V3.mul(d,m/l):[0,0,0]);this.pullL=m/26/this.pullK;}
 endPull(){if(!this.pulling)return;this.pulling=false;this.pull.s.forEach(s=>{s.k=260;s.d=8.5;s.t=0;});this.app.audio?.pop(this.pullL||0);this.pullHeat=Math.max(this.pullHeat||0,this.pullL||0);this.pullL=0;}
 poke(p){this.hit(p,2.2);const ey=Math.hypot(Math.abs(p[0])-32,p[1]);if(ey<24)this.blinkNow(.34);else this.react=.6;this.pokeSide=p[0];this.app.audio?.tap();}
 splash(p,from){const r=this.r;
  // 水束：同一束的水滴方向相近、速度漸變，飛行中拉成絲
  for(let j=0;j<88;j++){const wide=r()<.35?2.1:1,tg=[p[0]+(r()-.5)*130*wide,p[1]+(r()-.5)*120*wide+10,p[2]],st=[from[0]+(r()-.5)*46,from[1]+(r()-.5)*46,from[2]+(r()-.5)*40],d=V3.norm(V3.sub(tg,st)),sp=1300+r()*1500,fat=j<8,m=fat?30:9+r()*16|0,R=fat?2.5+2.3*r():.6+2.0*r()*r(),dl=r()*.07,b=[(r()-.5)*.10,(r()-.5)*.10+.03,(r()-.5)*.08];for(let q=0;q<m;q++){const u=Math.min(1,Math.pow(r(),.8)),s=sp*(1-.34*u)*(.96+.08*r()),z=r(),jt=(fat?.035:.012)+.05*(1-z);this.P.push({k:0,p:st.slice(),v:[(d[0]+b[0]*u+(r()-.5)*jt)*s,(d[1]+b[1]*u+(r()-.5)*jt)*s,(d[2]+b[2]*u)*s],r:R*(fat?.35+.65*z:.18+1.05*z*z*z)*(1-.45*u),l:1.6,b:0,del:dl+u*.012});}}
  for(let i=0;i<1150;i++){const s=r();const sp=1500+r()*1500;const tgt=[p[0]+(r()-.5)*120,p[1]+(r()-.5)*110,p[2]];const st=[from[0]+(r()-.5)*70,from[1]+(r()-.5)*70,from[2]+(r()-.5)*60];const d=V3.norm(V3.sub(tgt,st));this.P.push({k:0,p:st,v:V3.mul(V3.add(d,[(r()-.5)*.12,(r()-.5)*.12+.03,(r()-.5)*.1]),sp),r:.15+1.15*s*s*s*s*s*s,l:1.6,b:0,del:r()*.12});}
  this.splashAt=.10;this.blinkNow(.4);this.splashP=p;this.splashSide=Math.sign(from[0]-0)||1;this.app.audio?.splash();}
 blinkNow(d=.2){this.blinkT=0;this.blinkDur=d;}
 say(i){const L=LINES[i%LINES.length];this.talkQ={txt:L[0],syl:L[1],i:-1,t:0,d:0};this.app.caption?.(L[0]);}
 // ---- 每幀更新 ----
 step(dt,S,X){dt=clamp(dt,0,.05);this.t+=dt;const t=this.t,r=this.r,e=this.e;X.time=t;const T=this.temp=S.temp2||0,cold=Math.max(0,-T),hot=Math.max(0,T);
  const tg={squint:0,raise:0,frown:0,jaw:0,smile:0,pucker:0,wide:0,sneer:0,press:0,close:0,puff:0,asym:0};let hyT=0,hpT=0,hrT=0;
  // 視線
  const follow=t-this.ptrT<4;let gx,gy;if(follow){gx=this.ptr[0];gy=this.ptr[1]+S.pitch*.0175;}else{const y=S.yaw*.01745;gx=this.idleLook[0]+(Math.abs(y)<.7?y*.8:0);gy=this.idleLook[1]+S.pitch*.0175+.012;}
  this.sacT-=dt;if(this.sacT<0){this.sacT=.35+r()*r()*3;this.sx=(r()-.5)*.045;this.sy=(r()-.5)*.03;if(!follow){this.idleLook=r()<.62?[0,0]:[(r()-.5)*.5,(r()-.5)*.22];}if(r()<.22&&this.blinkT<0)this.blinkNow();}
  hyT+=gx*.42;hpT+=-gy*.34;const hyv=this.hy.x,hpv=this.hp.x;this.gx.t=clamp(gx-hyv*.9,-.5,.5)+this.sx;this.gy.t=clamp(gy+hpv*.9,-.36,.32)+this.sy;
  // 眨眼
  if(S.autoBlink!==0){this.nextBlink-=dt;if(this.nextBlink<0){this.blinkNow(.17+r()*.07);this.nextBlink=r()<.14?.25:1.8+r()*4.6*(1-.5*cold);}}
  let bl=0;if(this.blinkT>=0){this.blinkT+=dt/this.blinkDur;const u=this.blinkT;bl=u<.30?sstep(0,.30,u):1-Math.pow(sstep(.36,1,u),.85);if(u>=1)this.blinkT=-1;}
  // 潑水反應
  if(this.splashAt!=null){this.splashAt-=dt;if(this.splashAt<0){this.splashAt=null;this.flinch=1;this.recover=0;X.wetT=Math.min(1,(X.wetT||0)+.62);for(let i=0;i<3;i++)this.hit([this.splashP[0]+(r()-.5)*46,this.splashP[1]+(r()-.5)*40,this.splashP[2]],2.2);this.hy.v-=this.splashSide*1.9;this.hp.v-=.9;this.hr.v+=this.splashSide*.7;this.spray(this.splashP);}}
  if(this.flinch>0){this.flinch=Math.max(0,this.flinch-dt/1.7);const f=sstep(0,.45,this.flinch);tg.close=f;tg.squint+=f*1.0;tg.frown+=f*1.15;tg.press+=f*1.0;tg.sneer+=f*.55;tg.raise-=f*.60;hyT-=this.splashSide*.30*f;hpT+=.10*f;hrT+=this.splashSide*.09*f;if(this.flinch===0){this.recover=1;this.blinkNow(.25);}}
  if(this.recover>0){this.recover=Math.max(0,this.recover-dt/2.6);const q=this.recover;tg.puff+=q>.62?1.1:0;tg.pucker+=q>.45&&q<.68?.75:0;tg.jaw+=q>.45&&q<.60?.10:0;tg.frown+=.45*q;tg.squint+=.4*q;if(q>.42&&q<.62)hyT+=Math.sin(t*26)*.055;if(q<.4&&q>.36&&!this.didB){this.blinkNow();this.didB=true;}if(q===0)this.didB=false;}
  // 捏臉
  if(this.pulling){const l=this.pullL||0,p=this.pullP,sd=Math.sign(p[0])||1,d=this.pull.s;hyT+=clamp(d[0].x*.010,-.2,.2);hpT-=clamp(d[1].x*.006,-.12,.12);hrT-=sd*l*.05;tg.squint+=l*.62;tg.frown+=l*.55;tg.raise+=l*.12;tg.asym-=sd*l*.35;tg.sneer+=l*.3;tg.jaw+=l*.10;tg.wide+=l*.2;this.gx.t=clamp((p[0]+d[0].x)*.005,-.4,.4);this.gy.t=clamp((p[1]+d[1].x)*.003,-.25,.2);}
  if(this.react>0){this.react-=dt;tg.raise+=.5;tg.asym+=(this.pokeSide>0?1:-1)*.12;}
  const pv=this.pull.step(dt);X.pullD=pv;X.pullC=this.pullP?[...this.pullP,this.pullR]:[0,0,0,0];const pl=V3.len(pv)/26;this.pullHeat=Math.max((this.pullHeat||0)-dt*.10,this.pulling?pl:0);X.pullF=this.pullHeat;
  this.hits.forEach((h,i)=>{h.a.step(dt);h.heat=Math.max(0,h.heat-dt*.25);X.hit.set([...h.p,h.a.x],i*4);});X.hitHeat=this.hits.map(h=>h.heat);
  // 溫度
  // 待機時的微表情：幾秒換一次心境，緩慢過渡；左右不同步，加上極小的肌肉張力起伏
  {const m=this.idle||(this.idle={t:2,g:{},v:{smile:0,raise:0,squint:0,asym:0,frown:0,press:0}});m.t-=dt;if(m.t<0){m.t=2.6+r()*5;const q=r();m.g=q<.34?{smile:.20+.22*r(),squint:.10}:q<.50?{raise:.22,asym:(r()-.5)*.30}:q<.62?{press:.30,frown:.10}:q<.72?{frown:.16,squint:.14}:{};}const calm=S.autoBlink===0||this.talkQ||this.pulling||this.flinch>0||this.recover>0?0:1;for(const k in m.v){const n=.035*Math.sin(t*(.43+k.length*.11)+k.length*2);m.v[k]+=(((m.g[k]||0)+(k==='press'?0:n*.6))*calm-m.v[k])*Math.min(1,dt*1.5);tg[k]+=m.v[k];}}
  X.chill+=(cold*.95-X.chill)*dt*.8;X.flush+=(hot*.62+(this.flinch>0?.12:0)-X.flush)*dt*.7;X.sweat+=(sstep(.35,1,hot)*.8-X.sweat)*dt*.35;X.frost+=(sstep(.45,1,cold)-X.frost)*dt*.22;
  const sh=sstep(.35,1,cold);tg.squint+=.22*cold+.25*hot;tg.frown+=.35*cold+.15*hot;tg.press+=.6*sh*(this.talkQ?0:1);tg.jaw+=hot>.55&&!this.talkQ?.09+.05*Math.sin(t*5):0;hpT+=.05*cold+.04*hot;
  // 風
  this.dryer+=((this.dryerOn?1:0)-this.dryer)*Math.min(1,dt*7);const w=this.dryer;if(w>.01){const o=this.dryerDir||[-.8,.1,-.6];const g=.8+.2*Math.sin(t*3.1)+.1*Math.sin(t*7.7);X.wind=[...o,w*g];X.windH=[...o,w*g];tg.squint+=.55*w;tg.close+=.10*w;tg.frown+=.4*w;tg.press+=.3*w;hyT+=o[0]*.16*w;X.wetT=Math.max(0,(X.wetT||0)-dt*.16*w);}else{X.wind=[0,0,0,0];X.windH=[0,0,0,0];}
  X.wetT=Math.max(0,(X.wetT||0)-dt*(.022+.03*hot+.10*this.dryer));X.wet+=((X.wetT||0)-X.wet)*Math.min(1,dt*9);
  // 手電筒
  this.torch+=((this.tool==='torch'?1:0)-this.torch)*Math.min(1,dt*5);X.torchMix=this.torch;X.torch=X.torch.map((v,i)=>v+(this.torchPos[i]-v)*Math.min(1,dt*16));const glare=this.torch*Math.exp(-(((Math.abs(this.torchPos[0]))/150)**2)-((this.torchPos[1]/120)**2))*(this.torchPos[2]>60?1:0);tg.squint+=glare*.6;tg.close+=glare*.12;const pu=clamp(S.pupil+.13*this.torch-.27*glare+.03*Math.sin(t*.9)-.05*cold*0,.17,.62);X.pupil=(X.pupil||S.pupil)+(pu-(X.pupil||S.pupil))*Math.min(1,dt*(pu<(X.pupil||0)?7:1.6));
  // 說話
  let amp=0;if(this.talkQ){const q=this.talkQ;q.t-=dt;if(q.t<=0){q.i++;if(q.i>=q.syl.length){this.talkQ=null;this.app.caption?.('');}else{const s=q.syl[q.i];q.d=q.t=s[2]===0?.22:s[2]===5?.15:.20+.05*(s[1].length-1);if(s[2]!==0)this.app.audio?.syllable(s,q.d);if(r()<.3)this.noteT=.25;}}
   if(this.talkQ){const s=q.syl[q.i],u=1-q.t/q.d;if(s&&s[2]!==0){const vs=s[1].split('').filter(c=>VOW[c]);const f=u*(vs.length-1),i=Math.min(vs.length-1,f|0),a=VOW[vs[i]],b=VOW[vs[Math.min(vs.length-1,i+1)]],m=f-i;const lab='bpm'.includes(s[0])&&s[0]?sstep(.28,.08,u):0;const g=Math.sin(Math.PI*clamp(u*.92+.1,0,1));tg.jaw+=mix(a.jaw,b.jaw,m)*(.55+.45*g)*(1-lab)*1.22;const pk=mix(a.pucker,b.pucker,m);tg.wide+=mix(a.wide,b.wide,m)*.8-pk*.5;tg.pucker+=pk*1.05;tg.press+=lab*.9;X.tongue='nldt'.includes(s[0])&&s[0]?sstep(.4,.1,u):.15;amp=g;}
    tg.raise+=.18*Math.sin(t*2.3)+.12;hpT+=Math.sin(t*3.7)*.022;hyT+=Math.sin(t*1.9)*.03;for(const k of['jaw','wide','pucker','press']){e[k].k=520;e[k].d=40;}}}
  if(!this.talkQ){X.tongue=(X.tongue||0)*.9;for(const k of['jaw','wide','pucker','press']){e[k].k=110;e[k].d=19;}}
  // 呼吸
  const rate=.24+.12*hot+.10*cold+.2*this.recover;this.breathPh+=dt*rate;const b=Math.sin(this.breathPh*2*Math.PI);X.breath=b;
  hpT+=b*.004;hyT+=Math.sin(t*.37)*.012+Math.sin(t*.83+1)*.006;hrT+=Math.sin(t*.29+2)*.012;
  if(cold>.12){const ph=(this.breathPh%1);if(ph>.28&&ph<.70&&r()<dt*(45+60*cold)){this.vapor(cold);}}
  // 套用
  for(const k in e){e[k].t=tg[k];e[k].step(dt);}
  this.hy.t=clamp(hyT,-.6,.6);this.hp.t=clamp(hpT,-.35,.35);this.hr.t=hrT;const tr=sh*(.55+.45*Math.sin(t*1.7)),jy=tr*.0045*Math.sin(t*61+Math.sin(t*13));
  const A=X.add={};for(const k of['squint','raise','frown','smile','pucker','wide','sneer','press','jaw'])A[k]=e[k].x;A.jaw+=tr*.022*(.5+.5*Math.sin(t*67));A.headYaw=this.hy.step(dt)+jy;A.headPitch=this.hp.step(dt)+jy*.6;A.headRoll=this.hr.step(dt)+jy*.5;X.asymAdd=e.asym.x;X.puff=Math.max(0,e.puff.x);
  const bz=Math.max(bl,clamp(e.close.x,0,1));X.blink=[bz*.92,(this.blinkT>=0?Math.max(bz*.985,0):bz)*.92];X.gaze=[this.gx.step(dt),this.gy.step(dt)];X.headT=[0,tr*.12*Math.sin(t*59),0];
  {const q=this.sway||(this.sway=new Spring3(95,7.5)),h=S.headYaw+A.headYaw,p=S.headPitch+A.headPitch,l=S.headRoll+A.headRoll;q.set([h,p,l]);if(!this.swI){this.swI=1;[h,p,l].forEach((v,i)=>q.s[i].x=v);}const c=q.step(dt),k=(v,m)=>clamp(v,-m,m);X.sway=[k(c[0]-h,.16),k(p-c[1],.14),k(c[2]-l,.14)];}
  this.particles(dt,cold,S);this.drips(dt,S);if(this.glass&&this.app.cam)this.glass.step(dt,this.app,this.tool==='water',S);return amp;}
 // 懸掛水滴：在鼻尖、下巴、耳垂慢慢變大，超過表面張力就滴落
 drips(dt,S){const w=clamp(S.wet+(X.wet||0),0,1),D=this.D,r=this.r;if(w<.12&&!D.length)return;if(!this.dSt)this.dSt=[0,1,2,3,4].map(()=>({t:.3+r()*2.2,g:0,R:1.5+r()*.7}));const pts=this.app.dripPts();D.length=0;const jaw=clamp(S.jaw+(X.add.jaw||0),0,1);
  this.dSt.forEach((d,i)=>{if(!pts[i])return;if(d.t>0){d.t-=dt*(.35+w);return;}if(w>=.12)d.g+=dt*(.18+.42*w);if(d.g<=0)return;const R=d.R*Math.pow(Math.min(1,d.g),.45);let q=pts[i].slice();if(i===1||i===2){const a=jaw*.25,c=Math.cos(a),s=Math.sin(a),y=q[1]+14,z=q[2]+74;q[1]=c*y-s*z-14;q[2]=s*y+c*z-74;}
   const p=this.app.headPoint(q);p[1]-=R*(.55+.5*Math.min(1,d.g));p[2]+=.3;
   if(d.g>=1){this.P.push({k:0,p,v:[0,-20,0],r:R*.92,l:1.2,b:0,del:0});d.g=0;d.t=.6+r()*3.2;d.R=1.4+r()*.8;return;}
   D.push({k:3,p,v:[0,0,0],r:R,l:1,b:0,del:0,a:.95});});}
 vapor(c){const r=this.r,q=this.app.headPoint([0,-68,32]),d=this.app.headDir([(r()-.5)*.62,-.22+(r()-.5)*.42,1]);this.P.push({k:2,p:q,v:V3.mul(d,110+r()*230),r:5+r()*6,l:1.5+r()*.9,b:0,del:0,s:r(),a:.55+.45*c});}
 spray(p){const r=this.r;// 撞擊後沿臉面向外甩出的水冠
  for(let j=0;j<46;j++){const a=r()*6.28,s0=420+r()*900,n=V3.norm([Math.sin(a)*1.25+p[0]*.012,Math.cos(a)*.95+.30,.35+r()*.6]),m=6+r()*12|0,R=.55+1.55*r()*r(),st=[p[0]+Math.sin(a)*(20+r()*34),p[1]+Math.cos(a)*(18+r()*34),p[2]+4+r()*10],b=(r()-.5)*.7;for(let q=0;q<m;q++){const u=r(),s=s0*(1-.65*u)*(.9+.2*r()),z=r(),jt=.08+.20*(1-z);this.P.push({k:0,p:st.slice(),v:[(n[0]+b*u+(r()-.5)*jt)*s,(n[1]+.15*u+(r()-.5)*jt)*s,(n[2]+(r()-.5)*.1)*s],r:R*(.2+1.0*z*z*z)*(1-.4*u),l:1.3,b:0,del:u*.02});}}
  for(let i=0;i<850;i++){const a=r()*6.28,s=120+r()*620;const n=V3.norm([Math.sin(a)*1.1+p[0]*.012,Math.cos(a)*.9+.35,.55+r()*.7]);this.P.push({k:0,p:[p[0]+(r()-.5)*70,p[1]+(r()-.5)*70,p[2]+6+r()*14],v:V3.mul(n,s),r:.17+.85*Math.pow(r(),5),l:1.3,b:0,del:0});}}
 particles(dt,cold,S){const r=this.r,P=this.P;const want=Math.round(sstep(.15,1,cold)*420);let sn=0;for(const p of P)if(p.k===1)sn++;for(let i=0;i<6&&sn<want;i++,sn++)P.push({k:1,p:[(r()-.5)*760,(this.snowInit?230:(r()-.5)*560),(r()-.35)*760],v:[(r()-.5)*30-14,-58-r()*46,(r()-.5)*24],r:.8+1.5*r()*r(),l:30,b:0,del:0,s:r()*9});if(sn>=want)this.snowInit=true;
  for(let i=P.length-1;i>=0;i--){const p=P[i];if(p.del>0){p.del-=dt;continue;}p.b+=dt;if(p.k===0){p.v[1]-=2600*dt;}else if(p.k===1){p.p[0]+=Math.sin(this.t*1.3+p.s)*10*dt;const w=this.dryer;if(w>.02){const o=this.dryerDir||[0,0,0];p.p[0]+=o[0]*w*420*dt;p.p[2]+=o[2]*w*300*dt;}if(p.p[1]<-330){if(sn>want){P.splice(i,1);sn--;continue;}p.p=[(r()-.5)*760,240,(r()-.35)*760];}}else{const f=Math.exp(-1.7*dt);p.v=V3.mul(p.v,f);p.v[1]+=26*dt;p.r+=(26+16*p.s)*dt;}
   for(let k=0;k<3;k++)p.p[k]+=p.v[k]*dt;if(p.b>p.l&&p.k!==1||p.p[1]<-420){P[i]=P[P.length-1];P.pop();}}}
}
// 粒子：水滴（拉長的折射珠）、雪花、呼氣霧
const PART_VS=/*glsl*/`layout(location=0)in vec4 aP;layout(location=1)in vec4 aV;uniform mat4 uVP;uniform vec3 uCam;uniform float uPxK;out vec2 vQ;out vec4 vI;out float vZ;out vec3 vW;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float k=floor(aV.w);float a=fract(aV.w)*1.01;vec3 V=normalize(uCam-aP.xyz);vec3 u,v;float r=aP.w,l=r;
 if(k<.5){vec3 d=aV.xyz*(.004+.012*fract(aP.w*37.));vec3 s=d-V*dot(d,V);float L=length(s);u=L>.01?s/L:vec3(0,1,0);float zc=smoothstep(.45,1.6,r/(distance(uCam,aP.xyz)*uPxK));l=r+min(L*.5,r<.42?mix(r*(3.+13.*fract(aP.w*91.7))+.6,r*(.25+3.2*pow(fract(aP.w*91.7),3.)),zc):r*4.5+.5);if(r<.42)a*=1.-.45*zc;v=normalize(cross(u,V));}else{u=vec3(0,1,0);v=normalize(cross(u,V));u=cross(V,v);if(k>2.5)l=r*(1.15+.35*smoothstep(1.,2.,r));}
 float px=distance(uCam,aP.xyz)*uPxK;float rr=max(r,px*.7);if(k>.5&&k<1.5){rr+=max(0.,abs(aP.z)-70.)*.0105;}a*=min(1.,r*r/(rr*rr)+.15);vec3 w=aP.xyz+u*q.y*(l+rr-r)+v*q.x*rr;vQ=q;vI=vec4(k,a,k>.5&&k<1.5?rr/r:l/r,r);vW=w;gl_Position=uVP*vec4(w,1.);vZ=gl_Position.w;}`;
const PART_FS=/*glsl*/`in vec2 vQ;in vec4 vI;in float vZ;in vec3 vW;layout(location=0)out vec4 o;uniform sampler2D uD;uniform vec4 uNF;uniform vec2 uPx;uniform sampler3D uN3;uniform float uTime;uniform vec3 uLC[4];
void main(){float d=texture(uD,gl_FragCoord.xy*uPx).r;float z=uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));float r2=dot(vQ,vQ);if(r2>1.)discard;float k=vI.x,a=vI.y;float L=dot(uLC[0],vec3(.33));
 if(k<.5){if(vI.w>=.42)discard;if(z<vZ-1.)discard;float n=sqrt(1.-r2);vec3 N=vec3(vQ,n);float h=pow(max(dot(N,normalize(vec3(-.45,.55,.7))),0.),28.);float h2=pow(max(dot(N,normalize(vec3(.75,.2,.6))),0.),18.);float rim=pow(1.-n,2.5);o=vec4(vec3(h*4.4+h2*1.6+rim*.30+.05)*(L*.55+.1),(.06+.18*rim)*a);o.rgb*=a;}
 else if(k>2.5){if(z<vZ-2.5)discard;float y=vQ.y,hw=y<-.1?sqrt(max(1.-(y+.1)*(y+.1)/.81,0.)):pow(max(1.-(y+.1)/1.1,0.),.62);float x=vQ.x/max(hw,.02);if(abs(x)>1.)discard;float n=sqrt(max(1.-x*x,0.)*max(1.-y*y*.8,0.));vec3 N=normalize(vec3(x*.95,y*.8,n));
  float h=pow(max(dot(N,normalize(vec3(-.45,.42,.75))),0.),90.),h2=pow(max(dot(N,normalize(vec3(.7,.25,.6))),0.),60.),ca=smoothstep(-.1,-.85,y)*n*(.7+.3*x);float ed=pow(1.-n,2.2);
  o=vec4(vec3(h*3.2+h2*1.1)*(L*.5+.1)+vec3(.30,.22,.19)*ca*L*.32,clamp(.16+.42*ed*smoothstep(1.,.5,y),0.,.8));o*=a;}
 else if(k<1.5){if(z<vZ-1.)discard;float s=mix(smoothstep(1.,.0,r2),smoothstep(1.,.18,r2)*(.62+.22*r2),smoothstep(1.4,2.6,vI.z));float al=s*.75*a;o=vec4(vec3(.80,.86,.95)*al*(.25+.42*L),al);}
 else{float so=clamp((z-vZ+14.)/28.,0.,1.);vec3 q=vW*vec3(1.,.62,1.)+18.*(texture(uN3,vW*.0060+vec3(0.,-uTime*.05,.2)).rgb-.5);float n=(1.-abs(2.*texture(uN3,q*.0070+vec3(0.,-uTime*.04,0.)).r-1.))*.42+texture(uN3,q*.0160+.3).g*.36+texture(uN3,q*.041+.6).b*.22;float al=pow(1.-r2,2.)*a*(.10+.90*smoothstep(.46,.78,n))*.105*so;o=vec4(vec3(.72,.78,.86)*al*(.2+.30*L),al);}}`;
// 螢幕空間流體：把飛行中的水滴累加成一張「水量場」，取門檻得到會互相融合的水膜，再由梯度求法線做折射與反光
const FIELD_VS=PART_VS.replace('float a=fract(aV.w)*1.01;','float a=fract(aV.w)*1.01;').replace('vec3 w=aP.xyz+u*q.y*(l+rr-r)+v*q.x*rr;','if(k>.5||r<.42){gl_Position=vec4(2.,2.,2.,0.);return;}float gx=2.5;vec3 w=aP.xyz+u*q.y*(l+(gx-1.)*rr)+v*q.x*rr*gx;').replace('vI=vec4(k,a,k>.5&&k<1.5?rr/r:l/r,r)','vI=vec4(k,a,rr/px,r)');
const FIELD_FS=/*glsl*/`in vec2 vQ;in vec4 vI;in float vZ;in vec3 vW;layout(location=0)out vec4 o;uniform sampler2D uD;uniform vec4 uNF;uniform vec2 uPx;
void main(){float r2=dot(vQ,vQ);if(r2>1.)discard;float d=texture(uD,gl_FragCoord.xy*uPx).r;float z=uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));if(z<vZ-2.)discard;float w=(1.-r2)*(1.-r2)*min(vI.y*1.4,1.);o=vec4(w,w*vI.z,w*vZ,0.);}`;
const FLUID_FS=/*glsl*/`in vec2 vUv;layout(location=0)out vec4 o;uniform sampler2D uC,uF;uniform vec2 uPx;uniform vec3 uLC[4];
const float TH=.34;float H(vec2 u){float f=texture(uF,u).r;f=max(f-TH,0.);return sqrt(1.-exp(-f*1.5))+.16*log(1.+f*2.);}
void main(){vec3 c=texture(uC,vUv).rgb;vec4 f=texture(uF,vUv);if(f.r<TH*.5){o=vec4(c,1.);return;}
 float R=clamp(f.g/max(f.r,1e-4),1.,60.);vec2 e=uPx*max(1.,R*.10);float s=max(1.,R*.10);
 vec2 g=vec2(H(vUv+vec2(e.x,0.))-H(vUv-vec2(e.x,0.)),H(vUv+vec2(0.,e.y))-H(vUv-vec2(0.,e.y)))/(2.*s);
 vec3 n=normalize(vec3(-g*R*1.15,1.));{vec2 pq=vUv/uPx/(3.+R*.55);n=normalize(n+vec3(sin(pq.x*1.7+2.3*sin(pq.y*.9)),sin(pq.y*1.9+2.1*sin(pq.x*1.1+1.)),0.)*.20*smoothstep(3.,9.,R));}float a=smoothstep(TH*.82,TH*1.22,f.r),L=dot(uLC[0],vec3(.33));
 vec3 q=texture(uC,clamp(vUv-n.xy*uPx*R*1.7,vec2(.001),vec2(.999))).rgb;float fr=.03+.75*pow(1.-n.z,3.2);
 float h=pow(max(dot(n,normalize(vec3(-.45,.45,.77))),0.),70.),h2=pow(max(dot(n,normalize(vec3(.72,.15,.62))),0.),36.),sb=smoothstep(.80,.93,dot(n,normalize(vec3(-.30,.62,.60))));
 vec3 w=q*vec3(.95,.97,.98)*(1.-fr)+vec3(.62,.70,.80)*fr*L*.30+vec3(1.)*(h*4.6+h2*1.7+sb*.22)*L*.5;
 o=vec4(mix(c,w,a),1.);}`;
class Particles{constructor(){this.p=new Prog('part',PART_VS,PART_FS);this.pf=new Prog('field',FIELD_VS,FIELD_FS);this.pq=new Prog('fluid',FSQ,FLUID_FS);this.max=5000;this.d=new Float32Array(this.max*8);this.b=vbo(this.d,gl.DYNAMIC_DRAW);this.v=gl.createVertexArray();gl.bindVertexArray(this.v);gl.bindBuffer(gl.ARRAY_BUFFER,this.b);for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1);}gl.bindVertexArray(null);}
 draw(R,U,nf,P,dst){let n=0;const d=this.d;for(const p of P){if(p.del>0||n>=this.max)continue;const u=p.b/p.l;let a=p.k===0?sstep(1,.7,u):p.k===1?.9:p.k===3?.95:sstep(0,.15,u)*sstep(1,.25,u)*p.a;d.set([p.p[0],p.p[1],p.p[2],p.r,p.v[0],p.v[1],p.v[2],p.k+clamp(a,0,.98)],n*8);n++;}if(!n)return;let wet=0;for(const p of P)if(p.k===0&&p.r>=.42&&!(p.del>0)){wet=1;break;}
  if(wet){gl.bindBuffer(gl.ARRAY_BUFFER,this.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,d,0,n*8);target(R.pA);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.disable(gl.DEPTH_TEST);this.pf.use({...U,uD:R.g.depth,uNF:nf,uPx:[1/R.W,1/R.H]});gl.bindVertexArray(this.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.disable(gl.BLEND);
   target(R.dofT);this.pq.use({...U,uC:R.col.cols[0],uF:R.pA.cols[0],uPx:[1/R.W,1/R.H]});quad();const t=R.col;R.col=R.dofT;R.dofT=t;}
  target(dst||R.col);gl.bindBuffer(gl.ARRAY_BUFFER,this.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,d,0,n*8);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);this.p.use({...U,uD:R.g.depth,uNF:nf,uPx:[1/R.W,1/R.H]});gl.bindVertexArray(this.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.disable(gl.BLEND);}}
