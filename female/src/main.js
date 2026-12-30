// ============================================================================
// main.js — 狀態、相機、主迴圈
// ============================================================================
const $=(s,r=document)=>r.querySelector(s);
const PARAM={age:32,exposure:1.08,fov:13.1,yaw:0,pitch:-2,dist:1500,tx:0,ty:-46,tz:-40,
 keyI:1,keyAz:-42,follow:.8,keyEl:25,rimI:.52,fillI:1.7,ambI:1.15,soft:1.45,
 sss:2.6,spec:1.35,oil:.46,pores:.95,wrinkles:.82,freckle:.75,red:.33,trans:1,
 pupil:.36,smile:.20,raise:.10,frown:.06,squint:.22,jaw:0,pucker:0,wide:0,sneer:0,press:0,asym:.02,blinkL:.12,blinkR:.14,gazeX:0,gazeY:.02,headYaw:0,headPitch:0,headRoll:0,
 mWidth:0,mUpper:0,mLower:0,mBow:0.15,mCorner:0,mCurve:0,mPhil:0,mOut:0,mPearl:0.15,mTilt:0.05,mThickA:-0.14,mShift:0.08,mWideA:-0.12,mCornerA:-0.12,mSeam:0,mEdge:0,
 bloom:.016,grain:.018,vig:.55,sharp:1.05,sat:.86,con:1.66,temp:.0,dof:.5,view:0,hair:1,temp2:0,wet:0,hairLen:1.22,gray:.97,density:1,ss:1,autoBlink:1,wipe:-1,view2:0,tone:0,iris:0,hairCol:0,lead:1};
const S={...PARAM};
const TONES=[['自然',[.80,.565,.455]],['白皙',[.86,.60,.49]],['小麥',[.66,.41,.27]],['橄欖',[.60,.40,.26]],['棕',[.40,.225,.135]],['深棕',[.215,.112,.066]]];
const IRIS=[['榛棕',[.056,.034,.016]],['灰綠',[.071,.071,.057]],['藍',[.050,.082,.115]],['深棕',[.036,.018,.008]],['琥珀',[.088,.050,.016]]];
const HAIRC=[['深褐',[.068,.0345,.0195]],['黑',[.022,.018,.016]],['金',[.45,.302,.187]],['赤褐',[.135,.060,.032]]];
const dir=(az,el,d)=>{az*=Math.PI/180;el*=Math.PI/180;return[Math.sin(az)*Math.cos(el)*d,Math.sin(el)*d-30,Math.cos(az)*Math.cos(el)*d-40];};
function quatE(y,p,r){const c=Math.cos,s=Math.sin;y/=2;p/=2;r/=2;const q=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];return q(q([0,s(y),0,c(y)],[s(p),0,0,c(p)]),[0,0,s(r),c(r)]);}
const col=(r,g,b,k)=>[r*k,g*k,b*k];
// 模擬狀態（互動系統寫入）
const X={time:0,breath:0,flush:0,chill:0,wet:0,sweat:0,frost:0,hit:new Float32Array(16),hitF:new Float32Array(16),hitHeat:[0,0,0,0],asymAdd:0,wetT:0,torchMix:0,pullC:[0,0,0,0],pullD:[0,0,0],pullF:0,wind:[0,0,0,0],torch:[0,0,600],torchI:0,headT:[0,0,0],blink:[0,0],gaze:[0,0],puff:0,drip:0,add:{}};
// 外觀年齡：32～58 歲之間老化先慢後快，讓 40、50 歲看起來就是該年紀（端點不變）
const looksAge=a=>{if(a<=32||a>=58)return a;const t=(a-32)/26;return 32+26*(.35*t+.65*Math.pow(t,1.9));};
const mouthU=()=>({uMA:[S.mWidth,S.mUpper,S.mLower,S.mBow],uMB:[S.mCorner,S.mCurve,S.mPhil,S.mOut],uMC:[S.mPearl,S.mTilt,S.mThickA,S.mShift],uMD:[S.mWideA,S.mCornerA,S.mSeam,S.mEdge]});
function uniforms(){const a=looksAge(S.age),ad=X.add,g=k=>S[k]+(ad[k]||0);const old=sstep(58,90,a),young=1-sstep(24,58,a),child=1-sstep(8,24,a),fy=S.yaw*S.follow;const lp=[dir(S.keyAz+fy+7*child+3*young,S.keyEl,520),dir(108+fy-15*child-5*young,24,640),dir(38+fy,4,900),X.torch],TM=1-.955*(X.torchMix||0);
 const eyeC=a<24?[mix(32.2,32,sstep(8,24,a)),mix(-.0,0,sstep(8,24,a)),0]:[32,0,0];
 return{uAge:a,uOld:old,uYoung:young,uKid:clamp((24-a)/16,0,1),uYng:young*clamp((a-8)/16,0,1),uChild:child,uTime:X.time,uEyeC:eyeC,uBlink:[0,1].map(i=>{const b=(i?S.blinkR:S.blinkL)+X.blink[i];return clamp(b-(.13*young+.05*old)*(1-sstep(.25,.95,b)),-.35,1);}),uGaze:[clamp(g('gazeX')+X.gaze[0],-.6,.6),clamp(g('gazeY')+X.gaze[1],-.45,.4)],uVerge:-.012,
  uSquint:clamp(g('squint')*(1-.4*child)+.22*child,0,1)*(1-.45*old),uRaise:g("raise")-.14*Math.max(young,child)+.05*Math.max(young,child)+.44*child,uFrown:Math.max(g('frown')-.40*Math.max(young,child),-.62),uJaw:clamp(g('jaw'),0,1),uSmile:g('smile')+(.42*child+.12*young*(1-child)+.75*child*(1-child))*clamp(1-1.8*g("smile"),0,1)*(1-1.25*sstep(.35,1,g("frown"))),uPucker:g('pucker'),uWide:g('wide'),uSneer:g('sneer'),uMouthPress:g('press'),uPuff:X.puff,...mouthU(),uAsym:S.asym+(X.asymAdd||0),uBreath:X.breath,uBodyBreath:X.breath,
  uHeadQ:quatE(g('headYaw'),g('headPitch'),g('headRoll')),uHeadT:X.headT,uPullC:X.pullC,uPullD:X.pullD,uPullF:X.pullF,uWind:X.wind,uHit:X.hit,uHitF:X.hitF,
  uLP:lp,uLC:[col(1,.935,.865,3.2*S.keyI*TM),col(1,.935,.895,1.95*S.rimI*TM*(1-.05*child)),col(.95,.97,1.04,.165*(1+.22*young-.30*child)*S.fillI*TM),col(1,.95,.86,2.6*(X.torchMix||0))],uLR:[70,110,120,24],uSoft:S.soft*(1+.30*child),uAmbU:col(.052,.055,.060,S.ambI*TM*(1-.12*child)),uAmbD:col(.098,.080,.068,S.ambI*TM),uAmbF:col(.020,.021,.023,S.ambI*TM),
  uFlush:X.flush,uChill:X.chill,uWet:clamp(S.wet+X.wet,0,1),uSweat:X.sweat,uFrost:X.frost,uOil:S.oil,uPoreAmt:S.pores,uWrAmt:S.wrinkles,uSpec:S.spec,uFreckle:S.freckle,uRed:S.red,uBeardD:0,uCrown:S.hair,uGlab:clamp(g('frown')-.35*Math.max(0,g('raise')),-.6,1.2),uExprB:clamp(Math.max(g('raise'),g('frown')-.34),0,1),uExprA:clamp(Math.max(g('smile'),g('squint')*.9),0,1),uTrans:S.trans,uDrip:X.drip,uTone:TONES[S.tone][1],
  uGray:mix(0,1.05,sstep(37,82,S.age))*S.gray,uLenS:a<24?mix(2.35,1.7,sstep(8,24,a))*S.hairLen:mix(1.7,1.12,sstep(24,52,a))*S.hairLen,uLenL:S.hairLen,uDensity:S.density,uSway:X.sway||[0,0,0],uLenB:1,uHairOn:S.hair,uBeardOn:0,uFluff:0,uWetH:clamp(S.wet+X.wet,0,1),uWindH:X.windH||[0,0,0,0],uHairC:HAIRC[S.hairCol][1],uShadow:0,
  uPupil:X.pupil||S.pupil,uIris:IRIS[S.iris][1],uTear:1,uGrow:sstep(8,18,a),uTongue:X.tongue||0,uView:S.view,uView2:S.view2,uWipe:S.wipe,uSSS:S.sss,uBg:col(.040,.042,.047,1-.93*(X.torchMix||0)),
  uExp:S.exposure*mix(.86,1,sstep(1.4,4.6,S.fov)),uBloom:S.bloom,uGrain:S.grain,uVig:S.vig,uSharp:S.sharp,uSat:S.sat,uCon:S.con,uTemp:S.temp,uAp:S.dof*8};}
const fovA=f=>{const a=innerWidth/innerHeight;return a<.68?2*Math.atan(Math.tan(f*Math.PI/360)*.68/a)*180/Math.PI:f;}; // 窄螢幕自動拉遠，讓臉完整入鏡
function camera(){const y=S.yaw*Math.PI/180,p=S.pitch*Math.PI/180,D=S.dist,T=[S.tx,S.ty,S.tz],e=[T[0]+D*Math.sin(y)*Math.cos(p),T[1]+D*Math.sin(p),T[2]+D*Math.cos(y)*Math.cos(p)];return{eye:e,view:M4.look(e,T,[0,1,0]),fov:fovA(S.fov)*Math.PI/180,dist:D,focus:D-50};}

// 頭部剛體變換（與 shader 的 headXf 一致）
const NECKP=[0,-118,-82];const qrot=(q,v)=>{const c=V3.cross(q,v),d=V3.cross(q,[c[0]+q[3]*v[0],c[1]+q[3]*v[1],c[2]+q[3]*v[2]]);return[v[0]+2*d[0],v[1]+2*d[1],v[2]+2*d[2]];};
// 與 shader 的 propo() 一致的整體比例校正（拾取與水滴附著點使用）
const softplus=x=>.5*(x+Math.sqrt(x*x+30));
function propoJS(o,kid,yng){const s=o[0]<0?-1:1,k=1-kid;let ax=Math.abs(o[0]),y=o[1];let z=o[2];{const dx=ax-32,m=(.165-.045*kid)*Math.exp(-Math.pow((dx*dx+y*y)/560,1.5))*sstep(-24,-4,z);ax+=dx*m;y+=y*m;}
 if(kid>0){const y0=y;{const nx=ax/10,ny=(y+37-9*kid)/8,sx=ax/5,sy=(y+69.3-14.8*kid)/5;const nb=(y+28)/12,nl=Math.exp(-Math.pow(ax/17,4)-nb*nb)*sstep(8,22,z)*kid;z-=nl*1.6;ax*=1-.07*nl;y+=2.9*nl+kid*(2.6*Math.exp(-nx*nx-ny*ny)*sstep(16,36,z+nl*1.6)+1.05*Math.exp(-sx*sx-sy*sy)*sstep(5,18,z));}y-=kid*.187*Math.min(softplus(-12-y0),72)*sstep(-150,-84,y0)-kid*.29*Math.min(softplus(-75-y0),40)*sstep(-148,-108,y0)*sstep(-108,-58,z);ax*=1-kid*.22*sstep(-60,-102,y0)*sstep(-132,-106,y0)*sstep(-105,-30,z);y+=kid*5*sstep(-5,-55,z)*sstep(-68,-100,y0)*sstep(-148,-108,y0)*sstep(-108,-58,z);z-=kid*4*sstep(-74,-90,y0)*sstep(-140,-110,y0)*sstep(-40,0,z);{const cx=ax/22,cy=(y0+89)/7;z+=kid*3.6*Math.exp(-cx*cx-cy*cy)*sstep(-45,-5,z);}ax-=kid*-.3*sstep(18,56,ax)*sstep(-22,-58,y0)*sstep(-128,-92,y0);const m=(y0+57)/13,q=(y0+29)/15,t=Math.pow(ax/36,4);ax*=1-kid*(.23*Math.exp(-t-m*m)+.225*Math.exp(-t*4-q*q))*sstep(-10,8,z);ax*=1+kid*.21*sstep(72,48,ax)*sstep(-80,-101,y)*sstep(-150,-104,y)*sstep(-18,-46,z);}
 if(yng>0){const b=sstep(-52,-38,y)*sstep(-2,-20,y)*sstep(2,12,z);ax*=1-yng*.14*Math.exp(-Math.pow(ax/23,4))*b;const m=(y+66)/15;ax*=1-yng*.225*Math.exp(-Math.pow(ax/43,4)-m*m)*sstep(-10,8,z);}
 if(k>0){const sx=ax/5,sy=(y+69.3)/5;y+=k*.6*Math.exp(-sx*sx-sy*sy)*sstep(5,18,z);}
 {const m=(y+71)/16;y-=2.2*(1-kid)*(1-.4*yng)*Math.exp(-m*m)*sstep(-40,5,z)*sstep(58,34,ax);}
 {const m=(y+69)/13;ax*=1-.115*k*(1-yng)*Math.exp(-Math.pow(ax/38,4)-m*m)*sstep(-10,8,z);}
 const taper=sstep(-100,-67,z)*sstep(14,46,ax)*sstep(-125,-101,y);
 const jawCurve=k*taper*sstep(-35,-100,y);
 ax*=1-.135*jawCurve;y+=4.8*jawCurve;
 ax*=1-.022*k*(1-.5*yng)*sstep(-28,-88,y)*sstep(-138,-108,y)*sstep(20,50,ax)*sstep(-85,-50,z);
 ax*=1-.075*(1-.6*kid)*sstep(-44,-64,y)*sstep(-130,-96,y)*sstep(-58,-84,z)*sstep(26,48,ax)*sstep(80,68,ax);
 ax*=1-(.066*k+.085*kid)*sstep(60,106,y)-.055*k*(1-.6*yng)*sstep(-84,-102,y)*sstep(-136,-114,y)*sstep(-40,-5,z);
 if(k>0){const lo=sstep(-6,-34,y),nk=sstep(-108,-185,y);const yo=y+Math.min(.052*softplus(-10-y),.052*98)*(1-nk)*k;y=yo;
  const side=2.6*sstep(46,74,ax)*(1-lo*.75),w=.8*sstep(26,66,ax)*lo*(1-sstep(-120,-160,y))-.045*ax*lo*sstep(46,20,ax)*sstep(-100,-85,y);ax=ax-w*k-side*k*(1-nk);}
 o[0]=s*ax;o[1]=y;o[2]=z;return o;}
const headQ=()=>quatE(S.headYaw+(X.add.headYaw||0),S.headPitch+(X.add.headPitch||0),S.headRoll+(X.add.headRoll||0));
const headPoint=p=>V3.add(qrot(headQ(),V3.sub(p,NECKP)),NECKP),headDir=d=>qrot(headQ(),d);
// 長髮生長分給所有 worker，再由其中一個合併與烘焙遮蔽
async function growAll(pool,roots,g){const n=roots.length,W=pool.w.length,Q={n,a:new Float32Array(n*3),py:new Float32Array(n),th:new Float32Array(n)};roots.forEach((q,i)=>{Q.a.set(q.a[1],i*3);Q.py[i]=q.p[1];Q.th[i]=q.th;});
 const root=Object.fromEntries(AGES.map((a,j)=>{const f=new Float32Array(n*3);for(let i=0;i<n;i++)f.set(roots[i].a[j],i*3);return[a,f];})),nrm=new Float32Array(n*3);roots.forEach((q,i)=>nrm.set(q.n,i*3));
 const parts=await Promise.all([...Array(W)].map((_,w)=>pool.run({job:'long',Q,g,w,W})));
 const R=await pool.run({job:'longMerge',n,parts},parts.flatMap(p=>[p.ids.buffer,p.A.buffer,p.K.buffer,p.S.buffer,p.P.buffer]));return{...R,root,nrm};}
class App{
 constructor(){this.ready=false;this.fps=60;this.target={...PARAM};}
 async boot(){
  const cv=this.cv=$('#c'),q=new URLSearchParams(location.search),t0=performance.now();this.t0=t0;const R=this.R=new Renderer(cv);this.S=S;this.X=X;this.PARAM=PARAM;
  const prog=(p,t)=>{const b=$('#bar');if(b){b.style.width=(p*100)+'%';$('#ltx').textContent=t;}};const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();r();};c.port2.postMessage(0);});
  prog(.04,'編譯著色器');await tick();R.init({ss:1,msaa:+(q.get('msaa')||8),detail:1024});{const sm=!!gl.getExtension('OES_sample_variables');HairGPU.progs(sm);LongHair.progs(sm);Cloth.progs();Mouth.progs();}   // 全部著色器先送出，與幾何運算並行編譯
  const warm=this.warm(),G=await buildHead(+(q.get('q')||1.1),q.has('fast'),p=>prog(.08+p*.62,'雕塑頭部（隱式曲面）'));await warm;R.setHead(G);const HR=buildHair(G),grow=growAll(G.pool,HR.long,{...G.hg});HR.long=G.hg=null;prog(.74,'刻畫皺紋與毛孔');await tick();
  R.Z=new ZMap(G.A.r,G.n);R.atlas=makeAtlas(R.Z,+(q.get('atlas')||4096));prog(.82,'植入毛髮');await tick();
  R.hair=new HairGPU(HR);R.cloth=new Cloth(G);R.mouth??=new Mouth();R.parts=new Particles();prog(.88,'縫製衣物、牙齒');await tick();
  R.extraOpaque=U=>{R.cloth.draw(U);R.mouth.draw(U);};R.extraShadow=(U,k)=>R.cloth.draw(U,true);R.extraFx=(U,nf)=>{const L=(this.sim.D.length?this.sim.P.concat(this.sim.D):this.sim.P).filter(p=>p.k!==1);if(L.length)R.parts.draw(R,U,nf,L);};R.airFx=(U,nf,t)=>{const L=this.sim.P.filter(p=>p.k===1);if(U&&L.length)R.parts.draw(R,U,nf,L,t);return L.length;};
  this.stats={points:G.n,hairs:0,creases:R.atlas.stats.creases,ms:0};this.audio=new Audio3();this.sim=new Sim(this);R.glass=this.sim.glass=new Glass();this.headPoint=headPoint;this.headDir=headDir;
  // 驅動程式在第一次繪製時才產生最終執行碼（約 3 秒）：趁長髮還在 worker 生長，先用一根隱形佔位髮絲畫一幀暖機
  R.hair.long=new LongHair({n:1,H:1,TA:new Float32Array(LH.W*4),TK:new Float32Array(LH.W*4),st:new Float32Array(8),nrm:new Float32Array(3),root:Object.fromEntries(AGES.map(a=>[a,new Float32Array(3)]))});this.frame();gl.flush();prog(.94,'梳理長髮');await tick();
  const LR=await grow;G.pool.kill();R.hair.long.free();R.hair.long=new LongHair(LR);this.stats.hairs=HR.n+LR.n;R.fr=0;
  prog(.97,'第一次打光');await tick();this.frame();gl.finish();this.stats.ms=performance.now()-t0|0;console.log('boot',this.stats.ms,'ms',JSON.stringify(this.stats),HR.cnt.join('/'),'gl',gl.getError());
  this.ui=new UI(this);$('#load')?.classList.add('gone');setTimeout(()=>$('#load')?.remove(),900);this.ready=true;this.manual=q.has('manual');if(!this.manual)this.loop();}
 // 驅動程式在第一次繪製時才產生最終執行碼（約 3 秒）：用退化三角形先畫一幀，讓它與 worker 的幾何運算同時進行
 // 注意順序：先等「編譯完成」的非阻塞通知，再一次送出整幀；中途任何同步查詢都會卡住主執行緒
 async warm(){const R=this.R,px=gl.getExtension('KHR_parallel_shader_compile'),z=n=>new Float32Array(n),P=()=>Object.fromEntries(AGES.map(a=>[a,z(3)])),t=tex(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE);
  if(!px)return;R.resize(innerWidth*Math.min(devicePixelRatio||1,2),innerHeight*Math.min(devicePixelRatio||1,2),R.opt.ss);R.mouth=new Mouth();
  const L=Object.values(Prog.C);while(L.some(p=>!gl.getProgramParameter(p.p,px.COMPLETION_STATUS_KHR)))await new Promise(r=>setTimeout(r,30));L.forEach(p=>p.done());
  R.setHead({n:3,I:new Uint32Array(3),A:{...Object.fromEntries(AGES.map(a=>[a,z(24)])),r:z(24)}});R.atlas={wr:t,co:t};R.hair=new HairGPU({st:z(18),pos:P(),cnt:[1,0,0,0,0]});
  R.hair.long=new LongHair({n:1,H:1,TA:z(LH.W*4),TK:z(LH.W*4),st:z(8),nrm:z(3),root:P()});R.extraOpaque=U=>R.mouth.draw({...U,uJaw:.3});this.frame();gl.flush();R.hair.long.free();gl.deleteTexture(t.t);}
 lod(){const z=PARAM.fov/fovA(S.fov)*(this.cv.height/1350);return{scalp:1,beard:1,vellus:clamp((z-.9)*.9,0,1)};}
 frame(){const cv=this.cv,dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  for(let i=0;i<4;i++){for(let k=0;k<3;k++)X.hitF[i*4+k]=X.hit[i*4+k];X.hitF[i*4+3]=X.hitHeat[i];}
  this.R.opt.ss=S.ss*(this.autoSS||1);const U=uniforms();U.lod=this.lod();this.cam=camera();this.U=U;this.R.frame(U,this.cam,w,h);}
 loop(){let last=performance.now(),acc=0,n=0;const f=now=>{const dt=clamp((now-last)/1000,0,.1);last=now;this.tick(dt);acc+=dt;if(++n>=40){this.fps=Math.min(360,n/Math.max(acc,.001));if(S.autoQ!==0&&document.visibilityState==='visible'){const a=this.autoSS||1;if(this.fps<34&&a>.5)this.autoSS=Math.max(.5,a-.1);else if(this.fps>57&&a<1)this.autoSS=Math.min(1,a+.05);}acc=n=0;this.ui.hud();}requestAnimationFrame(f);};requestAnimationFrame(f);}
 tick(dt){this.ui?.step(dt);this.sim.step(dt,S,X);this.audio.levels(this.sim.dryer,Math.max(0,-S.temp2),this.sim.t);this.frame();if(Math.abs(this.target.age-S.age)<.3)this.geo(7000);}
 geoReady(){return this._gk===Math.round(this.U.uAge*2);}
 caption(t){const c=$('#cap');if(c){c.textContent=t;c.classList.toggle('on',!!t);}}
 // 目前年齡、含比例校正的頂點位置（依年齡快取）
 // 單一頂點的目前位置（年齡混合＋比例校正），與 GPU 一致
 vert(i,t){const U=this.U,R=this.R,k=i*8,A=R.G.A[R.kA],B=R.G.A[R.kB],m=U.uMorph;t[0]=A[k]+(B[k]-A[k])*m;t[1]=A[k+1]+(B[k+1]-A[k+1])*m;t[2]=A[k+2]+(B[k+2]-A[k+2])*m;propoJS(t,U.uKid,U.uYng);return t;}
 // 拾取用的 CPU 幾何；give 有值時每次只算這麼多點（年齡改變後分幀攤提，避免卡頓），沒有值則一次補完
 geo(give=1e9){const key=Math.round(this.U.uAge*2);if(this._gk===key)return this._g;const n=this.R.G.n,o=this._g||(this._g=new Float32Array(n*3)),t=[0,0,0];if(this._gw!==key){this._gw=key;this._gi=0;}const e=Math.min(n,this._gi+give);for(let i=this._gi;i<e;i++){this.vert(i,t);o[i*3]=t[0];o[i*3+1]=t[1];o[i*3+2]=t[2];}this._gi=e;if(e===n)this._gk=key;return o;}
 // 水滴會懸掛的最低點：鼻尖、下巴兩側、兩耳垂
 dripPts(){const key=Math.round(this.U.uAge*2);if(this._dk===key)return this._d;const Q=this.R.G.A.r,n=this.R.G.n;if(!this._dc){this._dc=[[],[],[],[],[]];for(let i=0;i<n;i++){const x=Q[i*8],y=Q[i*8+1],z=Q[i*8+2],ax=Math.abs(x);let s=-1;if(ax<3&&z>30&&y>-52&&y<-30)s=0;else if(z>4&&y<-92&&y>-118&&ax>4&&ax<13)s=x<0?1:2;else if(ax>72&&z<-60&&z>-118&&y>-90&&y<-20)s=x<0?3:4;if(s>=0)this._dc[s].push(i);}}
  this._dk=key;const t=[0,0,0];return this._d=this._dc.map(L=>{let b=null;for(const i of L){this.vert(i,t);if(!b||t[1]<b[1])b=t.slice();}return b;});}
 // 螢幕座標 → 臉上的靜止座標
 pick(mx,my,step=1){const cv=this.cv,U=this.U,R=this.R,A=this.R.G.A[R.kA],g=this.geo(),Q=R.G.A.r,n=R.G.n,q=headQ(),M=U.uVP;const x=mx/innerWidth*2-1,y=1-my/innerHeight*2;const asp=innerWidth/innerHeight;const lim=(step>1?.035:.02)**2;let best=-1,bz=1e9;const e=this.cam.eye;
  // 將旋轉併入矩陣以加速
  const o=V3.sub(NECKP,qrot(q,NECKP)),bx=qrot(q,[1,0,0]),by=qrot(q,[0,1,0]),bzv=qrot(q,[0,0,1]);const H=[...bx,0,...by,0,...bzv,0,...o,1],MH=M4.mul(M,H);const el=qrot([-q[0],-q[1],-q[2],q[3]],V3.sub(e,NECKP)).map((v,i)=>v+NECKP[i]);
  let bd=1e9;for(let i=0;i<n;i+=step){const k=i*8;const px=g[i*3],py=g[i*3+1],pz=g[i*3+2];const w=MH[3]*px+MH[7]*py+MH[11]*pz+MH[15];const sx=((MH[0]*px+MH[4]*py+MH[8]*pz+MH[12])/w-x)*asp,sy=(MH[1]*px+MH[5]*py+MH[9]*pz+MH[13])/w-y;const d=sx*sx+sy*sy;if(d>lim)continue;if(A[k+3]*(el[0]-px)+A[k+4]*(el[1]-py)+A[k+5]*(el[2]-pz)<0)continue;const s=w+Math.sqrt(d)*900;if(s<bd){bd=s;best=i;}}
  if(best<0)return null;const k=best*8;return{r:[Q[k],Q[k+1],Q[k+2]],w:bd};}
 worldPerPx(d=1450){return 2*d*Math.tan(fovA(S.fov)*Math.PI/360)/innerHeight;}
 axes(){const v=this.cam.view;return{r:[v[0],v[4],v[8]],u:[v[1],v[5],v[9]],f:[v[2],v[6],v[10]]};}
 screenTo(mx,my,z){const ax=this.axes(),k=this.worldPerPx(S.dist-z),x=(mx-innerWidth/2)*k,y=(innerHeight/2-my)*k;return V3.add(V3.add([S.tx,S.ty,S.tz],V3.mul(ax.f,z)),V3.add(V3.mul(ax.r,x),V3.mul(ax.u,y)));}
}
const app=window.__app=new App();
app.settle=(n=12)=>{app.R.fr=0;app.R.fi=0;for(let i=0;i<n;i++)app.frame();gl.finish();}; // 累積到收斂
// 供無頭測試使用的固定畫面
app.draw=(o={},x={})=>{Object.assign(S,PARAM,o);Object.assign(X,x);if(app.ui)Object.assign(app.target,S);app.settle();};
app.run=(sec,fps=60)=>{for(let i=0;i<sec*fps;i++){app.ui?.step(1/fps);app.sim.step(1/fps,S,X);}app.settle();};
Object.assign(app,{FACES,LIGHTS,VIEWS});
app.boot().catch(e=>{console.error(e.stack||e);const l=$('#ltx');if(l)l.textContent='無法啟動：'+e.message;});
